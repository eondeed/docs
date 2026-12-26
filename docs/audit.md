---
title: 历史核验与离线审计
slug: /audit
---

沿用[命令行练习](./wallet-cli.md#prepare)的同一个 Bash 会话和目录。`ID` 是 `WR-001` 的链上资产 ID。节点仍在本机运行。`buyer` 已核销仓单，`auditor` 已登记但尚未获资料授权。分析三类问题时，分别记录证据来源。

| 想核实的事实 | 输入 | 结论边界 |
|---|---|---|
| 某高度的持有人是谁？ | `asset show` 或 `asset_get`，附高度 | 节点返回的记录。独立验证还需同高度的状态证明与可信状态根。 |
| 原件是否匹配？ | 有权解密的账户、资料包、状态证明 | 承诺与内容一致。附件需要逐件核对。 |
| 每次流转是否有授权？ | 逐笔已签交易、登记公钥、包含证明、区块头和最终状态证明 | 检查签名、版本与状态重建。区块头来源需另核。 |

## 找到两个核验高度 {#heights}

```bash
rwa --json asset history "$ID" >history.json
jq -e 'map(.type) == ["ISSUE","TRANSFER","REDEEM"]' history.json
FIRST=$(jq -er '.[0].height' history.json)
LAST=$(jq -er '.[2].height' history.json)
for H in "$FIRST" "$LAST"; do
  rwa --json asset show "$ID" --height "$H" | jq '{height,holder,status,version}'
done
```

本例逐笔等待确认，签发高度应是发行人持有的 `active` 版本 0，核销高度是买方持有的 `redeemed` 版本 2。与签发、转让和核销回执的三个交易 ID 对照。若只有浏览器数据，先查[索引进度与快照](./http.md#snapshots)。

## 授权审计方并导出证据 {#collect}

资料持有人确认审计方地址后，在新副本中追加授权。核对原文和附件需解密权限。只核对链上授权历史时无需读取货物原文。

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

`cmp` 成功时没有输出。`plain.json` 含资料和随机盐，应限制访问。它只带附件清单。`auditor.pkg.json` 才含加密附件。只把允许披露的副本交给审计方。`final.bundle.json` 保存复核历史所需的链上证据。

第一次输出应包含三步，`checks.step_headers` 为 `same_node_as_evidence`。同一节点提供了证据与区块头，`valid: true` 表示这些数据内部一致。

## 获取参照并断网复核 {#offline}

以下命令在联网阶段读取两个区块。实验默认使用同一节点，演示文件如何配对。若有独立验证的节点，先核对其网络，再将 `AUDIT_RPC` 指向它。正式复核应将两份区块 ID 和状态根与独立保管的可信记录核对，并注明取得时间和来源。

```bash
SOURCE=${AUDIT_RPC:-$RWA_RPC}
rwa --rpc "$SOURCE" --json block "$FIRST" >first.block.json
rwa --rpc "$SOURCE" --json block "$LAST" >last.block.json
jq '{id,height:.header.height,root:.header.state_root}' first.block.json last.block.json
ROOT_ISSUE=$(jq -er '.header.state_root' first.block.json)
ROOT_END=$(jq -er '.header.state_root' last.block.json)
```

以下步骤使用已保存的资料、证明和参照根，可以断开网络。`--height` 固定核验高度。保留审计方本地密钥，只在核对附件时解锁。

```bash
rwa proof verify --file issue.proof.json --root "$ROOT_ISSUE"
rwa --json doc verify --plain plain.json --height "$FIRST" \
  --proof issue.proof.json --root "$ROOT_ISSUE" | jq '{valid,files_unchecked}'
rwa doc verify --package auditor.pkg.json --as auditor --height "$FIRST" \
  --proof issue.proof.json --root "$ROOT_ISSUE"
rwa --json asset audit --file final.bundle.json --height "$LAST" \
  --root "$ROOT_END" | jq '{valid,checks,asset:.asset.id}'
```

核对输出资产 ID 与 `ID` 一致。明文途径显示 `files_unchecked` 为 1。用资料包核验会检查附件的长度与摘要。离线审计应显示 `state_root_source: flag` 和 `step_headers: not_checked`，只指定了截止高度的根。

恢复网络后，可向独立节点逐个比对证据包里的区块头。使用 `rwa --rpc "$SOURCE" --json asset audit --file final.bundle.json --height "$LAST"`，这次省略 `--root`。`compared_with_node` 表示执行了比对，是否独立取决于所选节点。

## 验证失败时 {#failures}

下面只修改测试副本。保持原文件不动，确认重量由 25,000 改为 25,001 后核验失败，错误应指向承诺不一致。

```bash
jq '.document.weight_kg=25001' plain.json >changed.json
if rwa doc verify --plain changed.json --proof issue.proof.json --root "$ROOT_ISSUE"; then
  echo "Unexpected match" >&2
  exit 1
fi
```

- 未授权时核对当前账户和副本的收件人。请已授权方另行交付，切勿索取其密钥。
- 状态根或高度不相符时暂停出具结论。核对网络、资产 ID、证明高度和参考区块，保留冲突证据。
- 只有单一数据源时，报告应明确来源。货物存在、是否已交付及现实争议仍需[机构凭证](./institutions.md#exceptions)。完成实验后退出专用 Bash 会话。
