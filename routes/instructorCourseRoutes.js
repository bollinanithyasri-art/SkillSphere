
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

const userModel = require('../models/userModel');
const courseModel = require('../models/courseModel');

// POST: Create a new course
router.post(
    '/',
    authenticateUser,
    authorizeRole('Instructor'),
    async (req, res) => {
        try {
            const { title, category, duration } = req.body;

            if (!title || !category || !duration) {
                return res.status(400).json({
                    message: 'Title, category and duration are required'
                });
            }

            const instructor = await userModel.getUserById(req.user.id);

            if (!instructor) {
                return res.status(404).json({
                    message: 'Instructor not found'
                });
            }

            const course = {
                title: title.trim(),
                instructor: instructor.name,
                category: category.trim(),
                duration: duration.trim(),
                instructor_id: instructor.id
            };

            const courseId = await courseModel.addCourse(course);

            res.status(201).json({
                message: 'Course created successfully',
                courseId: courseId,
                course: course
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to create course',
                error: error.message
            });
        }
    }
);

// GET: View instructor's own courses
router.get(
    '/',
    authenticateUser,
    authorizeRole('Instructor'),
    async (req, res) => {
        try {
            const courses = await courseModel.getCoursesByInstructor(
                req.user.id
            );

            res.status(200).json({
                message: 'Your courses retrieved successfully',
                courses: courses
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to retrieve courses',
                error: error.message
            });
        }
    }
);

// PUT: Update instructor's own course
router.put(
    '/:id',
    authenticateUser,
    authorizeRole('Instructor'),
    async (req, res) => {
        try {
            const { title, category, duration } = req.body;
            const courseId = Number(req.params.id);

            if (!Number.isInteger(courseId) || courseId <= 0) {
                return res.status(400).json({
                    message: 'Invalid course ID'
                });
            }

            if (!title || !category || !duration) {
                return res.status(400).json({
                    message: 'Title, category and duration are required'
                });
            }

            const instructor = await userModel.getUserById(req.user.id);

            const changes = await courseModel.updateCourseByInstructor(
                courseId,
                req.user.id,
                {
                    title: title.trim(),
                    instructor: instructor.name,
                    category: category.trim(),
                    duration: duration.trim()
                }
            );

            if (changes === 0) {
                return res.status(404).json({
                    message: 'Course not found or you do not own this course'
                });
            }

            res.status(200).json({
                message: 'Course updated successfully'
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to update course',
                error: error.message
            });
        }
    }
);

// DELETE: Delete instructor's own course
router.delete(
    '/:id',
    authenticateUser,
    authorizeRole('Instructor'),
    async (req, res) => {
        try {
            const courseId = Number(req.params.id);

            if (!Number.isInteger(courseId) || courseId <= 0) {
                return res.status(400).json({
                    message: 'Invalid course ID'
                });
            }

            const changes = await courseModel.deleteCourseByInstructor(
                courseId,
                req.user.id
            );

            if (changes === 0) {
                return res.status(404).json({
                    message: 'Course not found or you do not own this course'
                });
            }

            res.status(200).json({
                message: 'Course deleted successfully'
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to delete course',
                error: error.message
            });
        }
    }
);

module.exports = router;
