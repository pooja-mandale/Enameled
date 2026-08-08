const mongoose = require('mongoose');

const testSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'A test must have a title'],
        trim: true
    },
    type: {
        type: String,
        enum: ['daily', 'chapter-wise', 'mock'],
        required: [true, 'A test must have a type']
    },
    subject: {
        type: mongoose.Schema.ObjectId,
        ref: 'Subject',
        required: function () { return this.type !== 'mock'; } // Subject required unless it's a full mock test
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter'
        // Optional, mainly for chapter-wise tests
    },
    duration: {
        type: Number, // in minutes
        required: [true, 'A test must have a duration']
    },
    totalMarks: {
        type: Number,
        default: 0
    },
    mockModule: {
        type: Number,
        enum: [1, 2, 3, 4, 5, 6],
        required: function () { return this.type === 'mock'; }
    },
    className: {
        type: String,
        trim: true
    },
    unitName: {
        type: String,
        trim: true
    },
    unitNumber: {
        type: Number
    },
    category: {
        type: String,
        enum: ['Regular', 'PYQ', 'MCQ', 'NCERT'],
        default: 'Regular'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Test = mongoose.model('Test', testSchema);
module.exports = Test;
