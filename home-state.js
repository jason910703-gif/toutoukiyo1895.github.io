/* 首頁的可測試排列邏輯。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HomeState=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const BATCH=16,GAP=5;
// 2026-12-17 GitHub 94c427c：由 42 張現行封面實際圖片檔頭取得；以圖片路徑為鍵，不修改館藏資料。
const COVER_DIMENSIONS=Object.freeze({"assets/upload-1063558d-5dc9-46f8-8e20-5f234220105d.webp":[906,746],"assets/upload-11485bfe-4e77-4715-b10d-7c65a189e5f9.webp":[630,636],"assets/upload-17f9b203-0d09-4ec7-b2ef-aae0ad4d3053.webp":[1072,794],"assets/upload-1d2e2dbf-b3c5-40ca-870a-1714cf1ff35c.webp":[265,342],"assets/upload-1ff6b68c-65ae-4955-8f15-b489bdd0105b.webp":[830,838],"assets/upload-20a3b12d-d9a6-4433-a374-bf52925c715b.webp":[230,328],"assets/upload-221fa342-7952-4efd-a5c7-361aab1d1355.webp":[424,613],"assets/upload-223a666d-aed2-4524-9709-5c01a179485d.webp":[960,784],"assets/upload-23f73378-2292-40d9-ad58-dbfa1eaa3858.webp":[524,400],"assets/upload-2a7dbca6-3454-4b1b-81bd-7d35f41a6ede.webp":[357,572],"assets/upload-2c85f1d2-efad-4006-baa3-694fabf57121.webp":[855,771],"assets/upload-3fb80bb5-8caa-4a36-ad38-0932603ce025.webp":[451,320],"assets/upload-44434b93-46e0-4af9-a6c0-7a249afffaa3.webp":[379,275],"assets/upload-4484721e-db7c-4178-8778-427eab3093d2.webp":[217,337],"assets/upload-5b87b09e-09ea-412f-8972-9b9f4aaa8a50.webp":[506,718],"assets/upload-63f3c87a-1967-48ab-b047-ca43434fe28a.webp":[865,543],"assets/upload-6baf7666-c6c6-445b-b666-d20b0ba49cd0.webp":[275,434],"assets/upload-6db51472-e4f8-4ec4-9fa8-8ece43746a28.webp":[462,628],"assets/upload-70217077-53da-4b17-bf59-9b92660961bb.webp":[589,800],"assets/upload-7874be0e-cf0f-4f21-92e7-6e108fbe9c07.webp":[667,420],"assets/upload-79889ec2-326a-4e31-a290-f915160c234f.webp":[556,938],"assets/upload-7bd6203a-61fb-48f8-b4d3-673340a6b0b7.webp":[415,635],"assets/upload-7c56de7b-1d7c-48df-a071-b8c8c74a6ef9.webp":[437,291],"assets/upload-8bef0936-4a1f-467f-a11b-f70269630be0.webp":[484,391],"assets/upload-91791f16-c83b-4f88-a4a0-43e3c9fe7f7d.webp":[949,760],"assets/upload-98b66141-1721-4cff-bed4-036a1ea54369.webp":[1107,816],"assets/upload-99fb710e-d204-408d-b7df-7f8f8ab4f609.webp":[712,1075],"assets/upload-a57cea7e-8f54-47d5-ab0a-05046abb7d68.webp":[376,421],"assets/upload-a9fc4f3e-3abb-4630-8c75-86d644f691e5.webp":[706,925],"assets/upload-aa7511aa-e95d-4332-837b-f40e46966327.webp":[736,986],"assets/upload-b3d198cb-ceaf-4ab9-be3f-f3f43863bb4e.webp":[1060,738],"assets/upload-bd55f854-72d2-4901-a1bf-f48a8e139e2e.webp":[865,563],"assets/upload-c7ea5681-2fb1-4449-b95b-8ae9a410bd5f.webp":[828,1048],"assets/upload-c96777e3-0b67-4b50-92ef-40263a70d2d1.webp":[587,495],"assets/upload-d5b34404-5544-4698-b11c-f533e92f93a7.webp":[695,861],"assets/upload-d94b7a8b-cea0-40eb-a0fe-80e5b477b1e7.webp":[247,417],"assets/upload-de788763-ead2-4e18-b659-fc9a05e16be5.webp":[1107,694],"assets/upload-e08a0ec6-0386-4127-aefb-56afaf7250f3.webp":[417,420],"assets/upload-e12bd9ce-5eeb-40b4-94f2-d4319f14bc2e.webp":[1350,922],"assets/upload-ed4d22f5-7303-489b-9ce7-3280e183376d.webp":[554,369],"assets/upload-efcbf417-e4ee-471b-84d5-200c756327b7.webp":[182,373],"assets/upload-fb7aca63-01aa-4349-bd24-cf735332dda3.webp":[322,446]});
const validSize=d=>Array.isArray(d)&&d.length===2&&d.every(n=>Number.isFinite(n)&&n>0&&n<=100000);
const coverHeight=(width,size,mobile=false,narrow=false)=>{
 const ratio=validSize(size)?size[1]/size[0]:1.15;
 return Math.round(Math.max(mobile?205:225,Math.min(narrow?550:690,width*ratio)));
};
const preloadDistance=viewportHeight=>Math.max(600,Math.min(1500,Math.round(viewportHeight*1.2)));
// Keep a very small final batch from stranding one or two cards in just one column.
function nextLimit(start,total,cols){const next=Math.min(total,start+BATCH);return total-next>0&&total-next<cols?total:next}
// Assign a batch with exact predicted tile heights. Previously assigned columns are fixed.
// Longest-first seeds a solution; improving moves and swaps minimize the final height spread.
function balanceBatch(heights,previous,gap=GAP){
 const cols=previous.length,base=previous.slice(),sums=previous.slice(),counts=Array(cols).fill(0),assignment=Array(heights.length);
 const sizes=heights.map(h=>Math.max(1,Math.round(h))+gap);
 const range=a=>Math.max(...a)-Math.min(...a);
 const score=a=>{const mean=a.reduce((x,y)=>x+y,0)/cols;return range(a)**2+a.reduce((x,y)=>x+(y-mean)**2,0)/cols};
 const pinned=heights.length>0&&base.every(h=>h===0);
 if(pinned){assignment[0]=0;sums[0]+=sizes[0];counts[0]++}
 const indices=sizes.map((_,i)=>i).filter(i=>!pinned||i!==0).sort((a,b)=>sizes[b]-sizes[a]||a-b);
 for(const i of indices){let c=0;for(let j=1;j<cols;j++)if(sums[j]<sums[c])c=j;assignment[i]=c;sums[c]+=sizes[i];counts[c]++}
 for(let pass=0;pass<24;pass++){
  let best=score(sums),move=null;
  for(let i=pinned?1:0;i<sizes.length;i++){const a=assignment[i];
   for(let b=0;b<cols;b++)if(b!==a&&(base[a]>0||counts[a]>1||sizes.length<cols)){const candidate=sums.slice();candidate[a]-=sizes[i];candidate[b]+=sizes[i];const v=score(candidate);if(v<best-0.001){best=v;move={i,a,b,candidate}}}
   for(let j=i+1;j<sizes.length;j++){const b=assignment[j];if(a===b)continue;const candidate=sums.slice();candidate[a]+=sizes[j]-sizes[i];candidate[b]+=sizes[i]-sizes[j];const v=score(candidate);if(v<best-0.001){best=v;move={i,j,a,b,candidate}}}
  }
  if(!move)break;
  assignment[move.i]=move.b;
  if(move.j===undefined){counts[move.a]--;counts[move.b]++}else assignment[move.j]=move.a;
  for(let c=0;c<cols;c++)sums[c]=move.candidate[c];
 }
 // Small (at most 6%) cover-height adjustment on new tiles alone. Original photos are unchanged.
 const target=sums.reduce((a,b)=>a+b,0)/cols;
 const factors=sums.map((sum,c)=>{const content=sum-base[c]-counts[c]*gap;return content>0?Math.max(-.06,Math.min(.06,(target-sum)/content)):0});
 const result=heights.map((h,i)=>({column:assignment[i],height:Math.max(1,Math.round(h*(1+factors[assignment[i]])))}));
 const totals=base.slice();for(const x of result)totals[x.column]+=x.height+gap;
 return {tiles:result,totals};
}

function shuffle(items,hasCover,last,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}const pictured=a.filter(hasCover);if(pictured.length>1&&pictured[0].id===last){const other=pictured[1+Math.floor(random()*(pictured.length-1))],i=a.indexOf(pictured[0]),j=a.indexOf(other);[a[i],a[j]]=[a[j],a[i]]}return a}
function restore(items,ids){if(!Array.isArray(ids)||!ids.length)return null;const byId=new Map(items.map(r=>[r.id,r])),seen=new Set(),a=[];for(const id of ids){if(!seen.has(id)&&byId.has(id)){seen.add(id);a.push(byId.get(id))}}for(const r of items)if(!seen.has(r.id))a.push(r);return a}
const columns=(width,mobile)=>width<=700?mobile:width<=1100?3:4;
const visible=(limit,total)=>Math.min(Math.max(BATCH,limit||BATCH),total);
function needsRestore({hasMemory,previousPage,navType,returnToken,explicitReturn,referrer}){return !!(hasMemory||(!previousPage&&(navType==='back_forward'||(navType!=='reload'&&(explicitReturn||(returnToken&&/\/records\//.test(referrer||'')))))))}
// The threshold is checked on actual downward movement; restoring is not scrolling.
function shouldLoad({previousY,scrollY,sentinelTop,viewportHeight,remaining,restoring,distance=350}){return remaining>0&&!restoring&&scrollY>previousY&&sentinelTop<=viewportHeight+distance}
function shouldFill({scrollHeight,viewportHeight,remaining,restoring}){return remaining>0&&!restoring&&scrollHeight<=viewportHeight+2}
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
function recommend(items,id,hasCover,limit=6,random=Math.random){const current=items.find(x=>x.id===id),key=seriesName(current?.title);const seen=new Set([id]);const eligible=items.filter(r=>{if(seen.has(r.id)||r.demo||(r.type!=='article'&&!(key&&seriesName(r.title)===key))||!hasCover(r))return false;seen.add(r.id);return true});return prioritize(shuffle(eligible,hasCover,null,random),current?.title).slice(0,limit)}
return{BATCH,GAP,COVER_DIMENSIONS,validSize,coverHeight,preloadDistance,nextLimit,balanceBatch,shuffle,restore,columns,visible,needsRestore,shouldLoad,shouldFill,recommend};
});
