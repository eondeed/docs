---
title: 用 SDK 登记账户和支付
slug: /sdk
---

先按[快速开始](./quickstart.md)安装 `@eondeed/sdk`。本页与[仓单示例](./receipts.md)共用一套测试账户。所有交易都在本地签名。**测试网只使用虚构资料和独立口令**。SDK 及其依赖的签名实现尚未为本项目接受独立审计。

## 核对网络 {#network}

把代码保存为 `network.mjs`，运行 `node network.mjs`。`connect` 创建客户端，`info()` 才会请求节点并校验配置的网络身份。

```js
import { connect } from "@eondeed/sdk";

const chain = connect("https://rpc.eondeed.com", {
  chainId: "eondeed-testnet-1",
  maxFee: 1_000_000n
});
const { chain_id, genesis_hash, params } = await chain.info();
console.log(chain_id, genesis_hash, params.dual_sig_min_days);
```

链 ID 可以相同。对接特定网络时，应向运营方取得可信的创世哈希，作为 `genesisHash` 传入。`maxFee` 是单笔手续费上限，按最小单位计算。HTTP 查询接口只读，发交易用 [JSON-RPC](./rpc.md)。

## 准备两个测试账户 {#accounts}

从[文档仓库](https://github.com/eondeed/docs/blob/main/static/examples/demo.mjs)查看完整示例。把以下代码保存为 `demo.mjs`。脚本的 `init` 仅在当前目录创建两份加密密钥文件，`run` 会在测试网提交交易。运行前先读完后面的步骤。

```js title="demo.mjs"
import { readFile, writeFile } from "node:fs/promises";
import { Account, connect, decryptKeyfile, encryptKeyfile, formatAmount, parseAmount } from "@eondeed/sdk";

const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error("Set DEMO_PASSWORD first");
const save = (file, data) => writeFile(file, JSON.stringify(data), { mode: 0o600, flag: "wx" });
const load = async file => JSON.parse(await readFile(file, "utf8"));

if (process.argv[2] === "init") {
  for (const name of ["issuer", "buyer"]) {
    const account = Account.generate();
    await save(name + ".key.json", await encryptKeyfile(account, name, password));
    console.log(name, account.address);
  }
} else if (process.argv[2] === "run") {
  const chain = connect("https://rpc.eondeed.com", { chainId: "eondeed-testnet-1" });
  const { chain_id } = await chain.info();
  const issuer = await decryptKeyfile(await load("issuer.key.json"), password);
  const buyer = await decryptKeyfile(await load("buyer.key.json"), password);
  const { balance } = await chain.node.account(issuer.address);
  console.log(chain_id, "issuer", formatAmount(balance), "RWC");
  if (balance === "0") throw new Error("Fund the issuer first");

  async function submit(name, prepare) {
    const file = name + ".json";
    let record;
    try {
      record = await load(file);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const { tx, pkg } = await prepare();
      record = { raw: tx.raw, pkg };
      await save(file, record);
    }
    const receipt = await chain.send(record.raw);
    console.log(name, receipt.status, receipt.height, receipt.txid);
    return record.pkg;
  }

  await submit("register-issuer", async () => ({ tx: await chain.signRegister(issuer) }));
  await submit("payment", async () => ({
    tx: await chain.signPay(issuer, { to: buyer.address, amount: parseAmount("1.5rwc") }),
  }));
  await submit("register-buyer", async () => ({ tx: await chain.signRegister(buyer) }));
  const pkg = await submit("issue", () => chain.signIssue(issuer, {
    holder: issuer.address, retentionDays: 3650,
    document: { number: "WR-001", goods: "Copper", weight_kg: 25000 },
    files: [{ name: "inspection.txt", data: new TextEncoder().encode("Demo inspection") }],
  }));
  const assetId = pkg.asset_id;
  const shared = await chain.grantPackage(issuer, pkg, buyer.address);
  const { document } = await chain.openPackage(buyer, shared);
  console.log(assetId, document.number);
  await submit("transfer", async () => ({
    tx: await chain.signTransfer(issuer, { assetId, to: buyer.address }),
  }));
  await submit("redeem", async () => ({ tx: await chain.signRedeem(buyer, { assetId }) }));
  const asset = await chain.node.asset(assetId);
  console.log(asset.status, asset.holder === buyer.address);
} else {
  throw new Error("Use node demo.mjs init or node demo.mjs run");
}
```

在独立目录中，用下方 Bash 命令设置一次性测试口令并生成账户。把口令和密钥文件分开保管，勿提交到 Git。再次运行初始化会拒绝覆盖已有文件。

```bash
read -rs -p "Test passphrase: " DEMO_PASSWORD
export DEMO_PASSWORD
node demo.mjs init
```

复制 `issuer` 后面的 96 位地址，在[官网领币](https://www.eondeed.com/faucet)。等待确认，只给发行人领币即可。示例会给买方转入 1.5 RWC，发行人还需足够余额支付各项费用。

## 完成登记和支付 {#payment}

```bash
node demo.mjs run
unset DEMO_PASSWORD
```

脚本依次登记发行人、支付给买方、登记买方，然后[签发、转让并核销仓单](./receipts.md)。收款地址可以尚未登记，作为持有人接收仓单前必须登记。每笔确认后会打印步骤、`confirmed`、区块高度和交易 ID。把 ID 粘贴到[区块浏览器](https://explorer.eondeed.com/)核对。

| 输入 | 最小单位 | 含义 |
|---|---|---|
| `parseAmount("1.5rwc")` | `1500000n` | 1.5 RWC |
| `parseAmount("1")` | `1n` | 0.000001 RWC |

## 断线后恢复 {#resume}

每笔交易都先以独占写入保存原文，再调用 `send`。未收到结果时，把 `DEMO_PASSWORD` 设为原口令，在**原目录**重跑 `node demo.mjs run`。同一笔交易使用已保存的原文，避免重新签名造成重复支付。不要并发运行两个实例。

| `TxError.code` | 如何处理 |
|---|---|
| `unconfirmed`、`unknown` | 先按交易 ID 查询，再重发同一份原文。 |
| `dropped` | 核对 `canReplace`、账户序号和余额。 |
| `rejected` | 检查拒绝原因。仅在 `canReplace` 为真时才考虑另签。 |

脚本不会自动覆盖被拒绝的交易。保留现场文件，核对链上结果再决定下一步。参阅 [TypeScript 类型](./reference.md#txerror) 和[浏览器接入限制](./faq.md#cors)。
