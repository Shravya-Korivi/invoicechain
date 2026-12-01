const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const state = {
  users: [],
  invoices: {},
  invoiceKeys: {},
  bids: {},
  events: [],
  paymentInstructions: {},
  payments: {}
};

const invoiceLocks = new Map();

function normalizeText(value = '') {
  return String(value).trim().replace(/\s+/g, ' ').toLowerCase();
}

function getCurrentTs() {
  return new Date().toISOString();
}

function toPaise(amount) {
  return Math.round(Number(amount || 0) * 100);
}

function fromPaise(paise) {
  return Number(paise || 0) / 100;
}

function computeDocumentHash(fileName = '') {
  return crypto.createHash('sha256').update(String(fileName || 'unsigned')).digest('hex');
}

function generateInvoiceKey({ supplierGSTIN, buyerGSTIN, invoiceNumber, invoiceDate, currency }) {
  const normalizedText = [
    normalizeText(supplierGSTIN),
    normalizeText(buyerGSTIN),
    normalizeText(invoiceNumber),
    normalizeText(invoiceDate),
    normalizeText(currency)
  ].join('|');

  return crypto.createHash('sha256').update(normalizedText).digest('hex');
}

function addEvent(type, message, payload = {}) {
  state.events.push({
    id: uuidv4(),
    type,
    message,
    createdAt: getCurrentTs(),
    ...payload
  });
}

function createUser({ id, name, role, email, password, org, gstin }) {
  return {
    id,
    name,
    role,
    email,
    password,
    org,
    gstin,
    createdAt: getCurrentTs()
  };
}

function seedUsers() {
  const users = [
    createUser({ id: 'supplier-1', name: 'Aster Supplies', role: 'supplier', email: 'supplier@invoicechain.local', password: 'demo123', org: 'Aster Supplies', gstin: '27AAAAA0000A1Z5' }),
    createUser({ id: 'supplier-2', name: 'Helio Fabrics', role: 'supplier', email: 'supplier2@invoicechain.local', password: 'demo123', org: 'Helio Fabrics', gstin: '27BBBBA0000B2Z4' }),
    createUser({ id: 'buyer-1', name: 'Metro Retail', role: 'buyer', email: 'buyer@invoicechain.local', password: 'demo123', org: 'Metro Retail', gstin: '27CCCCA0000C3Z3' }),
    createUser({ id: 'buyer-2', name: 'Northwind Stores', role: 'buyer', email: 'buyer2@invoicechain.local', password: 'demo123', org: 'Northwind Stores', gstin: '27DDDDA0000D4Z2' }),
    createUser({ id: 'financier-1', name: 'Finora Bank', role: 'financier', email: 'financier1@invoicechain.local', password: 'demo123', org: 'Finora Bank', gstin: '27EEEEE0000E5Z1' }),
    createUser({ id: 'financier-2', name: 'Capital Pearl', role: 'financier', email: 'financier2@invoicechain.local', password: 'demo123', org: 'Capital Pearl', gstin: '27FFFFF0000F6Z0' }),
    createUser({ id: 'admin-1', name: 'Network Admin', role: 'admin', email: 'admin@invoicechain.local', password: 'demo123', org: 'Drunix Network', gstin: '27ADMIN0000A9Z9' })
  ];

  state.users = users;
  return users;
}

