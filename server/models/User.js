const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please tell us your name!']
    },
    email: {
        type: String,
        required: [true, 'Please provide your email'],
        unique: true,
        lowercase: true
    },
    phoneNumber: {
        type: String,
        required: [true, 'Please provide your phone number'],
        unique: true
    },
    password: {
        type: String,
        required: [true, 'Please provide a password'],
        minlength: 8,
        select: false
    },
    otp: String,
    otpExpires: Date,
    role: {
        type: String,
        enum: ['student', 'teacher', 'admin'],
        default: 'student'
    },
    isPaid: {
        type: Boolean,
        default: false
    },
    streak: {
        type: Number,
        default: 0
    },
    lastAttendanceDate: {
        type: Date
    },
    attendanceHistory: [Date],
    avatar: {
        type: String,
        default: ''
    },
    fcmToken: {
        type: String,
        default: ''
    },
    questionProgress: {
        type: Map,
        of: Number,
        default: {}
    },
    solvedQuestions: [{
        questionId: String,
        chapterId: String,
        subjectId: String,
        isCorrect: Boolean,
        solvedAt: { type: Date, default: Date.now }
    }],
    completedChapters: [{
        chapterId: String,
        subjectId: String,
        completedAt: { type: Date, default: Date.now }
    }],
    activityLogs: [{
        action: String,
        subjectName: String,
        chapterTitle: String,
        timestamp: { type: Date, default: Date.now }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.correctPassword = async function (candidatePassword, userPassword) {
    return await bcrypt.compare(candidatePassword, userPassword);
};

const User = mongoose.model('User', userSchema);
module.exports = User;