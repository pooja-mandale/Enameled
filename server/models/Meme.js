const mongoose = require('mongoose');

const memeSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'A meme must have a title'],
        trim: true
    },
    url: {
        type: String,
        required: [true, 'A meme must have an image URL']
    },
    publicId: {
        type: String
    },
    caption: {
        type: String,
        default: ''
    },
    category: {
        type: String,
        default: 'General'
    },
    likes: {
        type: Number,
        default: 0
    },
    likedBy: [{
        type: mongoose.Schema.ObjectId,
        ref: 'User'
    }],
    createdBy: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Meme = mongoose.model('Meme', memeSchema);
module.exports = Meme;
