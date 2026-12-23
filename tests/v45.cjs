const test=require('node:test'),a=require('node:assert/strict'),S=require('../editor-storage'),B=require('../site-build'),fs=require('node:fs');
test('草稿保存與重新開啟及清除',async()=>{
 const map=new Map(),storage={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k),removeItem:k=>map.delete(k)};
 const open=()=>S.create('test',{storage,idb:null}),s=open();
 await Promise.all([s.save({savedAt:1}),s.save({savedAt:2,photos:['abc'],body:'正文'})]);
 a.equal((await open().load()).body,'正文');await s.clear();a.equal(await open().load(),null);
});
test('儲存失敗不能回報成功',async()=>{await a.rejects(S.create('fail',{storage:null,idb:null}).save({}))});
test('目錄與網站地圖同步新增、刪除以及逸出文字',()=>{
 const m=B.parseCatalog(fs.readFileSync(__dirname+'/../data/catalog.js','utf8'));m.records.push({...m.records[0],id:'test-archive',title:'<xx>'});
 const e=B.generate(m);a(e.get('archive.html').includes('&lt;xx&gt;'));a(e.get('sitemap.xml').includes('archive.html'));a(e.get('sitemap.xml').includes('about.html'));a.equal((e.get('archive.html').match(/href="records\//g)||[]).length,m.records.filter(r=>!r.demo).length);m.records.pop();a(!B.generate(m).get('archive.html').includes('test-archive'));
});
