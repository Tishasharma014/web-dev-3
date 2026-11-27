
const { MongoClient } = require("mongodb");

let client;
let db;

// Connect to MongoDB
async function connectDatabase() {
    try {
        client = new MongoClient(process.env.MONGODB_URI);

        await client.connect();

        db = client.db(process.env.DB_NAME);

        console.log("MongoDB Connected Successfully!");

        // Create indexes
        await db.collection("users").createIndex(
            { email: 1 },
            { unique: true }
        );

        await db.collection("notes").createIndex(
            { ownerId: 1 }
        );

        return db;

    } catch (error) {
        console.error("MongoDB Connection Error:", error.message);
        throw error;
    }
}

// Get database instance
function getDb() {
    if (!db) {
        throw new Error("Database is not connected");
    }

    return db;
}

// Close database connection
async function closeDatabase() {
    if (client) {
        await client.close();
        console.log("MongoDB connection closed");
    }
}

module.exports = {
    connectDatabase,
    getDb,
    closeDatabase
};
