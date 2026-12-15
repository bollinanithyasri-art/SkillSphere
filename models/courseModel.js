
const { db } = require('../config/database');

// Get all courses with optional search and category filter
function getAllCourses(category, search) {
    return new Promise((resolve, reject) => {
        let sql = 'SELECT * FROM courses WHERE 1=1';
        const params = [];

        if (category) {
            sql += ' AND LOWER(category) = LOWER(?)';
            params.push(category);
        }

        if (search) {
            sql += ' AND LOWER(title) LIKE LOWER(?)';
            params.push(`%${search}%`);
        }

        db.all(sql, params, (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

// Get one course by ID
function getCourseById(id) {
    return new Promise((resolve, reject) => {
        db.get(
            'SELECT * FROM courses WHERE id = ?',
            [id],
            (err, row) => {
                if (err) return reject(err);
                resolve(row);
            }
        );
    });
}

// Get courses created by a particular instructor
function getCoursesByInstructor(instructorId) {
    return new Promise((resolve, reject) => {
        db.all(
            'SELECT * FROM courses WHERE instructor_id = ?',
            [instructorId],
            (err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            }
        );
    });
}

// Add a new course
function addCourse(course) {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO courses
            (title, instructor, category, duration, instructor_id)
            VALUES (?, ?, ?, ?, ?)
        `;

        const params = [
            course.title,
            course.instructor,
            course.category,
            course.duration,
            course.instructor_id
        ];

        db.run(sql, params, function(err) {
            if (err) return reject(err);
            resolve(this.lastID);
        });
    });
}

// Update a course only if it belongs to the instructor
function updateCourseByInstructor(id, instructorId, course) {
    return new Promise((resolve, reject) => {
        const sql = `
            UPDATE courses
            SET title = ?,
                instructor = ?,
                category = ?,
                duration = ?
            WHERE id = ? AND instructor_id = ?
        `;

        const params = [
            course.title,
            course.instructor,
            course.category,
            course.duration,
            id,
            instructorId
        ];

        db.run(sql, params, function(err) {
            if (err) return reject(err);
            resolve(this.changes);
        });
    });
}

// Delete a course only if it belongs to the instructor
function deleteCourseByInstructor(id, instructorId) {
    return new Promise((resolve, reject) => {
        db.run(
            'DELETE FROM courses WHERE id = ? AND instructor_id = ?',
            [id, instructorId],
            function(err) {
                if (err) return reject(err);
                resolve(this.changes);
            }
        );
    });
}

module.exports = {
    getAllCourses,
    getCourseById,
    getCoursesByInstructor,
    addCourse,
    updateCourseByInstructor,
    deleteCourseByInstructor
};
