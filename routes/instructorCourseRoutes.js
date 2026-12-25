
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const Course = require('../models/courseModel');
const Enrollment = require('../models/enrollmentModel');
const Lesson = require('../models/lessonModel');
const Progress = require('../models/progressModel');
const Resource = require('../models/resourceModel');
const Feedback = require('../models/feedbackModel');
const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

router.use(authenticateUser);
router.use(authorizeRole('Instructor', 'Admin'));

function validCourseData(body) {
    const { title, category, duration } = body;

    return (
        typeof title === 'string' &&
        title.trim().length >= 2 &&
        title.trim().length <= 100 &&
        typeof category === 'string' &&
        category.trim().length > 0 &&
        typeof duration === 'string' &&
        duration.trim().length > 0
    );
}

// GET: View courses belonging to the logged-in instructor (Admin sees all)
router.get('/', async (req, res) => {
    try {
        const filter = req.user.role === 'Admin'
            ? {}
            : { instructorId: req.user.id };

        const courses = await Course.find(filter).sort({ _id: -1 }).lean();
        const courseIds = courses.map(c => c._id);

        const [lessonCounts, resourceCounts, enrollmentCounts] = await Promise.all([
            Lesson.aggregate([
                { $match: { courseId: { $in: courseIds } } },
                { $group: { _id: '$courseId', count: { $sum: 1 } } }
            ]),
            Resource.aggregate([
                { $match: { courseId: { $in: courseIds } } },
                { $group: { _id: '$courseId', count: { $sum: 1 } } }
            ]),
            Enrollment.aggregate([
                { $match: { courseId: { $in: courseIds } } },
                { $group: { _id: '$courseId', count: { $sum: 1 } } }
            ])
        ]);

        const toMap = rows => new Map(rows.map(r => [r._id.toString(), r.count]));
        const lessonMap = toMap(lessonCounts);
        const resourceMap = toMap(resourceCounts);
        const enrollmentMap = toMap(enrollmentCounts);

        res.json(courses.map(course => {
            const idStr = course._id.toString();
            return {
                ...course,
                id: idStr,
                isOwner: true,
                lessonCount: lessonMap.get(idStr) || 0,
                resourceCount: resourceMap.get(idStr) || 0,
                enrollmentCount: enrollmentMap.get(idStr) || 0
            };
        }));

    } catch (error) {
        console.error('Instructor courses error:', error.message);
        res.status(500).json({
            message: 'Error fetching instructor courses'
        });
    }
});

// GET: View students enrolled in a course
router.get('/:courseId/students', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.courseId)) {
            return res.status(400).json({
                message: 'Invalid course ID'
            });
        }

        const filter = { _id: req.params.courseId };
        if (req.user.role !== 'Admin') {
            filter.instructorId = req.user.id;
        }

        const course = await Course.findOne(filter).lean();
        if (!course) {
            return res.status(404).json({
                message: 'Course not found or you do not have permission to view it'
            });
        }

        const lessons = await Lesson.find({ courseId: course._id }).select('_id').lean();
        const lessonIds = lessons.map(l => l._id);

        const enrollments = await Enrollment.find({ courseId: course._id })
            .populate('studentId', 'name email createdAt')
            .sort({ enrolledAt: -1 })
            .lean();

        const studentIds = enrollments
            .filter(e => e.studentId)
            .map(e => e.studentId._id);

        const progressRows = lessonIds.length > 0 && studentIds.length > 0
            ? await Progress.aggregate([
                { $match: { studentId: { $in: studentIds }, lessonId: { $in: lessonIds } } },
                { $group: { _id: '$studentId', completed: { $sum: 1 } } }
            ])
            : [];

        const progressMap = new Map(progressRows.map(r => [r._id.toString(), r.completed]));

        const students = enrollments
            .filter(e => e.studentId)
            .map(e => {
                const completed = progressMap.get(e.studentId._id.toString()) || 0;
                return {
                    id: e.studentId._id.toString(),
                    name: e.studentId.name,
                    email: e.studentId.email,
                    enrolledAt: e.enrolledAt,
                    completedLessons: completed,
                    totalLessons: lessonIds.length,
                    progressPercentage: lessonIds.length
                        ? Math.round((completed / lessonIds.length) * 100)
                        : 0
                };
            });

        res.json({
            courseId: course._id.toString(),
            courseTitle: course.title,
            totalLessons: lessonIds.length,
            totalStudents: students.length,
            students
        });
    } catch (error) {
        console.error('Course students error:', error.message);
        res.status(500).json({
            message: 'Error fetching enrolled students'
        });
    }
});

