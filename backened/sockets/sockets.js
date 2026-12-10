import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Workspace from "../src/models/Workspace.js";
import WsUserMap from "../src/models/wsUserMap.js";

function getCookieValue(cookieHeader, name) {
    for (const cookie of (cookieHeader || "").split(";")) {
        const separator = cookie.indexOf("=");
        if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;

        try {
            return decodeURIComponent(cookie.slice(separator + 1).trim());
        } catch {
            return null;
        }
    }
    return null;
}

function ackError(callback, message) {
    callback?.({ ok: false, message });
}

export function setupSockets(io) {
    io.use(async (socket, next) => {
        const secret = process.env.JWT_SECRET;
        const token = getCookieValue(socket.handshake.headers.cookie, "pw_token");

        if (!secret || !token) {
            next(new Error("Sign in before opening a workspace."));
            return;
        }

        try {
            const claims = jwt.verify(token, secret);
            const user = await User.findById(claims.sub).select("_id name email role");
            if (!user) {
                next(new Error("The account for this session no longer exists."));
                return;
            }

            socket.user = user;
            socket.data.userId = user._id.toString();
            next();
        } catch {
            next(new Error("Your workspace session is invalid or expired."));
        }
    });

    io.on("connection", (socket) => {
        const userId = socket.data.userId;

        socket.on("workspace:list", async (callback) => {
            try {
                const mappings = await WsUserMap.find({ userId }).select("workspaceId");
                const mappedWorkspaceIds = mappings.map((mapping) => mapping.workspaceId);
                const workspaces = await Workspace.find({
                    $or: [
                        { owner: userId },
                        { "members.user": userId },
                        { _id: { $in: mappedWorkspaceIds } },
                    ],
                })
                    .populate("owner", "name email")
                    .populate("members.user", "name email")
                    .sort({ updatedAt: -1 });

                callback?.({ ok: true, workspaces });
            } catch (error) {
                console.error("Could not load mapped workspaces:", error.message);
                ackError(callback, "Could not load workspaces.");
            }
        });

        socket.on("workspace:create", async (payload, callback) => {
            const name = typeof payload?.name === "string" ? payload.name.trim() : "";
            if (!name || name.length > 80) {
                ackError(callback, "Workspace name must contain 1-80 characters.");
                return;
            }

            let workspace;
            try {
                workspace = await Workspace.create({
                    name,
                    userId,
                    owner: userId,
                    members: [{ user: userId, role: "owner" }],
                });
                await WsUserMap.create({
                    userId,
                    workspaceId: workspace._id,
                    role: "owner",
                });
                await workspace.populate("owner", "name email");
                await workspace.populate("members.user", "name email");

                socket.join(`workspace:${workspace._id}`);
                callback?.({ ok: true, workspace });
                socket.emit("workspace:created", workspace);
            } catch (error) {
                if (workspace) {
                    await Workspace.deleteOne({ _id: workspace._id });
                    await WsUserMap.deleteOne({
                        userId,
                        workspaceId: workspace._id,
                    });
                }
                console.error("Could not create workspace mapping:", error.message);
                ackError(callback, "Could not create the workspace.");
            }
        });

        socket.on("workspace:join", async (payload, callback) => {
            const workspaceId = typeof payload?.workspaceId === "string"
                ? payload.workspaceId.trim()
                : "";

            try {
                const workspace = await Workspace.findOne({
                    _id: workspaceId,
                    $or: [
                        { owner: userId },
                        { "members.user": userId },
                    ],
                });

                if (!workspace) {
                    ackError(callback, "Workspace not found or access denied.");
                    return;
                }

                const workspaceRole = workspace.owner.equals(socket.user._id)
                    ? "owner"
                    : socket.user.role === "admin" ? "admin" : "member";
                await WsUserMap.updateOne(
                    { userId, workspaceId: workspace._id },
                    {
                        $setOnInsert: {
                            userId,
                            workspaceId: workspace._id,
                            role: workspaceRole,
                        },
                    },
                    { upsert: true }
                );
                socket.join(`workspace:${workspace._id}`);
                callback?.({ ok: true, workspace });
                socket.to(`workspace:${workspace._id}`).emit("workspace:memberJoined", {
                    workspaceId: workspace._id.toString(),
                    user: {
                        id: socket.user._id.toString(),
                        name: socket.user.name,
                        email: socket.user.email,
                    },
                });
            } catch (error) {
                console.error("Could not join mapped workspace:", error.message);
                ackError(callback, "Could not join the workspace.");
            }
        });

        socket.on("workspace:leave", (payload, callback) => {
            const workspaceId = typeof payload?.workspaceId === "string"
                ? payload.workspaceId.trim()
                : "";

            if (!workspaceId) {
                ackError(callback, "Workspace ID is required.");
                return;
            }

            const room = `workspace:${workspaceId}`;
            socket.leave(room);
            socket.to(room).emit("workspace:memberLeft", {
                workspaceId,
                user: {
                    id: socket.user._id.toString(),
                    name: socket.user.name,
                    email: socket.user.email,
                },
            });
            callback?.({ ok: true });
        });
    });

    return io;
}s