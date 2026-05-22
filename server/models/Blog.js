const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'A blog must have a title'],
        trim: true
    },
    content: {
        type: String,
        required: [true, 'A blog must have content']
    },
    author: {
        type: String,
        default: 'Enamal Team'
    },
    image: {
        type: String,
        default: ''
    },
    category: {
        type: String,
        enum: ['Motivational', 'Educational', 'Exam Tips', 'General'],
        default: 'General'
    },
    tags: [String],
    isPremium: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Blog = mongoose.model('Blog', blogSchema);

module.exports = Blog;
