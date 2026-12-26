---
title: Node JSON-RPC
slug: /rpc
description: Use NodeClient to call all 14 EonDeed JSON-RPC methods, inspect node and receipt state, submit signed transactions and handle errors.
---

Send a single JSON-RPC 2.0 object per `POST` request to `https://rpc.eondeed.com` with `Content-Type: application/json`. The node accepts request bodies up to 128 KiB. Use Node.js or your own backend because browser CORS preflights are unsupported. See [HTTP queries](./http.md) for search, paginated transaction lists and block subscriptions.

```bash
curl -fsS https://rpc.eondeed.com \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"chain_status"}'
```

A successful response contains the same `id` and a `result`. Check for `error` even with HTTP 200. Methods with parameters take a named object. Omit unknown fields. Addresses and IDs for transactions, blocks and receipts are 96 hexadecimal characters.

## Connection and blocks {#chain}

The [SDK](./sdk.md) provides eight dedicated `NodeClient` methods. Use `node.call(method, params)` for the other six. Save the JavaScript examples in order as `rpc.mjs` and run `node rpc.mjs` with Node.js 22. The examples only read data by default. Set `EONDEED_RPC` to use a [local node](./nodes.md).

| Method and parameters | SDK example | Response |
| --- | --- | --- |
| `chain_status`, no parameters | `node.status()` | `chain_id`, `genesis_hash`, `height`, `block_id`, `state_root`, time, mempool statistics and peer count. |
| `chain_params`, no parameters | `node.params()` | Chain ID, genesis hash, protocol `params` and the `validators` array. |
| `block_get`, optional `height` or `id`, optional boolean `raw` | `node.call("block_get", {height: 1})` | Block `id`, `header`, `txids`, byte counts and confirmation details when available. Set `raw: true` to include encoded block bytes. |

`block_get` defaults to the tip. Supplying both height and ID returns `-32602`. An unknown block returns `-32001`. Before signing, compare the chain ID and genesis hash with a trusted source. Applications can pass expected values as `chainId` and `genesisHash` to `connect`, then call `chain.info()` to check them.

```js
import { NodeClient } from "@eondeed/sdk";

const node = new NodeClient(process.env.EONDEED_RPC ?? "https://rpc.eondeed.com");
const status = await node.status();
const params = await node.params();
console.log(params.chain_id, params.genesis_hash, status.height);
if (status.height > 0) {
  const block = await node.call("block_get", { height: status.height });
  console.log(block.id, block.header.state_root);
}
```

