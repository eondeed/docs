---
title: 从签发到核销
slug: /receipts
---

用一批 25 吨铜的虚构仓单 `WR-001` 串起整个流程。请先运行 [SDK 示例](./sdk.md#accounts)。本页解释它产生的三笔仓单交易，再从本地文件读取交易 ID，独立核对最终状态。

| 步骤 | 签名方 | 确认后的持有人 | 状态 | 版本 |
|---|---|---|---|---|
| `ISSUE` 签发给自己 | 发行人 | 发行人 | `active` | 0 |
| `TRANSFER` 转给买方 | 发行人 | 买方 | `active` | 1 |
| `REDEEM` 核销 | 买方 | 买方 | `redeemed` | 2 |

## 区分仓单和资料包 {#package}

`signIssue` 返回已签名交易 `tx`、仓单 ID `assetId` 和加密资料包 `pkg`。链上保留持有人、状态和资料承诺。原始单据、附件和核验所需的随机盐保存在资料包中。示例把 `tx.raw` 和 `pkg` 一起写入 `issue.json` 后才发送。单靠仓单 ID 无法找回原始文件。

存证期限以天为单位。示例使用 3,650 天，在当前测试网上达到双签阈值。接入另一条链时，先从 `chain.info()` 读取 `params.dual_sig_min_days`。非零阈值下，达到或超过该天数的仓单在签发、转让和核销时都需双签。

## 资料授权和持有权 {#transfer}

1. 发行人调用 `chain.grantPackage(issuer, pkg, buyer.address)` 得到买方可读的新副本。应用需要单独交付这份副本，已交付的读取权限无法撤回。
2. 买方用 `chain.openPackage(buyer, shared)` 解密，并核对内容与链上承诺。示例会输出仓单 ID 和 `WR-001`。
3. 当前持有人调用 `signTransfer`，再发出交易。买方必须已登记。仅转让仓单不会自动给对方解密权限。
4. 买方成为持有人后调用 `signRedeem` 并发送交易。核销后不能再转让。提交前如果持有人或版本已经变化，重新查询仓单再决定是否继续。

## 复核交易 {#check}

把下面代码另存为 `check.mjs`，在 `demo.mjs` 的工作目录执行 `node check.mjs`。这一步只读，无需口令。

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

三行应分别显示 `confirmed` 和对应高度，最后一行应以 `2 redeemed true` 结尾。在[浏览器](https://explorer.eondeed.com/)搜索仓单 ID，可以对照每一步的交易。若状态不同，查看[交易恢复步骤](./sdk.md#resume)。
