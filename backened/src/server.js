import http from "http";
import dns from "node:dns";
import mongoose from "mongoose";
import { Server } from "socket.io";
import createApp from "./app.js";
import { FRONTEND_ORIGINS, PORT, MONGO_URL } from "./config.js";
import Workspace from "./models/Workspace.js";
import Map from "./models/wsUserMap.js";
import socketAuth from "../sockets/socketAuth.js";
import socketHandler from "../sockets/socketHandler.js";
import workspaceHandler from "../sockets/workspaceHandler.js";

// Use Google DNS for MongoDB Atlas SRV lookup
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const app = createApp();
const httpServer = http.createServer(app);

export const io = new Server(httpServer, {
    cors: { origin: FRONTEND_ORIGINS },
});

io.use(socketAuth);
socketHandler(io);

const workspaceRoomHandler = workspaceHandler(io);
app.set("workspaceHandler", workspaceRoomHandler);

// MongoDB Connection
mongoose.connect(MONGO_URL)
    .then(async () => {
        await Promise.all([
            Workspace.init(),
            Map.init(),
        ]);

        console.log("MongoDB connected");

        httpServer.listen(PORT, "0.0.0.0", () => {
            console.log(`API running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.log("Could not start the application:", error);
        process.exit(1);
    });
