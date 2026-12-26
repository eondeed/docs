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

## Keep both editions in sync

1. Distinguish protocol rules, a source checkout, published packages and observations of a live endpoint. State the network, version, observation date and limits. The [chain repository](https://github.com/eondeed/eondeed/tree/main/docs) maintains protocol specifications. Keep proposals separate from instructions for the current network.
2. Edit both Markdown files together. Preserve the slug, explicit `{#id}` anchors and code blocks. Explain environment variables before use. For new routes update `sidebars.ts`, `src/pages/index.tsx` and `scripts/verify.mjs`. For navigation changes also review `docusaurus.config.ts` and the English `current.json` and `navbar.json`.
3. Change the generator or upstream declarations to correct a type. The site pins `@eondeed/sdk@0.1.1`. TypeDoc identifies public exports and TypeScript reads declarations and their internal dependencies. After updating the dependency and lockfile, run `pnpm reference` twice. The second run should leave the output unchanged. Review optional properties, inheritance, generics and non-exported dependencies. Include both generated `reference.md` files in the change.
4. Keep the complete examples in [Quick start](i18n/en/docusaurus-plugin-content-docs/current/quickstart.md), [SDK](i18n/en/docusaurus-plugin-content-docs/current/sdk.md) and [Receipts](i18n/en/docusaurus-plugin-content-docs/current/receipts.md) identical to `query.mjs`, `demo.mjs` and `check.mjs` respectively. Check the network first. Run `node query.mjs` for a read-only check. For writes use a local test chain or dedicated testnet accounts. Follow the guide to initialize, fund, run, check and rerun. For local tests change both the RPC URL and chain ID in temporary copies. Expect versions 0, 1 and 2 of one receipt, a redeemed final state and no second payment on retry. Keep keys, passwords, packages, signed transactions and logs out of Git.

## Check and deploy

```sh
pnpm typecheck
pnpm build
pnpm serve
```

The production build regenerates the reference, builds both locales and runs `scripts/verify.mjs`. It checks 32 localized routes, comprising 15 articles and a homepage per language. It also checks the root redirect to Chinese, the English entry, course attribution, npm links, homepage destinations, section IDs, code blocks, example syntax and both search indexes. Fix the source of a failure before rebuilding. Verification sends no transactions.

Before release, start at both `/zh/` and `/en/` and walk through receipts, audit and recovery. Test narrow screens, language switching on the same topic and old anchors. Search for “核销” and “recovery”. To check the GitHub subpath, run `DOCS_PREVIEW=github pnpm build`. This replaces the local build directory. Run `pnpm build` again for the normal deployment path.

Pull requests run the checks. The [Pages workflow](.github/workflows/pages.yml) publishes the static build from `main` to `docs.eondeed.com`. The website and SDK have separate release cycles.
