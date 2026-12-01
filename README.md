# InvoiceChain

InvoiceChain is a mock, hackathon-ready invoice financing platform designed around the InvoiceChain workflow and Drunix-inspired architecture. The project demonstrates how a shared ledger can coordinate supplier, buyer, and financier actions while protecting confidential bid information and preventing duplicate financing.

## What this project demonstrates

- Unique invoice identification and lifecycle tracking
- Buyer acceptance and dispute controls
- Confidential multi-financier bidding with redaction
- Concurrent financing protection using ledger-version checks
- Payment initiation and settlement confirmation
- Role-based dashboard views for suppliers, buyers, financiers, and admins

## Important note on Drunix

This workspace does not include a live Drunix network or Docker installation. The codebase implements a local mock adapter that mirrors the conceptual ledger behaviour required by the brief and is explicitly labelled as such. The platform is therefore suitable for local demo and evaluation, not as a live blockchain deployment.

## Project structure

```text
InvoiceChain/
├── backend/
│   ├── src/
│   ├── tests/
│   └── package.json
├── frontend/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── ENVIRONMENT.md
│   ├── DRUNIX_SETUP.md
│   ├── SECURITY.md
│   └── PROGRESS.md
├── README.md
└── .gitignore
```

## Technology stack

- Node.js + Express
- React + Vite + CSS
- JWT for auth
- Mock blockchain ledger and stateless concurrency control
- Document hash and invoice identity generation

## Invoice lifecycle

```mermaid
stateDiagram-v2
  [*] --> ISSUED
  ISSUED --> ACCEPTED
  ISSUED --> DISPUTED
  ACCEPTED --> OFFERED
  OFFERED --> FINANCED
  FINANCED --> SETTLED
  ACCEPTED --> DISPUTED
  OFFERED --> DISPUTED
  FINANCED --> OVERDUE
  OVERDUE --> SETTLED
```

## Core design decisions

### Duplicate financing prevention

The ledger uses a versioned invoice record and per-invoice lock to block second financing attempts after the first successful commit. This is a local equivalent of Drunix MVCC validation and is labelled as a mock implementation.

### Confidential bidding

Each bid stores private terms in a confidential object while the public API only exposes redacted metadata unless the bidder or admin requests full access.

### Monetary integrity

All amounts are handled as integer paise values. There is no floating-point money arithmetic.

## Demo credentials

- Supplier: supplier@invoicechain.local / demo123
- Buyer: buyer@invoicechain.local / demo123
- Financier: financier1@invoicechain.local / demo123
- Admin: admin@invoicechain.local / demo123

## Running the app

1. Start backend

```bash
cd backend
npm install
npm run dev
```

2. Start frontend

```bash
cd frontend
npm install
npm run build
npm run dev
```

3. Open http://localhost:5173

## API validation

```bash
cd backend
npm test
```

## Known limitations

- No real Drunix deployment is running in this environment.
- No real certificate-based organization identities are used.
- Payment settlement is simulated, not bank-integrated.
- This is a development demo and should not be treated as a production blockchain implementation.

## UMI sandbox integration

Set `UMI_ENABLED=true` (the default) to connect InvoiceChain to the UMI sandbox. Set `UMI_ENABLED=false` to use the local mock adapter.

For split hosting, configure the frontend build variable `VITE_API_BASE_URL` to the backend origin (for example, `https://invoicechain-api.onrender.com`). Configure the backend variable `CORS_ORIGIN` to the frontend origin (for example, `https://invoicechain.vercel.app`). `CORS_ORIGIN` accepts comma-separated origins. Local development defaults to `http://localhost:5173`.

The backend requires `JWT_SECRET` when `NODE_ENV=production`; it no longer falls back to the development secret in production.

Optional environment variables:

```text
UMI_BASE_URL=https://sandbox.nfinite.in/umi5000/umi/v1/org1
UMI_USE_CASE_ID=dvp-t2bond-001
UMI_NETWORK_ID=mychannel
UMI_CONTRACT=sandboxcontract
UMI_ORG_ID=org1
UMI_WALLET=org1@wcbdc.in
```

Invoice registration calls `ReqTransact` and `ReqIssue`. Payment confirmation calls `ReqSettle`, `ReqManage`, and `ReqQueryTxn`. UMI responses are stored with the local invoice record.

## Future improvements

- Real Drunix network deployment in a Docker-capable environment
- Chaincode-based smart-contract implementation
- Production key vault and certificate storage
- Real payment gateway integration and idempotent callback handling
