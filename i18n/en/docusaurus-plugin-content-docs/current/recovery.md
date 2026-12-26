---
title: Upgrades, recovery and replay
slug: /recovery
---

Record the last trusted height, block ID and state root before choosing a recovery path. Query indexes can be rebuilt. A validator’s previous signatures constrain its future votes, so protect its signing records first.

## Check compatibility before upgrading {#upgrade}

1. Record source and target commits, configuration, chain ID, genesis hash, validator set and power. Include client, SDK, query service and wallet versions. Review [version boundaries](./networks.md#versions).
2. Reproduce block IDs and roots over the same history in isolation. Compare transaction and state encoding, fee rules, consensus, storage and API fields. Record test inputs and versions with compatibility findings.
3. Schedule rolling maintenance only after compatibility is established. Keep strictly more than two-thirds of voting power online. Wait until each node reaches a reference block before proceeding. A single validator needs a downtime window.

Stop rolling changes when compatibility is uncertain. Changes to consensus, transaction or state formats need a separate activation-height or new-network decision. Automated cross-version migration and mainnet transitions remain proposals.

## After an unexpected shutdown {#restart}

| Component | Procedure | Stop conditions |
|---|---|---|
| Follower | Confirm the old process has exited. Check genesis and peer identity. Restart from its original directory and [verify catch-up](./nodes.md#restart). | Conflicting blocks or roots at one height, or an unexpected validator key. |
| Validator | Isolate duplicate processes. Verify that the current database retains the latest signing records and only one instance uses the key. Preserve the logs and original disk. | Missing, stale or uncertain signing history, or a possible second signer. Suspend signing and escalate to the validator operator. |
| Query service | Verify the source and start `rwascan` to rebuild its in-memory index from block 1. Follow `indexed` and target records. | A different network or changed block at the same height requires reset checks. |
| Wallet or integration | Preserve signed bytes, packages and transaction IDs. Check confirmed results first. | For old or unresolved transactions, pause replacement signing and use the [outcome table](./rpc.md#finality). |

**An old backup may omit later votes.** Starting a signer from a rolled-back database or replay output risks signing conflicting messages for the same position. Replay verifies history. It cannot restore signing records that never entered a block.

## Replay a stopped local follower {#replay}

Continue in the [node lab](./nodes.md#restart) after `stop_lab` in the same session, with `LAB` and `FOLLOWER` retained. The source must be stopped. Use a fresh empty destination and preserve the source. If the source used `--data`, identify its separate data path.

```bash
test -f "$FOLLOWER/genesis.json"
test ! -e "$FOLLOWER/validator_key.json"
OUT=$(mktemp -d "$LAB/replay.XXXXXXXX")
rwad replay --home "$FOLLOWER" --out "$OUT" --verbose | tee "$LAB/replay.log"
head -n 1 "$LAB/blocks.jsonl"
```

`rwad replay` verifies signatures from genesis and compares block IDs and state roots at each height. Check for a successful exit and inspect the full tip identifiers at the end. `blocks.jsonl` records a checkpoint selected before shutdown and may precede the tip. Compare directly only at equal heights. For an earlier full root, query an independently retained, trusted node at that height.

Run these checks from the public chain source root. The first tests replay equivalence. The second runs a node in a temporary directory through repeated crashes. Neither establishes the integrity of a particular deployment.

```bash
go test ./internal/chain -run '^TestReplayMatches$' -count=1
go test ./internal/e2e -run '^TestCrashRecoveryAndReplay$' -count=1
```

## Network resets and old evidence {#reset}

1. The operator records and announces the affected network, write pause, final trusted height, block ID and root, both genesis hashes and access to old evidence. List unresolved transactions.
2. Isolate previous transaction directories, ledgers and caches. Check genesis and checkpoints even when chain IDs match. Discard old client cursors and refresh network parameters. An `epoch` change alone can reflect an index rebuild.
3. Check [proofs and audit bundles](./audit.md#offline) against trusted roots retained for the old network. Their conclusions apply to that network only. Never resubmit previously signed bytes to a new network.
4. Announce recovery after both sides check the new identity and common block, the index catches up and test accounts and receipts reconcile. Keep affected operations paused until discrepancies are explained.
