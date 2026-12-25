
const mongoose = require('mongoose');

async function connectDatabase() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing from .env');
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('------------------------------------');
        console.log('MongoDB Connected Successfully!');
        console.log(`Database: ${mongoose.connection.name}`);
        console.log('------------------------------------');

    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        throw error;
    }
}

module.exports = connectDatabase;
