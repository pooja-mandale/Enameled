const Test = require('../models/Test');
const Question = require('../models/Question');
const Chapter = require('../models/Chapter');
const Result = require('../models/Result');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// --- TESTS ---

exports.getAllTests = catchAsync(async (req, res, next) => {
    let filter = {};
    if (req.params.subjectId) filter.subject = req.params.subjectId;
    if (req.params.chapterId) filter.chapter = req.params.chapterId;
    if (req.query.category) filter.category = req.query.category;

    const tests = await Test.find(filter).populate('subject').populate({
        path: 'chapter',
        options: { sort: { 'order': 1 } }
    });

    // Determine locked status
    const processedTests = await Promise.all(tests.map(async (test) => {
        let isLocked = false;
        if (test.chapter && !req.user.isPaid && req.user.role === 'student') {
            // Find all chapters of this subject to check index
            const chapters = await Chapter.find({ subject: test.subject }).sort('order');
            const chapterIndex = chapters.findIndex(c => c._id.toString() === test.chapter._id.toString());
            if (chapterIndex >= 2) isLocked = true;
        }
        return { ...test.toObject(), isLocked };
    }));

    res.status(200).json({
        status: 'success',
        results: processedTests.length,
        data: {
            tests: processedTests
        }
    });
});

exports.createTest = catchAsync(async (req, res, next) => {
    const newTest = await Test.create(req.body);

    res.status(201).json({
        status: 'success',
        data: {
            test: newTest
        }
    });
});

exports.getTest = catchAsync(async (req, res, next) => {
    const test = await Test.findById(req.params.id).populate('subject').populate('chapter');
    if (!test) return next(new AppError('No test found with that ID', 404));

    // Restriction Check
    if (test.chapter && !req.user.isPaid && req.user.role === 'student') {
        const chapters = await Chapter.find({ subject: test.subject }).sort('order');
        const chapterIndex = chapters.findIndex(c => c._id.toString() === test.chapter._id.toString());
        if (chapterIndex >= 2) {
            return next(new AppError('This content is locked for free users. Please upgrade to Premium.', 403));
        }
    }

    // Also fetch questions for this test
    const questions = await Question.find({ test: req.params.id });

    res.status(200).json({
        status: 'success',
        data: {
            test,
            questions
        }
    });
});

exports.updateTest = catchAsync(async (req, res, next) => {
    const test = await Test.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });
    if (!test) return next(new AppError('No test found with that ID', 404));

    res.status(200).json({
        status: 'success',
        data: {
            test
        }
    });
});

exports.deleteTest = catchAsync(async (req, res, next) => {
    const test = await Test.findByIdAndDelete(req.params.id);
    if (!test) return next(new AppError('No test found with that ID', 404));

    // Delete all questions associated with this test
    await Question.deleteMany({ test: req.params.id });

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// --- QUESTIONS ---

exports.createQuestion = catchAsync(async (req, res, next) => {
    if (!req.body.test) req.body.test = req.params.testId;

    const newQuestion = await Question.create(req.body);

    // Update total marks of the test
    const test = await Test.findById(req.body.test);
    test.totalMarks += newQuestion.marks;
    await test.save();

    res.status(201).json({
        status: 'success',
        data: {
            question: newQuestion
        }
    });
});

exports.updateQuestion = catchAsync(async (req, res, next) => {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });
    if (!question) return next(new AppError('No question found with that ID', 404));

    // Note: Complex logic needed here if marks change to update Test total marks ideally

    res.status(200).json({
        status: 'success',
        data: {
            question
        }
    });
});

exports.deleteQuestion = catchAsync(async (req, res, next) => {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return next(new AppError('No question found with that ID', 404));

    // Decrease total marks
    const test = await Test.findById(question.test);
    if (test) {
        test.totalMarks -= question.marks;
        await test.save();
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// --- RESULTS & SUBMISSION ---

exports.submitTest = catchAsync(async (req, res, next) => {
    // req.body.answers = { questionId1: selectedIndex, questionId2: selectedIndex ... }
    const { answers } = req.body;
    const testId = req.params.id;

    const test = await Test.findById(testId);
    if (!test) return next(new AppError('Test not found', 404));

    const questions = await Question.find({ test: testId });

    let score = 0;
    let correctCount = 0;
    let wrongCount = 0;

    questions.forEach(question => {
        const userHeaderAnswer = answers[question._id]; // Get user answer for this question

        // If user answered this question
        if (userHeaderAnswer !== undefined && userHeaderAnswer !== null) {
            if (Number(userHeaderAnswer) === question.correctAnswer) {
                score += question.marks;
                correctCount++;
            } else {
                wrongCount++;
            }
        }
    });

    const totalMarks = test.totalMarks;
    const percentage = (score / totalMarks) * 100;

    const newResult = await Result.create({
        user: req.user.id,
        test: testId,
        score,
        totalMarks,
        correctAnswers: correctCount,
        wrongAnswers: wrongCount,
        percentage
    });

    res.status(201).json({
        status: 'success',
        data: {
            result: newResult
        }
    });
});

exports.getMyResults = catchAsync(async (req, res, next) => {
    const results = await Result.find({ user: req.user.id }).populate('test', 'title type');

    res.status(200).json({
        status: 'success',
        results: results.length,
        data: {
            results
        }
    });
});
