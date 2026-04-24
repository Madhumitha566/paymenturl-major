import express from 'express';
import { createInvoice, processPayment,getTenantPaymentSummary, makePayment,handleStripeWebhook,getPaidHistory} from '../controllers/authpayment.js';
import authMiddleware from '../middlewares/authMiddleware.js'
const router = express.Router();

router.post('/generate', authMiddleware, createInvoice);
router.get('/pay/:paymentId', authMiddleware, processPayment);
router.get('/summary/:tenantId', authMiddleware, getTenantPaymentSummary);
router.post('/create-checkout-session',makePayment)
router.post('/stripe', 
  express.raw({ type: 'application/json' }),handleStripeWebhook
);
router.get('/history/paid',getPaidHistory)
export default router;