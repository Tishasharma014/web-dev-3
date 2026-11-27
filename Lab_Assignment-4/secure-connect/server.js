
require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const {
    connectDatabase,
    closeDatabase
} = require("./config/database");

const authRoutes = require("./routes/auth");
const notesRoutes = require("./routes/notes");
const adminRoutes = require("./routes/admin");

const configureChat = require("./sockets/chat");
const appEvents = require("./events/appEvents");

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000"
    }
});


// Middleware
app.use(express.json());


// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Secure Connect Server Running!"
    });
});


// API routes
app.use("/api/auth", authRoutes);
app.use("/api/notes", notesRoutes);
app.use("/api/admin", adminRoutes);


// 404 handler
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});


// Error handler
app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message: "Internal Server Error"
    });
});


// Start server
async function startServer() {

    try {

        if (!process.env.JWT_SECRET ||
            process.env.JWT_SECRET.length < 32) {
            throw new Error(
                "JWT_SECRET must be at least 32 characters"
            );
        }

        await connectDatabase();

        configureChat(io);

        const PORT = process.env.PORT || 5000;

        server.listen(PORT, () => {

            console.log(
                `Server running on port ${PORT}`
            );

            appEvents.emit("serverStarted", PORT);
        });

    } catch (error) {

        console.error(
            "Server startup failed:",
            error.message
        );

        process.exit(1);
    }
}


startServer();


// Graceful shutdown
async function shutdown() {
    server.close(async () => {
        await closeDatabase();
        process.exit(0);
    });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
