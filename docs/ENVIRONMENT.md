# InvoiceChain Environment Inspection

## Summary

This workspace was inspected before implementation. The system is a Windows 10 / Windows Server 2022 environment with Node.js and Python available, but without Docker, Docker Compose, Go, or a Drunix runtime installed. Because the official Drunix network cannot be booted in this environment without additional tooling, the implementation includes a clearly labelled mock `DrunixAdapter` that preserves the invoice lifecycle semantics and duplicate-financing rules while allowing a local development and demo workflow.

## Tools detected

- OS: Windows 10 / Win32NT 10.0.26300.0
- Git: 2.46.2.windows.1
- Node.js: detected via `C:\Users\koriv\nodejs\node.exe`
- npm: detected via `C:\Users\koriv\nodejs\npm.ps1`
- Python: detected via `C:\Users\koriv\AppData\Local\Programs\Python\Python312\python.exe`
- Go: missing
- Docker: missing
- Docker Compose: missing
- Drunix source or binary: not installed locally

## Official Drunix references reviewed

- README: https://github.com/npci/drunix
- Architecture docs: https://github.com/npci/drunix/blob/main/docs/drunix-arch.md
- Sample network: https://github.com/npci/drunix/tree/main/drunix-network/test-network

## Drunix architecture findings

The Drunix project positions itself as an enhanced Hyperledger Fabric fork with:

- Lite Peers (LP) for endorsement and private-data handling
- Committing Peers (CP) for ledger validation and MVCC checks
- Validation Services (VS) for stateless validation
- KeyDB for transient private data sharing
- SQL database support for on-chain state storage

The architecture overview confirms the core concurrency/security pattern: the network relies on MVCC validation and ledger-level state transitions to reject conflicting writes.

## Operational blocker

The environment does not include Docker or Go, so the official Drunix network cannot be started here without a separate install step. The Drunix repository itself is not cloned locally, nor is its sample network available in this workspace.

## Local implementation guidance

To preserve the contractual behaviour required by the hackathon brief, the project will implement:

1. A local blockchain-style service named `MockDrunixAdapter`.
2. Canonical invoice IDs and state transitions matching the expected InvoiceChain lifecycle.
3. MVCC-style duplicate-financing prevention using ledger version checks and a transaction lock per invoice.
4. Confidential bid handling with a clear distinction between on-chain metadata and off-chain private bid terms.

This is intentionally labelled as a mock and not presented as a live Drunix deployment.

## Setup instructions for this project

Install Node dependencies with:

```bash
npm install
```

Start the backend:

```bash
cd backend
npm install
npm run dev
```

Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

The frontend is configured to talk to the backend on `http://localhost:4000`.

## Recommended next steps

- Clone the actual Drunix repo in a Docker-capable environment.
- Run the sample network.
- Deploy and verify chaincode.
- Replace the mock adapter with real Drunix client integration when the required runtime is present.
