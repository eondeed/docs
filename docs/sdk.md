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

使用 [`@eondeed/sdk@0.1.1` 的固定版本](./quickstart.md#query)。该版 `NodeClient.params()` 对未提供创世哈希的 `chain_params` 会另查 `chain_status`。`info()` 只校验显式配置的值，打印哈希本身不能证明来源可信。见[网络核对步骤](./networks.md#identity)。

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
  const saved = await load("network.json").catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  const expected = process.env.EONDEED_GENESIS ?? saved?.genesis_hash;
  const chain = connect("https://rpc.eondeed.com", {
    chainId: "eondeed-testnet-1", genesisHash: expected
  });
  const { chain_id, genesis_hash } = await chain.info();
  if (!/^[0-9a-f]{96}$/i.test(genesis_hash)) throw new Error("Missing network fingerprint");
  if (saved && (saved.chain_id !== chain_id || saved.genesis_hash !== genesis_hash)) {
    throw new Error("Network changed. Do not resend.");
  }
  if (!saved) await save("network.json", { chain_id, genesis_hash });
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
      record = { raw: tx.raw, txid: tx.txid, pkg };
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
  const sharedFile = "buyer.package.json";
  try {
    await load(sharedFile);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    await save(sharedFile, await chain.grantPackage(issuer, pkg, buyer.address));
  }
  const shared = await load(sharedFile);
  if (shared.asset_id !== assetId) throw new Error("Wrong receipt package");
  const { document, files } = await chain.openPackage(buyer, shared);
  if (document.number !== "WR-001" || document.weight_kg !== 25000 ||
      document.goods !== "Copper" || files[0]?.name !== "inspection.txt" ||
      new TextDecoder().decode(files[0].data) !== "Demo inspection") {
    throw new Error("Unexpected receipt contents");
  }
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

第一次 `run` 默认只预设链 ID。已有独立可信创世哈希时，将其设为环境变量 `EONDEED_GENESIS`。脚本会拒绝哈希缺失或不匹配的网络，并在首次读取时记录 `network.json`。后续运行会核对这份记录。第一次从节点记下的哈希只适合检查前后是否一致。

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

## 交付买方副本 {#handoff}

`issue.json` 保存已签字节、交易 ID 和签发资料包。`buyer.package.json` 才是交给买方的授权副本。示例把两方放在同一目录模拟交付，重新读取副本，用买方账户检查链上承诺、编号、铜的重量和附件，再发起转让。买方应另行保存副本。

分开部署时只交付授权包。收件方在自己的客户端以 `chain.openPackage` 核验，另行确认收妥。`signTransfer` 不检查收件回执。不要发送口令、密钥文件或整个工作目录。

## 断线后恢复 {#resume}

每笔交易都先以独占写入保存原文，再调用 `send`。未收到结果时，把 `DEMO_PASSWORD` 设为原口令，在**原目录**重跑 `node demo.mjs run`。同一笔交易使用已保存的原文，避免重新签名造成重复支付。不要并发运行两个实例。

| `TxError.code` | 如何处理 |
|---|---|
| `unconfirmed`、`unknown` | 先按交易 ID 查询，再重发同一份原文。 |
| `dropped` | 核对 `canReplace`、账户序号和余额。 |
| `rejected` | 检查拒绝原因。仅在 `canReplace` 为真时才考虑另签。 |

脚本不会自动覆盖被拒绝的交易。保留现场文件，核对链上结果再决定下一步。参阅 [TypeScript 类型](./reference.md#txerror) 和[浏览器接入限制](./faq.md#cors)。

### 何时保留原交易 {#bytes}

同一个 `Chain` 实例刚签好的 `SignedTx` 首次交给 `send` 时，SDK 能识别它尚未发送。示例保存后传入 `raw`，SDK 会按可能已提交处理。即使节点本次拒绝，也要查原交易和已确认的 `nonce`。限流、未知响应或 `canReplace: false` 时请保留文件并退避，按[交易结果表](./rpc.md#finality)处理。

重启前确认 `network.json`、两份密钥和已完成步骤的文件都在。若目录残缺、网络重置或创世哈希变化，停止重跑并[对账](./recovery.md#reset)。正常重跑时对照 `payment.json` 的 `txid` 与两次输出，确认付款 ID 和高度不变。

## 与 CLI 互测 {#interop}

在[公开链源码](https://github.com/eondeed/eondeed/tree/9a7ff1b)根目录使用 Go、Node.js 22、npm 和 Bash。显式传入文档使用的安装包，避免脚本默认选择旧版。脚本自行启动本地节点，无需线上账户。

```bash
lab=$(mktemp -d)
npm pack @eondeed/sdk@0.1.1 --pack-destination "$lab"
bash scripts/sdk_e2e.sh "$lab/eondeed-sdk-0.1.1.tgz"
```

验收时检查 CLI 是否能提取 SDK 加密的两份附件，SDK 是否能读取 CLI 签发的资料和文件，重复提交同一付款后余额是否不再增加。记录实际包名、链代码提交和退出状态。使用本地开发包的结果要单列。
