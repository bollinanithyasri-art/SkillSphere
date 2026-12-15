
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database file location
const dbPath = path.join(__dirname, '..', 'skillsphere.db');

// Connect to SQLite database
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Database connection failed:', err.message);
    } else {
        console.log('Connected to SkillSphere SQLite database');
    }
});

// Helper function to run SQL queries
function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) return reject(err);

            resolve({
                lastID: this.lastID,
                changes: this.changes
            });
        });
    });
}

// Helper function to get multiple rows
function all(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

// Helper function to get one row
function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
}

// Initialize database tables
async function initializeDatabase() {
    try {

        // Enable foreign key support
        await run('PRAGMA foreign_keys = ON');

        // Step 1: Create Users table
        await run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'Student'
                    CHECK(role IN ('Student', 'Instructor', 'Admin')),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        console.log('Users table created successfully');

        // Step 2: Create Courses table
        await run(`
            CREATE TABLE IF NOT EXISTS courses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                instructor TEXT NOT NULL,
                category TEXT NOT NULL,
                duration TEXT NOT NULL,
                instructor_id INTEGER,
                FOREIGN KEY (instructor_id) REFERENCES users(id)
            )
        `);

        console.log('Courses table created successfully');

        // Step 3: Check instructor_id column
        const columns = await all('PRAGMA table_info(courses)');

        const hasInstructorId = columns.some(
            column => column.name === 'instructor_id'
        );

        if (!hasInstructorId) {
            await run(`
                ALTER TABLE courses
                ADD COLUMN instructor_id INTEGER REFERENCES users(id)
            `);

            console.log('instructor_id column added successfully');
        } else {
            console.log('instructor_id column already exists');
        }

        // Step 4: Create Enrollments table
        await run(`
            CREATE TABLE IF NOT EXISTS enrollments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                course_id INTEGER NOT NULL,
                enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (student_id)
                    REFERENCES users(id) ON DELETE CASCADE,

                FOREIGN KEY (course_id)
                    REFERENCES courses(id) ON DELETE CASCADE,

                UNIQUE(student_id, course_id)
            )
        `);

        console.log('Enrollments table created successfully');

        // Step 5: Create Lessons table
        await run(`
            CREATE TABLE IF NOT EXISTS lessons (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                course_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                lesson_order INTEGER NOT NULL,

                FOREIGN KEY (course_id)
                    REFERENCES courses(id) ON DELETE CASCADE,

                UNIQUE(course_id, lesson_order)
            )
        `);

        console.log('Lessons table created successfully');

        // Step 6: Create Progress table
        await run(`
            CREATE TABLE IF NOT EXISTS progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                lesson_id INTEGER NOT NULL,
                completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (student_id)
                    REFERENCES users(id) ON DELETE CASCADE,

                FOREIGN KEY (lesson_id)
                    REFERENCES lessons(id) ON DELETE CASCADE,

                UNIQUE(student_id, lesson_id)
            )
        `);

        console.log('Progress table created successfully');

        // Step 7: Create Resources table
        await run(`
            CREATE TABLE IF NOT EXISTS resources (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                course_id INTEGER NOT NULL,
                instructor_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                file_name TEXT NOT NULL,
                file_path TEXT NOT NULL,
                uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (course_id)
                    REFERENCES courses(id) ON DELETE CASCADE,

                FOREIGN KEY (instructor_id)
                    REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        console.log('Resources table created successfully');

        // Step 8: Insert initial courses if table is empty
        const result = await get(
            'SELECT COUNT(*) AS count FROM courses'
        );

        if (result.count === 0) {

            const initialCourses = [
                ['JavaScript Basics', 'John', 'Programming', '4 weeks'],
                ['Python Programming', 'David', 'Programming', '6 weeks'],
                ['Web Development', 'Sarah', 'Development', '8 weeks']
            ];

            for (const course of initialCourses) {
                await run(`
                    INSERT INTO courses
                    (title, instructor, category, duration)
                    VALUES (?, ?, ?, ?)
                `, course);
            }

            console.log('Initial courses inserted successfully');

        } else {
            console.log('Existing courses found');
        }

        console.log('All database tables initialized successfully');

    } catch (error) {
        console.error('Database initialization error:', error.message);
        throw error;
    }
}

module.exports = {
    db,
    initializeDatabase
};
