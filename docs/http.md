---
title: HTTP 查询与区块订阅
slug: /http
description: 通过浏览器查询服务读取区块、交易、账户和仓单，使用游标分页，订阅新区块并处理索引重置。
---

测试网查询服务的根地址为 `https://api.eondeed.com/api/v1`。下表列出相对路径，全部使用 `GET`。调用 [SDK](./sdk.md) 的 `createHttpApi` 时只传域名和协议，SDK 会追加 `/api/v1`。提交交易请使用[节点 JSON-RPC](./rpc.md)。

```bash
curl -fsS 'https://api.eondeed.com/api/v1/blocks?limit=5'
```

公开接口的浏览器跨域访问仅限官网和区块浏览器。文档站和第三方网页可将请求交给自己的服务端代理。下方示例在安装 SDK 后用 Node.js 22 运行，前三段 JavaScript 可以按顺序保存为 `query.mjs`，执行 `node query.mjs`。可用环境变量 `EONDEED_API` 指向自己的查询服务。

## 区块与分页 {#blocks}

| 路径 | SDK 调用 | 参数与返回值 |
| --- | --- | --- |
| `/summary` | `api.summary()` | 无参数。返回链 ID、创世哈希、节点高度 `height`、索引高度 `indexed`、`epoch`、`totals` 和统计指标。同步异常见 `sync_error`。 |
| `/blocks` | `api.blocks({limit: 5})` | 可传 `before`、`limit`。按高度从高到低返回区块列表、索引高度及可选游标。 |
| `/blocks/{ref}` | `api.block(1)` | `ref` 为区块高度或完整区块 ID。返回 `id`、区块头 `header`、交易 ID 列表、确认信息和交易摘要。 |

`/blocks`、`/txs` 和 `/assets` 都返回 `items`。首请求省略 `before`。下一页沿用筛选条件，把响应中的 `next_before` 原样传给 `before`，不要自行减一。响应里没有游标时结束。游标为非负整数，区块使用高度，交易和仓单使用各自的序号。每页默认 25 条，`limit` 必须为正整数，超过 200 会按 200 处理。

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

`summary.indexed` 小于 `summary.height` 时，列表可能还没有最新区块。区块详情的 `indexed` 是布尔值，为 `false` 时，交易摘要可能为空。无效的高度、ID 或分页参数会返回 400，找不到区块时返回 404。

## 交易与账户 {#transactions}

| 路径 | SDK 调用 | 参数与返回值 |
| --- | --- | --- |
| `/txs` | `api.txs({type: "PAY", limit: 1})` | 除分页参数外，可按关联地址 `addr` 和交易类型 `type` 筛选。按从新到旧返回交易摘要。 |
| `/txs/{id}` | `api.tx(id, true)` | 完整交易 ID。可加 `raw=1` 获取原始交易。返回 `status`、`sender`、`fee`、`payload` 等，确认后有 `height` 和 `block_id`。 |
| `/accounts/{addr}` | `api.account(addr)` | 完整地址。返回 `balance`、`registered`、`nonce`、`pending_nonce` 和持有数量。未登记时 `keys` 为 `null`，已登记时只显示公钥长度。 |
| `/accounts/{addr}/proof` | `api.accountProof(addr, height)` | 完整地址和可选高度，默认链头。返回账户的 `proof`、`exists` 和 `verified`。 |

交易类型为 `REGISTER`、`PAY`、`ISSUE`、`TRANSFER`、`REDEEM`。状态为 `pending` 或 `confirmed`。等待确认或等待索引时，`time_ms` 可能为 0。余额、交易费和转账金额使用最小单位的十进制字符串，1 RWC 等于 1,000,000 个最小单位。

地址和区块、交易、仓单的完整 ID 均为 96 位十六进制字符串。格式错误返回 400，找不到交易返回 404。格式合法但未使用的地址会返回空账户。

## 仓单与状态证明 {#receipts}

