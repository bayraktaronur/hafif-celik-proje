// Three-sided projections on the outside of a closed floor plan. Units are cm.
// Local X runs along the facade, local +Y points out of the room.
(function(){
 'use strict';
 const tol=.01,near=v=>Math.abs(v)<tol,round=x=>Math.round(x*1e5)/1e5;
 function detect(g){
  const nodes=new Map(g.nodes.map(n=>[n.id,n])),walls=new Map(),found=[];
  for(const s of g.segs)if(s.dis&&s.tip!=='veranda'){
   walls.set(s.n1+'\n'+s.n2,s);walls.set(s.n2+'\n'+s.n1,s);
  }
  for(const room of g.rooms){
   if(room.tip==='veranda'||room.nodeIds.length<6)continue;
   const pts=room.nodeIds.map(id=>nodes.get(id));if(pts.some(p=>!p))continue;
   const sum=pts.reduce((a,p,i)=>{const q=pts[(i+1)%pts.length];return a+p.x*q.y-p.y*q.x;},0);
   if(sum>0)pts.reverse();
   const runs=[];
   for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],s=walls.get(a.id+'\n'+b.id);
    const len=Math.hypot(b.x-a.x,b.y-a.y);
    if(!s||len<tol){runs.push(null);continue;}
    const dx=(b.x-a.x)/len,dy=(b.y-a.y)/len;
    runs.push({a,b,dx,dy,k:s.k,ids:[a.id],segs:[s.id]});
   }
   // Combine collinear panel sections, including across the first room vertex.
   const parallel=(a,b)=>a&&b&&Math.abs(a.dx-b.dx)<1e-6&&Math.abs(a.dy-b.dy)<1e-6;
   for(let i=runs.length-1;i>=0&&runs.length>1;i--){
    const r=runs[i],next=runs[(i+1)%runs.length];
    if(parallel(r,next)&&r.k===next.k){
     r.b=next.b;r.ids.push(...next.ids);r.segs.push(...next.segs);runs.splice((i+1)%runs.length,1);
    }
   }
   if(runs.length<6)continue;
   for(let i=0;i<runs.length;i++){
    const [before,l,f,r,after]=[0,1,2,3,4].map(j=>runs[(i+j)%runs.length]);
    if(!l||!r||!parallel(before,f)||!parallel(f,after))continue;
    if(!near(f.b.x-f.a.x)&&!near(f.b.y-f.a.y))continue;
    const ux=Math.round(f.dx),uy=Math.round(f.dy),a=l.a;
    const u=p=>(p.x-a.x)*ux+(p.y-a.y)*uy,v=p=>(p.y-a.y)*ux-(p.x-a.x)*uy;
    const width=u(r.b),d=v(f.a),left=u(f.a),right=width-u(f.b);
    if(!near(v(r.b))||!near(v(f.b)-d)||d<10||left<tol||right<tol||u(f.b)-left<10)continue;
    // Intersect the outside faces of the sloping walls with the facade and front.
    const rear=before.k/2,front=d+f.k/2;
    const inset=(x,k,y)=>(x*y-k/2*Math.hypot(d,x))/d;
    const lo=inset(left,l.k,rear),hi=inset(right,r.k,rear);
    const w=round(width-lo-hi),depth=round(front-rear);
    const L=round(inset(left,l.k,front)-lo),R=round(inset(right,r.k,front)-hi);
    if(!(w>=10&&w<=20000&&depth>=10&&depth<=20000&&L>0&&R>0&&L+R<w))continue;
    const key=JSON.stringify([a.id,r.b.id]);
    found.push({key,room:room.id,k:before.k,rearNodes:[a.id,r.b.id],segs:[...l.segs,...f.segs,...r.segs],frontIds:[...l.ids.slice(1),...f.ids,...r.ids],shape:{
     x:round(a.x+ux*lo-uy*rear),y:round(a.y+uy*lo+ux*rear),w,d:depth,
     angle:ux===1?0:uy===1?90:ux===-1?180:270,autoBay:{key,left:L,right:R}
    }});
   }
  }
  return found;
 }
 function valid(z){
  const {left,right,key}=z.autoBay;
  return z.type==='bay'&&!z.outline&&typeof key==='string'&&key.length<=500&&
    Number.isFinite(left)&&Number.isFinite(right)&&left>0&&right>0&&left+right<z.w;
 }
 function base(z){
  return [{x:0,y:0},{x:z.w,y:0},{x:z.w-z.autoBay.right,y:z.d},{x:z.autoBay.left,y:z.d}];
 }
 function sync(g,C,R){
  if(!R||!g.roofs)return;
  const prev=new Map(g.roofs.filter(z=>z.autoBay).map(z=>[z.autoBay.key,z]));
  if(!prev.size&&!g.segs.some(s=>s.dis&&s.tip!=='veranda'))return;
  const manual=g.roofs.filter(z=>!z.autoBay),next=manual.slice();
  const candidates=g.opt.cati==='yok'?[]:detect(g);
  for(const {key,shape,segs} of candidates){
   if(next.length>=24||g.bayRoofOff?.includes(key))continue;
   const mid=C.transform(shape,{x:(shape.w+shape.autoBay.left-shape.autoBay.right)/2,y:shape.d*.65});
   const covers=(z,p)=>C.pointIn(C.basePolygon(z),C.untransform(z,p));
   if(manual.some(z=>z.type==='bay'&&covers(z,mid)))continue;
   const old=prev.get(key);
   const z=old?{...old,...shape}:R.make({...shape,type:'bay',name:'Çokgen çıkma '+(next.length-manual.length+1),
     eaves:[12,12,12,12],pitch:20,material:"shingle",width:100,gutters:false});
   // Independent lower canopy. A shared group would cut away the part under the main overhang.
   z.group=z.id;
   // Also upgrade earlier automatic bays when opening a saved plan.
   z.material='shingle';z.width=100;z.gutters=false;
   const head=Math.max(0,...g.elemanlar.filter(e=>segs.includes(e.segId)).map(e=>
    (window.PanelProduction?.sill(e)??(e.tip_==='kapi'?0:210-e.yuk))+Math.max(e.yuk,(e.production?.heightMm||0)/10)));
   z.wallTop=Math.min(+g.opt.h,Math.max(225,head));
   R.seat(z);
   if(z.h<head){z.h=head;z.roofElevation=head;if(z.levelControl)z.levelControl.base=head;}
   next.push(z);
  }
  if(prev.size||next.length!==manual.length)g.roofs=next;
 }
 function levels(g){
  const seg=new Map(),node=new Map(),caps=[];
  const zones=new Map(g.roofs.filter(z=>z.autoBay).map(z=>[z.autoBay.key,z]));
  if(zones.size)for(const b of detect(g)){
   const z=zones.get(b.key);if(!z)continue;
   for(const id of b.segs)seg.set(id,z.h);
   for(const id of b.frontIds)node.set(id,z.h);
   caps.push({...b,z});
  }
  return {seg,node,caps};
 }
 // Close the wall above the opening on the original facade plane.
 function infill(levels,C,height,drawBox,posts){
  for(const {z,k,rearNodes} of levels.caps){
   if(z.h>=height)continue;
   // The floor polygon includes the bay below the roof, so a plan point
   // cannot distinguish the two faces above it. Classify before rotation.
   // A rotated corner may occupy only a central band of the wall thickness.
   const corners=[],cuts=[-k,0];
   if(posts)for(const id of rearNodes){
    const r=posts.get(id);if(!r)continue;
    const pts=[r.x,r.x+r.w].flatMap(x=>[r.y,r.y+r.h].map(y=>C.untransform(z,{x,y})));
    const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
    const a=Math.max(-k,Math.min(...ys)),b=Math.min(0,Math.max(...ys));
    if(b-a<tol||Math.max(...xs)<=0||Math.min(...xs)>=z.w)continue;
    corners.push({a,b,left:id===rearNodes[0],lo:Math.min(...xs),hi:Math.max(...xs)});
    cuts.push(a,b);
   }
   cuts.sort((a,b)=>a-b);
   for(let i=1;i<cuts.length;i++){
    const y0=cuts[i-1],y1=cuts[i],mid=(y0+y1)/2;
    if(y1-y0<tol)continue;
    let start=0,end=z.w;
    for(const p of corners)if(p.a<=mid&&p.b>=mid){
     if(p.left)start=Math.max(start,p.hi);
     else end=Math.min(end,p.lo);
    }
    if(end-start<tol)continue;
    const ring=[[start,y0],[end,y0],[end,y1],[start,y1]];
    const sides=[near(y0+k)?'interior':null,null,near(y1)?'exterior':null,null];
    drawBox(ring.map(([x,y])=>C.transform(z,{x,y})),z.h,height,z.id,sides);
   }
  }
 }
 // Split ceiling triangles and their seam lines at the rear of each canopy.
 function ceiling(layout,room,levels,C){
  for(const b of levels.caps){
   if(room.id!==b.room)continue;
   const z=b.z,poly=base(z).map(p=>C.transform(z,p));
   layout.surfaces=layout.surfaces.flatMap(s=>{
    const low=C.intersect(s.poly,poly);
    if(!low.length)return [s];
    return C.subtract(s.poly,poly).map(p=>({...s,poly:p.map(q=>({...q,z:s.poly[0].z}))}))
     .concat({...s,poly:low.map(q=>({...q,z:z.h}))});
   });
   layout.lines=layout.lines.flatMap(line=>{
    const a=line.p,dx=line.q.x-a.x,dy=line.q.y-a.y,ts=[0,1];
    poly.forEach((u,i)=>{
     const v=poly[(i+1)%poly.length],ex=v.x-u.x,ey=v.y-u.y,D=dx*ey-dy*ex;
     if(Math.abs(D)<1e-7)return;
     const t=((u.x-a.x)*ey-(u.y-a.y)*ex)/D,s=((u.x-a.x)*dy-(u.y-a.y)*dx)/D;
     if(t>0&&t<1&&s>=0&&s<=1)ts.push(t);
    });
    ts.sort((a,b)=>a-b);
    const at=(t,h)=>({x:a.x+dx*t,y:a.y+dy*t,z:h});
    return ts.slice(1).flatMap((t,i)=>{
     const v=ts[i],h=C.pointIn(poly,at((v+t)/2,0))?z.h-.04:a.z;
     return t-v<1e-7?[]:[{...line,p:at(v,h),q:at(t,h),length:line.length*(t-v)}];
    });
   });
  }
 }
 function excluded(g){
  const active=new Set(g.roofs.filter(z=>z.autoBay).map(z=>z.autoBay.key));
  return new Set(active.size?detect(g).filter(b=>active.has(b.key)).flatMap(b=>b.frontIds):[]);
 }
 function hide(g,z){
  if(z?.autoBay)g.bayRoofOff=[...new Set([...(g.bayRoofOff||[]),z.autoBay.key])];
 }
 function decorate(g,z,R){
  const el=id=>document.getElementById(id);
  let restore=el('restoreBayRoofs');
  if(!restore){
   restore=document.createElement('button');restore.type='button';restore.id='restoreBayRoofs';
   restore.textContent='Çıkma çatılarını geri getir';
   restore.onclick=()=>{if(R.commit(()=>{g.bayRoofOff=[];})){R.render();R.fit();}};
   el('roofZones').after(restore);
  }
  restore.hidden=!g.bayRoofOff?.length;
  if(!z?.autoBay)return;
  const check=el('roofForm').querySelector('[name="gutters"]');
  if(check){check.checked=false;check.disabled=true;}
  for(const id of ['rz_material','rz_x','rz_y','rz_w','rz_d','rz_angle','rz_type','rz_group','roofDuplicate','roofTurn','roofReverse']){
   if(el(id))el(id).disabled=true;
  }
  const help=el('roofForm').querySelector('.panel-help');
  if(help)help.textContent='Bu çatı üç çıkma duvarını izler. Shingle kaplıdır. Çıkma saçağında dere ve iniş yoktur. Biçimini değiştirmek için kat planındaki duvarları düzenleyin.'+
    (g.roofs.every(r=>r.autoBay)?' Ana çatı henüz çizilmedi.':'');
 }
 // The tabs follow each hip plane. Their joints are visual and never counted as sheet cuts.
 function shingles(f,z,C,color){
  const slope=Math.hypot(f.a,f.b);
  const surface=(poly,tint)=>({kind:'shingle',roof:true,zone:z.id,color:tint,
   poly:poly.map(p=>({...p,z:C.height(f,p)}))});
  if(slope<.0001)return [surface(f.poly,color)];
  const x=f.a/slope,y=f.b/slope,base=(f.c-z.h-Math.max(12,z.fasciaDepth??12))/slope;
  const along=p=>x*p.x+y*p.y+base,across=p=>y*(p.x-z.x)-x*(p.y-z.y);
  const width=33,course=14.5/Math.hypot(1,slope),out=[];
  const heights=f.poly.map(along),hh=Math.max(...heights);
  const shades=[.82,.91,.96,1,1.06,1.11,.55].map(m=>'#'+color.slice(1).match(/../g).map(v=>
   Math.min(255,Math.round(parseInt(v,16)*m)).toString(16).padStart(2,'0')).join(''));
  const add=(poly,i)=>{if(poly.length>=3&&C.area(poly)>.000001)out.push(surface(poly,shades[i]));};
  const origin=y*z.x-x*z.y;
  for(let j=Math.floor(Math.min(...heights)/course);j*course<hh;j++){
   const a=j*course,b=a+course,o=j%2*width/2;
   const band=C.clip(f.poly,x,y,base-a);
   add(C.clip(band,-x,-y,a+.52-base),6);
   const row=C.clip(C.clip(band,x,y,base-a-.52),-x,-y,b-base);
   if(!row.length)continue;
   const ww=row.map(across),hi=Math.max(...ww);
   for(let i=Math.floor((Math.min(...ww)-o)/width);i*width+o<hi;i++){
    const u=i*width+o+origin;
    const tab=C.clip(row,y,-x,-u);
    add(C.clip(tab,-y,x,u+.45),6);
    add(C.clip(C.clip(tab,y,-x,-u-.45),-y,x,u+width),Math.abs(i*17+j*7+i*j*3)%6);
   }
  }
  return out;
 }
 window.AutoBay={shingles,detect,base,valid,sync,excluded,hide,decorate,levels,infill,ceiling};
})();
