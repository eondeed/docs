---
title: 从签发到核销
slug: /receipts
---

用一批 25 吨铜的虚构仓单 `WR-001` 串起整个流程。请先运行 [SDK 示例](./sdk.md#accounts)。本页解释它产生的三笔仓单交易，再从本地文件读取交易 ID，向同一 RPC 服务回查历史和最终状态。

| 步骤 | 签名方 | 确认后的持有人 | 状态 | 版本 |
|---|---|---|---|---|
| `ISSUE` 签发给自己 | 发行人 | 发行人 | `active` | 0 |
| `TRANSFER` 转给买方 | 发行人 | 买方 | `active` | 1 |
| `REDEEM` 核销 | 买方 | 买方 | `redeemed` | 2 |

签发也可以直接指定已登记的买方为 `holder`。这时版本 0 的持有人就是买方，SDK 会为发行人和买方封装资料包。交付文件后，如果买方直接核销，最终版本是 1。下文检查脚本只针对上表所列三步。

任何已登记且能支付费用的账户都可以按规则签发。资产 ID 由链 ID、发行人和签发序号生成。换一个序号能为同一批货再签一张。`active` 只表示尚未核销，机构资格、货物和库存占用都要[另行查验](./institutions.md#register)。

## 区分仓单和资料包 {#package}

`signIssue` 返回已签名交易 `tx`、仓单 ID `assetId` 和加密资料包 `pkg`。链上保留持有人、状态和资料承诺。原始单据、附件和核验所需的随机盐保存在资料包中。示例把 `tx.raw` 和 `pkg` 一起写入 `issue.json` 后才发送。单靠仓单 ID 无法找回原始文件。

存证期限以天为单位。示例使用 3,650 天，达到演示网配置中的双签阈值。接入另一条链时，先从 `chain.info()` 读取 `params.dual_sig_min_days`。非零阈值下，达到或超过该天数的仓单在签发、转让和核销时都需双签。

双签由**同一账户**使用 ML-DSA-44 和 SLH-DSA-SHA2-128s 完成。一笔转让只需转出方按等级签名。等级在签发时确定，存证天数不控制提货日期，也不保证资料包在到期前可取。

## 资料授权和持有权 {#transfer}

1. 发行人调用 `chain.grantPackage(issuer, pkg, buyer.address)` 得到买方可读的新副本。应用需要单独交付这份副本，已交付的读取权限无法撤回。
2. 买方用 `chain.openPackage(buyer, shared)` 解密，并核对内容与链上承诺。示例会输出仓单 ID 和 `WR-001`。
3. 当前持有人调用 `signTransfer`，再发出交易。买方必须已登记。仅转让仓单不会自动给对方解密权限。
4. 买方成为持有人后调用 `signRedeem` 并发送交易。核销后不能再转让。提交前如果持有人或版本已经变化，重新查询仓单再决定是否继续。

买方先验包是交接约定，链不要求买方签收。核销由当前持有人单方发起，确认后记录保留，重复核销或再次转让都会失败。即使仓库尚未交货，链上也可以是 `redeemed`。遇到这种情况，保留原交易并[联系仓库核对出库凭证](./institutions.md#exceptions)。

## 复核交易 {#check}

把下面代码另存为 `check.mjs`，在 `demo.mjs` 的工作目录执行 `node check.mjs`。这一步只读，无需口令。

```js
import { readFile } from "node:fs/promises";
import { connect, decodeTx } from "@eondeed/sdk";

const load = async name => JSON.parse(await readFile(name + ".json", "utf8"));
const saved = await load("network");
if (!saved.genesis_hash) throw new Error("Missing network fingerprint");
const chain = connect("https://rpc.eondeed.com", {
  chainId: "eondeed-testnet-1", genesisHash: saved.genesis_hash
});
await chain.info();
const { pkg } = await load("issue");
const issuer = await load("issuer.key");
const buyer = await load("buyer.key");
const steps = ["issue", "transfer", "redeem"];
for (const [version, step] of steps.entries()) {
  const { raw } = await load(step);
  const tx = await chain.node.tx(decodeTx(raw).txid);
  if (tx.status !== "confirmed" || tx.height === undefined) throw new Error(step + " not confirmed");
  const snap = await chain.node.asset(pkg.asset_id, tx.height);
  const holder = version === 0 ? issuer.address : buyer.address;
  const status = version === 2 ? "redeemed" : "active";
  if (tx.type !== step.toUpperCase() || tx.payload.asset_id !== pkg.asset_id ||
      snap.height !== tx.height || snap.version !== version ||
      snap.status !== status || snap.holder !== holder) throw new Error(step + " mismatch");
  console.log(step, tx.status, tx.height, snap.version, snap.status);
}
const asset = await chain.node.asset(pkg.asset_id);
console.log(asset.id, asset.version, asset.status, asset.holder === buyer.address);
```

三行应分别显示 `confirmed` 和对应高度，最后一行应以 `2 redeemed true` 结尾。在[浏览器](https://explorer.eondeed.com/)搜索仓单 ID，可以对照每一步的交易。若状态不同，查看[交易恢复步骤](./sdk.md#resume)。

脚本使用 `network.json` 和两份密钥文件中的公开地址。SDK 示例逐笔等待确认，所以三个步骤位于不同高度。一般交易可能同块执行，按高度读到的是区块结束时的状态。此时要按 `asset_history` 返回的版本和块内位置区分步骤。

回查只说明节点返回的数据与预期相符。它没有独立验证区块头、逐笔签名或实物交付。若需证明授权历史，继续[核验资料与审计证据包](./audit.md)。
