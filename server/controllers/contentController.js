const Subject = require('../models/Subject');
const Chapter = require('../models/Chapter');
const Material = require('../models/Material');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const fs = require('fs');
const path = require('path');

// --- SUBJECTS ---

exports.getAllSubjects = catchAsync(async (req, res, next) => {
    const subjects = await Subject.aggregate([
        {
            $lookup: {
                from: 'chapters',
                localField: '_id',
                foreignField: 'subject',
                as: 'chapters'
            }
        },
        {
            $addFields: {
                chapterCount: { $size: '$chapters' }
            }
        },
        {
            $project: {
                chapters: 0 // Remove the actual chapters array to keep response light
            }
        }
    ]);

    res.status(200).json({
        status: 'success',
        results: subjects.length,
        data: {
            subjects
        }
    });
});

exports.createSubject = catchAsync(async (req, res, next) => {
    const newSubject = await Subject.create(req.body);

    res.status(201).json({
        status: 'success',
        data: {
            subject: newSubject
        }
    });
});

exports.updateSubject = catchAsync(async (req, res, next) => {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!subject) {
        return next(new AppError('No subject found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            subject
        }
    });
});

exports.deleteSubject = catchAsync(async (req, res, next) => {
    const subject = await Subject.findByIdAndDelete(req.params.id);

    if (!subject) {
        return next(new AppError('No subject found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// --- CHAPTERS ---
// --- CHAPTERS ---

exports.getAllChapters = catchAsync(async (req, res, next) => {
    let filter = {};
    if (req.params.subjectId) filter = { subject: req.params.subjectId };

    const chapters = await Chapter.find(filter)
        .sort('order')
        .populate('subject')
        .populate('materials');

    // Subscription Logic
    const items = chapters.map((ch, index) => {
        const isLocked = !req.user.isPaid && index >= 2 && req.user.role === 'student';
        return { ...ch.toObject(), isLocked };
    });

    res.status(200).json({
        status: 'success',
        results: items.length,
        data: {
            chapters: items
        }
    });
});
exports.createChapter = catchAsync(async (req, res, next) => {
    if (!req.body.subject) req.body.subject = req.params.subjectId;

    const newChapter = await Chapter.create(req.body);

    res.status(201).json({
        status: 'success',
        data: {
            chapter: newChapter
        }
    });
});

exports.updateChapter = catchAsync(async (req, res, next) => {
    const chapter = await Chapter.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!chapter) {
        return next(new AppError('No chapter found with that ID', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            chapter
        }
    });
});

exports.deleteChapter = catchAsync(async (req, res, next) => {
    const chapter = await Chapter.findByIdAndDelete(req.params.id);

    if (!chapter) {
        return next(new AppError('No chapter found with that ID', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// --- MATERIALS ---

exports.getMaterialsByChapter = catchAsync(async (req, res, next) => {
    // Restriction Check
    if (req.user.role === 'student' && !req.user.isPaid) {
        const chapter = await Chapter.findById(req.params.chapterId).populate('subject');
        if (chapter) {
            // Find all chapters of this subject (or volume if applicable) to check index
            // If the chapter has a volume, we check index within volume
            const filter = chapter.volume ? { volume: chapter.volume } : { subject: chapter.subject };
            const chapters = await Chapter.find(filter).sort('order');
            const chapterIndex = chapters.findIndex(c => c._id.toString() === chapter._id.toString());

            if (chapterIndex >= 2) {
                return next(new AppError('This content is locked for free users. Please upgrade to Premium.', 403));
            }
        }
    }

    const materials = await Material.find({ chapter: req.params.chapterId });

    res.status(200).json({
        status: 'success',
        results: materials.length,
        data: {
            materials
        }
    });
});

exports.uploadMaterial = catchAsync(async (req, res, next) => {
    if (!req.file && !req.body.url) {
        return next(new AppError('Please upload a file or provide a URL', 400));
    }

    let materialData = {
        title: req.body.title,
        type: req.body.type,
        category: req.body.category || 'NOTES',
        chapter: req.params.chapterId,
        description: req.body.description,
        questions: req.body.questions ? (typeof req.body.questions === 'string' ? JSON.parse(req.body.questions) : req.body.questions) : undefined
    };

    if (req.file) {
        // Construct relative URL
        const fileUrl = `/uploads/${req.file.filename}`;

        materialData.url = fileUrl;
        materialData.publicId = req.file.filename; // Storing filename as publicId for consistency/deletion

        // Auto-detect type if not provided, or fallback
        if (!materialData.type) {
            materialData.type = req.file.mimetype === 'application/pdf' ? 'pdf' : 'video';
        }
    } else if (req.body.url) {
        materialData.url = req.body.url;
    } else if (materialData.type !== 'questions') {
        return next(new AppError('Please upload a file or provide a URL', 400));
    }

    const newMaterial = await Material.create(materialData);

    res.status(201).json({
        status: 'success',
        data: {
            material: newMaterial
        }
    });
});

exports.updateMaterial = catchAsync(async (req, res, next) => {
    let material = await Material.findById(req.params.id);
    if (!material) {
        return next(new AppError('No material found with that ID', 404));
    }

    let updates = {
        title: req.body.title,
        description: req.body.description,
        type: req.body.type,
        category: req.body.category,
        questions: req.body.questions ? (typeof req.body.questions === 'string' ? JSON.parse(req.body.questions) : req.body.questions) : undefined
    };

    // If a new file is uploaded
    if (req.file) {
        // 1. Delete old file from local storage if it exists
        if (material.publicId) {
            const oldFilePath = path.join('uploads', material.publicId);
            if (fs.existsSync(oldFilePath)) {
                fs.unlink(oldFilePath, (err) => {
                    if (err) console.error("Failed to delete old file:", err);
                });
            }
        }
        // 2. Upload new file (Multer already saved it)
        const fileUrl = `/uploads/${req.file.filename}`;

        updates.url = fileUrl;
        updates.publicId = req.file.filename;

        if (!updates.type) {
            updates.type = req.file.mimetype === 'application/pdf' ? 'pdf' : 'video';
        }
    }
    // If it's a link update (and not a file upload)
    else if (req.body.url) {
        // If switching from file to link, delete old file
        if (material.publicId) {
            const oldFilePath = path.join('uploads', material.publicId);
            if (fs.existsSync(oldFilePath)) {
                fs.unlink(oldFilePath, (err) => {
                    if (err) console.error("Failed to delete old file:", err);
                });
            }
            updates.publicId = undefined; // Remove publicId
        }
        updates.url = req.body.url;
    }

    const updatedMaterial = await Material.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        status: 'success',
        data: {
            material: updatedMaterial
        }
    });
});

exports.deleteMaterial = catchAsync(async (req, res, next) => {
    const material = await Material.findById(req.params.id);

    if (!material) {
        return next(new AppError('No material found with that ID', 404));
    }

    if (material.publicId) {
        const filePath = path.join('uploads', material.publicId);
        if (fs.existsSync(filePath)) {
            fs.unlink(filePath, (err) => {
                if (err) console.error("Failed to delete file:", err);
            });
        }
    }

    await Material.findByIdAndDelete(req.params.id);

    res.status(204).json({
        status: 'success',
        data: null
    });
});

exports.getAllMaterials = catchAsync(async (req, res, next) => {
    const materials = await Material.find().populate({
        path: 'chapter',
        populate: { path: 'subject' }
    });

    res.status(200).json({
        status: 'success',
        results: materials.length,
        data: {
            materials
        }
    });
});

exports.uploadImage = catchAsync(async (req, res, next) => {
    const file = req.file || (req.files && req.files[0]);

    if (!file) {
        return next(new AppError('Please provide an image file to upload!', 400));
    }

    const relativeUrl = `uploads/${file.filename}`;
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fullUrl = `${baseUrl}/${relativeUrl}`;

    res.status(200).json({
        status: 'success',
        message: 'Image uploaded successfully',
        data: {
            url: relativeUrl,
            fullUrl: fullUrl,
            filename: file.filename,
            path: relativeUrl
        }
    });
});

