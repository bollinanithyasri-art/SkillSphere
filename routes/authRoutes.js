
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const router = express.Router();

const userModel = require('../models/userModel');
const validateUser = require('../middleware/validateUser');

// POST - Register a new user
router.post('/register', validateUser, async (req, res) => {

    try {
        const { name, email, password, role } = req.body;

        const existingUser = await userModel.getUserByEmail(
            email.trim().toLowerCase()
        );

        if (existingUser) {
            return res.status(409).json({
                message: 'Email is already registered'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            role: role
        };

        const userId = await userModel.createUser(newUser);

        const savedUser = await userModel.getUserById(userId);

        res.status(201).json({
            message: 'User registered successfully',
            user: savedUser
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        res.status(500).json({
            message: 'Error registering user'
        });
    }
});


// POST - Login an existing user
router.post('/login', async (req, res) => {

    try {
        const { email, password } = req.body;

        // Check required fields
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

        // Find user by email
        const user = await userModel.getUserByEmail(
            email.trim().toLowerCase()
        );

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Compare entered password with hashed password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Create JWT token
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1h'
            }
        );

        // Get user details without password
        const userDetails = await userModel.getUserById(user.id);

        res.status(200).json({
            message: 'Login successful',
            token: token,
            user: userDetails
        });

    } catch (error) {
        console.error('Login error:', error.message);

        res.status(500).json({
            message: 'Error logging in'
        });
    }
});

module.exports = router;
