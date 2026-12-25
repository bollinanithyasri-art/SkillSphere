const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');
const User = require('../models/userModel');

router.get('/me', authenticateUser, async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password')
            .lean();

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            message: 'Profile fetched successfully',
            user: {
                id: user.legacyId ?? user._id.toString(),
                mongo_id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                created_at: user.createdAt
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching profile' });
    }
});

router.get(
    '/student-dashboard',
    authenticateUser,
    authorizeRole('Student'),
    (req, res) => {
        res.json({
            message: 'Welcome to Student Dashboard',
            role: req.user.role
        });
    }
);

router.get(
    '/instructor-dashboard',
    authenticateUser,
    authorizeRole('Instructor'),
    (req, res) => {
        res.json({
            message: 'Welcome to Instructor Dashboard',
            role: req.user.role
        });
    }
);

router.get(
    '/admin-dashboard',
    authenticateUser,
    authorizeRole('Admin'),
    (req, res) => {
        res.json({
            message: 'Welcome to Admin Dashboard',
            role: req.user.role
        });
    }
);

module.exports = router;
