---
title: Frequently asked questions
slug: /faq
description: Troubleshoot test coins, registration, browser access, transaction confirmation and warehouse receipt packages.
---

Record the chain ID, public address, transaction ID and error code before troubleshooting. Keep private keys, passphrases, key files and original documents out of support requests.

## What should I check if a faucet claim fails? {#faucet}

Select **Receive** in the wallet. Copy all 96 hexadecimal characters of the address into the [faucet](https://www.eondeed.com/faucet). **The faucet needs only your public address.** Test coins have no monetary value.

| Symptom | What to do |
| --- | --- |
| Invalid address | Copy the full address again. Check for an ellipsis, a prefix or extra spaces. |
| Balance above the claim threshold | Use the existing balance. Check the faucet page for the current amount and eligibility rules. |
| Address, IP or site limit reached | Wait until the time shown on the page. Users on the same network may share a public IP address. |
| Coins sent but the balance has not changed | Save the transaction ID and check the recipient and confirmation height in the [block explorer](https://explorer.eondeed.com/). If a refresh cleared the ID, search for recent transactions by receiving address. |

See the [quick start](./quickstart.md) for the wallet walkthrough.

## Why register after receiving test coins? {#registration}

A payment increases your balance. Registration records your three public keys on the current chain and costs a one-time transaction fee. Register in the wallet or follow the [SDK guide](./sdk.md) to sign with `chain.signRegister(account)`, save the signed transaction and call `chain.send(tx)`.

Check `registered` in the [HTTP response](./http.md) from `api.account(address)`. If it is `true`, skip registration. For a `not_registered` error, check the receipt recipient too. An unregistered address can receive a payment, but an account must register before it can receive a warehouse receipt.

## Why is the API balance a million times the wallet amount? {#amounts}

The API uses base units. One RWC equals 1,000,000 base units, so a balance of `"1500000"` represents 1.5 RWC. Display balances with `formatAmount(balance)` and construct a payment with `parseAmount("1.5rwc")`. A digits-only string is already in base units. See the [TypeScript reference](./reference.md) for the parameter types.

## Why does a request work in Node.js but fail with CORS in a browser? {#cors}

The HTTP query service allows cross-origin requests from the EonDeed website and block explorer. Browsers may block responses to other origins, including local development pages. The JSON-RPC endpoint does not support browser preflight requests. First, check the query service from a terminal.

```bash
curl -fsS https://api.eondeed.com/api/v1/summary
```

If the command returns `chain_id` and `height` but the browser reports a CORS error, have the page call a backend on the same origin. Forward requests only to the required [query service](./http.md) or [node](./rpc.md) paths and restrict the allowed methods. Sign locally and submit the signed transaction. Keep private keys and passphrases away from the proxy.

WebCrypto also requires HTTPS or `localhost`. This is independent of the browser's cross-origin checks.

## How do I diagnose `wrong_chain` or a 404 response? {#network}

- **Chain mismatch**. Check the node parameters with `chain.info()`. The hosted testnet uses `eondeed-testnet-1` as its `chain_id`. If you configured `genesisHash`, verify it against a trusted genesis hash. When opening a package, check that it belongs to the same chain.
- **Incorrect path**. `createHttpApi("https://api.eondeed.com")` adds `/api/v1` automatically. Include that prefix when making HTTP requests directly. Use `connect("https://rpc.eondeed.com")` for JSON-RPC.
- **Missing record**. Check the full ID and network. For a newly confirmed transaction, compare `indexed` in `api.summary()` with the confirmation height. If the index is behind, look up the transaction ID through [JSON-RPC](./rpc.md) while the index catches up.

## Can I sign a new transaction after a timeout? {#retry}

Check the original transaction first. A timeout means the caller did not get a result in time. **Save `tx.raw` and `tx.txid` before sending.** Signing again can create a second payment.

1. Look up the original transaction with `chain.node.tx(tx.txid)`. For `confirmed`, record the height and stop. For `pending`, keep waiting.
2. If the SDK throws a `TxError`, inspect `canReplace`. With `unknown` or `unconfirmed`, the transaction could still take effect. For `dropped`, check the flag as well.
3. If `canReplace` is `false` or the outcome remains unclear, use `chain.send(tx.raw)` to resend the exact bytes if needed. Only consider correcting the problem and signing again when `canReplace` is `true` and the original transaction cannot take effect.

See [TxError](./reference.md#txerror) for the error fields and the [SDK guide](./sdk.md) for the complete flow.

## Why can't I open the package after receiving a receipt? {#package}

A transfer changes the on-chain holder. The encrypted package controls document access separately. Check the receipt ID, active account and package version, then call `chain.openPackage(account, pkg)`.

| Error | What to do |
| --- | --- |
| `not_recipient` | Ask someone who can open the package to call `chain.grantPackage(account, pkg, address)` for the registered recipient and deliver the returned package. Granted access cannot be revoked. |
| `cannot_open` | Verify the account and request another complete copy from the sender. |
| `document_mismatch` | Stop using the file, check the receipt ID and ask the issuer for the matching version. |

Save `pkg` before sending an issuance transaction. The chain records a commitment to the document. A receipt ID cannot reconstruct the original document or its attachments. Recover a lost file from a backup or another authorized recipient. See [receipts and document packages](./receipts.md).

## Can an RPC address sync a node or give it voting power? {#nodes}

RPC supports queries and transaction submission. A follower also needs a matching genesis file, trusted network parameters and a reachable P2P peer to sync blocks. This guide has no verified P2P entry point for the hosted testnet. Its validator set is fixed at genesis. Running a follower grants no voting power.

Follow the [node guide](./nodes.md) to run an independent local test chain, compare block IDs between a validator and a follower, and check that the follower catches up after a restart.

## Can I sign again after a version or holder conflict? {#version}

Check the original transaction ID, then read the current holder, status and version using [`asset_get` and `asset_history`](./rpc.md#assets). If the original action confirmed, record the result and stop. If a different transaction advanced the version, the old authorization applied only to its original version. Have the current holder review the intended action before proceeding. Avoid automatic increments or another payment.

## What if redemption confirmed but dispatch failed? {#redemption}

Match `redeemed` with the transaction ID and height. Retain the asset ID, pickup request and dispatch log. The last holder remains visible by design. The receipt cannot be redeemed or transferred again. Pause further release and reissuance while the warehouse lead follows the [exception checklist](./institutions.md#exceptions).

## Why did my balance update before counts or receipt history? {#index}

Compare `summary.height`, `summary.indexed` and confirmation height, then inspect the detail record’s `indexed`. Balance comes from the node. Counts and receipt steps depend on the query index. Pause aggregation when the index lags or disagrees with the node. Check the original transaction and [compare equal heights](./http.md#snapshots) after sync. Stop reconciliation on a block ID conflict.

## Can a transaction ID restore keys or original files? {#loss}

Identify the lost item. An account requires the encrypted key file and passphrase. Without either, access may be lost. Version 1 has no on-chain key rotation. Check backups or other authorized readers for the package. Plaintext and salt can verify the commitment. Attachments require their own originals. If all copies and salt are lost, a commitment cannot reconstruct the document. Reject unverified replacements and review [verification failures](./audit.md#failures).

## Can I reuse a directory when old transactions disappear? {#reset}

Read `chain_status`, the genesis hash and the block ID at the old confirmation height. If only the index was rebuilt, let it catch up and verify the original ID. If genesis or checkpoints differ, or identity is uncertain, isolate the old directory and pause resubmission. Preserve old proofs, headers and trusted roots. Follow the [reset procedure](./recovery.md#reset).
