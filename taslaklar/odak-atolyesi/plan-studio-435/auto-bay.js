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
 // The front and both returns belong to the same projection even without a separate canopy.
 const standard=220,omegaDrop=3;
 function windowSegments(g){
  return new Set(detect(g).flatMap(b=>b.segs));
 }
 function windowCount(g){
  const walls=windowSegments(g);
  return g.elemanlar.filter(e=>e.tip_==='pencere'&&!e.service&&walls.has(e.segId)).length;
 }
 // Only bridge a gap between real rear nodes on a matching gable. Work in
 // its local frame, so the same rule applies to all four facade directions.
 function gableSpans(g,C,layout=levels(g)){
  if(!layout.caps.length)return [];
  const out=[],nodes=new Map(g.nodes.map(n=>[n.id,n]));
  for(const bay of layout.caps){
   const [a,b]=bay.rearNodes.map(id=>nodes.get(id)),k=+bay.k;
   if(!a||!b||![6,10,15].includes(k))continue;
   const lengthCm=round(Math.hypot(b.x-a.x,b.y-a.y)),axis=near(a.y-b.y)?'x':'y';
   if(lengthCm<tol)continue;
   const point={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   const front=C.transform(bay.z,{x:bay.z.w/2,y:bay.z.d});
   for(const z of g.roofs){
    if(z.type!=='besik'||z.attachment||z.sourceRoomId||z.parapet||z.internalTrussBody)continue;
    const base=PrefabGable.supportBase(z),p=C.untransform(z,a),q=C.untransform(z,b),f=C.untransform(z,front);
    if(!near(p.x-q.x))continue;
    const face=base.findIndex((v,i)=>{
     const w=base[(i+1)%base.length],sign=Math.sign(f.x-p.x);
     if(!near(v.x-w.x)||z.joinEdges?.[i]||!sign)return false;
     if(!near(p.x-v.x)&&!near(p.x+sign*k/2-v.x))return false;
     if(Math.min(p.y,q.y)<Math.min(v.y,w.y)-tol||Math.max(p.y,q.y)>Math.max(v.y,w.y)+tol)return false;
     return C.pointIn(base,{x:v.x-sign,y:(p.y+q.y)/2});
    });
    if(face<0)continue;
    if(z.childJoin){
     // A child gable can carry the same header, only across its free U front.
     // Neither the parent connection nor a projected roof face proves a seat.
     const support=z.childJoin.support;
     if(support?.length!==4||z.production?.role!=='child')continue;
     const covers=(u,v,axisX)=>{
      const m=C.untransform(z,u),n=C.untransform(z,v);
      return near(m.x-axisX)&&near(n.x-axisX)&&Math.min(m.y,n.y)<=Math.min(p.y,q.y)+tol&&
        Math.max(m.y,n.y)>=Math.max(p.y,q.y)-tol;
     };
     if(!covers(support[1],support[2],base[face].x))continue;
     const heads=window.RoofWorkflow?.trusses(z)||[];
     if(!heads.some(t=>t.trussKind==='head'&&!t.postSeat&&covers(t.p,t.q,p.x)))continue;
    }
    // A different roof meeting the same line can leave direction unresolved.
    // Only accept a contiguous, complete wall span on this exact gable edge.
    const lo=Math.min(base[face].y,base[(face+1)%base.length].y),hi=Math.max(base[face].y,base[(face+1)%base.length].y);
    const adjacent=g.segs.filter(s=>{
     if(!s.dis||s.tip==='veranda'||+s.k!==k||!bay.rearNodes.some(id=>s.n1===id||s.n2===id))return false;
     const ends=[s.n1,s.n2].map(id=>nodes.get(id)).filter(Boolean).map(n=>C.untransform(z,n));
     return ends.length===2&&ends.every(n=>near(n.x-p.x)&&n.y>=lo-tol&&n.y<=hi+tol)&&
      (ends.every(n=>n.y<=Math.min(p.y,q.y)+tol)||ends.every(n=>n.y>=Math.max(p.y,q.y)-tol));
    }).map(s=>s.id);
    out.push({id:'bayHead:'+bay.z.id,baySpan:bay.z.id,adjacent,zone:z.id,a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},point,k,
     level:z.wallTop??Number(g.opt.h),axis,trussAxis:axis==='x'?'y':'x',name:'Baş makas omegası',
     widthMm:k*10,lengthCm,netMm:null,veranda:false,contact:'verge'});
    break;
   }
  }
  return out;
 }
 function check(g,C){
  if(!g.roofs?.some(z=>z.autoBay))return [];
  const layout=levels(g),spans=gableSpans(g,C,layout),issues=[];
  const cm=n=>round(n).toLocaleString('tr-TR',{maximumFractionDigits:3})+' cm';
  for(const b of layout.caps){
   const z=b.z,r=g.rooms.find(r=>r.id===b.room);
   const label='Cumba · '+(r&&typeof roomLabel==='function'?roomLabel(r):z.name)+' · ';
   for(const e of g.elemanlar.filter(e=>b.segs.includes(e.segId))){
    const top=(window.PanelProduction?.sill(e)??(e.tip_==='kapi'?0:210-e.yuk))+Math.max(e.yuk,(e.production?.heightMm||0)/10);
    if(top>z.h+.00001)issues.push(label+(e.service?'Servis açıklığı':(e.tip_==='pencere'?'Pencere ':'Kapı ')+Joinery.ordinal(e))+' üst kotu '+cm(top)+', cumba kotu '+cm(z.h)+'. Doğrama sığmıyor.');
   }
   const span=spans.find(s=>s.baySpan===z.id),limit=span?span.level-omegaDrop:Number(g.opt.h);
   const peak=RoofLevelMath.peak(z,C);
   if(peak>=limit-.00001)issues.push(label+'Şingıl üst kotu '+cm(peak)+', '+(span?'baş makas omegasının altı ':'kat duvar üstü ')+cm(limit)+'. '+(peak>limit+.00001?cm(peak-limit)+' çakışma var.':'Boşluk yok.')+' Cumba kotunu veya eğimi kontrol edin.');
  }
  return issues;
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
   // Never silently increase a projection or resize an opening to clear it.
   z.wallTop=standard;
   R.seat(z);
   next.push(z);
  }
  if(prev.size||next.length!==manual.length)g.roofs=next;
 }
 // Visible panel folds only. Stock cuts, anchors and assembly keep their original profiles.
 function finish(g,A){
  const bays=detect(g),panels=new Map(),returns=new Map(),covered=new Map(),nodes=new Map(g.nodes.map(n=>[n.id,n]));
  if(!bays.length)return null;
  const corners=new Set(A.bag.filter(j=>j.tip==='kose').map(j=>j.nid)),ends=new Map();
  const half=k=>({6:2.8,10:4.8,15:7.3})[k]??k/2;
  for(const r of A.runs){
   if(!r.slots.length)continue;
   for(const start of [true,false]){
    const it=start?r.items[0]:r.items.at(-1),node=start?it.from:it.to;
    if(!it.seg.dis||!corners.has(node))continue;
    const p=start?r.slots[0]:r.slots.at(-1),s=start?1:-1;
    if(!ends.has(node))ends.set(node,[]);
    ends.get(node).push({r,start,seg:it.seg.id,p,x:s*r.ux,y:s*r.uy});
   }
  }
  for(const b of bays)for(const id of [...b.rearNodes,...b.frontIds]){
   const pair=ends.get(id);
   if(pair?.length!==2||covered.has(id))continue;
   const rear=b.rearNodes.includes(id);
   if(pair.filter(v=>b.segs.includes(v.seg)).length!==(rear?1:2))continue;
   const [a,c]=pair,cross=a.x*c.y-a.y*c.x,dot=a.x*c.x+a.y*c.y;
   if(Math.abs(cross)<1e-5)continue;
   // For two outgoing axes, the intersection measured along the first
   // is (depth2 + depth1 * dot) / cross. Reverse both signs at a run end.
   for(const [u,v,det] of [[a,c,cross],[c,a,-cross]]){
    const {r,start,p,seg}=u,key='panel:'+r.owner.id+':'+p.a+':'+p.b;
    if(!panels.has(key))panels.set(key,{L:r.L,ends:[]});
    const slope=(half(v.p.k)/half(p.k)+dot)/det;
    panels.get(key)[start?'left':'right']=slope;
    const outside=Math.sign(det)*(start?1:-1)*(rear?1:-1);
    panels.get(key).ends.push({r,id,start,outside,depth:half(p.k),cut:start?p.a:p.b});
    if(rear&&!b.segs.includes(seg)){
     // Continue the host panel in one piece. Match the head infill to
     // its angled end instead of drawing a horizontal seam at the eave.
     const n=nodes.get(id),d=half(p.k)*(b.rearNodes[0]===id?-1:1);
     returns.set(id,side=>({x:n.x+side*d*(u.x*slope-u.y),y:n.y+side*d*(u.y*slope+u.x)}));
    }
   }
   covered.set(id,null);
  }
  function offset(id,a,b){
   const m=panels.get(id);
   return (x,y)=>{
    if(m.left!=null&&Math.abs(x)<1e-6)return Math.min(b-.0001,y*m.left);
    if(m.right!=null&&Math.abs(x-m.L)<1e-6)return Math.max(a+.0001,m.L+y*m.right);
    return x;
   };
  }
  function header(b){
   const [p,q]=b.rearNodes.map(id=>returns.get(id));
   return p&&q?[p(-1),q(-1),q(1),p(1)]:null;
  }
  // The portion between a panel edge and the fold belongs to the corner.
  // Keep that visible face linked to the original post, with the facade finish.
  function faces(item){
   const m=panels.get(item.partId);
   if(!m||item.fibre||!(item.woodSkin||item.layer==='betopan'))return [item];
   const out=[];
   let poly=item.poly;
   for(const {r,id,start,outside,depth,cut} of m.ends){
    const joint=covered.get(id);
    if(!joint||!poly.length)continue;
    const d=p=>outside*((p.y-r.ay)*r.ux-(p.x-r.ax)*r.uy),t=d(poly[0]);
    if(t<depth-.001||poly.some(p=>Math.abs(d(p)-t)>.001))continue;
    const distance=p=>((p.x-r.ax)*r.ux+(p.y-r.ay)*r.uy-cut)*(start?1:-1);
    if(!poly.some(p=>distance(p)<-.00001))continue;
    const panel=[],fold=[];
    poly.forEach((p,i)=>{
     const q=poly[(i+1)%poly.length],a=distance(p),b=distance(q);
     if(a>=-1e-7)panel.push(p);
     if(a<=1e-7)fold.push(p);
     if((a>1e-7&&b< -1e-7)||(a< -1e-7&&b>1e-7)){
      const f=a/(a-b),point={x:p.x+f*(q.x-p.x),y:p.y+f*(q.y-p.y),z:p.z+f*(q.z-p.z)};
      fold.push(point);panel.push(point);
     }
    });
    if(fold.length>=3)out.push({...item,...joint,bayFold:true,material:'panel',paintSide:'exterior',poly:fold});
    poly=panel;
   }
   if(poly.length>=3)out.push(poly===item.poly?item:{...item,poly});
   return out;
  }
  return {panels,covered,offset,header,faces};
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
 function infill(levels,C,height,drawBox,posts,finish){
  for(const cap of levels.caps){
   const {z,k,rearNodes}=cap;
   if(z.h>=height)continue;
   const ring=finish?.header(cap);
   if(ring){drawBox(ring,z.h,height,z.id,['interior',null,'exterior',null]);continue}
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
  if(help)help.textContent='Cumba kotu '+z.h.toLocaleString('tr-TR')+' cm. Ön eğim %'+z.pitch.toLocaleString('tr-TR')+'. Üç yüz arka duvarın ortasında tek tepede birleşir. Yan eğimler bu noktaya göre hesaplanır. Ön ve yan pencerelere söve eklenmez. Şingıl kaplıdır. Çıkma saçağında dere ve iniş yoktur. Biçimini değiştirmek için kat planındaki duvarları düzenleyin.'+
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
 window.AutoBay={finish,standard,omegaDrop,windowSegments,windowCount,gableSpans,check,shingles,detect,base,valid,sync,excluded,hide,decorate,levels,infill,ceiling};
})();
