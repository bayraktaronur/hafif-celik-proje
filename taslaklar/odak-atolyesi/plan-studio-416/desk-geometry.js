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

// Object snaps for the two plan measurement tools. All geometry is in cm.
// Screen tolerance affects selection only. Coordinates are never rounded to a grid.
(function(root){
 'use strict';
 const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),dot=(a,b)=>a.x*b.x+a.y*b.y;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),go=(p,u,d)=>({x:p.x+d*u.x,y:p.y+d*u.y});
 const mid=(p,q)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function closest(p,a,b){
   const v=sub(b,a);return go(a,v,clamp(dot(sub(p,a),v)/(dot(v,v)||1),0,1));
 }
 function collect(){
   const all=[],edges=[],bays=[],holes=[],axes=[],solids=[];
   const allSegs=new Map(G.segs.map(s=>[s.id,s]));
   const walls=G.segs.filter(s=>s.tip!=='veranda'),pref=isPref();
   const model=pref?pfAnaliz():null;
   function point(p,label,kind,ids,edge=null){
     if(Number.isFinite(p.x)&&Number.isFinite(p.y))all.push({x:p.x,y:p.y,label,kind,ids,edge});
   }
   function edge(a,b,label,ids,kind='face',ends=true){
     if(dist(a,b)<.000001)return;
     const e={a,b,kind,ids,label};edges.push(e);
     if(ends)for(const p of [a,b])point(p,kind==='jamb'?label:label+' · uç',kind==='jamb'?'jamb':'corner',ids,e);
     return e;
   }
   function band(a,b,width,ids,label){
     const L=dist(a,b);if(L<.00001)return;
     const u={x:(b.x-a.x)/L,y:(b.y-a.y)/L},v={x:-u.y,y:u.x};
     return {a,b,L,u,v,half:width/2,label,ids};
   }
   const segHoles=new Map();
   for(const el of G.elemanlar||[]){
     const s=allSegs.get(el.segId);if(!s||s.tip==='veranda')continue;
     const ends=DeskGeometry.opening(getNode(s.n1),getNode(s.n2),el);if(!ends)continue;
     const label=el.tip_==='pencere'?'Pencere':'Kapı',ids=[s.id];
     const h=band(...ends,s.k,ids,label+' açıklığı');if(!h)continue;
     holes.push(h);if(!segHoles.has(s.id))segHoles.set(s.id,[]);segHoles.get(s.id).push(h);
     for(const p of ends){
       edge(go(p,h.v,-h.half),go(p,h.v,h.half),label+' kenarı',ids,'jamb');
       point(p,label+' kenarı · aks','opening',ids);
     }
     point(mid(...ends),label+' merkezi','opening',ids);
   }
   for(const s of walls){
     const a=getNode(s.n1),b=getNode(s.n2);if(!a||!b)continue;
     const row=band(a,b,s.k,[s.id],'Duvar aksı');if(!row)continue;
     axes.push(row);
     for(const p of [a,b])point(p,'Duvar ucu · aks','axis',[s.id]);
     point(mid(a,b),'Duvar orta noktası','axis',[s.id]);
   }
   // Split the two long faces at the jambs, not at arbitrary drafting nodes.
   function surfaces(row,gaps){
     const {a,u,v,L,half,ids,label}=row;
     const intervals=gaps.map(h=>[dot(sub(h.a,a),u),dot(sub(h.b,a),u)].sort((x,y)=>x-y))
       .filter(([l,h])=>l<L&&h>0).sort((x,y)=>x[0]-y[0]);
     let start=0;
     for(const [from,to] of [...intervals,[L,L]]){
       const end=Math.min(from,L);
       if(end-start>.00001){
         for(const sign of [-1,1]){
           const side=go(a,v,half*sign);
           const e=edge(go(side,u,start),go(side,u,end),label+' yüzü',ids);
           if(e){
             e.panel={a,u,v,half};
             row.parts.push({...e,from:start,to:end,sign});
             if(sign<0)solids.push({row,from:start,to:end});
           }
         }
         for(const off of [start,end]){
           if(off>0&&off<L)continue;
           const p=go(a,u,off);
           edge(go(p,v,-half),go(p,v,half),label+' · uç kenarı',ids,'end',false);
         }
       }
       start=Math.max(to,start);
     }
   }
   if(model){
     for(const r of model.runs){
       const at=t=>({x:r.ax+t*r.ux,y:r.ay+t*r.uy});
       for(const p of r.slots){
         const ids=r.items.filter(it=>it.off<p.b-.0001&&it.off+it.L>p.a+.0001).map(it=>it.seg.id);
         const row=band(at(p.a),at(p.b),p.k,ids,'Pano '+p.no);if(!row)continue;
         row.parts=[];row.acik=!!p.acik;row.width=p.w;row.k=p.k;
         row.cut=!p.acik?window.LoadingCore?.panelCutMm(p,r,window.AutoBay?.levels(G)?.seg.has(r.owner.id)):null;
         row.axis=r.L;
         const arms=id=>walls.filter(s=>!r.items.some(t=>t.seg===s)&&(s.n1===id||s.n2===id));
         const pads=[r.nodes[0],r.nodes.at(-1)].map(n=>Math.max(0,...arms(n.nid).map(s=>s.k/2)));
         if(r.slots.length===1&&pads.every(d=>d>0))row.clear=r.L-pads[0]-pads[1];
         surfaces(row,ids.flatMap(id=>segHoles.get(id)||[]));bays.push(row);
         for(const end of [row.a,row.b])point(end,'Pano ucu · aks','axis',ids);
       }
     }
     for(const j of model.bag){
       const n=j.nid?getNode(j.nid):j.run?{x:j.run.ax+j.run.ux*j.pos,y:j.run.ay+j.run.uy*j.pos}:null;
       if(!n)continue;
       const ids=j.nid?walls.filter(s=>[s.n1,s.n2].includes(j.nid)).map(s=>s.id):j.run.items.filter(t=>j.pos>=t.off-.001&&j.pos<t.off+t.L+.001).map(t=>t.seg.id);
       const names={H:'H merkezi',H3:'Üçlü H merkezi',X:'Dörtlü H merkezi',kose:'Köşe aksı',U:'Çektirme U · aks'};
       if(names[j.tip])point(n,names[j.tip],'joint',ids);
       if(j.tip==='kose'){
         const q=pfKoseRect(j.nid,parseFloat(j.k)||10);
         const ps=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>({x:q.x+x*q.w,y:q.y+y*q.h}));
         ps.forEach((p,i)=>{const s=edge(p,ps[(i+1)%4],'Köşe direği',ids,'post',false);point(p,'Köşe direği · köşe','post',ids,s);});
       }
       if(j.tip==='U'&&!j.uc&&j.run){
         const arm=walls.find(s=>ids.includes(s.id)&&!j.run.items.some(it=>it.seg.id===s.id));
         if(arm){
           const m=getNode(arm.n1===j.nid?arm.n2:arm.n1),v=sub(m,n);
           point(go(n,v,pfChannelSeat(j)/(dist(m,n)||1)),'Çektirme U · temas yüzü','seat',ids);
         }
       }
     }
   }else for(const row of axes){
     const wall={...row,label:'Duvar',parts:[]};surfaces(wall,segHoles.get(row.ids[0])||[]);bays.push(wall);
   }
   const parts=bays.flatMap(r=>r.parts);
   const products=[],footprints=[];
   for(const f of G.fixtures||[]){
     const body=root.FixtureMeasure?.body(f);
     if(!body)continue;
     const {name,corners,drain}=body,ids=['fixture:'+f.id];
     const axis=band(mid(corners[0],corners[3]),mid(corners[1],corners[2]),f.d,ids,name);
     if(axis)footprints.push({row:axis,from:0,to:axis.L,id:f.id});
     point(f,name+' · merkez','product',ids);
     if(drain)point(drain,name+' · gider','drain',[...ids,'drain']);
     corners.forEach((a,i)=>{
       const b=corners[(i+1)%4],label=name+' · kenar',e=edge(a,b,label,ids,'product');
       if(!e)return;
       point(mid(a,b),label+' ortası','product',ids,e);
       const row=band(a,b,0,ids,name);
       row.product=f.id;
       // Vertices run clockwise on the plan. The outward normal is -v.
       row.parts=[{...e,from:0,to:row.L,sign:-1}];
       products.push(row);
     });
   }
   return {all,edges,axes,bays,holes,parts,solids,pref,products,footprints};
 }
 function inOpening(model,cursor,scale){
   return model.holes.some(h=>{
     const p=sub(cursor,h.a),t=dot(p,h.u);
     return Math.abs(dot(p,h.v))<=h.half+1.5/scale&&t>.00001&&t<h.L-.00001;
   });
 }
 function nearest(model,cursor,scale,mode='smart',other=null,extra=[]){
   const out=[],put=(p,d,rank=1)=>out.push({p,ds:d,rank});
   if(mode==='free')return [{p:{...cursor,label:'Serbest nokta',kind:'free'},ds:0}];
   const near=p=>dist(p,cursor)*scale;
   if(['panel','opening','clear'].includes(mode)){
     const clear=mode==='clear',hole=clear&&inOpening(model,cursor,scale);
     const items=mode==='opening'?model.holes:clear?[...(hole?[]:model.bays),...(model.products||[])]:model.bays;
     for(const row of items){
       const c=closest(cursor,row.a,row.b),d=near(c);
       const along=dot(sub(cursor,row.a),row.u),outside=Math.max(0,-along,along-row.L);
       if(d>row.half*scale+9||outside*scale>9)continue;
       if(mode==='clear'){
         if(outside>.00001&&model.holes.some(h=>Math.abs(dot(h.u,row.u))>.99999&&
            Math.abs(dot(sub(cursor,h.a),h.v))<=h.half+9/scale&&dot(sub(cursor,h.a),h.u)>0&&dot(sub(cursor,h.a),h.u)<h.L))continue;
         const t=dot(sub(c,row.a),row.u);
         const side=row.product?-1:dot(sub(cursor,c),row.v)>=0?1:-1;
         const part=row.parts.find(e=>e.sign===side&&t>=e.from-.00001&&t<=e.to+.00001);
         if(!part)continue;
         const face=go(c,row.v,row.half*side);
         const snap={...face,label:row.label+(row.product?' · kenar':' yüzü'),ids:row.ids,row,part,along:t,kind:'clear'};
         const fit=other&&clearance(other,snap,model);
         put(snap,near(face)+(other&&!fit?18:0)+(fit?.alongWall?4:0)+(row.product?0.4:0),row.product?1:0);
       }else put({...c,label:row.label,row,kind:mode,ids:row.ids},d);
     }
   }else{
     const axis=mode==='axis';
     for(const p of model.all){
       const isAxis=['joint','axis','opening'].includes(p.kind);
       if(axis!==isAxis&&mode!=='both')continue;
       const d=near(p);if(d>11)continue;
       const rank=['joint','jamb','seat','drain'].includes(p.kind)?0:p.kind==='post'||p.kind==='product'?1:p.kind==='axis'?3:2;
       put(p,d,rank);
     }
     if(!axis)for(const p of extra){
       const d=near(p);if(d<=10)put({...p,kind:'drawing'},d,3);
     }
     for(const e of axis?model.axes:model.edges){
       const q=closest(cursor,e.a,e.b),d=near(q);
       if(d>10){
         // Even at high zoom the full panel body can select the nearer face.
         if(!e.panel||d>e.panel.half*scale+.001)continue;
         const t=dot(sub(cursor,e.a),e.panel.u);
         if(t<0||t>dist(e.a,e.b)||Math.abs(dot(sub(cursor,e.panel.a),e.panel.v))>e.panel.half)continue;
       }
       const label=e.label;
       if(other){
         const delta=sub(e.b,e.a),s=dot(sub(other,e.a),delta)/dot(delta,delta);
         if(s>=0&&s<=1){
           const v=go(e.a,delta,s);
           if(near(v)<=12)put({...v,ids:e.ids,edge:e,label:label+' · dik',kind:'foot'},near(v),2);
         }
       }
       put({...q,ids:e.ids,edge:e,label,kind:axis?'axisFace':'face'},d,5);
     }
   }
   // Magnets have a constant radius in pixels. At high zoom a face is
   // selectable even when far from both a panel corner and a midpoint.
   const score=t=>t.ds+(t.rank===5?7:0);
   out.sort((a,b)=>score(a)-score(b)||a.rank-b.rank);
   if(mode==='clear'&&!other){
     // At an inside corner both perpendicular faces are valid starting references.
     for(const {p} of out)if(!p.row.product){
       const alt=out.find(({p:q})=>!q.row.product&&Math.abs(dot(p.row.u,q.row.u))<.00001&&dist(p,q)*scale<3);
       if(alt)p.corner={...alt.p,corner:null};
     }
   }
   return out.filter((p,i)=>!out.slice(0,i).some(t=>dist(p.p,t.p)<.00001&&
    (!p.p.row||t.p.row===p.p.row)&&t.p.kind!=='drain'&&p.p.kind!=='drain'&&
    (t.p.ids?.[0]===p.p.ids?.[0]||!t.p.ids?.[0]?.startsWith('fixture:')&&!p.p.ids?.[0]?.startsWith('fixture:'))));
 }
 function crosses(a,b,{row,from,to}){
   // Clip the open measuring segment against the solid wall, excluding jambs.
   const p=sub(a,row.a),v=sub(b,a);
   let l=0,h=1;
   for(const [u,start,end] of [[row.u,from,to],[row.v,-row.half,row.half]]){
     const x=dot(p,u),d=dot(v,u);
     if(Math.abs(d)<1e-9){if(x<start-1e-6||x>end+1e-6)return false;continue;}
     const s=(start-x)/d,t=(end-x)/d;
     l=Math.max(l,Math.min(s,t));h=Math.min(h,Math.max(s,t));
     if(h-l<1e-7)return false;
   }
   return true;
 }
 function clearance(a,b,model){
   if(!a?.part||!b?.part)return null;
   const A=a.row,B=b.row;
   if(Math.abs(dot(A.u,B.u))<.9999999)return a.corner?clearance(a.corner,b,model):null;
   const cross=dot(sub(B.a,A.a),A.v),gap=Math.abs(cross)-A.half-B.half;
   if(gap<.00001){
     // A second click along one face measures the run along it, including
     // different panels of the same wall. Never reinterpret opposite faces.
     if(A.product||B.product||Math.abs(cross)>.00001||Math.abs(dot(sub(b,a),A.v))>.00001||dist(a,b)<.01)return null;
     const orientation=Math.abs(A.u.x)>.9999999?'horizontal':Math.abs(A.u.y)>.9999999?'vertical':'aligned';
     return {a:{...a,edge:a.part},b:{...b,edge:b.part},orientation,alongWall:true};
   }
   if(A.product&&A.product===B.product)return null;
   if(A.product&&cross>0||B.product&&dot(sub(A.a,B.a),B.v)>0)return null;
   const axis=Math.abs(cross),sign=Math.sign(cross);
   const lo=a.part.from,hi=a.part.to;
   const [l,h]=[b.part.a,b.part.b].map(p=>dot(sub(p,A.a),A.u)).sort((x,y)=>x-y);
   const shared=Math.min(hi,h)>=Math.max(lo,l);
   const t=shared?clamp(a.along,Math.max(lo,l),Math.min(hi,h)):hi<l?hi:lo;
   const u=clamp(t,l,h);
   const end=(ref,along,off)=>({...go(go(A.a,A.u,along),A.v,off),kind:'clearEnd',ids:ref.ids,label:ref.row.label+(ref.row.product?' · kenar':' · iç yüz'),
     edge:ref.row.product?ref.part:ref.row.parts.find(e=>e.from===ref.part.from&&e.sign===Math.sign(dot(sub(go(A.a,A.v,off),ref.row.a),ref.row.v)))});
   const orientation=Math.abs(A.u.x)>.99999999?'vertical':Math.abs(A.u.y)>.99999999?'horizontal':'aligned';
   if(!shared&&orientation==='aligned')return null;
   const p=end(a,t,sign*A.half),q=end(b,u,cross-sign*B.half);
   const blocked=!!(shared&&model?.solids.some(s=>s.row!==A&&s.row!==B&&crosses(p,q,s)));
   const product=!!(A.product||B.product);
   const between=shared?(model?.footprints||[]).filter(s=>s.id!==A.product&&s.id!==B.product&&crosses(p,q,s)).map(s=>s.row.label):[];
   return {a:p,b:q,axis:product?null:axis,gap,shared,orientation,blocked,product,between};
 }
 root.PlanRuler={collect,nearest,clearance,closest,dist,mid,inOpening};
})(typeof window==='undefined'?module.exports:window);
