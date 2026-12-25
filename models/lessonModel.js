
const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
    legacyId: {
        type: Number,
        unique: true,
        sparse: true
    },
    courseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    lessonOrder: {
        type: Number,
        required: true
    },
    content: {
        type: String,
        default: ''
    },
    quiz: [{
        question: {
            type: String,
            required: true
        },
        options: [{
            type: String,
            required: true
        }],
        correctIndex: {
            type: Number,
            required: true
        },
        explanation: {
            type: String,
            default: ''
        }
    }]
}, {
    collection: 'lessons',
    versionKey: false
});

lessonSchema.index(
    { courseId: 1, lessonOrder: 1 },
    { unique: true }
);

module.exports = mongoose.model('Lesson', lessonSchema);
