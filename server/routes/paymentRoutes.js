const express = require('express');
const paymentController = require('../controllers/paymentController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.post('/create-order', paymentController.createOrder);
router.post(['/verify', '/verify-payment'], paymentController.verifyPayment);

module.exports = router;
