---
title: 桌面钱包与命令行操作
slug: /wallet-cli
---

用虚构仓单 `WR-001` 练习交接 25 吨铜。可以用桌面钱包走演示网，也可以用命令行在本地独立完成。两个练习的账户和仓单各自独立。要做[离线审计练习](./audit.md)，请走命令行路线。

## 桌面钱包路线 {#desktop}

下表按桌面钱包 0.1.1 的功能和[公开链源码 9a7ff1b](https://github.com/eondeed/eondeed/tree/9a7ff1b) 的 `rwa` 命令对照。安装包、CLI 与 SDK 分别发布。核对实际版本和[网络](./networks.md)，避免两个客户端同时打开同一钱包目录。

| 步骤 | 桌面钱包 | CLI 对照 |
|---|---|---|
| 准备 | 从[官网](https://www.eondeed.com/#download)下载钱包。新建发行人、买方两个测试账户，分别另存加密密钥文件。 | `keys new`、`keys show` |
| 登记 | 在“接收”复制发行人地址，[领币](https://www.eondeed.com/faucet)并在“总览”登记。给买方发送 1.5 RWC，切换到买方登记。 | `register`、`pay`、`account` |
| 签发 | 切回发行人，在“签发”中以自己为初始持有人。填写虚构模板字段，存证 3,650 天。核对费用并备份资料包。 | `asset issue` |
| 交接 | 在“资料与审计”追加授权并交付新文件。买方核验资料包后，发行人在仓单详情转让。 | `doc grant`、`doc verify`、`asset transfer` |
| 结束 | 买方在详情核对持有人和版本。仅在演练确定结束时点击“核销”，核对交易 ID 和确认高度。 | `asset show`、`asset redeem`、`asset history` |

桌面表单会要求仓库方、存货人、地点、日期和货物等信息。以下 CLI 案例用自由格式 JSON 演示最少的资料。链上只存资料承诺，核销也没有仓库出库回执。

## 建立独立实验 {#prepare}

在公开链源码根目录打开独立的 Bash 会话，准备 Go、`jq` 和空闲本机端口 28745。以下命令在同一会话按顺序执行。每个账户使用测试口令，提示时输入。备份的密钥和口令应分开存放。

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

先与 `init` 输出逐字比对链 ID 和创世哈希，确认一致再继续。创世分配替代领币。买方收到钱后才能支付登记费。1 RWC 含 1,000,000 个最小单位。最低手续费按 `base_fee` 加已签交易字节数计，登记另加 `register_fee`。

```bash
rwa register --from issuer --wait
rwa pay --from issuer --to buyer --amount 1.5rwc --wait
rwa register --from buyer --wait
rwa register --from auditor --wait
rwa --json account buyer | jq -e '.registered == true'
```

## 签发并交付资料 {#issue}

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

核对编号、品名、重量和附件。买方拿到的是 `buyer.pkg.json`，发行人保留 `issuer.pkg.json`。验证成功后，链上的版本依然是 0。授权本身不转移仓单，发出的副本也无法撤回。

在本例的默认阈值下，3,649 天需要一种签名，3,650 天需要同一账户的两种签名。查看回执 `sig_algs`。若要比较边界，在独立实验中用不同虚构编号和新文件名试签另一张，或在源码根目录单独运行 `bash scripts/m2_e2e.sh`。

## 转让与核销 {#redeem}

```bash
rwa --json asset transfer --from issuer --id "$ID" --to buyer --wait >move-receipt.json
rwa --json asset show "$ID" | jq -e --arg b "$(address_of buyer)" \
  '.holder == $b and .version == 1 and .status == "active"'
```

确认买方持有版本 1 的整张仓单。下一步会永久结束流转，只对这张虚构仓单执行。

```bash
rwa --json asset redeem --from buyer --id "$ID" --wait >redeem-receipt.json
rwa --json asset history "$ID" | jq '.[] | {version,type,txid,height}'
rwa --json asset show "$ID" | jq -e '.version == 2 and .status == "redeemed"'
```

保留当前终端和目录，继续[导出证明](./audit.md#heights)。退出这个独立 Bash 会话会停止实验节点。

## 结果不明时 {#retry}

1. 从回执、报错或 `rwa tx pending` 找到原交易 ID。运行 `rwa tx "$TXID"` 前把 `TXID` 设为该值。待确认时继续查询，已确认时记录高度并结束。
2. 若同一网络上仍有本地待处理记录，按[结果表](./rpc.md#finality)判断能否重发原文。`rwa tx resend "$TXID"` 会先查后按需原样提交。`tx forget` 只删除本地记录。`--new` 会另造交易。
3. 桌面版先查看活动和浏览器，勿假设它使用 CLI 的待处理目录。找不到记录、目录损坏或链身份不一致时，保留文件并停止签发。

密钥备份用于恢复账户，已签交易用于原样重发，加密资料包保存原件和附件，审计证据包用于复核历史签名。四者各有用途。仅凭交易 ID 无法重建资料包或私钥。