function createSeedInvoices() {
  const seed = [
    { id: 'INV-2024-001', invoiceNumber: 'INV-2024-001', supplierId: 'supplier-1', buyerId: 'buyer-1', supplierGSTIN: '27AAAAA0000A1Z5', buyerGSTIN: '27CCCCA0000C3Z3', invoiceDate: '2024-06-01', dueDate: '2024-07-15', currency: 'INR', invoiceAmountPaise: 100000000, taxAmountPaise: 18000000, gstIRN: 'IRN-1001', documentHash: 'seed-doc-1', documentReference: 'docs/inv-001.pdf', status: 'ISSUED', createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 1 },
    { id: 'INV-2024-002', invoiceNumber: 'INV-2024-002', supplierId: 'supplier-1', buyerId: 'buyer-1', supplierGSTIN: '27AAAAA0000A1Z5', buyerGSTIN: '27CCCCA0000C3Z3', invoiceDate: '2024-06-10', dueDate: '2024-07-20', currency: 'INR', invoiceAmountPaise: 150000000, taxAmountPaise: 27000000, gstIRN: 'IRN-1002', documentHash: 'seed-doc-2', documentReference: 'docs/inv-002.pdf', status: 'ACCEPTED', acceptedAt: getCurrentTs(), createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 2 },
    { id: 'INV-2024-003', invoiceNumber: 'INV-2024-003', supplierId: 'supplier-2', buyerId: 'buyer-2', supplierGSTIN: '27BBBBA0000B2Z4', buyerGSTIN: '27DDDDA0000D4Z2', invoiceDate: '2024-06-05', dueDate: '2024-07-18', currency: 'INR', invoiceAmountPaise: 80000000, taxAmountPaise: 14400000, gstIRN: 'IRN-1003', documentHash: 'seed-doc-3', documentReference: 'docs/inv-003.pdf', status: 'DISPUTED', disputeReason: 'Buyer requested revalidation of delivery proof.', createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 2 },
    { id: 'INV-2024-004', invoiceNumber: 'INV-2024-004', supplierId: 'supplier-1', buyerId: 'buyer-2', supplierGSTIN: '27AAAAA0000A1Z5', buyerGSTIN: '27DDDDA0000D4Z2', invoiceDate: '2024-06-12', dueDate: '2024-07-21', currency: 'INR', invoiceAmountPaise: 250000000, taxAmountPaise: 45000000, gstIRN: 'IRN-1004', documentHash: 'seed-doc-4', documentReference: 'docs/inv-004.pdf', status: 'ACCEPTED', acceptedAt: getCurrentTs(), createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 2 },
    { id: 'INV-2024-005', invoiceNumber: 'INV-2024-005', supplierId: 'supplier-2', buyerId: 'buyer-1', supplierGSTIN: '27BBBBA0000B2Z4', buyerGSTIN: '27CCCCA0000C3Z3', invoiceDate: '2024-06-14', dueDate: '2024-07-25', currency: 'INR', invoiceAmountPaise: 200000000, taxAmountPaise: 36000000, gstIRN: 'IRN-1005', documentHash: 'seed-doc-5', documentReference: 'docs/inv-005.pdf', status: 'OFFERED', offeredAt: getCurrentTs(), createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 3 },
    { id: 'INV-2024-006', invoiceNumber: 'INV-2024-006', supplierId: 'supplier-2', buyerId: 'buyer-2', supplierGSTIN: '27BBBBA0000B2Z4', buyerGSTIN: '27DDDDA0000D4Z2', invoiceDate: '2024-06-18', dueDate: '2024-07-28', currency: 'INR', invoiceAmountPaise: 90000000, taxAmountPaise: 16200000, gstIRN: 'IRN-1006', documentHash: 'seed-doc-6', documentReference: 'docs/inv-006.pdf', status: 'FINANCED', financedAt: getCurrentTs(), financierId: 'financier-1', financingAmountPaise: 86000000, financingRateBps: 1100, createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 4 },
    { id: 'INV-2024-007', invoiceNumber: 'INV-2024-007', supplierId: 'supplier-1', buyerId: 'buyer-1', supplierGSTIN: '27AAAAA0000A1Z5', buyerGSTIN: '27CCCCA0000C3Z3', invoiceDate: '2024-06-20', dueDate: '2024-07-30', currency: 'INR', invoiceAmountPaise: 120000000, taxAmountPaise: 21600000, gstIRN: 'IRN-1007', documentHash: 'seed-doc-7', documentReference: 'docs/inv-007.pdf', status: 'SETTLED', financedAt: getCurrentTs(), financierId: 'financier-2', financingAmountPaise: 114000000, financingRateBps: 1200, settlementStatus: 'SETTLED', createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 4 },
    { id: 'INV-2024-008', invoiceNumber: 'INV-2024-008', supplierId: 'supplier-2', buyerId: 'buyer-1', supplierGSTIN: '27BBBBA0000B2Z4', buyerGSTIN: '27CCCCA0000C3Z3', invoiceDate: '2024-06-25', dueDate: '2024-08-01', currency: 'INR', invoiceAmountPaise: 300000000, taxAmountPaise: 54000000, gstIRN: 'IRN-1008', documentHash: 'seed-doc-8', documentReference: 'docs/inv-008.pdf', status: 'ISSUED', createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 1 },
    { id: 'INV-2024-009', invoiceNumber: 'INV-2024-009', supplierId: 'supplier-1', buyerId: 'buyer-2', supplierGSTIN: '27AAAAA0000A1Z5', buyerGSTIN: '27DDDDA0000D4Z2', invoiceDate: '2024-06-28', dueDate: '2024-08-04', currency: 'INR', invoiceAmountPaise: 450000000, taxAmountPaise: 81000000, gstIRN: 'IRN-1009', documentHash: 'seed-doc-9', documentReference: 'docs/inv-009.pdf', status: 'ACCEPTED', acceptedAt: getCurrentTs(), createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 2 },
    { id: 'INV-2024-010', invoiceNumber: 'INV-2024-010', supplierId: 'supplier-2', buyerId: 'buyer-2', supplierGSTIN: '27BBBBA0000B2Z4', buyerGSTIN: '27DDDDA0000D4Z2', invoiceDate: '2024-07-01', dueDate: '2024-08-04', currency: 'INR', invoiceAmountPaise: 500000000, taxAmountPaise: 90000000, gstIRN: 'IRN-1010', documentHash: 'seed-doc-10', documentReference: 'docs/inv-010.pdf', status: 'ISSUED', createdAt: getCurrentTs(), updatedAt: getCurrentTs(), version: 1 }
  ];

  const invoiceMap = {};
  const invoiceKeyMap = {};
  seed.forEach((invoice) => {
    invoiceMap[invoice.id] = invoice;
    const key = generateInvoiceKey({
      supplierGSTIN: invoice.supplierGSTIN,
      buyerGSTIN: invoice.buyerGSTIN,
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.invoiceDate,
      currency: invoice.currency
    });
    invoiceKeyMap[key] = invoice.id;
  });

  state.invoices = invoiceMap;
  state.invoiceKeys = invoiceKeyMap;

  return seed;
}

