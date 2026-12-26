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
