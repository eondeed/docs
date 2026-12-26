---
title: 节点 JSON-RPC
slug: /rpc
description: 通过 NodeClient 调用恒契链的 14 个 JSON-RPC 方法，查询节点和仓单状态，提交已签名交易并处理错误。
---

向测试网节点 `https://rpc.eondeed.com` 发送 `POST` 请求，使用 `Content-Type: application/json`。每次发送一个 JSON-RPC 2.0 请求对象。节点请求体上限为 128 KiB。浏览器跨域预检不受支持，请从 Node.js 或自己的服务端调用。按地址搜索、分页浏览交易或订阅新区块请看 [HTTP 查询](./http.md)。

```bash
curl -fsS https://rpc.eondeed.com \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"chain_status"}'
```

成功响应包含相同的 `id` 和 `result`。即便 HTTP 状态为 200，也要检查响应是否包含 `error`。有参数的方法使用命名参数对象，避免传入未定义字段。地址、交易 ID、区块 ID 和仓单 ID 都是 96 位十六进制字符串。

## 连接与区块 {#chain}

[SDK](./sdk.md) 的 `NodeClient` 提供 8 个专用方法，另外 6 个通过 `node.call(method, params)` 调用。下方 JavaScript 可按顺序保存为 `rpc.mjs`，用 Node.js 22 执行 `node rpc.mjs`。示例默认只读，`EONDEED_RPC` 可指定[自建节点](./nodes.md)地址。

| 方法与参数 | SDK 调用示例 | 返回值 |
| --- | --- | --- |
| `chain_status`，无参数 | `node.status()` | `chain_id`、`genesis_hash`、`height`、`block_id`、`state_root`、时间、交易池和对端数量。 |
| `chain_params`，无参数 | `node.params()` | 链 ID、创世哈希、协议参数 `params` 和验证者数组 `validators`。 |
| `block_get`，可选 `height` 或 `id`、可选布尔值 `raw` | `node.call("block_get", {height: 1})` | 区块 `id`、`header`、`txids`、字节数和可用的确认信息。传 `raw: true` 可取区块原始字节。 |

`block_get` 省略高度和 ID 时取链头，两者同时提供会返回 `-32602`，未知区块返回 `-32001`。签名前请将链 ID 和创世哈希与可信来源核对。应用可在 `connect` 时传入期望的 `chainId`、`genesisHash`，再调用 `chain.info()` 核对。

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

