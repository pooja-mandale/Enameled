const express = require('express');
const testController = require('../controllers/testController');
const authController = require('../controllers/authController');

const { uploadDisk } = require('../utils/multer');

const router = express.Router();

router.use(authController.protect);

router.route('/')
    .get(testController.getAllTests)
    .post(authController.restrictTo('admin'), testController.createTest);

router.post('/submit-practice', testController.submitPractice);
router.get(['/my-results', '/results/my-results'], testController.getMyResults);

router.route('/:id')
    .get(testController.getTest)
    .patch(authController.restrictTo('admin'), testController.updateTest)
    .delete(authController.restrictTo('admin'), testController.deleteTest);

router.post('/:id/submit', testController.submitTest);

// Questions routes associated with tests
router.post('/:testId/questions', authController.restrictTo('admin'), uploadDisk.any(), testController.createQuestion);
router.patch('/questions/:id', authController.restrictTo('admin'), uploadDisk.any(), testController.updateQuestion);
router.delete('/questions/:id', authController.restrictTo('admin'), testController.deleteQuestion);

module.exports = router;
