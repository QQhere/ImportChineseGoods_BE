const express = require('express');
const auth = require('../../middleware/auth');

const router = express.Router();
router.all('*', auth);
const defaultRoutes = [
    {
        path: '/auth',
        route: require('./auth.js'),
    },
    {
        path: '/customer',
        route: require('./customer.js'),
    },
    {
        path: '/employee',
        route: require('./employee.js'),
    },
    {
        path: '/product',
        route: require('./product.js'),
    },
    {
        path: '/parameter',
        route: require('./parameter.js'),
    },
    {
        path: '/bol',
        route: require('./bol.js'),
    },
    {
        path: '/anonymous',
        route: require('./anonymous.js'),
    },
    {
        path: '/warehouse',
        route: require('./warehouse.js'),
    },
    {
        path: '/warehouse-tracking',
        route: require('./warehouseTracking.js'),
    },
    {
        path: '/history',
        route: require('./history.js'),
    },
    {
        path: '/complaint',
        route: require('./complaint.js'),
    },
    {
        path: '/transaction',
        route: require('./transaction.js'),
    },
    {
        path: '/order',
        route: require('./order.js'),
    },
    {
        path: '/consignment',
        route: require('./consignment.js'),
    },
    {
        path: '/delivery',
        route: require('./deliveryNote.js'),
    },
    {
        path: '/get',
        route: require('./getData.js'),
    },
    {
        path: '/admin',
        route: require('./adminData.js'),
    },
    {
        path: '/statistics',
        route: require('./statistics.js'),
    },
    {
        path: '/order-returns',
        route: require('./orderReturn.js'),
    },
    {
        path: '/storage-warning',
        route: require('./storageWarning.js'),
    },
    {
        path: '/permissions',
        route: require('./permission.js'),
    },
    {
        path: '/payment',
        route: require('./payment.js'),
    },
];

router.use('/oauth', require('./oauth.js'));
defaultRoutes.forEach((route) => {
    router.use(route.path, route.route);
});

module.exports = router;
