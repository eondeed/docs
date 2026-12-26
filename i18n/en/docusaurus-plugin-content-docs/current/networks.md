---
title: Networks and versions
slug: /networks
---

Two labs can both use receipt number `WR-001`. Identify the network before signing. When resuming, check a previously recorded block as well. Addresses, receipt numbers and chain IDs can each recur in another lab.

## Choose a network {#choose}

| Environment | How to connect | Target block interval |
|---|---|---|
| Local lab | Generate a genesis file and test accounts. Follow the [validator and follower lab](./nodes.md). | The public code defaults to `2,000 ms`. The lab specifies `1,000 ms`. |
| Hosted testnet | Expect `eondeed-testnet-1`. Read at `https://api.eondeed.com/api/v1` and submit to `https://rpc.eondeed.com`. | The demo configuration targets `10,000 ms`. Read the actual parameter when connecting. |
| Partner network | Obtain its version, genesis file, trusted block, RPC and access requirements from its operator. | Use that network’s genesis parameters. |

These are configuration targets. Verify availability, observed intervals, gateway quotas, the genesis hash and service versions on the target network. Start with a [read-only query](./quickstart.md#query). Use test coins and fictional records for the demo.

## Check identity before signing {#identity}

1. Obtain the chain ID and genesis hash from the operator. For a local network, use the values recorded at creation. Two URLs behind one gateway may share a source.
2. Use `curl` and `jq` to read `chain_params` and `chain_status`. Compare both identifiers with the saved values and record the block target and dual-signature threshold.
3. Select a confirmed height with an independently supplied block ID and state root. Set `H` to that height and compare like for like. Without a trusted reference you only have the node’s report.
4. Check node and query service builds, HTTP paths and SDK version. If the identity or a known block differs, suspend signing, resubmission and reconciliation. Follow the [reset procedure](./recovery.md#reset).

```bash
RPC=https://rpc.eondeed.com
H=1
curl -fsS -H 'Content-Type: application/json' "$RPC" \
  -d '{"jsonrpc":"2.0","id":1,"method":"chain_params"}' |
  jq -e '.result | select(.chain_id) |
    {chain_id, genesis_hash, interval: .params.block_interval_ms, threshold: .params.dual_sig_min_days}'
curl -fsS -H 'Content-Type: application/json' "$RPC" \
  -d '{"jsonrpc":"2.0","id":3,"method":"chain_status"}' |
  jq -e '.result | select(.chain_id and .genesis_hash) | {chain_id, genesis_hash, height}'
curl -fsS -H 'Content-Type: application/json' "$RPC" \
  -d "$(jq -nc --argjson h "$H" '{jsonrpc:"2.0",id:2,method:"block_get",params:{height:$h}}')" |
  jq -e '.result | select(.id) | {id, height:.header.height, root:.header.state_root}'
```

Pass both `chainId` and `genesisHash` to `connect`. Call `info()` to perform the check. Transaction format v1 signs the chain ID and omits the genesis hash. Use a distinct chain ID, accounts and working directory for each lab. Never submit old transaction bytes to a reset network.

**Hosted observation, 2026-12-26 UTC.** `chain_params` returned `eondeed-testnet-1`, a `10000` ms target and a `3650` day threshold. It omitted `genesis_hash`. The hash in `chain_status` matched HTTP `/summary`. Both belong to the same service. This observation cannot establish uptime or actual block speed.

When `chain_params` omits the hash, SDK 0.1.1’s `NodeClient.params()` retrieves it from `chain_status`. A custom client should also compare chain IDs and any hashes returned across both calls. If you pin a trusted hash, stop when it is unavailable or different.

## Read the version numbers {#versions}

| Marker | What it identifies |
|---|---|
| [Public source 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b) | Reference for CLI, node and query service behavior in these guides. Protocol specification v1.1 identifies the document revision. |
| `JSON-RPC 2.0`, `/api/v1` | The request envelope and HTTP route prefix. Neither identifies the deployed commit. |
| `@eondeed/sdk@0.1.1` | The npm package pinned for the [type reference](./reference.md). Development branches and servers may expose additional fields. |

Save network identity, tool version, transaction ID, confirmation height, block ID and check time for reconciliation. After an index rebuild, discard old pagination cursors, compare a block at the same height and [backfill](./http.md#stream) from the last verified height. The index’s `epoch` alone cannot establish network identity.

## Rate limits and outages {#limits}

The public node implementation defaults to 2,000 RPC requests per source address per second and a 128 KiB body limit. A shared gateway may impose tighter limits. Check the actual response and operator notices. Browsers also have [cross-origin constraints](./faq.md#cors).

On HTTP 429 or RPC `-32002`, reduce concurrency and increase the delay between attempts. Retry reads later. If submission has an unclear outcome, retain the signed bytes and [look up the transaction ID](./rpc.md#finality). Repeat the identity and block checks before switching nodes.
