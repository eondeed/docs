# 恒契链开发者文档

**复旦大学 · 分布式系统（SOFT620028） · 学号 25263050046 · 姓名 陶莉**

[English](README.md) · [开发者中心](https://docs.eondeed.com/zh/) · [官网](https://www.eondeed.com/) · [TypeScript SDK](https://github.com/eondeed/sdk) · [npm](https://www.npmjs.com/package/@eondeed/sdk)

[![文档构建](https://github.com/eondeed/docs/actions/workflows/pages.yml/badge.svg)](https://github.com/eondeed/docs/actions/workflows/pages.yml)
[![Docusaurus](https://img.shields.io/badge/Docusaurus-3.10.2-24684b)](https://docusaurus.io/)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-417e38)](https://nodejs.org/)

从查询一个区块、签发一张测试仓单到独立运行跟随节点，本仓库维护[恒契链开发者文档](https://docs.eondeed.com/zh/)的中英文版本。练习只用测试币和虚构资料。

## 本地开发

使用 Node.js 22 以上版本与 pnpm 10.28.0。

```sh
pnpm install --frozen-lockfile
pnpm reference
pnpm start
```

英文预览用 `pnpm start:en`。中文正文放在 `docs/`，英文版放在 `i18n/en/docusaurus-plugin-content-docs/current/`。两版文件名、页面路径、章节 ID 和示例代码保持一致。首页位于 `src/pages/`。[可运行示例](static/examples)使用 Node.js，请在仓库之外的独立目录保存密钥文件。

## 同步一篇文档

1. 先判定是协议规则、节点工作树、已发布包还是线上观测。写明适用网络、版本、观测日期和限制。共识规范由[链仓库](https://github.com/eondeed/eondeed/tree/main/docs)维护。草案不进入现网操作步骤。
2. 成对修改两种语言的 Markdown，保留旧 `slug`、显式 `{#id}` 和代码块。命令依赖的环境变量先交代。新增入口同时改 `sidebars.ts`、`src/pages/index.tsx`、`scripts/verify.mjs`，需要时改 `docusaurus.config.ts` 以及英文的 `current.json`、`navbar.json`。
3. 类型参考只改 `scripts/reference.mjs` 和上游声明。站点锁定 `@eondeed/sdk@0.1.1`，TypeDoc 识别包入口，TypeScript 读取声明和引用到的内部类型。更新依赖与锁文件后运行两次 `pnpm reference`，确认第二次生成内容不变。检查可选字段、继承、泛型和未导出依赖。生成的中英文 `reference.md` 一起提交。
4. [快速开始](docs/quickstart.md)、[SDK](docs/sdk.md)、[仓单](docs/receipts.md)中的完整脚本分别与 `query.mjs`、`demo.mjs`、`check.mjs` 同步。复测前确认目标网络。只读查询用 `node query.mjs`。有写入的演练请使用隔离测试链或专用的公开测试网账户，按教程执行初始化、领测试币、运行、核对、原样重跑。在本地链复测时只在临时副本中一起替换 RPC 和链 ID。验收结果为同一仓单的版本 0、1、2，最终已核销，重跑没有重复扣款。不要提交账户文件、口令、资料包、已签交易或日志。

## 检查与部署

```sh
pnpm typecheck
pnpm build
pnpm serve
```

生产构建先重新生成两份参考，再构建中英文站点，最后执行 `scripts/verify.mjs`。正文每种语言 15 篇，加上两个首页共 32 条语言路由。另查根路径跳转到中文、英文入口、课程署名、npm 链接、首页所有入口、章节 ID、代码块、示例语法和两份搜索索引。构建或校验失败时先修源文件，避免直接改 `build/`。自动检查不发送测试交易。

发布前从 `/zh/` 和 `/en/` 分别走一遍仓单、审计与故障恢复。手动验证窄屏导航、语言切换保留主题、旧锚点直达，并分别搜索“核销”和“recovery”。如需验证 GitHub 子路径，运行 `DOCS_PREVIEW=github pnpm build`。它会替换本地构建目录，常规发布前重新运行 `pnpm build`。

拉取请求执行检查。[Pages 工作流](.github/workflows/pages.yml)从 `main` 构建静态页面，发布到 `docs.eondeed.com`。官网与 SDK 分别发布。
