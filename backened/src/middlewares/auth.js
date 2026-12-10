import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config.js";

const requireAuth = (req, res, next) => {
    const authorization = req.get("authorization") || "";
    const match = /^Bearer\s+(\S+)$/i.exec(authorization);

    if (!match) {
        return res.status(401).json({ message: "Login required" });
    }

    try {
        req.user = jwt.verify(match[1], JWT_SECRET);
        if (!req.user.userId) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }
        return next();
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};

export default requireAuth;
