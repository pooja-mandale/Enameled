const mongoose = require('mongoose');

const mcqSchema = new mongoose.Schema({
    title: {
        type: String,
        trim: true,
        default: 'MCQ Question'
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: [true, 'MCQ must belong to a chapter']
    },
    question: String,
    text: String,
    answer: String,
    correctAnswer: String,
    options: [String],
    explanation: String,
    explanationImage: String,
    questionImage: String,
    image: String,
    questions: [{
        question: String,
        text: String,
        answer: String,
        correctAnswer: String,
        options: [String],
        explanation: String,
        explanationImage: String,
        questionImage: String,
        image: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const MCQ = mongoose.model('MCQ', mcqSchema);
module.exports = MCQ;
