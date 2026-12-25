/* 島都浮世：瀏覽器與 Node 共用的資料驗證、靜態頁產生器。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SiteBuild=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const BASE='https://jason910703-gif.github.io/toutoukiyo1895.github.io/';
const ID=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const str=v=>typeof v==='string'&&v.trim()!=='';
const clone=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const fileText=m=>'/* 島都浮世館藏資料 */\nwindow.CATALOG = '+JSON.stringify(m,null,2)+';\n';
function parseCatalog(s){const m=String(s).match(/^\s*(?:\/\*[\s\S]*?\*\/\s*)?window\.CATALOG\s*=\s*([\s\S]*?)\s*;?\s*$/);if(!m)throw Error('無法辨識 catalog.js 格式');return JSON.parse(m[1]);}
const dataImage=x=>typeof x==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
function assetPath(x){if(typeof x!=='string')return false;try{const d=decodeURIComponent(x);return d.startsWith('assets/')&&!/[\\\u0000-\u001f<>"'?#%]/.test(d)&&!d.split('/').some(p=>!p||p==='.'||p==='..')&&/\.(?:webp|png|jpe?g|gif|avif)$/i.test(d)}catch{return false}}
function photos(r){return Array.isArray(r?.images)&&r.images.length?r.images.map(p=>typeof p==='string'?{src:p,credit:r.imageCredit||'',caption:''}:p||{}):r?.image?[{src:r.image,credit:r.imageCredit||'',caption:''}]:[]}
function diffs(before,after){const result={};for(const k of ['records','issues']){const a=new Map((before[k]||[]).map(x=>[x.id,x])),b=new Map((after[k]||[]).map(x=>[x.id,x]));result[k]={added:[...b.values()].filter(x=>!a.has(x.id)),modified:[...b.values()].filter(x=>a.has(x.id)&&!equal(a.get(x.id),x)),deleted:[...a.values()].filter(x=>!b.has(x.id))}}return result}
function validate(m,{allowData=false}={}){
 const errors=[],paths=new Set(),ids=new Set(),issues=new Set(),recordMap=new Map();
 const bad=(label,msg)=>errors.push(label+'：'+msg);
 const img=(p,label)=>{if(allowData&&dataImage(p))return;if(!assetPath(p))bad(label,'不合法的圖片路徑');else paths.add(decodeURIComponent(p))};
 if(!m||!Array.isArray(m.records)||!Array.isArray(m.issues))return{errors:['館藏與雜誌必須是陣列'],paths:[]};
 for(const r of m.records){if(!r||typeof r!=='object'){bad('館藏','格式錯誤');continue}const l=r.title||r.id||'未命名館藏';
  if(!ID.test(r.id||''))bad(l,'館藏代號格式無效');else if(ids.has(r.id))bad(l,'館藏代號重複');else{ids.add(r.id);recordMap.set(r.id,r)}
  if(!str(r.title)||!str(r.category)||!['article','photo'].includes(r.type))bad(l,'標題、分類或館藏類型無效');
  if(typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)bad(l,'收錄日期格式無效');
  if(r.year!=null&&(!Number.isInteger(r.year)||r.year<1800||r.year>2100))bad(l,'西元年份超出範圍');
  for(const k of ['body','summary','period','source','references','imageCredit'])if(r[k]!=null&&typeof r[k]!=='string')bad(l,k+' 必須是文字');
  if(r.tags!=null&&(!Array.isArray(r.tags)||r.tags.some(x=>typeof x!=='string')))bad(l,'標籤格式錯誤');
  if(r.images!=null&&!Array.isArray(r.images))bad(l,'images 必須是陣列');
  const ps=photos(r);if(r.type==='photo'&&!ps.length)bad(l,'照片館藏必須至少一張圖片');
  ps.forEach((p,i)=>{img(p.src,l+' 圖 '+(i+1));if(!str(p.credit))bad(l,'圖 '+(i+1)+' 缺少圖片來源');if(p.caption!=null&&typeof p.caption!=='string')bad(l,'圖片說明必須是文字')});
  if(r.image)img(r.image,l+' 封面');
  if(r.images?.length&&r.image&&photos(r)[0].src!==r.image)bad(l,'封面與第一張圖片不一致');
  const loc=r.location;if(loc!=null&&(typeof loc!=='object'||!str(loc.name)||!Number.isFinite(loc.lat)||!Number.isFinite(loc.lng)||Math.abs(loc.lat)>90||Math.abs(loc.lng)>180||!str(loc.precision)||!str(loc.source)))bad(l,'地點必須包含合法座標、精確度與考證依據');
 }
 for(const i of m.issues){if(!i||typeof i!=='object'){bad('雜誌','格式錯誤');continue}const l=i.title||i.id||'未命名雜誌';
  if(!ID.test(i.id||'')||issues.has(i.id))bad(l,'雜誌代號無效或重複');else issues.add(i.id);
  if(!str(i.title)||!str(String(i.number??'')))bad(l,'期號及標題必填');
  if(!Array.isArray(i.recordIds))bad(l,'目錄格式錯誤');else{if(new Set(i.recordIds).size!==i.recordIds.length)bad(l,'目錄館藏重複');i.recordIds.forEach(id=>{if(!ids.has(id))bad(l,'引用不存在的館藏 '+id)})}
  if(i.coverRecordId&&(!ids.has(i.coverRecordId)||!photos(recordMap.get(i.coverRecordId)).length))bad(l,'封面館藏不存在或無圖片');
  if(i.cover)img(i.cover,l+' 封面');
 }
 const o=m.mapOverlay;if(o){img(o.image,'歷史地圖');if(!Array.isArray(o.bounds)||o.bounds.length!==2||!o.bounds.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180))bad('歷史地圖','套疊座標格式錯誤')}
 return{errors,paths:[...paths].sort()};
}
function assertValid(m,options){const v=validate(m,options);if(v.errors.length)throw Error(v.errors.join('\n'));return v}
const url=id=>BASE+'records/'+encodeURIComponent(id)+'/';
const nav=[['home','首頁'],['museum','數位博物館'],['magazines','浮世雜誌'],['map','歷史地圖'],['about','關於']];
const brand='<a class="brand" href="index.html#home"><span class="brand-mark">島</span><span><strong>島都浮世</strong><small>TOUTOUKIYO · 1895—1945</small></span></a>';
function header(){return '<a class="skip" href="#main">跳到內容</a><header><div class="header-inner">'+brand+'<nav aria-label="主要導覽">'+nav.map(([p,t])=>'<a href="index.html#'+p+'" data-nav="'+p+'">'+t+'</a>').join('')+'</nav><a class="search-link" href="index.html#museum">⌕ 搜尋</a></div></header>'}
const footer='<footer><div>'+brand+'<p>閱讀、收藏，重訪臺北的歷史。</p></div><div class="footer-links"><a href="index.html#museum">數位館藏</a><a href="index.html#magazines">主題雜誌</a><a href="index.html#map">歷史地圖</a><a href="index.html#about">館藏說明</a></div><small>館藏與地點以史料考證為準</small></footer>';
const lightbox='<dialog id="lightbox"><button id="close-lightbox" aria-label="關閉照片">×</button><img alt=""><p></p></dialog>';
const desc=r=>String(r.summary||r.body||r.title).replace(/\s+/g,' ').trim().slice(0,155);
function seriesName(title){
 const match=String(title||'').normalize('NFKC').trim().replace(/\s+/g,' ').match(/^(.+?)\s*之\s*(?:[一二三四五六七八九十百零〇兩]+|[0-9]+)$/u);
 return match?match[1].trim():'';
}
function prioritize(list,title){
 const key=seriesName(title);
 if(!key)return list;
 const same=[],other=[];
 for(const x of list)(seriesName(x.title)===key?same:other).push(x);
 return same.concat(other);
}
function recordPage(r,m){
 const ps=photos(r),p=ps[0],title=r.title+'｜島都浮世',canonicalURL=url(r.id),description=desc(r);
 const image=p&&assetPath(p.src)?BASE+p.src:'';
 const schema={'@context':'https://schema.org','@type':r.type==='photo'?'ImageObject':'Article',name:r.title,headline:r.title,description,url:canonicalURL,inLanguage:'zh-Hant',...(image?{image}:{}),isPartOf:{'@type':'WebSite',name:'島都浮世',url:BASE}};
 const json=JSON.stringify(schema).replace(/</g,'\\u003c');
 const meta='<title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(canonicalURL)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(canonicalURL)+'">'+(image?'<meta property="og:image" content="'+esc(image)+'">':'')+'<meta name="twitter:card" content="summary_large_image">'+(r.demo?'<meta name="robots" content="noindex">':'')+'<script type="application/ld+json">'+json+'</script>';
 const fig=ps.map((p,i)=>'<figure><img src="'+esc(p.src)+'" alt="'+esc(p.caption||r.title+'・圖片 '+(i+1))+'" loading="'+(i?'lazy':'eager')+'"><figcaption class="caption">'+esc(p.caption||'')+' 圖片來源：'+esc(p.credit)+'</figcaption></figure>').join('');
 const associated=m.issues.filter(i=>i.recordIds.includes(r.id));
 const picks=prioritize(m.records.filter(x=>x.id!==r.id&&!x.demo&&(x.type==='article'||(seriesName(r.title)&&seriesName(x.title)===seriesName(r.title)))&&photos(x).length),r.title).slice(0,6);
 const related=picks.length?'<section class="article-recommendations"><div class="section-head"><div><h2>繼續探索島都</h2></div></div><div class="recommendation-grid">'+picks.map(x=>'<a class="gallery-tile" href="records/'+esc(x.id)+'/index.html" aria-label="閱讀館藏：'+esc(x.title)+'"><div class="gallery-media"><img loading="lazy" src="'+esc(photos(x)[0].src)+'" alt=""></div><div class="gallery-info"><div class="gallery-meta">'+esc(x.category)+'</div><h3>'+esc(x.title)+'</h3></div></a>').join('')+'</div></section>':'';
 const content='<div class="wrap"><div class="breadcrumb"><a href="index.html#home">← 返回首頁</a>　·　<a href="index.html#museum">數位博物館</a> / '+esc(r.category)+'</div><div class="article-head"><div class="meta">'+esc(r.period||'')+'</div><h1>'+esc(r.title)+'</h1><p>'+esc(r.summary||'')+'</p></div><div class="article-layout"><article class="static-article">'+fig+'<div class="prose">'+esc(r.body)+'</div></article><aside class="aside"><h3>館藏資訊</h3><dl><dt>館藏編號</dt><dd>'+esc(r.id)+'</dd><dt>分類</dt><dd>'+esc(r.category)+'</dd><dt>收錄日期</dt><dd>'+esc(r.date)+'</dd><dt>史料來源</dt><dd>'+esc(r.source||'尚未填寫')+'</dd><dt>參考文獻</dt><dd class="prose">'+esc(r.references||'尚未填寫')+'</dd></dl>'+associated.map(i=>'<p><a href="index.html#issue/'+esc(i.id)+'">'+esc(i.title)+'</a></p>').join('')+'</aside></div>'+related+'</div>';
 return '<!doctype html>\n<!-- 島都浮世自動產生；請從館藏資料更新。 -->\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="../../">'+meta+'<link rel="stylesheet" href="style.css"><script src="data/catalog.js" defer></script><script src="home-state.js" defer></script><script src="records/manifest.js" defer></script><script src="app.js" defer></script></head><body data-static-record="'+esc(r.id)+'">'+header()+'<main id="main" tabindex="-1">'+content+'</main>'+footer+lightbox+'</body></html>\n';
}
function tombstone(id){return '<!doctype html>\n<!-- 島都浮世自動產生；已移除館藏。 -->\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><base href="../../"><title>館藏已移除｜島都浮世</title><link rel="stylesheet" href="style.css"></head><body>'+header()+'<main id="main" class="wrap" tabindex="-1"><h1>此館藏已移除</h1><p><a href="index.html#museum">回到數位博物館</a></p></main>'+footer+'</body></html>\n'}
function infoPage(file,title,description,body){
 const canonical=BASE+file;
 return '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><link rel="canonical" href="'+canonical+'"><meta name="description" content="'+esc(description)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:url" content="'+canonical+'"><meta property="og:type" content="website"><meta property="og:description" content="'+esc(description)+'"><link rel="stylesheet" href="style.css"></head><body>'+header().replaceAll('index.html#about','about.html').replace('<a href="about.html" data-nav', '<a href="books.html" data-nav="books">研究書櫃</a><a href="about.html" data-nav')+'<main id="main" tabindex="-1">'+body+'</main>'+footer.replaceAll('index.html#about','about.html')+'</body></html>';
}
function archive(m){
 const list=m.records.filter(x=>!x.demo),cats=[...new Set(list.map(x=>x.category))];
 const groups=cats.map(c=>'<section><h2>'+esc(c)+'</h2><ul>'+list.filter(x=>x.category===c).map(x=>'<li><a href="records/'+esc(x.id)+'/index.html">'+esc(x.title)+'</a></li>').join('')+'</ul></section>').join('');
 return infoPage('archive.html','館藏目錄｜島都浮世','按主題查閱日治時期臺北的街道、職業與生活影像。','<div class="wrap archive-list"><div class="page-title"><h1>館藏目錄</h1><p>共 '+list.length+' 筆館藏　<a href="index.html#museum">搜尋館藏 →</a></p></div>'+groups+'</div>');
}
function generate(m,oldIds=[]){assertValid(m);const entries=new Map(),live=new Set(m.records.map(r=>r.id)),removed=[...new Set(oldIds.filter(id=>ID.test(id)&&!live.has(id)))].sort();for(const r of m.records)entries.set('records/'+r.id+'/index.html',recordPage(r,m));for(const id of removed)entries.set('records/'+id+'/index.html',tombstone(id));
 entries.set('records/manifest.json',JSON.stringify({version:1,ids:[...live].sort(),removed},null,2)+'\n');
 entries.set('records/manifest.js','/* 自動產生：可連結的獨立館藏頁 */\nwindow.STATIC_RECORD_IDS = '+JSON.stringify([...live].sort())+';\n');
 entries.set('archive.html',archive(m));
 entries.set('about.html',infoPage('about.html','關於島都浮世｜日治臺北的影像與生活史',"從街角的冰屋、沿街叫賣的行商，到車站裡的出札孃，島都浮世透過歷史影像、報刊與文獻，帶你走進 1895 至 1945 年的臺北。","<div class=\"wrap\"><div class=\"page-title\"><div class=\"eyebrow\">TOUTOUKIYO · 1895—1945</div><h1>關於島都浮世</h1><p>從街角的冰屋、沿街叫賣的行商，到車站裡的出札孃，島都浮世透過歷史影像、報刊與文獻，帶你走進 1895 至 1945 年的臺北。</p></div><div class=\"about-text\"><h2>從一張照片開始</h2><p>一杯花生賣多少錢？沒有家用冰箱的年代，誰把冰送到店家？翻閱日治時期的臺北街景，我們把目光從建築移向街上的人，追索他們怎麼工作、移動，又在哪裡消磨閒暇。</p><h2>三種逛法</h2><p>從<a href=\"index.html#home\">影像牆</a>隨機遇見一張照片，到<a href=\"archive.html\">館藏目錄</a>按主題尋找文章，或跟著<a href=\"index.html#magazines\">浮世雜誌</a>的選篇順序閱讀。</p><h2>照片從哪裡來？</h2><p>讀圖時，請留意影像拍攝的時代、取景與原刊物的立場。照片下方列有圖像來源，相關史料與參考文獻可在館藏資訊中查閱。角落的「島都浮世」標示網站名稱，圖像使用請查閱原典藏單位的授權條件。</p><p>若你認得照片中的人物或地點，歡迎附上文章連結與線索，透過 <a href=\"https://www.threads.net/@toutoukiyo1895\" rel=\"noopener\" target=\"_blank\">Threads @toutoukiyo1895</a> 與我們聯絡。</p></div></div>"));
 entries.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[BASE,BASE+"about.html",BASE+"archive.html",BASE+"books.html",...m.records.filter(r=>!r.demo).map(r=>url(r.id))].map(u=>'  <url><loc>'+esc(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
 return entries}
return{BASE,ID,esc,clone,equal,photos,assetPath,dataImage,parseCatalog,fileText,diffs,validate,assertValid,generate,url};
});
