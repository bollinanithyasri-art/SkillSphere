
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

const lessonModel = require('../models/lessonModel');
const courseModel = require('../models/courseModel');
const enrollmentModel = require('../models/enrollmentModel');

// POST: Instructor adds a lesson to their own course
router.post(
    '/course/:courseId',
    authenticateUser,
    authorizeRole('Instructor'),
    async (req, res) => {
        try {
            const courseId = Number(req.params.courseId);
            const { title, description, lesson_order } = req.body;

            if (!Number.isInteger(courseId) || courseId <= 0) {
                return res.status(400).json({
                    message: 'Invalid course ID'
                });
            }

            if (
                !title ||
                typeof title !== 'string' ||
                !title.trim() ||
                !Number.isInteger(lesson_order) ||
                lesson_order <= 0
            ) {
                return res.status(400).json({
                    message: 'Valid title and positive lesson_order are required'
                });
            }

            if (
                description !== undefined &&
                typeof description !== 'string'
            ) {
                return res.status(400).json({
                    message: 'Description must be text'
                });
            }

            const course = await courseModel.getCourseById(courseId);

            if (!course) {
                return res.status(404).json({
                    message: 'Course not found'
                });
            }

            if (course.instructor_id !== req.user.id) {
                return res.status(403).json({
                    message: 'You can only add lessons to your own courses'
                });
            }

            const lessonId = await lessonModel.addLesson({
                course_id: courseId,
                title: title.trim(),
                description: description || '',
                lesson_order: lesson_order
            });

            res.status(201).json({
                message: 'Lesson added successfully',
                lesson: {
                    id: lessonId,
                    course_id: courseId,
                    title: title.trim(),
                    description: description || '',
                    lesson_order: lesson_order
                }
            });

        } catch (error) {
            if (error.message.includes('UNIQUE constraint failed')) {
                return res.status(409).json({
                    message: 'This lesson order already exists in this course'
                });
            }

            res.status(500).json({
                message: 'Failed to add lesson',
                error: error.message
            });
        }
    }
);

// GET: Student views lessons in an enrolled course
router.get(
    '/course/:courseId',
    authenticateUser,
    authorizeRole('Student'),
    async (req, res) => {
        try {
            const courseId = Number(req.params.courseId);

            if (!Number.isInteger(courseId) || courseId <= 0) {
                return res.status(400).json({
                    message: 'Invalid course ID'
                });
            }

            const course = await courseModel.getCourseById(courseId);

            if (!course) {
                return res.status(404).json({
                    message: 'Course not found'
                });
            }

            const enrollment = await enrollmentModel.checkEnrollment(
                req.user.id,
                courseId
            );

            if (!enrollment) {
                return res.status(403).json({
                    message: 'Please enroll in this course to view its lessons'
                });
            }

            const lessons = await lessonModel.getLessonsByCourse(courseId);

            res.status(200).json({
                message: 'Lessons retrieved successfully',
                course_id: courseId,
                total_lessons: lessons.length,
                lessons: lessons
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to retrieve lessons',
                error: error.message
            });
        }
    }
);

module.exports = router;
