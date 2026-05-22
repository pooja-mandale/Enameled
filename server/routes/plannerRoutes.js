const express = require('express');
const plannerController = require('../controllers/plannerController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.route('/')
    .get(plannerController.getPlannerTasks)
    .post(plannerController.createPlannerTask);

router.route('/:id')
    .patch(plannerController.updatePlannerTask)
    .delete(plannerController.deletePlannerTask);

module.exports = router;
