
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const mongoose = require('mongoose');
require('dotenv').config();

const sqlitePath = path.join(__dirname, '..', 'skillsphere.db');

const sqliteDB = new sqlite3.Database(sqlitePath);

function getAll(table) {
    return new Promise((resolve, reject) => {
        sqliteDB.all(`SELECT * FROM ${table}`, [], (error, rows) => {
            if (error) reject(error);
            else resolve(rows);
        });
    });
}

function closeSQLite() {
    return new Promise((resolve, reject) => {
        sqliteDB.close(error => {
            if (error) reject(error);
            else resolve();
        });
    });
}

async function upsertRecords(collection, records) {
    if (records.length === 0) return;

    const operations = records.map(record => ({
        replaceOne: {
            filter: { legacyId: record.legacyId },
            replacement: record,
            upsert: true
        }
    }));

    await collection.bulkWrite(operations, { ordered: true });
}

async function getLegacyIdMap(collection) {
    const documents = await collection
        .find({ legacyId: { $exists: true } })
        .toArray();

    return new Map(documents.map(doc => [doc.legacyId, doc._id]));
}

async function migrate() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing from your .env file.');
        }

        console.log('\nConnecting to MongoDB Atlas...');

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('MongoDB Connected Successfully!\n');

        const db = mongoose.connection.db;

        const usersCollection = db.collection('users');
        const coursesCollection = db.collection('courses');
        const enrollmentsCollection = db.collection('enrollments');
        const lessonsCollection = db.collection('lessons');
        const progressCollection = db.collection('progresses');
        const resourcesCollection = db.collection('resources');

        // Create unique indexes for safe repeatable migration.
        await Promise.all([
            usersCollection.createIndex(
                { legacyId: 1 },
                { unique: true, sparse: true }
            ),
            coursesCollection.createIndex(
                { legacyId: 1 },
                { unique: true, sparse: true }
            ),
            enrollmentsCollection.createIndex(
                { legacyId: 1 },
                { unique: true, sparse: true }
            ),
            lessonsCollection.createIndex(
                { legacyId: 1 },
                { unique: true, sparse: true }
            ),
            progressCollection.createIndex(
                { legacyId: 1 },
                { unique: true, sparse: true }
            ),
            resourcesCollection.createIndex(
                { legacyId: 1 },
                { unique: true, sparse: true }
            )
        ]);

        // Read all SQLite records.
        console.log('Reading SQLite database...');

        const users = await getAll('users');
        const courses = await getAll('courses');
        const enrollments = await getAll('enrollments');
        const lessons = await getAll('lessons');
        const progress = await getAll('progress');
        const resources = await getAll('resources');

        console.log('SQLite records loaded.');

        // 1. Migrate users.
        console.log('\nMigrating users...');

        await upsertRecords(
            usersCollection,
            users.map(user => ({
                legacyId: user.id,
                name: user.name,
                email: user.email,
                password: user.password,
                role: user.role,
                createdAt: user.created_at
                    ? new Date(user.created_at)
                    : null
            }))
        );

        const userMap = await getLegacyIdMap(usersCollection);

        // 2. Migrate courses.
        console.log('Migrating courses...');

        await upsertRecords(
            coursesCollection,
            courses.map(course => ({
                legacyId: course.id,
                title: course.title,
                instructor: course.instructor,
                category: course.category,
                duration: course.duration,
                instructorId: course.instructor_id
                    ? userMap.get(course.instructor_id) || null
                    : null
            }))
        );

        const courseMap = await getLegacyIdMap(coursesCollection);

        // 3. Migrate enrollments.
        console.log('Migrating enrollments...');

        await upsertRecords(
            enrollmentsCollection,
            enrollments.map(enrollment => {
                const studentId = userMap.get(enrollment.student_id);
                const courseId = courseMap.get(enrollment.course_id);

                if (!studentId || !courseId) {
                    throw new Error(
                        `Missing user or course for enrollment ${enrollment.id}`
                    );
                }

                return {
                    legacyId: enrollment.id,
                    studentId,
                    courseId,
                    enrolledAt: enrollment.enrolled_at
                        ? new Date(enrollment.enrolled_at)
                        : null
                };
            })
        );

        // 4. Migrate lessons.
        console.log('Migrating lessons...');

        await upsertRecords(
            lessonsCollection,
            lessons.map(lesson => {
                const courseId = courseMap.get(lesson.course_id);

                if (!courseId) {
                    throw new Error(
                        `Missing course for lesson ${lesson.id}`
                    );
                }

                return {
                    legacyId: lesson.id,
                    courseId,
                    title: lesson.title,
                    description: lesson.description || '',
                    lessonOrder: lesson.lesson_order
                };
            })
        );

        const lessonMap = await getLegacyIdMap(lessonsCollection);

        // 5. Migrate progress.
        console.log('Migrating progress...');

        await upsertRecords(
            progressCollection,
            progress.map(item => {
                const studentId = userMap.get(item.student_id);
                const lessonId = lessonMap.get(item.lesson_id);

                if (!studentId || !lessonId) {
                    throw new Error(
                        `Missing user or lesson for progress ${item.id}`
                    );
                }

                return {
                    legacyId: item.id,
                    studentId,
                    lessonId,
                    completedAt: item.completed_at
                        ? new Date(item.completed_at)
                        : null
                };
            })
        );

        // 6. Migrate resources.
        console.log('Migrating resources...');

        await upsertRecords(
            resourcesCollection,
            resources.map(resource => {
                const courseId = courseMap.get(resource.course_id);
                const instructorId = userMap.get(resource.instructor_id);

                if (!courseId || !instructorId) {
                    throw new Error(
                        `Missing course or instructor for resource ${resource.id}`
                    );
                }

                return {
                    legacyId: resource.id,
                    courseId,
                    instructorId,
                    title: resource.title,
                    fileName: resource.file_name,
                    filePath: resource.file_path,
                    uploadedAt: resource.uploaded_at
                        ? new Date(resource.uploaded_at)
                        : null
                };
            })
        );

        // Verify migrated record counts.
        console.log('\nVerifying migration...');

        const checks = [
            ['Users', usersCollection, users.length],
            ['Courses', coursesCollection, courses.length],
            ['Enrollments', enrollmentsCollection, enrollments.length],
            ['Lessons', lessonsCollection, lessons.length],
            ['Progress', progressCollection, progress.length],
            ['Resources', resourcesCollection, resources.length]
        ];

        let allPassed = true;

        for (const [name, collection, expected] of checks) {
            const actual = await collection.countDocuments({
                legacyId: { $exists: true }
            });

            const passed = actual === expected;

            console.log(
                `${name}: SQLite = ${expected}, MongoDB = ${actual} - ${
                    passed ? 'PASSED' : 'FAILED'
                }`
            );

            if (!passed) allPassed = false;
        }

        if (!allPassed) {
            throw new Error('Migration count verification failed.');
        }

        console.log('\n================================');
        console.log('MIGRATION COMPLETED SUCCESSFULLY');
        console.log('================================');
        console.log('Your SQLite data is now in MongoDB Atlas.');
        console.log('Keep your SQLite database and backup safely.');

    } catch (error) {
        console.error('\nMIGRATION FAILED:');
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        try {
            await closeSQLite();
        } catch (error) {
            console.error('SQLite close error:', error.message);
        }

        await mongoose.disconnect();
    }
}

migrate();
