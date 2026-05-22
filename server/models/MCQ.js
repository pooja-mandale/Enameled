const mongoose = require('mongoose');

const mcqSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'MCQ must have a title'],
        trim: true
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: [true, 'MCQ must belong to a chapter']
    },
    questions: [{
        question: { type: String, required: true },
        options: [String],
        correctAnswer: String,
        explanation: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const MCQ = mongoose.model('MCQ', mcqSchema);
module.exports = MCQ;
