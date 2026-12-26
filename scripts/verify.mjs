import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const base = process.env.DOCS_PREVIEW === 'github' ? '/docs/' : '/';
const routes = ['','networks','quickstart','wallet-cli','sdk','receipts','http','rpc',
  'reference','audit','institutions','nodes','operations','recovery','ecosystem','faq'];
const anchors=text=>[...text.matchAll(/^#{2,6} .*?\{#([\w-]+)\}\s*$/gm)].map(match=>match[1]);
const blocks=text=>[...text.matchAll(/^```([^\n]*)\n([\s\S]*?)^```\s*$/gm)].map(m=>[m[1].trim(),m[2].trim()]);
const examples={quickstart:'query',sdk:'demo',receipts:'check'};
for (const slug of routes.slice(1)) {
  const zh=readFileSync('docs/'+slug+'.md','utf8');
  const en=readFileSync('i18n/en/docusaurus-plugin-content-docs/current/'+slug+'.md','utf8');
  for (const content of [zh,en]) {
    assert.equal(content.match(/^slug:\s*\/(\S+)/m)?.[1],slug,slug+' incorrect route');
    const ids=anchors(content);
    assert(ids.length && new Set(ids).size===ids.length,slug+' missing or duplicate section IDs');
    assert.equal(ids.length,content.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm,'').match(/^#{2,6} /gm)?.length,slug+' heading without a stable ID');
  }
  assert.deepEqual(anchors(zh),anchors(en),slug+' section IDs differ');
  assert.deepEqual(blocks(zh),blocks(en),slug+' code samples differ');
  if (examples[slug]) {
    const path='examples/'+examples[slug]+'.mjs';
    const sample=readFileSync('static/'+path,'utf8').trim();
    assert(blocks(zh).some(([,body])=>body===sample),slug+' differs from '+path);
    for(const locale of ['zh','en']) assert.equal(readFileSync('build/'+locale+'/'+path,'utf8').trim(),sample,path+' missing in build');
    execFileSync(process.execPath,['--check','static/'+path]);
  }
}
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
    if(!slug) {
      for(const page of routes.slice(1)) assert(html.includes('href="'+base+locale+'/'+page+'/"'),locale+' home missing '+page);
    } else {
      for(const id of anchors(readFileSync('docs/'+slug+'.md','utf8'))) assert(html.includes('id="'+id+'"'),file+' missing #'+id);
    }
  }
  const directory='build/'+locale;
  const indexes=readdirSync(directory).filter(x=>x.startsWith('search-index') && x.endsWith('.json'));
  assert(indexes.length,locale+' missing search index');
  const search=indexes.map(file=>readFileSync(directory+'/'+file,'utf8')).join('');
  for(const slug of routes.slice(1)) assert(search.includes('/'+slug+'/'),locale+' search missing '+slug);
}
writeFileSync('build/index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EonDeed · 恒契链</title><meta http-equiv="refresh" content="0;url=./zh/"><a href="./zh/">中文</a> · <a href="./en/">English</a></html>');
writeFileSync('build/.nojekyll','');
writeFileSync('build/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>404 · EonDeed</title><h1>404</h1><a href="'+base+'zh/">返回恒契链文档</a> · <a href="'+base+'en/">Back to the docs</a></html>');
assert(readFileSync('build/index.html','utf8').includes('content="0;url=./zh/"'),'root redirect');
console.log('Verified '+routes.length*2+' routes, home links, root redirect, anchors, examples, attribution and both search indexes');
