
const express = require('express');

const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');
const userModel = require('../models/userModel');

// GET - View logged-in user's profile
router.get('/me', authenticateUser, async (req, res) => {

    try {
        const user = await userModel.getUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            message: 'Profile fetched successfully',
            user: user
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error fetching profile'
        });
    }
});

// GET - Student only
router.get(
    '/student-dashboard',
    authenticateUser,
    authorizeRole('Student'),
    (req, res) => {

        res.status(200).json({
            message: 'Welcome to Student Dashboard',
            role: req.user.role
        });
    }
);

// GET - Instructor only
router.get(
    '/instructor-dashboard',
    authenticateUser,
    authorizeRole('Instructor'),
    (req, res) => {

        res.status(200).json({
            message: 'Welcome to Instructor Dashboard',
            role: req.user.role
        });
    }
);

// GET - Admin only
router.get(
    '/admin-dashboard',
    authenticateUser,
    authorizeRole('Admin'),
    (req, res) => {

        res.status(200).json({
            message: 'Welcome to Admin Dashboard',
            role: req.user.role
        });
    }
);

module.exports = router;
