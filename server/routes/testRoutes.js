const express = require('express');
const testController = require('../controllers/testController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.route('/')
    .get(testController.getAllTests)
    .post(authController.restrictTo('admin'), testController.createTest);

router.get('/results/my-results', testController.getMyResults);

router.route('/:id')
    .get(testController.getTest)
    .patch(authController.restrictTo('admin'), testController.updateTest)
    .delete(authController.restrictTo('admin'), testController.deleteTest);

router.post('/:id/submit', testController.submitTest);

// Questions nested routes? Or separate? 
// testController doesn't have createQuestion nested in test route in the controller args, but logical REST pattern:
// However, controller expects testId in params OR body.
// Let's forward to separate question routes or handle here?
// testController exports createQuestion, updateQuestion, deleteQuestion.
// These are usually /questions/:id

module.exports = router;