function seedState() {
  seedUsers();
  createSeedInvoices();
  addEvent('bootstrap', 'InvoiceChain demo state bootstrapped', { scope: 'seed' });
  return state;
}

function withInvoiceLock(invoiceId, callback) {
  const previous = invoiceLocks.get(invoiceId) || Promise.resolve();
  const nextPromise = previous.then(() => callback(), () => callback());
  invoiceLocks.set(invoiceId, nextPromise);
  return nextPromise;
}

function getUserByEmail(email) {
  return state.users.find((user) => user.email.toLowerCase() === String(email).toLowerCase());
}

function getUserById(id) {
  return state.users.find((user) => user.id === id);
}

function createInvoice({ supplierId, buyerId, supplierGSTIN, buyerGSTIN, invoiceNumber, invoiceDate, dueDate, currency, invoiceAmount, taxAmount, gstIRN, documentHash, documentReference }) {
  if (!supplierId || !buyerId || !supplierGSTIN || !buyerGSTIN || !invoiceNumber || !invoiceDate || !dueDate || !currency) {
    throw new Error('Mandatory invoice fields are missing.');
  }

  const invoiceKey = generateInvoiceKey({
    supplierGSTIN,
    buyerGSTIN,
    invoiceNumber,
    invoiceDate,
    currency
  });

  if (state.invoiceKeys[invoiceKey]) {
    throw new Error('Duplicate invoice: this invoice has already been registered.');
  }

  const invoiceYear = new Date(invoiceDate).getFullYear();
  const matchingIds = Object.keys(state.invoices)
    .filter((id) => id.startsWith(`INV-${invoiceYear}-`))
    .map((id) => Number(id.slice(id.lastIndexOf('-') + 1)))
    .filter((sequence) => Number.isFinite(sequence));
  const nextSequence = matchingIds.length ? Math.max(...matchingIds) + 1 : 1;
  const invoiceId = `INV-${invoiceYear}-${String(nextSequence).padStart(3, '0')}`;
  const invoice = {
    id: invoiceId,
    invoiceId,
    invoiceNumber,
    supplierId,
    buyerId,
    supplierGSTIN,
    buyerGSTIN,
    invoiceDate,
    dueDate,
    currency,
    invoiceAmountPaise: toPaise(invoiceAmount),
    taxAmountPaise: toPaise(taxAmount),
    gstIRN: gstIRN || null,
    documentHash: documentHash || computeDocumentHash(documentReference || invoiceNumber),
    documentReference: documentReference || `uploads/${invoiceId}.pdf`,
    status: 'ISSUED',
    createdAt: getCurrentTs(),
    updatedAt: getCurrentTs(),
    version: 1,
    settlementStatus: 'PENDING',
    financingAmountPaise: 0,
    financingRateBps: 0,
    financierId: null
  };

  state.invoices[invoice.id] = invoice;
  state.invoiceKeys[invoiceKey] = invoice.id;

  addEvent('invoice-created', `Invoice ${invoice.id} registered and issued.`, { invoiceId: invoice.id, actorId: supplierId, invoiceKey });
  return invoice;
}

