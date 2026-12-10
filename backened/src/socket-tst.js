import http from "node:http";
import { Server } from "socket.io";

const server = http.createServer();
const io = new Server(server);
const port = Number(process.env.SOCKET_TEST_PORT || 3001);

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("A user disconnected");
    });
});

server.listen(port, () => {
    console.log(`Socket server is running on port ${port}`);
});