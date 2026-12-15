
const { db } = require('../config/database');

// Mark a lesson as completed
function markLessonCompleted(studentId, lessonId) {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO progress (student_id, lesson_id)
            VALUES (?, ?)
        `;

        db.run(sql, [studentId, lessonId], function(err) {
            if (err) return reject(err);
            resolve(this.lastID);
        });
    });
}

// Get student progress for a course
function getStudentProgress(studentId, courseId) {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT
                lessons.id AS lesson_id,
                lessons.title,
                lessons.lesson_order,
                CASE
                    WHEN progress.id IS NOT NULL THEN 1
                    ELSE 0
                END AS completed
            FROM lessons
            LEFT JOIN progress
                ON lessons.id = progress.lesson_id
                AND progress.student_id = ?
            WHERE lessons.course_id = ?
            ORDER BY lessons.lesson_order ASC
        `;

        db.all(sql, [studentId, courseId], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

module.exports = {
    markLessonCompleted,
    getStudentProgress
};
