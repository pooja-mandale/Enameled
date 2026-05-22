const nodemailer = require('nodemailer');
const Contact = require('../models/Contact');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.sendContactEmail = catchAsync(async (req, res, next) => {
    const { name, email, subject, message, phoneNumber } = req.body;

    if (!name || !email || !subject || !message) {
        return next(new AppError('All fields are required.', 400));
    }

    // 1. Save to Database
    await Contact.create({
        name,
        email,
        phoneNumber,
        subject,
        message,
        student: req.user?._id // If logged in
    });

    // 2. Create a transporter
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    // 3. Define email options
    const mailOptions = {
        from: `"${name}" <${email}>`,
        to: process.env.ADMIN_EMAIL || 'admin-email@example.com',
        subject: `Contact Us: ${subject}`,
        text: `You have a new message from ${name} (${email}, Phone: ${phoneNumber || 'N/A'}):\n\n${message}`,
        html: `
            <h3>New Contact Us Message</h3>
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${phoneNumber || 'N/A'}</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <p><strong>Message:</strong></p>
            <p>${message.replace(/\n/g, '<br>')}</p>
        `
    };

    // 4. Send the email (Try-catch for email only, don't fail if email fails but DB saved)
    try {
        await transporter.sendMail(mailOptions);
    } catch (err) {
        console.error('Nodemailer Error:', err);
        // We still return success because it's saved in DB for admin panel
    }

    res.status(200).json({
        status: 'success',
        message: 'Your message has been received! Our team will contact you soon.'
    });
});

exports.getAllContacts = catchAsync(async (req, res, next) => {
    const contacts = await Contact.find().sort('-createdAt');
    res.status(200).json({
        status: 'success',
        results: contacts.length,
        data: { contacts }
    });
});

exports.deleteContact = catchAsync(async (req, res, next) => {
    await Contact.findByIdAndDelete(req.params.id);
    res.status(204).json({
        status: 'success',
        data: null
    });
});
