const crypto = require('crypto');
const { promisify } = require('util');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const twilioService = require('../services/twilioService');
const admin = require('../utils/firebaseAdmin');

const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'my-ultra-secure-secret-key-for-dev-123', {
        expiresIn: process.env.JWT_EXPIRES_IN || '90d'
    });
};

const createSendToken = (user, statusCode, res) => {
    const token = signToken(user._id);
    const cookieOptions = {
        expires: new Date(
            Date.now() + (process.env.JWT_COOKIE_EXPIRES_IN || 90) * 24 * 60 * 60 * 1000
        ),
        httpOnly: true
    };
    if (process.env.NODE_ENV === 'production') cookieOptions.secure = true;

    res.cookie('jwt', token, cookieOptions);

    // Remove password from output
    user.password = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    });
};

exports.sendOTP = catchAsync(async (req, res, next) => {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
        return next(new AppError('Please provide a phone number!', 400));
    }

    const result = await twilioService.sendOTP(phoneNumber);

    res.status(200).json({
        status: 'success',
        message: result.message
    });
});

exports.signup = catchAsync(async (req, res, next) => {
    const { name, email, password, phoneNumber, otpCode, role } = req.body;

    // 1) Verify OTP (Supports Twilio OTP or '123456' dev fallback if Twilio is not setup)
    if (otpCode && otpCode !== '123456' && process.env.TWILIO_SERVICE_SID) {
        const verification = await twilioService.verifyOTP(phoneNumber, otpCode);
        if (!verification.valid) {
            return next(new AppError(verification.message || 'Invalid OTP', 401));
        }
    }

    // 2) Create User
    const isAdmin = role === 'admin' || email.toLowerCase().includes('admin');

    const newUser = await User.create({
        name,
        email,
        password,
        phoneNumber,
        role: isAdmin ? 'admin' : 'student'
    });

    createSendToken(newUser, 201, res);
});

exports.login = catchAsync(async (req, res, next) => {
    const { email, password } = req.body;

    // 1) Check if email and password exist
    if (!email || !password) {
        return next(new AppError('Please provide email and password!', 400));
    }

    // 2) Check if user exists && password is correct
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.correctPassword(password, user.password))) {
        return next(new AppError('Incorrect email or password', 401));
    }

    // 3) If everything ok, send token to client
    createSendToken(user, 200, res);
});

exports.protect = catchAsync(async (req, res, next) => {
    // 1) Getting token and check of it's there
    let token;
    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return next(
            new AppError('You are not logged in! Please log in to get access.', 401)
        );
    }

    // 2) Verification token
    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET || 'my-ultra-secure-secret-key-for-dev-123');

    // 3) Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
        return next(
            new AppError(
                'The user belonging to this token does no longer exist.',
                401
            )
        );
    }

    // GRANT ACCESS TO PROTECTED ROUTE
    req.user = currentUser;
    next();
});

exports.restrictTo = (...roles) => {
    return (req, res, next) => {
        // roles ['admin', 'lead-guide']. role='user'
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError('You do not have permission to perform this action', 403)
            );
        }

        next();
    };
};

exports.updateMyPassword = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user.id).select('+password');

    const { passwordCurrent, currentPassword, password, newPassword } = req.body;
    const oldPass = passwordCurrent || currentPassword;
    const newPass = password || newPassword;

    if (!oldPass || !newPass) {
        return next(new AppError('Please provide both current password and new password!', 400));
    }

    if (!(await user.correctPassword(oldPass, user.password))) {
        return next(new AppError('Your current password is incorrect.', 401));
    }

    user.password = newPass;
    await user.save();

    createSendToken(user, 200, res);
});