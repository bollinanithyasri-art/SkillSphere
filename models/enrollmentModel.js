
const { db } = require('../config/database');

// Enroll a student in a course
function enrollStudent(studentId, courseId) {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO enrollments (student_id, course_id)
            VALUES (?, ?)
        `;

        db.run(sql, [studentId, courseId], function(err) {
            if (err) return reject(err);
            resolve(this.lastID);
        });
    });
}

// Get all courses enrolled by a student
function getStudentEnrollments(studentId) {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT
                enrollments.id AS enrollment_id,
                courses.id AS course_id,
                courses.title,
                courses.instructor,
                courses.category,
                courses.duration,
                enrollments.enrolled_at
            FROM enrollments
            JOIN courses
                ON enrollments.course_id = courses.id
            WHERE enrollments.student_id = ?
        `;

        db.all(sql, [studentId], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

// Check whether a student is already enrolled
function checkEnrollment(studentId, courseId) {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT * FROM enrollments
             WHERE student_id = ? AND course_id = ?`,
            [studentId, courseId],
            (err, row) => {
                if (err) return reject(err);
                resolve(row);
            }
        );
    });
}

module.exports = {
    enrollStudent,
    getStudentEnrollments,
    checkEnrollment
};
