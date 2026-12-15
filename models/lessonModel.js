
const { db } = require('../config/database');

// Add a new lesson to a course
function addLesson(lesson) {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO lessons
            (course_id, title, description, lesson_order)
            VALUES (?, ?, ?, ?)
        `;

        db.run(
            sql,
            [
                lesson.course_id,
                lesson.title,
                lesson.description,
                lesson.lesson_order
            ],
            function(err) {
                if (err) return reject(err);
                resolve(this.lastID);
            }
        );
    });
}

// Get all lessons in a course
function getLessonsByCourse(courseId) {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT *
            FROM lessons
            WHERE course_id = ?
            ORDER BY lesson_order ASC
        `;

        db.all(sql, [courseId], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

// Get one lesson by ID
function getLessonById(lessonId) {
    return new Promise((resolve, reject) => {
        db.get(
            'SELECT * FROM lessons WHERE id = ?',
            [lessonId],
            (err, row) => {
                if (err) return reject(err);
                resolve(row);
            }
        );
    });
}

module.exports = {
    addLesson,
    getLessonsByCourse,
    getLessonById
};
