const mongoose = require('mongoose');

const platformSettingSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        default: 'default'
    },
    projectName: {
        type: String,
        default: 'SkillSphere',
        trim: true
    },
    tagline: {
        type: String,
        default: 'Learn, Grow and Succeed',
        trim: true
    },
    description: {
        type: String,
        default: 'Online Learning Platform connecting students and instructors with structured courses, lessons, and downloadable resources.',
        trim: true
    },
    supportEmail: {
        type: String,
        default: 'support@skillsphere.edu',
        trim: true
    },
    announcement: {
        type: String,
        default: '',
        trim: true
    },
    allowStudentRegistration: {
        type: Boolean,
        default: true
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'platform_settings',
    versionKey: false
});

module.exports = mongoose.model('PlatformSetting', platformSettingSchema);
