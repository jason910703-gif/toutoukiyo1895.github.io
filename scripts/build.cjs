// 不用 npm 套件；供手動編輯 catalog.js 後重建、以及 CI 驗證。
'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const B=require('../site-build.js'),P=require('../publish.js');
const root=path.resolve(__dirname,'..'),check=process.argv.includes('--check');
function at(name){const p=path.resolve(root,name);if(!p.startsWith(root+path.sep))throw Error('不安全路徑');return p}
const adapter={async read(name){try{return new Uint8Array(await fs.readFile(at(name)))}catch(e){if(e.code==='ENOENT')return null;throw e}},async write(name,data){const target=at(name);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,P.bytes(data))},async remove(name){await fs.rm(at(name),{force:true})}};
(async()=>{const raw=await adapter.read('data/catalog.js'),model=B.parseCatalog(P.decode(raw));const plan=await P.prepare(adapter,model,model);
 if(check){const differences=[];for(const [p,data] of plan.files){const current=await adapter.read(p);if(!current||!Buffer.from(current).equals(Buffer.from(P.bytes(data))))differences.push(p)}if(differences.length)throw Error('靜態頁與館藏不同步：\n'+differences.join('\n'));console.log('PASS：館藏、全部照片、雜誌關聯及 '+model.records.length+' 個靜態頁均正確');}
 else{const result=await P.apply(adapter,plan);console.log('PASS：已更新 '+result.written+' 個檔案；原館藏備份 '+result.backup)}
})().catch(e=>{console.error(e.message);process.exitCode=1});
