# InvoiceChain API Overview

## Authentication

### POST /api/auth/login

Request body:

```json
{
  "email": "supplier@invoicechain.local",
  "password": "demo123"
}
```

Returns a JWT token and user profile.

### POST /api/auth/register

Creates a new role-based user.

## Invoices

### GET /api/invoices

Returns the current invoice ledger.

### GET /api/invoices/:invoiceId

Returns a single invoice record.

### POST /api/invoices

Creates a new invoice entry.

### POST /api/invoices/:invoiceId/accept

Moves an invoice from `ISSUED` to `ACCEPTED` when the designated buyer approves it.

### POST /api/invoices/:invoiceId/dispute

Moves an invoice to `DISPUTED`.

### POST /api/invoices/:invoiceId/offer

Places a financier bid in the ledger.

### GET /api/invoices/:invoiceId/bids

Returns visible bid metadata and private terms to permitted roles.

### POST /api/invoices/:invoiceId/finance

Performs the financing transition and ensures duplicate financing is blocked.

### GET /api/dashboard/summary

Returns key summary metrics.