**节点版本差异。** [公开实现 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b/internal/rpc) 的 `chain_params` 含创世哈希。旧节点可能省略该字段。SDK 0.1.1 的 `node.params()` 会再取 `chain_status`。独立客户端须自行[核对网络](./networks.md#identity)。`block_get.commit` 是当前区块确认信息的摘要，`last_commit_bytes` 是块中上一块证书的字节数。

## 账户与状态证明 {#accounts}

| 方法与参数 | SDK 调用示例 | 返回值 |
| --- | --- | --- |
| `account_get`，必填 `address` | `node.account(address)` | 账户地址、查询高度、`balance`、`registered`、已确认状态的 `nonce` 和计入交易池的 `pending_nonce`。 |
| `account_keys`，必填 `address` | `node.accountKeys(address)` | 返回三把登记公钥。SDK 核对地址后给出 `mldsa44`、`slhdsa`、`mlkem768` 字节数组。未登记返回 `-32001`。 |
| `state_proof`，`address` 与 `asset_id` 二选一，可选 `height` | `node.call("state_proof", {address})` | 返回查询对象、`height`、`state_root`、`value` 和 `proof`。空值可表示该记录不存在。 |

合法但未使用的地址可查到空账户。证明默认取链头，同时指定或同时省略两种对象会返回 `-32602`。独立验证时须将状态根与同高度可信区块头比对，并校验证明。此例只读取结果。可设置 `EONDEED_ADDRESS`，未设置时使用第一个验证者的出块奖励账户。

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

节点原始 JSON 中的余额、手续费和转账金额为最小单位整数。SDK 的 `node.account` 和 `node.tx` 会将这些金额转成十进制字符串。用 `BigInt` 计算，避免大额数据丢失精度。

## 仓单与历史 {#assets}

| 方法与参数 | SDK 调用示例 | 返回值 |
| --- | --- | --- |
| `asset_get`，必填 `id`，可选 `height` | `node.asset(id)` | 指定高度的发行人、持有人、承诺、签名等级、状态和版本。默认取链头，仓单不存在返回 `-32001`。 |
| `asset_list`，必填 `holder`，可选 `after`、`limit` | `node.assets(address, {limit: 10})` | 按仓单 ID 升序返回当前持有的仓单数组，包含已核销的仓单。将末项 `id` 作为下一页 `after`，不包含该项。 |
| `asset_history`，必填 `id`，可选 `from`、`limit` | `node.call("asset_history", {id, from: 0})` | 按版本升序返回 `version`、`type`、`sender`、`txid`、`height`、`index`、`sig_algs` 等。起点包含 `from`，版本 0 为签发。 |

两个列表都直接返回数组。省略 `limit` 或传 0 时最多返回 500 项，大于 500 按 500 处理，负数返回 `-32602`。满页时可继续查询。历史记录下一页从末项版本号加 1 开始。空数组表示本次没有匹配记录。持仓分页期间链头可能前进，留意每项的 `height`。

设置 `EONDEED_ASSET` 可查询指定仓单。未设置时示例读取账户的第一张仓单，账户没有仓单就跳过详情。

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

例如查询 `WR-001` 的三步历史，`from=0, limit=2` 应返回版本 0 和 1。再给 `from=2` 取得版本 2。列出买方持仓时，若第一页最后一个资产 ID 是 A，则 `after=A` 从严格大于 A 的第一个 ID 开始。分页中途发生转让时，应按具体资产和高度重新核对。

## 提交与查询交易 {#transactions}

| 方法与参数 | SDK 调用示例 | 返回值 |
| --- | --- | --- |
| `tx_submit`，必填 `tx`，值为已签名交易的十六进制编码 | `node.submit(signedTx.raw)` | 返回 `txid`。首次接收时可能省略 `status`。重复提交同一笔时可返回 `pending` 或 `confirmed`。节点拒绝时返回 `-32000`。 |
| `tx_get`，必填 `txid`，可选布尔值 `raw` | `node.tx(txid, true)` | 交易状态、类型、发送者、手续费、载荷和签名算法。确认后附高度、区块 ID 等，`raw: true` 时附原始交易。找不到交易时返回 `-32001`。 |

大多数应用可按[仓单流程](./receipts.md)先签名再用 `chain.send` 等待确认。直接提交时，下面的函数接收已签名交易，只有调用函数时才会发送。把原始交易保存在本地，提交结果未知时原样重发。

```js
async function submitSigned(node, signedTx) {
  const accepted = await node.submit(signedTx.raw);
  return { txid: accepted.txid, status: accepted.status ?? "pending" };
}
```

## 共识、对端与运行指标 {#diagnostics}

| 方法与参数 | SDK 调用示例 | 返回值 |
| --- | --- | --- |
| `consensus_state`，无参数 | `node.call("consensus_state")` | 当前共识高度、轮次、阶段、提议者和投票权。跟随节点的 `validator` 为 `null`。共识未启动时返回 `-32001`。 |
| `net_info`，无参数 | `node.call("net_info")` | `node_id`、监听地址 `listen` 和对端 `peers`。按 `connected` 判断当前连接。未启用 P2P 时 ID 为空，地址与对端列表为空。 |
| `node_metrics`，无参数 | `node.call("node_metrics")` | 运行时间、CPU、磁盘、网络字节、验签和写入等指标。不提供指标时返回 `-32001`。 |

共识高度表示正在处理的区块，可能比 `chain_status.height` 高。进程重启后，累计运行指标重新计数。

```js
const consensus = await node.call("consensus_state");
const network = await node.call("net_info");
const metrics = await node.call("node_metrics");
console.log(consensus.height, consensus.step, consensus.validator);
console.log(network.peers.filter(p => p.connected).length, metrics.uptime_ms);
```

## 14 个原始请求 {#wire}

以下每行是一份独立的 POST 请求体。只发送需要的一行，逐次使用不同的 `id`。把 `ADDRESS` 换成已登记的 96 位地址，`ASSET`、`TXID` 换成同一网络的资产和交易 ID。高度 1 用来示范早期查询。`tx_submit` **会发交易**，仅在演练需要时将 `SIGNED_HEX` 替换为完整签名原文。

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

`account_keys` 的原始字段为 `mldsa44`、`slhdsa_sha2_128s`、`mlkem768`，均为十六进制字符串。SDK 转为字节数组并校对地址。`tx_get` 的 `txid` 标识交易正文，`wid` 包含签名。`inclusion_proof` 配合块内位置和交易根使用，单笔交易的证明路径可为空。见[历史核验](./audit.md)。

## 错误处理 {#errors}

```json
{"jsonrpc":"2.0","id":1,"error":{"code":-32001,"message":"未找到"}}
```

| JSON-RPC 错误码 | 含义与处理 |
| --- | --- |
| `-32700` | 请求体无法解析，检查 JSON。 |
| `-32600` | 请求格式错误。检查 `jsonrpc` 是否为 `"2.0"`，以及方法名是否为空。 |
| `-32601` | 未知方法。核对名称和节点版本。 |
| `-32602` | 参数错误。检查字段、类型及互斥条件。 |
| `-32603` | 节点内部错误。记录请求 ID，稍后查询。 |
| `-32000` | 交易被拒绝。检查余额、Nonce、登记状态和签名。 |
| `-32001` | 未找到记录或当前状态不可用。查询交易时还需检查是否被移出交易池。 |
| `-32002` | 请求过于频繁。降低并发并延迟重试，可能同时收到 HTTP 429。 |

节点可能用 HTTP 405 拒绝非 POST 请求，用 413 拒绝超出大小限制的请求。SDK 的 `NodeError.rpcCode` 保存节点返回的数字错误码。连接失败或响应无法解析时检查 `EonDeedError.code` 中的 `network`。

`tx_get` 的 `-32001` 可能附带 `error.data.dropped`、`kind` 和 `final`。SDK 将它们映射到 `NodeError.dropped`。单次查不到交易不足以判定它不会生效。使用 `chain.send` 时根据 `TxError.canReplace` 决定能否重新签名。详见 [TypeScript 参考](./reference.md)。

## 交易何时有定论 {#finality}

以原始请求 10 和 11 为例。首次收单可能只返回 `{"jsonrpc":"2.0","id":10,"result":{"txid":"TXID"}}`。这时按待确认处理，改用请求 11 查同一个 ID。`confirmed` 时保留高度、区块 ID 和块内位置。不要只凭 HTTP 200、一次 `pending` 或浏览器暂时查不到就触发交货。

若返回 `-32001`，先看有无 `data.dropped`。它是节点记录的移出原因，重启后可能消失。下表中的 `final` 指**原交易确定不能再上链**。只认布尔值 `true`，缺省按未定处理。

| `data.kind` | `final` | 含义与下一步 |
|---|---|---|
| `failed` | 缺省或 `false` | 本节点执行不通过或余额不足。查账户与上游交易，其他节点仍可能保留。 |
| `evicted` | 缺省或 `false` | 被挤出本地交易池。退避后查原 ID，必要时重发同一原文。 |
| `replaced` | `true` | 已有另一笔交易用掉同一序号。先对账实际成交的交易，避免重复付款。 |
| `obsolete` | `true` | 仓单状态已经变化。重新确认持有人、版本和操作授权。 |

SDK 将上述字段放入 `NodeError.dropped`。`chain.send` 或 `chain.wait` 抛出 `TxError` 时，看 `canReplace`。只有它为真且业务目的仍未完成，才考虑另签。限流、无响应、答复 ID 不符或缺少移出详情时，先查原 ID。校对网络后，如需重发，使用原文。见 [SDK 重启示例](./sdk.md#resume)。
