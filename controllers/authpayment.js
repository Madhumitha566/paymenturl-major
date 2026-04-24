import Payment from '../models/Payment.js';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// 1. Create Invoice
export const createInvoice = async (req, res) => {
    try {
        const { tenantId, billingMonth, additionalServices } = req.body;

        const existingPayment = await Payment.findOne({ tenantId, billingMonth });
        if (existingPayment) {
            return res.status(400).json({ message: `Invoice already exists for ${billingMonth}` });
        }

        const baseRent = Number(req.body.baseRent) || 0;
        const utilities = Number(req.body.utilities) || 0;
        const discount = Number(req.body.discount) || 0;
        const lateFee = Number(req.body.lateFee) || 0;

        const serviceTotal = additionalServices?.reduce((acc, curr) => acc + (Number(curr.cost) || 0), 0) || 0;
        const total = (baseRent + utilities + serviceTotal + lateFee) - discount;

        const newInvoice = new Payment({
            ...req.body,
            baseRent,
            utilities,
            discount,
            lateFee,
            totalAmount: total,
            status: 'Pending'
        });

        await newInvoice.save();
        res.status(201).json(newInvoice);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// 2. Fetch Summary for UI (Paid vs Pending vs Unpaid)
export const getTenantPaymentSummary = async (req, res) => {
  try {
    const { tenantId } = req.params;

    // Basic ID Validation to prevent CastErrors
    if (!tenantId || tenantId === 'undefined') {
      return res.status(400).json({ message: "Valid Tenant ID is required" });
    }

    const records = await Payment.find({ tenantId })
      .populate('tenantId', 'name') 
      .populate('roomId', 'roomnumber')
      .sort({ createdAt: -1 });

    // Use a safety check inside reduce to prevent crashes if totalAmount is missing
    const summary = records.reduce((acc, doc) => {
      const amt = Number(doc.totalAmount) || 0;

      if (doc.status === 'Paid') {
        acc.totalPaid += amt;
      } else {
        acc.totalPending += amt;
      }
      return acc;
    }, { totalPaid: 0, totalPending: 0 });

    res.status(200).json({
      summary,
      allPayments: records,
      unpaidCount: records.filter(r => r.status !== 'Paid').length
    });

  } catch (error) {
    console.error("Summary Fetch Error:", error.message);
    res.status(500).json({ message: "Internal Server Error: " + error.message });
  }
};

// 3. Parameters for Gateway (Razorpay/Stripe ready)
export const processPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const invoice = await Payment.findById(paymentId).populate('tenantId');

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    // Using Optional Chaining (?.) to prevent crashes if tenantId is null
    const gatewayParams = {
      amount: Math.round((Number(invoice.totalAmount) || 0) * 100), // Convert to paise
      currency: "INR",
      receipt: `receipt_${invoice._id}`,
      notes: {
        tenantName: invoice.tenantId?.name || "Unknown",
        roomNumber: invoice.roomId?.toString() || "N/A",
        month: invoice.billingMonth
      }
    };

    res.status(200).json(gatewayParams);

  } catch (error) {
    console.error("Gateway Init Error:", error.message);
    res.status(500).json({ message: "Payment processing failed: " + error.message });
  }
};


export const makePayment = async (req, res) => {
  try {
    const { paymentId } = req.body;
    
    // 1. Fetch and validate payment
    const payment = await Payment.findById(paymentId).populate('tenantId roomId');
    
    if (!payment || payment.status === 'Paid') {
      return res.status(400).json({ message: "Invalid or already paid invoice" });
    }

    // 2. Create Stripe Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      metadata: { paymentId: paymentId.toString() },
      line_items: [{
        price_data: {
          currency: 'inr',
          product_data: {
            name: `Rent - ${payment.billingMonth}`,
            description: `Room: ${payment.roomId?.roomnumber || 'N/A'}`,
          },
          // Ensure amount is an integer (paise)
          unit_amount: Math.round(Number(payment.totalAmount) * 100),
        },
        quantity: 1,
      }],
      // FIX: Redirect to Frontend (Port 3000), not Backend (Port 5000)
      success_url: `http://localhost:5173/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `http://localhost:5173/payments`,
    });

    // FIX: Send both id AND url back to frontend
    res.json({ 
      id: session.id, 
      url: session.url 
    });

  } catch (error) {
    // Log the actual Stripe error for debugging
    console.error("Stripe Error Detail:", error.message);
    res.status(500).json({ error: "Checkout failed: " + error.message });
  }
};


// 3. Webhook (The Logic part)
export const handleStripeWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        // req.body MUST be a raw Buffer
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error("Webhook Error:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        await Payment.findByIdAndUpdate(session.metadata.paymentId, {
            status: 'Paid',
            paidAt: new Date(),
            transactionId: session.payment_intent,
        });
    }
    res.json({ received: true });
};

export const getPaidHistory = async (req, res) => {
    try {
        // Find only paid records and populate tenant/room info
        const paidHistory = await Payment.find({ status: 'Paid' })
            .populate('tenantId', 'name email')
            .populate('roomId', 'roomnumber')
            .sort({ paidAt: -1 }); // Show most recent payments first

        res.status(200).json(paidHistory);
    } catch (error) {
        res.status(500).json({ message: "Error fetching paid history: " + error.message });
    }
};