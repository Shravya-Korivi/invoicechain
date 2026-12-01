const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');
const umi = require('./umiAdapter');
const {
  seedState,
  createInvoice,
  acceptInvoice,
  raiseDispute,
  placeBid,
  financeInvoice,
  initiatePayment,
  confirmPayment,
  getDashboardSummary,
  listInvoices,
  getInvoiceById,
  getInvoiceHistory,
  getUserByEmail,
  getUserById,
  getBidsForUser,
  registerUser,
  calculateDiscountPaise,
  computeDocumentHash,
  fromPaise,
  state
} = require('./mockDrunix');

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'invoicechain-demo-secret');
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set when NODE_ENV=production.');
}

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

seedState();

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing authentication token.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = getUserById(payload.userId);
    if (!user) {
      return res.status(401).json({ error: 'Invalid user in token.' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'User lacks the required role.' });
    }
    next();
  };
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'InvoiceChain backend',
    ledgerMode: umi.UMI_ENABLED ? 'umi-sandbox' : 'mock',
    umiBaseUrl: umi.UMI_ENABLED ? umi.UMI_BASE_URL : null,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { name, email, password, role, org, gstin } = req.body;
    if (!name || !email || !password || !role || !org || !gstin) {
      return res.status(400).json({ error: 'All registration fields are required.' });
    }

    const user = registerUser({ name, email, password, role, org, gstin });
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '8h' });
    return res.status(201).json({ token, user });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    const user = getUserByEmail(email);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '8h' });
    return res.json({ token, user });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  return res.json({ user: req.user });
});

app.get('/api/dashboard/summary', authMiddleware, (req, res) => {
  return res.json(getDashboardSummary());
});

app.get('/api/dashboard/invoice-stats', authMiddleware, (req, res) => {
  const invoices = listInvoices();
  return res.json({
    totalInvoices: invoices.length,
    byStatus: invoices.reduce((acc, invoice) => {
      acc[invoice.status] = (acc[invoice.status] || 0) + 1;
      return acc;
    }, {})
  });
});

app.get('/api/dashboard/financing-stats', authMiddleware, (req, res) => {
  const invoices = listInvoices();
  const financed = invoices.filter((invoice) => invoice.status === 'FINANCED' || invoice.status === 'SETTLED');
  return res.json({
    financedInvoices: financed.length,
    totalFinancingVolumePaise: financed.reduce((sum, invoice) => sum + Number(invoice.financingAmountPaise || 0), 0),
    averageRateBps: financed.length ? Math.round(financed.reduce((sum, invoice) => sum + Number(invoice.financingRateBps || 0), 0) / financed.length) : 0
  });
});

app.get('/api/dashboard/recent-transactions', authMiddleware, (req, res) => {
  return res.json(state.events.slice(-10).reverse());
});

app.get('/api/invoices', authMiddleware, (req, res) => {
  return res.json(listInvoices());
});

app.get('/api/invoices/:invoiceId', authMiddleware, (req, res) => {
  const invoice = getInvoiceById(req.params.invoiceId);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }
  return res.json(invoice);
});

app.get('/api/invoices/:invoiceId/history', authMiddleware, (req, res) => {
  const history = getInvoiceHistory(req.params.invoiceId);
  return res.json(history);
});

