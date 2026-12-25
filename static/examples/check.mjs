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