function acceptInvoice({ invoiceId, buyerId }) {
  const invoice = state.invoices[invoiceId];
  if (!invoice) {
    throw new Error('Invoice not found.');
  }
  if (invoice.supplierId === buyerId) {
    throw new Error('The supplier cannot accept its own invoice.');
  }
  if (invoice.buyerId !== buyerId) {
    throw new Error('The caller is not the designated buyer for this invoice.');
  }
  if (invoice.status !== 'ISSUED') {
    throw new Error(`Invoice is not in a valid state for acceptance. Current state: ${invoice.status}.`);
  }

  invoice.status = 'ACCEPTED';
  invoice.acceptedAt = getCurrentTs();
  invoice.updatedAt = getCurrentTs();
  invoice.version += 1;

  addEvent('invoice-accepted', `Invoice ${invoice.id} accepted by buyer ${buyerId}.`, { invoiceId: invoice.id, actorId: buyerId });
  return invoice;
}

function raiseDispute({ invoiceId, buyerId, reason }) {
  const invoice = state.invoices[invoiceId];
  if (!invoice) {
    throw new Error('Invoice not found.');
  }
  if (invoice.buyerId !== buyerId) {
    throw new Error('Only the buyer can dispute an invoice.');
  }
  if (!['ISSUED', 'ACCEPTED', 'OFFERED', 'FINANCED'].includes(invoice.status)) {
    throw new Error('Invoice cannot be disputed in its current state.');
  }

  invoice.status = 'DISPUTED';
  invoice.disputeReason = reason;
  invoice.disputedAt = getCurrentTs();
  invoice.updatedAt = getCurrentTs();
  invoice.version += 1;

  addEvent('invoice-disputed', `Invoice ${invoice.id} was disputed.`, { invoiceId: invoice.id, actorId: buyerId, reason });
  return invoice;
}

function calculateDiscountPaise(principalPaise, rateBps, days) {
  return Math.round((principalPaise * rateBps * days) / (365 * 10000));
}

function placeBid({ invoiceId, financierId, annualRateBps, feesPaise, advancePaise, bidExpiry, createdAt = getCurrentTs() }) {
  const invoice = state.invoices[invoiceId];
  if (!invoice) {
    throw new Error('Invoice not found.');
  }
  if (invoice.status !== 'ACCEPTED' && invoice.status !== 'OFFERED') {
    throw new Error(`Bid not allowed while invoice is in state ${invoice.status}.`);
  }

  const bidId = `BID-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const privateTerms = {
    annualRateBps: Number(annualRateBps),
    feesPaise: Number(feesPaise || 0),
    advancePaise: Number(advancePaise || 0),
    bidExpiry
  };

  const bid = {
    id: bidId,
    invoiceId,
    financierId,
    status: 'OPEN',
    createdAt,
    expiry: bidExpiry,
    privateTerms,
    publicMeta: {
      invoiceId,
      financierId,
      message: 'Confidential bid stored with restricted visibility.'
    }
  };

  state.bids[bidId] = bid;
  invoice.status = 'OFFERED';
  invoice.offeredAt = getCurrentTs();
  invoice.updatedAt = getCurrentTs();
  invoice.version += 1;

  addEvent('bid-placed', `Financier ${financierId} placed a bid for ${invoice.id}.`, { invoiceId, financierId, bidId });
  return bid;
}

function getBidVisibilityForUser(bid, userId, role) {
  if (role === 'admin' || bid.financierId === userId) {
    return bid.privateTerms;
  }
  return { redacted: true, message: 'Confidential bid terms are hidden from unauthorised parties.' };
}

function financeInvoice({ invoiceId, financierId, bidId, financingAmountPaise }) {
  return withInvoiceLock(invoiceId, () => {
    const invoice = state.invoices[invoiceId];
    const bid = state.bids[bidId];

    if (!invoice) {
      throw new Error('Invoice not found.');
    }
    if (!bid) {
      throw new Error('Selected financing bid does not exist.');
    }
    if (invoice.status === 'FINANCED' || invoice.status === 'SETTLED') {
      throw new Error('Invoice already financed or settled; duplicate financing is prohibited.');
    }
    if (invoice.status !== 'OFFERED' && invoice.status !== 'ACCEPTED') {
      throw new Error(`Invoice cannot be financed while in state ${invoice.status}.`);
    }
    if (bid.invoiceId !== invoiceId) {
      throw new Error('Bid does not belong to the requested invoice.');
    }
    if (bid.financierId !== financierId) {
      throw new Error('Selected bid is not owned by the requesting financier.');
    }
    if (invoice.financierId && invoice.financierId !== financierId) {
      throw new Error('Duplicate financing attempt rejected by MVCC-style validation.');
    }

    invoice.status = 'FINANCED';
    invoice.financedAt = getCurrentTs();
    invoice.financierId = financierId;
    invoice.financingAmountPaise = Number(financingAmountPaise || bid.privateTerms.advancePaise || 0);
    invoice.financingRateBps = Number(bid.privateTerms.annualRateBps || 0);
    invoice.updatedAt = getCurrentTs();
    invoice.version += 1;

    bid.status = 'ACCEPTED';
    bid.financedAt = invoice.financedAt;

    addEvent('invoice-financed', `Invoice ${invoice.id} financed by ${financierId}.`, { invoiceId: invoice.id, financierId, biddingId: bidId, financingAmountPaise: invoice.financingAmountPaise });
    return invoice;
  });
}

function initiatePayment({ invoiceId, financierId, paymentReference, amountPaise }) {
  const invoice = state.invoices[invoiceId];
  if (!invoice) {
    throw new Error('Invoice not found.');
  }

  const paymentId = `PAY-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const payment = {
    id: paymentId,
    invoiceId,
    financierId,
    amountPaise: Number(amountPaise || invoice.financingAmountPaise || 0),
    status: 'INITIATED',
    paymentReference,
    createdAt: getCurrentTs(),
    updatedAt: getCurrentTs(),
    idempotencyKey: `${invoiceId}:${paymentReference}`
  };

  state.paymentInstructions[paymentId] = payment;
  state.payments[paymentId] = payment;
  addEvent('payment-initiated', `Payment initiated for invoice ${invoice.id}.`, { paymentId, invoiceId, financierId, amountPaise: payment.amountPaise });
  return payment;
}

