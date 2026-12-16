'use strict';
const {records,issues}=window.CATALOG;
const main=document.querySelector('main');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=esc;
const href=(kind,id)=>'#'+kind+'/'+encodeURIComponent(id);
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
const coverOf=i=>i.coverRecordId?records.find(r=>r.id===i.coverRecordId)?.image||'':i.cover;
const sorted=[...records].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const categories=[...new Set(records.map(r=>r.category).filter(Boolean))];
const badge=r=>r.demo?' <span class="demo">示範</span>':'';
const picture=(r)=>safeImg(r.image)?'<img src="'+e(safeImg(r.image))+'" alt="'+e(r.title)+'" loading="lazy">':'<div class="placeholder">'+e(r.category||r.subtitle||'館藏')+'</div>';
const card=r=>'<a class="record" href="'+href('record',r.id)+'"><div class="record-image">'+picture(r)+'</div><div class="record-body"><div class="meta">'+e(r.type==='photo'?'圖像館藏':'文章')+' · '+e(r.category)+badge(r)+'</div><h3>'+e(r.title)+'</h3><p>'+e(r.summary)+'</p></div></a>';
const head=(label,title,desc)=>'<div class="page-title"><div class="eyebrow">'+e(label)+'</div><h1>'+e(title)+'</h1><p>'+e(desc)+'</p></div>';
const sections=(title,desc,to)=>'<div class="section-head"><div><h2>'+e(title)+'</h2><p>'+e(desc)+'</p></div>'+(to?'<a href="'+to+'">查看全部 →</a>':'')+'</div>';
let cleanup=null;
// 首頁直接讀取同一份館藏，不建立第二份圖牆清單。
function galleryTile(r, index){
 const img=safeImg(r.image);
 return '<a class="gallery-tile" href="'+href('record',r.id)+'" aria-label="閱讀館藏：'+e(r.title)+'">'
 +'<div class="gallery-media"><img src="'+e(img)+'" alt="" '+(index<6?'loading="eager"':'loading="lazy"')+' decoding="async"><span class="gallery-image-error">圖片無法載入</span></div>'
 +'<div class="gallery-info"><div class="gallery-meta">'+e(r.category)+(r.period?' · '+e(r.period):'')+badge(r)+'</div><h2>'+e(r.title)+'</h2><span class="gallery-arrow" aria-hidden="true">↗</span></div></a>';
}
function home(){
 main.innerHTML='<section class="gallery-shell"><div class="gallery-heading"><div><p class="eyebrow">TAIHOKU · 1895—1945</p><h1>島都影像誌</h1></div><div class="gallery-heading-right"><p>循著影像，重訪臺北的歷史。</p><a class="gallery-link" href="#museum">瀏覽完整館藏 →</a></div></div>'
 +'<div class="gallery-toolbar"><label for="home-category">主題</label><select id="home-category"><option value="">全部館藏</option>'+categories.map(c=>'<option value="'+e(c)+'">'+e(c)+'</option>').join('')+'</select><input id="home-query" type="search" aria-label="搜尋首頁館藏" placeholder="搜尋館藏…"><span id="home-count" aria-live="polite"></span></div>'
 +'<div id="gallery-results"></div><div id="gallery-unpictured"></div></section>';
 const results=document.querySelector('#gallery-results'), unpictured=document.querySelector('#gallery-unpictured');
 function update(){
  const c=document.querySelector('#home-category').value,q=document.querySelector('#home-query').value.trim().toLowerCase();
  const found=sorted.filter(r=>(!c||r.category===c)&&(!q||[r.title,r.category,r.period,r.summary,r.body,...(r.tags||[])].join(' ').toLowerCase().includes(q)));
  const illustrated=found.filter(r=>safeImg(r.image)), other=found.filter(r=>!safeImg(r.image));
  document.querySelector('#home-count').textContent=illustrated.length+' 筆影像館藏 / '+found.length+' 筆館藏';
  if(illustrated.length){
   results.innerHTML='<div class="gallery-masonry" style="--gallery-cols:'+Math.min(illustrated.length,4)+'">'+illustrated.map(galleryTile).join('')+'</div>';
   results.querySelectorAll('.gallery-media img').forEach(img=>{
    const fail=()=>{img.hidden=true;img.parentElement.classList.add('image-missing')};
    img.addEventListener('error',fail,{once:true});
    if(img.complete&&!img.naturalWidth)fail();
   });
  }else results.innerHTML='<p class="empty">'+(found.length?'此分類目前沒有封面圖片。':'未找到符合條件的館藏。')+'</p>';
  unpictured.innerHTML=other.length?'<section class="unpictured"><div class="section-head"><div><h2>其他館藏</h2><p>目前尚無封面圖片，仍可閱讀完整內容。</p></div></div><div class="unpictured-grid">'+other.map(r=>'<a class="unpictured-record" href="'+href('record',r.id)+'"><div><span class="meta">'+e(r.category)+badge(r)+'</span><h3>'+e(r.title)+'</h3></div><span aria-hidden="true">↗</span></a>').join('')+'</div></section>':'';
 }
 document.querySelector('#home-category').addEventListener('change',update);
 document.querySelector('#home-query').addEventListener('input',update);
 update();
}
function museum(){
 main.innerHTML='<div class="wrap">'+head('DIGITAL MUSEUM','數位博物館','文章與照片是每一筆獨立的館藏；從主題、關鍵字或媒介尋找史料。')+'<div class="filterbar"><input id="q" type="search" placeholder="搜尋文章、照片、地名、標籤…" aria-label="搜尋館藏"><select id="category" aria-label="主題"><option value="">所有主題</option>'+categories.map(c=>'<option>'+e(c)+'</option>').join('')+'</select><select id="type" aria-label="館藏類型"><option value="">所有類型</option><option value="article">文章</option><option value="photo">照片</option></select></div><div class="count" aria-live="polite"></div><div class="collection" id="results"></div></div>';
 const update=()=>{const q=document.querySelector('#q').value.trim().toLowerCase(),c=document.querySelector('#category').value,t=document.querySelector('#type').value;const found=sorted.filter(r=>(!q||[r.title,r.summary,r.body,r.category,r.period,r.location?.name,...(r.tags||[])].join(' ').toLowerCase().includes(q))&&(!c||c===r.category)&&(!t||t===r.type)); document.querySelector('.count').textContent='共 '+found.length+' 筆館藏';document.querySelector('#results').innerHTML=found.length?found.map(card).join(''):'<p class="empty">未找到符合條件的館藏。</p>'};
 main.querySelectorAll('input,select').forEach(x=>x.addEventListener('input',update));update();
}
function record(id){
 const r=records.find(x=>x.id===id);if(!r)return notFound();
 const associated=issues.filter(i=>i.recordIds.includes(id));
 main.innerHTML='<div class="wrap"><div class="breadcrumb"><a href="#museum">數位博物館</a> / '+e(r.category)+'</div><div class="article-head"><div class="meta">'+e(r.type==='photo'?'圖像館藏':'文章')+' · '+e(r.period)+badge(r)+'</div><h1>'+e(r.title)+'</h1><p>'+e(r.summary)+'</p></div><div class="article-layout"><article>'+(safeImg(r.image)?'<button class="article-image" id="zoom"><img src="'+e(safeImg(r.image))+'" alt="'+e(r.title)+'"><span>放大檢視 ⤢</span></button><p class="caption">'+e(r.imageCredit||'圖像來源待補')+'</p>':'')+'<div class="prose">'+e(r.body)+'</div></article><aside class="aside"><h3>館藏資訊</h3><dl><dt>館藏編號</dt><dd>'+e(r.id)+'</dd><dt>年代</dt><dd>'+e(r.period)+'</dd><dt>分類</dt><dd>'+e(r.category)+'</dd><dt>收錄日期</dt><dd>'+e(r.date)+'</dd><dt>圖像及史料來源</dt><dd>'+e(r.imageCredit||'尚未填寫')+'<br>'+source(r.source)+'</dd><dt>參考文獻</dt><dd class="prose">'+e(r.references||'尚未填寫')+'</dd>'+(r.location?'<dt>相關地點</dt><dd><a href="'+href('map',r.id)+'">'+e(r.location.name)+' →</a><br><small>'+e(r.location.precision)+'</small></dd>':'')+'</dl><div class="tags">'+(r.tags||[]).map(t=>'<span class="tag">'+e(t)+'</span>').join('')+'</div><div class="related"><h3>收錄於主題雜誌</h3>'+(associated.length?associated.map(i=>'<p><a href="'+href('issue',i.id)+'">'+e(i.title)+' →</a></p>').join(''):'<p>尚未編入主題。</p>')+'</div></aside></div></div>';
 if(r.image&&document.querySelector('#zoom'))document.querySelector('#zoom').onclick=()=>{const d=document.querySelector('#lightbox');d.querySelector('img').src=safeImg(r.image);d.querySelector('img').alt=r.title;d.querySelector('p').textContent=r.imageCredit;d.showModal()};
}
function magazine(){
 main.innerHTML='<div class="wrap">'+head('THE JOURNAL','浮世雜誌','每本雜誌都是由館藏集合而成的主題選集，點選封面即可翻閱。')+'<div class="mag-grid">'+issues.map((i,n)=>'<a class="mag-item" href="'+href('issue',i.id)+'"><div class="mag-cover '+(n%2?'dark':'')+'"><div class="mast">島 都 浮 世</div><div class="issue-no"><span>第 '+e(i.number)+' 期</span><span>'+ (i.demo?'示範刊':'專題')+'</span></div><h2>'+e(i.title)+'</h2><div class="cover-img">'+picture({title:i.title,category:i.title,image:coverOf(i)})+'</div><div class="subtitle">'+e(i.subtitle)+'</div></div><p>'+e(i.description)+'</p></a>').join('')+'</div></div>';
}
function issue(id){
 const i=issues.find(x=>x.id===id);if(!i)return notFound();const items=i.recordIds.map(id=>records.find(r=>r.id===id)).filter(Boolean);let n=0;
 main.innerHTML='<div class="wrap"><div class="breadcrumb"><a href="#magazines">浮世雜誌</a> / 第 '+e(i.number)+' 期</div>'+head('THE JOURNAL · '+i.number,i.title,i.subtitle+' — '+i.description)+'<div id="reader"></div><div class="reader-nav"><button id="prev" class="btn">← 上一頁</button><span id="page" aria-live="polite"></span><button id="next" class="btn">下一頁 →</button></div><div class="toc" aria-label="雜誌目錄"><button data-page="0">封面／導讀</button>'+items.map((r,j)=>'<button data-page="'+(j+1)+'">'+e(r.title)+'</button>').join('')+'</div></div>';
 function update(){const r=items[n-1];document.querySelector('#reader').innerHTML='<div class="reader"><div class="left"><div class="eyebrow">島都浮世 · 第 '+e(i.number)+' 期</div><div class="record-image">'+picture(r||{title:i.title,category:i.title,image:coverOf(i)})+'</div><p class="caption">'+e(r?r.imageCredit||r.period:i.demo?'示範刊，非正式歷史研究成果。':i.subtitle)+'</p></div><div class="right"><div class="meta">'+(r?'館藏 '+n+' / '+items.length:'專題導讀')+'</div><h2>'+e(r?r.title:i.title)+'</h2><p>'+e(r?r.summary:i.description)+'</p>'+(r?'<a class="btn primary" href="'+href('record',r.id)+'">閱讀完整館藏 →</a>':items.length?'<button class="btn primary" id="start">開始翻閱 →</button>':'<p>尚未加入館藏。</p>')+'</div></div>';document.querySelector('#page').textContent=(n+1)+' / '+(items.length+1);document.querySelector('#prev').disabled=n===0;document.querySelector('#next').disabled=n===items.length;document.querySelectorAll('[data-page]').forEach(b=>{b.classList.toggle('active',+b.dataset.page===n);b.setAttribute('aria-current',+b.dataset.page===n?'page':'false')});const s=document.querySelector('#start');if(s)s.onclick=()=>{n=1;update()} }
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
function about(){main.innerHTML='<div class="wrap">'+head('ABOUT','關於島都浮世','以臺北的都市歷史、庶民生活與文化記憶為中心。')+'<div class="about-text"><h2>我們如何呈現歷史</h2><p>數位博物館以文章、影像與史料為獨立館藏；浮世雜誌將館藏編輯成主題專題；歷史地圖以經考證的空間位置串聯原始資料。三者共用同一套館藏資料，不重複維護內容。</p><h2>史料與圖像</h2><p>初始內容是功能與版面示範，尚未匯入正式的島都浮世文章。AI 示意插畫並非歷史照片；所有正式圖片須另核對典藏與使用權。示範點位不得當作研究地圖。</p><h2>社群</h2><p><a class="btn" href="https://www.threads.net/@toutoukiyo1895" target="_blank" rel="noopener">Threads · @toutoukiyo1895 ↗</a></p></div></div>'}
function notFound(){main.innerHTML='<div class="wrap"><h1>找不到此館藏</h1><p><a href="#museum">回到數位博物館</a></p></div>'}
function route(){if(cleanup){cleanup();cleanup=null}const [page,arg]=location.hash.slice(1).split('/');let id;try{id=decodeURIComponent(arg||'')}catch{id=''};const p=page||'home';document.querySelectorAll('nav a').forEach(a=>{const on=a.dataset.nav===({record:'museum',issue:'magazines'}[p]||p);a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});({home,museum,record,magazines:magazine,issue,map:mapView,about}[p]||notFound)(id);document.title=({home:'島都浮世',museum:'數位博物館',magazines:'浮世雜誌',map:'歷史地圖',about:'關於',record:records.find(r=>r.id===id)?.title,issue:issues.find(r=>r.id===id)?.title}[p]||'館藏')+'｜島都浮世';window.scrollTo(0,0)}
document.querySelector('#close-lightbox').onclick=()=>document.querySelector('#lightbox').close();
document.querySelector('#lightbox').addEventListener('click',ev=>{if(ev.target===ev.currentTarget)ev.currentTarget.close()});
document.querySelector('.skip').addEventListener('click',ev=>{ev.preventDefault();main.focus();main.scrollIntoView()});
window.addEventListener('hashchange',route);route();
