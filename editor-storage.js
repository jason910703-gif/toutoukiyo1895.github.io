/* 本機草稿：IndexedDB 儲存圖文與待發布資料，必要時使用 localStorage 備援。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EditorStorage=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const DB='toutoukiyo-editor-v4',BUCKET='drafts';
function create(key,options={}){
 let idb=options.idb,storage=options.storage;if(!('idb' in options))try{idb=globalThis.indexedDB}catch{}if(!('storage' in options))try{storage=globalThis.localStorage}catch{}
 let dbPromise,queue=Promise.resolve(),generation=0;
 const lsKey=DB+':'+key;
 function db(){if(!idb)return Promise.reject(Error('IndexedDB 不可用'));if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=idb.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(BUCKET))r.result.createObjectStore(BUCKET)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('草稿資料庫被其他分頁占用'))});return dbPromise}
 async function op(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(BUCKET,mode),req=fn(tx.objectStore(BUCKET));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error('草稿儲存中斷'))})}
 function fallbackRead(){try{return JSON.parse(storage?.getItem(lsKey)||'null')}catch{return null}}
 async function load(){let a;try{a=await op('readonly',s=>s.get(key))}catch{}const b=fallbackRead();return b&&(!a||b.savedAt>a.savedAt)?b:a||null}
 function save(value){
  const n=++generation;
  queue=queue.catch(()=>{}).then(async()=>{if(n!==generation)return false;
   try{await op('readwrite',s=>s.put(value,key));try{storage?.removeItem(lsKey)}catch{}return true}
   catch{if(!storage)throw Error('無法在本機保存草稿');storage.setItem(lsKey,JSON.stringify(value));return true}
  });return queue;
 }
 function clear(){++generation;queue=queue.catch(()=>{}).then(async()=>{let idbError;try{await op('readwrite',s=>s.delete(key))}catch(e){idbError=e}try{storage?.removeItem(lsKey)}catch(e){throw e}if(idb&&idbError)throw idbError});return queue}
 return{load,save,clear,flush:()=>queue}
}
return{create};
});
