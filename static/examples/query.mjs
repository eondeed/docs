import { createHttpApi } from "@eondeed/sdk";

const api = createHttpApi("https://api.eondeed.com");
const { chain_id, height, indexed, totals } = await api.summary();
console.log({ chain_id, height, indexed, transactions: totals.txs });
