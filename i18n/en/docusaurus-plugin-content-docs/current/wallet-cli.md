---
title: Desktop wallet and CLI
slug: /wallet-cli
---

Practice handing over `WR-001`, a fictional receipt for 25 tonnes of copper. Use the desktop wallet on the demo network or complete the CLI lab locally. These routes create separate accounts and receipts. Choose the CLI lab to continue with [offline auditing](./audit.md).

## Desktop route {#desktop}

The table pairs the desktop wallet 0.1.1 workflow with `rwa` commands from [public source 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b). Wallet builds, CLI and SDK ship separately. Check your versions and [network](./networks.md). Keep clients in separate wallet directories.

| Step | Desktop wallet | CLI equivalent |
|---|---|---|
| Set up | [Download the wallet](https://www.eondeed.com/#download). Create test issuer and buyer accounts. Save each encrypted key file. | `keys new`, `keys show` |
| Register | Copy the issuer address from Receive, [claim coins](https://www.eondeed.com/faucet) and register in Overview. Send the buyer 1.5 RWC. Switch to the buyer to register. | `register`, `pay`, `account` |
| Issue | Switch to the issuer. In Issue, select the issuer as initial holder. Fill in fictional form data and choose 3,650 days. Review the fee and back up the package. | `asset issue` |
| Hand over | Use Documents & audit to grant access and deliver the updated file. After the buyer verifies it, transfer from the issuer’s receipt details. | `doc grant`, `doc verify`, `asset transfer` |
| Finish | The buyer reviews holder and version. Select Redeem only to finish the exercise. Check the transaction ID and height. | `asset show`, `asset redeem`, `asset history` |

The desktop form asks for warehouse operator, depositor, location, dates and goods. The CLI example uses a minimal free-form JSON document. The ledger stores a commitment to the document. Redemption includes no warehouse dispatch receipt.

## Set up an isolated lab {#prepare}

Open a separate Bash session in the public chain repository. Use Go, `jq` and a free local port 28745. Run the commands in order in one session. Enter a test passphrase for each account when prompted. Store key backups separately from passwords.

```bash
set -euo pipefail
umask 077
LAB=$(mktemp -d)
printf 'Lab: %s\n' "$LAB"
go build -mod=readonly -o "$LAB/bin/" ./cmd/rwad ./cmd/rwa
export PATH="$LAB/bin:$PATH" RWA_HOME="$LAB/wallet" RWA_RPC=http://127.0.0.1:28745
cd "$LAB"
unset RWA_PASSWORD
for name in operator issuer buyer auditor; do rwa keys new "$name"; done
address_of() { rwa --json keys show "$1" | jq -er '.address'; }
rwad init --home node --operator "$(address_of operator)" \
  --chain-id "wr-$(date +%s)" --alloc "$(address_of issuer):100rwc" \
  --alloc "$(address_of auditor):1rwc"
rwad start --home node --rpc 127.0.0.1:28745 >node.log 2>&1 &
WR_NODE=$!
trap 'kill "$WR_NODE" 2>/dev/null || true' EXIT
for n in {1..30}; do
  if rwa --json status 2>/dev/null | jq -e '.height > 0' >/dev/null; then break; fi
  sleep 1
done
kill -0 "$WR_NODE"
rwa --json status | jq -e 'select(.height > 0) | {chain_id,genesis_hash,height}'
```

Compare the chain ID and genesis hash with the `init` output before continuing. Genesis allocations replace the faucet here. The buyer needs funds to pay the registration fee. One RWC contains 1,000,000 base units. The minimum fee is `base_fee` plus the signed byte count. Registration also adds `register_fee`.

```bash
rwa register --from issuer --wait
rwa pay --from issuer --to buyer --amount 1.5rwc --wait
rwa register --from buyer --wait
rwa register --from auditor --wait
rwa --json account buyer | jq -e '.registered == true'
```

## Issue and deliver the documents {#issue}

```bash
printf '%s\n' '{"number":"WR-001","goods":"Copper","weight_kg":25000}' >wr.json
printf '%s' 'Demo inspection' >inspection.txt
rwa --json asset issue --from issuer --holder issuer --days 3650 \
  --doc wr.json --file inspection.txt --out issuer.pkg.json --wait >issue-receipt.json
ID=$(jq -er '.asset_id' issue-receipt.json)
jq '{txid,asset_id,height,fee,sig_algs}' issue-receipt.json
rwa doc grant --package issuer.pkg.json --as issuer --to buyer --out buyer.pkg.json
rwa doc verify --package buyer.pkg.json --as buyer --show
```

Check the number, goods, weight and attachment. The buyer receives `buyer.pkg.json`. The issuer keeps `issuer.pkg.json`. Verification leaves the ledger at version 0. Granting access does not transfer the receipt, and a delivered copy cannot be recalled.

With the lab’s default threshold, 3,649 days requires one signature and 3,650 days requires two algorithms from the same account. Inspect `sig_algs`. To compare the boundary, use another fictional receipt number and fresh files in a separate lab, or run `bash scripts/m2_e2e.sh` from the source root.

## Transfer and redeem {#redeem}

```bash
rwa --json asset transfer --from issuer --id "$ID" --to buyer --wait >move-receipt.json
rwa --json asset show "$ID" | jq -e --arg b "$(address_of buyer)" \
  '.holder == $b and .version == 1 and .status == "active"'
```

Confirm that the buyer holds the whole receipt at version 1. The next step permanently ends transfers. Use it only for this fictional receipt.

```bash
rwa --json asset redeem --from buyer --id "$ID" --wait >redeem-receipt.json
rwa --json asset history "$ID" | jq '.[] | {version,type,txid,height}'
rwa --json asset show "$ID" | jq -e '.version == 2 and .status == "redeemed"'
```

Keep this session and directory for [exporting proofs](./audit.md#heights). Exiting this Bash session stops the lab node.

## When the outcome is unclear {#retry}

1. Find the original transaction ID in the receipt, error or `rwa tx pending`. Assign it to `TXID` and run `rwa tx "$TXID"`. Wait on pending results. Record the height and stop when confirmed.
2. For a retained local record on the same network, consult the [outcome table](./rpc.md#finality). `rwa tx resend "$TXID"` checks first and resubmits the same bytes if needed. `tx forget` removes the local record only. `--new` creates another transaction.
3. On desktop, check Activity and the explorer first. Do not assume it shares the CLI’s pending records. If records are missing, files are damaged or network identity differs, keep the files and stop issuing.

A key backup restores account access. Signed bytes support resubmission. An encrypted package preserves the document and attachments. An audit bundle supports historical signature checks. A transaction ID cannot recreate the package or private keys.
