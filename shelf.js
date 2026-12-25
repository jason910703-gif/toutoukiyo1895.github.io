(()=>{
 const $=id=>document.getElementById(id),rail=$('rail'),details=$('details');
 let list=[],pos=0;
 function add(parent,tag,text){
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 }
 function show(i,move=true){
  const b=list[i];if(!b)return;
  pos=i;
  Array.from(rail.children).forEach((c,j)=>c.setAttribute('aria-pressed',String(i===j)));
  $('prev').disabled=!i;$('next').disabled=i===list.length-1;
  if(move)rail.children[i].scrollIntoView({block:'nearest',inline:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  details.replaceChildren();
  add(details,'small',[b.topic,(i+1)+' / '+list.length].filter(Boolean).join(' · '));
  add(details,'h2',b.title);
  add(details,'p',[b.author,b.translator&&b.translator+' 譯',b.publisher,b.date,b.isbn&&'ISBN '+b.isbn].filter(Boolean).join(' ｜ '));
  if(b.note)add(details,'p',b.note);
  if(b.credit&&b.cover)add(details,'small','封面來源／授權　'+b.credit);
  const url=Biblio.storeURL(b.url);
  if(url)Object.assign(add(details,'a',url.includes('eslite.com')?'前往誠品線上 ↗':'前往博客來 ↗'),{href:url,target:'_blank',rel:'noopener noreferrer'});
 }
 function render(){
  const q=$('query').value.trim().toLowerCase();
  list=window.SHELF.filter(b=>Biblio.fields.some(k=>String(b[k]||'').toLowerCase().includes(q)));
  $('count').textContent=list.length+' 本';
  rail.replaceChildren();details.replaceChildren();rail.hidden=!list.length;
  $('prev').disabled=$('next').disabled=true;
  if(!list.length)return add(details,'p',window.SHELF.length?'沒有符合的書籍，請換個關鍵字。':'首批選書整理中，歡迎稍後再來。');
  list.forEach((b,i)=>{
   const c=add(rail,'button','');c.append(Biblio.cover(b));add(c,'strong',b.title);add(c,'small',b.author);
   c.onclick=()=>show(i);c.oncontextmenu=e=>e.preventDefault();c.ondragstart=e=>e.preventDefault();
  });
  rail.scrollLeft=0;show(0,false);
 }
 $('query').oninput=render;$('prev').onclick=()=>show(pos-1);$('next').onclick=()=>show(pos+1);
 rail.onkeydown=e=>{
  const dir={ArrowLeft:-1,ArrowRight:1}[e.key];
  if(dir){e.preventDefault();const i=pos+dir;if(list[i]){rail.children[i].focus({preventScroll:true});show(i)}}
 };
 render();
})();
