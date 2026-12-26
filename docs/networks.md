---
title: 网络与版本选择
slug: /networks
---

同一条 `WR-001` 记录可以出现在多个实验环境里。签名前先确定目标网络，恢复时再核对原交易所在的区块。单看地址、仓单编号或链 ID 都不足以区分两次实验。

## 选定网络 {#choose}

| 环境 | 接入方式 | 区块间隔的配置依据 |
|---|---|---|
| 自建测试链 | 本地生成创世文件，自备测试账户。见[验证者和跟随节点实验](./nodes.md)。 | 公开源代码默认 `2,000 ms`。本教程显式设为 `1,000 ms`。 |
| 演示测试网 | 预期链 ID 为 `eondeed-testnet-1`。读取 `https://api.eondeed.com/api/v1`，提交到 `https://rpc.eondeed.com`。 | 演示配置目标 `10,000 ms`。连接时读取实际参数。 |
| 合作方网络 | 由运营方提供版本、创世文件、可信区块、RPC 和适用的准入条件。 | 以该网络创世参数为准。 |

以上是配置目标。实时可用性、实际间隔、网关配额、创世哈希和服务版本均需向目标网络核实。首次接入可先做[免账户查询](./quickstart.md#query)。演示环境只用测试币和虚构单据。

## 先核对身份，再签名 {#identity}

1. 向网络运营方取得链 ID 和创世哈希。自建网络使用建链时单独记录的值。两个节点来自同一个网关时，它们的答复可能出自同一来源。
2. 在装有 `curl` 和 `jq` 的终端读取 `chain_params` 和 `chain_status`。把两项与保存值逐字比较，同时记下出块目标和双签阈值。
3. 选一个已经确认、由独立来源提供区块 ID 和状态根的高度。把它填到下方 `H`，按同一高度核对。没有可信参照时，只能说明查到了节点报告的结果。
4. 核对节点和查询服务的构建版本、HTTP 路径与 SDK 版本。身份或已知区块不符时停止签名、重发和对账，先查[恢复流程](./recovery.md#reset)。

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

SDK 的 `connect` 可同时指定 `chainId` 和 `genesisHash`。调用 `info()` 才会检查。交易格式 v1 签入链 ID，未签入创世哈希。自建网络应使用独立的链 ID、账户和工作目录，严禁把旧网的交易原文提交到重置后的网络。

**演示网观测，2026-12-26 UTC。** `chain_params` 返回 `eondeed-testnet-1`、目标 `10000` 毫秒和双签阈值 `3650` 天，未返回 `genesis_hash`。`chain_status` 返回的创世哈希与 HTTP `/summary` 一致。两者来自同一服务体系。该次结果无法证明持续可用或实际出块速度。

若 `chain_params` 缺少哈希，SDK 0.1.1 的 `NodeClient.params()` 会从 `chain_status` 补取。手写客户端也应检查两次查询的链 ID 和已有哈希是否一致。配置了可信哈希时，取不到或比对不符就停止。

## 读懂版本号 {#versions}

| 标记 | 限定的范围 |
|---|---|
| [公开链源码 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b) | 下文 CLI、节点、查询服务行为的核对基线。协议规格 v1.1 是文档版号。 |
| `JSON-RPC 2.0`、`/api/v1` | 前者是请求封装规范，后者是查询路径。两者都不能确定服务端提交版本。 |
| `@eondeed/sdk@0.1.1` | [类型参考](./reference.md)锁定的 npm 包。开发分支和后端可能多出可选字段。 |

对账记录至少保存网络标识、操作工具版本、交易 ID、确认高度、区块 ID 和核查时间。查询服务重建索引后，先废弃旧分页游标，核对同高区块，再从最后一个核实过的高度[补查](./http.md#stream)。`epoch` 是索引提示，无法单独证明网络身份。

## 请求预算与服务中断 {#limits}

公开节点默认按来源地址每秒允许 2,000 次 RPC，请求体上限 128 KiB。共享网关可另设更低的频率和大小限制。以实际响应和运营方公告为准。浏览器还受[跨域规则](./faq.md#cors)约束。

遇到 HTTP 429 或 RPC `-32002`，减少并发、逐步延长等待时间。只读请求可以稍后重试。提交交易后若未得到明确结果，保留已签原文并按交易 ID [查证](./rpc.md#finality)。切换节点之前，先重复上面的身份和区块核对。
