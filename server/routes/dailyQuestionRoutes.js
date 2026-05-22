const express = require('express');
const dailyQuestionController = require('../controllers/dailyQuestionController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.get('/practice', dailyQuestionController.getDailyPractice);

// Admin routes
router.use(authController.restrictTo('admin'));

router.route('/')
    .get(dailyQuestionController.getAllDailyQuestions)
    .post(dailyQuestionController.createDailyQuestion);

router.route('/:id')
    .patch(dailyQuestionController.updateDailyQuestion)
    .delete(dailyQuestionController.deleteDailyQuestion);

module.exports = router;
