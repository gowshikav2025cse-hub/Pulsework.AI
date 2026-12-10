import express from "express";
import mongoose from "mongoose";
import path from "node:path";
import multer from "multer";
import cloudinary, { cloudinaryConfigured } from "../../config/cloudinary.js";
import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import requireAuth from "../middlewares/auth.js";

const router = express.Router();
const taskFields = ["title", "owner", "description", "status", "priority", "dueDate"];
const allowedFileTypes = new Set(["image/jpeg", "image/png"]);
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
    fileFilter(_req, file, callback) {
        if (allowedFileTypes.has(file.mimetype)) {
            return callback(null, true);
        }
        return callback(new Error("Only PNG and JPG files are allowed"));
    },
});

function parseFiles(req, res, next) {
    upload.array("files", 5)(req, res, (error) => {
        if (!error) return next();

        if (error instanceof multer.MulterError) {
            const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
            const messages = {
                LIMIT_FILE_SIZE: "Each file must be 5 MB or smaller",
                LIMIT_FILE_COUNT: "You can upload up to 5 files at a time",
                LIMIT_UNEXPECTED_FILE: "Upload files using the files field, with up to 5 files",
            };
            const message = messages[error.code] || "Invalid file upload";
            return res.status(status).json({ message });
        }

        return res.status(400).json({ message: error.message || "Invalid file upload" });
    });
}

async function cleanupCloudinaryUploads(attachments) {
    const results = await Promise.allSettled(
        attachments.map((attachment) => cloudinary.uploader.destroy(attachment.publicId))
    );
    for (const result of results) {
        if (result.status === "rejected") {
            console.error("Cloudinary cleanup failed", result.reason);
        }
    }
}

async function requireOwnedTask(req, res, next) {
    try {
        const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!task) return res.status(404).json({ message: "Task not found" });
        req.task = task;
        return next();
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid task id" });
        }
        console.error("Task ownership lookup failed", error);
        return res.status(500).json({ message: "Unable to load task" });
    }
}

function uploadToCloudinary(file) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: "pulseworks/tasks", resource_type: "image" },
            (error, result) => {
                if (error) return reject(error);
                if (!result) return reject(new Error("Cloudinary returned no upload result"));

                return resolve({
                    publicId: result.public_id,
                    url: result.secure_url,
                    originalName: path.basename(file.originalname).slice(0, 255),
                    mimeType: file.mimetype,
                    size: file.size,
                });
            }
        );
        stream.end(file.buffer);
    });
}

function pickTaskFields(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return {};
    }

    return Object.fromEntries(
        taskFields
            .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
            .map((field) => [field, body[field]])
    );
}

async function createWorkspaceTask(req, res, userId, workspaceId) {
    if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace id" });
    }
    try {
        const workspace = await Workspace.findById(workspaceId);
        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }
        if (workspace.owner.toString() !== userId) {
            return res.status(403).json({ message: "Only the workspace owner can create tasks" });
        }

        const task = await Task.create({
            ...pickTaskFields(req.body),
            userId,
            workspaceId,
        });
        return res.status(201).json(task);
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Workspace task creation failed", error);
        return res.status(500).json({ message: "Unable to create workspace task" });
    }
}

router.post("/wsrtask", requireAuth, async (req, res) => {
    const userId = typeof req.body?.userId === "string" ? req.body.userId.trim() : "";
    const workspaceId = typeof req.body?.workspaceId === "string"
        ? req.body.workspaceId.trim()
        : "";

    if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Valid userId and workspaceId are required" });
    }
    if (userId.toLowerCase() !== req.user.userId.toLowerCase()) {
        return res.status(403).json({ message: "userId must match the authenticated user" });
    }

    return createWorkspaceTask(req, res, req.user.userId, workspaceId);
});

router.use(requireAuth);

router.get("/", async (req, res) => {
    const workspaceId = typeof req.query.workspaceId === "string"
        ? req.query.workspaceId.trim()
        : "";
    if (workspaceId && !mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace id" });
    }

    try {
        const filter = { userId: req.user.userId };
        if (workspaceId) filter.workspaceId = workspaceId;
        const tasks = await Task.find(filter).sort({ createdAt: -1 });
        res.json(tasks);
    } catch (error) {
        console.error("Task list lookup failed", error);
        res.status(500).json({ message: "Unable to load tasks" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!task) return res.status(404).json({ message: "Task not found" });
        res.json(task);
    } catch (error) {
        if (error.name !== "CastError") {
            console.error("Task lookup failed", error);
            return res.status(500).json({ message: "Unable to load task" });
        }
        res.status(400).json({ message: "Invalid task id" });
    }
});

router.post("/workspace/:workspaceId", async (req, res) => {
    return createWorkspaceTask(req, res, req.user.userId, req.params.workspaceId);
});

router.post("/", async (req, res) => {
    try {
        const task = await Task.create({
            ...pickTaskFields(req.body),
            userId: req.user.userId,
        });
        res.status(201).json(task);
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Task creation failed", error);
        return res.status(500).json({ message: "Unable to create task" });
    }
});

router.post("/:id/attachments", requireOwnedTask, parseFiles, async (req, res) => {
    if (!req.files?.length) {
        return res.status(400).json({ message: "Select at least one file to upload" });
    }
    if (!cloudinaryConfigured) {
        return res.status(503).json({ message: "Cloudinary is not configured on the backend" });
    }

    const uploaded = [];
    try {
        for (const file of req.files) {
            uploaded.push(await uploadToCloudinary(file));
        }
    } catch (error) {
        await cleanupCloudinaryUploads(uploaded);
        console.error("Cloudinary attachment upload failed", error);
        return res.status(502).json({ message: "Could not upload files to Cloudinary" });
    }

    req.task.attachments.push(...uploaded);
    try {
        await req.task.save();
        return res.status(201).json({ attachments: req.task.attachments });
    } catch (error) {
        await cleanupCloudinaryUploads(uploaded);
        console.error("Task attachment save failed", error);
        return res.status(500).json({ message: "Files uploaded, but task attachments could not be saved" });
    }
});

async function updateTask(req, res) {
    try {
        const updates = pickTaskFields(req.body);
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "At least one task field is required" });
        }

        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.userId },
            updates,
            {
                new: true,
                runValidators: true,
            }
        );
        if (!task) return res.status(404).json({ message: "Task not found" });
        res.json(task);
    } catch (error) {
        if (error.name !== "CastError" && error.name !== "ValidationError") {
            console.error("Task update failed", error);
            return res.status(500).json({ message: "Unable to update task" });
        }
        res.status(400).json({ message: error.message });
    }
}

router.put("/:id", updateTask);
router.patch("/:id", updateTask);

router.delete("/:id", async (req, res) => {
    try {
        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.userId,
        });
        if (!task) return res.status(404).json({ message: "Task not found" });
        res.status(204).send();
    } catch (error) {
        if (error.name !== "CastError") {
            console.error("Task deletion failed", error);
            return res.status(500).json({ message: "Unable to delete task" });
        }
        res.status(400).json({ message: "Invalid task id" });
    }
});

export default router;