const mongoose = require('mongoose');

const carouselSchema = new mongoose.Schema({
    id: {
        type: String,
        trim: true
    },
    title: {
        type: String,
        required: [true, 'A carousel slide must have a title'],
        trim: true
    },
    subtitle: {
        type: String,
        trim: true
    },
    target: {
        type: String,
        trim: true
    },
    buttonText: {
        type: String,
        default: 'View More',
        trim: true
    },
    colors: {
        type: [String],
        default: ['#FF5F6D', '#FFC371']
    },
    image: {
        type: String,
        trim: true
    },
    order: {
        type: Number,
        default: 0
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

const Carousel = mongoose.model('Carousel', carouselSchema);

module.exports = Carousel;
