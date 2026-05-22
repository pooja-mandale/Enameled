const mongoose = require('mongoose');

const volumeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'A volume must have a name'],
        trim: true
    },
    subject: {
        type: mongoose.Schema.ObjectId,
        ref: 'Subject',
        required: [true, 'A volume must belong to a subject']
    },
    description: {
        type: String,
        trim: true
    },
    order: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual populate for chapters
volumeSchema.virtual('chapters', {
    ref: 'Chapter',
    foreignField: 'volume',
    localField: '_id'
});

const Volume = mongoose.model('Volume', volumeSchema);
module.exports = Volume;
