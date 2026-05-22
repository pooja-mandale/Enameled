const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'A chapter must have a title'],
        trim: true
    },
    subject: {
        type: mongoose.Schema.ObjectId,
        ref: 'Subject',
        required: [true, 'A chapter must belong to a subject']
    },
    volume: {
        type: mongoose.Schema.ObjectId,
        ref: 'Volume',
        // Optional for now to support migration, but should be required eventually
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
    // IMPORTANT: These options allow virtual fields to be included in JSON responses
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// --- VIRTUAL POPULATE ---
// This creates a "fake" field called 'materials' that looks up data in the Material collection
chapterSchema.virtual('materials', {
    ref: 'Material',           // The model to link to
    foreignField: 'chapter',   // The field in Material.js that contains the Chapter ID
    localField: '_id'          // The field in Chapter.js to match against
});

const Chapter = mongoose.model('Chapter', chapterSchema);
module.exports = Chapter;