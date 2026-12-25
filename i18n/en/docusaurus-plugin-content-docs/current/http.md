---
title: HTTP queries and block subscriptions
slug: /http
description: Read blocks, transactions, accounts and receipts from the explorer API. Page through results, subscribe to new blocks and handle index resets.
---

The testnet query service uses `https://api.eondeed.com/api/v1`. The paths below are relative to that URL and use `GET`. Pass only the origin to the [SDK](./sdk.md) function `createHttpApi`, which appends `/api/v1`. To submit transactions, use [node JSON-RPC](./rpc.md).

```bash
curl -fsS 'https://api.eondeed.com/api/v1/blocks?limit=5'
```

Browser requests to the public API are restricted to the EonDeed website and explorer origins. The documentation site and third-party apps need a backend proxy for browser access. After installing the SDK, save the first three JavaScript snippets in order as `query.mjs` and run `node query.mjs` with Node.js 22. Set `EONDEED_API` to use your own query service.

## Blocks and pagination {#blocks}

| Path | SDK example | Parameters and response |
| --- | --- | --- |
| `/summary` | `api.summary()` | No arguments. Returns the chain ID, genesis hash, node `height`, index height `indexed`, `epoch`, `totals` and network statistics. Check `sync_error` for sync failures. |
| `/blocks` | `api.blocks({limit: 5})` | Optional `before` and `limit`. Returns blocks in descending height order, the indexed height and an optional cursor. |
| `/blocks/{ref}` | `api.block(1)` | `ref` is a block height or full block ID. Returns `id`, `header`, transaction IDs, confirmation details and transaction summaries. |

`/blocks`, `/txs` and `/assets` return an `items` array. Omit `before` on the first request. Keep all filters and pass the exact `next_before` value as `before` on the next request. Stop when the cursor is absent. Cursors are nonnegative integers representing a block height, transaction sequence or receipt sequence. The default page size is 25. Use a positive integer for `limit`. Values above 200 are capped at 200.

```js
import { createHttpApi } from "@eondeed/sdk";

const api = createHttpApi(process.env.EONDEED_API ?? "https://api.eondeed.com");
const { height, indexed, sync_error } = await api.summary();
console.log({ height, indexed, sync_error });

const first = await api.blocks({ limit: 5 });
if (first.next_before !== undefined) {
  const second = await api.blocks({ limit: 5, before: first.next_before });
  console.log(second.items.map(b => b.height));
}
if (first.items.length) {
  const block = await api.block(first.items[0].height);
  console.log(block.id, block.header.state_root);
}
```

When `summary.indexed` is below `summary.height`, the latest blocks may be missing from lists. On a block detail response, `indexed` is a boolean. If false, transaction summaries may be empty. Invalid height, ID or pagination formats return 400. Missing blocks return 404.

## Transactions and accounts {#transactions}

| Path | SDK example | Parameters and response |
| --- | --- | --- |
| `/txs` | `api.txs({type: "PAY", limit: 1})` | Supports pagination and optional filters by related address `addr` and transaction `type`. Returns transaction summaries, newest first. |
| `/txs/{id}` | `api.tx(id, true)` | Full transaction ID. Use `raw=1` to include raw transaction bytes. Returns `status`, `sender`, `fee` and `payload`, plus `height` and `block_id` after confirmation. |
| `/accounts/{addr}` | `api.account(addr)` | Full address. Returns `balance`, `registered`, `nonce`, `pending_nonce` and holding counts. The `keys` field contains public key lengths for registered accounts and is otherwise `null`. |
| `/accounts/{addr}/proof` | `api.accountProof(addr, height)` | Full address and optional height, defaulting to the chain tip. Returns `proof`, `exists` and `verified` for the account. |

Transaction types are `REGISTER`, `PAY`, `ISSUE`, `TRANSFER` and `REDEEM`. Status is `pending` or `confirmed`. Before confirmation or indexing, `time_ms` can be 0. Balances, transaction fees and payment amounts are decimal strings in the smallest unit. One RWC equals 1,000,000 units.

Addresses and full block, transaction and receipt IDs are 96 hexadecimal characters. Malformed values return 400. An unknown transaction returns 404. A valid unused address returns an empty account.

## Receipts and state proofs {#receipts}

| Path | SDK example | Parameters and response |
| --- | --- | --- |
| `/assets` | `api.assets({status: "active"})` | Supports pagination and any combination of `issuer`, `holder`, `status` and `tier`. Returns `items` in descending issue order and the matching `total`. |
| `/assets/{id}` | `api.asset(id, height)` | Receipt ID and optional height. Returns `holder`, `version`, `status`, `commitment`, `indexed` and the history in `steps`. |
| `/assets/{id}/proof` | `api.assetProof(id, height)` | Receipt ID and optional height. Returns `proof`, `exists` and `verified` for the receipt. |

