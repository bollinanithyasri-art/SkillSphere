
const express = require('express');
const router = express.Router();

const { db } = require('../config/database');

const authenticateUser = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/authorizeRole');

// ==========================================
// GET: Admin views all registered users
// ==========================================
router.get('/users', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const sql = `
        SELECT id, name, email, role, created_at
        FROM users
        ORDER BY id DESC
    `;

    db.all(sql, [], (err, users) => {
        if (err) {
            return res.status(500).json({
                message: 'Failed to retrieve users',
                error: err.message
            });
        }

        res.status(200).json({
            message: 'Users retrieved successfully',
            total_users: users.length,
            users
        });
    });
});

// ==========================================
// GET: Admin views all courses
// ==========================================
router.get('/courses', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const sql = `
        SELECT
            courses.id,
            courses.title,
            courses.instructor,
            courses.category,
            courses.duration,
            courses.instructor_id,
            users.name AS instructor_name
        FROM courses
        LEFT JOIN users ON courses.instructor_id = users.id
        ORDER BY courses.id DESC
    `;

    db.all(sql, [], (err, courses) => {
        if (err) {
            return res.status(500).json({
                message: 'Failed to retrieve courses',
                error: err.message
            });
        }

        res.status(200).json({
            message: 'Courses retrieved successfully',
            total_courses: courses.length,
            courses
        });
    });
});

// ==========================================
// GET: Admin views one course by ID
// ==========================================
router.get('/courses/:courseId', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const courseId = Number(req.params.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({
            message: 'Invalid course ID'
        });
    }

    const sql = `
        SELECT
            courses.id,
            courses.title,
            courses.instructor,
            courses.category,
            courses.duration,
            courses.instructor_id,
            users.name AS instructor_name
        FROM courses
        LEFT JOIN users ON courses.instructor_id = users.id
        WHERE courses.id = ?
    `;

    db.get(sql, [courseId], (err, course) => {
        if (err) {
            return res.status(500).json({
                message: 'Failed to retrieve course',
                error: err.message
            });
        }

        if (!course) {
            return res.status(404).json({
                message: 'Course not found'
            });
        }

        res.status(200).json({
            message: 'Course retrieved successfully',
            course
        });
    });
});

// ==========================================
// DELETE: Admin deletes any course
// ==========================================
router.delete('/courses/:courseId', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const courseId = Number(req.params.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({
            message: 'Invalid course ID'
        });
    }

    db.serialize(() => {
        db.run('BEGIN TRANSACTION', (beginErr) => {
            if (beginErr) {
                return res.status(500).json({
                    message: 'Could not start deletion transaction',
                    error: beginErr.message
                });
            }

            db.get('SELECT id FROM courses WHERE id = ?', [courseId], (err, course) => {
                if (err) return rollback(err);

                if (!course) return rollback(null, true);

                db.run(
                    `DELETE FROM progress
                     WHERE lesson_id IN (
                         SELECT id FROM lessons WHERE course_id = ?
                     )`,
                    [courseId],
                    (err) => {
                        if (err) return rollback(err);

                        db.run('DELETE FROM enrollments WHERE course_id = ?', [courseId], (err) => {
                            if (err) return rollback(err);

                            db.run('DELETE FROM resources WHERE course_id = ?', [courseId], (err) => {
                                if (err) return rollback(err);

                                db.run('DELETE FROM lessons WHERE course_id = ?', [courseId], (err) => {
                                    if (err) return rollback(err);

                                    db.run('DELETE FROM courses WHERE id = ?', [courseId], (err) => {
                                        if (err) return rollback(err);

                                        db.run('COMMIT', (commitErr) => {
                                            if (commitErr) {
                                                return res.status(500).json({
                                                    message: 'Failed to commit deletion',
                                                    error: commitErr.message
                                                });
                                            }

                                            res.status(200).json({
                                                message: 'Course and related records deleted successfully',
                                                deleted_course_id: courseId
                                            });
                                        });
                                    });
                                });
                            });
                        });
                    }
                );
            });
        });

        function rollback(err, notFound = false) {
            db.run('ROLLBACK', () => {
                if (notFound) {
                    return res.status(404).json({
                        message: 'Course not found'
                    });
                }

                return res.status(500).json({
                    message: 'Failed to delete course',
                    error: err ? err.message : 'Unknown database error'
                });
            });
        }
    });
});

