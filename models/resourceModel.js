
const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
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
    instructorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    fileName: {
        type: String,
        required: true
    },
    filePath: {
        type: String,
        required: true
    },
    uploadedAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'resources',
    versionKey: false
});

module.exports = mongoose.model('Resource', resourceSchema);
