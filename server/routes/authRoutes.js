const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.post('/send-otp', authController.sendOTP);
router.patch(['/updateMyPassword', '/updatePassword'], authController.protect, authController.updateMyPassword);

module.exports = router;
