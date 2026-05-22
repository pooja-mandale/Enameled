const PYQ = require('../models/PYQ');
const MCQ = require('../models/MCQ');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// --- PYQ CONTROLLERS ---
exports.getPYQsByChapter = catchAsync(async (req, res) => {
    const pyqs = await PYQ.find({ chapter: req.params.chapterId });
    res.status(200).json({ status: 'success', results: pyqs.length, data: { pyqs } });
});

exports.createPYQ = catchAsync(async (req, res) => {
    const newPYQ = await PYQ.create({ ...req.body, chapter: req.params.chapterId });
    res.status(201).json({ status: 'success', data: { pyq: newPYQ } });
});

exports.deletePYQ = catchAsync(async (req, res) => {
    await PYQ.findByIdAndDelete(req.params.id);
    res.status(204).json({ status: 'success', data: null });
});

// --- MCQ CONTROLLERS ---
exports.getMCQsByChapter = catchAsync(async (req, res) => {
    const mcqs = await MCQ.find({ chapter: req.params.chapterId });
    res.status(200).json({ status: 'success', results: mcqs.length, data: { mcqs } });
});

exports.createMCQ = catchAsync(async (req, res) => {
    const newMCQ = await MCQ.create({ ...req.body, chapter: req.params.chapterId });
    res.status(201).json({ status: 'success', data: { mcq: newMCQ } });
});

exports.deleteMCQ = catchAsync(async (req, res) => {
    await MCQ.findByIdAndDelete(req.params.id);
    res.status(204).json({ status: 'success', data: null });
});
