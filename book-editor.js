(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const {fields,cover,storeURL,parseHTML,parseText}=Biblio;
 let base=window.SHELF??null,books=structuredClone(base||[]);
 let current=-1,picture='',dirty=false,pending=false,busy=false;
 function say(msg){$('status').textContent=msg}
 function preview(){$('preview').replaceChildren(cover({cover:picture,title:$('title').value||'島都浮世'}))}
 function openBook(i){
  if(busy||dirty&&!confirm('捨棄這一本尚未儲存的修改？')){$('pick').value=current;return}
  current=i;
  const b=books[i]||{};
  $('pick').replaceChildren(new Option('新增書籍',-1),...books.map((item,j)=>new Option(item.title,j)));
  $('pick').value=i;$('del').disabled=i<0;
  for(const k of fields)$(k).value=b[k]||'';
  for(const k of ['upload','paste','htmlFile'])$(k).value='';
  picture=b.cover||'';dirty=false;preview();
  say(pending?'尚未寫入，請按「儲存書櫃到本機」。':'填妥後按「儲存書櫃到本機」，選擇含 index.html 的網站資料夾。');
 }
 $('pick').onchange=e=>openBook(+e.target.value);
 $('newBook').onclick=()=>openBook(-1);
 fields.forEach(k=>$(k).oninput=()=>{dirty=true;if(k==='title'&&!picture)preview()});
 window.addEventListener('beforeunload',e=>{if(dirty||pending||busy){e.preventDefault();e.returnValue=''}});
 async function run(fn){
  if(busy)return;
  busy=true;
  document.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=true);
  say('處理中…');
  try{await fn()}catch(e){say(e.name==='AbortError'?'操作已取消或被系統阻擋，請保留分頁並檢查檔案。':e.message||'操作失敗，請保留本頁。')}
  finally{busy=false;document.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=false);$('del').disabled=current<0}
 }
 function fill(data){
  let n=0;
  for(const k of fields)if(data[k]&&!$(k).value.trim()){$(k).value=data[k];n++}
  if(n)dirty=true;
  preview();say(n?'帶入 '+n+' 欄，請核對書名、作者與版本。':'未找到能填入空欄的資料，請手動輸入。');
 }
 $('parseBook').onclick=()=>run(async()=>{
  const f=$('htmlFile').files[0];
  if(f&&f.size>10000000)throw Error('網頁檔案過大，請改貼文字。');
  fill(f?parseHTML(await f.text()):parseText($('paste').value));
  $('htmlFile').value='';
 });
 $('upload').onchange=()=>{
  const f=$('upload').files[0];if(!f)return;
  run(async()=>{
   if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>12000000)throw Error('請選 12 MB 內的 JPG、PNG 或 WebP。');
   const img=await createImageBitmap(f);
   try{
    const canvas=document.createElement('canvas'),scale=Math.min(1,960/Math.max(img.width,img.height));
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const src=canvas.toDataURL('image/webp',.86);
    if(!src.startsWith('data:image/'))throw Error('轉檔失敗');
    picture=src;dirty=true;preview();say('封面已處理，請填寫封面來源。');
   }finally{img.close()}
  })
 };
 $('removeCover').onclick=()=>{picture='';dirty=true;$('upload').value='';preview()};
 $('book').onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const b=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]));
  if(!b.title)return say('請填寫書名。');
  if(b.url&&!(b.url=storeURL(b.url)))return say('請檢查商品網址，或留空。');
  if(picture&&!b.credit)return ($('credit').focus(),say('請填寫封面來源或授權說明。'));
  b.cover=picture;b.id=books[current]?.id||crypto.randomUUID();
  const i=current<0?books.length:current;books[i]=b;
  dirty=false;pending=true;openBook(i);$('status').focus();
 };
 $('del').onclick=()=>{
  if(current>=0&&confirm('從待發布書櫃移除「'+books[current].title+'」？')){
   books.splice(current,1);pending=true;dirty=false;openBook(-1)
  }
 };
 function pack(){
  const files=new Map();
  const output=books.map(item=>{
   const b={...item};
   if(b.cover?.startsWith('data:')){
    const [header,data]=b.cover.split(',');
    b.cover='assets/book-'+crypto.randomUUID()+(header.includes('webp')?'.webp':'.png');
    files.set(b.cover,Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
   }
   return b;
  });
  files.set('books-data.js','window.SHELF = '+JSON.stringify(output,null,2).replaceAll('<','\\u003c')+';\n');
  return files;
 }
 $('exportZip').onclick=()=>{
  if(dirty)return say('請先暫存這本。');
  const files=pack();
  const a=document.createElement('a');a.href=URL.createObjectURL(SitePublish.zip(files));a.download='books-update.zip';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  say('已要求下載備用 ZIP，尚未直接寫入。');
 };
 $('direct').onclick=$('saveNow').onclick=()=>{
  if(dirty){$('book').requestSubmit();if(dirty)return}
  $('status').focus();
  if(!pending)return say('尚無變更。');
  if(!window.showDirectoryPicker)return say('請在電腦版 Edge 或 Chrome 本機開啟本頁。');
  return run(async()=>{
   const root=await window.showDirectoryPicker({mode:'readwrite'});
   const {list,backup}=await BookStorage.save(SitePublish.createAdapter(root),base,pack());
   base=list;books=structuredClone(list);pending=false;
   picture=books[current]?.cover||'';preview();
   say('已寫入 '+root.name+'，共 '+books.length+' 本。'+(backup?'上一版備份在 '+backup+'。':'')+'請檢查後再 Commit、Push。');
  });
 };
 async function loadBackup(file){
  if(file?.size>80000000)throw Error('備份超過 80 MB');
  const list=!file?BookStorage.parse(SitePublish.bytes(localStorage.getItem('island-books-backup:'+location.pathname)||'')):
    /\.zip$/i.test(file.name)?await BookStorage.recover(await file.arrayBuffer()):BookStorage.parse(new Uint8Array(await file.arrayBuffer()));
  const lost=books.filter(b=>!list.some(x=>x.id===b.id));
  if(!confirm('以備份的 '+list.length+' 本取代目前預覽？目前有 '+lost.length+' 本不在備份中。尚未寫入磁碟。'))return say('已取消');
  books=list;pending=true;dirty=false;
  return true;
 }
 async function restore(f){
  if(busy)return;
  let ok=false;
  await run(async()=>{ok=await loadBackup(f)});
  $('rescue').value='';
  if(ok)openBook(books.length?0:-1);
 }
 $('rescue').onchange=e=>{if(e.target.files[0])return restore(e.target.files[0])};
 $('restore').onclick=()=>restore();
 openBook(-1);
})();
