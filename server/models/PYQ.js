const mongoose = require('mongoose');

const pyqSchema = new mongoose.Schema({
    title: {
        type: String,
        trim: true,
        default: 'PYQ Question'
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: [true, 'PYQ must belong to a chapter']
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
        image: String,
        year: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const PYQ = mongoose.model('PYQ', pyqSchema);
module.exports = PYQ;