**Version differences.** In [public source 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b/internal/rpc), `chain_params` includes the genesis hash. Older nodes can omit it. SDK 0.1.1’s `node.params()` then calls `chain_status`. Custom clients should [verify network identity](./networks.md#identity). The `commit` field in `block_get` summarizes confirmation of this block. `last_commit_bytes` measures the previous block’s certificate in this block.

## Accounts and state proofs {#accounts}

| Method and parameters | SDK example | Response |
| --- | --- | --- |
| `account_get`, required `address` | `node.account(address)` | Address, height, `balance`, `registered`, confirmed-state `nonce` and `pending_nonce` including queued transactions. |
| `account_keys`, required `address` | `node.accountKeys(address)` | Three registered public keys. The SDK checks the address and returns `mldsa44`, `slhdsa` and `mlkem768` byte arrays. Unregistered addresses return `-32001`. |
| `state_proof`, exactly one of `address` and `asset_id`, optional `height` | `node.call("state_proof", {address})` | The queried identifier, `height`, `state_root`, `value` and `proof`. An empty value can establish absence. |

A valid unused address returns an empty account. Proofs default to the tip. Supplying both identifiers or neither returns `-32602`. Independent verification requires checking the proof and comparing the root with a trusted block header at the same height. The example only reads the response. Set `EONDEED_ADDRESS` to override the first validator’s operator address.

```js
const address = process.env.EONDEED_ADDRESS ?? params.validators[0].operator;
const account = await node.account(address);
console.log(account.registered, account.balance, account.pending_nonce);
if (account.registered) {
  const keys = await node.accountKeys(address);
  console.log(keys.mldsa44.byteLength);
}
const proof = await node.call("state_proof", { address, height: account.height });
console.log(proof.height, proof.state_root);
```

Raw node JSON represents balances, fees and payment amounts as integer counts of the smallest unit. The SDK’s `node.account` and `node.tx` return these amounts as decimal strings. Use `BigInt` for calculations to preserve precision.

## Receipts and history {#assets}

| Method and parameters | SDK example | Response |
| --- | --- | --- |
| `asset_get`, required `id`, optional `height` | `node.asset(id)` | Issuer, holder, commitment, signature tier, status and version at the requested height. Defaults to the tip. A missing receipt returns `-32001`. |
| `asset_list`, required `holder`, optional `after` and `limit` | `node.assets(address, {limit: 10})` | Array of current holdings ordered by ascending receipt ID, including redeemed receipts. Pass the last `id` as the next exclusive `after` cursor. |
| `asset_history`, required `id`, optional `from` and `limit` | `node.call("asset_history", {id, from: 0})` | Steps in ascending version order, including `version`, `type`, `sender`, `txid`, `height`, `index` and `sig_algs`. The starting version is inclusive. Version 0 is issuance. |

Both list methods return arrays. Omitting `limit` or passing 0 allows up to 500 results. Values above 500 are capped and negative values return `-32602`. Continue after a full page. For history, set the next `from` to the last version plus one. An empty array means there were no matching results. The chain can advance between pages of holdings, so check each record’s `height`.

Set `EONDEED_ASSET` to select a receipt. Otherwise the example uses the account’s first holding and skips the detail calls if there are no holdings.

```js
const holdings = await node.assets(address, { limit: 10 });
const id = process.env.EONDEED_ASSET ?? holdings[0]?.id;
if (id) {
  const asset = await node.asset(id);
  const steps = await node.call("asset_history", { id, from: 0, limit: 10 });
  console.log(asset.status, asset.version, steps.length);
  if (steps.length) {
    const tx = await node.tx(steps[0].txid, true);
    console.log(tx.txid, tx.status, tx.height);
  }
}
```

For `WR-001`, `from=0, limit=2` returns versions 0 and 1. Use `from=2` for version 2. For buyer holdings, if page one ends with asset ID A, `after=A` starts strictly beyond A. If transfers occur between pages, verify the relevant assets again at the chosen height.

## Submit and retrieve transactions {#transactions}

| Method and parameters | SDK example | Response |
| --- | --- | --- |
| `tx_submit`, required `tx` containing the hex-encoded signed transaction | `node.submit(signedTx.raw)` | Returns `txid`. Initial acceptance may omit `status`. Submitting the same transaction again can return `pending` or `confirmed`. Rejection returns `-32000`. |
| `tx_get`, required `txid`, optional boolean `raw` | `node.tx(txid, true)` | Status, type, sender, fee, payload and signature algorithms. Confirmed transactions also include height and block ID. Set `raw: true` for the original bytes. Unknown transactions return `-32001`. |

Most applications can follow the [receipt workflow](./receipts.md) and use `chain.send` to wait for confirmation. For direct submission, the function below takes a signed transaction. It submits only when called. Save the signed bytes locally and resend the same bytes if the result is unknown.

```js
async function submitSigned(node, signedTx) {
  const accepted = await node.submit(signedTx.raw);
  return { txid: accepted.txid, status: accepted.status ?? "pending" };
}
```

## Consensus, peers and metrics {#diagnostics}

| Method and parameters | SDK example | Response |
| --- | --- | --- |
| `consensus_state`, no parameters | `node.call("consensus_state")` | Current consensus height, round, step, proposer and voting power. On a follower, `validator` is `null`. Returns `-32001` before consensus starts. |
| `net_info`, no parameters | `node.call("net_info")` | `node_id`, listening addresses in `listen` and remote nodes in `peers`. Inspect `connected` for active connections. Without P2P the ID and both lists are empty. |
| `node_metrics`, no parameters | `node.call("node_metrics")` | Uptime, CPU, disk, network bytes, signature checks and write statistics. Returns `-32001` when metrics are unavailable. |

Consensus height is the block currently being processed and can exceed `chain_status.height`. Cumulative process counters reset on restart.

```js
const consensus = await node.call("consensus_state");
const network = await node.call("net_info");
const metrics = await node.call("node_metrics");
console.log(consensus.height, consensus.step, consensus.validator);
console.log(network.peers.filter(p => p.connected).length, metrics.uptime_ms);
```

## All 14 raw requests {#wire}

Each line below is a separate POST body. Send only the line you need and use a fresh `id` each time. Replace `ADDRESS` with a registered 96-character address, `ASSET` and `TXID` with identifiers from the same network. Height 1 illustrates an early lookup. **`tx_submit` broadcasts a transaction.** Replace `SIGNED_HEX` with signed transaction bytes in hex only when ready to submit.

```text
{"jsonrpc":"2.0","id":1,"method":"chain_status"}
{"jsonrpc":"2.0","id":2,"method":"chain_params"}
{"jsonrpc":"2.0","id":3,"method":"block_get","params":{"height":1,"raw":false}}
{"jsonrpc":"2.0","id":4,"method":"account_get","params":{"address":"ADDRESS"}}
{"jsonrpc":"2.0","id":5,"method":"account_keys","params":{"address":"ADDRESS"}}
{"jsonrpc":"2.0","id":6,"method":"state_proof","params":{"asset_id":"ASSET","height":1}}
{"jsonrpc":"2.0","id":7,"method":"asset_get","params":{"id":"ASSET"}}
{"jsonrpc":"2.0","id":8,"method":"asset_list","params":{"holder":"ADDRESS","limit":10}}
{"jsonrpc":"2.0","id":9,"method":"asset_history","params":{"id":"ASSET","from":0,"limit":2}}
{"jsonrpc":"2.0","id":10,"method":"tx_submit","params":{"tx":"SIGNED_HEX"}}
{"jsonrpc":"2.0","id":11,"method":"tx_get","params":{"txid":"TXID","raw":true}}
{"jsonrpc":"2.0","id":12,"method":"consensus_state"}
{"jsonrpc":"2.0","id":13,"method":"net_info"}
{"jsonrpc":"2.0","id":14,"method":"node_metrics"}
```

Raw `account_keys` fields are `mldsa44`, `slhdsa_sha2_128s` and `mlkem768` in hex. The SDK converts them to byte arrays and checks the address. In `tx_get`, `txid` identifies the transaction body and `wid` includes the signatures. Use `inclusion_proof` with the transaction position and transaction root. A single-transaction block can have an empty path. See [historical verification](./audit.md).

## Errors {#errors}

```json
{"jsonrpc":"2.0","id":1,"error":{"code":-32001,"message":"未找到"}}
```

| JSON-RPC code | Meaning and response |
| --- | --- |
| `-32700` | Parse error. Check JSON syntax. |
| `-32600` | Invalid request. Verify that `jsonrpc` is `"2.0"` and the method name is present. |
| `-32601` | Unknown method. Check the name and node version. |
| `-32602` | Invalid parameters. Check field names, types and mutual exclusions. |
| `-32603` | Internal node error. Record the request ID and check again later. |
| `-32000` | Transaction rejected. Check balance, nonce, registration and signatures. |
| `-32001` | Resource missing or state unavailable. For transactions, check for a mempool removal. |
| `-32002` | Rate limited. Reduce concurrency and retry after a delay. The HTTP status may be 429. |

A node may reject non-POST requests with HTTP 405 and oversized requests with 413. The SDK exposes numeric error codes through `NodeError.rpcCode`. For connectivity failures or unreadable responses check for `network` in `EonDeedError.code`.

A `tx_get` error with code `-32001` may include `error.data.dropped`, `kind` and `final`. The SDK exposes these as `NodeError.dropped`. A single failed lookup cannot rule out later confirmation. With `chain.send`, check `TxError.canReplace` before signing a replacement. See the [TypeScript reference](./reference.md).

## When an outcome is final {#finality}

Consider requests 10 and 11. First acceptance can return just `{"jsonrpc":"2.0","id":10,"result":{"txid":"TXID"}}`. Treat this as pending and look up the same ID with request 11. On `confirmed`, retain the height, block ID and transaction position. HTTP 200, a pending response or a missing explorer record cannot authorize delivery.

On `-32001`, inspect `data.dropped`. This is the node’s local explanation for removal and can disappear after restart. Here `final` means **the original transaction can no longer be included**. Only boolean `true` establishes this. Treat an absent field as unresolved.

| `data.kind` | `final` | Meaning and next action |
|---|---|---|
| `failed` | absent or `false` | Local execution or funds check failed. Check the account and preceding transactions. Other nodes may retain it. |
| `evicted` | absent or `false` | Evicted locally. Back off and query the original ID. Resubmit identical bytes if needed. |
| `replaced` | `true` | A different transaction consumed the nonce. Reconcile the actual transaction to prevent double payment. |
| `obsolete` | `true` | Receipt state changed. Recheck the holder, version and authorization. |

The SDK maps these fields to `NodeError.dropped`. If `chain.send` or `chain.wait` throws `TxError`, inspect `canReplace`. Consider signing again only when true and the business request is still outstanding. After rate limiting, silence, a wrong reply ID or missing removal details, look up the original ID first. Check the network before resending identical bytes. See [SDK restart handling](./sdk.md#resume).
