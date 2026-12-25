
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const multer = require('multer');
const connectDatabase = require('./config/database');
const PlatformSetting = require('./models/platformModel');

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (
    process.env.CLIENT_URL || 'http://localhost:5173'
).split(',').map(origin => origin.trim());

app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api/courses', require('./courses'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/instructor/courses', require('./routes/instructorCourseRoutes'));
app.use('/api/student', require('./routes/studentRoutes'));
app.use('/api/lessons', require('./routes/lessonRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/resources', require('./routes/resourceRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Home
app.get('/', (req, res) => {
    res.send('Welcome to SkillSphere Online Learning Platform');
});

// About / Platform info (public)
app.get('/about', async (req, res) => {
    try {
        const setting = await PlatformSetting.findOne({ key: 'default' }).lean();
        res.json({
            project: setting?.projectName || 'SkillSphere',
            description: setting?.description || 'Online Learning Platform',
            message: setting?.tagline || 'Learn, Grow and Succeed',
            supportEmail: setting?.supportEmail || 'support@skillsphere.edu',
            announcement: setting?.announcement || '',
            allowStudentRegistration: setting?.allowStudentRegistration ?? true
        });
    } catch {
        res.json({
            project: 'SkillSphere',
            description: 'Online Learning Platform',
            message: 'Learn, Grow and Succeed',
            supportEmail: 'support@skillsphere.edu',
            announcement: '',
            allowStudentRegistration: true
        });
    }
});

// Public access to uploaded files is disabled.
// Resource downloads will use the protected resource API.

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        message: 'Route not found',
        requestedURL: req.originalUrl,
        method: req.method
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err.message);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                message: 'File is too large. Maximum allowed size is 10 MB.'
            });
        }
        return res.status(400).json({
            message: err.message || 'File upload error'
        });
    }

    res.status(err.status || 500).json({
        message: err.status ? err.message : 'Internal server error'
    });
});

// Connect MongoDB before starting server
connectDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log('------------------------------------');
            console.log('SkillSphere Server Started');
            console.log(`Server URL: http://localhost:${PORT}`);
            console.log('Database: MongoDB Atlas');
            console.log('Student API: /api/student');
            console.log('Instructor API: /api/instructor/courses');
            console.log('Lesson API: /api/lessons');
            console.log('Progress API: /api/progress');
            console.log('Resource API: /api/resources');
            console.log('Feedback API: /api/feedback');
            console.log('Admin API: /api/admin');
            console.log('------------------------------------');
        });
    })
    .catch(() => {
        console.error('Server startup stopped because MongoDB is unavailable.');
        process.exit(1);
    });
