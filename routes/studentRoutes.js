
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

const enrollmentModel = require('../models/enrollmentModel');
const courseModel = require('../models/courseModel');

// GET: View all available courses
router.get('/courses', authenticateUser, authorizeRole('Student'), async (req, res) => {
    try {
        const courses = await courseModel.getAllCourses();

        res.status(200).json({
            message: 'Available courses retrieved successfully',
            courses: courses
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to retrieve courses',
            error: error.message
        });
    }
});

// POST: Enroll in a course
router.post('/enroll/:courseId', authenticateUser, authorizeRole('Student'), async (req, res) => {
    try {
        const courseId = Number(req.params.courseId);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: 'Invalid course ID'
            });
        }

        // Check whether course exists
        const course = await courseModel.getCourseById(courseId);

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        // Check duplicate enrollment
        const existingEnrollment = await enrollmentModel.checkEnrollment(
            req.user.id,
            courseId
        );

        if (existingEnrollment) {
            return res.status(409).json({
                message: 'You are already enrolled in this course'
            });
        }

        const enrollmentId = await enrollmentModel.enrollStudent(
            req.user.id,
            courseId
        );

        res.status(201).json({
            message: 'Course enrollment successful',
            enrollmentId: enrollmentId,
            course: course.title
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to enroll in course',
            error: error.message
        });
    }
});

// GET: View student's enrolled courses
router.get('/my-courses', authenticateUser, authorizeRole('Student'), async (req, res) => {
    try {
        const enrollments = await enrollmentModel.getStudentEnrollments(
            req.user.id
        );

        res.status(200).json({
            message: 'Your enrolled courses retrieved successfully',
            enrollments: enrollments
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to retrieve enrolled courses',
            error: error.message
        });
    }
});

module.exports = router;
