
const express = require('express');
const mongoose = require('mongoose');
const Course = require('./models/courseModel');

const router = express.Router();

// GET: View all courses
router.get('/', async (req, res) => {
    try {
        const courses = await Course.find().sort({ _id: 1 }).lean();

        res.json(courses.map(course => ({
            ...course,
            id: course._id.toString()
        })));

    } catch (error) {
        console.error('Fetch courses error:', error.message);
        res.status(500).json({
            message: 'Error fetching courses'
        });
    }
});

// GET: View one course
router.get('/:courseId', async (req, res) => {
    try {
        const { courseId } = req.params;

        let query = null;

        if (mongoose.isValidObjectId(courseId)) {
            query = { _id: courseId };
        } else if (/^\d+$/.test(courseId)) {
            query = { legacyId: Number(courseId) };
        }

        if (!query) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        const course = await Course.findOne(query).lean();

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        res.json({
            ...course,
            id: course._id.toString()
        });

    } catch (error) {
        console.error('Fetch course error:', error.message);
        res.status(500).json({
            message: 'Error fetching course'
        });
    }
});

module.exports = router;
