---
title: 验证者与查询服务运维
slug: /operations
---

值班时先回答三个问题。哪个进程仍在运行？网络最近确认了哪个区块？查询服务已处理到哪里？单次请求成功只说明服务曾经响应。用连续的观测判断是否在前进。

## 在本机连接查询服务 {#local}

完成[跟随节点追块实验](./nodes.md#restart)的两次 `check_block` 比较后，在调用 `stop_lab` **之前**执行。使用同一 Bash 会话的 `LAB`、`V`、`F` 和 `PATH`。确认 28788 端口空闲。以下子进程只在本机监听，子会话退出时停止查询服务。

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

`rwascan` 从列表中第一个 RPC 建立内存索引，`/nodes` 展示两者。正常时两个节点的已确认高度随时间增加，跟随节点的 `validator` 为 `null`，索引与链头的差距应能收窄。遇到 `null` 指标，单独查询服务与节点日志，切勿把缺测值换成 0。

## 区分四类中断 {#triage}

| 症状 | 观察和处置 | 恢复标志 |
|---|---|---|
| 单节点离线 | 节点管理员比对本机进程、日志、RPC 和其他节点的 `net_info`。从第二个节点核对全网进度。 | RPC 恢复，链身份一致，节点追到参考高度。 |
| 多节点在线却无新区块 | 验证者运营方对照同一高度的轮次、提议者、投票权和网络连通性，核对时钟与落盘耗时。 | 多个节点重新确认新区块，同高区块 ID 一致。 |
| 只有跟随节点落后 | 跟随节点管理员核对创世、对端地址、`connected` 和对端通告高度。检查磁盘及补块日志。 | 离线期间和重启后的两处区块 ID、状态根均与验证节点相同。 |
| 节点确认，浏览器缺记录 | 查询服务负责人核对源 RPC、`sync_error`、`indexed`、`epoch` 及[对象级同步标志](./http.md#snapshots)。 | 索引覆盖目标高度，详情与节点的交易 ID、版本和状态一致。 |

## 投票权与本地四节点实验 {#votes}

`consensus_state` 报告当前高度及轮次中已收到的预投票和预提交权重。票可能投给不同区块或为空。要确认某个区块，必须在同一高度、同一轮对它的预提交权重严格超过总权重的三分之二。查看 `block_get` 对应区块的 `commit.power` 与 `commit.total_power`，同时核对区块 ID。

四个等权验证者需要三票。一个掉线仍能确认，分成两组各两个就会停在最后确认高度。在独立的本地 Docker 测试环境、公开链源码根目录运行 `bash scripts/m3_e2e.sh`。实验会停止并重启它自己的测试容器。核对分区恢复后四个节点收敛，重放的状态根相同。勿对公共服务执行故障演练。

## 容量、告警与升级前记录 {#capacity}

- 连续取两次 `node_metrics`，记录 UTC 时间、`uptime_ms`、`disk_bytes`、`sync_writes`、`sync_ms`、`db_stalls` 及链头高度。进程重启后重新选基线。`sync_max_ms` 是启动以来最大值，不做差。
- 同进程、写入次数增加时，用 `Δsync_ms / Δsync_writes` 计算每次同步写平均耗时。用长时间窗口的磁盘增长量除以天数，再用可用空间除以日增量估算剩余天数。增量非正时扩大观察窗口。给重放目录另留空间。
- 根据目标间隔、实际追块速度和本地容量设置告警窗口。持续换轮、磁盘停写增多、索引差距扩大时按上表分派。升级前保存构建版本、创世哈希、已确认高度、区块 ID、状态根和基线，进入[恢复与重放](./recovery.md#upgrade)。
