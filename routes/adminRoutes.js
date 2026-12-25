const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

const User = require('../models/userModel');
const Course = require('../models/courseModel');
const Enrollment = require('../models/enrollmentModel');
const Lesson = require('../models/lessonModel');
const Progress = require('../models/progressModel');
const Resource = require('../models/resourceModel');
const Feedback = require('../models/feedbackModel');
const PlatformSetting = require('../models/platformModel');

router.use(authenticateUser, authorizeRole('Admin'));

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

function publicUser(user) {
    return {
        id: user.legacyId ?? user._id.toString(),
        mongo_id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.createdAt
    };
}

// GET: All users
router.get('/users', async (req, res) => {
    try {
        const users = await User.find()
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            message: 'Users retrieved successfully',
            total_users: users.length,
            users: users.map(publicUser)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to retrieve users' });
    }
});

// POST: Create user (Admin)
router.post('/users', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (
            typeof name !== 'string' ||
            name.trim().length < 2 ||
            name.trim().length > 50
        ) {
            return res.status(400).json({ message: 'Name must contain 2 to 50 characters' });
        }

        if (
            typeof email !== 'string' ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({ message: 'Please provide a valid email address' });
        }

        if (
            typeof password !== 'string' ||
            password.length < 8 ||
            password.length > 72
        ) {
            return res.status(400).json({ message: 'Password must contain 8 to 72 characters' });
        }

        const cleanRole = typeof role === 'string' ? role.trim() : 'Student';
        if (!['Student', 'Instructor', 'Admin'].includes(cleanRole)) {
            return res.status(400).json({ message: 'Invalid role' });
        }

        const cleanEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: cleanEmail });
        if (existing) {
            return res.status(409).json({ message: 'Email is already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: cleanEmail,
            password: hashedPassword,
            role: cleanRole
        });

        res.status(201).json({
            message: 'User created successfully',
            user: publicUser(user)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Email is already registered' });
        }
        console.error(error);
        res.status(500).json({ message: 'Failed to create user' });
    }
});

