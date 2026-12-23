'use strict';
const drafts=EditorStorage.create('v45:'+location.pathname);
const note=$('draft-note'),panel=document.querySelector('.editor-grid'),toolsBar=document.querySelector('.tools');
let timer,revision=0,lastIssue='',pendingRecord=false,pendingIssue=false,blocked=false;
function fields(){
 const data={};
 for(const el of panel.querySelectorAll('form input[id],form textarea[id],form select[id]')){
  if(el.type==='file'||el.id.startsWith('photo-'))continue;
  data[el.id]=el.type==='checkbox'?el.checked:el.value;
 }
 return data;
}
function snapshot(){
 return {savedAt:Date.now(),base,model,photos,photoDraft,pendingIssue,pendingRecord,
  rid:$('record-picker').value,iid:$('issue-picker').value,fields:fields()};
}
function lock(on){panel.inert=toolsBar.inert=blocked=on}
function say(s){note.textContent=s}
function queueDraft(){
 if(blocked||!dirty)return;
 clearTimeout(timer);revision++;say('正在暫存…');timer=setTimeout(saveDraft,700);
}
async function saveDraft(){
 clearTimeout(timer);timer=null;if(blocked||!dirty)return;
 const n=++revision;
 try{const ok=await drafts.save(structuredClone(snapshot()));if(ok&&revision===n)say('本機草稿已儲存　'+new Date().toLocaleTimeString('zh-TW'))}
 catch{say('草稿儲存失敗，請確認瀏覽器可用空間，先不要關閉。')}
}
async function clearDraft(){
 clearTimeout(timer);timer=null;revision++;
 try{await drafts.clear();say('本機草稿已清除')}catch{say('無法確認草稿是否已清除')}
}
function restoreDraft(d){
 Object.assign(model,d.model);refresh(d.rid,d.iid);
 for(const [id,x] of Object.entries(d.fields)){
  const el=$(id);if(!el||!panel.contains(el)||el.type==='file')continue;
  if(el.type==='checkbox')el.checked=x;else el.value=x;
 }
 const ids=new Set(v('i-order').split(/[,，]/).map(x=>x.trim()));
 for(const el of $('issue-records').querySelectorAll('input'))el.checked=ids.has(el.dataset.id);
 photos=d.photos;photoDraft=d.photoDraft;pendingRecord=d.pendingRecord;pendingIssue=d.pendingIssue;
 lastIssue=d.iid;renderPhotos();dirty=true;say('已恢復草稿，尚未寫入網站。');
}
async function startDraft(){
 lock(true);
 try{
  const d=await drafts.load();
  if(!d){say('自動草稿已開啟，僅存於此瀏覽器。');lock(false);return}
  const same=B.equal(base,d.base);
  say(new Date(d.savedAt).toLocaleString('zh-TW')+(same?' 有未完成草稿。':' 草稿基準與目前館藏不同。請先下載備份，再手動核對，以免覆蓋新版。'));
  const actions=$('draft-actions');actions.hidden=false;
  $('resume').disabled=!same;
  $('resume').onclick=()=>{if(!same)return;restoreDraft(d);actions.hidden=true;lock(false)};
  $('backup-draft').onclick=()=>downloadBlob(new Blob([JSON.stringify(d)],{type:'application/json'}),'島都浮世-本機草稿-'+d.savedAt+'.json');
  $('discard').onclick=async()=>{if(confirm('確定刪除這份本機草稿並開啟現有館藏？')){await clearDraft();actions.hidden=true;lock(false)}};
 }catch{say('無法讀取草稿，請勿依賴自動儲存。');lock(false)}
}
panel.addEventListener('input',ev=>{
 if(ev.target.type==='file'||ev.target.id.endsWith('-picker'))return;
 if(ev.target.closest('#record-form'))pendingRecord=true;
 if(ev.target.closest('#issue-form'))pendingIssue=true;
 dirty=true;queueDraft();
});
for(const name of ['record','issue']){
 const picker=$(name+'-picker'),load=picker.onchange;
 picker.onchange=()=>{
  const isRecord=name==='record';
  if((isRecord?pendingRecord||photoDraft:pendingIssue)&&!confirm('尚有未加入待發布資料的編輯，切換將放棄這份表單變更。確定切換？')){
   picker.value=isRecord?previousRecord:lastIssue;return;
  }
  if(isRecord){pendingRecord=photoDraft=false}else pendingIssue=false;
  load();lastIssue=$('issue-picker').value;queueDraft();
 };
 const form=$(name+'-form'),submit=form.onsubmit;
 form.onsubmit=ev=>{
  if(name==='record'?pendingIssue:pendingRecord||photoDraft){
   ev.preventDefault();
   // Preserve the other unfinished form across refresh().
   const d=snapshot(),old=refreshCount;
   if(name==='issue')photoDraft=false;
   try{submit(ev)}finally{photoDraft=d.photoDraft}
   if(refreshCount!==old){
    const other=name==='record'?'i-':'r-';
    for(const [id,value] of Object.entries(d.fields))if(id.startsWith(other)&&$(id)){
     if($(id).type==='checkbox')$(id).checked=value;else $(id).value=value;
    }
    if(name==='issue'){photos=d.photos;renderPhotos();pendingIssue=false}
    else{pendingRecord=photoDraft=false;const ids=v('i-order').split(/[,，]/).map(x=>x.trim());for(const el of $('issue-records').querySelectorAll('input'))el.checked=ids.includes(el.dataset.id)}
   }
  }else submit(ev);
  lastIssue=$('issue-picker').value;queueDraft();
 };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)saveDraft()});
window.addEventListener('pagehide',()=>{if(timer)saveDraft()});
startDraft();
