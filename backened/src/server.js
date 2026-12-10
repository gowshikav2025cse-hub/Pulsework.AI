
import http from "http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import createApp from "./app.js";
import { FRONTEND_ORIGINS, PORT } from "./config.js";
import Workspace from "./models/Workspace.js";
import Map from "./models/wsUserMap.js";
import socketAuth from "../sockets/socketAuth.js";
import socketHandler from "../sockets/socketHandler.js";
import workspaceHandler from "../sockets/workspaceHandler.js";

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
mongoose.connect(process.env.MONGO_URL)
    .then(async () => {
        await Promise.all([
            Workspace.init(),
            Map.init(),
        ]);
        console.log("MongoDB connected");

        httpServer.listen(PORT, () => {
            console.log(`API running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.log("Could not start the application:", error.message);
        process.exit(1);
    });
