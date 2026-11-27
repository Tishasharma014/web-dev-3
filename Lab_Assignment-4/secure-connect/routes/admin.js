
const express = require("express");

const { getDb } = require("../config/database");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/auth");

const router = express.Router();

// Admin-only route
router.get(
    "/users",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const users = await getDb()
                .collection("users")
                .find(
                    {},
                    {
                        projection: { password: 0 }
                    }
                )
                .toArray();

            res.json({
                message: "Users fetched successfully",
                users
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Error fetching users"
            });
        }
    }
);

module.exports = router;
