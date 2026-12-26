---
title: 恒契链生态
slug: /ecosystem
description: 按任务选择钱包、区块浏览器、SDK 或节点，了解各个项目的分工和公开源码入口。
---

第一次体验恒契链，可以用桌面钱包签发一张测试仓单，再用区块浏览器核对持有人。要把同一流程接入自己的应用，可以从 [SDK 教程](./sdk.md)开始。

## 按任务选择工具 {#tools}

| 目标 | 使用的工具 | 如何核对结果 |
| --- | --- | --- |
| 领取测试币、登记账户 | 从[官网](https://www.eondeed.com/)下载钱包，复制收款地址到[领币页](https://www.eondeed.com/faucet)，到账后在钱包登记 | 按交易 ID 查询到账和登记两笔交易，按地址查看账户状态。详见[快速开始](./quickstart.md)。 |
| 签发和转让仓单 | 用钱包或 SDK 签发，单独保存加密资料包 | 在[区块浏览器](https://explorer.eondeed.com/)按仓单 ID 核对持有人和状态，再按[仓单流程](./receipts.md)核验资料包。 |
| 在应用中查询和提交交易 | 通过 [HTTP 查询](./http.md)读取区块和历史记录，通过 [JSON-RPC](./rpc.md)提交已签名交易 | 检查链 ID、交易 ID 和确认高度。调用参数和返回值见 [TypeScript 类型](./reference.md)。 |
| 独立核验区块 | 按[节点教程](./nodes.md)在本机启动测试链和跟随节点 | 对比两个节点在同一高度的区块 ID 和状态根。 |

## 项目与公开入口 {#projects}

| 项目 | 职责 | 公开入口 |
| --- | --- | --- |
| 官网 `site` | 介绍测试网，提供钱包下载和测试币申领页面 | [官网](https://www.eondeed.com/) · [领取测试币](https://www.eondeed.com/faucet) |
| 区块浏览器 `explorer` | 展示区块、交易、账户、仓单和节点，数据来自 `rwascan` | [在线查询](https://explorer.eondeed.com/) · [前端源码](https://github.com/eondeed/explorer) |
| 桌面钱包 `wallet` | 本地管理密钥，登记账户，签署交易并核验仓单资料包 | [下载钱包](https://www.eondeed.com/#download) · [钱包源码](https://github.com/eondeed/wallet) |
| 共享组件 `web-kit` | 提供界面组件、格式化工具和中英文文案 | [组件源码](https://github.com/eondeed/web-kit) |
| TypeScript SDK `sdk` | 用 `@eondeed/sdk` 查询链上数据、签名和发送交易 | [SDK 源码](https://github.com/eondeed/sdk) · [npm](https://www.npmjs.com/package/@eondeed/sdk) · [版本记录](https://github.com/eondeed/sdk/releases) |
| 测试网模拟器 `simulator` | 用虚构货物资料演示仓单流转 | [在浏览器查看带“模拟测试”标记的仓单](https://explorer.eondeed.com/assets) |
| 链与后端 `eondeed` | 包含节点 `rwad`、命令行钱包 `rwa`、查询服务 `rwascan`、领币服务 `rwafaucet` 和压测工具 `rwabench` | [链源码](https://github.com/eondeed/eondeed) |
| 开发者文档 `docs` | 维护中英文教程、接口说明和类型参考 | [文档源码](https://github.com/eondeed/docs) |

## 核对规则和工具版本 {#versions}

| 谁在核对 | 首选依据 | 需要记录的版本 |
|---|---|---|
| 节点开发者 | [中文协议规格 v1.1](https://github.com/eondeed/eondeed/blob/9a7ff1b/docs/02-%E5%8D%8F%E8%AE%AE%E8%A7%84%E6%A0%BC-v1.1.md)、[节点源码](https://github.com/eondeed/eondeed/tree/9a7ff1b)和对应测试 | 源码提交、创世参数和实际运行版本。 |
| 应用开发者 | SDK 包的公开声明决定[类型参考](./reference.md)。[查询服务](./http.md)和[节点 RPC](./rpc.md)分别定义原始响应。 | 本站按 `@eondeed/sdk@0.1.1` 生成。另记实际网关和服务构建，核对可选字段。 |
| 钱包用户 | [桌面钱包和 CLI](./wallet-cli.md)分别管理本地账户、回执和资料。 | 记录安装包版本和 CLI 对应源码，独立备份。 |
| 机构和审计方 | [机构对账](./institutions.md)对应业务单据，[历史审计](./audit.md)对应授权与状态证明。 | 记录网络、截止高度、可信根来源、核验工具和日期。 |

遇到差异时，先按[版本和网络](./networks.md#versions)定位。接口字段由相应服务维护，SDK 对外签名由 SDK 包维护，教程与翻译由文档仓维护。反馈时提供脱敏后的请求、响应、版本和最短复现步骤。

## 如何理解模拟测试记录 {#simulation}

在[仓单列表](https://explorer.eondeed.com/assets)中打开一张带“模拟测试”标记的仓单，按时间查看签发、转让和核销交易。每一笔都有测试网交易 ID 和所在区块。模拟器使用虚构货物资料，浏览器展示的摘要保存在链下。

核对持有人或核销状态时，查看链上记录。要核对原始资料和附件，还需要获得授权的[加密资料包](./receipts.md)。只看模拟摘要无法验证原文。

[HTTP 模拟标识](./http.md#simulation)可随服务端名单变化。标记、摘要和链上承诺的来源不同。未显示标记的测试仓单同样不能用来证明实物存在。
