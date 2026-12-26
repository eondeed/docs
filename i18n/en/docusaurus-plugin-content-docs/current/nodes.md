---
title: Run a local chain and a follower
slug: /nodes
description: Start a validator and a follower on one machine, compare confirmed blocks and check that the follower catches up after a restart.
---

Build an isolated test chain on one machine. Start a validator to produce blocks, then connect a second node over P2P to fetch and verify them. Stop the follower, let the validator produce more blocks, and check that the follower catches up after a restart.

To connect an application to the public testnet, see the [quickstart](./quickstart.md). If an operator has already supplied connection details, see [Join an existing network](#existing-network).

This guide follows [public source 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b). The shallow clone below gets the current default branch. Record the actual commit and verify the toolchain in `go.mod` and the `rwad` flags. Check the hosted build separately.

## Prepare the environment {#prerequisites}

Use macOS or Linux with Bash, Git, Go 1.27.5, curl and jq. This exercise builds the node `rwad` and the command-line wallet `rwa` from the [public EonDeed source](https://github.com/eondeed/eondeed). You need three free TCP ports.

| Port | Purpose |
| --- | --- |
| 28645 | Validator JSON-RPC |
| 28646 | Follower JSON-RPC |
| 28656 | Validator P2P |

Type `bash` in a terminal to start a fresh Bash session and run the following blocks in order in that session. You can also save all the code blocks in order as `lab.sh` and run `bash lab.sh` from a terminal. The session or script exits on error. Keep the directory path printed in this first step so you can find the logs.

```bash
set -euo pipefail
umask 077
LAB=$(mktemp -d "${TMPDIR:-/tmp}/eondeed.XXXXXXXX")
printf 'Lab: %s\n' "$LAB"
git clone --depth 1 https://github.com/eondeed/eondeed.git "$LAB/src"
git -C "$LAB/src" rev-parse HEAD
(cd "$LAB/src" && go build -mod=readonly -o "$LAB/bin/" ./cmd/rwad ./cmd/rwa)
export PATH="$LAB/bin:$PATH"
export RWA_HOME="$LAB/wallet"
V=http://127.0.0.1:28645
F=http://127.0.0.1:28646
```

## Start a local test chain {#local-chain}

Create a local account to receive block rewards. Unless `RWA_PASSWORD` is set, the wallet prompts you for a password twice. Use a password dedicated to this exercise.

`rwad testnet` creates a validator directory for each operator address. With just one address, `node0` can confirm blocks on its own. This command also creates a P2P identity and network configuration so the follower can connect later.

```bash
OP=$(rwa --json keys new operator | jq -er '.address')
rwad testnet --out "$LAB/chain" --chain-id eondeed-local-1 \
  --operators "$OP" --p2p-port 28656 --block-interval-ms 1000
VALIDATOR="$LAB/chain/node0"
```

Record the chain ID and genesis hash from the output. Two chains can share an ID and have different genesis hashes.

The next two helpers read the block height and wait for a node to reach a target height. The exit handler stops the nodes started in this exercise.

```bash
height() {
  rwa --rpc "$1" --json status | jq -er '.height'
}
wait_height() {
  local h i
  for ((i=0; i<60; i++)); do
    if h=$(height "$1" 2>/dev/null) && (( h >= $2 )); then
      printf '%s height %s\n' "$1" "$h"
      return 0
    fi
    sleep 1
  done
  printf 'Timeout waiting for %s at height %s\n' "$1" "$2" >&2
  return 1
}
stop_lab() {
  if [[ -n ${FPID:-} ]]; then kill "$FPID" 2>/dev/null || true; fi
  if [[ -n ${VPID:-} ]]; then kill "$VPID" 2>/dev/null || true; fi
  wait
}
VPID=''
FPID=''
trap stop_lab EXIT
```

Start the validator with both P2P and RPC bound to loopback. The second height printed should be at least two blocks above the first. The `PEER` variable holds the full address for the follower, ending in the validator’s P2P ID.

```bash
rwad start --home "$VALIDATOR" --rpc "${V#http://}" \
  --p2p-listen /ip4/127.0.0.1/tcp/28656 >"$LAB/validator.log" 2>&1 &
VPID=$!
wait_height "$V" 2
kill -0 "$VPID"
wait_height "$V" $(( $(height "$V") + 2 ))
VID=$(rwa --rpc "$V" --json peers | jq -er '.node_id')
PEER="/ip4/127.0.0.1/tcp/28656/p2p/$VID"
```

With one validator, block production stops whenever that validator goes offline. To create a new network with more validators, pass separate operator addresses as a comma-separated list to `--operators`. Assign distinct ports to nodes on the same host. A block needs more than two thirds of the voting power to be confirmed.

The operator account receives rewards. `validator_key.json` signs consensus messages and the genesis validator set assigns voting power. `node_key.json` identifies a network peer. A new P2P identity confers no votes. To monitor local nodes, add a query service or explore a four-node failure scenario, follow the [operations guide](./operations.md#local) before cleanup.

## Run a follower {#follower}

A follower verifies and stores blocks and can serve RPC queries. It neither proposes blocks nor votes. It needs the validator’s genesis file and its own P2P identity.

The current `rwad` CLI has no standalone command for generating a P2P identity. Run `testnet` once more in a temporary directory and move only the new `node_key.json` into the follower’s directory. Never start the temporary node. Keep `validator_key.json` out of the follower’s directory and never copy the identity of a running node.

```bash
FOLLOWER="$LAB/follower"
mkdir "$FOLLOWER"
cp "$VALIDATOR/genesis.json" "$FOLLOWER/"
rwad testnet --out "$LAB/identity" --chain-id identity-only \
  --operators "$OP" >"$LAB/identity.log"
mv "$LAB/identity/node0/node_key.json" "$FOLLOWER/"
test ! -e "$FOLLOWER/validator_key.json"
```

The follower dials `PEER` directly and needs no inbound P2P port. The checks below wait for the follower to reach the validator’s initial height, verify that its validator field is `null`, compare the two node IDs and check for at least one connected peer.

```bash
start_follower() {
  rwad start --home "$FOLLOWER" --rpc "${F#http://}" \
    --peers "$PEER" >>"$LAB/follower.log" 2>&1 &
  FPID=$!
}
start_follower
wait_height "$F" "$(height "$V")"
kill -0 "$FPID"
rwa --rpc "$F" --json consensus | jq -e 'has("validator") and .validator == null'
FID=$(rwa --rpc "$F" --json peers | jq -er '.node_id')
test "$VID" != "$FID"
rwa --rpc "$F" --json peers | jq -e 'any(.peers[]; .connected)'
```

Expect a height and two lines that say `true`. The startup entry in `$LAB/follower.log` should show `role=只跟随`, meaning the node only follows the chain.

## Compare the chain and a confirmed block {#verify}

Call `chain_params` on both [JSON-RPC endpoints](./rpc.md). A silent `diff` means the chain ID and genesis hash match. Compare the printed values with the ones you recorded at genesis.

```bash
chain_info() {
  curl -fsS -H 'Content-Type: application/json' \
    -d '{"jsonrpc":"2.0","id":1,"method":"chain_params"}' "$1" |
    jq -cer '.result | select(.chain_id and .genesis_hash) | {chain_id, genesis_hash}'
}
chain_info "$V" >"$LAB/expected.json"
chain_info "$F" >"$LAB/actual.json"
diff -u "$LAB/expected.json" "$LAB/actual.json"
cat "$LAB/actual.json"
```

The latest height can change between two requests. Pick a fixed height, wait for the follower to reach it and call `block_get` through `rwa block` on both nodes. Expect `true` followed by the matching block ID, height and state root.

```bash
check_block() {
  local H=$1
  wait_height "$F" "$H"
  for endpoint in "$V" "$F"; do
    rwa --rpc "$endpoint" --json block "$H" |
      jq -ce '{id, height: .header.height, root: .header.state_root}'
  done >"$LAB/blocks.jsonl"
  jq -es --argjson h "$H" \
    'length == 2 and .[0] == .[1] and .[0].height == $h and
     .[0].id != null and .[0].root != null' "$LAB/blocks.jsonl"
  head -n 1 "$LAB/blocks.jsonl"
}
check_block $(( $(height "$V") + 2 ))
```

## Restart and catch up {#restart}

Stop only the follower. Let the validator confirm at least four more blocks, record its height, then restart the follower from the same directory. Compare a block it missed and another produced after it restarted. Both comparisons should pass, and the follower should retain its P2P ID.

```bash
kill "$FPID"
wait "$FPID"
FPID=''
wait_height "$V" $(( $(height "$V") + 4 ))
TARGET=$(height "$V")
start_follower
check_block "$TARGET"
test "$(rwa --rpc "$F" --json peers | jq -er '.node_id')" = "$FID"
check_block $(( $(height "$V") + 2 ))
```

Stop both processes when finished. Once you no longer need the data, you can remove the printed lab directory. It contains local account files, node identities and chain data. Keep it out of uploads and source control.

```bash
stop_lab
trap - EXIT
printf 'Lab: %s\n' "$LAB"
```

After shutdown, retain the lab directory and session for the [genesis replay check](./recovery.md#replay). Set `LAB`, `FOLLOWER` and `PATH` again if you open a new session.

## Join an existing network {#existing-network}

This guide has no verified public P2P endpoint for the hosted testnet. Before joining another network, confirm access with its operator. Obtain a compatible node version, a trusted `genesis.json`, the chain ID, the genesis hash and a reachable peer address ending in `/p2p/PEER_ID`. You also need a trusted RPC endpoint for comparison.

1. Use compatible `rwad` and `rwa` binaries. Set up an isolated directory as in [Prepare the environment](#prerequisites). Skip starting a local validator. Keep the height helpers and the exit handler.
2. Place the operator’s genesis file in an empty follower directory. Prepare a new local identity as in [Run a follower](#follower). If using a temporary `testnet` to generate that identity, first run the command that sets `OP`.
3. Set `PEER` to the supplied P2P address and `V` to the reference RPC endpoint. Keep `F` pointed at your local node. Start the follower and compare its chain ID, genesis hash and confirmed blocks with the operator’s published values. Increase the wait time if the network has a long history to sync.

An RPC endpoint supports SDK queries and transaction submission. A follower also needs P2P to sync blocks. The validator set is fixed at genesis, so a follower gains no voting power.

Older nodes can omit the genesis hash in `chain_params`. The `chain_info` check above then fails. Use `chain_status` as described in [network checks](./networks.md#identity) to verify both endpoints before proceeding.

## Troubleshooting {#troubleshooting}

| Symptom | Check |
| --- | --- |
| Timeout waiting for a height | Inspect `validator.log` or `follower.log` in the lab directory. Check for port conflicts and make sure the P2P port matches `PEER`. |
| Missing node identity | Check that the follower’s home directory contains `node_key.json` and the process can read it. |
| Connected, but height stays flat | Check that the validator is producing blocks and compare genesis hashes. The temporary identity directory contains a different chain’s genesis file. |
| Database locked on restart | Wait for the previous process to exit. Each node needs its own data directory. |
| Block IDs or state roots differ | Stop using the node. Verify the height, software version and trusted genesis file. Keep the logs for diagnosis. |
