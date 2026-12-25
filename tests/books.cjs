const assert=require('node:assert/strict'),test=require('node:test');
require('../bibliography.js');
const {parseText,storeURL}=Biblio;
test('帶入書目與分行欄位',()=>{
 assert.deepEqual(parseText('測試書\n作者：甲\n出版社\n乙\n出版日期：2025/01/02\nISBN-13：978-1234567890'),{title:'測試書',author:'甲',publisher:'乙',date:'2025/01/02',isbn:'9781234567890'});
});
test('書店網址檢查',()=>{
 for(const url of ['https://www.books.com.tw/products/0012345678','https://www.eslite.com/product/1001167021992315'])assert.equal(storeURL(url+'?utm_source=test'),url);
 for(const url of ['javascript:alert(1)','https://www.eslite.com.example.org/product/1','http://www.books.com.tw/products/1'])assert.equal(storeURL(url),'');
});
test('模擬編輯、書目匯出、搜尋及切換',async()=>{
 const fs=require('fs');
 class El{
  constructor(){this.children=[];this.classList={add(){}};this.value=''}
  replaceChildren(...items){this.children=items}
  append(el){this.children.push(el)}
  focus(){}
  click(){}
  setAttribute(){}
  scrollIntoView(){}
 }
 const ids={};
 for(const file of ['book-editor.html','books.html'])for(const [,id] of fs.readFileSync(require('path').join(__dirname,'..',file),'utf8').matchAll(/ id="([^"]+)"/g))ids[id]=new El();
 global.document={getElementById:id=>ids[id],createElement:()=>new El()};
 global.Option=global.Image=El;
 global.window={SHELF:[],addEventListener(){}};
 global.confirm=()=>true;
 global.matchMedia=()=>({matches:true});
 const P=require('../publish.js');let zip;
 global.SitePublish={zip(files){zip=files;return P.zip(files)}};
 require('../book-editor.js');
 const save=()=>ids.book.onsubmit({preventDefault(){}});
 ids.title.value='甲';save();ids.title.value='書一';save();
 ids.newBook.onclick();ids.title.value='書二';save();
 const real=setTimeout;global.setTimeout=fn=>fn();try{ids.exportZip.onclick()}finally{global.setTimeout=real}
 require('node:vm').runInNewContext(zip.get('books-data.js'),{window});
 assert.equal(window.SHELF.length,2);assert.equal(window.SHELF[0].title,'書一');
 require('../shelf.js');ids.next.onclick();assert.equal(ids.details.children[1].textContent,'書二');
 ids.query.value='一';ids.query.oninput();assert.equal(ids.rail.children.length,1);
 ids.del.onclick();assert.equal(ids.pick.children.length,2);
});
test('書櫃僅使用本機匯入',()=>{
 const read=p=>require('fs').readFileSync(require('path').join(__dirname,'..',p),'utf8');
 assert.match(read('book-editor.html'),/connect-src 'none'/);
 assert.doesNotMatch(read('book-editor.html'),/fetchBook/);
 assert.doesNotMatch(read('book-editor.js')+read('bibliography.js'),/fetch\s*\(|XMLHttpRequest/);
 assert.match(read('bibliography.js'),/template\.content/);
});
