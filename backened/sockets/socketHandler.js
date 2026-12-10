export default function socketHandler(io) {
    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.id);
        socket.join(`user${socket.data.userId}`);

        socket.on("send_message", (data) => {
            console.log("Received message:", data);
            socket.emit("receive_message", {
                response: "Message received successfully",
                data,
            });
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.id);
        });
    });
}