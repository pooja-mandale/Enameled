const DailyQuestion = require('../models/DailyQuestion');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// Helper to process uploaded files for daily questions
const processDailyUploadedFiles = (req) => {
    if (req && req.files && Array.isArray(req.files)) {
        req.files.forEach(file => {
            const filename = file.filename || file.path.split(/[\/\\]/).pop();
            const relativePath = `uploads/${filename}`;
            if (file.fieldname === 'questionImage' || file.fieldname === 'image') {
                req.body.questionImage = relativePath;
                req.body.image = relativePath;
            } else if (file.fieldname === 'explanationImage') {
                req.body.explanationImage = relativePath;
            }
        });
    }
    if (req.body.questionImage && !req.body.image) req.body.image = req.body.questionImage;
    if (req.body.image && !req.body.questionImage) req.body.questionImage = req.body.image;
};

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
    processDailyUploadedFiles(req);
    if (typeof req.body.options === 'string') {
        try { req.body.options = JSON.parse(req.body.options); } catch (e) {}
    }

    const newQuestion = await DailyQuestion.create(req.body);

    res.status(201).json({
        status: 'success',
        data: {
            question: newQuestion
        }
    });
});

exports.updateDailyQuestion = catchAsync(async (req, res, next) => {
    processDailyUploadedFiles(req);
    if (typeof req.body.options === 'string') {
        try { req.body.options = JSON.parse(req.body.options); } catch (e) {}
    }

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
