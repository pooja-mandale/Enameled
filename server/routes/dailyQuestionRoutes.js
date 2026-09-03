const express = require('express');
const dailyQuestionController = require('../controllers/dailyQuestionController');
const authController = require('../controllers/authController');

const { uploadDisk } = require('../utils/multer');

const router = express.Router();

router.use(authController.protect);

router.get('/practice', dailyQuestionController.getDailyPractice);

// Admin routes
router.use(authController.restrictTo('admin'));

router.route('/')
    .get(dailyQuestionController.getAllDailyQuestions)
    .post(uploadDisk.any(), dailyQuestionController.createDailyQuestion);

router.route('/:id')
    .patch(uploadDisk.any(), dailyQuestionController.updateDailyQuestion)
    .delete(dailyQuestionController.deleteDailyQuestion);

module.exports = router;
