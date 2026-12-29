// One centimetre model for the plan, inside elevations and furnished views.
// Only preferences are saved. Wall openings, bays and solids follow the plan.
(()=>{
 'use strict';
 const defaults={lower:true,upper:true,bottom:140,height:72,depth:32,width:60,base:'#69877e',wall:'#d9b995',top:'#f3eee5'};
 const close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.01;
 const ranges={bottom:[105,210],height:[30,110],depth:[20,45],width:[30,90]};
 function settings(c){
  const s=c.cabinets||{},p={...defaults};
  for(const key of ['base','wall','top'])if(/^#[a-f0-9]{6}$/i.test(s[key]))p[key]=s[key];
  for(const [key,[a,b]] of Object.entries(ranges))if(Number.isFinite(s[key]))p[key]=Math.max(a,Math.min(b,s[key]));
  for(const key of ['lower','upper'])p[key]=s[key]!==false;
  p.styles=s.styles||{};
  return p;
 }
 function openings(row){
  const result=[];
  for(const seg of G.segs||[]){
   const p=getNode(seg.n1),q=getNode(seg.n2);
   if(!p||!q||[p,q].some(n=>Math.abs(row.z(n)+(seg.k||10)/2)>.55))continue;
   for(const el of G.elemanlar||[]){
    if(el.segId!==seg.id||!(el.en>0))continue;
    const dx=row.t(q)-row.t(p),a=row.t(p)+el.t*dx,b=a+Math.sign(dx)*el.en;
    const l=Math.min(a,b),h=Math.max(a,b);
    if(l>=row.L||h<=0)continue;
    const door=el.tip_==='kapi',z=door?0:PanelProduction.sill(el);
    result.push({l,h,z,top:z+Number(el.yuk),door});
   }
  }
  return result;
 }
 // Look towards the wall from the room. Left and right reverse on opposing walls.
 function orient(r,rows){
  const rev=r.u.x*r.v.y-r.u.y*r.v.x<0;
  const t=p=>rev?r.L-r.t(p):r.t(p),world=(x,y)=>r.world(rev?r.L-x:x,y);
  const corner=x=>rows.some(s=>s!==r&&[0,s.L].some(k=>close(s.world(k,0),world(x,0))));
  const row={...r,t,world,rev,left:corner(0),right:corner(r.L),boxes:[],slots:[],alerts:[]};
  row.windows=openings(row);
  row.devices=r.items.filter(f=>{
   const face=CounterFit.front(f);
   if(face)return face.index===r.i;
   // A blind-corner appliance can be contained by both runs.
   const angle=(f.angle||0)*Math.PI/180;
   const score=s=>Math.abs(s.u.x*Math.cos(angle)+s.u.y*Math.sin(angle));
   return rows.filter(s=>s.items.includes(f)).sort((a,b)=>score(b)-score(a))[0]===r;
  }).map(f=>{
   const a=CounterCut.footprint(f);
   return {f,l:Math.min(...a.map(t)),h:Math.max(...a.map(t)),back:Math.min(...a.map(r.z)),front:Math.max(...a.map(r.z))};
  }).sort((a,b)=>a.l-b.l);
  return row;
 }
 function spans(a,b,blocks,fn){
  let cursor=a;
  for(const item of blocks.slice().sort((v,w)=>v.l-w.l)){
   if(item.l>cursor)fn(cursor,Math.min(item.l,b));
   cursor=Math.max(cursor,item.h);
   if(cursor>=b)return;
  }
  if(b>cursor)fn(cursor,b);
 }
 // Slice the same clipped polygon that supplies the plan area. Slabs
 // between successive vertices are convex, even with several angled cuts.
 function cutTop(r,left,right,holes,color){
  const poly=[{x:left,y:0},{x:right,y:0},{x:right,y:r.D},{x:left,y:r.D}];
  const {edges}=CounterCut.difference(poly,holes);
  const xs=[...new Set(edges.flatMap(e=>[e.a.x,e.b.x]))].sort((a,b)=>a-b);
  const at=(e,x)=>e.a.y+(e.b.y-e.a.y)*(x-e.a.x)/(e.b.x-e.a.x);
  for(let j=1;j<xs.length;j++){
   const l=xs[j-1],h=xs[j],mid=(l+h)/2;
   if(h-l<1e-6)continue;
   const spans=edges.filter(({a,b})=>(a.x-mid)*(b.x-mid)<0).sort((a,b)=>at(a,mid)-at(b,mid));
   for(let k=1;k<spans.length;k+=2){
    const a=spans[k-1],b=spans[k];
    const outline=[[l,at(a,l)],[h,at(a,h)],[h,at(b,h)],[l,at(b,l)]];
    r.boxes.push({l,h,y:at(a,mid),d:at(b,mid),z:83,end:86,outline,color,id:r.c.id});
   }
  }
 }
 function populate(r,p){
  const {D,L,i,boxes,slots}=r;
  const shade='#485957',steel='#cbd2d2',dark='#20363b',black='#142632';
  const wallH=Number(G.opt.h)||250;
  const bottom=p.bottom,top=Math.min(bottom+p.height,wallH),ud=Math.min(D-1,p.depth);
  const a=r.left?D:0,b=L-(r.right?D:0),ua=r.left?ud:0,ub=L-(r.right?ud:0);
  const box=(l,h,y,d,z,end,color,id=r.c.id,slot=null,context=false)=>{
   if(h-l>.001&&d-y>.001&&end-z>.001)boxes.push({l,h,y,d,z,end,color,id,slot,context});
  };
  // Openings are only drawn in the isolated kitchen. Main 3D owns its joinery.
  r.from=0;r.to=L;r.height=wallH;
  for(const w of r.windows){
   const l=Math.max(0,w.l),h=Math.min(L,w.h),z=w.z,t=w.top;
   const frame=(a,b,c,d,y,color)=>box(a,b,-3,y,c,d,color,r.c.id,null,true);
   frame(l,h,z,t,-1,w.door?'#cab195':'#bbd3d9');
   for(const x of [l,h-4,...(!w.door&&h-l>=95?[(l+h)/2-1.5]:[])])frame(x,x+4,z,t,0,'#fafaf9');
   for(const x of [z,t-4])frame(l,h,x,x+4,0,'#fafaf9');
   if(!w.door)frame(l,h,z-2,z,3,'#ebe8df');
   if(z<86)r.alerts.push(w.door?'Tezgâh kapı açıklığında.':'Pencere altı tezgâhtan alçak.');
  }
  if(p.upper&&(top<bottom+p.height||ud<p.depth))r.alerts.push('Üst dolap ölçüsü alana göre sınırlandı.');
  const lowerBlocks=r.devices.filter(e=>e.f.kind!=='coffeeMachine').map(e=>({...e}));
  // Allow space on either side of a bowl without moving the sink centre.
  for(const [j,e] of lowerBlocks.entries())if(e.f.kind.startsWith('sink')){
   const extra=Math.max(2,(60-(e.h-e.l))/2);
   const lo=lowerBlocks[j-1]?.h??a,hi=lowerBlocks[j+1]?.l??b;
   e.l=Math.min(e.l,Math.max(lo,e.l-extra));
   e.h=Math.max(e.h,Math.min(hi,e.h+extra));
   if(e.l-lo<17&&e.l>lo)e.l=lo;
   if(hi-e.h<17&&hi>e.h)e.h=hi;
  }
  for(const hob of r.devices.filter(e=>e.f.kind==='hob'))for(const w of r.windows)if(!w.door){
   const overlap=Math.min(hob.h,w.h)-Math.max(hob.l,w.l);
   if(overlap>.01)r.alerts.push('Ocağın '+Number(overlap.toFixed(2)).toLocaleString('tr-TR')+' cm’lik kısmı pencere önünde.');
  }
  const upperBlocks=[...r.windows.filter(w=>w.z<top&&w.top>bottom),...r.devices.filter(e=>e.f.kind==='hob')];
  const bounds=(x,y)=>[Math.max(0,x),Math.min(L,y)];
  const [cl,ch]=bounds(i?a:0,i?b:L);
  const fridges=(G.fixtures||[]).filter(f=>f.kind==='fridge'&&f!==r.f);
  const cuts=[],holes=[];
  for(const f of fridges){
   const pts=CounterCut.footprint(f),t=pts.map(r.t),z=pts.map(r.z);
   const l=Math.min(...t),h=Math.max(...t);
   if(h<cl+.001||l>ch-.001||Math.min(...z)>D-.001||Math.max(...z)<.001)continue;
   const hole=t.map((x,k)=>({x,y:z[k]}));
   const poly=[{x:cl,y:0},{x:ch,y:0},{x:ch,y:D},{x:cl,y:D}];
   if(CounterCut.difference(poly,[hole]).area>=(ch-cl)*D-.001)continue;
   r.alerts.push('Buzdolabı tezgâhla çakışıyor. Yerleşimi kontrol edin.');
   holes.push(hole);cuts.push({l,h});upperBlocks.push({l,h});lowerBlocks.push({l,h,f});
  }
  if(holes.length)cutTop(r,cl,ch,holes,p.top);
  else box(cl,ch,0,D,83,86,p.top);
  spans(cl,ch,cuts,(lo,hi)=>{
   if(!p.lower)return;
   box(lo,hi,1,D-6,0,10,shade);
   if(!i&&a)box(lo,Math.min(hi,a),0,D-.5,10,83,p.base);
   if(!i&&b<L)box(Math.max(lo,b),hi,0,D-.5,10,83,p.base);
  });
  const indexes=[0,0];
  function module(l,h,upper,sink=false){
   const z=upper?bottom:10,end=upper?top:83,d=upper?ud:D-1;
   const color=upper?p.wall:p.base,w=h-l,x=(h+l)/2;
   if(w<.02||end-z<1)return;
   const key=i+'-'+(upper?'u':'b')+'-'+indexes[+upper]++;
   const allowed=upper?['door','shelf']:sink?['door']:['door','drawer','shelf'];
   const style=w<17?'fill':allowed.includes(p.styles[key])?p.styles[key]:'door';
   const slot={l,h,d,z,end,upper,key,style,sink,allowed};
   slots.push(slot);
   const part=(x1,x2,y1,y2,z1,z2,c)=>box(x1,x2,y1,y2,z1,z2,c,r.c.id,slot);
   if(style==='shelf'){
    part(l,h,0,1,z,end,'#917b62');
    for(const u of [l,h-1.7])part(u,u+1.7,1,d,z,end,color);
    for(const m of [z,(z+end)/2-.9,end-1.8])part(l,h,1,d,m,m+1.8,color);
    return;
   }
   if(style==='fill'){part(l,h,0,d,z,end,color);return}
   part(l,h,0,d-2.4,z,end,color);
   part(l+.05,h-.05,d-2.4,d-2,z+.05,end-.05,'#3f4d49');
   if(style==='drawer'){
    for(let j=0;j<3;j++){
     const k=[z,z+28,z+56,end][j],t=[z+28,z+56,end][j];
     part(l+.2,h-.2,d-2,d,k+.2,t-.2,color);
     part(x-6,x+6,d,d+1.6,t-4,t-3,dark);
    }
   }else{
    const n=w>50?2:1;
    for(let j=0;j<n;j++){
     const s=l+w*j/n,e=l+w*(j+1)/n;
     part(s+.39,e-.39,d-2,d,z+.2,end-.2,color);
     if(s>0)part(s,s+.38,d-2,d-.08,z+.2,end-.2,shade);
     const k=j===0?e-4:s+3,m=upper?z+4:end-16;
     part(k,k+1,d,d+1.6,m,m+12,dark);
    }
   }
  }
  function group(l,h,upper){
   const n=Math.max(1,Math.ceil((h-l-.001)/p.width));
   const boundary=j=>j===0?l:j===n?h:Math.round((l+(h-l)*j/n)*100)/100;
   for(let j=0;j<n;j++)module(boundary(j),boundary(j+1),upper);
  }
  if(p.upper&&top>bottom){
   spans(ua,ub,upperBlocks,(x,y)=>group(x,y,true));
   r.upperBlocks=upperBlocks;
  }
  if(p.lower){
   spans(a,b,lowerBlocks,(x,y)=>group(x,y,false));
   for(const {l,h,f} of lowerBlocks){
    if(l<a-.01||h>b+.01){r.alerts.push('Köşedeki cihazın önünü kontrol edin.');continue}
    if(f.kind==='hob'&&!CounterFit.partner(f))group(l,h,false);
    if(f.kind==='sink'||f.kind==='sinkDouble')module(l,h,false,true);
   }
  }
  if(r.f){
   const f=r.f,x=r.t(f),l=x-f.w/2,h=x+f.w/2,d=f.d;
   r.from=Math.min(0,l);r.to=Math.max(L,h);
   box(l,h,0,d-3,0,185,'#909e9e',f.id);
   for(const [z,t] of [[2,58],[59,185]])box(l+.4,h-.4,d-3,d-1.5,z,t,steel,f.id);
   for(const [z,t] of [[28,54],[64,122]])box(h-6,h-4,d-1.5,d,z,t,shade,f.id);
  }
  for(const {f,l,h,back,front} of r.devices){
   const x=(l+h)/2,y=(back+front)/2;
   const oven=f.kind==='oven'?f:CounterFit.partner(f);
   if(oven){
    const s=CounterCut.footprint(oven).map(r.t),a=Math.min(...s),b=Math.max(...s);
    const face=D-3;
    box(a,b,2,face,14,81,'#36484c',oven.id);
    box(a+2,b-2,face,face+.5,18,64,black,oven.id);
    box(a,b,face,face+1,68,81,steel,oven.id);
    box(a+6,b-6,face+.5,face+3,59,61,steel,oven.id);
    for(const k of [a+8,b-8])box(k-2,k+2,face+1,face+2,72,76,dark,oven.id);
    box(x-6,x+6,face+1,face+1.5,72,76,black,oven.id);
    box(a,b,2,D-1,10,14,shade);box(a,b,2,D-1,81,83,shade);
   }
   if(f.kind==='hob'){
    box(l,h,back,front,86,88,black,f.id);
    for(const k of [.25,.75])for(const j of [.26,.74]){
     const a=l+k*(h-l),b=back+j*(front-back);
     box(a-6,a+6,b-6,b+6,88,89,'#657074',f.id);
     box(a-5,a+5,b-5,b+5,89,89.3,dark,f.id);
    }
   }
   if(f.kind==='dishwasher'){
    box(l,h,1,D-1.5,10,83,steel,f.id);
    box(l+1,h-1,D-1.5,D-.5,73,82,shade,f.id);
    box(x-9,x+9,D-.5,D,75,77,black,f.id);
   }
   if(f.kind==='sink'||f.kind==='sinkDouble'){
    box(l,h,back,front,86,87,steel,f.id);
    box(l+3,h-3,back+4,front-3,87,87.3,'#73919b',f.id);
    if(f.kind==='sinkDouble')box(x-1,x+1,back+4,front-3,87.3,87.6,steel,f.id);
    box(x-1.6,x+1.6,back,back+3,87,114,shade,f.id);
    box(x-1.6,x+1.6,back,y,112,115,shade,f.id);
    box(x-1.6,x+1.6,y-3,y,108,112,shade,f.id);
    box(x-4,x+4,back,back+3,87,90,shade,f.id);
   }
   if(f.kind==='coffeeMachine'){
    box(l,h,back,front-1,86,120,shade,f.id);
    box(l+3,h-3,front-1,front,90,108,black,f.id);
   }
  }
  slots.sort((v,w)=>Number(v.upper)-Number(w.upper)||v.l-w.l);
  return r;
 }
 function model(c){
  const p=settings(c),runs=KitchenLayout.model(c).rows;
  const rows=runs.map(r=>populate(orient(r,runs),p));
  // Allocate each blind upper corner to the main run only. A return opening
  // must also clear the shared volume. In elevation the other face is context.
  const main=rows[0];
  if(p.upper&&rows.length>1){
   const d=Math.min(p.depth,main.D-1),end=Math.min(p.bottom+p.height,main.height);
   for(const side of rows.slice(1)){
    const left=close(main.world(0,0),side.world(side.left?0:side.L,0));
    const l=left?0:main.L-d,x=side.left?0:side.L-d;
    const clear=(r,s)=>!r.upperBlocks?.some(b=>b.l<s+d-.001&&b.h>s+.001);
    if(end<=p.bottom||!clear(main,l)||!clear(side,x))continue;
    const piece={l,h:l+d,y:0,d,z:p.bottom,end,color:p.wall,id:c.id,corner:true};
    main.boxes.push(piece);
    side.boxes.push({...piece,l:x,h:x+d,projectionOnly:true});
   }
  }
  return {c,p,rows};
 }
 function faces(m,items,context=false){
  const ids=new Set();
  for(const r of m.rows)for(const b of r.boxes){
   if(b.projectionOnly||(!context&&b.context))continue;
   const {l,h,y,d,z,end,color,id}=b;
   ids.add(id);
   const pts=(b.outline||[[l,y],[h,y],[h,d],[l,d]]).map(([a,n])=>r.world(a,n));
   const v=[z,end].flatMap(z=>pts.map(p=>({...p,z})));
   function add(shade,...indices){
    items.push({kind:'presentationFixture',schematic:true,poly:indices.map(k=>v[k]),color,shade,partId:'display:'+id});
   }
   add(.81,0,1,2,3);add(1.03,4,5,6,7);add(.87,0,1,5,4);
   add(.85,1,2,6,5);add(1,2,3,7,6);add(.91,3,0,4,7);
  }
  return ids;
 }
 function furnish(items){
  const used=new Set();
  for(const c of G.counters||[])if(c.runs?.length)for(const id of faces(model(c),items))used.add(id);
  return used;
 }
 function plan(ctx,c){
  if(!c.runs?.length||!(c.cabinets||window.KitchenCabinetUI?.active(c)))return;
  ctx.save();ctx.lineWidth=1;
  for(const r of model(c).rows){
   const path=(s,d,move=false)=>{
    const p=r.world(s,d),q=toCv(p.x,p.y);ctx[move?'moveTo':'lineTo'](q.x,q.y);
   };
   ctx.strokeStyle='#344c4e88';ctx.setLineDash([]);ctx.beginPath();
   for(const s of r.slots)if(!s.upper){path(s.l,r.D-7,true);path(s.l,r.D);path(s.h,r.D);path(s.h,r.D-7)}
   ctx.stroke();ctx.setLineDash([4,3]);ctx.strokeStyle='#165d57';ctx.beginPath();
   for(const s of r.slots)if(s.upper){path(s.l,0,true);path(s.l,s.d);path(s.h,s.d);path(s.h,0)}
   ctx.stroke();
  }
  ctx.restore();
 }
 window.KitchenCabinets={model,settings,ranges,faces,furnish,plan};
})();
