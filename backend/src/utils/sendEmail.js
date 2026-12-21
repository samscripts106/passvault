
const sendOTPEmail = async (email, otp) => {
    try {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'api-key': process.env.BREVO_API_KEY,
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                sender: {
                    name: process.env.EMAIL_FROM_NAME,
                    email: process.env.EMAIL_FROM
                },
                to: [
                    { email }
                ],
                subject: 'PassVault Password Recovery OTP',
                textContent: `Your PassVault verification code is ${otp}. It expires in 5 minutes.`,
                htmlContent: `
                    <h2>PassVault Verification</h2>
                    <p>Your verification code is:</p>
                    <h1>${otp}</h1>
                    <p>This code expires in 5 minutes. Do not share it with anyone.</p>
                `
            }),
            signal: AbortSignal.timeout(15000)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `Brevo API error: ${response.status}`);
        }

        console.log('Brevo: email sent successfully');
        return data;

    } catch (error) {
        console.error('Brevo email error:', error.message);
        throw error;
    }
};

module.exports = sendOTPEmail;
