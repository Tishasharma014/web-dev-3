
const express = require("express");
const { ObjectId } = require("mongodb");

const { getDb } = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Protect all notes routes
router.use(authenticateToken);


// ============ CREATE NOTE ============

router.post("/", async (req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                message: "Title and content are required"
            });
        }

        const newNote = {
            title,
            content,
            ownerId: new ObjectId(req.user.userId),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await getDb()
            .collection("notes")
            .insertOne(newNote);

        res.status(201).json({
            message: "Note created successfully",
            note: {
                ...newNote,
                _id: result.insertedId
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Error creating note"
        });
    }
});


// ============ GET ALL NOTES ============

router.get("/", async (req, res) => {
    try {
        const notes = await getDb()
            .collection("notes")
            .find({
                ownerId: new ObjectId(req.user.userId)
            })
            .sort({ createdAt: -1 })
            .toArray();

        res.status(200).json({
            notes
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Error fetching notes"
        });
    }
});


// ============ GET SINGLE NOTE ============

router.get("/:id", async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const note = await getDb()
            .collection("notes")
            .findOne({
                _id: new ObjectId(req.params.id),
                ownerId: new ObjectId(req.user.userId)
            });

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.json({ note });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching note"
        });
    }
});


// ============ UPDATE NOTE ============

router.put("/:id", async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const updates = {};

        if (typeof req.body.title === "string") {
            updates.title = req.body.title;
        }

        if (typeof req.body.content === "string") {
            updates.content = req.body.content;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Provide title or content"
            });
        }

        updates.updatedAt = new Date();

        const result = await getDb()
            .collection("notes")
            .findOneAndUpdate(
                {
                    _id: new ObjectId(req.params.id),
                    ownerId: new ObjectId(req.user.userId)
                },
                { $set: updates },
                { returnDocument: "after" }
            );

        if (!result) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.json({
            message: "Note updated successfully",
            note: result
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating note"
        });
    }
});


// ============ DELETE NOTE ============

router.delete("/:id", async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid note ID"
            });
        }

        const result = await getDb()
            .collection("notes")
            .deleteOne({
                _id: new ObjectId(req.params.id),
                ownerId: new ObjectId(req.user.userId)
            });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.json({
            message: "Note deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting note"
        });
    }
});


module.exports = router;
