
const { db } = require('../config/database');

// Find a user using their email
function getUserByEmail(email) {
    return new Promise((resolve, reject) => {

        db.get(
            'SELECT * FROM users WHERE email = ?',
            [email],
            (err, row) => {
                if (err) {
                    return reject(err);
                }

                resolve(row);
            }
        );
    });
}

// Find a user using their ID
function getUserById(id) {
    return new Promise((resolve, reject) => {

        db.get(
            'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
            [id],
            (err, row) => {
                if (err) {
                    return reject(err);
                }

                resolve(row);
            }
        );
    });
}

// Register a new user
function createUser(user) {
    return new Promise((resolve, reject) => {

        const sql = `
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, ?)
        `;

        db.run(
            sql,
            [user.name, user.email, user.password, user.role],
            function(err) {
                if (err) {
                    return reject(err);
                }

                resolve(this.lastID);
            }
        );
    });
}

module.exports = {
    getUserByEmail,
    getUserById,
    createUser
};
