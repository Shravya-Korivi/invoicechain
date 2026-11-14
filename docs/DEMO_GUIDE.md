# Demo Guide

## 1. Login

Use the demo credentials from the main README.

## 2. Register invoice

- Navigate to the supplier flow.
- Create a new invoice with expected fields.
- Provide GSTINs, invoice reference, and document hash.

## 3. Buyer acceptance

- Login as the buyer.
- Accept the invoice.

## 4. Financier bidding

- Login as financier1 or financier2.
- Submit a bid with annual rate in basis points and bid expiry.

## 5. Financing conflict

- Submit two simultaneous financing actions.
- Confirm that only one succeeds and the ledger records one financier.

## 6. Settlement flow

- Initiate and confirm payment.
- Observe the invoice move to `SETTLED`.