| 路径 | SDK 调用 | 参数与返回值 |
| --- | --- | --- |
| `/assets` | `api.assets({status: "active"})` | 除分页参数外，可按 `issuer`、`holder`、`status`、`tier` 组合筛选。返回按签发时间从新到旧排列的 `items` 和匹配总数 `total`。 |
| `/assets/{id}` | `api.asset(id, height)` | 仓单 ID 和可选高度。返回 `holder`、`version`、`status`、`commitment`、`indexed` 和流转记录 `steps`。 |
| `/assets/{id}/proof` | `api.assetProof(id, height)` | 仓单 ID 和可选高度。返回仓单的 `proof`、`exists` 和 `verified`。 |

`status` 可用 `active`、`redeemed`，`tier` 可用 `single`、`dual`。省略高度时读取链头。在[公开查询服务源码 9a7ff1b](https://github.com/eondeed/eondeed/blob/9a7ff1b/internal/scan/api.go) 中，历史 `steps` 和最近变更只统计到查询高度。较早的服务可能混入后续步骤。无效的地址、ID 或高度格式返回 400，目标高度没有该仓单时详情返回 404。

两种证明接口都用 `exists` 表示该高度有无记录，用 `verified` 表示服务端检查证明是否与返回的状态根相符。即使记录不存在，也可能获得有效证明。需要独立核验时，请从可信区块头获取同高度状态根。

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

## 网络和搜索 {#network}

| 路径 | SDK 调用 | 参数与返回值 |
| --- | --- | --- |
| `/validators` | `api.validators()` | 无参数。返回验证者 `items`、总投票权 `total_power` 和已索引区块数 `blocks`。每项含出块与签名计数。 |
| `/nodes` | `api.nodes()` | 无参数。返回 `items`，逐项检查 `ok` 和 `error`。无法读取的状态、共识、网络或指标字段可能为 `null`。 |
| `/params` | `api.params()` | 无参数。返回 `chain_id`、`genesis_hash`、协议参数和验证者集合。初次同步尚未完成时可能返回 503。 |
| `/search` | `api.search("1")` | `q` 可用区块高度、完整 ID、地址或至少四位的十六进制前缀。已存在的高度优先。唯一结果使用 `kind`、`ref`，否则检查 `matches`，每类至多五项。 |
| `/stats/series` | `api.series(10)` | 可选 `limit`，默认 120，最多 1,000。返回最近区块，按高度从低到高。非正整数会返回 400。 |

搜索无结果时 `matches` 为空。未匹配区块、交易或仓单的完整哈希可被识别为地址，不能用搜索结果判断账户是否登记。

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

## 核对三次历史快照 {#snapshots}

`indexed` 在不同接口含义不同。请直接检查实际响应。SDK 0.1.1 的 `AccountDetail` 类型未声明账户的 `indexed` 字段。线上服务构建版本需另行确认。

| 所在响应 | 类型 | 解释 |
|---|---|---|
| `/summary` | 整数 | 索引处理到的区块高度。`height` 是节点高度。 |
| `/accounts/{addr}` | 布尔值，依版本而定 | 余额与已确认序号来自节点。仅在 `indexed: true` 时将 `held`、`issued`、`tx_count` 作为对应高度的统计。缺省或为假时标注同步状况待核。 |
| `/assets/{id}` | 布尔值 | 索引能否提供与这版仓单匹配的路线。对不齐时 `steps` 为空，时间和更新高度可为 0。 |
| `/blocks/{ref}` | 布尔值 | 该区块是否已有匹配的交易摘要。 |

在 [SDK 示例](./sdk.md#accounts)目录，将以下程序另存为 `snapshots.mjs`，运行 `node snapshots.mjs`。脚本以三笔已确认交易的实际高度为准。每一步都等到上链再发下一笔，所以高度各不相同。

```js
import { readFile } from "node:fs/promises";
import { createHttpApi, decodeTx } from "@eondeed/sdk";
const read = async n => JSON.parse(await readFile(n + ".json", "utf8"));
const api = createHttpApi(process.env.EONDEED_API ?? "https://api.eondeed.com");
const network = await read("network");
const summary = await api.summary();
if (!network.genesis_hash || summary.chain_id !== network.chain_id ||
    summary.genesis_hash !== network.genesis_hash) throw new Error("Check network");
const { pkg } = await read("issue");
for (const [v, name] of ["issue", "transfer", "redeem"].entries()) {
  const { raw } = await read(name);
  const tx = await api.tx(decodeTx(raw).txid);
  if (tx.status !== "confirmed" || tx.height === undefined) throw new Error("Wait for confirmation");
  const a = await api.asset(pkg.asset_id, tx.height);
  if (a.indexed !== true) {
    console.log(name, "History unavailable", tx.height);
    continue;
  }
  if (a.height !== tx.height || a.updated_height !== tx.height || a.version !== v ||
      a.steps.length !== v + 1 || a.steps.at(-1)?.txid !== tx.txid ||
      a.steps.some(s => s.height > tx.height)) throw new Error("Check service version or index");
  console.log(name, a.height, a.steps.length, a.status);
}
```

索引匹配时应看到 `1 active`、`2 active`、`3 redeemed`。缺少匹配历史时，先用 [RPC](./rpc.md#assets) 在同一高度复核，待索引追上再查。仍有后续步骤时，保存原响应、网络和构建信息，暂停使用这份历史。公开代码可在根目录运行 `go test ./internal/scan -run '^(TestAssetAtHeight|TestAssetWhenIndexBehind)$'` 复核。

## 模拟标识 {#simulation}

配置模拟器的服务可返回 `simulation: true`。账户按名单、交易按发送者、仓单按专用发行人标记。仓单详情另可带 `simulation_summary`，包含 `source`、`name`、`spec`、`quantity` 和 `unit`。未导出摘要时只有标记，未启用时两者都可能缺省。应用要允许字段缺失。

摘要由服务在链下读取。标记缺失不能证明真实库存，摘要也不能取代[资料包核验](./audit.md#collect)。

## 订阅新区块 {#stream}

`GET /stream` 无参数，响应类型为 `text/event-stream`。SDK 的 `api.subscribe(handlers)` 依赖 `EventSource`，返回取消订阅函数。保存为 `events.mjs`，在支持该实验选项的 Node.js 22 中执行 `node --experimental-eventsource events.mjs`。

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

| 事件 | 内容和处理 |
| --- | --- |
| `hello` | 首次连接或重连后返回 `epoch` 和 `indexed`。SDK 调用 `onStatus(true)`，重连后还会调用 `onReset()`。 |
| `block` | 新索引的区块摘要传给 `onBlock`。高度跳跃时，主动补查缺失区块。 |
| `reset` | 原始事件包含 `chain_id` 和 `epoch`。SDK 调用 `onReset()`，应清空旧游标并重新获取数据。 |

服务端每 15 秒发送一次心跳注释。连接错误会触发 `onStatus(false)`。事件可能遗漏，重连后按索引高度补查。

例如本地最后处理的是高度 100，重连后 `indexed` 为 103。先核对网络身份和 100 的区块 ID，再按升序获取 101、102、103，按区块 ID 去重。每处理完一块再记录进度。若收到 `reset`、原区块 ID 变化或索引倒退，暂停消费，清空旧游标并按[重置检查](./recovery.md#reset)选择恢复起点。

## 错误处理 {#errors}

普通查询失败时检查 SDK 的 `ApiError.status` 和 `code`。HTTP 错误体示例如下。

```json
{"error":{"code":"not_found","message":"未找到"}}
```

| 状态 | 错误码 | 处理 |
| --- | --- | --- |
| 0 | `offline` | SDK 未收到 HTTP 响应。检查网络和浏览器跨域策略。 |
| 400 | `bad_request` | 核对地址、ID、游标、高度和数量格式。 |
| 404 | `not_found` | 检查资源、目标高度和接口路径。 |
| 429 | `http_error` 或网关错误码 | 减少并发，延迟后重试。 |
| 500 | `no_stream` | 当前连接不支持推送。检查代理是否支持 SSE。 |
| 502 | `node_unreachable`、`node_error` | 节点无响应或返回错误，稍后再查。 |
| 503 | `not_synced` | 查询服务尚未取得链参数。 |

网关未返回结构化错误时，SDK 默认使用 `http_error`。完整字段类型见 [TypeScript 参考](./reference.md)。
