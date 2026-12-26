---
title: 自建测试链与运行跟随节点
slug: /nodes
description: 在一台机器上启动验证者和跟随节点，对比同一高度的区块，验证重启后能否补齐离线期间的区块。
---

本页在一台电脑上搭建独立的测试链。先启动一个验证者出块，再让另一个节点通过 P2P 获取和校验区块。最后停止跟随节点，等验证者继续出块，再重启跟随节点，核对它补回的区块。

只想用 SDK 连接现有测试网，可以直接看[快速开始](./quickstart.md)。已有目标网络的接入资料，请先看[接入已有网络](#existing-network)。

本教程依据[公开链源码 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b)。下方浅克隆取得默认分支最新版本，记下实际提交，再核对 `go.mod` 指定的工具链以及 `rwad` 的命令参数。演示网运行版本需另行核实。

## 准备环境 {#prerequisites}

使用 macOS 或 Linux，准备 Bash、Git、Go 1.27.5、curl 和 jq。这里从[恒契链公开源码](https://github.com/eondeed/eondeed)编译节点 `rwad` 和命令行钱包 `rwa`。本机需要三个空闲的 TCP 端口。

| 端口 | 用途 |
| --- | --- |
| 28645 | 验证者的 JSON-RPC |
| 28646 | 跟随节点的 JSON-RPC |
| 28656 | 验证者的 P2P 连接 |

在终端输入 `bash` 打开一个独立的 Bash 会话，按顺序在同一会话中运行下方命令。也可以把所有代码块按顺序保存为 `lab.sh`，在终端运行 `bash lab.sh`。遇到错误时该会话或脚本会退出。记下第一步打印的实验目录，方便查看日志。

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

## 自建测试链 {#local-chain}

先创建接收出块奖励的本地账户。若未设置 `RWA_PASSWORD`，钱包会提示输入两次口令。请使用专门的实验口令。

`rwad testnet` 会为每个出块账户创建一个验证者目录。这里只有一个账户，因此 `node0` 就能自行确认区块。选择这个命令是为了同时生成 P2P 身份和配置，供下一节接入跟随节点。

```bash
OP=$(rwa --json keys new operator | jq -er '.address')
rwad testnet --out "$LAB/chain" --chain-id eondeed-local-1 \
  --operators "$OP" --p2p-port 28656 --block-interval-ms 1000
VALIDATOR="$LAB/chain/node0"
```

记录输出中的链 ID 和创世哈希。每次建链得到的创世哈希都可能不同，即使链 ID 相同。

下面两个查询函数用于读取高度并等待节点追到指定区块。退出时，清理函数会停止本次实验启动的节点。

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

启动验证者，将 P2P 和 RPC 都限制在本机回环地址。等待两次高度输出，第二次应至少增加 2。`PEER` 保存了跟随节点要连接的完整地址，末尾是验证者的 P2P 身份 ID。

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

实验中只有一个验证者，它停机后就不会再出块。若需要多验证者网络，创建新链时给 `--operators` 传入用逗号分隔的不同账户地址，同机启动时给每个节点分配独立的端口。确认区块需要超过三分之二的投票权。

操作账户接收奖励。`validator_key.json` 用于共识签名，验证权来自创世验证者集合。`node_key.json` 标识网络对端。新建 P2P 身份不会获得投票权。若要观察本地节点、搭建查询服务或验证四节点故障场景，在执行下文清理步骤前参阅[运维指南](./operations.md#local)。

## 运行跟随节点 {#follower}

跟随节点校验并保存区块，可以提供 RPC 查询，不提议也不投票。它需要与验证者相同的创世文件和独立的 P2P 身份。

当前 `rwad` 没有单独创建 P2P 身份的命令。这里在临时目录中再运行一次 `testnet`，只取新生成的 `node_key.json`。临时目录中的节点始终不启动。跟随节点的目录中不要放入 `validator_key.json`，也不要复制正在运行的节点的身份文件。

```bash
FOLLOWER="$LAB/follower"
mkdir "$FOLLOWER"
cp "$VALIDATOR/genesis.json" "$FOLLOWER/"
rwad testnet --out "$LAB/identity" --chain-id identity-only \
  --operators "$OP" >"$LAB/identity.log"
mv "$LAB/identity/node0/node_key.json" "$FOLLOWER/"
test ! -e "$FOLLOWER/validator_key.json"
```

跟随节点主动拨号连接 `PEER`，无需另开 P2P 监听端口。下面的检查会确认它追上启动时的链头、本节点的验证者字段为 `null`、两者的节点 ID 不同，且至少有一个已连接的对端。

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

预期看到跟随节点的高度和两行 `true`。在 `$LAB/follower.log` 中，启动日志应显示 `role=只跟随`。

## 核对同一条链和同一个区块 {#verify}

先从两个节点的 [JSON-RPC 接口](./rpc.md)调用 `chain_params`。`diff` 没有输出表示链 ID 和创世哈希一致。将打印出的值与建链时记录的两个值核对。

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

两个节点在不同时刻返回的最新高度可能不同。选定一个高度，等跟随节点追到后，分别用 `rwa block` 调用 `block_get`。检查结果应为 `true`，随后打印相同的区块 ID、高度和状态根。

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

## 重启并补齐区块 {#restart}

只停止跟随节点。让验证者再确认至少四个区块，记下此时的高度，再从原目录重启跟随节点。先核对离线期间的区块，再核对重启后新出的区块。两次比较都应通过，跟随节点的 P2P 身份也应保持不变。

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

实验完成后停止两个进程。确认无需保留数据后，可删除最后打印的实验目录。该目录包含本地账户、节点身份与链数据，请勿上传或提交到仓库。

```bash
stop_lab
trap - EXIT
printf 'Lab: %s\n' "$LAB"
```

停止后若要从创世重新执行历史，保留实验目录和终端，继续[重放检查](./recovery.md#replay)。若另开会话，需要重新设置 `LAB`、`FOLLOWER` 和 `PATH`。

## 接入已有网络 {#existing-network}

现有接入资料中没有可核实的线上测试网 P2P 入口。接入其他网络前，先向运营方确认接入许可、兼容的节点版本、可信的 `genesis.json`、链 ID、创世哈希，以及以 `/p2p/节点ID` 结尾的可达对端地址。还需要一个可信 RPC 地址来比对区块。

1. 使用匹配版本的 `rwad` 和 `rwa`。按[准备环境](#prerequisites)设置独立目录，跳过本地验证者的启动步骤。保留高度查询函数和退出清理函数。
2. 将运营方提供的创世文件放入空的跟随节点目录。按[运行跟随节点](#follower)准备全新的本地身份。若使用临时 `testnet` 生成身份，先执行创建 `OP` 的命令。
3. 将 `PEER` 设为运营方提供的 P2P 地址，`V` 设为用于核对的 RPC 地址，`F` 仍指向本机。启动跟随节点，并把本机查询结果与运营方公布的链 ID、创世哈希和已确认区块逐项比对。同步历史较长的链时，请按实际进度延长等待时间。

只有 RPC 地址时，可使用 SDK 查询和发送交易。同步区块还需要 P2P 连接。验证者集合在创世时固定，启动跟随节点不会获得投票权。

旧节点在 `chain_params` 中可能省略创世哈希。遇到这种情况，上方 `chain_info` 检查将失败，应先按[网络说明](./networks.md#identity)改用 `chain_status` 核对两端标识，不能跳过核对继续同步。

## 常见问题 {#troubleshooting}

| 现象 | 检查方法 |
| --- | --- |
| 启动后等不到高度 | 查看实验目录中的 `validator.log` 或 `follower.log`。确认端口未被占用，配置中的端口与 `PEER` 一致。 |
| 跟随节点找不到身份文件 | 检查 `node_key.json` 是否位于跟随节点的主目录，且启动用户可读。 |
| 节点已连接但高度不增长 | 先确认验证者持续出块，再对比创世哈希。误用临时身份目录中的创世文件会连到另一条链。 |
| 重启报数据库占用 | 确认旧进程已退出，且每个节点使用独立的数据目录。 |
| 区块 ID 或状态根不同 | 停止使用该节点，核对比较高度、节点版本和可信创世文件，保留日志以便排查。 |
