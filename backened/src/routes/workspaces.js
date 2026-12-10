import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import Map from "../models/wsUserMap.js";

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const memberships = await Map.find({ userId: req.user.userId }).select("workspaceId").lean();
        const workspaceIds = memberships.map((mapping) => mapping.workspaceId);
        const workspaces = await Workspace.find({
            $or: [
                { owner: req.user.userId },
                { _id: { $in: workspaceIds } },
            ],
        }).sort({ createdAt: 1 }).lean();
        return res.json(workspaces);
    } catch (error) {
        console.error("Workspace list lookup failed", error);
        return res.status(500).json({ message: "Unable to load workspaces" });
    }
});

router.post("/", async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 100) {
        return res.status(400).json({ message: "Workspace name must be 1-100 characters" });
    }

    try {
        const workspace = await Workspace.create({
            name,
            owner: req.user.userId,
        });

        try {
            const mapping = await Map.create({
                userId: req.user.userId,
                workspaceId: workspace._id,
                role: "admin",
            });
            const workspaceHandler = req.app.get("workspaceHandler");
            workspaceHandler?.joinRoom(req.user.userId, workspace._id).catch((error) => {
                console.error("Error joining workspace room:", error);
            });
            return res.status(201).json({ workspace, mapping });
        } catch (mappingError) {
            try {
                await Workspace.deleteOne({ _id: workspace._id, owner: req.user.userId });
            } catch (cleanupError) {
                console.error("Workspace cleanup failed after mapping error", cleanupError);
            }
            throw mappingError;
        }
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Workspace creation failed", error);
        return res.status(500).json({ message: "Unable to create workspace" });
    }
});

router.post("/:workspaceId/members", async (req, res) => {
    const { workspaceId } = req.params;
    const userId = typeof req.body?.userId === "string" ? req.body.userId.trim() : "";

    if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace id" });
    }
    if (!mongoose.isValidObjectId(userId)) {
        return res.status(400).json({ message: "A valid userId is required" });
    }

    try {
        const workspace = await Workspace.findOne({
            _id: workspaceId,
            owner: req.user.userId,
        });
        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        const userExists = await User.exists({ _id: userId });
        if (!userExists) {
            return res.status(404).json({ message: "User not found" });
        }

        const existingMapping = await Map.findOne({ userId, workspaceId });
        if (existingMapping) {
            return res.status(409).json({ message: "User is already mapped to this workspace" });
        }

        const mapping = await Map.create({ userId, workspaceId });
        return res.status(201).json({ mapping });
    } catch (error) {
        if (error.name === "CastError" || error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }
        if (error.code === 11000) {
            return res.status(409).json({ message: "User is already mapped to this workspace" });
        }
        console.error("Workspace user mapping failed", error);
        return res.status(500).json({ message: "Unable to map user to workspace" });
    }
});

export default router;
