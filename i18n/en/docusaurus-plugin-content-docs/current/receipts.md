---
title: From issuance to redemption
slug: /receipts
---

Follow sample receipt `WR-001` for 25 tonnes of copper. Run the [SDK example](./sdk.md#accounts) first. This page explains its three receipt transactions and queries the same RPC service again using the saved transactions.

| Step | Signed by | Holder after confirmation | Status | Version |
|---|---|---|---|---|
| `ISSUE` to self | Issuer | Issuer | `active` | 0 |
| `TRANSFER` to buyer | Issuer | Buyer | `active` | 1 |
| `REDEEM` | Buyer | Buyer | `redeemed` | 2 |

You can also set `holder` to a registered buyer at issuance. The buyer then holds version 0, and the SDK prepares the package for both parties. If the buyer redeems immediately after receiving the file, the final version is 1. The check script below expects the three steps in the table.

Any registered account that can cover the fee can issue under these rules. The asset ID depends on chain ID, issuer and issuance nonce. A different nonce allows another receipt for the same lot. `active` only means unredeemed. [Verify the institution, goods and inventory reservation separately](./institutions.md#register).

## Keep the document package {#package}

The result of `signIssue` contains a signed transaction `tx`, receipt ID `assetId` and encrypted document package `pkg`. The chain records the holder, status and a commitment to the contents. The package holds the original document, attachments and random salt needed for verification. The example saves both `tx.raw` and `pkg` in `issue.json` before submission. The receipt ID alone cannot recover those files.

Retention is measured in days. The example uses 3,650 days, the threshold in the demo configuration. For another chain, read `params.dual_sig_min_days` from `chain.info()`. When the threshold is nonzero, receipts at or above it require both signatures for issuance, transfer and redemption.

A dual signature uses ML-DSA-44 and SLH-DSA-SHA2-128s from **one account**. Only the sending holder signs a transfer at the required tier. The tier is fixed at issuance. Retention days neither schedule pickup nor guarantee file availability.

## Grant access and change the holder {#transfer}

1. The issuer calls `chain.grantPackage(issuer, pkg, buyer.address)` to produce a copy the buyer can open. Deliver this copy separately. Access to a delivered copy cannot be revoked.
2. The buyer calls `chain.openPackage(buyer, shared)` to decrypt and verify the contents against the on-chain commitment. The example prints the receipt ID and `WR-001`.
3. The current holder calls `signTransfer`, then submits the transaction. The buyer must already be registered. A transfer alone does not grant access to documents.
4. Once the buyer holds the receipt, the buyer signs with `signRedeem` and submits. A redeemed receipt cannot be transferred. If the holder or version changed before submission, fetch the receipt again before deciding how to proceed.

The buyer’s check is a handoff convention. The ledger requires no buyer acknowledgment. The current holder can redeem unilaterally. The record remains, and further redemption or transfer fails. A receipt can show `redeemed` before the warehouse releases the goods. Keep the original transaction and [reconcile the dispatch record](./institutions.md#exceptions).

## Check the transactions {#check}

Save the following as `check.mjs` in the working directory of `demo.mjs` and run `node check.mjs`. This read-only check needs no passphrase.

```js
import { readFile } from "node:fs/promises";
import { connect, decodeTx } from "@eondeed/sdk";

const load = async name => JSON.parse(await readFile(name + ".json", "utf8"));
const saved = await load("network");
if (!saved.genesis_hash) throw new Error("Missing network fingerprint");
const chain = connect("https://rpc.eondeed.com", {
  chainId: "eondeed-testnet-1", genesisHash: saved.genesis_hash
});
await chain.info();
const { pkg } = await load("issue");
const issuer = await load("issuer.key");
const buyer = await load("buyer.key");
const steps = ["issue", "transfer", "redeem"];
for (const [version, step] of steps.entries()) {
  const { raw } = await load(step);
  const tx = await chain.node.tx(decodeTx(raw).txid);
  if (tx.status !== "confirmed" || tx.height === undefined) throw new Error(step + " not confirmed");
  const snap = await chain.node.asset(pkg.asset_id, tx.height);
  const holder = version === 0 ? issuer.address : buyer.address;
  const status = version === 2 ? "redeemed" : "active";
  if (tx.type !== step.toUpperCase() || tx.payload.asset_id !== pkg.asset_id ||
      snap.height !== tx.height || snap.version !== version ||
      snap.status !== status || snap.holder !== holder) throw new Error(step + " mismatch");
  console.log(step, tx.status, tx.height, snap.version, snap.status);
}
const asset = await chain.node.asset(pkg.asset_id);
console.log(asset.id, asset.version, asset.status, asset.holder === buyer.address);
```

Each transaction should show `confirmed` and a height. The final line should end in `2 redeemed true`. Search the [explorer](https://explorer.eondeed.com/) for the receipt ID to cross-check each step. If the result differs, review [transaction recovery](./sdk.md#resume).

The script uses `network.json` and public addresses from the two key files. The SDK demo waits for each confirmation, so each step has its own height. In other workflows several steps may share a block. A height query returns the end-of-block state. Use `asset_history` versions and transaction positions to distinguish those steps.

This check compares one node’s responses with expected values. It does not independently verify block headers, signatures or physical delivery. To establish the authorization history, continue with [document verification and audit bundles](./audit.md).
