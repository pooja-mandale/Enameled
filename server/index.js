// 1. MUST be at the very top to load your .env file
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const contentRoutes = require('./routes/contentRoutes');
const userRoutes = require('./routes/userRoutes');
const reportRoutes = require('./routes/reportRoutes');
// Ensure testRoutes is imported if you are using it
const testRoutes = require('./routes/testRoutes');
const memeRoutes = require('./routes/memeRoutes');
const blogRoutes = require('./routes/blogRoutes');
const volumeRoutes = require('./routes/volumeRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const plannerRoutes = require('./routes/plannerRoutes');
const contactRoutes = require('./routes/contactRoutes');
const questionRoutes = require('./routes/questionRoutes');
const dailyQuestionRoutes = require('./routes/dailyQuestionRoutes');

// --- INITIALIZE APP ---
const app = express(); // <--- THIS WAS MISSING

// --- GLOBAL MIDDLEWARE ---
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Essential: Allows the server to read JSON from req.body
app.use(cookieParser());
app.use('/uploads', express.static('uploads', {
    setHeaders: (res, filePath) => {
        if (filePath.toLowerCase().endsWith('.pdf')) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'inline');
        }
    }
}));
app.get('/favicon.ico', (req, res) => res.status(204).end()); // Silence favicon.ico 404s
app.use('/public', express.static('public'));

// --- Routes ---
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/content', contentRoutes);
app.use('/api/v1/tests', testRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/memes', memeRoutes);
app.use('/api/v1/blogs', blogRoutes);
app.use('/api/v1/volumes', volumeRoutes);
app.use('/api/v1/payment', paymentRoutes);
app.use('/api/v1/planner', plannerRoutes);
app.use('/api/v1/contact', contactRoutes);
app.use('/api/v1/questions', questionRoutes);
app.use('/api/v1/admin-questions', questionRoutes);
app.use('/api/v1/daily-questions', dailyQuestionRoutes);

app.get(['/', '/api/v1'], (req, res) => {
    res.status(200).send('Education Management API is running...');
});

// --- Error Handling ---
app.use((req, res, next) => {
    const err = new Error(`Can't find ${req.originalUrl} on this server!`);
    err.status = 'fail';
    err.statusCode = 404;
    next(err);
});

app.use((err, req, res, next) => {
    if (err.name === 'JsonWebTokenError') {
        err.statusCode = 401;
        err.status = 'fail';
        err.message = 'Invalid token. Please log in again!';
    }
    if (err.name === 'TokenExpiredError') {
        err.statusCode = 401;
        err.status = 'fail';
        err.message = 'jwt expired';
    }

    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    if (err.code === 11000) {
        err.statusCode = 400;
        err.message = 'Email already exists. Please use a different email.';
    }

    console.error('ERROR 💥', err);
    res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

const User = require('./models/User');

const seedAdminUser = async () => {
    try {
        let adminUser = await User.findOne({ email: 'admin@gmail.com' });
        if (!adminUser) {
            await User.create({
                name: 'System Admin',
                email: 'admin@gmail.com',
                password: 'Admin@123',
                phoneNumber: '9999999999',
                role: 'admin',
                isPaid: true
            });
            console.log('🌱 Admin user (admin@gmail.com) created successfully!');
        } else {
            adminUser.password = 'Admin@123';
            adminUser.role = 'admin';
            adminUser.isPaid = true;
            await adminUser.save({ validateBeforeSave: false });
            console.log('🌱 Admin user (admin@gmail.com) credentials updated successfully!');
        }
    } catch (err) {
        console.error('Seed Admin Error:', err.message);
    }
};

// --- Database Connection & Server Start ---
const DB_URI = process.env.MONGO_URI;
const PORT = process.env.PORT || 8000;

mongoose
    .connect(DB_URI)
    .then(async () => {
        console.log('DB connection successful to MongoDB Atlas!');
        await seedAdminUser();
        app.listen(PORT, () => {
            console.log(`App running on port ${PORT}...`);
        });
    })
    .catch(err => {
        console.log('DB Connection Error: ', err);
    });

process.on('unhandledRejection', err => {
    console.log('UNHANDLED REJECTION! 💥 Shutting down...');
    console.log(err.name, err.message);
});