// ==========================================
// DELETE: Admin deletes a user
// ==========================================
router.delete('/users/:userId', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID'
        });
    }

    db.get(
        'SELECT id, name, role FROM users WHERE id = ?',
        [userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    message: 'Failed to retrieve user',
                    error: err.message
                });
            }

            if (!user) {
                return res.status(404).json({
                    message: 'User not found'
                });
            }

            if (user.role === 'Admin') {
                return res.status(403).json({
                    message: 'Admin accounts cannot be deleted'
                });
            }

            if (user.role === 'Instructor') {
                return db.get(
                    'SELECT COUNT(*) AS total FROM courses WHERE instructor_id = ?',
                    [userId],
                    (courseErr, result) => {
                        if (courseErr) {
                            return res.status(500).json({
                                message: 'Failed to check instructor courses',
                                error: courseErr.message
                            });
                        }

                        if (result.total > 0) {
                            return res.status(409).json({
                                message: 'Cannot delete instructor while they own courses. Delete or reassign their courses first.'
                            });
                        }

                        deleteUser();
                    }
                );
            }

            deleteUser();

            function deleteUser() {
                db.run(
                    'DELETE FROM users WHERE id = ?',
                    [userId],
                    function(deleteErr) {
                        if (deleteErr) {
                            return res.status(500).json({
                                message: 'Failed to delete user',
                                error: deleteErr.message
                            });
                        }

                        res.status(200).json({
                            message: 'User deleted successfully',
                            deleted_user: {
                                id: user.id,
                                name: user.name,
                                role: user.role
                            }
                        });
                    }
                );
            }
        }
    );
});

// ==========================================
// PUT: Admin updates user details
// ==========================================
router.put('/users/:userId', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const userId = Number(req.params.userId);
    const { name, email, role } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            message: 'Invalid user ID'
        });
    }

    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof role !== 'string' ||
        !name.trim() ||
        !email.trim() ||
        !role.trim()
    ) {
        return res.status(400).json({
            message: 'Name, email and role are required'
        });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanRole = role.trim();

    const allowedRoles = ['Student', 'Instructor', 'Admin'];

    if (!allowedRoles.includes(cleanRole)) {
        return res.status(400).json({
            message: 'Invalid role. Allowed roles are Student, Instructor, Admin'
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
            message: 'Invalid email address'
        });
    }

    db.get(
        'SELECT id, name, email, role FROM users WHERE id = ?',
        [userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    message: 'Failed to retrieve user',
                    error: err.message
                });
            }

            if (!user) {
                return res.status(404).json({
                    message: 'User not found'
                });
            }

            if (user.role === 'Admin' && cleanRole !== 'Admin') {
                return res.status(403).json({
                    message: 'Admin role cannot be changed'
                });
            }

            db.get(
                'SELECT id FROM users WHERE email = ? AND id != ?',
                [cleanEmail, userId],
                (emailErr, existingUser) => {
                    if (emailErr) {
                        return res.status(500).json({
                            message: 'Failed to check email',
                            error: emailErr.message
                        });
                    }

                    if (existingUser) {
                        return res.status(409).json({
                            message: 'Email already exists'
                        });
                    }

                    db.run(
                        `UPDATE users
                         SET name = ?, email = ?, role = ?
                         WHERE id = ?`,
                        [cleanName, cleanEmail, cleanRole, userId],
                        function(updateErr) {
                            if (updateErr) {
                                return res.status(500).json({
                                    message: 'Failed to update user',
                                    error: updateErr.message
                                });
                            }

                            res.status(200).json({
                                message: 'User updated successfully',
                                updated_user: {
                                    id: userId,
                                    name: cleanName,
                                    email: cleanEmail,
                                    role: cleanRole
                                }
                            });
                        }
                    );
                }
            );
        }
    );
});

// ==========================================
// GET: Admin dashboard statistics
// ==========================================
router.get('/dashboard', authenticateUser, authorizeRole('Admin'), (req, res) => {
    const queries = [
        ['total_users', 'SELECT COUNT(*) AS count FROM users'],
        ["total_students", "SELECT COUNT(*) AS count FROM users WHERE role = 'Student'"],
        ["total_instructors", "SELECT COUNT(*) AS count FROM users WHERE role = 'Instructor'"],
        ['total_admins', "SELECT COUNT(*) AS count FROM users WHERE role = 'Admin'"],
        ['total_courses', 'SELECT COUNT(*) AS count FROM courses'],
        ['total_enrollments', 'SELECT COUNT(*) AS count FROM enrollments'],
        ['total_lessons', 'SELECT COUNT(*) AS count FROM lessons'],
        ['total_resources', 'SELECT COUNT(*) AS count FROM resources']
    ];

    const statistics = {};
    let completedQueries = 0;

    queries.forEach(([key, sql]) => {
        db.get(sql, [], (err, result) => {
            if (err) {
                if (!res.headersSent) {
                    return res.status(500).json({
                        message: 'Failed to retrieve dashboard statistics',
                        error: err.message
                    });
                }
                return;
            }

            statistics[key] = result.count;
            completedQueries++;

            if (completedQueries === queries.length) {
                res.status(200).json({
                    message: 'Admin dashboard statistics retrieved successfully',
                    statistics
                });
            }
        });
    });
});

// ==========================================
// Export router
// ==========================================
module.exports = router;
