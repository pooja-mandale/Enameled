const express = require('express');
const questionController = require('../controllers/questionController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

// PYQ
router.get('/pyq/:chapterId', questionController.getPYQsByChapter);
router.post('/pyq/:chapterId', authController.restrictTo('admin'), questionController.createPYQ);
router.delete('/pyq/:id', authController.restrictTo('admin'), questionController.deletePYQ);

// MCQ
router.get('/mcq/:chapterId', questionController.getMCQsByChapter);
router.post('/mcq/:chapterId', authController.restrictTo('admin'), questionController.createMCQ);
router.delete('/mcq/:id', authController.restrictTo('admin'), questionController.deleteMCQ);

module.exports = router;
