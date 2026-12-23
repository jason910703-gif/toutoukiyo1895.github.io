const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
for(const file of ['app.js','editor.js'])test(file+' 圖片操作與圖文複製',()=>{
 const script=fs.readFileSync(path.join(__dirname,'..',file),'utf8').split('// V4.4 image guard:')[1].split('\n').slice(1).join('\n').split('})();')[0]+'})();';
 const events={},body={append(x){x.parentNode=this}},document={body,createElement:()=>({setAttribute(){}}),querySelector:()=>null,addEventListener:(k,f)=>events[k]=f};
 let selected=false,text;
 vm.runInNewContext(script,{document,window:{getSelection:()=>({isCollapsed:false,rangeCount:1,getRangeAt:()=>({cloneContents:()=>({querySelector:()=>selected})}),toString:()=>'史料'})},clearTimeout(){},setTimeout(){}});
 function fire(type,img=false){let blocked=false;events[type]?.({target:{closest:s=>img&&s.startsWith('img')?{}:null},preventDefault(){blocked=true},clipboardData:{setData(k,v){assert.equal(k,'text/plain');text=v}}});return blocked}
 for(const t of ['contextmenu','dragstart']){assert(fire(t,true));assert(!fire(t))}
 for(const t of ['click','touchstart','scroll','keydown','copy'])assert(!fire(t));
 selected=true;assert(fire('copy'));assert.equal(text,'史料');
});
