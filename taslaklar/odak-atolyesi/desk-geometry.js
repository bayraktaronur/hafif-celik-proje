/* Geometry in model centimetres. No pixel distances or inferred dimensions in the result. */
(function(root){
 'use strict';
 const finite=Number.isFinite,xy=p=>p&&finite(p.x)&&finite(p.y);
 function decimal(value){
  const s=String(value??'').trim().replace(',','.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)&&finite(Number(s))?Number(s):null;
 }
 function between(a,b){
  if(!xy(a)||!xy(b)||[a,b].some(p=>p.z!==undefined&&!finite(p.z)))return null;
  const dx=b.x-a.x,dy=b.y-a.y,dz=(b.z??0)-(a.z??0),plan=Math.hypot(dx,dy);
  return {dx,dy,dz,plan,length:Math.hypot(plan,dz),angle:plan?Math.atan2(dy,dx)*180/Math.PI:null};
 }
 // The stored ratio is the leading jamb measured along n1 -> n2.
 function opening(a,b,el){
  const d=between(a,b);
  if(!d?.plan||!finite(el.t)||!finite(el.en)||el.en<=0)return null;
  const at=offset=>({x:a.x+d.dx*(el.t+offset/d.plan),y:a.y+d.dy*(el.t+offset/d.plan)});
  return [at(0),at(el.en)];
 }
 function check(nodes,walls){
  const issues=[],byId=new Map(),seen=new Set();
  const issue=(type,msg,id)=>issues.push({type,msg,id});
  if(!walls.length)issue('error','Planda duvar yok.');
  for(const p of nodes){
   if(!xy(p)||!p.id||byId.has(p.id))issue('error','Geçersiz koordinat veya yinelenen nokta',p?.id);
   else byId.set(p.id,p);
  }
  for(const w of walls){
   const a=byId.get(w.n1),b=byId.get(w.n2),d=between(a,b);
   if(!d||d.length<.000001)issue('error','Duvar ucu eksik veya uzunluk sıfır',w.id);
   else{
    const key=JSON.stringify([[a.x,a.y],[b.x,b.y]].sort());
    if(seen.has(key))issue('error','Aynı hatta iki duvar',w.id);
    seen.add(key);
   }
   if(!(finite(w.k)&&w.k>0))issue('error','Duvar kalınlığı eksik veya geçersiz',w.id);
  }
  return issues;
 }
 // Screen coordinates are used only for picking. Retain original XYZ, including perspective.
 function indexScene(scene,project,w,h){
  const cells=new Map(),size=48,vertices=new Map();
  function cell(x,y){
   const k=x+','+y;
   if(!cells.has(k))cells.set(k,{v:[],t:[]});
   return cells.get(k);
  }
  const tile=t=>Math.floor(t/size);
  for(const item of scene.items){
   const poly=item.poly;
   if(!Array.isArray(poly)||poly.length<3)continue;
   const pts=poly.map(p=>{
    if(!xy(p)||!finite(p.z))return null;
    const key=p.x+'/'+p.y+'/'+p.z;
    if(vertices.has(key))return vertices.get(key);
    const q=project(p);
    if(!xy(q)||!finite(q.depth))return null;
    q.p={x:p.x,y:p.y,z:p.z,label:'3D yüzey köşesi'};
    vertices.set(key,q);
    if(q.x>=0&&q.y>=0&&q.x<=w&&q.y<=h)cell(tile(q.x),tile(q.y)).v.push(q);
    return q;
   });
   if(pts.includes(null))continue;
   for(let i=2;i<pts.length;i++){
    const a=pts[0],b=pts[i-1],c=pts[i],den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
    if(Math.abs(den)<1e-8)continue;
    const t={a,b,c,den};
    for(let x=tile(Math.max(0,Math.min(a.x,b.x,c.x)));x<=tile(Math.min(w,Math.max(a.x,b.x,c.x)));x++)
     for(let y=tile(Math.max(0,Math.min(a.y,b.y,c.y)));y<=tile(Math.min(h,Math.max(a.y,b.y,c.y)));y++)cell(x,y).t.push(t);
   }
  }
  function visible(q){
   for(const {a,b,c,den} of cell(tile(q.x),tile(q.y)).t){
    const u=((b.y-c.y)*(q.x-c.x)+(c.x-b.x)*(q.y-c.y))/den;
    const v=((c.y-a.y)*(q.x-c.x)+(a.x-c.x)*(q.y-c.y))/den;
    if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue;
    if(u*a.depth+v*b.depth+(1-u-v)*c.depth>q.depth+.00001)return false;
   }
   return true;
  }
  function pick(x,y,r=12){
   const near=[];
   for(let i=tile(x-r);i<=tile(x+r);i++)for(let j=tile(y-r);j<=tile(y+r);j++)
    for(const q of cells.get(i+','+j)?.v||[]){
     const d=Math.hypot(q.x-x,q.y-y);
     if(d<=r)near.push({q,d});
    }
   return near.sort((a,b)=>a.d-b.d||b.q.depth-a.q.depth).find(({q})=>visible(q))?.q.p;
  }
  return {pick,count:vertices.size};
 }
 const api={between,decimal,xy,opening,check,indexScene};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.DeskGeometry=api;
})(globalThis);
