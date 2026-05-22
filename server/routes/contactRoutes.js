const express = require('express');
const contactController = require('../controllers/contactController');
const authController = require('../controllers/authController');

const router = express.Router();

// Allow anyone to send contact email? Or only logged in?
// Controller uses req.user?._id so it handles optional user.
// But mostly contact forms are public.
// However, if we want to protect admin routes:

router.post('/', contactController.sendContactEmail);

router.use(authController.protect);
router.use(authController.restrictTo('admin'));

router.get('/', contactController.getAllContacts);
router.delete('/:id', contactController.deleteContact);

module.exports = router;
