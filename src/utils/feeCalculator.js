const { FEES, EXCHANGE_RATES } = require('../constants/businessRules');

const calculatePurchaseFee = (commodityMoney, applicableRate) => {
    if (!commodityMoney || commodityMoney <= 0) {
        return 0;
    }

    const fee = FEES.PURCHASE_FEE_RATE * commodityMoney * applicableRate;
    return Math.max(Math.round(fee), FEES.MINIMUM_PURCHASE_FEE);
};

const calculateShippingFee = (weight, weightFee = null) => {
    if (!weight || weight <= 0) {
        return 0;
    }

    const feePerKg = weightFee || FEES.DEFAULT_WEIGHT_FEE;
    return Math.round(weight * feePerKg);
};

const applyDiscount = (fee, discountPercent) => {
    if (!discountPercent || discountPercent <= 0) {
        return fee;
    }
    if (discountPercent >= 100) {
        return 0;
    }

    return Math.round(fee * (1 - discountPercent / 100));
};

const calculateOrderTotal = (order) => {
    const {
        commodity_money = 0,
        china_shipping_fee = 0,
        weight = 0,
        weight_fee,
        incurred_fee = 0,
        counting_fee = 0,
        packing_fee = 0,
        purchase_discount = 0,
        shipping_discount = 0,
        applicable_rate,
    } = order;

    let purchaseFee = calculatePurchaseFee(commodity_money, applicable_rate);
    let shippingFee = calculateShippingFee(weight, weight_fee);

    purchaseFee = applyDiscount(purchaseFee, purchase_discount);
    shippingFee = applyDiscount(shippingFee, shipping_discount);

    const total = Math.round(
        commodity_money * applicable_rate +
            china_shipping_fee +
            purchaseFee +
            shippingFee +
            incurred_fee +
            counting_fee +
            packing_fee
    );

    return total;
};

const calculateOutstanding = (totalAmount, amountPaid = 0) => {
    return Math.max(totalAmount - amountPaid, 0);
};

const calculateConsignmentTotal = (consignment) => {
    const { weight = 0, weight_fee, incurred_fee = 0, shipping_discount = 0 } = consignment;

    let shippingFee = calculateShippingFee(weight, weight_fee);
    shippingFee = applyDiscount(shippingFee, shipping_discount);

    return Math.round(shippingFee + incurred_fee);
};

const getApplicableRate = (rate, originalRate) => {
    if (!rate || rate < EXCHANGE_RATES.MIN_RATE || rate > EXCHANGE_RATES.MAX_RATE) {
        return originalRate || EXCHANGE_RATES.DEFAULT_RATE;
    }
    return rate;
};

const calculateRequiredDeposit = (totalAmount, depositRate = 100) => {
    return Math.round(totalAmount * (depositRate / 100));
};

const isDepositSufficient = (amountPaid, totalAmount, depositRate = 100) => {
    const requiredDeposit = calculateRequiredDeposit(totalAmount, depositRate);
    return amountPaid >= requiredDeposit;
};

const getFeeBreakdown = (order) => {
    const {
        commodity_money = 0,
        china_shipping_fee = 0,
        weight = 0,
        weight_fee,
        incurred_fee = 0,
        counting_fee = 0,
        packing_fee = 0,
        purchase_discount = 0,
        shipping_discount = 0,
        applicable_rate,
    } = order;

    const purchaseFeeBeforeDiscount = calculatePurchaseFee(commodity_money, applicable_rate);
    const shippingFeeBeforeDiscount = calculateShippingFee(weight, weight_fee);

    const purchaseFee = applyDiscount(purchaseFeeBeforeDiscount, purchase_discount);
    const shippingFee = applyDiscount(shippingFeeBeforeDiscount, shipping_discount);

    return {
        commodityMoney: Math.round(commodity_money * applicable_rate),
        chinaShippingFee: china_shipping_fee,
        purchaseFee: {
            before: purchaseFeeBeforeDiscount,
            discount: purchaseFeeBeforeDiscount - purchaseFee,
            after: purchaseFee,
        },
        shippingFee: {
            before: shippingFeeBeforeDiscount,
            discount: shippingFeeBeforeDiscount - shippingFee,
            after: shippingFee,
        },
        incurredFee: incurred_fee,
        countingFee: counting_fee,
        packingFee: packing_fee,
        total: calculateOrderTotal(order),
    };
};

module.exports = {
    calculatePurchaseFee,
    calculateShippingFee,
    applyDiscount,
    calculateOrderTotal,
    calculateOutstanding,
    calculateConsignmentTotal,
    getApplicableRate,
    calculateRequiredDeposit,
    isDepositSufficient,
    getFeeBreakdown,
};
