
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    legacyId: {
        type: Number,
        unique: true,
        sparse: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['Student', 'Instructor', 'Admin'],
        default: 'Student'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    currentStreak: {
        type: Number,
        default: 0
    },
    longestStreak: {
        type: Number,
        default: 0
    },
    lastStudyDate: {
        type: String,
        default: ''
    },
    studyHistory: {
        type: [String],
        default: []
    }
}, {
    collection: 'users',
    versionKey: false
});

module.exports = mongoose.model('User', userSchema);
