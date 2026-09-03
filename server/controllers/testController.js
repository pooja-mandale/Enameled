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

    // Fetch questions for this test
    let questions = await Question.find({ test: req.params.id });

    // Fallback: If no direct test questions, check chapter or sample questions pool
    if ((!questions || questions.length === 0) && test.chapter) {
        questions = await Question.find({ chapter: test.chapter._id || test.chapter });
    }
    if (!questions || questions.length === 0) {
        questions = await Question.aggregate([{ $sample: { size: 10 } }]);
    }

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

// Helper to process uploaded files
const processTestUploadedFiles = (req) => {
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

// --- QUESTIONS ---

exports.createQuestion = catchAsync(async (req, res, next) => {
    processTestUploadedFiles(req);
    if (!req.body.test) req.body.test = req.params.testId;
    if (typeof req.body.options === 'string') {
        try { req.body.options = JSON.parse(req.body.options); } catch (e) {}
    }

    const newQuestion = await Question.create(req.body);

    // Update total marks of the test
    const test = await Test.findById(req.body.test);
    if (test) {
        test.totalMarks = (test.totalMarks || 0) + (newQuestion.marks || 1);
        await test.save();
    }

    res.status(201).json({
        status: 'success',
        data: {
            question: newQuestion
        }
    });
});

exports.updateQuestion = catchAsync(async (req, res, next) => {
    processTestUploadedFiles(req);
    if (typeof req.body.options === 'string') {
        try { req.body.options = JSON.parse(req.body.options); } catch (e) {}
    }

    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });
    if (!question) return next(new AppError('No question found with that ID', 404));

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

exports.submitPractice = catchAsync(async (req, res, next) => {
    const { chapterId, type, answers, score, totalMarks, correctAnswers, wrongAnswers, totalQuestions } = req.body;
    const userId = req.user.id;

    let calculatedPercentage = 0;
    if (totalQuestions && totalQuestions > 0) {
        calculatedPercentage = Math.round(((correctAnswers || 0) / totalQuestions) * 100);
    } else if (totalMarks && totalMarks > 0) {
        calculatedPercentage = Math.round(((score || 0) / totalMarks) * 100);
    }

    const newResult = await Result.create({
        user: userId,
        chapter: chapterId || null,
        type: type || 'MCQ',
        score: score || 0,
        totalMarks: totalMarks || 0,
        correctAnswers: correctAnswers || 0,
        wrongAnswers: wrongAnswers || 0,
        totalQuestions: totalQuestions || 0,
        percentage: calculatedPercentage,
        answers: answers || {}
    });

    if (chapterId) {
        try {
            const User = require('../models/User');
            await User.findByIdAndUpdate(userId, {
                $addToSet: { completedChapters: { chapterId, completedAt: new Date() } }
            });
        } catch (_) { }
    }

    res.status(201).json({
        status: 'success',
        message: 'Practice session submitted successfully',
        data: {
            result: newResult
        }
    });
});

exports.submitTest = catchAsync(async (req, res, next) => {
    const { answers } = req.body;
    const testId = req.params.id;

    const test = await Test.findById(testId);
    if (!test) return next(new AppError('Test not found', 404));

    const questions = await Question.find({ test: testId });

    let score = 0;
    let correctCount = 0;
    let wrongCount = 0;

    questions.forEach(question => {
        const userHeaderAnswer = answers[question._id];

        if (userHeaderAnswer !== undefined && userHeaderAnswer !== null) {
            if (Number(userHeaderAnswer) === question.correctAnswer) {
                score += question.marks;
                correctCount++;
            } else {
                wrongCount++;
            }
        }
    });

    const totalMarks = test.totalMarks || 100;
    const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;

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
    let filter = { user: req.user.id };
    if (req.query.chapterId) filter.chapter = req.query.chapterId;
    if (req.query.type) filter.type = req.query.type;

    const results = await Result.find(filter).sort('-createdAt').populate('test', 'title type').populate('chapter', 'title');

    res.status(200).json({
        status: 'success',
        results: results.length,
        data: {
            results
        }
    });
});
