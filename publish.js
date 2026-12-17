/* 發布清單、檔案驗證、備份及 ZIP（不需額外套件）。 */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./site-build.js'):root.SiteBuild);if(typeof module==='object'&&module.exports)module.exports=api;else root.SitePublish=api})(typeof globalThis!=='undefined'?globalThis:this,function(B){
'use strict';
const enc=new TextEncoder(),dec=new TextDecoder();
const bytes=v=>typeof v==='string'?enc.encode(v):v instanceof Uint8Array?v:new Uint8Array(v);
const decode=v=>dec.decode(v);
const dataBytes=src=>{const m=src.match(/^data:image\/(png|jpeg|webp|gif);base64,(.+)$/);if(!m)throw Error('圖片格式無效');return{ext:m[1]==='jpeg'?'jpg':m[1],data:Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))}};
const safeRel=p=>typeof p==='string'&&!p.startsWith('/')&&!/[\\\u0000-\u001f:?]/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
function createAdapter(root){
 async function handle(path,create=false){if(!safeRel(path))throw Error('不安全的檔案路徑');const segments=path.split('/'),last=segments.pop();let dir=root;for(const part of segments)dir=await dir.getDirectoryHandle(part,{create});return{dir,last}}
 return {
  async read(path){try{const {dir,last}=await handle(path);const f=await(await dir.getFileHandle(last)).getFile();return new Uint8Array(await f.arrayBuffer())}catch(e){if(e.name==='NotFoundError')return null;throw e}},
  async write(path,data){const {dir,last}=await handle(path,true),h=await dir.getFileHandle(last,{create:true}),w=await h.createWritable();try{await w.write(bytes(data));await w.close()}catch(e){try{await w.abort()}catch{}throw e}},
  async remove(path){try{const {dir,last}=await handle(path);await dir.removeEntry(last)}catch(e){if(e.name!=='NotFoundError')throw e}}
 }
}
async function diskCatalog(fs,base){
 if(!await fs.read('index.html')||!await fs.read('site-build.js'))throw Error('選錯資料夾：請選新版網站最外層（含 index.html、site-build.js、data、assets）');
 const old=await fs.read('data/catalog.js');if(!old)throw Error('找不到 data/catalog.js');
 let current;try{current=B.parseCatalog(decode(old))}catch{throw Error('本機館藏資料格式無法解析，未寫入任何更新')}
 if(!B.equal(current,base))throw Error('本機館藏已有不同版本。為避免覆蓋新資料，請先匯出草稿備份，重新開啟編輯室並確認差異。');
 return{old,current};
}
async function prepare(fs,base,model,{makeId=()=>crypto.randomUUID()}={}){
 B.assertValid(model,{allowData:true});
 const {old,current}=await diskCatalog(fs,base);
 const converted=new Map(),newAssets=new Map(),copy=B.clone(model);
 async function convert(p){if(!B.dataImage(p))return p;if(converted.has(p))return converted.get(p);const {ext,data}=dataBytes(p);if(!data.length)throw Error('新照片沒有內容');let path='assets/upload-'+makeId()+'.'+ext;if(!B.assetPath(path)||await fs.read(path)||newAssets.has(path))throw Error('產生的圖片路徑衝突，請重試');converted.set(p,path);newAssets.set(path,data);return path}
 for(const r of copy.records){if(Array.isArray(r.images)&&r.images.length){const hasEmbedded=r.images.some(p=>B.dataImage(typeof p==='string'?p:p?.src));if(hasEmbedded){r.images=B.photos(r);for(const p of r.images)p.src=await convert(p.src);r.image=r.images[0].src;r.imageCredit=r.images[0].credit||''}}else if(B.dataImage(r.image))r.image=await convert(r.image)}
 for(const i of copy.issues)if(B.dataImage(i.cover))i.cover=await convert(i.cover);
 if(copy.mapOverlay&&B.dataImage(copy.mapOverlay.image))copy.mapOverlay.image=await convert(copy.mapOverlay.image);
 const check=B.assertValid(copy);
 const missing=[];for(const path of check.paths)if(!newAssets.has(path)){const file=await fs.read(path);if(!file||!file.byteLength)missing.push(path)}
 if(missing.length)throw Error('以下圖片找不到或為空檔，未輸出：\n'+missing.join('\n'));
 let oldIds=base.records.map(r=>r.id);const manifest=await fs.read('records/manifest.json');if(manifest){try{const v=JSON.parse(decode(manifest));if(!Array.isArray(v.ids)||!Array.isArray(v.removed))throw Error();oldIds.push(...v.ids,...v.removed)}catch{throw Error('records/manifest.json 無法讀取，為避免錯誤覆蓋請先檢查檔案')}}
 const generated=B.generate(copy,oldIds),files=new Map([...newAssets,...generated]);
 // 禁止覆蓋非本生成器建立的同名文章。
 for(const path of generated.keys())if(path.startsWith('records/')&&path.endsWith('/index.html')){const prior=await fs.read(path);if(prior&&!decode(prior).includes('<!-- 島都浮世自動產生；'))throw Error('文章頁與其他檔案同名：'+path)}
 files.set('data/catalog.js',B.equal(current,copy)?old:B.fileText(copy)); // 純重建保持原資料位元不變
 return{files,copy,old,paths:check.paths,newAssets:newAssets.size,differences:B.diffs(base,copy)};
}
async function verifyUnchanged(fs,plan){const now=await fs.read('data/catalog.js');if(!now||decode(now)!==decode(plan.old))throw Error('發布準備期間本機資料已變動，已停止，請重新整理編輯室')}
async function backup(fs,plan,{stamp=new Date().toISOString().replace(/[:.]/g,'-')+'-'+Math.random().toString(36).slice(2,8)}={}){
 const ignore=await fs.read('.gitignore');if(!ignore||!decode(ignore).split(/\r?\n/).some(l=>l.trim()==='.local-backups/'||l.trim()==='/.local-backups/'))throw Error('缺少 .gitignore 的 .local-backups/ 忽略規則。請先完整覆蓋 V4 更新包，避免將本機備份上傳。');
 const path='.local-backups/catalog-'+stamp+'.js';if(await fs.read(path))throw Error('備份名稱衝突，已停止');
 await fs.write(path,plan.old);const saved=await fs.read(path);if(!saved||decode(saved)!==decode(plan.old))throw Error('上一版館藏備份驗證失敗，未輸出更新');
 return path;
}
async function apply(fs,plan){
 await verifyUnchanged(fs,plan);const backups=await backup(fs,plan);const prev=new Map(),done=[];
 try{
  await verifyUnchanged(fs,plan);
  for(const [p,data] of plan.files){if(p==='data/catalog.js')await verifyUnchanged(fs,plan);const old=await fs.read(p);if(old&&same(old,bytes(data)))continue;prev.set(p,old);done.push(p);await fs.write(p,data);const check=await fs.read(p);if(!check||!same(check,bytes(data)))throw Error('檔案寫入驗證失敗：'+p)}
 }catch(err){const failed=[];for(const p of done.reverse())try{const old=prev.get(p);if(old===null)await fs.remove(p);else await fs.write(p,old)}catch{failed.push(p)}throw Error('寫入中止：'+err.message+(failed.length?'；部分檔案未能復原：'+failed.join('、'):'；已復原本次已寫入的檔案')+'。館藏備份：'+backups)}
 return{backup:backups,written:done.length};
}
function same(a,b){if(a.byteLength!==b.byteLength)return false;for(let i=0;i<a.byteLength;i++)if(a[i]!==b[i])return false;return true}
// ZIP store，UTF-8 檔名、CRC-32，無第三方 CDN。
const table=Uint32Array.from({length:256},(_,i)=>{let x=i;for(let j=0;j<8;j++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x>>>0});
function crc32(b){let x=0xffffffff;for(const c of b)x=table[(x^c)&255]^(x>>>8);return(x^0xffffffff)>>>0}
function zip(entries){
 const pieces=[],central=[];let pos=0,centralLength=0,n=0;
 for(const [name,value] of entries){if(!safeRel(name))throw Error('ZIP 路徑無效');const data=bytes(value),fn=enc.encode(name),crc=crc32(data);if(data.length>0xffffffff||pos>0xffffffff||fn.length>65535||n>=65535)throw Error('更新包過大');const local=new Uint8Array(30+fn.length),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,0x21,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,fn.length,true);local.set(fn,30);
 const c=new Uint8Array(46+fn.length),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint16(14,0x21,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,fn.length,true);v.setUint32(42,pos,true);c.set(fn,46);
 pieces.push(local,data);central.push(c);pos+=local.length+data.length;centralLength+=c.length;n++}
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,n,true);e.setUint16(10,n,true);e.setUint32(12,centralLength,true);e.setUint32(16,pos,true);return new Blob([...pieces,...central,end],{type:'application/zip'});
}
return{createAdapter,prepare,verifyUnchanged,backup,apply,zip,decode,bytes};
});
