
const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const Course = require('../models/courseModel');
const Lesson = require('../models/lessonModel');
const Enrollment = require('../models/enrollmentModel');

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

router.use(authenticateUser);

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

function sanitizeQuiz(rawQuiz) {
    if (!Array.isArray(rawQuiz)) return undefined;
    return rawQuiz
        .filter(q =>
            q &&
            typeof q.question === 'string' &&
            q.question.trim() &&
            Array.isArray(q.options) &&
            q.options.filter(o => typeof o === 'string' && o.trim()).length >= 2
        )
        .map(q => {
            const cleanOptions = q.options.map(o => String(o).trim()).filter(Boolean);
            const rawIdx = Number(q.correctIndex);
            const correctIndex = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < cleanOptions.length
                ? rawIdx
                : 0;
            return {
                question: q.question.trim(),
                options: cleanOptions,
                correctIndex,
                explanation: typeof q.explanation === 'string' ? q.explanation.trim() : ''
            };
        });
}

// POST: Add a lesson to a course
router.post(
    '/course/:courseId',
    authorizeRole('Instructor', 'Admin'),
    async (req, res) => {
        try {
            const { title, description, lessonOrder, content, quiz } = req.body;

            if (
                typeof title !== 'string' ||
                !title.trim() ||
                !Number.isInteger(Number(lessonOrder)) ||
                Number(lessonOrder) < 1
            ) {
                return res.status(400).json({
                    message: 'Valid lesson title and lesson order are required'
                });
            }

            const course = await findCourse(req.params.courseId);

            if (!course) {
                return res.status(404).json({
                    message: 'Course not found'
                });
            }

            if (
                req.user.role !== 'Admin' &&
                String(course.instructorId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only add lessons to your own courses'
                });
            }

            const cleanQuiz = sanitizeQuiz(quiz);

            const lesson = await Lesson.create({
                courseId: course._id,
                title: title.trim(),
                description: typeof description === 'string'
                    ? description.trim()
                    : '',
                lessonOrder: Number(lessonOrder),
                content: typeof content === 'string' ? content.trim() : '',
                quiz: cleanQuiz ?? []
            });

            res.status(201).json({
                message: 'Lesson added successfully',
                lesson: {
                    ...lesson.toObject(),
                    id: lesson._id.toString()
                }
            });

        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    message: 'This lesson order is already used in the course'
                });
            }

            console.error('Add lesson error:', error.message);
            res.status(500).json({
                message: 'Error adding lesson'
            });
        }
    }
);

// GET: View lessons in a course
router.get(
    '/course/:courseId',
    authorizeRole('Student', 'Instructor', 'Admin'),
    async (req, res) => {
        try {
            const course = await findCourse(req.params.courseId);

            if (!course) {
                return res.status(404).json({
                    message: 'Course not found'
                });
            }

            if (req.user.role === 'Student') {
                const enrollment = await Enrollment.findOne({
                    studentId: req.user.id,
                    courseId: course._id
                });

                if (!enrollment) {
                    return res.status(403).json({
                        message: 'Enroll in this course to view its lessons'
                    });
                }
            }

            if (
                req.user.role === 'Instructor' &&
                String(course.instructorId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only view lessons in your own courses'
                });
            }

            const lessons = await Lesson.find({
                courseId: course._id
            })
                .sort({ lessonOrder: 1 })
                .lean();

            res.json(lessons.map(lesson => ({
                ...lesson,
                id: lesson._id.toString()
            })));

        } catch (error) {
            console.error('Fetch lessons error:', error.message);
            res.status(500).json({
                message: 'Error fetching lessons'
            });
        }
    }
);

const Progress = require('../models/progressModel');
const { recordStudyActivity } = require('../utils/streak');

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

