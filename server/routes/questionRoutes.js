const express = require('express');
const questionController = require('../controllers/questionController');
const authController = require('../controllers/authController');
const { uploadDisk } = require('../utils/multer');

const router = express.Router();

router.use(authController.protect);

// Manual / Unified Route Fallbacks
router.route('/manual')
    .patch(authController.restrictTo('admin'), uploadDisk.any(), questionController.updateManualQuestion)
    .delete(authController.restrictTo('admin'), questionController.deleteManualQuestion);

// PYQ
router.get(['/chapter/:chapterId/pyq', '/pyq/:chapterId'], questionController.getPYQsByChapter);
router.post(['/chapter/:chapterId/pyq', '/pyq/:chapterId'], authController.restrictTo('admin'), uploadDisk.any(), questionController.createPYQ);
router.patch('/pyq/:id', authController.restrictTo('admin'), uploadDisk.any(), questionController.updatePYQ);
router.delete('/pyq/:id', authController.restrictTo('admin'), questionController.deletePYQ);

// MCQ
router.get(['/chapter/:chapterId/mcq', '/mcq/:chapterId'], questionController.getMCQsByChapter);
router.post(['/chapter/:chapterId/mcq', '/mcq/:chapterId'], authController.restrictTo('admin'), uploadDisk.any(), questionController.createMCQ);
router.patch('/mcq/:id', authController.restrictTo('admin'), uploadDisk.any(), questionController.updateMCQ);
router.delete('/mcq/:id', authController.restrictTo('admin'), questionController.deleteMCQ);

// NCERT
router.get(['/chapter/:chapterId/ncert', '/ncert/:chapterId'], questionController.getNCERTByChapter);
router.post(['/chapter/:chapterId/ncert', '/ncert/:chapterId'], authController.restrictTo('admin'), uploadDisk.any(), questionController.createNCERT);
router.patch('/ncert/:id', authController.restrictTo('admin'), uploadDisk.any(), questionController.updateNCERT);
router.delete('/ncert/:id', authController.restrictTo('admin'), questionController.deleteNCERT);

module.exports = router;
