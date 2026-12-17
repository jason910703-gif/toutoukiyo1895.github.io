/* 首頁的可測試排列邏輯。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HomeState=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const BATCH=16;
function shuffle(items,hasCover,last,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}const pictured=a.filter(hasCover);if(pictured.length>1&&pictured[0].id===last){const other=pictured[1+Math.floor(random()*(pictured.length-1))],i=a.indexOf(pictured[0]),j=a.indexOf(other);[a[i],a[j]]=[a[j],a[i]]}return a}
function restore(items,ids){if(!Array.isArray(ids)||!ids.length)return null;const byId=new Map(items.map(r=>[r.id,r])),seen=new Set(),a=[];for(const id of ids){if(!seen.has(id)&&byId.has(id)){seen.add(id);a.push(byId.get(id))}}for(const r of items)if(!seen.has(r.id))a.push(r);return a}
const columns=(width,mobile)=>width<=700?mobile:width<=1100?3:4;
const visible=(limit,total)=>Math.min(Math.max(BATCH,limit||BATCH),total);
function needsRestore({hasMemory,previousPage,navType,returnToken,explicitReturn,referrer}){return !!(hasMemory||(!previousPage&&(navType==='back_forward'||(navType!=='reload'&&(explicitReturn||(returnToken&&/\/records\//.test(referrer||'')))))))}
// The threshold is checked on actual downward movement; restoring is not scrolling.
function shouldLoad({previousY,scrollY,sentinelTop,viewportHeight,remaining,restoring}){return remaining>0&&!restoring&&scrollY>previousY&&sentinelTop<=viewportHeight+350}
function shouldFill({scrollHeight,viewportHeight,remaining,restoring}){return remaining>0&&!restoring&&scrollHeight<=viewportHeight+2}
function recommend(items,id,hasCover,limit=6,random=Math.random){const seen=new Set([id]);const eligible=items.filter(r=>{if(seen.has(r.id)||r.demo||r.type!=='article'||!hasCover(r))return false;seen.add(r.id);return true});return shuffle(eligible,hasCover,null,random).slice(0,limit)}
return{BATCH,shuffle,restore,columns,visible,needsRestore,shouldLoad,shouldFill,recommend};
});
