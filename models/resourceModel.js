
const { db } = require('../config/database');

// Add a new learning resource
function addResource(resource) {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO resources
            (course_id, instructor_id, title, file_name, file_path)
            VALUES (?, ?, ?, ?, ?)
        `;

        db.run(
            sql,
            [
                resource.course_id,
                resource.instructor_id,
                resource.title,
                resource.file_name,
                resource.file_path
            ],
            function(err) {
                if (err) return reject(err);
                resolve(this.lastID);
            }
        );
    });
}

// Get resources for a particular course
function getResourcesByCourse(courseId) {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT
                id,
                course_id,
                title,
                file_name,
                uploaded_at
            FROM resources
            WHERE course_id = ?
            ORDER BY uploaded_at DESC
        `;

        db.all(sql, [courseId], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

// Get one resource by ID
function getResourceById(resourceId) {
    return new Promise((resolve, reject) => {
        db.get(
            'SELECT * FROM resources WHERE id = ?',
            [resourceId],
            (err, row) => {
                if (err) return reject(err);
                resolve(row);
            }
        );
    });
}

// Delete a resource by ID
function deleteResourceById(resourceId) {
    return new Promise((resolve, reject) => {
        db.run(
            'DELETE FROM resources WHERE id = ?',
            [resourceId],
            function(err) {
                if (err) return reject(err);
                resolve(this.changes);
            }
        );
    });
}

module.exports = {
    addResource,
    getResourcesByCourse,
    getResourceById,
    deleteResourceById
};
