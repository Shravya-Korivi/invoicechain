# InvoiceChain Architecture

## High-level flow

```mermaid
flowchart LR
  A[Supplier] --> B[Invoice registration]
  B --> C[Buyer acceptance]
  C --> D[Bid submission]
  D --> E[Financier selection]
  E --> F[Finance transaction]
  F --> G[Payment gateway]
  G --> H[Settlement]
  H --> I[Audit ledger]
```

## Component roles

- Supplier: creates and monitors invoices
- Buyer: verifies and accepts invoice claims
- Financier: submits bids and finances accepted invoices
- Admin: monitors ledger and network events
- Backend: enforces access rules and orchestrates the mock ledger
- Frontend: financial dashboard and role-aware workflow

## Data classification

- On-chain: invoice state, version, financier, document hash, settlement metadata
- Restricted: bid terms and private transaction details
- Off-chain: uploaded binaries and KYC metadata

## Security boundaries

- Role checks occur on the server.
- Documents are hashed before storage references are recorded.
- Confidential bid details are redacted for unauthorised parties.
