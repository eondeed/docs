---
title: 快速开始
slug: /quickstart
---

恒契链（EonDeed）记录仓单的签发、持有与核销。第一次连接测试网，可以先读一个区块，再决定用钱包操作还是写代码。**读取数据无需账户和测试币。**

## 查询当前高度 {#query}

使用 Node.js 22 或更高版本，在新目录中从 npm 安装 [@eondeed/sdk](https://www.npmjs.com/package/@eondeed/sdk)。

```bash
mkdir eondeed-lab
cd eondeed-lab
npm init -y
npm install @eondeed/sdk@0.1.1 --save-exact
npm ls @eondeed/sdk
```

把下面的代码保存为 `query.mjs`，执行 `node query.mjs`。

```js
import { createHttpApi } from "@eondeed/sdk";

const api = createHttpApi("https://api.eondeed.com");
const { chain_id, height, indexed, totals } = await api.summary();
console.log({ chain_id, height, indexed, transactions: totals.txs });
```

检查 `chain_id` 是否为 `eondeed-testnet-1`，再到[区块浏览器](https://explorer.eondeed.com/)对照最新高度。`height` 是节点链头，`indexed` 是浏览器已经处理到的高度。两者有差距时，部分记录暂时查不到。

安装结果应显示 `@eondeed/sdk@0.1.1`。脚本成功时输出四个字段。`transactions` 统计索引已处理的交易。若 `height` 是 105 而 `indexed` 是 103，先等索引补完最后两块。此时查询不到某笔交易，仍可用交易 ID 向节点求证。这组数字只用于说明读法。

比较[网络和创世哈希](./networks.md#identity)之后再提交交易。只体验查询可以在这里结束。

## 使用钱包体验 {#wallet}

1. 从[官网下载桌面钱包](https://www.eondeed.com/#download)。首次启动后创建测试账户，备份加密密钥文件和口令。
2. 选择“接收”，复制完整的 96 位十六进制地址。到[领币页](https://www.eondeed.com/faucet)粘贴地址并领取测试币。
3. 等页面显示区块高度后，用交易 ID 在浏览器核对到账。回到钱包，完成一次账户登记。
4. 用虚构资料签发一张自己持有的仓单。把资料包另存到安全位置，在浏览器中按仓单 ID 查询状态。

测试币仅用于测试，没有实际价值。请勿提交真实客户资料。领币页只需要地址，任何时候都不要粘贴私钥或口令。

登记成功后，账户查询应显示 `registered: true`。想把测试仓单交给第二个账户，可按[钱包与命令行指南](./wallet-cli.md#issue)先交付资料包。

## 选择接口 {#endpoints}

| 目的 | 地址 | 后续步骤 |
|---|---|---|
| 查区块、账户、仓单 | `https://api.eondeed.com/api/v1` | [HTTP 查询](./http.md) |
| 查节点、提交已签名交易 | `https://rpc.eondeed.com` | [SDK 指南](./sdk.md) · [JSON-RPC](./rpc.md) |
| 自己运行和核验区块 | 需要独立的 P2P 对端资料 | [部署节点](./nodes.md) |

SDK 的 `createHttpApi` 会自动拼接 `/api/v1`。如果在浏览器中遇到跨域问题，请看[常见问题](./faq.md#cors)。
