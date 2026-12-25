---
title: 常见问题
slug: /faq
description: 排查测试网领币、账户登记、浏览器跨域、交易确认和仓单资料包问题。
---

排查前先记下链 ID、公开地址、交易 ID 和错误码。需要别人协助时，请勿发送私钥、口令、密钥文件或仓单原文。

## 领取测试币失败，先检查什么？ {#faucet}

从钱包的“接收”页面复制完整的 96 位十六进制地址，粘贴到[领币页](https://www.eondeed.com/faucet)。**领取测试币只需要公开地址。** 测试币没有实际价值。

| 提示或现象 | 处理方法 |
| --- | --- |
| 地址无效 | 重新复制完整地址，检查有无省略号、前缀或多余空格。 |
| 余额达到领取门槛 | 使用现有余额。单次发放量和领取条件以页面提示为准。 |
| 地址、IP 或全站达到限额 | 等到页面提示的时间再试。同一网络的多个用户可能共用一个出口 IP。 |
| 已发出，余额还没变化 | 保存交易 ID，到[区块浏览器](https://explorer.eondeed.com/)核对收款地址和确认高度。若页面刷新后没有 ID，可用收款地址查询最近交易。 |

首次使用钱包可参考[快速开始](./quickstart.md)。

## 已经收到测试币，为什么还要登记？ {#registration}

收到转账只会增加余额。账户登记会把该账户的三把公钥写入当前链，需要支付一次手续费。打开钱包完成登记，或按 [SDK 教程](./sdk.md)用 `chain.signRegister(account)` 签名，保存交易后调用 `chain.send(tx)`。

在 [HTTP 查询](./http.md)中查看 `api.account(address)` 返回的 `registered`。为 `true` 时无需重复登记。遇到 `not_registered` 时，还要检查仓单接收方。普通转账可以付给未登记地址，接收仓单的账户需要先登记。

## 为什么 API 显示的金额比钱包大一百万倍？ {#amounts}

接口以最小单位返回金额，1 RWC 等于 1,000,000 个最小单位。例如余额字符串 `"1500000"` 表示 1.5 RWC。用 `formatAmount(balance)` 显示余额，用 `parseAmount("1.5rwc")` 构造交易金额。纯数字字符串按最小单位解析。参数类型见 [TypeScript 参考](./reference.md)。

## 浏览器报跨域错误，为什么 Node.js 可以访问？ {#cors}

测试网的 HTTP 查询服务允许官网和区块浏览器跨域访问。第三方页面和本地开发页面使用其他来源，浏览器可能拦截响应。节点的 JSON-RPC 接口不支持浏览器跨域预检。先在终端验证查询服务是否可达。

```bash
curl -fsS https://api.eondeed.com/api/v1/summary
```

如果命令返回 `chain_id` 和 `height`，而浏览器控制台提示 CORS，可以让网页请求自己的同源后端，由后端转发到指定的[查询接口](./http.md)或[节点接口](./rpc.md)。限制允许转发的路径和方法。签名在本地完成，提交已签名交易时无需把私钥或口令交给代理。

网页使用 WebCrypto 时需要 HTTPS 或 `localhost`。这个要求与跨域许可相互独立。

## 报错 `wrong_chain` 或接口返回 404，怎么定位？ {#network}

- **链不匹配**。调用 `chain.info()` 核对节点参数。线上测试网的 `chain_id` 是 `eondeed-testnet-1`。如果配置了 `genesisHash`，还要核对可信的创世哈希。打开资料包时，确认它属于同一条链。
- **查询路径错误**。`createHttpApi("https://api.eondeed.com")` 会自动追加 `/api/v1`。手写 HTTP 请求时才需要带这个前缀。`connect("https://rpc.eondeed.com")` 连接的是 JSON-RPC 服务。
- **查不到某条记录**。核对完整 ID 和网络。若刚收到确认，比较 `api.summary()` 的 `indexed` 和交易的确认高度。索引落后时，先用 [JSON-RPC](./rpc.md) 按交易 ID 查询，再等待索引追上。

## 交易提交超时，可以再签一笔吗？ {#retry}

先查原交易。超时只表示调用方没等到结果。**发送前保存 `tx.raw` 和 `tx.txid`。** 重新签名可能产生另一笔付款。

1. 用 `chain.node.tx(tx.txid)` 查询原交易。若为 `confirmed`，记录确认高度并结束。若为 `pending`，继续等候。
2. 如果 SDK 抛出 `TxError`，查看 `canReplace`。`unknown` 或 `unconfirmed` 时原交易仍可能生效。`dropped` 也要检查这个字段。
3. `canReplace` 为 `false` 或状态仍不明确时，如需重发，用 `chain.send(tx.raw)` 提交原来的字节。只有确认原交易不会生效、`canReplace` 为 `true` 时，才考虑修正原因后重新签名。

错误结构见 [TxError](./reference.md#txerror)，完整发送流程见 [SDK 教程](./sdk.md)。

## 收到仓单后，为什么打不开资料包？ {#package}

转让改变链上持有人。解密权限由资料包单独管理。收到仓单后，请核对仓单 ID、当前账户和资料包版本，再调用 `chain.openPackage(account, pkg)`。

| 错误码 | 处理方法 |
| --- | --- |
| `not_recipient` | 请能打开资料包的账户用 `chain.grantPackage(account, pkg, address)` 授权已登记的接收方，再把返回的新资料包交给对方。已授予的访问权限无法撤回。 |
| `cannot_open` | 核对使用的账户，向发送方重新获取完整文件。 |
| `document_mismatch` | 停止使用该文件，检查它是否对应这张仓单，并向签发方索取正确版本。 |

签发时需要在发送交易前保存 `pkg`。链上只记录资料承诺，无法从仓单 ID 重建原文和附件。文件丢失时，请从备份或其他获授权方取回副本。参见[仓单与资料包](./receipts.md)。

## 只有 RPC 地址能同步区块或成为验证者吗？ {#nodes}

RPC 支持查询和提交交易。跟随节点同步区块还需要匹配的创世文件、可信的网络参数和可达的 P2P 对端。线上测试网尚未公布 P2P 入口，验证者集合在创世时固定。运行跟随节点不会获得投票权。

可以按[节点教程](./nodes.md)在本机运行独立测试链，对比验证者与跟随节点的区块 ID，并验证重启后能否补齐区块。
