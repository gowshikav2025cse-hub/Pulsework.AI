import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../src/config.js";

export default function socketAuth(socket, next) {
    const token = socket.handshake.auth?.token;
    if (!token) {
        next(new Error("Authentication token is required"));
        return;
    }

    try {
        const claims = jwt.verify(token, JWT_SECRET);
        if (!claims.userId) {
            next(new Error("Invalid or expired authentication token"));
            return;
        }

        socket.user = claims;
        socket.data.userId = claims.userId;
        next();
    } catch {
        next(new Error("Invalid or expired authentication token"));
    }
}
