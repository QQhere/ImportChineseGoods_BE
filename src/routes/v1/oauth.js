const express = require('express');
const {
    googleAuth,
    googleCallback,
    linkAccount,
    unlinkAccount,
    getLinkedProviders,
} = require('../../controllers/oauthController');
const checkRole = require('../../middleware/checkRole');

const router = express.Router();

router.get('/google', googleAuth);
router.get('/google/callback', googleCallback);
router.post('/link/:provider', checkRole('include', ['customer']), linkAccount);
router.delete('/unlink/:provider', checkRole('include', ['customer']), unlinkAccount);
router.get('/providers', checkRole('include', ['customer']), getLinkedProviders);

module.exports = router;
