const mongoose = require('mongoose');

const ncertSchema = new mongoose.Schema({
    title: {
        type: String,
        trim: true,
        default: 'NCERT Question'
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: [true, 'NCERT question must belong to a chapter']
    },
    question: String,
    text: String,
    answer: String,
    correctAnswer: String,
    options: [String],
    explanation: String,
    explanationImage: String,
    questionImage: String,
    questions: [{
        question: String,
        text: String,
        answer: String,
        correctAnswer: String,
        options: [String],
        explanation: String,
        explanationImage: String,
        questionImage: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const NCERT = mongoose.model('NCERT', ncertSchema);
module.exports = NCERT;
