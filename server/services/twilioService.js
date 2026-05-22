const twilio = require('twilio');
const AppError = require('../utils/appError');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const serviceSid = process.env.TWILIO_SERVICE_SID;

const client = twilio(accountSid, authToken);

exports.sendOTP = async (phoneNumber) => {
    try {
        const verification = await client.verify.v2.services(serviceSid)
            .verifications
            .create({ to: phoneNumber, channel: 'sms' });

        return {
            status: verification.status,
            message: 'OTP sent successfully!'
        };
    } catch (error) {
        throw new AppError(`Failed to send OTP: ${error.message}`, 500);
    }
};

exports.verifyOTP = async (phoneNumber, code) => {
    try {
        const verificationCheck = await client.verify.v2.services(serviceSid)
            .verificationChecks
            .create({ to: phoneNumber, code: code });

        if (verificationCheck.status === 'approved') {
            return { valid: true };
        } else {
            return { valid: false, message: 'Invalid OTP' };
        }
    } catch (error) {
        return { valid: false, message: error.message };
    }
};
