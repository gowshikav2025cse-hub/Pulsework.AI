import Map from "../src/models/wsUserMap.js";
export default function workspaceHandler(io) {
    return {
        async joinRoom(userId, workspaceId) {
            const membership = await Map.exists({ userId, workspaceId });
            if (!membership) {
                throw new Error("User is not a member of this workspace");
            }

            await io.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`);
        },
    };
}