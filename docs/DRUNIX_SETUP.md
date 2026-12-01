# Drunix Setup Notes

This project was created in an environment that does not support the official Drunix runtime. The notes below summarize what would be required in a proper Drunix environment and what this project implements locally.

## Official architecture summary

Drunix is an enterprise-grade blockchain platform based on Hyperledger Fabric but with a modified architecture:

- Lite Peer (LP): endorsement-focused peer, stateless, no local ledger storage.
- Committing Peer (CP): validates and commits blocks, checks MVCC and state updates.
- Validation Service (VS): externalized validation service for transaction checks.
- KeyDB: transient store for private data and low-latency state sharing.
- SQL state storage: optional relational state DB such as YugabyteDB.

## Typical Drunix deployment flow

In a Docker-enabled environment, the usual approach would be:

```bash
git clone https://github.com/npci/drunix.git
cd drunix
./network.sh up
./network.sh deployCC -ccn basic -ccp ../asset-transfer-basic/chaincode-go -ccl go
```

Then:

```bash
# submit a transaction via the client SDK
# query ledger state with the chaincode API
```

## Why this environment is a blocker

The current machine lacks:

1. Docker and Docker Compose
2. Go toolchain
3. The Drunix repo and generated network artifacts

Because of that, direct network bootstrapping and chaincode deployment could not be verified in this workspace.

## Local development adapter

To keep the application deliverable and testable, this project includes a `MockDrunixAdapter` that exposes the same conceptual operations as a Drunix client:

- `issueInvoice`
- `acceptInvoice`
- `raiseDispute`
- `placeBid`
- `financeInvoice`
- `settleInvoice`
- `queryInvoice`
- `getInvoiceHistory`

This adapter does not claim to run on real Drunix. It intentionally demonstrates the required lifecycle, access control, and duplicate-financing prevention model in a local sandbox.

## UMI sandbox integration

The backend now includes an optional UMI adapter for the live sandbox at `https://sandbox.nfinite.in/umi5000/umi/v1/org1`.

It uses:

- `ReqTransact` and `ReqIssue` when an invoice is registered.
- `ReqSettle` and `ReqManage` when payment is confirmed.
- `ReqQuery` to verify the final ledger status.

Set `UMI_ENABLED=false` to bypass the sandbox and use the original local adapter.

## Important limitation

The duplicate-financing prevention implemented here uses an in-process lock plus MVCC-style version checks on the invoice record. This mirrors the expected behaviour of a real Drunix network, but it is not a substitute for a production blockchain commitment model.
