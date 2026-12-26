---
title: Historical checks and offline audits
slug: /audit
---

Continue in the same Bash session and directory as the [CLI lab](./wallet-cli.md#prepare). `ID` holds the ledger ID for `WR-001`. The local node is running. The buyer has redeemed the receipt. The auditor is registered but has no document access yet. Record the source for each kind of evidence.

| Question | Evidence | Scope of the conclusion |
|---|---|---|
| Who held it at a given height? | `asset show` or `asset_get` with the height | A node’s report. Independent verification also needs a proof and a trusted root at that height. |
| Does the document match? | Authorized account, encrypted package and state proof | The commitment matches the contents. Check each attachment as well. |
| Was every step authorized? | Signed transactions, registered keys, inclusion proofs, headers and final state proof | Check signatures, versions and reconstructed state. Establish header provenance separately. |

## Locate the two checkpoints {#heights}

```bash
rwa --json asset history "$ID" >history.json
jq -e 'map(.type) == ["ISSUE","TRANSFER","REDEEM"]' history.json
FIRST=$(jq -er '.[0].height' history.json)
LAST=$(jq -er '.[2].height' history.json)
for H in "$FIRST" "$LAST"; do
  rwa --json asset show "$ID" --height "$H" | jq '{height,holder,status,version}'
done
```

This lab waits after each submission. Expect the issuer to hold `active` version 0 at issuance and the buyer to hold `redeemed` version 2 at redemption. Match all three transaction IDs to the saved receipts. With only explorer data, check [index progress and snapshots](./http.md#snapshots) first.

## Authorize the auditor and export evidence {#collect}

After confirming the auditor’s address, a reader of the existing package grants access in a new copy. Opening the document and attachments requires decryption rights. The on-chain authorization audit can proceed without the underlying goods document.

```bash
rwa doc grant --package buyer.pkg.json --as buyer --to auditor --out auditor.pkg.json
mkdir extracted
rwa doc verify --package auditor.pkg.json --as auditor --height "$FIRST" \
  --out plain.json --files-dir extracted
cmp inspection.txt extracted/inspection.txt
rwa proof get --asset "$ID" --height "$FIRST" --out issue.proof.json
rwa --json asset audit "$ID" --height "$LAST" --out final.bundle.json >audit-result.json
jq '{valid,checks,steps:(.steps | length)}' audit-result.json
```

A successful `cmp` prints nothing. Restrict access to `plain.json`, which contains the document and random salt. It includes only an attachment manifest. The encrypted files are in `auditor.pkg.json`. Deliver only approved copies. `final.bundle.json` carries the ledger evidence for the historical audit.

Expect three steps and `same_node_as_evidence` in `checks.step_headers`. One node supplied the evidence and headers. Here `valid: true` means the data is internally consistent.

## Obtain reference roots and verify offline {#offline}

Read both blocks while online. The lab defaults to one node to demonstrate file pairing. If an independently verified node is available, check its identity first and set `AUDIT_RPC` to its endpoint. For independent review, match both block IDs and state roots to separately held trusted records and note the time and source.

```bash
SOURCE=${AUDIT_RPC:-$RWA_RPC}
rwa --rpc "$SOURCE" --json block "$FIRST" >first.block.json
rwa --rpc "$SOURCE" --json block "$LAST" >last.block.json
jq '{id,height:.header.height,root:.header.state_root}' first.block.json last.block.json
ROOT_ISSUE=$(jq -er '.header.state_root' first.block.json)
ROOT_END=$(jq -er '.header.state_root' last.block.json)
```

The following steps use saved files, proofs and reference roots and can run offline. `--height` pins the expected height. Keep the auditor’s key local and unlock it only to check the attachments.

```bash
rwa proof verify --file issue.proof.json --root "$ROOT_ISSUE"
rwa --json doc verify --plain plain.json --height "$FIRST" \
  --proof issue.proof.json --root "$ROOT_ISSUE" | jq '{valid,files_unchecked}'
rwa doc verify --package auditor.pkg.json --as auditor --height "$FIRST" \
  --proof issue.proof.json --root "$ROOT_ISSUE"
rwa --json asset audit --file final.bundle.json --height "$LAST" \
  --root "$ROOT_END" | jq '{valid,checks,asset:.asset.id}'
```

Match the returned asset ID to `ID`. The plaintext check reports `files_unchecked` as 1. The encrypted package check verifies attachment length and digest. Expect `state_root_source: flag` and `step_headers: not_checked` for the offline audit. Only the terminal root was supplied.

To compare each header with an independent node after reconnecting, run `rwa --rpc "$SOURCE" --json asset audit --file final.bundle.json --height "$LAST"` without `--root`. The result `compared_with_node` records the comparison. Independence depends on which node you chose.

## Interpret failures {#failures}

Change only a disposable copy. The original stays intact. With the weight changed from 25,000 to 25,001, expect a commitment mismatch.

```bash
jq '.document.weight_kg=25001' plain.json >changed.json
if rwa doc verify --plain changed.json --proof issue.proof.json --root "$ROOT_ISSUE"; then
  echo "Unexpected match" >&2
  exit 1
fi
```

- For missing authorization, check the active account and package recipients. Request a new copy from an authorized reader. Never ask for their key.
- With a mismatched root or height, stop the review. Check the network, asset ID, proof height and reference block. Preserve the conflicting evidence.
- Disclose a single source in the report. Inventory, physical delivery and disputes require [institutional records](./institutions.md#exceptions). Exit the dedicated Bash session when the lab is complete.
