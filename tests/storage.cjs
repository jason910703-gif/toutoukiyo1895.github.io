const test=require('node:test'),a=require('node:assert/strict');
global.SitePublish=require('../publish');require('../bibliography');require('../book-storage');
const P=SitePublish,S=BookStorage,key='books-data.js',entry={id:'test',title:'書',cover:'assets/book-test.webp'};
const encode=b=>'window.SHELF = '+JSON.stringify(b)+';\n';
function fixture(){
 const map=new Map(['index.html','book-editor.html','books.html','data/catalog.js','.gitignore',key].map(p=>[p,P.bytes(p===key?encode([]):'.local-backups/\n')]));
 const fs={read:async p=>map.get(p)||null,write:async(p,d)=>map.set(p,d)};
 const files=new Map([[entry.cover,P.bytes('RIFFxxxxWEBP')],[key,encode([entry])]]);
 return {map,fs,files};
}
test('備份、寫封面、連續兩次儲存',async()=>{
 const {fs,files,map}=fixture();const {list,backup}=await S.save(fs,[],files);
 a.deepEqual(S.parse(map.get(backup)),[]);a.deepEqual(list,[entry]);a.ok(map.has(entry.cover));
 await S.save(fs,list,new Map([[key,encode([])]]));a.deepEqual(S.parse(map.get(key)),[]);
});
test('錯誤資料夾與不同版本均不覆寫',async()=>{
 const {fs,files,map}=fixture();await a.rejects(S.save(fs,[entry],files));map.delete('books.html');await a.rejects(S.save(fs,[],files));a.equal(map.size,5)
});
test('封面寫入失敗保留原書目',async()=>{
 const {fs,files,map}=fixture();const write=fs.write;fs.write=(p,d)=>{if(p===entry.cover)throw Error();return write(p,d)};
 await a.rejects(S.save(fs,[],files));a.deepEqual(S.parse(map.get(key)),[]);
});
test('原始 ZIP 匯入並檢查損毀',async()=>{
 const buf=await P.zip(fixture().files).arrayBuffer();
 a.match((await S.recover(buf))[0].cover,/^data:image\/webp/);
 new Uint8Array(buf)[15]^=1;await a.rejects(S.recover(buf));
 a.throws(()=>S.parse(P.bytes('window.SHELF = []; alert(1)')));
});
