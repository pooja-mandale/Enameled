const mongoose = require('mongoose');

const pyqSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'PYQ must have a title'],
        trim: true
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: [true, 'PYQ must belong to a chapter']
    },
    questions: [{
        question: { type: String, required: true },
        answer: { type: String, required: true },
        explanation: String,
        year: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const PYQ = mongoose.model('PYQ', pyqSchema);
module.exports = PYQ;
