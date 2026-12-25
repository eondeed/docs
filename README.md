# EonDeed developer documentation

**Fudan University · Distributed Systems (SOFT620028) · Student ID 25263050046 · Name 陶莉**

[简体中文](README.zh-CN.md) · [Developer center](https://docs.eondeed.com/en/) · [Website](https://www.eondeed.com/) · [TypeScript SDK](https://github.com/eondeed/sdk) · [npm](https://www.npmjs.com/package/@eondeed/sdk)

[![Documentation](https://github.com/eondeed/docs/actions/workflows/pages.yml/badge.svg)](https://github.com/eondeed/docs/actions/workflows/pages.yml)
[![Docusaurus](https://img.shields.io/badge/Docusaurus-3.10.2-24684b)](https://docusaurus.io/)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-417e38)](https://nodejs.org/)

Read a block, issue a test warehouse receipt or run an independent follower. This repository publishes both language editions of the [EonDeed documentation](https://docs.eondeed.com/en/). All examples use test coins and fictional documents.

## Develop

Use Node.js 22+ and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm reference
pnpm start
```

Use `pnpm start:en` for English. Edit the Chinese original in `docs/` and its English counterpart in `i18n/en/docusaurus-plugin-content-docs/current/`. Keep slugs, heading IDs and example code aligned. Update the homepage in `src/pages/`. The runnable Node.js examples are in [static/examples](static/examples). Use a private working directory outside this checkout for key files.

## Check and deploy

```sh
pnpm typecheck
pnpm build
pnpm serve
```

TypeDoc derives both `reference.md` files from the SDK declaration files. Update the SDK dependency and lockfile together, regenerate the pages and review the diff. Search indexes are built during production builds. Test Chinese and English search and direct links under `/zh/` and `/en/`.

Pull requests run the checks. The [Pages workflow](.github/workflows/pages.yml) publishes the static build from `main` to `docs.eondeed.com`. The website and SDK have separate release cycles.
