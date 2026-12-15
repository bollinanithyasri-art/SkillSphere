
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

const progressModel = require('../models/progressModel');
const lessonModel = require('../models/lessonModel');
const enrollmentModel = require('../models/enrollmentModel');

// POST: Mark a lesson as completed
router.post(
    '/complete/:lessonId',
    authenticateUser,
    authorizeRole('Student'),
    async (req, res) => {
        try {
            const lessonId = Number(req.params.lessonId);

            if (!Number.isInteger(lessonId) || lessonId <= 0) {
                return res.status(400).json({
                    message: 'Invalid lesson ID'
                });
            }

            const lesson = await lessonModel.getLessonById(lessonId);

            if (!lesson) {
                return res.status(404).json({
                    message: 'Lesson not found'
                });
            }

            const enrollment = await enrollmentModel.checkEnrollment(
                req.user.id,
                lesson.course_id
            );

            if (!enrollment) {
                return res.status(403).json({
                    message: 'Please enroll in this course first'
                });
            }

            await progressModel.markLessonCompleted(
                req.user.id,
                lessonId
            );

            res.status(201).json({
                message: 'Lesson marked as completed successfully',
                lesson_id: lessonId
            });

        } catch (error) {
            if (error.message.includes('UNIQUE constraint failed')) {
                return res.status(409).json({
                    message: 'You have already completed this lesson'
                });
            }

            res.status(500).json({
                message: 'Failed to mark lesson as completed',
                error: error.message
            });
        }
    }
);

// GET: View student learning progress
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

            const enrollment = await enrollmentModel.checkEnrollment(
                req.user.id,
                courseId
            );

            if (!enrollment) {
                return res.status(403).json({
                    message: 'Please enroll in this course first'
                });
            }

            const lessons = await progressModel.getStudentProgress(
                req.user.id,
                courseId
            );

            const totalLessons = lessons.length;

            const completedLessons = lessons.filter(
                lesson => lesson.completed === 1
            ).length;

            const percentage = totalLessons === 0
                ? 0
                : Math.round((completedLessons / totalLessons) * 100);

            res.status(200).json({
                message: 'Learning progress retrieved successfully',
                course_id: courseId,
                total_lessons: totalLessons,
                completed_lessons: completedLessons,
                pending_lessons: totalLessons - completedLessons,
                completion_percentage: percentage,
                lessons: lessons
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to retrieve learning progress',
                error: error.message
            });
        }
    }
);

module.exports = router;
