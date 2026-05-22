const mongoose = require('mongoose');

const plannerTaskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'A task must have a title'],
        trim: true
    },
    type: {
        type: String,
        enum: ['personal', 'admin'],
        default: 'personal'
    },
    isGlobal: {
        type: Boolean,
        default: false
    },
    originalTaskId: {
        type: mongoose.Schema.ObjectId,
        ref: 'PlannerTask'
    },
    date: {
        type: Date,
        required: [true, 'A task must have a date']
    },
    subject: {
        type: mongoose.Schema.ObjectId,
        ref: 'Subject',
        required: [true, 'A task must belong to a subject']
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter'
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        // User is required for personal tasks, but optional for global admin tasks
    },
    createdAt: {
        type: Date,
        default: Date.now()
    }
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

const PlannerTask = mongoose.model('PlannerTask', plannerTaskSchema);

module.exports = PlannerTask;
