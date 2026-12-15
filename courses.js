
const express = require('express');

const router = express.Router();

const validateCourse = require('./middleware/validateCourse');

const courseModel = require('./models/courseModel');

// GET - Display all courses, search and filter
router.get('/', async (req, res) => {
    try {
        const { category, search } = req.query;

        if (
            (category && typeof category !== 'string') ||
            (search && typeof search !== 'string')
        ) {
            return res.status(400).json({
                message: 'Category and search must be text values'
            });
        }

        const courses = await courseModel.getAllCourses(
            category,
            search
        );

        res.status(200).json({
            message: 'Courses fetched successfully',
            total: courses.length,
            courses: courses
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error fetching courses',
            error: error.message
        });
    }
});

// GET - Display one course by ID
router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Course ID must be a positive number'
            });
        }

        const course = await courseModel.getCourseById(id);

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        res.status(200).json({
            message: 'Course fetched successfully',
            course: course
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error fetching course',
            error: error.message
        });
    }
});

// POST - Add a new course
router.post('/', validateCourse, async (req, res) => {
    try {
        const { title, instructor, category, duration } = req.body;

        const newCourse = {
            title: title.trim(),
            instructor: instructor.trim(),
            category: category.trim(),
            duration: duration.trim()
        };

        const id = await courseModel.addCourse(newCourse);

        const savedCourse = await courseModel.getCourseById(id);

        res.status(201).json({
            message: 'Course added successfully',
            course: savedCourse
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error adding course',
            error: error.message
        });
    }
});

// PUT - Update an existing course
router.put('/:id', validateCourse, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Course ID must be a positive number'
            });
        }

        const existingCourse = await courseModel.getCourseById(id);

        if (!existingCourse) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        const { title, instructor, category, duration } = req.body;

        const updatedCourse = {
            title: title.trim(),
            instructor: instructor.trim(),
            category: category.trim(),
            duration: duration.trim()
        };

        await courseModel.updateCourse(id, updatedCourse);

        const course = await courseModel.getCourseById(id);

        res.status(200).json({
            message: 'Course updated successfully',
            course: course
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error updating course',
            error: error.message
        });
    }
});

// DELETE - Delete a course
router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Course ID must be a positive number'
            });
        }

        const course = await courseModel.getCourseById(id);

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        await courseModel.deleteCourse(id);

        res.status(200).json({
            message: 'Course deleted successfully',
            course: course
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error deleting course',
            error: error.message
        });
    }
});

module.exports = router;
