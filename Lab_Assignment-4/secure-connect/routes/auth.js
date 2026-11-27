
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { getDb } = require("../config/database");

const router = express.Router();


// ================= SIGNUP =================

router.post("/signup", async (req, res) => {

    try {

        const { username, email, password } = req.body;

        // Check required fields
        if (!username || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const users = getDb().collection("users");

        const normalizedEmail = email.trim().toLowerCase();

        // Check existing user
        const existingUser = await users.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(
            password,
            Number(process.env.BCRYPT_ROUNDS) || 12
        );

        // Create user
        const newUser = {
            username: username.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "user",
            createdAt: new Date()
        };

        await users.insertOne(newUser);

        require("../events/appEvents").emit(
    "userRegistered",
    newUser.username
);

        res.status(201).json({
            message: "User registered successfully"
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "User already exists"
            });
        }

        console.error(error);

        res.status(500).json({
            message: "Signup failed"
        });
    }

});


// ================= LOGIN =================

router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const users = getDb().collection("users");

        // Find user
        const user = await users.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                userId: user._id.toString(),
                username: user.username,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Login failed"
        });
    }

});


module.exports = router;
