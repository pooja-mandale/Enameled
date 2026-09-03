const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: [true, 'Result must belong to a user']
    },
    test: {
        type: mongoose.Schema.ObjectId,
        ref: 'Test',
        required: false
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: false
    },
    type: {
        type: String,
        default: 'MCQ'
    },
    score: {
        type: Number,
        default: 0
    },
    totalMarks: {
        type: Number,
        default: 0
    },
    correctAnswers: {
        type: Number,
        default: 0
    },
    wrongAnswers: {
        type: Number,
        default: 0
    },
    totalQuestions: {
        type: Number,
        default: 0
    },
    percentage: {
        type: Number,
        default: 0
    },
    answers: {
        type: Map,
        of: mongoose.Schema.Types.Mixed,
        default: {}
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Result = mongoose.model('Result', resultSchema);
module.exports = Result;
