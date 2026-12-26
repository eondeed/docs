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
