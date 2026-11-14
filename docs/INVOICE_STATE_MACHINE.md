# Invoice State Machine

## State diagram

```mermaid
stateDiagram-v2
  [*] --> ISSUED
  ISSUED --> ACCEPTED
  ISSUED --> DISPUTED
  ISSUED --> CANCELLED
  ACCEPTED --> OFFERED
  ACCEPTED --> DISPUTED
  OFFERED --> FINANCED
  OFFERED --> DISPUTED
  FINANCED --> SETTLED
  FINANCED --> OVERDUE
  OVERDUE --> SETTLED
  DISPUTED --> CANCELLED
```

## Permitted transitions

| From | To | Allowed |
| --- | --- | --- |
| ISSUED | ACCEPTED | Yes |
| ISSUED | DISPUTED | Yes |
| ISSUED | CANCELLED | Yes |
| ACCEPTED | OFFERED | Yes |
| ACCEPTED | DISPUTED | Yes |
| OFFERED | FINANCED | Yes |
| OFFERED | DISPUTED | Yes |
| FINANCED | SETTLED | Yes |
| FINANCED | OVERDUE | Yes |
| OVERDUE | SETTLED | Yes |
| DISPUTED | CANCELLED | Yes |

## Invalid transitions

The mock chaincode rejects:

- `FINANCED -> ACCEPTED`
- `SETTLED -> FINANCED`
- `DISPUTED -> OFFERED`
- `CANCELLED -> FINANCED`

## Validation rules

- An invoice must be `ISSUED` before the buyer may accept it.
- A buyer cannot accept an invoice addressed to a different organisation.
- A supplier cannot accept its own invoice.
- Financing is only valid for invoices in `ACCEPTED` or `OFFERED` state.
- Duplicate financing is rejected when the invoice is already `FINANCED` or `SETTLED`.
