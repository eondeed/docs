---
title: EonDeed ecosystem
slug: /ecosystem
description: Choose a wallet, explorer, SDK or node for your task and find the public source repositories and services.
---

To try EonDeed, issue a test receipt in the desktop wallet and check the holder in the block explorer. To build the same workflow into your application, start with the [SDK guide](./sdk.md).

## Choose a tool {#tools}

| Goal | Tool | What to check |
| --- | --- | --- |
| Fund and register an account | Download the wallet from the [website](https://www.eondeed.com/), paste your receiving address into the [faucet](https://www.eondeed.com/faucet) and register in the wallet once the coins arrive. | Look up the funding and registration transactions by ID, then check the account by address. See the [quick start](./quickstart.md). |
| Issue and transfer a warehouse receipt | Use the wallet or SDK and save the encrypted document package separately. | Look up the receipt ID in the [block explorer](https://explorer.eondeed.com/). Check the holder and status, then follow the [receipt guide](./receipts.md) to verify the package. |
| Read data and submit transactions from an application | Use [HTTP queries](./http.md) for blocks and history and [JSON-RPC](./rpc.md) to submit signed transactions. | Check the chain ID, transaction ID and confirmation height. See the [TypeScript reference](./reference.md) for parameters and return types. |
| Verify blocks independently | Follow the [node guide](./nodes.md) to run a local test chain and a follower. | Compare the block ID and state root on both nodes at the same height. |

## Projects and public resources {#projects}

| Project | Purpose | Public resources |
| --- | --- | --- |
| Website (`site`) | Introduces the testnet, distributes the wallet and hosts the faucet. | [Website](https://www.eondeed.com/) · [Faucet](https://www.eondeed.com/faucet) |
| Block explorer (`explorer`) | Displays blocks, transactions, accounts, receipts and nodes using data from `rwascan`. | [Live explorer](https://explorer.eondeed.com/) · [Frontend source](https://github.com/eondeed/explorer) |
| Desktop wallet (`wallet`) | Manages keys locally, registers accounts, signs transactions and verifies receipt packages. | [Download](https://www.eondeed.com/#download) · [Wallet source](https://github.com/eondeed/wallet) |
| Shared UI (`web-kit`) | Provides components, formatting helpers and English and Chinese text. | [Component source](https://github.com/eondeed/web-kit) |
| TypeScript SDK (`sdk`) | Queries the chain, signs transactions and submits them through `@eondeed/sdk`. | [SDK source](https://github.com/eondeed/sdk) · [npm](https://www.npmjs.com/package/@eondeed/sdk) · [Releases](https://github.com/eondeed/sdk/releases) |
| Testnet simulator (`simulator`) | Demonstrates receipt transfers using fictional goods. | [Find receipts labeled “Simulation”](https://explorer.eondeed.com/assets) |
| Chain and backend (`eondeed`) | Includes the `rwad` node, `rwa` command-line wallet, `rwascan` query service, `rwafaucet` faucet and `rwabench` benchmarks. | [Chain source](https://github.com/eondeed/eondeed) |
| Developer documentation (`docs`) | Maintains bilingual tutorials, API guides and the type reference. | [Documentation source](https://github.com/eondeed/docs) |

## Check rules and tool versions {#versions}

| Reviewer | Start with | Record |
|---|---|---|
| Node developer | [Protocol specification v1.1 in Chinese](https://github.com/eondeed/eondeed/blob/9a7ff1b/docs/02-%E5%8D%8F%E8%AE%AE%E8%A7%84%E6%A0%BC-v1.1.md), [node source](https://github.com/eondeed/eondeed/tree/9a7ff1b) and its tests | Source commit, genesis parameters and actual running build. |
| App developer | The published SDK declarations feed the [type reference](./reference.md). See [query service](./http.md) and [node RPC](./rpc.md) for raw responses. | This site targets `@eondeed/sdk@0.1.1`. Record gateway and service builds separately and inspect optional fields. |
| Wallet user | [Desktop wallet and CLI](./wallet-cli.md) manage accounts, receipts and packages locally. | Record installer version and CLI source revision. Keep separate backups. |
| Institution or auditor | [Institutional reconciliation](./institutions.md) covers business records. [Historical auditing](./audit.md) covers authorization and state proofs. | Record network, cutoff height, trusted root source, verification tool and date. |

For discrepancies, identify the [version and network](./networks.md#versions). Service maintainers own wire fields, the SDK package owns its public declarations, and the documentation repository owns tutorials and translations. Report redacted requests and responses with versions and minimal reproduction steps.

## Read simulation records {#simulation}

Open a receipt labeled **Simulation** in the [receipt list](https://explorer.eondeed.com/assets). Follow its issuance, transfer and redemption in chronological order. Each confirmed transaction has a testnet transaction ID and a block height. The simulator uses fictional goods and the explorer stores the summary off-chain.

Use the on-chain record to check the holder or redemption status. To verify the original document and attachments, obtain an [encrypted package](./receipts.md) that your account can open. The simulation summary alone cannot establish what the original document contained.

[HTTP simulation labels](./http.md#simulation) can change with the service’s account list. Labels, summaries and ledger commitments have distinct sources. An unmarked test receipt provides no evidence of physical inventory either.
