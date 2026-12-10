import http from "http";
import { Server } from "socket.io";

const server = http.createServer();
const io = new Server(server);

io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);
});

const port = Number(process.env.SOCKET_TEST_PORT || 3001);
server.listen(port, () => {
    console.log(`Socket test server listening at http://localhost:${port}`);
});
