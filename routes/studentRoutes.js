
const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const Course = require('../models/courseModel');
const Enrollment = require('../models/enrollmentModel');
const User = require('../models/userModel');
const { getStreakSummary } = require('../utils/streak');

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

router.use(authenticateUser);
router.use(authorizeRole('Student'));

// Helper: Find a course using MongoDB ID or old SQLite ID
async function findCourse(courseId) {
    if (mongoose.isValidObjectId(courseId)) {
        const course = await Course.findById(courseId);
        if (course) return course;
    }

    if (/^\d+$/.test(courseId)) {
        return Course.findOne({ legacyId: Number(courseId) });
    }

    return null;
}

// GET: Browse all courses
router.get('/courses', async (req, res) => {
    try {
        const courses = await Course.find().sort({ _id: 1 }).lean();

        res.json(courses.map(course => ({
            ...course,
            id: course._id.toString()
        })));

    } catch (error) {
        console.error('Student courses error:', error.message);
        res.status(500).json({
            message: 'Error fetching courses'
        });
    }
});

// POST: Enroll in a course
router.post('/enroll/:courseId', async (req, res) => {
    try {
        const course = await findCourse(req.params.courseId);

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        const existingEnrollment = await Enrollment.findOne({
            studentId: req.user.id,
            courseId: course._id
        });

        if (existingEnrollment) {
            return res.status(409).json({
                message: 'You are already enrolled in this course'
            });
        }

        const enrollment = await Enrollment.create({
            studentId: req.user.id,
            courseId: course._id
        });

        res.status(201).json({
            message: 'Successfully enrolled in course',
            enrollment
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'You are already enrolled in this course'
            });
        }

        console.error('Enrollment error:', error.message);
        res.status(500).json({
            message: 'Error enrolling in course'
        });
    }
});

// GET: View student's enrolled courses
router.get('/my-courses', async (req, res) => {
    try {
        const enrollments = await Enrollment.find({
            studentId: req.user.id
        })
            .populate('courseId')
            .sort({ enrolledAt: -1 })
            .lean();

        const courses = enrollments
            .filter(item => item.courseId)
            .map(item => ({
                ...item.courseId,
                id: item.courseId._id.toString(),
                enrolledAt: item.enrolledAt
            }));

        res.json(courses);

    } catch (error) {
        console.error('My courses error:', error.message);
        res.status(500).json({
            message: 'Error fetching enrolled courses'
        });
    }
});

// GET: View student's daily learning streak
router.get('/streak', async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('currentStreak longestStreak lastStudyDate studyHistory')
            .lean();

        res.json(getStreakSummary(user));
    } catch (error) {
        console.error('Streak fetch error:', error.message);
        res.status(500).json({
            message: 'Error fetching learning streak'
        });
    }
});

module.exports = router;
