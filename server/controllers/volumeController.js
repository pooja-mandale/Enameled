const Volume = require('../models/Volume');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.getAllVolumes = catchAsync(async (req, res, next) => {
    let filter = {};
    if (req.params.subjectId) filter = { subject: req.params.subjectId };

    const volumes = await Volume.find(filter).sort('order');

    res.status(200).json({
        status: 'success',
        results: volumes.length,
        data: {
            volumes
        }
    });
});

exports.createVolume = catchAsync(async (req, res, next) => {
    if (!req.body.subject) req.body.subject = req.params.subjectId;

    const newVolume = await Volume.create(req.body);

    res.status(201).json({
        status: 'success',
        data: {
            volume: newVolume
        }
    });
});

exports.getVolume = catchAsync(async (req, res, next) => {
    const volume = await Volume.findById(req.params.id).populate({
        path: 'chapters',
        options: { sort: { 'order': 1 } }
    });

    if (!volume) {
        return next(new AppError('No volume found with that ID', 404));
    }

    const volumeObj = volume.toObject();
    if (volumeObj.chapters) {
        volumeObj.chapters = volumeObj.chapters.map((ch, index) => {
            const isLocked = !req.user.isPaid && index >= 2 && req.user.role === 'student';
            return { ...ch, isLocked };
        });
    }

    res.status(200).json({
        status: 'success',
        data: {
            volume: volumeObj
        }
    });
});

exports.updateVolume = catchAsync(async (req, res, next) => {
    const volume = await Volume.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!volume) {
        return next(new AppError('No volume found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            volume
        }
    });
});

exports.deleteVolume = catchAsync(async (req, res, next) => {
    const volume = await Volume.findByIdAndDelete(req.params.id);

    if (!volume) {
        return next(new AppError('No volume found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

const Chapter = require('../models/Chapter');

exports.getChaptersByVolume = catchAsync(async (req, res, next) => {
    const chapters = await Chapter.find({ volume: req.params.volumeId }).sort('order');

    // Subscription Logic: First 2 chapters are free
    const processedChapters = chapters.map((ch, index) => {
        const isLocked = !req.user.isPaid && index >= 2 && req.user.role === 'student';
        return { ...ch.toObject(), isLocked };
    });

    res.status(200).json({
        status: 'success',
        results: processedChapters.length,
        data: {
            chapters: processedChapters
        }
    });
});

exports.createChapterForVolume = catchAsync(async (req, res, next) => {
    // If we want to automatically set the subject based on the volume
    const volume = await Volume.findById(req.params.volumeId);
    if (!volume) return next(new AppError('No volume found', 404));

    const newChapter = await Chapter.create({
        ...req.body,
        volume: req.params.volumeId,
        subject: volume.subject
    });

    res.status(201).json({
        status: 'success',
        data: {
            chapter: newChapter
        }
    });
});
