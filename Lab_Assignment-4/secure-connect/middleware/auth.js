
const jwt = require("jsonwebtoken");

// JWT Authentication Middleware
function authenticateToken(req, res, next) {

    const authHeader = req.headers.authorization;

    // Check if token exists
    if (!authHeader) {
        return res.status(401).json({
            message: "No token provided"
        });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Invalid authorization format"
        });
    }

    // Verify JWT token
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {

        if (err) {
            return res.status(403).json({
                message: "Invalid or expired token"
            });
        }

        req.user = user;

        next();
    });
}


// Role-Based Access Control (RBAC)
function authorizeRoles(...roles) {

    return (req, res, next) => {

        if (!req.user || !roles.includes(req.user.role)) {

            return res.status(403).json({
                message: "Access forbidden: Insufficient permissions"
            });
        }

        next();
    };
}


module.exports = {
    authenticateToken,
    authorizeRoles
};
