const mongoose = require('mongoose');

const dailyQuestionSchema = new mongoose.Schema({
    text: {
        type: String,
        required: [true, 'A daily question must have text'],
        trim: true
    },
    options: {
        type: [String],
        required: [true, 'Options are required'],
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
    explanation: {
        type: String,
        required: [true, 'An explanation is required for daily practice'],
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
    active: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const DailyQuestion = mongoose.model('DailyQuestion', dailyQuestionSchema);
module.exports = DailyQuestion;
