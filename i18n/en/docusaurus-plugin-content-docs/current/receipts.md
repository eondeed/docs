---
title: From issuance to redemption
slug: /receipts
---

Follow sample receipt `WR-001` for 25 tonnes of copper. Run the [SDK example](./sdk.md#accounts) first. This page explains its three receipt transactions and checks the final state independently from the saved transaction IDs.

| Step | Signed by | Holder after confirmation | Status | Version |
|---|---|---|---|---|
| `ISSUE` to self | Issuer | Issuer | `active` | 0 |
| `TRANSFER` to buyer | Issuer | Buyer | `active` | 1 |
| `REDEEM` | Buyer | Buyer | `redeemed` | 2 |

## Keep the document package {#package}

The result of `signIssue` contains a signed transaction `tx`, receipt ID `assetId` and encrypted document package `pkg`. The chain records the holder, status and a commitment to the contents. The package holds the original document, attachments and random salt needed for verification. The example saves both `tx.raw` and `pkg` in `issue.json` before submission. The receipt ID alone cannot recover those files.

Retention is measured in days. The example uses 3,650 days, the dual-signature threshold on the current testnet. For another chain, read `params.dual_sig_min_days` from `chain.info()`. When the threshold is nonzero, receipts at or above it require both signatures for issuance, transfer and redemption.

## Grant access and transfer ownership {#transfer}

1. The issuer calls `chain.grantPackage(issuer, pkg, buyer.address)` to produce a copy the buyer can open. Deliver this copy separately. Access to a delivered copy cannot be revoked.
2. The buyer calls `chain.openPackage(buyer, shared)` to decrypt and verify the contents against the on-chain commitment. The example prints the receipt ID and `WR-001`.
3. The current holder calls `signTransfer`, then submits the transaction. The buyer must already be registered. A transfer alone does not grant access to documents.
4. Once the buyer holds the receipt, the buyer signs with `signRedeem` and submits. A redeemed receipt cannot be transferred. If the holder or version changed before submission, fetch the receipt again before deciding how to proceed.

## Check the transactions {#check}

Save the following as `check.mjs` in the working directory of `demo.mjs` and run `node check.mjs`. This read-only check needs no passphrase.

```js
import { readFile } from "node:fs/promises";
import { connect, decodeTx } from "@eondeed/sdk";

const load = async name => JSON.parse(await readFile(name + ".json", "utf8"));
const chain = connect("https://rpc.eondeed.com", { chainId: "eondeed-testnet-1" });
await chain.info();
const { pkg } = await load("issue");
for (const step of ["issue", "transfer", "redeem"]) {
  const { raw } = await load(step);
  const tx = await chain.node.tx(decodeTx(raw).txid);
  console.log(step, tx.status, tx.height);
}
const asset = await chain.node.asset(pkg.asset_id);
const buyer = await load("buyer.key");
console.log(asset.id, asset.version, asset.status, asset.holder === buyer.address);
```

Each transaction should show `confirmed` and a height. The final line should end in `2 redeemed true`. Search the [explorer](https://explorer.eondeed.com/) for the receipt ID to cross-check each step. If the result differs, review [transaction recovery](./sdk.md#resume).
