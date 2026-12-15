
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');
const upload = require('../middleware/uploadMiddleware');

const resourceModel = require('../models/resourceModel');
const courseModel = require('../models/courseModel');
const enrollmentModel = require('../models/enrollmentModel');

// POST: Instructor uploads a resource
router.post(
    '/course/:courseId',
    authenticateUser,
    authorizeRole('Instructor'),
    upload.single('resource'),
    async (req, res) => {
        try {
            const courseId = Number(req.params.courseId);
            const { title } = req.body;

            if (!Number.isInteger(courseId) || courseId <= 0) {
                return res.status(400).json({
                    message: 'Invalid course ID'
                });
            }

            if (!title || typeof title !== 'string' || !title.trim()) {
                return res.status(400).json({
                    message: 'Resource title is required'
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: 'Please upload a resource file'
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
                    message: 'You can only upload resources to your own courses'
                });
            }

            const resourceId = await resourceModel.addResource({
                course_id: courseId,
                instructor_id: req.user.id,
                title: title.trim(),
                file_name: req.file.originalname,
                file_path: req.file.filename
            });

            res.status(201).json({
                message: 'Resource uploaded successfully',
                resource: {
                    id: resourceId,
                    course_id: courseId,
                    title: title.trim(),
                    file_name: req.file.originalname
                }
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to upload resource',
                error: error.message
            });
        }
    }
);

// GET: Student views resources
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
                    message: 'Please enroll in this course to view resources'
                });
            }

            const resources = await resourceModel.getResourcesByCourse(courseId);

            res.status(200).json({
                message: 'Resources retrieved successfully',
                course_id: courseId,
                total_resources: resources.length,
                resources: resources
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to retrieve resources',
                error: error.message
            });
        }
    }
);

// GET: Student downloads a resource
router.get(
    '/download/:resourceId',
    authenticateUser,
    authorizeRole('Student'),
    async (req, res) => {
        try {
            const resourceId = Number(req.params.resourceId);

            if (!Number.isInteger(resourceId) || resourceId <= 0) {
                return res.status(400).json({
                    message: 'Invalid resource ID'
                });
            }

            const resource = await resourceModel.getResourceById(resourceId);

            if (!resource) {
                return res.status(404).json({
                    message: 'Resource not found'
                });
            }

            const enrollment = await enrollmentModel.checkEnrollment(
                req.user.id,
                resource.course_id
            );

            if (!enrollment) {
                return res.status(403).json({
                    message: 'Please enroll in this course to download resources'
                });
            }

            const filePath = path.join(
                __dirname,
                '..',
                'uploads',
                path.basename(resource.file_path)
            );

            if (!fs.existsSync(filePath)) {
                return res.status(404).json({
                    message: 'Uploaded file not found on server'
                });
            }

            res.download(filePath, resource.file_name, (error) => {
                if (error && !res.headersSent) {
                    res.status(500).json({
                        message: 'Failed to download resource'
                    });
                }
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to download resource',
                error: error.message
            });
        }
    }
);

// DELETE: Instructor deletes their own resource
router.delete(
    '/:resourceId',
    authenticateUser,
    authorizeRole('Instructor'),
    async (req, res) => {
        try {
            const resourceId = Number(req.params.resourceId);

            if (!Number.isInteger(resourceId) || resourceId <= 0) {
                return res.status(400).json({
                    message: 'Invalid resource ID'
                });
            }

            const resource = await resourceModel.getResourceById(resourceId);

            if (!resource) {
                return res.status(404).json({
                    message: 'Resource not found'
                });
            }

            const course = await courseModel.getCourseById(
                resource.course_id
            );

            if (!course || course.instructor_id !== req.user.id) {
                return res.status(403).json({
                    message: 'You can only delete resources from your own courses'
                });
            }

            const filePath = path.join(
                __dirname,
                '..',
                'uploads',
                path.basename(resource.file_path)
            );

            await resourceModel.deleteResourceById(resourceId);

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }

            res.status(200).json({
                message: 'Resource deleted successfully',
                resource_id: resourceId
            });

        } catch (error) {
            res.status(500).json({
                message: 'Failed to delete resource',
                error: error.message
            });
        }
    }
);

module.exports = router;
