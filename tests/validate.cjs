// 驗證網站根目錄、實際圖片與生成內容。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),B=require('../site-build.js');
const root=path.join(__dirname,'..'),m=B.parseCatalog(fs.readFileSync(path.join(root,'data/catalog.js'),'utf8')),v=B.assertValid(m);
for(const p of v.paths)assert(fs.statSync(path.join(root,p)).size>0,'圖片遺失或空檔 '+p);
for(const f of ['index.html','editor.html']){const s=fs.readFileSync(path.join(root,f),'utf8');for(const x of s.matchAll(/(?:src|href)="([^"]+\.(?:js|css|html))"/g))if(!x[1].startsWith('https:'))assert(fs.existsSync(path.join(root,x[1])),x[1])}
assert(fs.existsSync(path.join(root,'.nojekyll')));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'records/manifest.json'),'utf8'));
for(const [p,data] of B.generate(m,[...(manifest.ids||[]),...(manifest.removed||[])])){assert.equal(fs.readFileSync(path.join(root,p),'utf8'),data,'靜態檔未同步 '+p)}
console.log('PASS：'+m.records.length+' 筆館藏、'+m.issues.length+' 期雜誌、'+v.paths.length+' 個圖片路徑與所有生成頁一致');
