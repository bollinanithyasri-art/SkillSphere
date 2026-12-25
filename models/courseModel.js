
const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    legacyId: {
        type: Number,
        unique: true,
        sparse: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    instructor: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    duration: {
        type: String,
        required: true
    },
    instructorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }
}, {
    collection: 'courses',
    versionKey: false
});

module.exports = mongoose.model('Course', courseSchema);
