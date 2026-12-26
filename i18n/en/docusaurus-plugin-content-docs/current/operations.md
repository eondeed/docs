---
title: Validator and query service operations
slug: /operations
---

During an incident, identify the responding processes, the last confirmed block and the last block processed by the query service. One successful response shows reachability at one instant. Compare successive samples to judge progress.

## Add a local query service {#local}

After both `check_block` comparisons in the [follower restart lab](./nodes.md#restart), run this **before** `stop_lab` in the same Bash session with `LAB`, `V`, `F` and `PATH`. Check that port 28788 is free. The child service listens on loopback and stops at subshell exit.

```bash
(cd "$LAB/src" && go build -mod=readonly -o "$LAB/bin/" ./cmd/rwascan)
(
  rwascan --rpc "validator=$V,follower=$F" --listen 127.0.0.1:28788 \
    >"$LAB/scan.log" 2>&1 &
  SCAN_PID=$!
  trap 'kill "$SCAN_PID" 2>/dev/null || true' EXIT
  API=http://127.0.0.1:28788/api/v1
  for n in {1..15}; do
    if curl -fsS "$API/summary" >/dev/null 2>&1; then break; fi
    sleep 1
  done
  kill -0 "$SCAN_PID"
  for n in 1 2 3; do
    date -u
    curl -fsS "$API/summary" | jq '{height,indexed,epoch,sync_error}'
    curl -fsS "$API/nodes" | jq '.items[] |
      {name,ok,error,head:.status.height,role:.consensus.validator,
       round:.consensus.round,peers:.status.peers,db:.metrics.disk_bytes}'
    sleep 3
  done
)
```

`rwascan` indexes the first RPC in the list in memory. `/nodes` reports both. Expect increasing confirmed heights, a `null` validator on the follower and an index that can close the gap. For `null` metrics, consult the query service and node logs. Leave missing samples unknown.

## Distinguish four incidents {#triage}

| Symptom | Investigation and owner | Recovery signal |
|---|---|---|
| One node offline | Node operator checks process, log, RPC and peers’ `net_info`. Compare network progress at another node. | RPC responds, network identity matches and the node reaches the reference height. |
| Nodes online, no new blocks | Validator operators compare rounds, proposers, voting power and connectivity at the same height. Check clocks and disk waits. | Multiple nodes confirm new blocks with the same ID at a common height. |
| Only a follower lags | Follower operator checks genesis, peer address, `connected`, advertised heights, disk and sync logs. | Block IDs and roots agree for a missed block and a new block. |
| Confirmed but absent from explorer | Query operator checks source RPC, `sync_error`, `indexed`, `epoch` and [per-object flags](./http.md#snapshots). | Index covers the target height. Transaction ID, version and status match the node. |

## Voting power and the four-node lab {#votes}

`consensus_state` reports the weight of prevotes and precommits observed at a height and round. Votes may be nil or split across blocks. Confirmation requires strictly more than two-thirds of total power precommitting to one block in the same round and height. Match the block ID and compare `commit.power` with `commit.total_power` in `block_get`.

Four equal validators need three votes. One can go offline while the rest confirm blocks. A two-by-two split halts confirmation. From the public chain source root in an isolated Docker lab, run `bash scripts/m3_e2e.sh`. It stops and restarts its own test containers. Check convergence across all four nodes and matching roots after replay. Keep failure drills off public services.

## Capacity, alerts and upgrade records {#capacity}

- Sample `node_metrics` twice. Record UTC time, `uptime_ms`, `disk_bytes`, `sync_writes`, `sync_ms`, `db_stalls` and head height. Reset your baseline after restart. `sync_max_ms` is a lifetime maximum and cannot be differenced.
- Within one process lifetime, divide `Δsync_ms` by a positive `Δsync_writes` for average synchronous write duration. Estimate daily growth over a long window and divide free bytes by daily growth for days remaining. Extend the window if growth is nonpositive. Reserve separate replay space.
- Set alert windows from the target interval, observed catch-up rate and local capacity. Route recurring round changes, increasing disk stalls or widening index lag using the table above. Before upgrades record build, genesis hash, confirmed height, block ID, root and baseline. Continue to [recovery and replay](./recovery.md#upgrade).
