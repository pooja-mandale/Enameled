const express = require('express');
const memeController = require('../controllers/memeController');
const authController = require('../controllers/authController');

const { uploadDisk } = require('../utils/multer');

const router = express.Router();

router.use(authController.protect);

router.get('/', memeController.getMemes);
router.get('/favorites', memeController.getFavorites);
router.post('/:memeId/like', memeController.likeMeme);

// Admin endpoints
router.route('/admin')
    .get(authController.restrictTo('admin'), memeController.getMemes)
    .post(authController.restrictTo('admin'), uploadDisk.any(), memeController.createMeme);

router.route('/admin/:id')
    .delete(authController.restrictTo('admin'), memeController.deleteMeme);

module.exports = router;
