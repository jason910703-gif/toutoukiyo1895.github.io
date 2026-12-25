(function(root){
 const fields=['title','author','translator','publisher','date','isbn','topic','credit','note','url'];
 function storeURL(v){try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
 if(!(/^(www\.)?books\.com\.tw$/.test(u.hostname)&&/^\/products\/[a-z0-9]+\/?$/i.test(u.pathname)||/^(www\.)?eslite\.com$/.test(u.hostname)&&/^\/product\/[a-z0-9]+\/?$/i.test(u.pathname)))return '';
 return u.origin+u.pathname}catch{return ''}}
 function parseText(s){
 const result={},labels={書名:'title',商品名稱:'title',作者:'author',著者:'author',譯者:'translator',出版者:'publisher',出版社:'publisher',出版日期:'date',出版日:'date',ISBN:'isbn',ISBN13:'isbn',ISBN10:'isbn'};
 const lines=s.replace(/\r/g,'').replace(/ISBN[- ]?(13|10)/ig,'ISBN$1').split('\n').map(l=>l.trim()).filter(Boolean);
 for(let i=0;i<lines.length;i++){
 const m=lines[i].match(/^(書名|商品名稱|作者|著者|譯者|出版者|出版社|出版日期|出版日|ISBN13|ISBN10|ISBN)(?:[：:\s]+(.*)|$)/i);
 if(!m)continue;
 let v=(m[2]||lines[i+1]||'').trim().replace(/\s*追蹤作者.*$/,'');
 if(/^(出版社|出版日期|作者|ISBN|譯者)[：:]/.test(v))continue;
 const k=labels[m[1].toUpperCase()];if(k==='isbn')v=v.replace(/[^0-9Xx]/g,'');
 if(v&&!result[k])result[k]=v;
 }
 if(!result.title&&lines.length&&lines.length<35&&!/[:：]|博客來|誠品|^作者|^出版社|^ISBN/.test(lines[0]))result.title=lines[0];
 return result;
 }
 function parseHTML(html){
 // Template contents remain inert, including external images and frames.
 const template=document.createElement('template');
 template.innerHTML=html;
 const doc=template.content,nodes=[];
 function add(x){if(Array.isArray(x))x.forEach(add);else if(x&&typeof x==='object'){nodes.push(x);if(x['@graph'])add(x['@graph']);if(x.mainEntity)add(x.mainEntity)}}
 doc.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{try{add(JSON.parse(s.textContent))}catch{}});
 const b=nodes.find(x=>[x['@type']].flat().includes('Book'))||nodes.find(x=>x['@type']==='Product')||{};
 const name=v=>Array.isArray(v)?v.map(name).join('、'):typeof v==='string'?v:v?.name||'';
 doc.querySelectorAll('script,style,noscript').forEach(x=>x.remove());
 const r=parseText([...doc.querySelectorAll('li,tr,p,dt,dd')].map(x=>x.textContent.trim()).join('\n'));
 r.title=String(b.name||doc.querySelector('meta[property="og:title"]')?.content||doc.querySelector('h1')?.textContent||doc.querySelector('title')?.textContent||r.title||'').replace(/^博客來[－-]/,'').replace(/\s*[│|｜]\s*誠品線上.*$/,'').trim();
 for(const [k,v] of Object.entries({author:name(b.author),publisher:name(b.publisher),date:b.datePublished,isbn:b.isbn||b.gtin13,url:storeURL(b.url||doc.querySelector('link[rel=canonical]')?.getAttribute('href'))}))if(typeof v==='string'&&v)r[k]=v;
 return r;
 }
 function cover(b){
 const el=document.createElement('div');el.className='volume';
 const fallback=()=>{el.textContent=b.title;el.classList.add('lettered')};
 if(/^assets\/book-[a-z0-9-]+\.(webp|png)$/.test(b.cover)||/^data:image\/(webp|png);base64,/.test(b.cover)){
 const img=new Image();img.alt=b.title;img.loading='lazy';img.onerror=fallback;img.src=b.cover;el.append(img)
 }else fallback();return el
 }
 root.Biblio={fields,storeURL,parseText,parseHTML,cover};
})(globalThis);
