
const EventEmitter = require("events");

// Create EventEmitter object
const appEvents = new EventEmitter();


// User registration event
appEvents.on("userRegistered", (username) => {
    console.log(
        `[EVENT] New user registered: ${username}`
    );
});


// Chat message event
appEvents.on("messageSent", (username, message) => {
    console.log(
        `[EVENT] ${username} sent a message: ${message}`
    );
});


// Server started event
appEvents.on("serverStarted", (port) => {
    console.log(
        `[EVENT] Server started on port ${port}`
    );
});


module.exports = appEvents;