// POST: Create a course
router.post('/', async (req, res) => {
    try {
        if (!validCourseData(req.body)) {
            return res.status(400).json({
                message: 'Please provide a valid title, category and duration'
            });
        }

        const course = await Course.create({
            title: req.body.title.trim(),
            instructor: req.user.name,
            category: req.body.category.trim(),
            duration: req.body.duration.trim(),
            instructorId: req.user.id
        });

        res.status(201).json({
            message: 'Course created successfully',
            course: {
                ...course.toObject(),
                id: course._id.toString()
            }
        });

    } catch (error) {
        console.error('Create course error:', error.message);
        res.status(500).json({
            message: 'Error creating course'
        });
    }
});

// PUT: Update a course
router.put('/:courseId', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.courseId)) {
            return res.status(400).json({
                message: 'Invalid course ID'
            });
        }

        if (!validCourseData(req.body)) {
            return res.status(400).json({
                message: 'Please provide a valid title, category and duration'
            });
        }

        const filter = { _id: req.params.courseId };

        if (req.user.role !== 'Admin') {
            filter.instructorId = req.user.id;
        }

        const course = await Course.findOneAndUpdate(
            filter,
            {
                title: req.body.title.trim(),
                category: req.body.category.trim(),
                duration: req.body.duration.trim()
            },
            { new: true, runValidators: true }
        );

        if (!course) {
            return res.status(404).json({
                message: 'Course not found or you do not have permission to update it'
            });
        }

        res.json({
            message: 'Course updated successfully',
            course: {
                ...course.toObject(),
                id: course._id.toString()
            }
        });

    } catch (error) {
        console.error('Update course error:', error.message);
        res.status(500).json({
            message: 'Error updating course'
        });
    }
});

// DELETE: Delete a course
router.delete('/:courseId', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.courseId)) {
            return res.status(400).json({
                message: 'Invalid course ID'
            });
        }

        const filter = { _id: req.params.courseId };

        if (req.user.role !== 'Admin') {
            filter.instructorId = req.user.id;
        }

        const course = await Course.findOneAndDelete(filter);

        if (!course) {
            return res.status(404).json({
                message: 'Course not found or you do not have permission to delete it'
            });
        }

        // Remove related learning records and uploaded files
        const [lessons, resources] = await Promise.all([
            Lesson.find({ courseId: course._id }).select('_id'),
            Resource.find({ courseId: course._id }).select('filePath')
        ]);
        const lessonIds = lessons.map(lesson => lesson._id);

        await Promise.all([
            Enrollment.deleteMany({ courseId: course._id }),
            Progress.deleteMany({ lessonId: { $in: lessonIds } }),
            Lesson.deleteMany({ courseId: course._id }),
            Resource.deleteMany({ courseId: course._id }),
            Feedback.deleteMany({ courseId: course._id })
        ]);

        for (const resItem of resources) {
            const filePath = path.join(__dirname, '..', 'uploads', path.basename(resItem.filePath));
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }

        res.json({
            message: 'Course and related learning records deleted successfully'
        });

    } catch (error) {
        console.error('Delete course error:', error.message);
        res.status(500).json({
            message: 'Error deleting course'
        });
    }
});

module.exports = router;
