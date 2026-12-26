---
title: Institutional integration and reconciliation
slug: /institutions
---

Use the fictional 25 tonnes of copper in `WR-001` to rehearse a handoff. The records retained by the issuer, buyer and warehouse determine what they can investigate if dispatch fails. The identifiers and roles here are illustrative. Participants should agree on responsibilities before using any workflow in practice.

## Prepare the participants and records {#register}

1. **Integration engineer.** Verify [network identity](./networks.md#identity), gateway conditions, client versions, fee balances and test accounts. Read registration status and distinguish node confirmation from explorer indexing.
2. **Warehouse and issuer.** Check the institution, authority to use each address, storage agreement, intake note, inspection records, available quantity and existing reservations. Assign the preparer, reviewer and release approver. Ledger registration records public keys only.
3. **Buyer and auditor.** Check recipient addresses and access scope. Agree on delivery of encrypted copies, acknowledgments, backups and retention. Access to delivered copies cannot be revoked. Losing all originals or all copies of the salt can prevent future verification.

A receipt is indivisible. Use kilograms as the inventory unit. The institution maintains the following register. Codes such as `IN-07` are fictional. Take ledger identifiers from actual test receipts.

| Internal reference | Matching evidence | Check |
|---|---|---|
| `IN-07`, lot `CU-07` | Intake note, bin, inspection report, reservation log | Reserve 25,000 kg once. Check for duplicate issuance against the lot. |
| `WR-001` | Network, issuer, `asset_id`, commitment, issue transaction ID, package location | The business number is off-chain. Asset identity depends on issuer, chain ID and nonce. |
| `ORD-17` | Payment record, acknowledgment of funds and package delivery, transfer ID | Reconcile money, documents and holder separately. |
| `OUT-09` | Redemption ID, release order, dispatch record and acknowledgment | Apply the inventory release procedure only after collecting dispatch evidence. |

## Reconcile each event {#reconcile}

| Event | Available ledger and tools | Institutional action |
|---|---|---|
| Issue | After `ISSUE` confirms, query `asset_get` and `asset_history`. Expect version 0. | Reserve the lot in inventory first. Keep the receipt and commitment. Retain the reservation and investigate the original transaction if uncertain. |
| Grant access | The issuer grants access separately. The buyer verifies with `openPackage`. | The buyer acknowledges receipt of the package. Template validation cannot establish the existence of goods. |
| Transfer | After `TRANSFER` confirms, the buyer should hold version 1. | Check the separate settlement record. The 1.5 RWC in the SDK lab funds network fees and carries no evidence of payment for copper. |
| Redeem | The holder initiates `REDEEM`. Version 2 retains the buyer address and shows `redeemed`. | Record redemption and dispatch times separately. Reconcile acknowledgment, pickup identity checks and inventory changes. |

For each event record `txid`, confirmation height, block ID, expected version, actual state and reviewer. Reconcile inventory, receipts and dispatch against a common cutoff. On `indexed: false`, query [RPC](./rpc.md#assets) and log the discrepancy until indexing catches up. Exclude [simulation summaries](./ecosystem.md#simulation) from physical acceptance.

## Assign exception owners {#exceptions}

| Symptom | Check first | Owner and closure evidence |
|---|---|---|
| Buyer holds the receipt but lacks the documents | Addresses, asset ID, commitment, package recipients and delivery log | An authorized reader delivers the correct copy. The buyer verifies contents and files and acknowledges receipt. The custodian records any irrecoverable loss. |
| Paid but no transfer | Payment reference, original transfer ID, version, holder and drop reason | Settlement staff pause further payment. Engineers [trace the original transaction](./rpc.md#finality). Reconcile both outcomes or document the agreed remedy. |
| Redeemed but not dispatched | Redemption height, pickup request, physical count, release and acknowledgment logs | The warehouse lead prevents duplicate release and preserves records. The business owner tracks fulfillment or dispute resolution. Ledger redemption cannot be reversed. |

## Audit handoff and proposals {#handover}

Register the cutoff height, source of the trusted root, evidence bundle, list of authorized packages, discrepancies and responses. The auditor follows the [historical verification guide](./audit.md#offline) and reports ledger authorization, document checks and unresolved external matters separately. Each account holder retains their own secrets and passphrase.

**Future proposals.** Warehouse admission, ledger-based stock reservations, buyer acknowledgment, simultaneous payment and delivery, pickup holds and release of a failed pickup hold are outside the five transaction types used here. A pilot would need separate review of permissions, responsibilities, deadlines and migration rules.