// GET: All courses with counts
router.get('/courses', async (req, res) => {
    try {
        const courses = await Course.find()
            .populate('instructorId', 'name email')
            .sort({ _id: -1 })
            .lean();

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

        res.json({
            message: 'Courses retrieved successfully',
            total_courses: courses.length,
            courses: courses.map(course => {
                const mongoId = course._id.toString();
                return {
                    id: course.legacyId ?? mongoId,
                    mongo_id: mongoId,
                    title: course.title,
                    instructor: course.instructor,
                    category: course.category,
                    duration: course.duration,
                    instructor_id: course.instructorId?._id?.toString() ?? null,
                    instructor_name: course.instructor || course.instructorId?.name,
                    lesson_count: lessonMap.get(mongoId) || 0,
                    resource_count: resourceMap.get(mongoId) || 0,
                    enrollment_count: enrollmentMap.get(mongoId) || 0
                };
            })
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to retrieve courses' });
    }
});

// GET: All enrollments with student, course, and progress info
router.get('/enrollments', async (req, res) => {
    try {
        const enrollments = await Enrollment.find()
            .populate('studentId', 'name email role')
            .populate('courseId', 'title category instructor duration')
            .sort({ enrolledAt: -1 })
            .lean();

        const valid = enrollments.filter(e => e.studentId && e.courseId);

        res.json({
            message: 'Enrollments retrieved successfully',
            total_enrollments: valid.length,
            enrollments: valid.map(item => ({
                id: item._id.toString(),
                enrolled_at: item.enrolledAt,
                student_id: item.studentId._id.toString(),
                student_name: item.studentId.name,
                student_email: item.studentId.email,
                course_id: item.courseId._id.toString(),
                course_title: item.courseId.title,
                course_category: item.courseId.category,
                course_instructor: item.courseId.instructor
            }))
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to retrieve enrollments' });
    }
});

// GET: Platform settings
router.get('/platform', async (req, res) => {
    try {
        const setting = await PlatformSetting.findOne({ key: 'default' }).lean();
        res.json({
            platform: {
                projectName: setting?.projectName || 'SkillSphere',
                tagline: setting?.tagline || 'Learn, Grow and Succeed',
                description: setting?.description || 'Online Learning Platform connecting students and instructors with structured courses, lessons, and downloadable resources.',
                supportEmail: setting?.supportEmail || 'support@skillsphere.edu',
                announcement: setting?.announcement || '',
                allowStudentRegistration: setting?.allowStudentRegistration ?? true,
                updatedAt: setting?.updatedAt || null
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to retrieve platform settings' });
    }
});

// PUT: Update platform settings
router.put('/platform', async (req, res) => {
    try {
        const {
            projectName,
            tagline,
            description,
            supportEmail,
            announcement,
            allowStudentRegistration
        } = req.body;

        if (typeof projectName !== 'string' || !projectName.trim()) {
            return res.status(400).json({ message: 'Platform name is required' });
        }

        if (
            typeof supportEmail === 'string' &&
            supportEmail.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())
        ) {
            return res.status(400).json({ message: 'Please provide a valid support email' });
        }

        const setting = await PlatformSetting.findOneAndUpdate(
            { key: 'default' },
            {
                key: 'default',
                projectName: projectName.trim(),
                tagline: typeof tagline === 'string' ? tagline.trim() : '',
                description: typeof description === 'string' ? description.trim() : '',
                supportEmail: typeof supportEmail === 'string' ? supportEmail.trim() : '',
                announcement: typeof announcement === 'string' ? announcement.trim() : '',
                allowStudentRegistration: Boolean(allowStudentRegistration),
                updatedAt: new Date()
            },
            { new: true, upsert: true, runValidators: true }
        );

        res.json({
            message: 'Platform settings updated successfully',
            platform: {
                projectName: setting.projectName,
                tagline: setting.tagline,
                description: setting.description,
                supportEmail: setting.supportEmail,
                announcement: setting.announcement,
                allowStudentRegistration: setting.allowStudentRegistration,
                updatedAt: setting.updatedAt
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to update platform settings' });
    }
});

// GET: One course
router.get('/courses/:courseId', async (req, res) => {
    try {
        const course = await findDocument(Course, req.params.courseId);

        if (!course) {
            return res.status(404).json({ message: 'Course not found' });
        }

        const instructor = course.instructorId
            ? await User.findById(course.instructorId).select('name email')
            : null;

        res.json({
            message: 'Course retrieved successfully',
            course: {
                id: course.legacyId ?? course._id.toString(),
                mongo_id: course._id.toString(),
                title: course.title,
                instructor: course.instructor,
                category: course.category,
                duration: course.duration,
                instructor_id: course.instructorId?.toString() ?? null,
                instructor_name: instructor?.name ?? course.instructor
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to retrieve course' });
    }
});

// DELETE: Course and related records
router.delete('/courses/:courseId', async (req, res) => {
    try {
        const course = await findDocument(Course, req.params.courseId);

        if (!course) {
            return res.status(404).json({ message: 'Course not found' });
        }

        const lessons = await Lesson.find({ courseId: course._id }).select('_id');
        const lessonIds = lessons.map(item => item._id);

        const resources = await Resource.find({ courseId: course._id });
        const files = resources.map(item => item.filePath);

        await Progress.deleteMany({
            $or: [
                { lessonId: { $in: lessonIds } },
                { courseId: course._id }
            ]
        });

        await Enrollment.deleteMany({ courseId: course._id });
        await Resource.deleteMany({ courseId: course._id });
        await Feedback.deleteMany({ courseId: course._id });
        await Lesson.deleteMany({ courseId: course._id });
        await Course.deleteOne({ _id: course._id });

        for (const file of files) {
            const filePath = path.join(
                __dirname, '..', 'uploads', path.basename(file)
            );
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }

        res.json({
            message: 'Course and related records deleted successfully',
            deleted_course_id: course.legacyId ?? course._id.toString()
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to delete course' });
    }
});

// DELETE: User
router.delete('/users/:userId', async (req, res) => {
    try {
        const user = await findDocument(User, req.params.userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'Admin') {
            return res.status(403).json({
                message: 'Admin accounts cannot be deleted'
            });
        }

        if (user.role === 'Instructor') {
            const courseCount = await Course.countDocuments({
                instructorId: user._id
            });

            if (courseCount > 0) {
                return res.status(409).json({
                    message: 'Cannot delete instructor while they own courses. Delete or reassign their courses first.'
                });
            }
        }

        const lessons = await Lesson.find({
            courseId: {
                $in: await Course.find({ instructorId: user._id }).distinct('_id')
            }
        }).select('_id');

        await Progress.deleteMany({
            $or: [
                { studentId: user._id },
                { lessonId: { $in: lessons.map(item => item._id) } }
            ]
        });

        await Enrollment.deleteMany({ studentId: user._id });
        await User.deleteOne({ _id: user._id });

        res.json({
            message: 'User deleted successfully',
            deleted_user: {
                id: user.legacyId ?? user._id.toString(),
                name: user.name,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to delete user' });
    }
});

// PUT: Update user
router.put('/users/:userId', async (req, res) => {
    try {
        const { name, email, role } = req.body;

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof role !== 'string' ||
            !name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                message: 'Name, email and role are required'
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanRole = role.trim();

        if (!['Student', 'Instructor', 'Admin'].includes(cleanRole)) {
            return res.status(400).json({ message: 'Invalid role' });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ message: 'Invalid email address' });
        }

        const user = await findDocument(User, req.params.userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'Admin' && cleanRole !== 'Admin') {
            return res.status(403).json({
                message: 'Admin role cannot be changed'
            });
        }

        const existing = await User.findOne({
            email: cleanEmail,
            _id: { $ne: user._id }
        });

        if (existing) {
            return res.status(409).json({ message: 'Email already exists' });
        }

        user.name = cleanName;
        user.email = cleanEmail;
        user.role = cleanRole;

        await user.save();

        res.json({
            message: 'User updated successfully',
            updated_user: {
                id: user.legacyId ?? user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error);

        if (error.code === 11000) {
            return res.status(409).json({ message: 'Email already exists' });
        }

        res.status(500).json({ message: 'Failed to update user' });
    }
});

// GET: Dashboard statistics
router.get('/dashboard', async (req, res) => {
    try {
        const [
            total_users,
            total_students,
            total_instructors,
            total_admins,
            total_courses,
            total_enrollments,
            total_lessons,
            total_resources
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: 'Student' }),
            User.countDocuments({ role: 'Instructor' }),
            User.countDocuments({ role: 'Admin' }),
            Course.countDocuments(),
            Enrollment.countDocuments(),
            Lesson.countDocuments(),
            Resource.countDocuments()
        ]);

        res.json({
            message: 'Admin dashboard statistics retrieved successfully',
            statistics: {
                total_users,
                total_students,
                total_instructors,
                total_admins,
                total_courses,
                total_enrollments,
                total_lessons,
                total_resources
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to retrieve dashboard statistics'
        });
    }
});

module.exports = router;
