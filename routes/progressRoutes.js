
const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const Lesson = require('../models/lessonModel');
const Progress = require('../models/progressModel');
const Enrollment = require('../models/enrollmentModel');
const { recordStudyActivity } = require('../utils/streak');

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

router.use(authenticateUser);
router.use(authorizeRole('Student'));

// Helper: Find lesson using MongoDB ID or old SQLite ID
async function findLesson(lessonId) {
    if (mongoose.isValidObjectId(lessonId)) {
        const lesson = await Lesson.findById(lessonId);
        if (lesson) return lesson;
    }

    if (/^\d+$/.test(lessonId)) {
        return Lesson.findOne({ legacyId: Number(lessonId) });
    }

    return null;
}

// POST: Mark a lesson as completed
router.post('/complete/:lessonId', async (req, res) => {
    try {
        const lesson = await findLesson(req.params.lessonId);

        if (!lesson) {
            return res.status(404).json({
                message: 'Lesson not found'
            });
        }

        const enrollment = await Enrollment.findOne({
            studentId: req.user.id,
            courseId: lesson.courseId
        });

        if (!enrollment) {
            return res.status(403).json({
                message: 'Enroll in this course before completing lessons'
            });
        }

        const existingProgress = await Progress.findOne({
            studentId: req.user.id,
            lessonId: lesson._id
        });

        if (existingProgress) {
            return res.json({
                message: 'Lesson is already marked as completed',
                progress: existingProgress
            });
        }

        const progress = await Progress.create({
            studentId: req.user.id,
            lessonId: lesson._id
        });

        const streak = await recordStudyActivity(req.user.id);

        res.status(201).json({
            message: 'Lesson marked as completed',
            progress,
            streak
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Lesson is already completed'
            });
        }

        console.error('Complete lesson error:', error.message);
        res.status(500).json({
            message: 'Error updating lesson progress'
        });
    }
});

// GET: View progress for a course
router.get('/course/:courseId', async (req, res) => {
    try {
        const courseId = req.params.courseId;

        const Lesson = require('../models/lessonModel');
        const Course = require('../models/courseModel');

        let course = null;

        if (mongoose.isValidObjectId(courseId)) {
            course = await Course.findById(courseId);
        }

        if (!course && /^\d+$/.test(courseId)) {
            course = await Course.findOne({
                legacyId: Number(courseId)
            });
        }

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        const enrollment = await Enrollment.findOne({
            studentId: req.user.id,
            courseId: course._id
        });

        if (!enrollment) {
            return res.status(403).json({
                message: 'You are not enrolled in this course'
            });
        }

        const lessons = await Lesson.find({
            courseId: course._id
        }).sort({ lessonOrder: 1 }).lean();

        const progress = await Progress.find({
            studentId: req.user.id,
            lessonId: { $in: lessons.map(lesson => lesson._id) }
        }).lean();

        const completedIds = new Set(
            progress.map(item => item.lessonId.toString())
        );

        res.json({
            courseId: course._id.toString(),
            totalLessons: lessons.length,
            completedLessons: progress.length,
            progressPercentage: lessons.length
                ? Math.round((progress.length / lessons.length) * 100)
                : 0,
            lessons: lessons.map(lesson => ({
                id: lesson._id.toString(),
                title: lesson.title,
                lessonOrder: lesson.lessonOrder,
                completed: completedIds.has(lesson._id.toString())
            }))
        });

    } catch (error) {
        console.error('Fetch progress error:', error.message);
        res.status(500).json({
            message: 'Error fetching progress'
        });
    }
});

module.exports = router;
