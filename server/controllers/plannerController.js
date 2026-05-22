const PlannerTask = require('../models/PlannerTask');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.getPlannerTasks = catchAsync(async (req, res, next) => {
    let filter = {};

    // Support filtering by date
    if (req.query.date) {
        const date = new Date(req.query.date);
        const startOfDay = new Date(date.setHours(0, 0, 0, 0));
        const endOfDay = new Date(date.setHours(23, 59, 59, 999));

        filter.date = {
            $gte: startOfDay,
            $lte: endOfDay
        };
    }

    // Fetch Personal Tasks
    const personalFilter = { ...filter, user: req.user.id };
    const personalTasks = await PlannerTask.find(personalFilter)
        .populate('subject')
        .populate('chapter')
        .sort('date');

    // Fetch Global/Admin Tasks (only if looking for specific date or range)
    // We only want Admin tasks that do NOT have a corresponding personal copy (completion copy)
    // actually, let's just return both and let frontend merge/hide?
    // Optimization: If a personal task has `originalTaskId` matching a global task, it means user has interacted with it.

    // Fetch Admin Tasks for this date
    const adminFilter = { ...filter, type: 'admin' }; // isGlobal: true
    const adminTasks = await PlannerTask.find(adminFilter)
        .populate('subject')
        .populate('chapter')
        .sort('date');

    // Combine
    // If an admin task exists, check if user has a personal task with originalTaskId === adminTask._id
    // If so, the personal task takes precedence (contains completion status)

    // Map personal tasks by originalTaskId for quick lookup
    const personalMap = new Map();
    personalTasks.forEach(t => {
        if (t.originalTaskId) personalMap.set(t.originalTaskId.toString(), t);
    });

    const finalTasks = [...personalTasks];

    adminTasks.forEach(adminTask => {
        if (!personalMap.has(adminTask._id.toString())) {
            // User hasn't interacted with this admin task yet, so add it
            // We can add a flag to indicate it's an admin suggestion
            const tasksObj = adminTask.toObject();
            tasksObj.isAdminSuggestion = true;
            finalTasks.push(tasksObj);
        }
    });

    // Re-sort
    finalTasks.sort((a, b) => new Date(a.date) - new Date(b.date));

    res.status(200).json({
        status: 'success',
        results: finalTasks.length,
        data: {
            tasks: finalTasks
        }
    });
});

exports.createPlannerTask = catchAsync(async (req, res, next) => {
    // If Admin, they can set type='admin'
    let taskData = { ...req.body };

    if (req.user.role === 'admin' && req.body.isGlobal) {
        taskData.type = 'admin';
        taskData.user = req.user.id; // Admin is the creator
    } else {
        taskData.type = 'personal';
        taskData.user = req.user.id;
    }

    const newTask = await PlannerTask.create(taskData);

    res.status(201).json({
        status: 'success',
        data: {
            task: newTask
        }
    });
});

exports.updatePlannerTask = catchAsync(async (req, res, next) => {
    const task = await PlannerTask.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        req.body,
        {
            new: true,
            runValidators: true
        }
    );

    if (!task) {
        return next(new AppError('No task found with that ID or you do not have permission', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            task
        }
    });
});

exports.deletePlannerTask = catchAsync(async (req, res, next) => {
    const task = await PlannerTask.findOneAndDelete({ _id: req.params.id, user: req.user.id });

    if (!task) {
        return next(new AppError('No task found with that ID or you do not have permission', 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});
