require('dotenv').config();

module.exports = {
    partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMOBKUN20180529',
    accessKey: process.env.MOMO_ACCESS_KEY || 'klm05TvNBzhg7h7j',
    secretKey: process.env.MOMO_SECRET_KEY || 'at67qH6mk8w5Y1nAyMoYKMWACiEi2bsa',

    endpoint: process.env.MOMO_API_ENDPOINT || 'https://test-payment.momo.vn',

    redirectUrl: process.env.MOMO_REDIRECT_URL,
    ipnUrl: process.env.MOMO_IPN_URL,

    requestType: 'payWithMethod',

    orderInfoPrefix: 'ImportChineseGoods - ',

    minAmount: 1000,
    maxAmount: 50000000,
};
