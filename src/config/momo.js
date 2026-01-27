require('dotenv').config();

module.exports = {
    partnerCode: process.env.MOMO_PARTNER_CODE,
    accessKey: process.env.MOMO_ACCESS_KEY,
    secretKey: process.env.MOMO_SECRET_KEY,

    endpoint: process.env.MOMO_API_ENDPOINT,

    redirectUrl: process.env.MOMO_REDIRECT_URL,
    ipnUrl: process.env.MOMO_IPN_URL,

    requestType: 'payWithMethod',

    orderInfoPrefix: 'ImportChineseGoods - ',

    minAmount: 1000,
    maxAmount: 50000000,
};
