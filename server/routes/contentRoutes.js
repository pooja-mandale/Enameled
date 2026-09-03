const express = require('express');
const contentController = require('../controllers/contentController');
const carouselController = require('../controllers/carouselController');
const authController = require('../controllers/authController');
const { uploadDisk } = require('../utils/multer');

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router.post('/upload-image', uploadDisk.any(), contentController.uploadImage);

// Carousels
router.route('/carousels')
    .get(carouselController.getCarousels)
    .post(authController.restrictTo('admin'), uploadDisk.single('image'), carouselController.createCarousel);

router.route('/carousels/:id')
    .patch(authController.restrictTo('admin'), uploadDisk.single('image'), carouselController.updateCarousel)
    .delete(authController.restrictTo('admin'), carouselController.deleteCarousel);

router.route('/subjects')
    .get(contentController.getAllSubjects)
    .post(authController.restrictTo('admin'), contentController.createSubject);

router.route('/subjects/:id')
    .patch(authController.restrictTo('admin'), contentController.updateSubject)
    .delete(authController.restrictTo('admin'), contentController.deleteSubject);

router.route('/chapters')
    .get(contentController.getAllChapters)
    .post(authController.restrictTo('admin'), contentController.createChapter);

router.route('/chapters/:id')
    .patch(authController.restrictTo('admin'), contentController.updateChapter)
    .delete(authController.restrictTo('admin'), contentController.deleteChapter);

// Nested Routes: Subjects -> Chapters
router.route('/subjects/:subjectId/chapters')
    .get(contentController.getAllChapters)
    .post(authController.restrictTo('admin'), contentController.createChapter);

// Materials
// contentController.getMaterialsByChapter -> /chapters/:chapterId/materials
router.route('/chapters/:chapterId/materials')
    .get(contentController.getMaterialsByChapter)
    .post(authController.restrictTo('admin'), uploadDisk.single('file'), contentController.uploadMaterial);

router.get('/materials', contentController.getAllMaterials);

router.route('/materials/:id')
    .patch(authController.restrictTo('admin'), uploadDisk.single('file'), contentController.updateMaterial)
    .delete(authController.restrictTo('admin'), contentController.deleteMaterial);

module.exports = router;

