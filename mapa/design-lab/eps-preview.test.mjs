import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const html=readFileSync(new URL('./eps-preview.html',import.meta.url),'utf8');
const css=readFileSync(new URL('./eps-preview.css',import.meta.url),'utf8');
test('EPS preview isolated, labelled and references original assets',()=>{
  assert.match(html,/DATOS FICTICIOS/);assert.match(html,/noindex,nofollow/);assert.match(html,/logo-elesfit\.png/);
  assert.match(html,/ranking provisional/);assert.match(html,/Sin premios físicos confirmados/);
  assert.doesNotMatch(html,/<script|<form|https?:/i);
  for(const [,path] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(existsSync(new URL(path,import.meta.url)),path);
  assert.ok(existsSync(new URL('../../assets/leandro-training.webp',import.meta.url)));
  assert.match(css,/var\(--ef-font-title\)/);assert.match(css,/var\(--ef-font-number\)/);
});
