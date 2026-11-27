
const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");

const { getDb } = require("../config/database");
const appEvents = require("../events/appEvents");

function configureChat(io) {

    // Authenticate Socket.IO connections
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;

            if (!token) {
                return next(
                    new Error("Authentication token required")
                );
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            socket.user = decoded;

            next();

        } catch (error) {
            next(new Error("Invalid or expired token"));
        }
    });


    // Handle connection
    io.on("connection", async (socket) => {

        const user = await getDb()
            .collection("users")
            .findOne({
                _id: new ObjectId(socket.user.userId)
            });

        if (!user) {
            return socket.disconnect(true);
        }

        console.log(`${user.username} connected`);

        // Join chat room
        socket.on("join-room", (room) => {

            if (
                typeof room !== "string" ||
                !/^[a-zA-Z0-9_-]{1,40}$/.test(room)
            ) {
                return socket.emit(
                    "chat-error",
                    "Invalid room name"
                );
            }

            socket.join(room);

            console.log(
                `${user.username} joined room ${room}`
            );
        });


        // Send chat message
        socket.on("chat-message", (data) => {

            if (
                !data ||
                typeof data.room !== "string" ||
                !socket.rooms.has(data.room)
            ) {
                return socket.emit(
                    "chat-error",
                    "Join the room first"
                );
            }

            if (
                typeof data.message !== "string" ||
                !data.message.trim() ||
                data.message.length > 1000
            ) {
                return socket.emit(
                    "chat-error",
                    "Invalid message"
                );
            }

            const messageData = {
                username: user.username,
                message: data.message.trim(),
                time: new Date()
            };

            // Broadcast to room
            io.to(data.room).emit(
                "chat-message",
                messageData
            );

            // Trigger EventEmitter
            appEvents.emit(
                "messageSent",
                user.username,
                data.message.trim()
            );
        });


        // Disconnect
        socket.on("disconnect", () => {
            console.log(`${user.username} disconnected`);
        });

    });

}

module.exports = configureChat;