function confirmPayment({ invoiceId, paymentReference, success = true, message = 'Payment confirmed.' }) {
  const payment = Object.values(state.payments).find((entry) => entry.invoiceId === invoiceId && entry.paymentReference === paymentReference);
  if (!payment) {
    throw new Error('Payment instruction not found.');
  }

  payment.status = success ? 'CONFIRMED' : 'FAILED';
  payment.updatedAt = getCurrentTs();
  payment.responseMessage = message;

  if (success) {
    const invoice = state.invoices[invoiceId];
    invoice.settlementStatus = 'PAID';
    invoice.status = 'SETTLED';
    invoice.updatedAt = getCurrentTs();
    invoice.version += 1;
    addEvent('invoice-settled', `Invoice ${invoice.id} legally settled after payment confirmation.`, { invoiceId, paymentReference });
  }

  return payment;
}

function getDashboardSummary() {
  const invoices = Object.values(state.invoices);
  const summary = {
    totalInvoices: invoices.length,
    issued: invoices.filter((invoice) => invoice.status === 'ISSUED').length,
    accepted: invoices.filter((invoice) => invoice.status === 'ACCEPTED').length,
    financed: invoices.filter((invoice) => invoice.status === 'FINANCED').length,
    settled: invoices.filter((invoice) => invoice.status === 'SETTLED').length,
    disputed: invoices.filter((invoice) => invoice.status === 'DISPUTED').length,
    totalValuePaise: invoices.reduce((sum, invoice) => sum + Number(invoice.invoiceAmountPaise || 0), 0),
    financedVolumePaise: invoices.reduce((sum, invoice) => sum + Number(invoice.financingAmountPaise || 0), 0),
    duplicateAttemptsRejected: state.events.filter((event) => event.type === 'invoice-financed').length
  };

  return summary;
}

function listInvoices() {
  return Object.values(state.invoices).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getInvoiceById(invoiceId) {
  return state.invoices[invoiceId];
}

function getInvoiceHistory(invoiceId) {
  const invoice = state.invoices[invoiceId];
  if (!invoice) {
    throw new Error('Invoice not found.');
  }

  return state.events.filter((event) => event.invoiceId === invoiceId || event.type.startsWith('invoice'));
}

function getBidsForUser(userId, role) {
  return Object.values(state.bids).map((bid) => ({
    ...bid,
    invoiceNumber: state.invoices[bid.invoiceId]?.invoiceNumber || bid.invoiceId,
    privateTerms: getBidVisibilityForUser(bid, userId, role)
  }));
}

function registerUser({ name, email, password, role, org, gstin }) {
  const existing = getUserByEmail(email);
  if (existing) {
    throw new Error('This email is already registered.');
  }

  const user = createUser({
    id: `user-${Date.now()}`,
    name,
    role,
    email,
    password,
    org,
    gstin
  });

  state.users.push(user);
  addEvent('user-registered', `User ${name} was registered with role ${role}.`, { userId: user.id, role });
  return user;
}

module.exports = {
  seedState,
  generateInvoiceKey,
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
  computeDocumentHash,
  state,
  getCurrentTs,
  fromPaise,
  toPaise,
  calculateDiscountPaise,
  addEvent,
  normalizeText
};