app.post('/api/invoices', authMiddleware, requireRole('supplier', 'admin'), async (req, res) => {
  try {
    const invoice = createInvoice(req.body);
    const umiResult = await umi.registerInvoice(invoice);
    if (umiResult.enabled) {
      invoice.umi = umiResult;
      state.events.push({
        id: `umi-${Date.now()}`,
        type: 'umi-invoice-registered',
        message: `Invoice ${invoice.id} was registered on UMI sandbox.`,
        invoiceId: invoice.id,
        transactionId: umiResult.transactionId,
        assetId: umiResult.assetId,
        createdAt: new Date().toISOString()
      });
    }
    return res.status(201).json(invoice);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.post('/api/invoices/:invoiceId/accept', authMiddleware, requireRole('buyer', 'admin'), (req, res) => {
  try {
    const invoice = acceptInvoice({ invoiceId: req.params.invoiceId, buyerId: req.user.id });
    return res.json(invoice);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.post('/api/invoices/:invoiceId/dispute', authMiddleware, requireRole('buyer', 'admin'), (req, res) => {
  try {
    const invoice = raiseDispute({
      invoiceId: req.params.invoiceId,
      buyerId: req.user.id,
      reason: req.body.reason || 'Buyer flagged a dispute.'
    });
    return res.json(invoice);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.post('/api/invoices/:invoiceId/offer', authMiddleware, requireRole('financier', 'admin'), (req, res) => {
  try {
    const bid = placeBid({
      invoiceId: req.params.invoiceId,
      financierId: req.user.id,
      annualRateBps: Number(req.body.annualRateBps || 0),
      feesPaise: Number(req.body.feesPaise || 0),
      advancePaise: Number(req.body.advancePaise || 0),
      bidExpiry: req.body.bidExpiry || new Date(Date.now() + 86400000).toISOString()
    });

    return res.status(201).json(bid);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.get('/api/invoices/:invoiceId/bids', authMiddleware, (req, res) => {
  const invoice = getInvoiceById(req.params.invoiceId);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  const filteredBids = Object.values(state.bids)
    .filter((bid) => bid.invoiceId === req.params.invoiceId)
    .map((bid) => ({
      ...bid,
      invoiceNumber: state.invoices[bid.invoiceId]?.invoiceNumber || bid.invoiceId,
      privateTerms: req.user.role === 'admin' || bid.financierId === req.user.id ? bid.privateTerms : { redacted: true }
    }));

  return res.json(filteredBids);
});

app.get('/api/financiers/bids', authMiddleware, (req, res) => {
  const bids = getBidsForUser(req.user.id, req.user.role);
  return res.json(bids);
});

app.post('/api/invoices/:invoiceId/finance', authMiddleware, requireRole('supplier', 'admin', 'financier'), async (req, res) => {
  try {
    const invoice = getInvoiceById(req.params.invoiceId);
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    const result = await financeInvoice({
      invoiceId: req.params.invoiceId,
      financierId: req.body.financierId || req.user.id,
      bidId: req.body.bidId,
      financingAmountPaise: Number(req.body.financingAmountPaise || 0)
    });
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.post('/api/invoices/:invoiceId/payment/initiate', authMiddleware, (req, res) => {
  try {
    const payment = initiatePayment({
      invoiceId: req.params.invoiceId,
      financierId: req.user.id,
      paymentReference: req.body.paymentReference || `PAY-${Date.now()}`,
      amountPaise: Number(req.body.amountPaise || 0)
    });
    return res.status(201).json(payment);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.post('/api/invoices/:invoiceId/payment/confirm', authMiddleware, async (req, res) => {
  try {
    const payment = confirmPayment({
      invoiceId: req.params.invoiceId,
      paymentReference: req.body.paymentReference,
      success: req.body.success !== false,
      message: req.body.message || 'Payment confirmed by mock gateway.'
    });

    if (req.body.success !== false) {
      const invoice = getInvoiceById(req.params.invoiceId);
      const umiResult = await umi.settleInvoice(invoice, payment);
      if (umiResult.enabled) {
        invoice.umiSettlement = umiResult;
        state.events.push({
          id: `umi-${Date.now()}`,
          type: 'umi-invoice-settled',
          message: `Invoice ${invoice.id} was settled through UMI DvP.`,
          invoiceId: invoice.id,
          transactionId: umiResult.transactionId,
          settlementId: umiResult.settlementId,
          createdAt: new Date().toISOString()
        });
      }
    }

    return res.json(payment);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

app.get('/api/invoices/:invoiceId/settlement', authMiddleware, (req, res) => {
  const invoice = getInvoiceById(req.params.invoiceId);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }
  return res.json({
    invoiceId: invoice.id,
    settlementStatus: invoice.settlementStatus || 'PENDING',
    status: invoice.status,
    financierId: invoice.financierId,
    financingAmountPaise: invoice.financingAmountPaise
  });
});

app.get('/api/discount/preview', authMiddleware, (req, res) => {
  const principalPaise = Number(req.query.principalPaise || 0);
  const rateBps = Number(req.query.rateBps || 0);
  const days = Number(req.query.days || 0);

  return res.json({
    principalPaise,
    rateBps,
    days,
    discountPaise: calculateDiscountPaise(principalPaise, rateBps, days),
    advancePaise: Math.max(0, principalPaise - calculateDiscountPaise(principalPaise, rateBps, days))
  });
});

app.get('/api/files/hash', authMiddleware, (req, res) => {
  const fileName = req.query.fileName || 'invoice.pdf';
  return res.json({ fileName, hash: computeDocumentHash(fileName) });
});

module.exports = app;