// PUT: Update a lesson
router.put(
    '/:lessonId',
    authorizeRole('Instructor', 'Admin'),
    async (req, res) => {
        try {
            const { title, description, lessonOrder, content, quiz } = req.body;

            if (
                typeof title !== 'string' ||
                !title.trim() ||
                !Number.isInteger(Number(lessonOrder)) ||
                Number(lessonOrder) < 1
            ) {
                return res.status(400).json({
                    message: 'Valid lesson title and lesson order are required'
                });
            }

            const lesson = await findLesson(req.params.lessonId);

            if (!lesson) {
                return res.status(404).json({
                    message: 'Lesson not found'
                });
            }

            const course = await Course.findById(lesson.courseId);

            if (!course) {
                return res.status(404).json({
                    message: 'Associated course not found'
                });
            }

            if (
                req.user.role !== 'Admin' &&
                String(course.instructorId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only edit lessons in your own courses'
                });
            }

            lesson.title = title.trim();
            lesson.description = typeof description === 'string'
                ? description.trim()
                : '';
            lesson.lessonOrder = Number(lessonOrder);

            if (typeof content === 'string') {
                lesson.content = content.trim();
            }

            if (Array.isArray(quiz)) {
                lesson.quiz = sanitizeQuiz(quiz) ?? [];
            }

            await lesson.save();

            res.json({
                message: 'Lesson updated successfully',
                lesson: {
                    ...lesson.toObject(),
                    id: lesson._id.toString()
                }
            });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    message: 'This lesson order is already used in the course'
                });
            }

            console.error('Update lesson error:', error.message);
            res.status(500).json({
                message: 'Error updating lesson'
            });
        }
    }
);

// DELETE: Delete a lesson and its progress records
router.delete(
    '/:lessonId',
    authorizeRole('Instructor', 'Admin'),
    async (req, res) => {
        try {
            const lesson = await findLesson(req.params.lessonId);

            if (!lesson) {
                return res.status(404).json({
                    message: 'Lesson not found'
                });
            }

            const course = await Course.findById(lesson.courseId);

            if (
                course &&
                req.user.role !== 'Admin' &&
                String(course.instructorId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only delete lessons in your own courses'
                });
            }

            await Promise.all([
                Progress.deleteMany({ lessonId: lesson._id }),
                Lesson.deleteOne({ _id: lesson._id })
            ]);

            res.json({
                message: 'Lesson deleted successfully',
                lessonId: lesson._id.toString()
            });
        } catch (error) {
            console.error('Delete lesson error:', error.message);
            res.status(500).json({
                message: 'Error deleting lesson'
            });
        }
    }
);

// POST: Submit MCQ practice answers for a lesson
router.post(
    '/:lessonId/quiz/submit',
    authorizeRole('Student', 'Instructor', 'Admin'),
    async (req, res) => {
        try {
            const lesson = await findLesson(req.params.lessonId);

            if (!lesson) {
                return res.status(404).json({ message: 'Lesson not found' });
            }

            if (req.user.role === 'Student') {
                const enrollment = await Enrollment.findOne({
                    studentId: req.user.id,
                    courseId: lesson.courseId
                });
                if (!enrollment) {
                    return res.status(403).json({
                        message: 'Enroll in this course to practice its quiz'
                    });
                }
            }

            const questions = Array.isArray(lesson.quiz) ? lesson.quiz : [];
            if (questions.length === 0) {
                return res.status(400).json({
                    message: 'This lesson does not have MCQ practice questions yet'
                });
            }

            const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
            let score = 0;

            const results = questions.map((q, idx) => {
                const selectedIndex = Number(answers[idx]);
                const hasAnswer = Number.isInteger(selectedIndex) && selectedIndex >= 0;
                const isCorrect = hasAnswer && selectedIndex === q.correctIndex;
                if (isCorrect) score++;
                return {
                    questionIndex: idx,
                    selectedIndex: hasAnswer ? selectedIndex : null,
                    correctIndex: q.correctIndex,
                    isCorrect,
                    explanation: q.explanation || ''
                };
            });

            const total = questions.length;
            const percentage = Math.round((score / total) * 100);
            const streak = req.user.role === 'Student'
                ? await recordStudyActivity(req.user.id)
                : null;

            res.json({
                lessonId: lesson._id.toString(),
                score,
                total,
                percentage,
                passed: percentage >= 60,
                results,
                streak
            });
        } catch (error) {
            console.error('Submit quiz error:', error.message);
            res.status(500).json({ message: 'Error grading quiz submission' });
        }
    }
);

module.exports = router;
