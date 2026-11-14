# Testing Notes

## Backend tests

The backend exposes Node.js built-in tests for invoice logic and concurrency rules.

```bash
cd backend
npm test
```

## Covered scenarios

- Duplicate invoice registration
- Finance rejection after initial financing
- Integer paise-based discount calculations

## Demo test recommendations

1. Log in as the supplier.
2. Register a new invoice.
3. Log in as the buyer and accept it.
4. Log in as a financier and place a bid.
5. Attempt a second financing request on the same invoice.
6. Confirm the ledger only records one financier.
