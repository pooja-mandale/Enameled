const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    test: {
        type: mongoose.Schema.ObjectId,
        ref: 'Test',
        required: [true, 'A question must belong to a test']
    },
    text: {
        type: String,
        required: [true, 'A question must have text'],
        trim: true
    },
    options: {
        type: [String],
        validate: {
            validator: function (v) {
                return v.length >= 2;
            },
            message: 'A question must have at least 2 options'
        }
    },
    correctAnswer: {
        type: Number, // Index of the correct option (0, 1, 2, 3)
        required: [true, 'A question must have a correct answer index']
    },
    marks: {
        type: Number,
        default: 1
    },
    explanation: {
        type: String,
        trim: true
    },
    questionImage: {
        type: String,
        trim: true
    },
    explanationImage: {
        type: String,
        trim: true
    },
    image: {
        type: String,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Question = mongoose.model('Question', questionSchema);
module.exports = Question;
