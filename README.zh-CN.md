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

## 检查与部署

```sh
pnpm typecheck
pnpm build
pnpm serve
```

TypeDoc 从 SDK 类型声明生成两份 `reference.md`。升级 SDK 时同步更新锁文件，重新生成并检查差异。全文搜索索引在生产构建时生成，预览时核对中英文搜索结果及 `/zh/` 和 `/en/` 下的直接访问。

拉取请求执行检查。[Pages 工作流](.github/workflows/pages.yml)从 `main` 构建静态页面，发布到 `docs.eondeed.com`。官网与 SDK 分别发布。
