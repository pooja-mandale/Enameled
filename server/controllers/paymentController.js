const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.createOrder = catchAsync(async (req, res, next) => {
    // In a real app, this is where you'd call Razorpay/Stripe API
    const amount = 49900; // 499 INR in paise
    const currency = 'INR';

    res.status(200).json({
        status: 'success',
        data: {
            orderId: "order_mock_" + Date.now(),
            amount,
            currency
        }
    });
});

exports.verifyPayment = catchAsync(async (req, res, next) => {
    // Simulated verification logic
    // In real app, check signature

    const user = await User.findByIdAndUpdate(req.user.id, { isPaid: true }, { new: true });

    if (!user) return next(new AppError('User not found', 404));

    res.status(200).json({
        status: 'success',
        message: 'Payment verified successfully. Welcome to Premium!',
        data: {
            user
        }
    });
});
