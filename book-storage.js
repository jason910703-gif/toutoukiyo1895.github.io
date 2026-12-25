(function(root){
 'use strict';
 const P=root.SitePublish, file='books-data.js', path=/^assets\/book-[a-z0-9-]+\.(webp|png)$/;
 const same=(a,b)=>a===b||!!(a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]));
 function parse(raw){
  const m=P.decode(raw).match(/^\s*window\.SHELF\s*=\s*(\[[\s\S]*\])\s*;?\s*$/);
  if(!m)throw Error('無法辨識書目，已停止。');
  const arr=JSON.parse(m[1]),ids=new Set();
  if(!Array.isArray(arr)||arr.length>10000)throw Error('書目格式不符');
  for(const b of arr){
   if(!b?.title||!b.id||ids.has(b.id)||Object.values(b).some(v=>typeof v!=='string')||
      (b.cover&&!path.test(b.cover))||(b.url&&!Biblio.storeURL(b.url)))throw Error('書名、代號、封面或連結不符，請檢查書目。');
   ids.add(b.id)
  }
  return arr;
 }
 // Only accept the deterministic, uncompressed archive produced by the old editor.
 async function recover(buf){
  const view=new DataView(buf),files=new Map();let i=0;
  while(i+30<=buf.byteLength&&view.getUint32(i,true)===0x04034b50){
   const len=view.getUint32(i+18,true),start=i+30,end=start+view.getUint16(i+26,true);
   const name=P.decode(new Uint8Array(buf,start,end-start));
   if(files.has(name)||!(name===file||path.test(name))||len>12000000||end+len>buf.byteLength)throw Error('更新包內容不符');
   files.set(name,new Uint8Array(buf,end,len));i=end+len;
  }
  if(!files.has(file)||!same(new Uint8Array(buf),new Uint8Array(await P.zip(files).arrayBuffer())))throw Error('請選擇未重新壓縮的原始 books-update.zip。');
  const list=parse(files.get(file));
  for(const b of list){
   const data=files.get(b.cover);if(!data)continue;
   const png=b.cover.endsWith('.png');
   if(png?!same(data.slice(0,8),Uint8Array.of(137,80,78,71,13,10,26,10)):
      P.decode(data.slice(0,4))!=='RIFF'||P.decode(data.slice(8,12))!=='WEBP')throw Error('封面格式錯誤');
   let str='';for(let j=0;j<data.length;j+=8192)str+=String.fromCharCode(...data.subarray(j,j+8192));
   b.cover='data:image/'+(png?'png':'webp')+';base64,'+btoa(str);
  }
  return list;
 }
 async function save(fs,base,files){
  for(const p of ['index.html','books.html','book-editor.html','data/catalog.js'])if(!await fs.read(p))throw Error('請選擇含 index.html 與 books.html 的網站根目錄。');
  const old=await fs.read(file),next=P.bytes(files.get(file)),list=parse(next);
  if(old===null?base!==null:JSON.stringify(parse(old))!==JSON.stringify(base))throw Error('磁碟書目與開啟時不同。請確認資料夾，先下載備用 ZIP 再重新開啟。');
  if(old===null&&!confirm('網站缺少書目檔。確認要以目前清單建立新檔？'))throw Error('已取消');
  const verify=async(p,d)=>{await fs.write(p,d);if(!same(await fs.read(p),d))throw Error('寫入驗證失敗 '+p)};
  const check=async()=>{if(!same(await fs.read(file),old))throw Error('書目已變更，停止覆蓋。')};
  let backup='';
  if(old){
   const ignore=P.decode(await fs.read('.gitignore')||new Uint8Array());
   if(/^\/?\.local-backups\/\s*$/m.test(ignore)){
    backup='.local-backups/books-'+Date.now()+'-'+crypto.randomUUID()+'.txt';
    await verify(backup,old);
   }else{
    const key='island-books-backup:'+location.pathname;
    localStorage.setItem(key,P.decode(old));
    if(localStorage.getItem(key)!==P.decode(old))throw Error('瀏覽器備份失敗');
    backup='此瀏覽器（最近一版）';
   }
  }
  for(const b of list)if(b.cover){
   const d=files.get(b.cover),saved=await fs.read(b.cover);
   if(d&&!saved)await verify(b.cover,d);
   else if(!saved||d&&!same(saved,d))throw Error('封面遺失或衝突，請重新選圖：'+b.title);
  }
  await check();
  try{await verify(file,next)}
  catch(e){
   const actual=await fs.read(file);
   if(old&&!same(actual,old)&&(same(actual,next)||!actual?.length))await verify(file,old);
   throw e;
  }
  return {list,backup};
 }
 root.BookStorage={parse,recover,save};
})(globalThis);
