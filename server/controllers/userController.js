const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');

exports.getAllUsers = catchAsync(async (req, res, next) => {
    const users = await User.find({ role: 'student' }); // Only fetch students for now

    res.status(200).json({
        status: 'success',
        results: users.length,
        data: {
            users
        }
    });
});

exports.updateUser = catchAsync(async (req, res, next) => {
    // Filtered body to allow only specific updates
    const filteredBody = {
        isPaid: req.body.isPaid,
        name: req.body.name,
        email: req.body.email,
        avatar: req.body.avatar
    };

    const user = await User.findByIdAndUpdate(req.params.id, filteredBody, {
        new: true,
        runValidators: true
    });

    if (!user) {
        return next(new AppError('No user found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            user
        }
    });
});

exports.updateMe = catchAsync(async (req, res, next) => {
    // 1) Create error if user POSTs password data
    if (req.body.password || req.body.passwordConfirm) {
        return next(new AppError('This route is not for password updates.', 400));
    }

    // 2) Filtered out unwanted fields names that are not allowed to be updated
    const filteredBody = {};
    if (req.body.name) filteredBody.name = req.body.name;
    if (req.body.email) filteredBody.email = req.body.email;

    // 3) Handle Avatar upload to Cloudinary if file exists
    if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'edumanagement/avatars');
        filteredBody.avatar = result.secure_url;
    }

    // 4) Update user document
    const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        status: 'success',
        data: {
            user: updatedUser
        }
    });
});

exports.deleteUser = catchAsync(async (req, res, next) => {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
        return next(new AppError('No user found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// --- ATTENDANCE & STREAKS ---

const Question = require('../models/Question');

exports.getAttendanceQuestions = catchAsync(async (req, res, next) => {
    // Fetch 10 random questions
    const questions = await Question.aggregate([
        { $sample: { size: 10 } }
    ]);

    res.status(200).json({
        status: 'success',
        results: questions.length,
        data: {
            questions
        }
    });
});

exports.markAttendance = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user.id);

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Check if attendance already marked today
    if (user.lastAttendanceDate) {
        const lastDate = new Date(user.lastAttendanceDate.getFullYear(), user.lastAttendanceDate.getMonth(), user.lastAttendanceDate.getDate());
        if (lastDate.getTime() === today.getTime()) {
            return next(new AppError('Attendance already marked for today', 400));
        }
    }

    // Update streak logic
    let newStreak = 1;
    if (user.lastAttendanceDate) {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const lastDate = new Date(user.lastAttendanceDate.getFullYear(), user.lastAttendanceDate.getMonth(), user.lastAttendanceDate.getDate());

        if (lastDate.getTime() === yesterday.getTime()) {
            newStreak = user.streak + 1;
        }
    }

    user.streak = newStreak;
    user.lastAttendanceDate = now;
    user.attendanceHistory.push(now);

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        data: {
            streak: user.streak,
            message: 'Attendance marked successfully'
        }
    });
});
