
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: false,
    requireTLS: true,

    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
});

const sendOTPEmail = async (email, otp) => {
    console.log('SMTP: attempting to send email');

    console.log('SMTP host:', process.env.SMTP_HOST);
    console.log('SMTP port:', process.env.SMTP_PORT);

    try {
        const info = await transporter.sendMail({
            from: `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_FROM}>`,
            to: email,
            subject: 'PassVault Password Recovery OTP',
            text: `Your PassVault verification code is ${otp}. It expires in 5 minutes.`,
            html: `
                <h2>PassVault Verification</h2>
                <p>Your verification code is:</p>
                <h1>${otp}</h1>
                <p>This code expires in 5 minutes. Do not share it with anyone.</p>
            `
        });

        console.log('SMTP: email sent successfully');
        return info;

    } catch (error) {
        console.error('SMTP error:', error.code, error.message);
        throw error;
    }
};

module.exports = sendOTPEmail;
