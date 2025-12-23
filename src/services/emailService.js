require('dotenv').config();
const nodemailer = require('nodemailer');
const logger = require('../config/logger');

const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

const sendPasswordResetEmail = async (email, name, resetUrl) => {
    try {
        const transporter = createTransporter();

        const mailOptions = {
            from: `"ImportChineseGoods" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
            to: email,
            subject: 'Đặt lại mật khẩu - ImportChineseGoods',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
                        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
                        .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                        .button:hover { background: #5a6fd6; }
                        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
                        .warning { color: #e74c3c; font-size: 14px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>ImportChineseGoods</h1>
                        </div>
                        <div class="content">
                            <h2>Xin chào ${name},</h2>
                            <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
                            <p>Nhấn vào nút bên dưới để đặt lại mật khẩu:</p>
                            <p style="text-align: center;">
                                <a href="${resetUrl}" class="button">Đặt lại mật khẩu</a>
                            </p>
                            <p class="warning">Link này sẽ hết hạn sau 1 giờ.</p>
                            <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
                            <p>Nếu nút không hoạt động, sao chép và dán link sau vào trình duyệt:</p>
                            <p style="word-break: break-all; font-size: 12px; color: #666;">${resetUrl}</p>
                        </div>
                        <div class="footer">
                            <p>&copy; ${new Date().getFullYear()} ImportChineseGoods. All rights reserved.</p>
                        </div>
                    </div>
                </body>
                </html>
            `,
        };

        const result = await transporter.sendMail(mailOptions);
        logger.logInfo('Password reset email sent', { email, messageId: result.messageId });
        return result;
    } catch (error) {
        logger.logError('Failed to send password reset email', error);
        throw error;
    }
};

const sendVerificationEmail = async (email, name, verificationUrl) => {
    try {
        const transporter = createTransporter();

        const mailOptions = {
            from: `"ImportChineseGoods" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
            to: email,
            subject: 'Xác thực email - ImportChineseGoods',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
                        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
                        .button { display: inline-block; padding: 12px 30px; background: #27ae60; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>ImportChineseGoods</h1>
                        </div>
                        <div class="content">
                            <h2>Chào mừng ${name}!</h2>
                            <p>Cảm ơn bạn đã đăng ký tài khoản tại ImportChineseGoods.</p>
                            <p>Vui lòng nhấn vào nút bên dưới để xác thực email của bạn:</p>
                            <p style="text-align: center;">
                                <a href="${verificationUrl}" class="button">Xác thực Email</a>
                            </p>
                            <p>Nếu bạn không tạo tài khoản này, vui lòng bỏ qua email này.</p>
                        </div>
                        <div class="footer">
                            <p>&copy; ${new Date().getFullYear()} ImportChineseGoods. All rights reserved.</p>
                        </div>
                    </div>
                </body>
                </html>
            `,
        };

        const result = await transporter.sendMail(mailOptions);
        logger.logInfo('Verification email sent', { email, messageId: result.messageId });
        return result;
    } catch (error) {
        logger.logError('Failed to send verification email', error);
        throw error;
    }
};

const sendPaymentSuccessEmail = async (email, name, amount, orderId = null) => {
    try {
        const transporter = createTransporter();

        const mailOptions = {
            from: `"ImportChineseGoods" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
            to: email,
            subject: 'Thanh toán thành công - ImportChineseGoods',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { background: linear-gradient(135deg, #27ae60 0%, #2ecc71 100%); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
                        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
                        .amount { font-size: 24px; color: #27ae60; font-weight: bold; }
                        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>Thanh toán thành công!</h1>
                        </div>
                        <div class="content">
                            <h2>Xin chào ${name},</h2>
                            <p>Giao dịch của bạn đã được xử lý thành công.</p>
                            <p>Số tiền: <span class="amount">${new Intl.NumberFormat('vi-VN').format(amount)} VNĐ</span></p>
                            ${orderId ? `<p>Mã đơn hàng: <strong>${orderId}</strong></p>` : '<p>Số dư tài khoản đã được cập nhật.</p>'}
                            <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi!</p>
                        </div>
                        <div class="footer">
                            <p>&copy; ${new Date().getFullYear()} ImportChineseGoods. All rights reserved.</p>
                        </div>
                    </div>
                </body>
                </html>
            `,
        };

        const result = await transporter.sendMail(mailOptions);
        logger.logInfo('Payment success email sent', { email, amount, orderId });
        return result;
    } catch (error) {
        logger.logError('Failed to send payment success email', error);
        throw error;
    }
};

const verifyConnection = async () => {
    try {
        const transporter = createTransporter();
        await transporter.verify();
        logger.logInfo('SMTP connection verified successfully');
        return true;
    } catch (error) {
        logger.logError('SMTP connection verification failed', error);
        return false;
    }
};

module.exports = {
    sendPasswordResetEmail,
    sendVerificationEmail,
    sendPaymentSuccessEmail,
    verifyConnection,
};
