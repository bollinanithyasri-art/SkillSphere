
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/userModel');
const PlatformSetting = require('../models/platformModel');

const router = express.Router();

// ==========================================
// POST: Register a new Student
// ==========================================
router.post('/register', async (req, res) => {
    try {
        const setting = await PlatformSetting.findOne({ key: 'default' }).lean();
        if (setting && setting.allowStudentRegistration === false) {
            return res.status(403).json({
                message: 'New student registration is currently paused by the administrator.'
            });
        }

        const { name, email, password } = req.body;

        if (
            typeof name !== 'string' ||
            name.trim().length < 2 ||
            name.trim().length > 50
        ) {
            return res.status(400).json({
                message: 'Name must contain 2 to 50 characters'
            });
        }

        if (
            typeof email !== 'string' ||
            email.trim().length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                message: 'Please provide a valid email address'
            });
        }

        if (
            typeof password !== 'string' ||
            password.length < 8 ||
            password.length > 72
        ) {
            return res.status(400).json({
                message: 'Password must contain 8 to 72 characters'
            });
        }

        if (req.body.role && req.body.role !== 'Student') {
            return res.status(403).json({
                message: 'Only Student registration is allowed. Contact Admin for other roles.'
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email is already registered'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword,
            role: 'Student'
        });

        res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: newUser._id.toString(),
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                created_at: newUser.createdAt
            }
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email is already registered'
            });
        }

        res.status(500).json({
            message: 'Error registering user'
        });
    }
});

// ==========================================
// POST: Login an existing user
// ==========================================
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                message: 'Invalid email address'
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET is missing from environment variables');

            return res.status(500).json({
                message: 'Server authentication configuration error'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1h'
            }
        );

        res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                created_at: user.createdAt
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        res.status(500).json({
            message: 'Error logging in'
        });
    }
});

module.exports = router;
