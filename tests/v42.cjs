'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const HS=require('../home-state.js'),B=require('../site-build.js');
const m=B.parseCatalog(fs.readFileSync(path.join(__dirname,'../data/catalog.js'),'utf8'));
const pool=m.records.map(r=>B.photos(r)[0]?.src).filter(Boolean);
const spread=a=>Math.max(...a)-Math.min(...a);
let seed=123456789;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
test('現有所有 42 封面有真實寬高；新圖片可以使用安全估計值',()=>{
 assert.equal(Object.keys(HS.COVER_DIMENSIONS).length,42);
 for(const dims of Object.values(HS.COVER_DIMENSIONS))assert(HS.validSize(dims));
 assert.equal(HS.coverHeight(440,[880,440]),225);
 assert.equal(HS.coverHeight(440,[100,800]),690);
 assert.equal(HS.coverHeight(170,null,true,true),205);
});
test('提前預載門檻依視窗高度調整，僅往下捲動、未完成及非恢復狀態啟動',()=>{
 const x={previousY:500,scrollY:560,sentinelTop:1600,viewportHeight:844,remaining:26,restoring:false,distance:HS.preloadDistance(844)};
 assert(HS.shouldLoad(x));assert(!HS.shouldLoad({...x,scrollY:499}));assert(!HS.shouldLoad({...x,restoring:true}));assert(!HS.shouldLoad({...x,remaining:0}));assert(!HS.shouldLoad({...x,sentinelTop:2500}));
 assert(HS.preloadDistance(844)>350);assert(HS.preloadDistance(10000)<=1500);
});
test('一般 16 篇一批，避免最後只有 1–3 篇而造成四欄落差',()=>{
 assert.equal(HS.nextLimit(0,42,4),16);assert.equal(HS.nextLimit(16,42,4),32);assert.equal(HS.nextLimit(32,42,4),42);
 assert.equal(HS.nextLimit(16,34,4),34);assert.equal(HS.nextLimit(0,17,4),17);
 assert.equal(HS.nextLimit(0,40,1),16);
});
test('實際照片比例在 1、2、3、4 欄均正確分配，追加不改動先前批次，微調不超過 6% 加四捨五入',()=>{
 for(const cols of [1,2,3,4]){
  const width=cols===1?380:cols===2?185:cols===3?280:440,all=Object.values(HS.COVER_DIMENSIONS).map(d=>HS.coverHeight(width,d,cols<=2,cols<=2));
  let ledger=Array(cols).fill(0),start=0,seen=0;
  while(start<all.length){
   const end=HS.nextLimit(start,all.length,cols),h=all.slice(start,end),before=ledger.slice(),result=HS.balanceBatch(h,ledger);
   assert.deepEqual(before,ledger);
   const recalc=before.slice();assert(result.tiles.length===h.length);
   result.tiles.forEach((t,i)=>{assert(t.column>=0&&t.column<cols);assert(Math.abs(t.height-h[i])<=h[i]*.06+1);recalc[t.column]+=t.height+HS.GAP});
   if(start===0)assert.equal(result.tiles[0].column,0);
   assert.deepEqual(result.totals,recalc);
   ledger=result.totals;seen+=result.tiles.length;start=end;
  }
  assert.equal(seen,42);
 }
});
test('同樣的照片與欄寬可得到完全一致的高度分配，方便恢復瀏覽位置',()=>{
 const h=[225,690,400,230,500,300,480];const base=[1000,1040,980,1000];
 assert.deepEqual(HS.balanceBatch(h,base),HS.balanceBatch(h,base));
});
test('以 42 張真實封面、1000 次隨機排列模擬 3000 批四欄追加：平均高低差較舊版少 90% 以上',()=>{
 const values=Object.values(HS.COVER_DIMENSIONS);let before=0,after=0,cases=0,maxGap=0;
 seed=123456789;
 for(let i=0;i<1000;i++){
  const shuffled=HS.shuffle(values.map((d,id)=>({d,id})),()=>true,null,random).map(x=>HS.coverHeight(440,x.d));
  const old=[0,0,0,0];let next=[0,0,0,0];
  for(let start=0;start<shuffled.length;start+=16){const h=shuffled.slice(start,start+16);h.forEach((v,i)=>old[(start+i)%4]+=v+5);next=HS.balanceBatch(h,next).totals;before+=spread(old);after+=spread(next);maxGap=Math.max(maxGap,spread(next));cases++}
 }
 console.log('高度差模擬：',JSON.stringify({cases,beforeMean:Math.round(before/cases),afterMean:Math.round(after/cases),maxGap,improvementPct:Math.round((1-after/before)*100)}));
 assert(cases===3000);assert(after<before*.1);
});
