import express from "express";
import cors from "cors";
import taskRouter from "./routes/tasks.js";
import workspaceRouter from "./routes/workspaces.js";
import authRouter from "./routes/auth.js";
import requireAuth from "./middlewares/auth.js";

export default function createApp({ workspaceHandler } = {}) {
    const app = express();
    if (workspaceHandler) {
        app.set("workspaceHandler", workspaceHandler);
    }

    app.use(express.json());
    app.use(cors());

    app.use((req, res, next) => {
        if (req.path.startsWith("/api")) {
            console.log("Internal API");
        }

        console.log("Received Request:", req.method, req.path);
        next();
    });

    app.get(["/api", "/api/"], (_req, res) => {
        res.json({
            application: "PulseWorks AI",
            status: "running",
            health: "/api/health",
        });
    });

    app.get("/api/health", (_req, res) => {
        res.json({
            application: "PulseWorks AI",
            status: "running"
        });
    });

    app.post("/api/ai/summary", (_req, res) => {
        res.json({
            summary: "Review the task details and attachments, then prioritize the highest-impact next step."
        });
    });

    app.post("/api/ai/ask", (req, res) => {
        const question = String(req.body.question || "").trim();
        if (!question) return res.status(400).json({ message: "Question is required" });

        res.json({
            answer: "The task details and uploaded attachments are available to review for this question.",
            sources: "Task details"
        });
    });

    app.get("/", (req, res) => {
        res.json({ Name: "PulseWorks AI" });
    });

    app.use("/api/tasks", taskRouter);
    app.use("/api/workspaces", requireAuth, workspaceRouter);
    app.use("/api/auth", authRouter);

    app.use((error, _req, res, next) => {
        if (res.headersSent) {
            return next(error);
        }

        if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
            return res.status(400).json({ message: "Request body must contain valid JSON" });
        }

        console.error("Unhandled API error", error);
        return res.status(500).json({ message: "Internal server error" });
    });

    return app;
}