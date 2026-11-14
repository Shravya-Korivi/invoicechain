# Security Model and Limitations

## Core security principles

- User identity is stored in the backend in-memory ledger and is not exposed to the frontend.
- Role checks are enforced server-side, not from client-provided values.
- Invoice monetary values are stored as integer paise values rather than floating-point numbers.
- Duplicate financing is checked by invoice version and an invoice-specific concurrency lock.
- Bid metadata is separated into public metadata and private bid terms.

## On-chain vs off-chain data

### On-chain metadata

- invoiceId
- canonicalIdentityHash
- status
- supplierId / buyerId
- financierId
- financingAmountPaise
- settlementStatus
- transaction references and versions
- documentHash

### Private or restricted data

- confidential bid rates
- financing terms
- private transaction details
- sensitive organisational metadata

### Off-chain data

- uploaded invoice PDFs
- KYC material
- profile and session metadata

## Risks and limitations

This project is a mock environment for demonstration purposes only. It does not provide:

- real identity management
- real enterprise PKI or certificate rotation
- production-grade secret storage
- actual private-data encryption across organisations
- true multi-node blockchain consensus

## Recommended production hardening

- Store secrets in a vault such as Azure Key Vault or similar
- Use real certificate-based identities for every organisation
- Enforce strict RBAC and policy checks in chaincode or smart-contract logic
- Use real private-data collections and encrypted off-chain storage where supported
- Add monitoring, audit retention, and alerting for duplicate-finance rejection events
