const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'A contact must have a name']
    },
    email: {
        type: String,
        required: [true, 'A contact must have an email']
    },
    phoneNumber: {
        type: String,
    },
    subject: {
        type: String,
        required: [true, 'A contact must have a subject']
    },
    message: {
        type: String,
        required: [true, 'A contact must have a message']
    },
    student: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
    },
    status: {
        type: String,
        enum: ['pending', 'resolved'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Contact = mongoose.model('Contact', contactSchema);
module.exports = Contact;
