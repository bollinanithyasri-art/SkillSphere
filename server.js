
require('dotenv').config();

const express = require('express');
const app = express();

const PORT = process.env.PORT || 3000;

// Database
const { initializeDatabase } = require('./config/database');

// Import routes
const courseRoutes = require('./courses');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const instructorCourseRoutes = require('./routes/instructorCourseRoutes');
const studentRoutes = require('./routes/studentRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const progressRoutes = require('./routes/progressRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Middleware: Parse incoming request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Home route
app.get('/', (req, res) => {
    res.send('Welcome to SkillSphere Online Learning Platform');
});

// About route
app.get('/about', (req, res) => {
    res.json({
        project: 'SkillSphere',
        description: 'Online Learning Platform',
        message: 'Learn, Grow and Succeed'
    });
});

// API routes
app.use('/api/courses', courseRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/instructor/courses', instructorCourseRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/admin', adminRoutes);

// Uploaded files are NOT publicly accessible.
// Use the authenticated resource download API instead.

// 404 route
app.use((req, res) => {
    res.status(404).json({
        message: 'Route not found',
        requestedURL: req.originalUrl,
        method: req.method
    });
});

// Initialize database and start server
initializeDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log('------------------------------------');
            console.log('SkillSphere Server Started');
            console.log(`Server URL: http://localhost:${PORT}`);
            console.log('Student API: /api/student');
            console.log('Instructor API: /api/instructor/courses');
            console.log('Lesson API: /api/lessons');
            console.log('Progress API: /api/progress');
            console.log('Resource API: /api/resources');
            console.log('Admin API: /api/admin');
            console.log('------------------------------------');
        });
    })
    .catch((error) => {
        console.error('Database initialization failed:', error.message);
    });
