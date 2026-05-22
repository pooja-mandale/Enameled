const DailyQuestion = require('../models/DailyQuestion');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.getAllDailyQuestions = catchAsync(async (req, res, next) => {
    const questions = await DailyQuestion.find().sort('-createdAt');

    res.status(200).json({
        status: 'success',
        results: questions.length,
        data: {
            questions
        }
    });
});

exports.createDailyQuestion = catchAsync(async (req, res, next) => {
    const newQuestion = await DailyQuestion.create(req.body);

    res.status(201).json({
        status: 'success',
        data: {
            question: newQuestion
        }
    });
});

exports.updateDailyQuestion = catchAsync(async (req, res, next) => {
    const question = await DailyQuestion.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!question) {
        return next(new AppError('No question found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            question
        }
    });
});

exports.deleteDailyQuestion = catchAsync(async (req, res, next) => {
    const question = await DailyQuestion.findByIdAndDelete(req.params.id);

    if (!question) {
        return next(new AppError('No question found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

exports.getDailyPractice = catchAsync(async (req, res, next) => {
    // Get 5 random active daily questions for the practice
    const questions = await DailyQuestion.aggregate([
        { $match: { active: true } },
        { $sample: { size: 5 } }
    ]);

    res.status(200).json({
        status: 'success',
        results: questions.length,
        data: {
            questions
        }
    });
});
