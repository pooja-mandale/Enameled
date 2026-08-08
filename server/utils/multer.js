const multer = require('multer');
const path = require('path');
const fs = require('fs');
const AppError = require('./appError');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// --- Disk Storage (for Materials/Videos/Images) ---
const diskStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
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
