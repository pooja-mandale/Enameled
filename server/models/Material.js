const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Material must have a title'],
        trim: true
    },
    type: {
        type: String,
        enum: ['pdf', 'video', 'link'],
        required: [true, 'Material must have a type']
    },
    category: {
        type: String,
        enum: ['NOTES', 'PYQ', 'MCQ', 'NCERT'],
        default: 'NOTES'
    },
    url: {
        type: String,
        required: [true, 'Material must have a URL']
    },
    publicId: {
        type: String,
    },
    chapter: {
        type: mongoose.Schema.ObjectId,
        ref: 'Chapter',
        required: [true, 'Material must belong to a chapter']
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Material = mongoose.model('Material', materialSchema);
module.exports = Material;
