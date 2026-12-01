const test = require('node:test');
const assert = require('node:assert/strict');

const {
  seedState,
  createInvoice,
  acceptInvoice,
  placeBid,
  financeInvoice,
  calculateDiscountPaise,
  state
} = require('../src/mockDrunix');
const {
  createInvoicePayload,
  createIssuePayload,
  createQueryPayload
} = require('../src/umiAdapter');

function getLatestBidId() {
  return Object.keys(state.bids).at(-1);
}

test('it rejects duplicate invoice registration', () => {
  seedState();

  const invoiceData = {
    supplierId: 'supplier-1',
    buyerId: 'buyer-1',
    supplierGSTIN: '27AAAAA0000A1Z5',
    buyerGSTIN: '27CCCCA0000C3Z3',
    invoiceNumber: 'INV-DUP-001',
    invoiceDate: '2024-09-01',
    dueDate: '2024-10-01',
    currency: 'INR',
    invoiceAmount: '250000',
    taxAmount: '45000',
    gstIRN: 'IRN-DUP-001',
    documentHash: 'same-hash',
    documentReference: 'docs/dupe.pdf'
  };

  createInvoice(invoiceData);
  assert.throws(() => createInvoice(invoiceData), /Duplicate invoice/);
});

test('duplicate financing attempts are rejected', async () => {
  seedState();

  const invoice = createInvoice({
    supplierId: 'supplier-2',
    buyerId: 'buyer-1',
    supplierGSTIN: '27BBBBA0000B2Z4',
    buyerGSTIN: '27CCCCA0000C3Z3',
    invoiceNumber: 'INV-DF-900',
    invoiceDate: '2024-10-02',
    dueDate: '2024-11-05',
    currency: 'INR',
    invoiceAmount: '100000',
    taxAmount: '18000',
    gstIRN: 'IRN-DF-900',
    documentHash: 'doc-hash-900',
    documentReference: 'docs/inv-900.pdf'
  });

  acceptInvoice({ invoiceId: invoice.id, buyerId: 'buyer-1' });
  const firstBid = placeBid({
    invoiceId: invoice.id,
    financierId: 'financier-1',
    annualRateBps: 1050,
    feesPaise: 4000,
    advancePaise: 950000,
    bidExpiry: '2024-10-20T00:00:00Z'
  });

  const secondBid = placeBid({
    invoiceId: invoice.id,
    financierId: 'financier-2',
    annualRateBps: 1100,
    feesPaise: 3000,
    advancePaise: 960000,
    bidExpiry: '2024-10-20T00:00:00Z'
  });

  await financeInvoice({ invoiceId: invoice.id, financierId: 'financier-1', bidId: firstBid.id, financingAmountPaise: 950000 });

  const invoiceAfterFirstFinance = state.invoices[invoice.id];
  assert.equal(invoiceAfterFirstFinance.status, 'FINANCED');

  await assert.rejects(
    () => financeInvoice({ invoiceId: invoice.id, financierId: 'financier-2', bidId: secondBid.id, financingAmountPaise: 960000 }),
    /already financed/
  );
});

test('invoice discount calculations use integer paise arithmetic', () => {
  const principalPaise = 100000000;
  const discount = calculateDiscountPaise(principalPaise, 1050, 60);
  assert.equal(typeof discount, 'number');
  assert.ok(discount > 0);
  assert.ok(discount < principalPaise);
});

test('UMI invoice payloads contain asset, transaction, and query IDs', () => {
  const invoice = {
    id: 'INV-2026-001',
    invoiceNumber: 'INV-2026-001',
    supplierGSTIN: '27AAAAA0000A1Z5',
    buyerGSTIN: '27CCCCA0000C3Z3',
    invoiceAmountPaise: 25000000,
    currency: 'INR',
    dueDate: '2027-01-31',
    gstIRN: 'IRN-UMI-001',
    documentHash: 'document-hash',
    createdAt: '2026-12-01T09:00:00.000Z'
  };

  const transact = createInvoicePayload(invoice);
  const issue = createIssuePayload(invoice, transact.assetId);
  const query = createQueryPayload(`TXN-INVOICE-${transact.assetId}`);

  assert.equal(transact.payload.payload.transaction[0].category, 'T2BOND');
  assert.equal(issue.payload.tokenizedAsset[0].id, transact.assetId);
  assert.equal(query.payload.meta.payloadRequired, 'true');
});
