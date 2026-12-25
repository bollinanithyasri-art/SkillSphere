
const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
    legacyId: {
        type: Number,
        unique: true,
        sparse: true
    },
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    courseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    enrolledAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'enrollments',
    versionKey: false
});

enrollmentSchema.index(
    { studentId: 1, courseId: 1 },
    { unique: true }
);

module.exports = mongoose.model('Enrollment', enrollmentSchema);
