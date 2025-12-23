const express = require('express');
const { handleRefreshToken } = require('../../controllers/customerController');

const router = express.Router();

router.post('/refresh', handleRefreshToken);

module.exports = router;
