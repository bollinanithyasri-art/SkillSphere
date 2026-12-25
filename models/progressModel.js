
const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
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
    lessonId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lesson',
        required: true
    },
    completedAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'progresses',
    versionKey: false
});

progressSchema.index(
    { studentId: 1, lessonId: 1 },
    { unique: true }
);

module.exports = mongoose.model('Progress', progressSchema);
