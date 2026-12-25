
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

async function authenticateUser(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Access denied. Please provide a login token.'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: 'Server authentication configuration error'
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.id).select(
            '_id name email role'
        );

        if (!user) {
            return res.status(401).json({
                message: 'User account no longer exists'
            });
        }

        req.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };

        next();

    } catch (error) {
        if (error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError') {
            return res.status(401).json({
                message: 'Invalid or expired token'
            });
        }

        console.error('Authentication error:', error.message);

        return res.status(500).json({
            message: 'Authentication error'
        });
    }
}

module.exports = authenticateUser;
