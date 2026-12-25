'use strict';
const siteNav=document.querySelector('header nav');
if(siteNav&&!siteNav.querySelector('[data-nav="books"]'))siteNav.querySelector('[data-nav="about"]')?.insertAdjacentHTML('beforebegin','<a href="books.html" data-nav="books">研究書櫃</a>');
const {records,issues}=window.CATALOG;
const main=document.querySelector('main');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=esc;
const staticRecord=document.body.dataset.staticRecord||'';
const staticIds=new Set(window.STATIC_RECORD_IDS||[]);
const href=(kind,id)=>kind==='record'&&staticIds.has(id)?'records/'+encodeURIComponent(id)+'/'+(location.protocol==='file:'?'index.html':''):(staticRecord?'index.html':'')+'#'+kind+'/'+encodeURIComponent(id);
const storeGet=(k,local=false)=>{try{return JSON.parse((local?localStorage:sessionStorage).getItem(k))}catch{return null}};
const storePut=(k,v,local=false)=>{try{(local?localStorage:sessionStorage).setItem(k,JSON.stringify(v))}catch{}};
const HOME_KEY='toutoukiyo:home-v4', RETURN_KEY='toutoukiyo:return-v4', EXPLICIT_RETURN='toutoukiyo:explicit-return-v4', COL_KEY='toutoukiyo:mobile-columns-v4';
const navType=performance.getEntriesByType('navigation')[0]?.type;
let previousPage='',homeMemory=null;
try{history.scrollRestoration='manual'}catch{}
const safeImg=x=>{
 if(typeof x!=='string')return '';
 if(/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x))return x;
 try{
  const decoded=decodeURIComponent(x);
  if(!decoded.startsWith('assets/')||/[\\\u0000-\u001f<>"'?#]/.test(decoded)||decoded.split('/').some(part=>!part||part==='.'||part==='..'))return '';
  return x;
 }catch{return ''}
};
const safeURL=x=>{try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
const source=x=>safeURL(x)?'<a href="'+e(safeURL(x))+'" target="_blank" rel="noopener noreferrer">'+e(x)+'</a>':e(x||'尚未填寫');
// 新格式 images: [{src, credit, caption}]；舊 image/imageCredit 不必轉換。
function recordImages(r){
 if(!r)return [];
 const list=Array.isArray(r.images)?r.images.map(x=>typeof x==='string'?{src:x,credit:r.imageCredit||'',caption:''}:x).filter(x=>x&&safeImg(x.src)).map(x=>({src:safeImg(x.src),credit:String(x.credit??''),caption:String(x.caption??'')})):[];
 return list.length?list:(safeImg(r.image)?[{src:safeImg(r.image),credit:String(r.imageCredit??''),caption:''}]:[]);
}
const recordCover=r=>recordImages(r)[0]?.src||'';
const coverOf=i=>i.coverRecordId?recordCover(records.find(r=>r.id===i.coverRecordId)):i.cover;
const HS=window.HomeState;
function homeOrder(items){
 let last;try{last=sessionStorage.getItem('toutoukiyo:last-home-first')}catch{}
 const order=HS.shuffle(items,recordCover,last),first=order.find(recordCover);
 try{if(first)sessionStorage.setItem('toutoukiyo:last-home-first',first.id)}catch{}
 return order;
}
const sorted=[...records].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const categories=[...new Set(records.map(r=>r.category).filter(Boolean))];
const badge=r=>r.demo?' <span class="demo">示範</span>':'';
const picture=(r)=>recordCover(r)?'<img src="'+e(recordCover(r))+'" alt="'+e(r.title)+'" loading="lazy">':'<div class="placeholder">'+e(r.category||r.subtitle||'館藏')+'</div>';
const card=r=>'<a class="record" href="'+href('record',r.id)+'"><div class="record-image">'+picture(r)+'</div><div class="record-body"><div class="meta">'+e(r.type==='photo'?'圖像館藏':'文章')+' · '+e(r.category)+badge(r)+'</div><h3>'+e(r.title)+'</h3><p>'+e(r.summary)+'</p></div></a>';
const head=(label,title,desc)=>'<div class="page-title"><div class="eyebrow">'+e(label)+'</div><h1>'+e(title)+'</h1><p>'+e(desc)+'</p></div>';
const sections=(title,desc,to)=>'<div class="section-head"><div><h2>'+e(title)+'</h2><p>'+e(desc)+'</p></div>'+(to?'<a href="'+to+'">查看全部 →</a>':'')+'</div>';
let cleanup=null;
// 首頁直接讀取同一份館藏，不建立第二份圖牆清單。
function galleryTile(r, index, recommended=false,layout=null){
 const img=recordCover(r);
 const tileClass=layout?'gallery-tile home-tile'+(layout.known?'':' gallery-unknown'):'gallery-tile';
 const loading=layout?(layout.eager?'eager':'lazy'):(!recommended&&index<6?'eager':'lazy');
 const priority=layout?(layout.high?'high':layout.eager?'auto':'low'):'auto';
 const reserve=layout?' style="--tile-height:'+layout.height+'px"':'';
 return '<a class="'+tileClass+'"'+reserve+' href="' +href('record',r.id)+'" aria-label="閱讀館藏：'+e(r.title)+'" data-record-id="'+e(r.id)+'">'
 +'<div class="gallery-media"><img loading="'+loading+'" fetchpriority="'+priority+'" decoding="async" src="'+e(img)+'" alt=""><span class="gallery-image-error">圖片無法載入</span></div>'
 +'<div class="gallery-info"><div class="gallery-meta">'+e(r.category)+(r.period?' · '+e(r.period):'')+badge(r)+'</div><'+(recommended?'h3':'h2')+'>'+e(r.title)+'</'+(recommended?'h3':'h2')+'><span class="gallery-arrow" aria-hidden="true">↗</span></div></a>';
}
const HOME_BATCH=HS.BATCH;
function home(restore){
 const cached=restore?(homeMemory||storeGet(HOME_KEY)):null;
 let order=HS.restore(sorted,cached?.ids)||homeOrder(sorted);
 let limit=Number.isInteger(cached?.limit)?Math.max(HOME_BATCH,cached.limit):HOME_BATCH;
 let mobile=storeGet(COL_KEY,true);if(mobile!==1&&mobile!==2)mobile=innerWidth<=450?1:2;
 main.innerHTML='<section class="gallery-shell"><div class="gallery-heading"><div><p class="eyebrow">TAIHOKU · 1895—1945</p><h1>島都影像誌</h1></div><div class="gallery-heading-right"><p>循著影像，重訪臺北的歷史。</p><a class="gallery-link" href="#museum">瀏覽完整館藏 →</a></div></div>'
 +'<div class="gallery-toolbar"><label for="home-category">主題</label><select id="home-category"><option value="">全部館藏</option>'+categories.map(c=>'<option value="'+e(c)+'">'+e(c)+'</option>').join('')+'</select><input id="home-query" type="search" aria-label="搜尋首頁館藏" placeholder="搜尋館藏…"><span id="home-count" aria-live="polite"></span><button type="button" class="btn" id="home-shuffle">↻ 重新排列</button><div class="mobile-columns" role="group" aria-label="影像排列欄數"><button type="button" id="home-one" class="btn" aria-pressed="false">單欄</button><button type="button" id="home-two" class="btn" aria-pressed="false">雙欄</button></div></div>'
 +'<div id="gallery-results"></div><div class="gallery-more" id="home-sentinel" role="status" aria-live="polite"></div><div id="gallery-unpictured"></div></section>';
 const results=document.querySelector('#gallery-results'),unpictured=document.querySelector('#gallery-unpictured'),category=document.querySelector('#home-category'),query=document.querySelector('#home-query'),sentinel=document.querySelector('#home-sentinel');
 if(cached){category.value=cached.category||'';query.value=cached.query||''}
 let cols=0,rendered=0,scrollTimer,restoreTimer,remaining=0,lastY=scrollY,restoringPosition=!!cached,fillFrame=0,resizeTimer=0,scrollFrame=0,appendFrame=0,disposed=false;
 let illustratedTotal=0,layoutWidth=0,ledger=[],placements=[],illustratedNow=[];
 const dimensions={...(storeGet('toutoukiyo:cover-dimensions-v42')||{}),...(cached?.dimensions||{})};
 // Only actual image dimensions or measured GitHub headers are used; new covers are discovered as needed.
 const sizeOf=r=>{const src=recordCover(r),d=dimensions[r.id];return d&&d.src===src&&HS.validSize([d.w,d.h])?[d.w,d.h]:HS.COVER_DIMENSIONS[src]};
 const remember=(r,img)=>{if(img.naturalWidth&&img.naturalHeight)dimensions[r.id]={src:recordCover(r),w:img.naturalWidth,h:img.naturalHeight}};
 const columnCount=()=>HS.columns(innerWidth,mobile);
 const shortestBottom=()=>{const columns=[...results.querySelectorAll('.gallery-column')].filter(x=>x.childElementCount);return columns.length?Math.min(...columns.map(c=>c.getBoundingClientRect().bottom)):sentinel.getBoundingClientRect().top};
 const snapshot=()=>{
  const tiles=[...results.querySelectorAll('.gallery-tile')];const visible=tiles.filter(t=>t.getBoundingClientRect().bottom>110&&t.getBoundingClientRect().top<innerHeight).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0];
  return{dimensions:{...dimensions},ids:order.map(r=>r.id),category:category.value,query:query.value,limit,scroll:scrollY,anchor:visible?.dataset.recordId||'',offset:visible?.getBoundingClientRect().top||0,layout:{version:42,cols,width:layoutWidth,placements:placements.slice()}};
 };
 const save=()=>{homeMemory=snapshot();storePut(HOME_KEY,homeMemory);storePut('toutoukiyo:cover-dimensions-v42',dimensions)};
 // For future images not yet in the metadata table, request only upcoming unknown covers;
 // at most three requests at a time. A loaded cover never makes an existing tile jump.
 const pending=new Map(),attempted=new Set();let queue=[];
 function prefetchUnknown(){
  queue=illustratedNow.slice(rendered,Math.min(illustratedTotal,rendered+HOME_BATCH)).filter(r=>!sizeOf(r)&&!attempted.has(recordCover(r)));
  pump();
 }
 function pump(){
  while(!disposed&&pending.size<3&&queue.length){const r=queue.shift(),src=recordCover(r);if(!src||attempted.has(src)||sizeOf(r))continue;
   attempted.add(src);const img=new Image();pending.set(src,img);img.fetchPriority='low';img.decoding='async';
   const finish=()=>{if(!disposed)remember(r,img);pending.delete(src);img.onload=img.onerror=null;if(!disposed)pump()};
   img.onload=finish;img.onerror=finish;img.src=src;
  }
 }
 function bindImage(img,r){
  let finished=false;
  const finish=ok=>{if(finished)return;finished=true;if(ok){remember(r,img);requestAnimationFrame(()=>requestAnimationFrame(()=>{if(img.isConnected)img.classList.add('gallery-image-ready')}))}else{img.hidden=true;img.parentElement.classList.add('image-missing')}};
  img.addEventListener('load',()=>finish(true),{once:true});img.addEventListener('error',()=>finish(false),{once:true});
  if(img.complete)finish(img.naturalWidth>0);
 }
 function appendGroup(group,stored=null){
  if(!group.length)return;
  const columns=results.querySelectorAll('.gallery-column');
  const sizes=group.map(sizeOf);
  const heights=sizes.map(d=>HS.coverHeight(layoutWidth,d,innerWidth<=700,innerWidth<=450));
  const valid=stored&&stored.length===group.length&&stored.every((x,i)=>x.id===group[i].id&&Number.isInteger(x.column)&&x.column>=0&&x.column<cols&&Number.isFinite(x.height)&&x.height>=100&&x.height<=900);
  const plan=valid?stored:HS.balanceBatch(heights,ledger).tiles;
  const top=results.getBoundingClientRect().top;
  for(let i=0;i<group.length;i++){
   const r=group[i],{column,height}=plan[i];
   // Ask the browser for near-viewport images immediately, leaving distant covers lazy.
   const tileTop=top+ledger[column],eager=tileTop<innerHeight+HS.preloadDistance(innerHeight),high=rendered===0&&ledger[column]===0&&tileTop<innerHeight;
   const columnEl=columns[column],known=valid?(plan[i].known??HS.validSize(sizes[i])):HS.validSize(sizes[i]);
   columnEl.insertAdjacentHTML('beforeend',galleryTile(r,rendered+i,false,{height,eager,high,known}));
   bindImage(columnEl.lastElementChild.querySelector('img'),r);
   placements.push({id:r.id,column,height,known});ledger[column]+=height+HS.GAP;
  }
  rendered+=group.length;
 }
 function update(reset=true,restoreLayout=false){
  if(disposed)return;if(reset)cancelAnimationFrame(appendFrame);
  const c=category.value,q=query.value.trim().toLowerCase();
  const found=order.filter(r=>(!c||r.category===c)&&(!q||[r.title,r.category,r.period,r.summary,r.body,...(r.tags||[])].join(' ').toLowerCase().includes(q)));
  const illustrated=found.filter(recordCover),other=found.filter(r=>!recordCover(r));
  illustratedNow=illustrated;illustratedTotal=illustrated.length;
  const count=columnCount();let target=HS.visible(limit,illustratedTotal);
  if(illustratedTotal-target>0&&illustratedTotal-target<count)target=illustratedTotal;
  const nextCols=Math.max(1,Math.min(count,target||1));
  document.querySelector('#home-count').textContent='顯示 '+target+' / '+illustratedTotal+' 筆影像館藏'+(other.length?'・另有 '+other.length+' 筆無封面館藏':'');
  document.querySelector('#home-one').setAttribute('aria-pressed',String(mobile===1));document.querySelector('#home-two').setAttribute('aria-pressed',String(mobile===2));
  if(illustratedTotal){
   if(reset||nextCols!==cols||!results.querySelector('.gallery-masonry')){
    cols=nextCols;rendered=0;ledger=Array(cols).fill(0);placements=[];
    results.innerHTML='<div class="gallery-masonry gallery-columns" style="--gallery-cols:'+cols+'">'+Array.from({length:cols},()=>'<div class="gallery-column"></div>').join('')+'</div>';
    layoutWidth=results.querySelector('.gallery-column').getBoundingClientRect().width;
   }
   const old=restoreLayout?cached?.layout:null;
   const useOld=old?.version===42&&old.cols===cols&&Math.abs(old.width-layoutWidth)<=1&&Array.isArray(old.placements);
   // Replaying each batch reproduces a stable layout on return; only newly appended tiles move.
   while(rendered<target){const end=Math.min(target,HS.nextLimit(rendered,illustratedTotal,cols));appendGroup(illustrated.slice(rendered,end),useOld?old.placements.slice(rendered,end):null)}
  }else{results.innerHTML='<p class="empty">'+(found.length?'此分類目前沒有封面圖片。':'未找到符合條件的館藏。')+'</p>';rendered=0;cols=0;ledger=[];placements=[]}
  limit=Math.max(HOME_BATCH,target);
  remaining=Math.max(0,illustratedTotal-target);sentinel.textContent=remaining?'向下探索更多館藏（剩餘 '+remaining+' 筆）':illustratedTotal?'已瀏覽全部 '+illustratedTotal+' 筆影像館藏':'';
  unpictured.innerHTML=other.length?'<section class="unpictured"><div class="section-head"><div><h2>其他館藏</h2></div></div><div class="unpictured-grid">'+other.map(r=>'<a class="unpictured-record" href="'+href('record',r.id)+'"><div><span class="meta">'+e(r.category)+badge(r)+'</span><h3>'+e(r.title)+'</h3></div><span aria-hidden="true">↗</span></a>').join('')+'</div></section>':'';
  prefetchUnknown();
 }
 function fillIfNeeded(){cancelAnimationFrame(fillFrame);fillFrame=requestAnimationFrame(()=>{if(!disposed&&HS.shouldFill({scrollHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight,remaining,restoring:restoringPosition})){loadMore();fillIfNeeded()}})}
 function loadMore(early=false){if(disposed||!remaining)return;limit=HS.nextLimit(rendered,illustratedTotal,cols);update(false);save();
  if(early&&remaining){cancelAnimationFrame(appendFrame);appendFrame=requestAnimationFrame(()=>{if(!disposed&&!restoringPosition&&remaining&&shortestBottom()<=innerHeight+HS.preloadDistance(innerHeight))loadMore(true)})}
 }
 function filter(){limit=HOME_BATCH;update();save();fillIfNeeded()}
 category.addEventListener('change',filter);query.addEventListener('input',filter);
 document.querySelector('#home-shuffle').onclick=()=>{order=homeOrder(order);limit=HOME_BATCH;update();save();fillIfNeeded()};
 function changeColumns(n){mobile=n;storePut(COL_KEY,n,true);update();save();fillIfNeeded()}
 document.querySelector('#home-one').onclick=()=>changeColumns(1);document.querySelector('#home-two').onclick=()=>changeColumns(2);
 function resize(){
  clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{
   if(disposed)return;
   const target=Math.max(1,Math.min(columnCount(),rendered||1)),width=(results.getBoundingClientRect().width-HS.GAP*(target-1))/target;
   if(rendered&&(target!==cols||Math.abs(width-layoutWidth)>1)){
    const pos=snapshot();update();if(pos.anchor&&!restoringPosition){const anchor=[...results.querySelectorAll('.gallery-tile')].find(t=>t.dataset.recordId===pos.anchor);if(anchor){window.scrollTo({top:Math.max(0,scrollY+anchor.getBoundingClientRect().top-pos.offset),behavior:'instant'});lastY=scrollY}}save();
   }
   fillIfNeeded();
  },100);
 }
 const backTop=document.createElement('button');
 backTop.type='button';backTop.className='home-back-top';backTop.hidden=true;
 backTop.title='回到頁首';backTop.setAttribute('aria-label','回到頁首');backTop.textContent='↑';
 main.append(backTop);
 const syncTop=()=>{backTop.hidden=scrollY<300};
 backTop.onclick=()=>{
  stopRestore();window.scrollTo({top:0,behavior:'instant'});lastY=0;
  const heading=main.querySelector('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});
  syncTop();save();
 };
 syncTop();
 function onScroll(){
  if(scrollFrame)return;
  scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(disposed)return;const y=scrollY;
   if(HS.shouldLoad({previousY:lastY,scrollY:y,sentinelTop:shortestBottom(),viewportHeight:innerHeight,remaining,restoring:restoringPosition,distance:HS.preloadDistance(innerHeight)}))loadMore(true);
   syncTop();lastY=y;clearTimeout(scrollTimer);if(!restoringPosition)scrollTimer=setTimeout(save,120)
  });
 }
 function onReturn(ev){syncTop();if(ev.persisted&&homeMemory){restoringPosition=true;const pos=homeMemory,anchor=[...results.querySelectorAll('.gallery-tile')].find(t=>t.dataset.recordId===pos.anchor);requestAnimationFrame(()=>window.scrollTo({top:anchor?Math.max(0,scrollY+anchor.getBoundingClientRect().top-pos.offset):pos.scroll||0,behavior:'instant'}));setTimeout(()=>{restoringPosition=false;lastY=scrollY},150)}}
 function onClick(ev){if(ev.target.closest('.gallery-tile,.unpictured-record')){save();storePut(RETURN_KEY,true)}}
 main.addEventListener('click',onClick);window.addEventListener('resize',resize);window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('pagehide',save);window.addEventListener('pageshow',onReturn);
 update(true,!!cached);fillIfNeeded();
 let stopRestore=()=>{};
 if(cached){let active=true,frame=0;
  const applyPosition=()=>{if(!active)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!active)return;const anchor=[...results.querySelectorAll('.gallery-tile')].find(t=>t.dataset.recordId===cached.anchor);window.scrollTo({top:anchor?Math.max(0,scrollY+anchor.getBoundingClientRect().top-cached.offset):cached.scroll||0,behavior:'instant'})})};
  stopRestore=()=>{active=false;restoringPosition=false;lastY=scrollY;cancelAnimationFrame(frame);clearTimeout(restoreTimer);results.removeEventListener('load',applyPosition,true);for(const type of ['wheel','touchstart','pointerdown','keydown'])window.removeEventListener(type,stopRestore,true)};
  results.addEventListener('load',applyPosition,true);for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,stopRestore,{capture:true,once:true,passive:true});
  applyPosition();restoreTimer=setTimeout(()=>{applyPosition();restoreTimer=setTimeout(()=>{stopRestore();fillIfNeeded()},50)},1600);
 }

 cleanup=()=>{if(!restoringPosition)save();disposed=true;queue=[];for(const img of pending.values()){img.onload=img.onerror=null;img.removeAttribute("src")}pending.clear();stopRestore();cancelAnimationFrame(fillFrame);cancelAnimationFrame(scrollFrame);cancelAnimationFrame(appendFrame);clearTimeout(resizeTimer);clearTimeout(scrollTimer);clearTimeout(restoreTimer);window.removeEventListener('resize',resize);window.removeEventListener('scroll',onScroll);window.removeEventListener('pagehide',save);window.removeEventListener('pageshow',onReturn);main.removeEventListener('click',onClick)};
}
function museum(){
 main.innerHTML='<div class="wrap">'+head('DIGITAL MUSEUM','數位博物館','文章與照片是每一筆獨立的館藏；從主題、關鍵字或媒介尋找史料。')+'<div class="filterbar"><input id="q" type="search" placeholder="搜尋文章、照片、地名、標籤…" aria-label="搜尋館藏"><select id="category" aria-label="主題"><option value="">所有主題</option>'+categories.map(c=>'<option>'+e(c)+'</option>').join('')+'</select><select id="type" aria-label="館藏類型"><option value="">所有類型</option><option value="article">文章</option><option value="photo">照片</option></select></div><div class="count" aria-live="polite"></div><div class="collection" id="results"></div></div>';
 const update=()=>{const q=document.querySelector('#q').value.trim().toLowerCase(),c=document.querySelector('#category').value,t=document.querySelector('#type').value;const found=sorted.filter(r=>(!q||[r.title,r.summary,r.body,r.category,r.period,r.location?.name,...(r.tags||[])].join(' ').toLowerCase().includes(q))&&(!c||c===r.category)&&(!t||t===r.type)); document.querySelector('.count').textContent='共 '+found.length+' 筆館藏';document.querySelector('#results').innerHTML=found.length?found.map(card).join(''):'<p class="empty">未找到符合條件的館藏。</p>'};
 main.querySelectorAll('input,select').forEach(x=>x.addEventListener('input',update));update();
}
function articleGallery(r,photos){
 if(!photos.length)return '';
 const multi=photos.length>1;
 return '<section class="article-gallery" aria-label="館藏照片"><div class="article-gallery-track" id="article-gallery-track" tabindex="0" aria-label="照片區，可左右滑動或使用方向鍵">'+photos.map((p,i)=>'<figure class="article-slide"><button type="button" class="article-image js-zoom" '+(i===0?'id="zoom" ':'')+'data-photo="'+i+'" aria-label="放大第 '+(i+1)+' 張照片"><img src="'+e(p.src)+'" alt="'+e(p.caption||r.title+'・圖片 '+(i+1))+'" loading="'+(i===0?'eager':'lazy')+'" decoding="async"><span>放大檢視 ⤢</span></button><figcaption class="photo-caption">'+(p.caption?'<p>'+e(p.caption)+'</p>':'')+'<p class="photo-credit">圖片來源：'+e(p.credit||'圖像來源待補')+'</p></figcaption></figure>').join('')+'</div>'
 +(multi?'<div class="photo-navigation"><button class="btn" id="photo-prev" type="button" aria-label="上一張照片">← 上一張</button><span id="photo-count" aria-live="polite">1 / '+photos.length+'</span><button class="btn" id="photo-next" type="button" aria-label="下一張照片">下一張 →</button></div><div class="photo-thumbnails" aria-label="選擇照片">'+photos.map((p,i)=>'<button type="button" class="photo-thumb" data-photo-index="'+i+'" aria-label="第 '+(i+1)+' 張照片" aria-current="'+(i===0?'true':'false')+'"><img src="'+e(p.src)+'" alt="" loading="lazy"></button>').join('')+'</div>':'')+'</section>';
}
function setupGallery(r,photos){
 if(!photos.length)return;
 const track=document.querySelector('#article-gallery-track');
 const dialog=document.querySelector('#lightbox');
 track.querySelectorAll('.js-zoom').forEach(b=>b.onclick=()=>{
  const p=photos[Number(b.dataset.photo)];dialog.querySelector('img').src=p.src;dialog.querySelector('img').alt=p.caption||r.title;
  dialog.querySelector('p').textContent=[p.caption,p.credit||'圖像來源待補'].filter(Boolean).join(' — ');dialog.showModal();
 });
 if(photos.length<2)return;
 const prev=document.querySelector('#photo-prev'),next=document.querySelector('#photo-next'),count=document.querySelector('#photo-count');
 const thumbs=[...document.querySelectorAll('.photo-thumb')];
 let current=0,requested=0,scrollTimer;
 function update(i){
  current=Math.max(0,Math.min(photos.length-1,i));count.textContent=(current+1)+' / '+photos.length;
  prev.disabled=current===0;next.disabled=current===photos.length-1;
  thumbs.forEach((b,j)=>b.setAttribute('aria-current',j===current?'true':'false'));
 }
 function go(i){
  requested=Math.max(0,Math.min(photos.length-1,i));
  clearTimeout(scrollTimer);
  track.scrollTo({left:requested*track.clientWidth,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  update(requested);
 }
 track.addEventListener('scroll',()=>{
  if(!track.clientWidth)return;
  update(Math.round(track.scrollLeft/track.clientWidth));clearTimeout(scrollTimer);
  scrollTimer=setTimeout(()=>{requested=current},120);
 },{passive:true});
 track.addEventListener('keydown',ev=>{
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();go(requested+(ev.key==='ArrowLeft'?-1:1))}
 });
 prev.onclick=()=>go(requested-1);next.onclick=()=>go(requested+1);
 thumbs.forEach((b,j)=>b.onclick=()=>go(j));
 update(0);
 // 跨頁時解除待執行的計時器。
 cleanup=()=>clearTimeout(scrollTimer);
}
function recommendations(r){
 const picks=HS.recommend(records,r.id,recordCover);
 return picks.length?'<section class="article-recommendations" aria-labelledby="recommend-heading"><div class="section-head"><div><h2 id="recommend-heading">繼續探索島都</h2><p>也許你會對這些館藏感興趣。</p></div><a href="#home">返回首頁 →</a></div><div class="recommendation-grid">'+picks.map((x,i)=>galleryTile(x,i,true)).join('')+'</div></section>':'';
}
function record(id){
 const r=records.find(x=>x.id===id);if(!r)return notFound();
 const associated=issues.filter(i=>i.recordIds.includes(id)), photos=recordImages(r);
 main.innerHTML='<div class="wrap"><div class="breadcrumb"><a href="#home">← 返回首頁</a>　·　<a href="#museum">數位博物館</a> / '+e(r.category)+'</div><div class="article-head"><div class="meta">'+e(r.type==='photo'?'圖像館藏':'文章')+' · '+e(r.period)+badge(r)+'</div><h1>'+e(r.title)+'</h1><p>'+e(r.summary)+'</p></div><div class="article-layout"><article>'+articleGallery(r,photos)+'<div class="prose">'+e(r.body)+'</div></article><aside class="aside"><h3>館藏資訊</h3><dl><dt>館藏編號</dt><dd>'+e(r.id)+'</dd><dt>文章網址</dt><dd><a href="'+href('record',r.id)+'">獨立文章頁 ↗</a></dd><dt>年代</dt><dd>'+e(r.period)+'</dd><dt>分類</dt><dd>'+e(r.category)+'</dd><dt>收錄日期</dt><dd>'+e(r.date)+'</dd><dt>圖像及史料來源</dt><dd>'+(photos.length?photos.map((p,i)=>'<div>'+ (photos.length>1?'圖 '+(i+1)+'：':'')+e(p.credit||'尚未填寫')+'</div>').join(''):e(r.imageCredit||'尚未填寫'))+'<br>'+source(r.source)+'</dd><dt>參考文獻</dt><dd class="prose">'+e(r.references||'尚未填寫')+'</dd>'+(r.location?'<dt>相關地點</dt><dd><a href="'+href('map',r.id)+'">'+e(r.location.name)+' →</a><br><small>'+e(r.location.precision)+'</small></dd>':'')+'</dl><div class="tags">'+(r.tags||[]).map(t=>'<span class="tag">'+e(t)+'</span>').join('')+'</div><div class="related"><h3>收錄於主題雜誌</h3>'+(associated.length?associated.map(i=>'<p><a href="'+href('issue',i.id)+'">'+e(i.title)+' →</a></p>').join(''):'<p>尚未編入主題。</p>')+'</div></aside></div>'+recommendations(r)+'</div>';
 setupGallery(r,photos);
 main.querySelectorAll('.recommendation-grid img').forEach(img=>{const fail=()=>{img.hidden=true;img.parentElement.classList.add('image-missing')};img.addEventListener('error',fail,{once:true});if(img.complete&&!img.naturalWidth)fail()});
}
function magazine(){
 main.innerHTML='<div class="wrap">'+head('THE JOURNAL','浮世雜誌','每本雜誌都是由館藏集合而成的主題選集，點選封面即可翻閱。')+'<div class="mag-grid">'+issues.map((i,n)=>'<a class="mag-item" href="'+href('issue',i.id)+'"><div class="mag-cover '+(n%2?'dark':'')+'"><div class="mast">島 都 浮 世</div><div class="issue-no"><span>第 '+e(i.number)+' 期</span><span>'+ (i.demo?'示範刊':'專題')+'</span></div><h2>'+e(i.title)+'</h2><div class="cover-img">'+picture({title:i.title,category:i.title,image:coverOf(i)})+'</div><div class="subtitle">'+e(i.subtitle)+'</div></div><p>'+e(i.description)+'</p></a>').join('')+'</div></div>';
}
function issue(id){
 const i=issues.find(x=>x.id===id);if(!i)return notFound();const items=i.recordIds.map(id=>records.find(r=>r.id===id)).filter(Boolean);let n=0;
 main.innerHTML='<div class="wrap"><div class="breadcrumb"><a href="#magazines">浮世雜誌</a> / 第 '+e(i.number)+' 期</div>'+head('THE JOURNAL · '+i.number,i.title,i.subtitle+' — '+i.description)+'<div id="reader"></div><div class="reader-nav"><button id="prev" class="btn">← 上一頁</button><span id="page" aria-live="polite"></span><button id="next" class="btn">下一頁 →</button></div><div class="toc" aria-label="雜誌目錄"><button data-page="0">封面／導讀</button>'+items.map((r,j)=>'<button data-page="'+(j+1)+'">'+e(r.title)+'</button>').join('')+'</div></div>';
 function update(){const r=items[n-1];document.querySelector('#reader').innerHTML='<div class="reader"><div class="left"><div class="eyebrow">島都浮世 · 第 '+e(i.number)+' 期</div><div class="record-image">'+picture(r||{title:i.title,category:i.title,image:coverOf(i)})+'</div><p class="caption">'+e(r?recordImages(r)[0]?.credit||r.period:i.demo?'示範刊，非正式歷史研究成果。':i.subtitle)+'</p></div><div class="right"><div class="meta">'+(r?'館藏 '+n+' / '+items.length:'專題導讀')+'</div><h2>'+e(r?r.title:i.title)+'</h2><p>'+e(r?r.summary:i.description)+'</p>'+(r?'<a class="btn primary" href="'+href('record',r.id)+'">閱讀完整館藏 →</a>':items.length?'<button class="btn primary" id="start">開始翻閱 →</button>':'<p>尚未加入館藏。</p>')+'</div></div>';document.querySelector('#page').textContent=(n+1)+' / '+(items.length+1);document.querySelector('#prev').disabled=n===0;document.querySelector('#next').disabled=n===items.length;document.querySelectorAll('[data-page]').forEach(b=>{b.classList.toggle('active',+b.dataset.page===n);b.setAttribute('aria-current',+b.dataset.page===n?'page':'false')});const s=document.querySelector('#start');if(s)s.onclick=()=>{n=1;update()} }
 document.querySelector('#prev').onclick=()=>{n=Math.max(0,n-1);update()};document.querySelector('#next').onclick=()=>{n=Math.min(items.length,n+1);update()};document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{n=+b.dataset.page;update()});update();
}
let leafletPromise;
function getLeaflet(){if(window.L)return Promise.resolve(window.L);if(!leafletPromise)leafletPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';s.crossOrigin='anonymous';s.onload=()=>resolve(window.L);s.onerror=reject;document.head.append(s)});return leafletPromise}
function mapView(id){
 const located=records.filter(r=>r.location&&Number.isFinite(r.location.lat)&&Number.isFinite(r.location.lng));
 let selected=located.find(r=>r.id===id)?.id||located[0]?.id,leaf=null,markerGroup=null,active=true,filtered=located,overlayLayer=null,tileLayer=null;
 main.innerHTML='<div class="wrap">'+head('HISTORICAL MAP','島都時光地圖','由館藏的地點欄位自動建立點位，點選地點即可閱讀相關文章或照片。')+'<div class="filterbar"><select id="map-category" aria-label="地圖館藏分類"><option value="">所有分類</option>'+categories.map(c=>'<option>'+e(c)+'</option>').join('')+'</select><input id="map-query" type="search" placeholder="搜尋地名或文章" aria-label="地圖搜尋"><label><input type="checkbox" id="historic-layer" '+(!window.CATALOG.mapOverlay?'disabled':'')+'> 歷史地圖套疊</label></div><div class="map-layout"><div class="map-frame"><div id="fallback" class="map-fallback" aria-label="離線點位示意圖"></div><div id="leaflet" hidden></div></div><div class="map-list" id="map-list"></div></div><p id="map-status" class="map-warning">正在載入現代地圖底圖；未連線時以非按比例的示意圖替代。</p><p class="map-warning">示範點位僅代表現代區域，非經考證的歷史地址。正式點位須填寫位置依據與精確度。歷史地圖套疊需另提供已校正及取得使用權的圖資。</p></div>';
 const fallback=document.querySelector('#fallback'),list=document.querySelector('#map-list'),mapElm=document.querySelector('#leaflet'),status=document.querySelector('#map-status');
 function select(id){selected=id;render();const r=filtered.find(r=>r.id===id);if(leaf&&r)leaf.panTo([r.location.lat,r.location.lng]);}
 function render(){const q=document.querySelector('#map-query').value.trim().toLowerCase(),c=document.querySelector('#map-category').value;filtered=located.filter(r=>(!c||r.category===c)&&(!q||[r.title,r.location.name,r.category].join(' ').toLowerCase().includes(q))); if(!filtered.some(r=>r.id===selected))selected=filtered[0]?.id;
 list.innerHTML=filtered.length?filtered.map((r,j)=>'<div class="map-card '+(selected===r.id?'active':'')+'" data-id="'+e(r.id)+'"><button class="btn" type="button" data-select="'+e(r.id)+'">'+(j+1)+' · '+e(r.location.name)+'</button><h3>'+e(r.title)+badge(r)+'</h3><p>'+e(r.location.precision||'精度待補')+'</p>'+(r.location.source?'<p>依據：'+source(r.location.source)+'</p>':'')+'<a href="'+href('record',r.id)+'">閱讀館藏 →</a></div>').join(''):'<p class="empty">沒有符合條件的點位。</p>';
 list.querySelectorAll('[data-select]').forEach(b=>b.onclick=()=>select(b.dataset.select));
 fallback.innerHTML=filtered.map((r,j)=>{const x=Math.max(12,Math.min(90,22+(r.location.lng-121.50)*3000)),y=Math.max(10,Math.min(90,85-(r.location.lat-25.03)*2800));return '<button class="pin '+(selected===r.id?'active':'')+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+e(r.location.name)+'" data-pin="'+e(r.id)+'">'+(j+1)+'</button>'}).join('');
 fallback.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>select(b.dataset.pin));
 if(leaf){markerGroup.clearLayers();filtered.forEach((r,j)=>{const m=L.circleMarker([r.location.lat,r.location.lng],{radius:r.id===selected?12:8,color:'#fff',weight:2,fillColor:r.id===selected?'#25473f':'#9a4939',fillOpacity:1}).addTo(markerGroup);const t=document.createElement('span');t.textContent=(j+1)+' · '+r.location.name;m.bindTooltip(t);m.on('click',()=>select(r.id))})} }
 document.querySelectorAll('#map-query,#map-category').forEach(x=>x.addEventListener('input',render));render();
 getLeaflet().then(L=>{if(!active||!L)return;mapElm.hidden=false;leaf=L.map(mapElm).setView([25.043,121.511],14);tileLayer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(leaf);tileLayer.once('tileload',()=>{if(active){fallback.hidden=true;status.textContent='現代地圖底圖：OpenStreetMap。歷史點位以館藏考證資料為準。'}});tileLayer.on('tileerror',()=>{if(active&&!fallback.hidden){mapElm.hidden=true;status.textContent='現代地圖未載入，現顯示離線點位示意圖。'}});tileLayer.on('tileload',()=>{if(active){mapElm.hidden=false;fallback.hidden=true;leaf.invalidateSize({pan:false})}});markerGroup=L.layerGroup().addTo(leaf);render();if(located.length>1)leaf.fitBounds(located.map(r=>[r.location.lat,r.location.lng]),{padding:[40,40],maxZoom:16});const o=window.CATALOG.mapOverlay; if(o&&safeImg(o.image)&&Array.isArray(o.bounds)){overlayLayer=L.imageOverlay(safeImg(o.image),o.bounds,{opacity:.75,attribution:e(o.credit||'歷史圖資')});document.querySelector('#historic-layer').onchange=ev=>ev.target.checked?overlayLayer.addTo(leaf):overlayLayer.remove()} }).catch(()=>{if(active)status.textContent='目前離線：使用點位示意圖（非精確歷史地圖）。'});
 cleanup=()=>{active=false;if(leaf)leaf.remove()};
}
function about(){main.innerHTML="<div class=\"wrap\"><div class=\"page-title\"><div class=\"eyebrow\">TOUTOUKIYO · 1895—1945</div><h1>關於島都浮世</h1><p>從街角的冰屋、沿街叫賣的行商，到車站裡的出札孃，島都浮世透過歷史影像、報刊與文獻，帶你走進 1895 至 1945 年的臺北。</p></div><div class=\"about-text\"><h2>從一張照片開始</h2><p>一杯花生賣多少錢？沒有家用冰箱的年代，誰把冰送到店家？翻閱日治時期的臺北街景，我們把目光從建築移向街上的人，追索他們怎麼工作、移動，又在哪裡消磨閒暇。</p><h2>三種逛法</h2><p>從<a href=\"index.html#home\">影像牆</a>隨機遇見一張照片，到<a href=\"archive.html\">館藏目錄</a>按主題尋找文章，或跟著<a href=\"index.html#magazines\">浮世雜誌</a>的選篇順序閱讀。</p><h2>照片從哪裡來？</h2><p>讀圖時，請留意影像拍攝的時代、取景與原刊物的立場。照片下方列有圖像來源，相關史料與參考文獻可在館藏資訊中查閱。角落的「島都浮世」標示網站名稱，圖像使用請查閱原典藏單位的授權條件。</p><p>若你認得照片中的人物或地點，歡迎附上文章連結與線索，透過 <a href=\"https://www.threads.net/@toutoukiyo1895\" rel=\"noopener\" target=\"_blank\">Threads @toutoukiyo1895</a> 與我們聯絡。</p></div></div>"}
function notFound(){main.innerHTML='<div class="wrap"><h1>找不到此館藏</h1><p><a href="#museum">回到數位博物館</a></p></div>'}
function route(){
 if(cleanup){cleanup();cleanup=null}
 const [page,arg]=location.hash.slice(1).split('/');let id;try{id=decodeURIComponent(arg||'')}catch{id=''};
 const p=page||(staticRecord?'record':'home');if(!page&&staticRecord)id=staticRecord;
 const restoring=p==='home'&&HS.needsRestore({hasMemory:!!homeMemory,previousPage,navType,returnToken:storeGet(RETURN_KEY),explicitReturn:storeGet(EXPLICIT_RETURN),referrer:document.referrer});
 if(p==='home'){storePut(RETURN_KEY,false);storePut(EXPLICIT_RETURN,false);if(!restoring)homeMemory=null}
 document.querySelectorAll('nav a').forEach(a=>{const on=a.dataset.nav===({record:'museum',issue:'magazines'}[p]||p);a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const handlers={home:()=>home(restoring),museum,record,magazines:magazine,issue,map:mapView,about};
 (Object.hasOwn(handlers,p)?handlers[p]:notFound)(id);
 if(staticRecord)main.querySelectorAll('a[href^="#"]').forEach(a=>a.setAttribute('href','index.html'+a.getAttribute('href')));
 document.title=(p==='home'?'島都浮世｜日治臺北的街道、職業與日常生活':({museum:'數位博物館',magazines:'浮世雜誌',map:'歷史地圖',about:'關於',record:records.find(r=>r.id===id)?.title,issue:issues.find(r=>r.id===id)?.title}[p]||'館藏')+'｜島都浮世');
 if(!restoring)window.scrollTo({top:0,behavior:'instant'});
 previousPage=p;
}
document.querySelector('#close-lightbox').onclick=()=>document.querySelector('#lightbox').close();
document.querySelector('#lightbox').addEventListener('click',ev=>{if(ev.target===ev.currentTarget)ev.currentTarget.close()});
document.querySelector('.skip').addEventListener('click',ev=>{ev.preventDefault();main.focus();main.scrollIntoView()});
if(staticRecord)document.addEventListener('click',ev=>{const link=ev.target.closest('a');if(link&&link.getAttribute('href')==='index.html#home'&&storeGet(RETURN_KEY)&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&ev.button===0)storePut(EXPLICIT_RETURN,true)});
if(staticRecord)document.querySelectorAll('a[href="index.html#about"]').forEach(a=>a.setAttribute('href','about.html'));
window.addEventListener('hashchange',route);route();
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

// Position the display mark on the photograph, excluding any letterboxing.
;(()=>{
 const selector='.gallery-media img,.record-image img,.cover-img img,.article-image img,#lightbox img';
 function place(img){
  if(!img.matches(selector))return;
  const host=img.parentElement;
  let mark=host.querySelector(':scope > .island-mark');
  if(!img.naturalWidth||img.hidden||img.clientWidth<90){if(mark)mark.hidden=true;return}
  if(!mark){mark=document.createElement('i');mark.className='island-mark';mark.setAttribute('aria-hidden','true');mark.textContent='島都浮世';host.append(mark)}
  const w=img.clientWidth,h=img.clientHeight;
  const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
  const fit=getComputedStyle(img).objectFit==='contain';
  const dx=fit?(w-scale*img.naturalWidth)/2:0,dy=fit?(h-scale*img.naturalHeight)/2:0;
  mark.hidden=false;
  mark.style.top=(img.offsetTop+dy+8)+'px';
  mark.style.left=(img.offsetLeft+w-dx-9)+'px';
  mark.style.fontSize=Math.min(15,Math.max(10,(w-2*dx)*.032))+'px';
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(entries=>entries.forEach(x=>place(x.target))):null;
 function watch(img){if(img.matches(selector)){observer?.observe(img);place(img)}}
 document.addEventListener('load',ev=>{if(ev.target instanceof HTMLImageElement)watch(ev.target)},true);
 document.querySelectorAll(selector).forEach(watch);
 if(!observer)window.addEventListener('resize',()=>document.querySelectorAll(selector).forEach(place));
})();
