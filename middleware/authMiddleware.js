
const jwt = require('jsonwebtoken');

// Authentication middleware
function authenticateUser(req, res, next) {

    try {
        // Get token from request headers
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Access denied. Please provide a login token.'
            });
        }

        // Extract token
        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Store user details in request
        req.user = decoded;

        // Continue to protected route
        next();

    } catch (error) {

        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }
}

module.exports = authenticateUser;
