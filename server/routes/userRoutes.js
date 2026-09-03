const express = require('express');
const userController = require('../controllers/userController');
const authController = require('../controllers/authController');
const { uploadMemory } = require('../utils/multer');

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

// Student & User routes (accessible to all authenticated users)
router.get('/activity/me', userController.getUserActivity);
router.get('/activity/:id', userController.getUserActivity);
router.patch('/updateMe', uploadMemory.single('avatar'), userController.updateMe);
router.patch(['/updateMyPassword', '/updatePassword'], authController.updateMyPassword);
router.patch('/updateFcmToken', userController.updateFcmToken);
router.post('/save-progress', userController.saveProgress);
router.post('/streak-reminder', userController.triggerStreakReminder);

router.get('/attendance/questions', userController.getAttendanceQuestions);
router.post(['/attendance', '/attendance/mark'], userController.markAttendance);

// Admin only routes
router.use(authController.restrictTo('admin'));

router.route('/')
    .get(userController.getAllUsers);

router.route('/:id')
    .patch(userController.updateUser)
    .delete(userController.deleteUser);

module.exports = router;

