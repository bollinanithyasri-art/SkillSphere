const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const Feedback = require('../models/feedbackModel');
const Course = require('../models/courseModel');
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

function serializeFeedback(item) {
    return {
        id: item._id.toString(),
        courseId: item.courseId.toString(),
        studentId: item.studentId?._id?.toString() || item.studentId?.toString() || '',
        studentName: item.studentId?.name || 'Student',
        rating: item.rating,
        comment: item.comment,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
    };
}

// GET: View feedback & rating summary for a course
router.get(
    '/course/:courseId',
    authorizeRole('Student', 'Instructor', 'Admin'),
    async (req, res) => {
        try {
            const course = await findCourse(req.params.courseId);
            if (!course) {
                return res.status(404).json({ message: 'Course not found' });
            }

            if (
                req.user.role === 'Instructor' &&
                String(course.instructorId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only view feedback for your own courses'
                });
            }

            const docs = await Feedback.find({ courseId: course._id })
                .populate('studentId', 'name')
                .sort({ updatedAt: -1 })
                .lean();

            const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            let sum = 0;

            for (const d of docs) {
                const r = Math.min(5, Math.max(1, Math.round(d.rating)));
                distribution[r]++;
                sum += d.rating;
            }

            const totalReviews = docs.length;
            const averageRating = totalReviews
                ? Number((sum / totalReviews).toFixed(1))
                : 0;

            const reviews = docs.map(serializeFeedback);
            const myFeedback = reviews.find(r => r.studentId === req.user.id) || null;

            res.json({
                courseId: course._id.toString(),
                averageRating,
                totalReviews,
                distribution,
                myFeedback,
                reviews
            });
        } catch (error) {
            console.error('Fetch feedback error:', error.message);
            res.status(500).json({ message: 'Error fetching course feedback' });
        }
    }
);

// POST: Submit or update feedback for a course (Student enrolled only)
router.post(
    '/course/:courseId',
    authorizeRole('Student'),
    async (req, res) => {
        try {
            const course = await findCourse(req.params.courseId);
            if (!course) {
                return res.status(404).json({ message: 'Course not found' });
            }

            const enrollment = await Enrollment.findOne({
                studentId: req.user.id,
                courseId: course._id
            });
            if (!enrollment) {
                return res.status(403).json({
                    message: 'Please enroll in this course before submitting feedback'
                });
            }

            const rating = Number(req.body?.rating);
            const comment = typeof req.body?.comment === 'string'
                ? req.body.comment.trim()
                : '';

            if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
                return res.status(400).json({
                    message: 'Please select a star rating from 1 to 5'
                });
            }

            if (comment.length < 5 || comment.length > 1000) {
                return res.status(400).json({
                    message: 'Feedback comment must contain 5 to 1000 characters'
                });
            }

            const existing = await Feedback.findOne({
                courseId: course._id,
                studentId: req.user.id
            });

            let saved;
            let statusCode = 201;
            let message = 'Thank you! Your feedback has been submitted.';

            if (existing) {
                existing.rating = rating;
                existing.comment = comment;
                existing.updatedAt = new Date();
                saved = await existing.save();
                statusCode = 200;
                message = 'Your feedback has been updated.';
            } else {
                saved = await Feedback.create({
                    courseId: course._id,
                    studentId: req.user.id,
                    rating,
                    comment
                });
            }

            await saved.populate('studentId', 'name');

            res.status(statusCode).json({
                message,
                feedback: serializeFeedback(saved)
            });
        } catch (error) {
            console.error('Submit feedback error:', error.message);
            res.status(500).json({ message: 'Error submitting course feedback' });
        }
    }
);

// DELETE: Delete own feedback (Student) or any feedback (Admin)
router.delete(
    '/:feedbackId',
    authorizeRole('Student', 'Admin'),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.feedbackId)) {
                return res.status(400).json({ message: 'Invalid feedback ID' });
            }

            const feedback = await Feedback.findById(req.params.feedbackId);
            if (!feedback) {
                return res.status(404).json({ message: 'Feedback not found' });
            }

            if (
                req.user.role !== 'Admin' &&
                String(feedback.studentId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only delete your own feedback'
                });
            }

            await Feedback.deleteOne({ _id: feedback._id });
            res.json({ message: 'Feedback deleted successfully' });
        } catch (error) {
            console.error('Delete feedback error:', error.message);
            res.status(500).json({ message: 'Error deleting feedback' });
        }
    }
);

module.exports = router;
