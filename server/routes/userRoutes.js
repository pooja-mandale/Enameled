const express = require('express');
const userController = require('../controllers/userController');
const authController = require('../controllers/authController');
const { uploadMemory } = require('../utils/multer');

const router = express.Router();

// Protect all routes after this middleware
router.use(authController.protect);

router.patch('/updateMe', uploadMemory.single('avatar'), userController.updateMe);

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
