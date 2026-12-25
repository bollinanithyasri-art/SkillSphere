const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');
const upload = require('../middleware/uploadMiddleware');

const Resource = require('../models/resourceModel');
const Course = require('../models/courseModel');
const Enrollment = require('../models/enrollmentModel');

async function findDocument(Model, id) {
    if (mongoose.isValidObjectId(id)) {
        const document = await Model.findById(id);
        if (document) return document;
    }

    if (/^\d+$/.test(id)) {
        return Model.findOne({ legacyId: Number(id) });
    }

    return null;
}

function getFilePath(fileName) {
    return path.join(__dirname, '..', 'uploads', path.basename(fileName));
}

// Instructor uploads a resource
router.post(
    '/course/:courseId',
    authenticateUser,
    authorizeRole('Instructor'),
    upload.single('resource'),
    async (req, res) => {
        try {
            const { title } = req.body;

            if (
                typeof title !== 'string' ||
                !title.trim() ||
                title.trim().length > 150
            ) {
                if (req.file) fs.unlink(getFilePath(req.file.filename), () => {});
                return res.status(400).json({
                    message: 'Resource title must contain 1 to 150 characters'
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: 'Please upload a resource file'
                });
            }

            const course = await findDocument(Course, req.params.courseId);

            if (!course) {
                fs.unlink(getFilePath(req.file.filename), () => {});
                return res.status(404).json({ message: 'Course not found' });
            }

            if (String(course.instructorId) !== req.user.id) {
                fs.unlink(getFilePath(req.file.filename), () => {});
                return res.status(403).json({
                    message: 'You can only upload resources to your own courses'
                });
            }

            const resource = await Resource.create({
                courseId: course._id,
                instructorId: req.user.id,
                title: title.trim(),
                fileName: req.file.originalname,
                filePath: req.file.filename
            });

            res.status(201).json({
                message: 'Resource uploaded successfully',
                resource: {
                    id: resource._id.toString(),
                    course_id: course._id.toString(),
                    title: resource.title,
                    file_name: resource.fileName
                }
            });
        } catch (error) {
            if (req.file) fs.unlink(getFilePath(req.file.filename), () => {});
            console.error(error);
            res.status(500).json({ message: 'Failed to upload resource' });
        }
    }
);

// Student, Instructor (own course), or Admin views resources
router.get(
    '/course/:courseId',
    authenticateUser,
    authorizeRole('Student', 'Instructor', 'Admin'),
    async (req, res) => {
        try {
            const course = await findDocument(Course, req.params.courseId);

            if (!course) {
                return res.status(404).json({ message: 'Course not found' });
            }

            if (req.user.role === 'Student') {
                const enrollment = await Enrollment.findOne({
                    studentId: req.user.id,
                    courseId: course._id
                });

                if (!enrollment) {
                    return res.status(403).json({
                        message: 'Please enroll in this course to view resources'
                    });
                }
            } else if (
                req.user.role === 'Instructor' &&
                String(course.instructorId) !== req.user.id
            ) {
                return res.status(403).json({
                    message: 'You can only view resources for your own courses'
                });
            }
            // Student must be enrolled; Instructors can view only their own courses

            const resources = await Resource.find({ courseId: course._id })
                .sort({ uploadedAt: -1 })
                .lean();

            res.json({
                message: 'Resources retrieved successfully',
                course_id: course._id.toString(),
                total_resources: resources.length,
                resources: resources.map(resource => ({
                    id: resource._id.toString(),
                    course_id: resource.courseId.toString(),
                    title: resource.title,
                    file_name: resource.fileName,
                    uploaded_at: resource.uploadedAt
                }))
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Failed to retrieve resources' });
        }
    }
);

// Student, Instructor (own course), or Admin downloads a resource
router.get(
    '/download/:resourceId',
    authenticateUser,
    authorizeRole('Student', 'Instructor', 'Admin'),
    async (req, res) => {
        try {
            const resource = await findDocument(Resource, req.params.resourceId);

            if (!resource) {
                return res.status(404).json({ message: 'Resource not found' });
            }

            if (req.user.role === 'Student') {
                const enrollment = await Enrollment.findOne({
                    studentId: req.user.id,
                    courseId: resource.courseId
                });

                if (!enrollment) {
                    return res.status(403).json({
                        message: 'Please enroll in this course to download resources'
                    });
                }
            } else if (req.user.role === 'Instructor') {
                const course = await Course.findById(resource.courseId);
                if (!course || String(course.instructorId) !== req.user.id) {
                    return res.status(403).json({
                        message: 'You can only download resources from your own courses'
                    });
                }
            }

            const filePath = getFilePath(resource.filePath);

            if (!fs.existsSync(filePath)) {
                return res.status(404).json({
                    message: 'Uploaded file not found on server'
                });
            }

            res.download(filePath, resource.fileName, error => {
                if (error && !res.headersSent) {
                    res.status(500).json({
                        message: 'Failed to download resource'
                    });
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Failed to download resource' });
        }
    }
);

// Instructor or Admin deletes a resource
router.delete(
    '/:resourceId',
    authenticateUser,
    authorizeRole('Instructor', 'Admin'),
    async (req, res) => {
        try {
            const resource = await findDocument(Resource, req.params.resourceId);

            if (!resource) {
                return res.status(404).json({ message: 'Resource not found' });
            }

            const course = await Course.findById(resource.courseId);

            if (
                req.user.role !== 'Admin' &&
                (!course || String(course.instructorId) !== req.user.id)
            ) {
                return res.status(403).json({
                    message: 'You can only delete resources from your own courses'
                });
            }

            const filePath = getFilePath(resource.filePath);

            await Resource.deleteOne({ _id: resource._id });

            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

            res.json({
                message: 'Resource deleted successfully',
                resource_id: resource._id.toString()
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Failed to delete resource' });
        }
    }
);

module.exports = router;
