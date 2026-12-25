import {existsSync, readFileSync, writeFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const base = process.env.DOCS_PREVIEW === 'github' ? '/docs/' : '/';
const routes = ['','quickstart','sdk','receipts','nodes','http','rpc','reference','ecosystem','faq'];
for (const locale of ['zh','en']) {
  for(const slug of routes) {
    const file = ['build',locale,slug,'index.html'].filter(Boolean).join('/');
    const html = readFileSync(file,'utf8');
    assert(html.includes('25263050046') && html.includes('陶莉'),file+' missing attribution');
    assert(html.includes(base+locale+'/'),file+' missing prefix');
    assert(html.includes(locale==='zh'?'lang="zh-CN"':'lang="en"'),file+' lang');
    if (slug === 'quickstart' || slug === 'ecosystem') {
      assert(html.includes('https://www.npmjs.com/package/@eondeed/sdk'), file+' missing npm link');
    }
    if (slug === 'quickstart') {
      assert(html.replace(/<[^>]+>/g, '').includes('npm install @eondeed/sdk'), file+' missing npm command');
    }
    if (slug) assert(existsSync('i18n/en/docusaurus-plugin-content-docs/current/'+slug+'.md'),slug);
  }
  assert(readdirSync('build/'+locale).some(x=>x.startsWith('search-index') && x.endsWith('.json')),locale+' missing search index');
}
writeFileSync('build/index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EonDeed · 恒契链</title><meta http-equiv="refresh" content="0;url=./zh/"><a href="./zh/">中文</a> · <a href="./en/">English</a></html>');
writeFileSync('build/.nojekyll','');
writeFileSync('build/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>404 · EonDeed</title><h1>404</h1><a href="'+base+'zh/">返回恒契链文档</a> · <a href="'+base+'en/">Back to the docs</a></html>');
console.log('Verified 20 routes, attribution and both search indexes');
