---
title: Quick start
slug: /quickstart
---

EonDeed tracks the issuance, ownership and redemption of warehouse receipts. Start with a read-only query, then choose the wallet or the SDK. **You can read blocks without an account or test coins.**

## Read the current height {#query}

Use Node.js 22 or later. Install the [SDK release](https://github.com/eondeed/sdk/releases/tag/v0.1.1) in a new directory.

```bash
mkdir eondeed-lab
cd eondeed-lab
npm init -y
npm install https://github.com/eondeed/sdk/releases/download/v0.1.1/eondeed-sdk-0.1.1.tgz
```

Save this as `query.mjs` and run `node query.mjs`.

```js
import { createHttpApi } from "@eondeed/sdk";

const api = createHttpApi("https://api.eondeed.com");
const { chain_id, height, indexed, totals } = await api.summary();
console.log({ chain_id, height, indexed, transactions: totals.txs });
```

Look for `eondeed-testnet-1` in `chain_id`. Compare the height with the [block explorer](https://explorer.eondeed.com/). The node reports its latest block in `height`. The explorer has processed blocks through `indexed`. New records may be missing while the index catches up.

## Try the desktop wallet {#wallet}

1. [Download the wallet](https://www.eondeed.com/#download), create a test account and back up the encrypted key file and passphrase.
2. Select **Receive** and copy all 96 hexadecimal characters of your address. Paste the address into the [faucet](https://www.eondeed.com/faucet) to request test coins.
3. Wait for a block height. Look up the transaction ID in the explorer to verify funding. Register the account once in the wallet.
4. Issue a receipt to yourself with fictional data. Keep a separate copy of the document package and look up the receipt ID in the explorer.

Test coins have no monetary value. Avoid real customer data. The faucet only needs your address. Never paste a private key or passphrase.

## Choose an interface {#endpoints}

| Task | Endpoint | Next step |
|---|---|---|
| Read blocks, accounts and receipts | `https://api.eondeed.com/api/v1` | [HTTP queries](./http.md) |
| Inspect a node or submit signed transactions | `https://rpc.eondeed.com` | [SDK guide](./sdk.md) · [JSON-RPC](./rpc.md) |
| Run a node and verify blocks | Requires separate P2P peer details | [Run a node](./nodes.md) |

The SDK adds `/api/v1` in `createHttpApi`. See [browser access](./faq.md#cors) if a cross-origin request fails.