Use `active` or `redeemed` for `status`, and `single` or `dual` for `tier`. Height defaults to the tip. When requesting a historical receipt, `steps` still comes from the current index and may include later transactions. Malformed addresses, IDs or heights return 400. Receipt detail returns 404 if the receipt did not exist at the requested height.

Both proof endpoints use `exists` to indicate whether the record exists at that height. The `verified` flag reports whether the service checked the proof against the returned state root. A valid proof can establish absence. For independent verification, obtain the state root from a trusted block header at the same height.

```js
const [payment] = (await api.txs({ type: "PAY", limit: 1 })).items;
if (payment) {
  const tx = await api.tx(payment.txid, true);
  const account = await api.account(tx.sender);
  const proof = await api.accountProof(tx.sender, account.height);
  console.log(tx.status, account.balance, proof.exists, proof.verified);
}

const [row] = (await api.assets({ status: "active", limit: 1 })).items;
if (row) {
  const asset = await api.asset(row.id);
  const proof = await api.assetProof(row.id, asset.height);
  console.log(asset.holder, asset.version, proof.verified);
}
```

## Network and search {#network}

| Path | SDK example | Parameters and response |
| --- | --- | --- |
| `/validators` | `api.validators()` | No arguments. Returns validator `items`, `total_power` and the number of indexed `blocks`. Each row includes proposal and signature counts. |
| `/nodes` | `api.nodes()` | No arguments. Check `ok` and `error` for each entry in `items`. Status, consensus, network and metrics fields can be `null` when unavailable. |
| `/params` | `api.params()` | No arguments. Returns `chain_id`, `genesis_hash`, protocol parameters and validators. May return 503 during initial sync. |
| `/search` | `api.search("1")` | `q` accepts a block height, full ID, address or hexadecimal prefix of four or more characters. Existing heights take precedence. Read `kind` and `ref` for a unique hit. Otherwise inspect `matches`, capped at five per category. |
| `/stats/series` | `api.series(10)` | Optional positive integer `limit`, default 120 and maximum 1,000. Returns recent blocks in ascending height order. Invalid limits return 400. |

No search hits produce an empty `matches` array. An unmatched full hash can resolve to an address, so a search result alone cannot establish that the account is registered.

```js
const params = await api.params();
const validators = await api.validators();
const nodes = await api.nodes();
const hit = await api.search("1");
const recent = await api.series(10);
console.log(params.chain_id, validators.total_power);
console.log(nodes.items.filter(n => n.ok).length, hit.kind, hit.ref);
console.log((recent.items ?? []).map(b => b.height));
```

## Subscribe to blocks {#stream}

`GET /stream` takes no parameters and returns `text/event-stream`. The SDK’s `api.subscribe(handlers)` requires `EventSource` and returns an unsubscribe function. Save this standalone example as `events.mjs`. On Node.js 22 builds that support the experimental flag, run `node --experimental-eventsource events.mjs`.

```js
import { createHttpApi } from "@eondeed/sdk";

const api = createHttpApi(process.env.EONDEED_API ?? "https://api.eondeed.com");
const stop = api.subscribe({
  onStatus: online => console.log({ online }),
  onBlock: block => console.log(block.height, block.id),
  onReset: () => {
    api.summary().then(s => console.log(s.epoch, s.indexed)).catch(console.error);
  }
});
setTimeout(stop, 30_000);
```

| Event | Data and handling |
| --- | --- |
| `hello` | The initial connection and each reconnection return `epoch` and `indexed`. The SDK calls `onStatus(true)` and additionally calls `onReset()` after a reconnect. |
| `block` | The SDK passes a newly indexed block summary to `onBlock`. Fetch missing blocks if heights skip. |
| `reset` | The raw event contains `chain_id` and `epoch`. When the SDK calls `onReset()`, discard old cursors and reload data. |

A heartbeat comment arrives every 15 seconds. Connection errors trigger `onStatus(false)`. Events can be lost, so check the indexed height and fetch any missing data after reconnecting.

## Errors {#errors}

For ordinary queries inspect `ApiError.status` and `code`. A typical HTTP error body looks like this.

```json
{"error":{"code":"not_found","message":"未找到"}}
```

| Status | Code | Action |
| --- | --- | --- |
| 0 | `offline` | The SDK received no HTTP response. Check connectivity and browser CORS rules. |
| 400 | `bad_request` | Check address, ID, cursor, height and limit formats. |
| 404 | `not_found` | Check the resource, requested height and path. |
| 429 | `http_error` or a gateway code | Reduce concurrency and retry after a delay. |
| 500 | `no_stream` | The connection cannot stream. Check SSE support in your proxy. |
| 502 | `node_unreachable`, `node_error` | The node was unreachable or returned an error. Retry later. |
| 503 | `not_synced` | The query service has not yet retrieved chain parameters. |

When a gateway provides no structured error code, the SDK falls back to `http_error`. See the [TypeScript reference](./reference.md) for field definitions.
