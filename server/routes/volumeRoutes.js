const express = require('express');
const volumeController = require('../controllers/volumeController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.route('/')
    .get(volumeController.getAllVolumes)
    .post(authController.restrictTo('admin'), volumeController.createVolume);

router.route('/:id')
    .get(volumeController.getVolume)
    .patch(authController.restrictTo('admin'), volumeController.updateVolume)
    .delete(authController.restrictTo('admin'), volumeController.deleteVolume);

router.route('/:volumeId/chapters')
    .get(volumeController.getChaptersByVolume)
    .post(authController.restrictTo('admin'), volumeController.createChapterForVolume);

module.exports = router;
