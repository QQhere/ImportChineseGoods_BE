/**
 * Fee Calculation Utility
 * Centralized fee calculation logic for orders and consignments
 */

const { FEES, EXCHANGE_RATES } = require('../constants/businessRules');

/**
 * Calculate purchase fee (3% of commodity money * rate)
 * @param {number} commodityMoney - Commodity money in CNY
 * @param {number} applicableRate - Exchange rate
 * @returns {number} Purchase fee in VND
 */
const calculatePurchaseFee = (commodityMoney, applicableRate) => {
    if (!commodityMoney || commodityMoney <= 0) {
        return 0;
    }

    const fee = FEES.PURCHASE_FEE_RATE * commodityMoney * applicableRate;
    return Math.max(Math.round(fee), FEES.MINIMUM_PURCHASE_FEE);
};

/**
 * Calculate shipping fee based on weight
 * @param {number} weight - Weight in kg
 * @param {number} weightFee - Fee per kg (default from constants)
 * @returns {number} Shipping fee in VND
 */
const calculateShippingFee = (weight, weightFee = null) => {
    if (!weight || weight <= 0) {
        return 0;
    }

    const feePerKg = weightFee || FEES.DEFAULT_WEIGHT_FEE;
    return Math.round(weight * feePerKg);
};

/**
 * Apply discount to a fee
 * @param {number} fee - Original fee
 * @param {number} discountPercent - Discount percentage (0-100)
 * @returns {number} Fee after discount
 */
const applyDiscount = (fee, discountPercent) => {
    if (!discountPercent || discountPercent <= 0) {
        return fee;
    }
    if (discountPercent >= 100) {
        return 0;
    }

    return Math.round(fee * (1 - discountPercent / 100));
};

/**
 * Calculate total order amount
 * @param {Object} order - Order object with all fee properties
 * @returns {number} Total amount in VND
 */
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

    // Calculate base fees
    let purchaseFee = calculatePurchaseFee(commodity_money, applicable_rate);
    let shippingFee = calculateShippingFee(weight, weight_fee);

    // Apply discounts
    purchaseFee = applyDiscount(purchaseFee, purchase_discount);
    shippingFee = applyDiscount(shippingFee, shipping_discount);

    // Calculate total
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

/**
 * Calculate outstanding amount (còn nợ)
 * @param {number} totalAmount - Total order amount
 * @param {number} amountPaid - Amount already paid
 * @returns {number} Outstanding amount
 */
const calculateOutstanding = (totalAmount, amountPaid = 0) => {
    return Math.max(totalAmount - amountPaid, 0);
};

/**
 * Calculate consignment total
 * @param {Object} consignment - Consignment object
 * @returns {number} Total amount in VND
 */
const calculateConsignmentTotal = (consignment) => {
    const { weight = 0, weight_fee, incurred_fee = 0, shipping_discount = 0 } = consignment;

    let shippingFee = calculateShippingFee(weight, weight_fee);
    shippingFee = applyDiscount(shippingFee, shipping_discount);

    return Math.round(shippingFee + incurred_fee);
};

/**
 * Validate and get applicable exchange rate
 * @param {number} rate - Proposed rate
 * @param {number} originalRate - Original/default rate
 * @returns {number} Validated applicable rate
 */
const getApplicableRate = (rate, originalRate) => {
    if (!rate || rate < EXCHANGE_RATES.MIN_RATE || rate > EXCHANGE_RATES.MAX_RATE) {
        return originalRate || EXCHANGE_RATES.DEFAULT_RATE;
    }
    return rate;
};

/**
 * Calculate required deposit amount
 * @param {number} totalAmount - Total order amount
 * @param {number} depositRate - Deposit rate percentage (default 100%)
 * @returns {number} Required deposit amount
 */
const calculateRequiredDeposit = (totalAmount, depositRate = 100) => {
    return Math.round(totalAmount * (depositRate / 100));
};

/**
 * Check if deposit is sufficient
 * @param {number} amountPaid - Amount paid
 * @param {number} totalAmount - Total amount
 * @param {number} depositRate - Required deposit rate (default 100%)
 * @returns {boolean} True if deposit is sufficient
 */
const isDepositSufficient = (amountPaid, totalAmount, depositRate = 100) => {
    const requiredDeposit = calculateRequiredDeposit(totalAmount, depositRate);
    return amountPaid >= requiredDeposit;
};

/**
 * Calculate fee breakdown for transparency
 * @param {Object} order - Order object
 * @returns {Object} Detailed fee breakdown
 */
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
