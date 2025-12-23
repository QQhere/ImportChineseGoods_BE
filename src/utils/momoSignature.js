const crypto = require('crypto');
const momoConfig = require('../config/momo');

const generateSignature = (rawSignature) => {
    return crypto
        .createHmac('sha256', momoConfig.secretKey)
        .update(rawSignature)
        .digest('hex');
};

const createPaymentSignature = (data) => {
    const rawSignature = `accessKey=${momoConfig.accessKey}&amount=${data.amount}&extraData=${data.extraData}&ipnUrl=${data.ipnUrl}&orderId=${data.orderId}&orderInfo=${data.orderInfo}&partnerCode=${momoConfig.partnerCode}&redirectUrl=${data.redirectUrl}&requestId=${data.requestId}&requestType=${data.requestType}`;

    return generateSignature(rawSignature);
};

const createQuerySignature = (data) => {
    const rawSignature = `accessKey=${momoConfig.accessKey}&orderId=${data.orderId}&partnerCode=${momoConfig.partnerCode}&requestId=${data.requestId}`;

    return generateSignature(rawSignature);
};

const createRefundSignature = (data) => {
    const rawSignature = `accessKey=${momoConfig.accessKey}&amount=${data.amount}&description=${data.description}&orderId=${data.orderId}&partnerCode=${momoConfig.partnerCode}&requestId=${data.requestId}&transId=${data.transId}`;

    return generateSignature(rawSignature);
};

const verifyIpnSignature = (data) => {
    const rawSignature = `accessKey=${momoConfig.accessKey}&amount=${data.amount}&extraData=${data.extraData}&message=${data.message}&orderId=${data.orderId}&orderInfo=${data.orderInfo}&orderType=${data.orderType}&partnerCode=${data.partnerCode}&payType=${data.payType}&requestId=${data.requestId}&responseTime=${data.responseTime}&resultCode=${data.resultCode}&transId=${data.transId}`;

    const expectedSignature = generateSignature(rawSignature);

    return expectedSignature === data.signature;
};

const generateOrderId = (prefix = 'ICG') => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
};

const generateRequestId = () => {
    return `REQ${Date.now()}${Math.floor(Math.random() * 10000)
        .toString()
        .padStart(4, '0')}`;
};

module.exports = {
    generateSignature,
    createPaymentSignature,
    createQuerySignature,
    createRefundSignature,
    verifyIpnSignature,
    generateOrderId,
    generateRequestId,
};
