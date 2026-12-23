'use strict';
const model=structuredClone(window.CATALOG),$=id=>document.getElementById(id),v=id=>$(id).value.trim();
let base=structuredClone(window.CATALOG),publishing=false;
let photos=[],issueCover='',dirty=false,uploading=false,photoDraft=false;
const mark=(msg,err=false)=>{$('status').textContent=msg;$('status').classList.toggle('error',err)};
const val=(id,value)=>{$(id).value=value??''};
const option=(text,value)=>{let o=document.createElement('option');o.textContent=text;o.value=value;return o};
const today=()=>new Date().toLocaleDateString('sv-SE');
function fillPick(id,items,selected){const s=$(id);s.replaceChildren(option('＋ 新增', ''),...items.map(r=>option(r.title+' · '+r.id,r.id)));s.value=selected||''}
// 相容原有單張照片格式，新編輯的館藏會儲存 images 陣列與舊封面欄位。
function readPhotos(r){
 const list=Array.isArray(r?.images)?r.images.filter(p=>p&&typeof p.src==='string'&&p.src).map(p=>({src:p.src,credit:String(p.credit??''),caption:String(p.caption??'')})):[];
 return list.length?list:(r?.image?[{src:r.image,credit:r.imageCredit||'',caption:''}]:[]);
}
const coverOfRecord=r=>readPhotos(r)[0]?.src||'';
function renderPhotos(){
 const list=$('record-photos');list.replaceChildren();
 $('image-info').textContent=photos.length?'共 '+photos.length+' 張照片。第一張是首頁與雜誌封面。':'尚無圖片。可一次選取多張，或分批追加。';
 $('remove-image').disabled=photos.length===0||uploading;
 photos.forEach((photo,i)=>{
  const item=document.createElement('div');item.className='editor-photo';
  const preview=document.createElement('div');preview.className='editor-photo-preview';
  const img=document.createElement('img');img.src=photo.src;img.alt='第 '+(i+1)+' 張照片';img.loading='lazy';preview.append(img);
  const fields=document.createElement('div');fields.className='editor-photo-fields';
  const title=document.createElement('strong');title.textContent='第 '+(i+1)+' 張'+(i===0?' · 首頁封面':'');
  const creditLabel=document.createElement('label');creditLabel.htmlFor='photo-credit-'+i;creditLabel.textContent='圖片來源／典藏編號／授權（必填）';
  const credit=document.createElement('textarea');credit.id=creditLabel.htmlFor;credit.rows=2;credit.value=photo.credit;credit.required=true;credit.oninput=()=>{photo.credit=credit.value;dirty=true;photoDraft=true};
  const captionLabel=document.createElement('label');captionLabel.htmlFor='photo-caption-'+i;captionLabel.textContent='照片說明（選填）';
  const caption=document.createElement('textarea');caption.id=captionLabel.htmlFor;caption.rows=2;caption.value=photo.caption;caption.oninput=()=>{photo.caption=caption.value;dirty=true;photoDraft=true};
  const controls=document.createElement('div');controls.className='editor-photo-actions';
  const button=(name,fn,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=name;b.disabled=disabled||uploading;b.onclick=fn;return b};
  const move=(to)=>{[photos[i],photos[to]]=[photos[to],photos[i]];dirty=true;photoDraft=true;renderPhotos();queueDraft()};
  controls.append(button('↑ 往前',()=>move(i-1),i===0),button('↓ 往後',()=>move(i+1),i===photos.length-1),button('移除',()=>{photos.splice(i,1);dirty=true;photoDraft=true;renderPhotos();queueDraft()}));
  fields.append(title,creditLabel,credit,captionLabel,caption,controls);item.append(preview,fields);list.append(item);
 });
}
function loadRecord(){const r=model.records.find(r=>r.id===$('record-picker').value)||{type:'article',date:today(),tags:[]};for(const [k,x] of Object.entries({id:r.id,title:r.title,type:r.type,category:r.category,period:r.period,year:r.year,date:r.date,summary:r.summary,body:r.body,source:r.source,ref:r.references,tags:r.tags?.join(', '),location:r.location?.name,lat:r.location?.lat,lng:r.location?.lng,precision:r.location?.precision,locsource:r.location?.source}))val('r-'+k,x);$('r-id').readOnly=!!r.id;$('r-demo').checked=!!r.demo;photos=readPhotos(r);photoDraft=false;$('r-image').value='';renderPhotos()}
function loadIssue(){const i=model.issues.find(i=>i.id===$('issue-picker').value)||{recordIds:[]};for(const [k,x] of Object.entries({id:i.id,title:i.title,number:i.number,subtitle:i.subtitle,description:i.description}))val('i-'+k,x);$('i-id').readOnly=!!i.id;$('i-demo').checked=!!i.demo;issueCover=i.cover||'';$('i-cover').replaceChildren(option('保留目前封面',''),option('不使用圖片','!'),...model.records.filter(coverOfRecord).map(r=>option(r.title,r.id)));if(i.coverRecordId)$('i-cover').value=i.coverRecordId;$('i-order').value=i.recordIds.join(', ');const list=$('issue-records');list.replaceChildren();model.records.forEach(r=>{const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=i.recordIds.includes(r.id);check.dataset.id=r.id;check.onchange=()=>{let a=v('i-order').split(',').map(s=>s.trim()).filter(Boolean);a=check.checked?[...a.filter(x=>x!==r.id),r.id]:a.filter(x=>x!==r.id);val('i-order',a.join(', '))};label.append(check,' '+r.title+' ('+r.id+')');list.append(label)})}
let refreshCount=0;function refresh(rid=$('record-picker').value,iid=$('issue-picker').value){refreshCount++;fillPick('record-picker',model.records,rid);fillPick('issue-picker',model.issues,iid);loadRecord();previousRecord=$('record-picker').value;loadIssue()}
let previousRecord='';
$('record-picker').onchange=()=>{if(photoDraft&&!confirm('本篇照片尚未儲存，確定放棄修改並切換館藏？')){$('record-picker').value=previousRecord;return}loadRecord();previousRecord=$('record-picker').value};$('issue-picker').onchange=loadIssue;
$('r-title').oninput=()=>{if(!$('r-id').readOnly&&!v('r-id'))val('r-id','record-'+Date.now().toString(36))};
$('i-title').oninput=()=>{if(!$('i-id').readOnly&&!v('i-id'))val('i-id','issue-'+Date.now().toString(36))};
function lockPhotoLoading(on){
 uploading=on;
 ['r-image','record-picker','issue-picker','download','download-raw','save-folder','remove-demo','delete-record','delete-issue'].forEach(id=>{$(id).disabled=on});
 document.querySelectorAll('#record-form button[type="submit"], #issue-form button[type="submit"]').forEach(b=>b.disabled=on);
 renderPhotos();
}
$('r-image').onchange=async()=>{
 const files=[...$('r-image').files];if(!files.length||uploading)return;
 lockPhotoLoading(true);mark('正在準備 '+files.length+' 張照片…');
 const added=[],failed=[];
 try{
  for(const file of files){
   if(file.size>20*1024*1024){failed.push(file.name+'（超過 20 MB）');continue}
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)){failed.push(file.name+'（不支援的格式）');continue}
   try{
    const bitmap=await createImageBitmap(file),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
    c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
    added.push({src:c.toDataURL('image/webp',.85),credit:'',caption:''});
   }catch{failed.push(file.name+'（無法讀取）')}
  }
  photos.push(...added);if(added.length){dirty=true;photoDraft=true;pendingRecord=true;queueDraft()}
 }finally{$('r-image').value='';lockPhotoLoading(false)}
 mark('已追加 '+added.length+' 張照片，請填寫各張來源並儲存館藏。'+(failed.length?' 無法加入：'+failed.join('、'):''),!!failed.length);
};
$('remove-image').onclick=()=>{if(!photos.length||!confirm('移除本篇的全部照片？若尚未發布，原始圖片檔案仍保留。'))return;photos=[];$('r-image').value='';dirty=true;photoDraft=true;renderPhotos();queueDraft()};
$('record-form').onsubmit=ev=>{ev.preventDefault();if(uploading)return mark('請等候照片載入完成。',true);const id=v('r-id'),existing=$('record-picker').value;if(!existing&&model.records.some(r=>r.id===id))return mark('館藏代號重複。',true);const loc=v('r-location'),lat=v('r-lat'),lng=v('r-lng');if((loc||lat||lng)&&(!loc||!lat||!lng||!v('r-precision')||!v('r-locsource')))return mark('有地圖點位時，必須完整填寫地名、座標、位置精確度與依據。',true);if(v('r-type')==='photo'&&!photos.length)return mark('照片館藏必須上傳圖片。',true);if(photos.some(p=>!p.credit.trim()))return mark('請填寫每張照片的來源或授權說明。',true);const images=photos.map(p=>({src:p.src,credit:p.credit.trim(),caption:p.caption.trim()}));const r={...(model.records.find(x=>x.id===id)||{}),id,title:v('r-title'),type:v('r-type'),category:v('r-category'),period:v('r-period'),year:v('r-year')?Number(v('r-year')):null,date:v('r-date'),summary:v('r-summary'),body:v('r-body'),image:images[0]?.src||'',imageCredit:images[0]?.credit||'',images,source:v('r-source'),references:v('r-ref'),tags:v('r-tags').split(/[,，]/).map(x=>x.trim()).filter(Boolean),location:loc?{name:loc,lat:Number(lat),lng:Number(lng),precision:v('r-precision'),source:v('r-locsource')}:null,demo:$('r-demo').checked};let idx=model.records.findIndex(x=>x.id===id);if(idx<0)model.records.push(r);else model.records[idx]=r;pendingRecord=false;dirty=true;refresh(id);mark('館藏已存入待發布資料，請在頁首儲存更新檔。')};
$('issue-form').onsubmit=ev=>{ev.preventDefault();if(photoDraft)return mark('請先儲存左側館藏的照片變更，再儲存雜誌。',true);const id=v('i-id');if(!$('issue-picker').value&&model.issues.some(r=>r.id===id))return mark('雜誌代號重複。',true);const ids=[...new Set(v('i-order').split(/[,，]/).map(s=>s.trim()).filter(Boolean))];if(ids.some(id=>!model.records.some(r=>r.id===id)))return mark('順序中有不存在的館藏代號，請修正。',true);const cov=v('i-cover'),i={id,title:v('i-title'),number:v('i-number'),subtitle:v('i-subtitle'),description:v('i-description'),cover:cov?'':issueCover,coverRecordId:cov&&cov!=='!'?cov:'',recordIds:ids,demo:$('i-demo').checked};let idx=model.issues.findIndex(r=>r.id===id);if(idx<0)model.issues.push(i);else model.issues[idx]=i;pendingIssue=false;dirty=true;refresh(undefined,id);mark('雜誌已存入待發布資料。')};
$('delete-record').onclick=()=>{if(pendingRecord||pendingIssue||photoDraft)return mark('請先儲存表單變更。',true);const id=$('record-picker').value;if(!id)return;if(!confirm('刪除此筆館藏，並從所有雜誌移除？'))return;model.records=model.records.filter(r=>r.id!==id);model.issues.forEach(i=>{i.recordIds=i.recordIds.filter(x=>x!==id);if(i.coverRecordId===id)i.coverRecordId='' });dirty=true;refresh('');mark('已移除館藏，尚未寫入檔案。');lastIssue=$('issue-picker').value;queueDraft()};
$('delete-issue').onclick=()=>{if(pendingRecord||pendingIssue||photoDraft)return mark('請先儲存表單變更。',true);const id=$('issue-picker').value;if(!id||!confirm('刪除這本雜誌？原館藏不會被刪除。'))return;model.issues=model.issues.filter(i=>i.id!==id);dirty=true;refresh(undefined,'');mark('已移除雜誌。');lastIssue=$('issue-picker').value;queueDraft()};
$('remove-demo').onclick=()=>{if(pendingRecord||pendingIssue||photoDraft)return mark('請先儲存表單變更。',true);if(!confirm('移除所有標記為示範的館藏與雜誌？正式內容會保留。'))return;model.records=model.records.filter(r=>!r.demo);model.issues=model.issues.filter(i=>!i.demo);model.issues.forEach(i=>{i.recordIds=i.recordIds.filter(id=>model.records.some(r=>r.id===id));if(i.coverRecordId&&!model.records.some(r=>r.id===i.coverRecordId))i.coverRecordId='' });dirty=true;refresh('','');mark('已清除示範資料。請儲存更新檔。');lastIssue=$('issue-picker').value;queueDraft()};
const B=window.SiteBuild,P=window.SitePublish;
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$('download-raw').onclick=()=>{if(photoDraft||uploading||publishing)return mark('請先完成並儲存照片變更。',true);downloadBlob(new Blob([B.fileText(model)],{type:'text/javascript'}),'catalog.js');mark('已下載館藏備份。若手動覆蓋 data/catalog.js，須執行 node scripts/build.cjs 才會同步獨立頁面；正常發布請使用寫入資料夾或 ZIP。')};
async function publish(mode){
 if(pendingRecord||pendingIssue)return mark('請先儲存變更的館藏或雜誌，再輸出。',true);

 if(uploading||publishing||photoDraft)return mark('請先完成並儲存館藏的照片變更，再輸出。',true);
 if(!window.showDirectoryPicker)return mark('請用支援資料夾存取功能的桌面 Chrome／Edge 開啟本機 editor.html。若仍無法使用，可備份 catalog.js，於網站資料夾執行 node scripts/build.cjs。',true);
 if(!confirm('請確認已按下每一筆館藏／雜誌的儲存按鈕。尚未儲存的表單文字不會輸出。\n接下來選擇包含 index.html、data、assets 的網站最外層資料夾。'))return;
 publishing=true;
 const buttons=[...document.querySelectorAll('.tools button,form button,form input,form textarea,form select,#record-picker,#issue-picker')];
 const states=buttons.map(b=>b.disabled);buttons.forEach(b=>b.disabled=true);
 try{
  const root=await showDirectoryPicker({mode:'readwrite'}),adapter=P.createAdapter(root);
  mark('正在檢查館藏、圖片及生成文章頁…');
  const plan=await P.prepare(adapter,base,model);
  if(mode==='folder'){
   const result=await P.apply(adapter,plan);
   Object.assign(model,plan.copy);base=structuredClone(plan.copy);dirty=false;refresh();await clearDraft();
   mark('完成：'+model.records.length+' 篇獨立頁面、'+model.issues.length+' 期雜誌已同步；本次更新 '+result.written+' 個檔案。請預覽，再 Commit、Push。上一版備份：'+result.backup);
  }else{
   await P.verifyUnchanged(adapter,plan);
   const backup=await P.backup(adapter,plan);
   const zip=P.zip(plan.files);
   await P.verifyUnchanged(adapter,plan);
   downloadBlob(zip,'島都浮世-館藏與文章頁更新.zip');
   mark('已下載 '+plan.copy.records.length+' 篇獨立文章頁的更新 ZIP。請解壓到目前網站最外層並覆蓋，再重新開啟編輯室。備份：'+backup+'。本機網站尚未套用 ZIP。');
  }
 }catch(err){mark(err.name==='AbortError'?'已取消，未套用更新。':'未完成更新：'+err.message,true)}
 finally{publishing=false;buttons.forEach((b,i)=>b.disabled=states[i])}
}
$('save-folder').onclick=()=>publish('folder');
$('download').onclick=()=>publish('zip');
window.addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});
refresh('','');
if(location.protocol!=='file:'){
// V4.4 image guard: delegated handlers also cover dynamically added images.
;(()=>{
 const area='img,.gallery-tile,.article-image,.photo-thumb,.record-image,.editor-photo-preview';
 const inImage=t=>!!t?.closest?.(area);
 let timer,notice;
 function explain(){
  if(!notice){
   notice=document.createElement('div');
   notice.className='image-use-note';
   notice.setAttribute('role','status');
   notice.textContent='請勿擅自複製或儲存圖片。使用前請查閱圖片來源與授權。';
  }
  const host=document.querySelector('dialog[open]')||document.body;
  if(notice.parentNode!==host)host.append(notice);
  notice.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,2400);
 }
 function block(ev){ev.preventDefault();explain()}
 document.addEventListener('contextmenu',ev=>{if(inImage(ev.target))block(ev)},true);
 document.addEventListener('dragstart',ev=>{
  if(inImage(ev.target)||ev.target.closest?.('a')?.querySelector('img'))block(ev);
 },true);
 document.addEventListener('copy',ev=>{
  if(ev.target.closest?.('input,textarea,[contenteditable]'))return;
  const sel=window.getSelection();
  if(!sel||sel.isCollapsed){if(inImage(ev.target))block(ev);return}
  for(let i=0;i<sel.rangeCount;i++){
   const fragment=sel.getRangeAt(i).cloneContents();
   if(fragment.querySelector('img')){
    ev.preventDefault();
    if(ev.clipboardData)ev.clipboardData.setData('text/plain',sel.toString());
    explain();return;
   }
  }
 },true);
})();
}
