const express = require('express');
const router = express.Router();
const csrf = require('csurf');
const { protect } = require('../middleware/auth');
const { createPaymentIntent, handleWebhook } = require('../controllers/stripeController');

const csrfProtection = csrf({ cookie: true });

// Route to create payment intent
router.post('/create-payment-intent', protect, csrfProtection, createPaymentIntent);

// Webhook does not need CSRF or auth protection
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

module.exports = router;