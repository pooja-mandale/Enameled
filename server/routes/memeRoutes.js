const express = require('express');
const memeController = require('../controllers/memeController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.get('/', memeController.getMemes);
router.get('/favorites', memeController.getFavorites);
router.post('/:memeId/like', memeController.likeMeme);

module.exports = router;
