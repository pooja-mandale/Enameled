const multer = require('multer');
const path = require('path');
const AppError = require('./appError');

// --- Disk Storage (for Materials/Videos) ---
const diskStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        // Unique filename: fieldname-timestamp-random.ext
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Determine allowed types based on route or generic check
    // For now, allow images, videos, pdfs
    if (file.mimetype.startsWith('image') || file.mimetype.startsWith('video') || file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new AppError('Not an image/video/pdf! Please upload only supported files.', 400), false);
    }
};

const uploadDisk = multer({
    storage: diskStorage,
    fileFilter: fileFilter
});

// --- Memory Storage (for Avatars/Cloudinary) ---
const memoryStorage = multer.memoryStorage();

const uploadMemory = multer({
    storage: memoryStorage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image')) {
            cb(null, true);
        } else {
            cb(new AppError('Not an image! Please upload only images.', 400), false);
        }
    }
});

module.exports = {
    uploadDisk,
    uploadMemory
};
