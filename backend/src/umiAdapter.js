const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const UMI_BASE_URL = process.env.UMI_BASE_URL || 'https://sandbox.nfinite.in/umi5000/umi/v1/org1';
const UMI_USE_CASE_ID = process.env.UMI_USE_CASE_ID || 'dvp-t2bond-001';
const UMI_NETWORK_ID = process.env.UMI_NETWORK_ID || 'mychannel';
const UMI_CONTRACT = process.env.UMI_CONTRACT || 'sandboxcontract';
const UMI_ENABLED = process.env.UMI_ENABLED !== 'false';

function isoTimestamp(date = new Date()) {
  return date.toISOString().replace('Z', '.000');
}

function suffix(value) {
  return String(value || '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toUpperCase();
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function umiKey(invoice) {
  return crypto
    .createHash('sha256')
    .update(`${invoice.id}|${invoice.createdAt}|${invoice.documentHash}|${invoice.invoiceNumber}`)
    .digest('hex')
    .slice(0, 10)
    .toUpperCase();
}

async function request(method, path, body, headers = {}) {
  if (!UMI_ENABLED) {
    return { skipped: true, reason: 'UMI_ENABLED=false' };
  }

  if (typeof fetch !== 'function') {
    throw new Error('This Node.js runtime does not provide fetch. Use Node.js 18 or newer.');
  }

  const response = await fetch(`${UMI_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'UseCase-Id': UMI_USE_CASE_ID,
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    throw new Error(`UMI ${method} ${path} returned ${response.status}: ${text || response.statusText}`);
  }

  return data;
}

function createInvoicePayload(invoice) {
  const invoiceId = suffix(invoice.id);
  const key = umiKey(invoice);
  const assetId = `T2BOND-ORG1-2025-${key}`;
  const now = '2025-08-25T09:05:00.000';
  const amount = '50000000';

  return {
    assetId,
    payload: {
      context: {
        requestId: `invoice-offer-${invoiceId}`,
        isAsync: true,
        isUBCCompliant: true,
        networkId: UMI_NETWORK_ID,
        wrapperContract: UMI_CONTRACT,
        contractName: 'TransactionContract',
        methodName: 'Create',
        meta: {}
      },
      payload: {
        type: 'transaction',
        transaction: [{
          id: `TXN-OFFER-SBI-2025-${key}`,
          type: 'SELL_OFFER',
          category: 'T2BOND',
          creationTimestamp: now,
          status: 'MAKER_SUBMITTED',
          publisherName: process.env.UMI_ORG_ID || 'org1',
          data: {
            tokenizedAsset: [{
              id: assetId,
              value: amount,
              unit: 'INR',
              type: 'T2BOND',
              issuerAddress: process.env.UMI_ORG_ID || 'org1',
              ownerAddress: process.env.UMI_ORG_ID || 'org1',
              custodianAddress: process.env.UMI_ORG_ID || 'org1',
              serialNumber: 'T2B-ORG1-SN-00123',
              status: 'ACTIVE',
              meta: {
                name: 'ORG1 Tier-2 Capital Bond 8.5% 2035',
                interest: '8.5',
                expiryDate: '2035-08-25T00:00:00.000',
                fromCustodianAddress: process.env.UMI_ORG_ID || 'org1',
                invoiceNumber: invoice.invoiceNumber,
                supplierGSTIN: invoice.supplierGSTIN,
                buyerGSTIN: invoice.buyerGSTIN,
                dueDate: invoice.dueDate,
                documentHash: invoice.documentHash
              }
            }],
            keyValue: [{
              name: 'askPrice',
              value: amount
            }, {
              name: 'askPriceUnit',
              value: invoice.currency
            }, {
              name: 'paymentMode',
              value: 'WCBDC'
            }, {
              name: 'sellerVpa',
              value: process.env.UMI_WALLET || 'org1@wcbdc.in'
            }, {
              name: 'offerValidTill',
              value: '2025-08-26T09:00:00.000'
            }, {
              name: 'makerName',
              value: process.env.UMI_MAKER || 'org1-maker'
            }, {
              name: 'makerRemark',
              value: `InvoiceChain invoice ${invoice.invoiceNumber}`
            }],
            meta: {
              fromWalletAddress: process.env.UMI_WALLET || 'org1@wcbdc.in',
              orgId: process.env.UMI_ORG_ID || 'org1',
              payoutAmount: amount,
              validTill: `${invoice.dueDate}T00:00:00.000`,
              expiryDate: `${invoice.dueDate}T00:00:00.000`,
              details: [{
                name: 'assetId',
                value: `T2BOND-ORG1-2025-${umiKey(invoice)}`
              }, {
                name: 'isin',
                value: 'INE062A08338'
              }, {
                name: 'askPrice',
                value: amount
              }, {
                name: 'currency',
                value: 'WCBDC'
              }, {
                name: 'bondType',
                value: 'TIER_2_CAPITAL'
              }, {
                name: 'invoiceId',
                value: invoice.id
              }]
            }
          }
        }],
        keyValue: [],
        meta: {}
      }
    }
  };
}

function createIssuePayload(invoice, assetId) {
  const requestId = `invoice-issue-${suffix(invoice.id)}`;

  return {
    context: {
      requestId,
      isAsync: true,
      isUBCCompliant: true,
      networkId: UMI_NETWORK_ID,
      wrapperContract: UMI_CONTRACT,
      contractName: 'TokenizedAssetContract',
      methodName: 'Create',
      meta: {}
    },
    payload: {
      type: 'tokenized_asset',
      tokenizedAsset: [{
        version: 'v1',
        id: assetId,
        value: '50000000',
        unit: 'INR',
        issuerAddress: process.env.UMI_ORG_ID || 'org1',
        custodianAddress: process.env.UMI_ORG_ID || 'org1',
        ownerAddress: process.env.UMI_ORG_ID || 'org1',
        type: 'T2BOND',
        serialNumber: 'T2B-ORG1-SN-00123',
        status: 'ACTIVE',
        meta: {
          name: 'ORG1 Tier-2 Capital Bond 8.5% 2035',
          interest: '8.5',
          interestType: 'SIMPLE',
          interestUnit: 'PERCENT_PER_ANNUM',
          tenureUnit: 'YEARS',
          tenure: '10',
          expiryDate: '2035-08-25T00:00:00.000',
          fromCustodianAddress: process.env.UMI_ORG_ID || 'org1',
          walletAddress: process.env.UMI_WALLET || 'org1@wcbdc.in',
          orgId: process.env.UMI_ORG_ID || 'org1',
          details: [{
            name: 'faceValue',
            value: '50000000'
          }, {
            name: 'issuanceDate',
            value: '2025-08-25T09:00:00.000'
          }, {
            name: 'maturityDate',
            value: '2035-08-25T00:00:00.000'
          }, {
            name: 'isin',
            value: 'INE062A08338'
          }, {
            name: 'bondType',
            value: 'TIER_2_CAPITAL'
          }, {
            name: 'invoiceId',
            value: invoice.id
          }],
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          supplierGSTIN: invoice.supplierGSTIN,
          buyerGSTIN: invoice.buyerGSTIN,
          documentHash: invoice.documentHash,
          expiryDate: `${invoice.dueDate}T00:00:00.000`
        }
      }],
      keyValue: [],
      meta: {}
    }
  };
}

function createQueryPayload(id, contractName = 'TransactionContract') {
  return {
    requestId: `invoice-query-${suffix(id)}`,
    context: {
      requestId: `invoice-query-${suffix(id)}`,
      isUBCCompliant: true,
      networkId: UMI_NETWORK_ID,
      wrapperContract: UMI_CONTRACT,
      contractName,
      methodName: 'QueryById',
      meta: {}
    },
    payload: {
      meta: {
        id,
        collectionName: '',
        payloadRequired: 'true'
      }
    }
  };
}

async function registerInvoice(invoice) {
  if (!UMI_ENABLED) return { skipped: true };

  const txn = createInvoicePayload(invoice);
  const txnId = `TXN-OFFER-SBI-2025-${umiKey(invoice)}`;
  const transactResponse = await request('POST',   `/ReqTransact/${encodeURIComponent(txnId)}?action=CREATE&type=T2BOND`, txn.payload);

  const issuePayload = createIssuePayload(invoice, txn.assetId);
  const issueResponse = await request('POST', `/ReqIssue/${encodeURIComponent(txn.assetId)}?action=CREATE&type=T2BOND`, issuePayload);

  return {
    enabled: true,
    assetId: txn.assetId,
    transactionId: txnId,
    transactResponse,
    issueResponse
  };
}

async function queryTransaction(transactionId) {
  if (!UMI_ENABLED) return { skipped: true };
  return request(
    'POST',
    `/ReqQuery/${encodeURIComponent(transactionId)}?action=GET&type=T2BOND`,
    createQueryPayload(transactionId)
  );
}

async function settleInvoice(invoice, payment) {
  if (!UMI_ENABLED) return { skipped: true };

  const key = umiKey(invoice);
  const transactionId = `TXN-OFFER-SBI-2025-${key}`;
  const assetId = `T2BOND-ORG1-2025-${key}`;
  const settlementId = `SETTLE-INVOICE-${suffix(invoice.id)}-${uuidv4().slice(0, 8)}`;
  const subTxnId = `TXN-SUB-INVOICE-${suffix(invoice.id)}`;
  const timestamp = isoTimestamp();
  const amount = String(Number(payment.amountPaise || invoice.financingAmountPaise || 0));

  const settlePayload = {
    context: {
      action: 'STT3',
      contractName: 'InterLedgerContract',
      isAsync: true,
      isUBCCompliant: true,
      meta: {
        contentType: 'application/json',
        useCaseId: UMI_USE_CASE_ID
      },
      methodName: 'Create',
      networkId: UMI_NETWORK_ID,
      requestId: subTxnId,
      subtype: 'T2BOND',
      version: 'v1',
      wrapperContract: UMI_CONTRACT
    },
    destination: [{ id: 'org2', type: 'FSP', meta: {} }],
    payload: {
      interLedger: {
        context: { meta: {} },
        settlement: {
          creationTimestamp: timestamp,
          id: settlementId,
          idempotencyKey: `${settlementId}-${crypto.createHash('sha256').update(payment.idempotencyKey || invoice.id).digest('hex').slice(0, 12)}`,
          instructions: [{
            id: `PAY-${suffix(invoice.id)}`,
            instructionType: 'SI13',
            meta: {
              payload: 'true',
              paymentAmount: amount,
              paymentRefId: subTxnId,
              signalDetails: 'DvP',
              fromCustodianAddress: 'org2',
              toCustodianAddress: 'org1'
            },
            receiver: 'org1@wcbdc.in',
            receiverCustodian: 'org1@wcbdc.in',
            sender: 'org2@wcbdc.in',
            senderCustodian: 'org2@wcbdc.in',
            tokenizedAsset: []
          }, {
            id: subTxnId,
            instructionType: 'SILT',
            meta: {
              fromCustodianAddress: 'org1',
              toCustodianAddress: 'org2',
              toVpa: 'org2'
            },
            receiver: 'org2@wcbdc.in',
            receiverCustodian: 'org2@wcbdc.in',
            sender: 'org1@wcbdc.in',
            senderCustodian: 'org1@wcbdc.in',
            tokenizedAsset: [{
              id: assetId,
              meta: {
                fromCustodianAddress: 'org1',
                toCustodianAddress: 'org2',
                toWalletAddress: 'org2'
              },
              type: 'T2BOND',
              version: 'v1'
            }]
          }],
          settlementType: 'STT3'
        }
      },
      type: 'inter_ledger'
    },
    source: [{ id: 'org1', type: 'FSP', meta: {} }]
  };

  const settleResponse = await request(
    'POST',
    `/ReqSettle/${encodeURIComponent(settlementId)}?action=STT3&type=T2BOND`,
    settlePayload
  );

  await delay(2000);

  const managePayload = {
    context: {
      requestId: `settle-${suffix(invoice.id)}`,
      isAsync: true,
      isUBCCompliant: true,
      networkId: UMI_NETWORK_ID,
      wrapperContract: UMI_CONTRACT,
      contractName: 'TransactionContract',
      methodName: 'Update',
      meta: {
        fromVpa: 'org1',
        toVpa: 'org2'
      }
    },
    payload: {
      type: 'transaction',
      transaction: [{
        id: transactionId,
        type: 'SELL_OFFER',
        category: 'T2BOND',
        creationTimestamp: '2025-08-25T09:05:00.000',
        status: 'SETTLED',
        publisherName: 'org1',
        data: {
          keyValue: [{
            name: 'settledAt',
            value: '2025-08-25T11:00:00.000'
          }, {
            name: 'subTxnId',
            value: subTxnId
          }, {
            name: 'paymentRef',
            value: 'WCBDC-PAY-REF-00456'
          }, {
            name: 'newOwner',
            value: 'org2'
          }],
          meta: {
            toWalletAddress: 'org2@wcbdc.in',
            fromWalletAddress: 'org1@wcbdc.in',
            payoutAmount: amount
          }
        }
      }],
      keyValue: [],
      meta: {}
    }
  };

  let manageResponse;
  try {
    manageResponse = await request(
      'POST',
      `/ReqManage/${encodeURIComponent(transactionId)}?action=UPDATE&type=T2BOND`,
      managePayload
    );
  } catch (error) {
    await delay(3000);
    manageResponse = await request(
      'POST',
      `/ReqManage/${encodeURIComponent(transactionId)}?action=UPDATE&type=T2BOND`,
      managePayload
    );
  }

  const queryResponse = await queryTransaction(transactionId);

  return {
    enabled: true,
    transactionId,
    assetId,
    settlementId,
    settleResponse,
    manageResponse,
    queryResponse
  };
}

module.exports = {
  UMI_ENABLED,
  UMI_BASE_URL,
  UMI_USE_CASE_ID,
  registerInvoice,
  settleInvoice,
  queryTransaction,
  createInvoicePayload,
  createIssuePayload,
  createQueryPayload
};
