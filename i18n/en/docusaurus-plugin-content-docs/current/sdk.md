---
title: Accounts and payments
slug: /sdk
---

[Install the SDK](./quickstart.md) first. This guide and the [receipt walkthrough](./receipts.md) use the same two test accounts. Signatures are created locally. **Use fictional records and a separate test passphrase.** Neither the SDK nor its signature dependency has been independently audited for this project.

## Check the network {#network}

Save this as `network.mjs` and run `node network.mjs`. The `connect` function constructs a client. Calling `info()` contacts the node and checks its network identity.

```js
import { connect } from "@eondeed/sdk";

const chain = connect("https://rpc.eondeed.com", {
  chainId: "eondeed-testnet-1",
  maxFee: 1_000_000n
});
const { chain_id, genesis_hash, params } = await chain.info();
console.log(chain_id, genesis_hash, params.dual_sig_min_days);
```

Networks can share a chain ID. To pin a specific network, obtain a trusted genesis hash from its operator and pass it as `genesisHash`. The per-transaction fee cap `maxFee` uses integer units. The HTTP API is read-only. Submit signed transactions over [JSON-RPC](./rpc.md).

## Create two test accounts {#accounts}

Review the [complete example on GitHub](https://github.com/eondeed/docs/blob/main/static/examples/demo.mjs) or save the code below as `demo.mjs`. The `init` command creates two encrypted key files locally. The `run` command submits testnet transactions. Read the remaining steps before running it.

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

In a separate working directory, set a test passphrase and generate both accounts with Bash. Back up the passphrase separately from the files. Keep both out of source control. Initialization refuses to overwrite existing files.

```bash
read -rs -p "Test passphrase: " DEMO_PASSWORD
export DEMO_PASSWORD
node demo.mjs init
```

Copy the 96-character `issuer` address into the [faucet](https://www.eondeed.com/faucet). Wait for confirmation. Only the issuer needs funding. The script pays the buyer 1.5 RWC, so leave the issuer enough for that payment and transaction fees.

## Register and pay {#payment}

```bash
node demo.mjs run
unset DEMO_PASSWORD
```

The script registers the issuer, pays the buyer, registers the buyer, then [issues, transfers and redeems a receipt](./receipts.md). An unregistered address can receive a payment. Receiving a receipt requires registration. Each confirmed step prints its name, `confirmed`, the block height and transaction ID. Paste the ID into the [explorer](https://explorer.eondeed.com/) to verify it.

| Input | Integer units | Amount |
|---|---|---|
| `parseAmount("1.5rwc")` | `1500000n` | 1.5 RWC |
| `parseAmount("1")` | `1n` | 0.000001 RWC |

## Resume after a disconnect {#resume}

The script writes each signed transaction to a new file before calling `send`. If the connection drops, set `DEMO_PASSWORD` to the same value and rerun `node demo.mjs run` in **the original directory**. It resubmits saved bytes. Signing again could issue a second payment. Run only one instance at a time.

| `TxError.code` | Recovery |
|---|---|
| `unconfirmed`, `unknown` | Check the transaction ID and resubmit the same bytes. |
| `dropped` | Inspect `canReplace`, the account nonce and balance. |
| `rejected` | Check the reason. Only consider signing a replacement if `canReplace` is true. |

The script preserves rejected transactions. Keep the files and check the on-chain outcome before replacing anything. See [TypeScript types](./reference.md#txerror) and [browser access](./faq.md#cors).
