/* Multi-storey adapter. Independent synchronous evaluation keeps the single-storey
   takeoff and presentation routines as the source of truth for each plan. */
window.BuildingStudio=(()=>{
 'use strict';
 const C=BuildingCore,{copy,round}=C;
 const view={mode:'all',ghost:true,snap:true,selected:null};
 const current=()=>C.unpack(Studio.state());
 function transaction(fn,history=true){
  const b=current();fn(b);
  if(window.CompoundGable)for(const [i,l] of b.levels.entries())CompoundGable.syncPorch(l.plan,b.levels[i+1]?.plan,b.spans[i]);
  if(history&&G.building){
   const before=current();
   b.spans.forEach((a,i)=>{
    const sig=l=>JSON.stringify([l.plan.opt.h,l.plan.n,l.plan.s]);
    if(before.spans[i]&&[i,i+1].some(j=>sig(before.levels[j])!==sig(b.levels[j])))a.confirmed=false;
   });
  }
  if(document.getElementById('roofDialog').open)RoofStudio.close();
  const valid=Studio.buildingTransaction(C.pack(b),history);
  view.mode='all';view.selected=null;SingleStorey.show('plan');draw();Studio.flush();return valid;
 }
 function activate(i){
  if(!G.building||G.building.active===i)return;
  transaction(b=>{if(!b.levels[i])throw Error('Kat bulunamadı.');b.active=i},false);
 }
 // The legacy engine reads G, two thickness values, and three form fields.
 // Never call asynchronous operations inside this scope or refresh live documents.
 function rainStack(levels,z,i){
  if(!i)return null;
  return {drop:z[i].base-z[0].base,below:levels.slice(0,i).map(l=>l.plan)};
 }
 function inPlan(plan,fn){
  const old=G,fire=ALCI.FIRE,dis=PF.DIS,ic=PF.IC,seq=ID;
  const keys=['katYuk','disYuk','fireYuzde'],inputs=keys.map(k=>document.getElementById(k)),values=inputs.map(e=>e.value);
  const p=copy(plan);
  try{
   G={...old,...p.settings,reviewRoofOffset:0,building:null,rainStack:null,shedSolids:null,omegaStairs:[],sistem:p.sistem,opt:p.opt,nodes:p.n,segs:p.s,rooms:p.r,elemanlar:p.e,
    electricPlan:p.electricPlan||null,counters:p.counters,fixtures:p.fixtures,annotations:p.annotations,loading:p.loading,paint3D:p.paint3D||{},sheetInfo:p.sheetInfo||{},
    roofs:p.roofs,roofMaterials:p.roofMaterials,roofAssemblies:p.roofAssemblies||[],catiYon:p.catiYon,
    foundation:p.foundation||null,rainDrainage:p.rainDrainage||null,referenceImages:[],secili:null,seciliTip:null,
    selSegs:[],selPanels:[],bayRoofOff:p.settings?.bayRoofOff||[],trussOverrides:p.settings?.trussOverrides||[],hist:[]};
   PF.DIS=+p.opt.dis;PF.IC=+p.opt.ic;ALCI.FIRE=p.fire??10;
   inputs.forEach((el,i)=>el.value=[p.ky,p.dy,ALCI.FIRE][i]);detectRooms();
   return fn();
  }finally{G=old;ID=seq;PF.DIS=dis;PF.IC=ic;ALCI.FIRE=fire;inputs.forEach((el,i)=>el.value=values[i])}
 }
 function underlay(c,stairsOnly=false){
  const b=G.building,p=b?.levels[b.active-1]?.plan;
  // Both adjacent storeys see the same opening in world coordinates.
  if(b)for(const i of [b.active-1,b.active]){
   const a=b.spans[i];if(!a?.holes.length)continue;
   const box=a.box||C.bounds(i===b.active?b.levels[i+1].plan:{s:G.segs,n:G.nodes});
   if(!box)continue;
   c.save();c.strokeStyle=i===b.active?'#d99850':'#5fa6cf';c.globalAlpha=.8;c.lineWidth=1.2;
   for(const h of a.holes){
    if(stairsOnly&&!h.stair)continue;
    const u=toCv(box.x+h.x,box.y+h.y),w=sc()*h.w,d=sc()*h.h;
    if(stairsOnly&&TH.phone)TH.phone.soft.push([u.x,u.y,u.x+w,u.y+d]);
    if(stairsOnly)c.strokeStyle='#65818b';
    c.setLineDash([5,4]);c.strokeRect(u.x,u.y,w,d);
    if(h.kit){
     const rise=Number(i===b.active?G.opt.h:b.levels[i].plan.opt.h)+a.height+a.deck;
     if(!BuildingStairs.fit(h,rise)){
      const kit=BuildingStairs.system(h.kit),[x,y]=kit.place(h),v=toCv(box.x+x,box.y+y);
      kit.paint(c,v.x,v.y,sc(),i!==b.active);
     }
     continue;
    }
    if(!h.stair)continue;
    c.setLineDash([]);c.beginPath();
    const vert=h.direction?h.direction==='y':h.h>=h.w,n=h.risers?h.risers/2:Math.ceil(((i===b.active?+G.opt.h:+b.levels[i].plan.opt.h)+a.height+a.deck)/36);
    const at=(x,y)=>[u.x+w*(vert?x:y),u.y+d*(vert?y:x)],a0=h.turnSide==='right'?.75:.25;
    for(let k=1;k<=n;k++){c.moveTo(...at(0,k/(n+1)));c.lineTo(...at(1,k/(n+1)))}
    c.moveTo(...at(.5,1/(n+1)));c.lineTo(...at(.5,1));c.stroke();
    c.save();c.strokeStyle='#087870';c.lineWidth=2;c.beginPath();c.moveTo(...at(a0,.94));c.lineTo(...at(a0,.5/(n+1)));c.lineTo(...at(1-a0,.5/(n+1)));c.lineTo(...at(1-a0,.94));c.lineTo(...at(.94-a0,.84));c.moveTo(...at(1-a0,.94));c.lineTo(...at(1.06-a0,.84));c.stroke();c.restore();

   }
   c.restore();
  }
  if(stairsOnly||!view.ghost||!p)return;
  const map=new Map(p.n.map(v=>[v.id,toCv(v.x,v.y)]));
  c.save();c.setLineDash([6,4]);c.strokeStyle='#68cbd3';c.globalAlpha=.52;
  for(const s of p.s){const a=map.get(s.n1),d=map.get(s.n2);if(!a||!d)continue;
   c.lineWidth=Math.max(1,sc()*s.k*.55);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(d.x,d.y);c.stroke()}
  c.fillStyle='#5cf1ea';for(const n of map.values())c.fillRect(n.x-2,n.y-2,4,4);
  c.restore();
 }
 function snap(point,x,y){
  const b=G.building,p=b?.levels[b.active-1]?.plan;
  if(!p||!view.ghost||!view.snap||!G.snapWall||G.altKey||G.tool!=='duvar'||G.snapNodeId||G._snapInfo||G._snapBlocked||G.drawing)return point;
  const t=toCm(x,y),hit=p.n.map(n=>({x:n.x,y:n.y,d:Math.hypot(t.x-n.x,t.y-n.y)*sc()})).sort((a,b)=>a.d-b.d)[0];
  if(!hit||hit.d>10)return point;
  G.snapType='axis';G.snapNodeId=null;G._snapLbl='Alt kat aksı';G.snapPt={x:hit.x,y:hit.y};return G.snapPt;
 }
 const name=i=>'Ara kat '+(i+1);
 function frames(b){return b.spans.map((a,i)=>C.layout(a,b.levels[i+1].plan))}
 function shedSolids(upper,assembly,level){
  if(!upper||!assembly)return [];
  const lo=level.top-level.base,hi=level.next-level.base;
  const solids=assembly.parts.flatMap(t=>t.cells.map(cell=>({...cell,lo,hi})));
  // Use the installed post faces, including their actual locations.
  inPlan(upper,()=>{
   for(const post of RoofStudio.planVerandaPosts()){
    if(!post.poly.every(p=>p.z===0))continue;
    const xs=post.poly.map(p=>p.x),ys=post.poly.map(p=>p.y);
    solids.push({x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys),lo:hi,hi:hi+(+upper.opt.h)});
   }
  });
  return solids;
 }
 function activeShedSolids(){
  if(!G.building)return [];
  const b=current(),i=b.active;
  return shedSolids(b.levels[i+1]?.plan,frames(b)[i],C.heights(b)[i]);
 }
 function compose(build){
  if(!window.BuildingAssembly)return composeBase(build);
  if(!BuildingAssembly.accepts(view.mode))return BuildingAssembly.populate(current(),composeBase(build),view.mode);
  return BuildingAssembly.compose(current(),view,mode=>{
   const old=view.mode;
   try{view.mode=mode;return composeBase(build)}finally{view.mode=old}
  });
 }
 function composeBase(build){
  const b=current(),z=C.heights(b),base=b.levels[0].plan.foundation?.height||0,parts=frames(b);
  const items=[],edges=[],counts=[],mode=view.mode,split=mode==='split'?180:0;
  const all=mode==='all'||mode==='split',hint=document.getElementById('roofHint'),original=hint.textContent;
  const lift=(p,d)=>({...p,z:(p.z||0)+d});
  const label=mode==='all'?'Tüm bina':mode==='split'?'Katlar ayrık':mode==='level'?b.levels[b.active].name:'Ara kat şaseleri';
  try{
   b.levels.forEach((l,i)=>{
    if(!all&&!(mode==='level'&&i===b.active))return;
    const offset=z[i].base+split*2*i+(i?base:0);
    inPlan(l.plan,()=>{
     G.reviewRoofOffset=b.levels.slice(0,i).reduce((n,l)=>n+(l.plan.roofs?.length||0),0);
     G.omegaStairs=(parts[i]?.holes||[]).filter(h=>h.stair);
     if(mode==='all')G.rainStack=rainStack(b.levels,z,i);
     if(G.roofs.some(r=>r.type==='tek'&&r.sideGables))G.shedSolids=shedSolids(b.levels[i+1]?.plan,parts[i],z[i]);
     const m=build(),surfaces=window.Paint3D?Paint3D.decorate(m.items):m.items;
     counts.push({name:l.name,offset,items:surfaces.length});
     const balcony=b.spans[i-1]?.exteriorStair;
     const omit=s=>balcony&&['post','ceiling','beam','rail'].includes(s.kind)&&OutsideStair.owns(balcony,OutsideStair.center(s.poly));
     for(const s of surfaces)if(!omit(s))items.push({...s,...(b.exterior&&s.kind==='post'?{color:b.spans[i]?.exteriorStair?b.exterior.color:b.exterior.band}:{}),partId:s.partId?l.id+'/'+s.partId:undefined,storey:l.id,poly:s.poly.map(p=>lift(p,offset))});
     for(const e of m.edges)edges.push({...e,...(e.p?{p:lift(e.p,offset)}:{}),...(e.q?{q:lift(e.q,offset)}:{}),...(e.poly?{poly:e.poly.map(p=>lift(p,offset))}:{})});
    });
   });
  }finally{hint.textContent=original}
  function solid(r,lo,hi,color,id,kind){
   const {x,y,w,h}=r;if(w<=0||h<=0||hi<=lo)return;
   const p=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([x,y])=>({x,y,z:lo})),q=p.map(v=>({...v,z:hi}));
   const storey=kind==='rail'?b.levels.find(l=>id.startsWith(l.id+'/rail/'))?.id:null;
   const face=poly=>items.push({kind,partId:id,poly,color,...(storey?{storey}:{})});
   face(q);face([...p].reverse());for(let i=0;i<4;i++){const j=(i+1)%4;face([p[i],p[j],q[j],q[i]])}
  }
  // Optional presentation geometry. Never infer a production railing or stair kit.
  b.levels.forEach((l,i)=>{
   if(!i||!l.rail||!(all||mode==='level'&&i===b.active))return;
   const z0=z[i].base+base+2*i*split,nodes=new Map(l.plan.n.map(p=>[p.id,p]));
   for(const s of l.plan.s.filter(s=>s.tip==='veranda'&&!s.balcony)){
    const p=nodes.get(s.n1),q=nodes.get(s.n2),dx=q.x-p.x,dy=q.y-p.y,v=!dx,len=Math.hypot(dx,dy);
    if(dx&&dy||len<8)continue;
     if(window.OutsideStair?.owns(b.spans[i-1]?.exteriorStair,OutsideStair.center([p,q])))continue;
    const key=l.id+'/rail/'+s.id,ext=b.exterior;
    if(ext){
     const glass=ext.rail==='glass',n=Math.min(120,Math.ceil(len/(glass?100:12)));
     const x=Math.min(p.x,q.x),y=Math.min(p.y,q.y);
     const strip=(start,end,r,lo,hi)=>solid(v?{x:x-r,y:y+start,w:r*2,h:end-start}:{x:x+start,y:y-r,w:end-start,h:r*2},z0+lo,z0+hi,ext.color,key,'rail');
     strip(0,len,2.5,96,100);strip(0,len,1.6,9,12);
     const step=len/n;
     for(let j=0;j<=n;j++){
      const s=j*step,r=glass||j===0||j===n?1.8:.95;
      strip(s-r,s+r,r,0,96);
      if(glass&&j<n&&step>6){
       const at=(d,z)=>({x:v?x:x+d,y:v?y+d:y,z:z0+z});
       items.push({partId:key,kind:'rail',storey:l.id,material:'glass',alpha:.24,color:'#95adb5',poly:[at(s+2,13),at(s+step-2,13),at(s+step-2,95),at(s+2,95)]});
      }
     }
     continue;
    }
    for(const z of [10,92])solid({x:Math.min(p.x,q.x)-2,y:Math.min(p.y,q.y)-2,w:Math.abs(dx)+4,h:Math.abs(dy)+4},z0+z,z0+z+4,'#515d65',key,'rail');
    const count=Math.min(120,Math.ceil(len/14));
    for(let j=1;j<count;j++){
     const t=j/count;solid({x:p.x+t*dx-1.2,y:p.y+t*dy-1.2,w:2.4,h:2.4},z0+14,z0+92,'#63707a',key,'rail');
    }
   }
  });
  b.spans.forEach((a,i)=>{
   if(!a.exteriorStair||!(all||mode==='frames'||mode==='level'&&[i,i+1].includes(b.active)))return;
   const lo=base+z[i].base+2*i*split;
   OutsideStair.model(b,i,lo+split,z[i+1].base-z[i].base,items,mode==='frames');
   if(mode==='level'&&parts[i].balcony)solid(parts[i].balcony,lo+z[i].next-z[i].base-a.height-a.deck,lo+z[i].next-z[i].base,'#d7d1c4',i+'-balcony','deck');
  });
  if(all||mode==='frames'||mode==='level')parts.forEach((m,i)=>{
   if(mode==='level'&&i!==b.active)return;
   const a=b.spans[i],lo=z[i].top+base+split*(2*i+1),hi=lo+a.height;
   if(all||mode==='level')m.holes.forEach((h,j)=>{
    if(h.kit&&!BuildingStairs.fit(h,z[i+1].base-z[i].base)){
     const kit=BuildingStairs.system(h.kit);
     items.push(...kit.mesh(h,base+z[i].base+2*i*split,'U'+i+'-'+j));
    }
   });
   if(all||mode==='level')for(const opening of m.holes.filter(h=>h.stair)){
    const t=Math.min(11,opening.w/10,opening.h/10);
    const h={x:opening.x+t,y:opening.y+t,w:opening.w-2*t,h:opening.h-2*t};
    const frame=(r)=>solid(r,lo,hi+a.deck,split?'#8097ab':'#e6e2d8','rim'+i,'chassis');
    if(opening.x===m.box.x)frame({...opening,w:t});
    if(opening.y===m.box.y)frame({...opening,h:t});
    if(opening.x+opening.w===m.box.x+m.box.w)frame({...opening,x:opening.x+opening.w-t,w:t});
    if(opening.y+opening.h===m.box.y+m.box.h)frame({...opening,y:opening.y+opening.h-t,h:t});
    const z0=base+z[i].base+2*i*split,rise=z[i+1].base-z[i].base;
    const v=opening.direction?opening.direction==='y':h.h>=h.w,side=v?h.w:h.h,long=v?h.h:h.w;
    const count=opening.risers?opening.risers/2:Math.min(32,Math.ceil(rise/36)),run=long/(count+1);
    for(let j=0;j<2*count;j++){
     const k=j<count?j:2*count-1-j,t=(j+1)*rise/(2*count);
     const x=(j<count)!==(opening.turnSide==='right')?0:side*.52,y=long-(k+1)*run,w=side*.48;
     solid(v?{x:h.x+x,y:h.y+y,w,h:run}:{x:h.x+y,y:h.y+x,w:run,h:w},z0+t-4,z0+t,'#ad8760','stair'+i,'stair');
    }
    solid({x:h.x,y:h.y,w:v?side:run,h:v?run:side},z0+rise/2-4,z0+rise/2,'#af8860','stair'+i,'stair');
   }
   if(mode==='level')return;
   // The exterior fascia follows only exposed returns, never the seams between frames.
   const band=mode==='all'&&(b.exterior?.band||'#e6e2d8'),deckTop=hi+a.deck;
   const cells=band?m.parts.flatMap(s=>s.cells).concat(m.innerVoids||[]):null;
   for(const s of m.parts){
    const key=i+'-'+s.id,col=mode==='all'?(b.exterior?.band||'#e6e2d8'):view.selected===key?'#f79b4d':s.invalid?'#de5250':s.step?'#447ca9':'#8097ab';
    // A display envelope only. Perimeter returns remain continuous at a step.
    for(const r of s.cells){
     const t=Math.min(3,r.w/2,r.h/2);
     if(all&&a.deck){
       const first=items.length;
       solid(r,hi,hi+a.deck,a.deckMaterial==='fibercement'?'#c8cecf':'#d9d2c0',key,'deck');
       for(let k=first;k<items.length;k++)items[k].board=C.deckName(a)+' · '+round(a.deck*10)+' mm';
      }
     for(const axis of [0,1]){
      const start=axis?r.y:r.x,stop=start+(axis?r.h:r.w),p=axis?r.x:r.y,q=p+(axis?r.w:r.h);
      for(const u of [start,stop]){
       let intervals=[[p,q]];
       const exposed=nearby=>{
        for(const other of nearby){
         if(other===r)continue;
         const v=axis?other.y:other.x;
         if(Math.abs((u===start?v+(axis?other.h:other.w):v)-u)>.001)continue;
         const x=axis?other.x:other.y,y=x+(axis?other.w:other.h);
         intervals=intervals.flatMap(([a,b])=>[[a,Math.min(b,x)],[Math.max(a,y),b]]).filter(([a,b])=>a<b);
        }
       };
       exposed(s.cells);
       for(const [a,b] of intervals){const v=u===start?u:u-t;
        solid(axis?{x:a,y:v,w:b-a,h:t}:{x:v,y:a,w:t,h:b-a},lo,hi,col,key,'chassis')}
       if(cells){
        exposed(cells);
        const outer=u===start?u-.82:u-.18;
        for(const [a,b] of intervals)solid(axis?{x:a,y:outer,w:b-a,h:1}:{x:outer,y:a,w:1,h:b-a},lo,deckTop,band,key,'band');
       }
      }
     }
    }
   }
  });
  return {items,edges,building:{counts,frames:parts.map(p=>p.parts.length),mode},caption:label+' · Şase, katmanlar, merdiven ve korkuluklar şematik · İmalat teyitlerini Katlar bölümünde inceleyin.'};
 }
 const postKey=(s,r)=>[r.name,s.cornerRule?.sideMm||100,round(s.point.x),round(s.point.y)].join('|');
 function report(b=current()){
  const levels=b.levels,assemblies=frames(b),issues=[],rows=[],cuts=[],cost=[],connections=[],postGroups=new Map(),heights=C.heights(b);
  const warn=(where,msg,id='')=>issues.push({where,msg,id});
  const line=(where,group,name,size,unit,net,spare,qty,msg,ids=[])=>{const r={where,group,name,size,unit,net,spare,qty,msg,ids};rows.push(r);return r};
  for(const [i,l]of levels.entries())inPlan(l.plan,()=>{
   G.omegaStairs=(assemblies[i]?.holes||[]).filter(h=>h.stair);
   G.rainStack=rainStack(levels,heights,i);
   if(G.roofs.some(r=>r.type==='tek'&&r.sideGables)){
    G.shedSolids=shedSolids(levels[i+1]?.plan,assemblies[i],heights[i]);
    if(G.shedSolids.length&&RoofStudio.betopanTakeoff().shedNotch)
     warn(l.name,'Sundurma yan Betopanı üst balkon döşemesi veya direğiyle kesişiyor. Modelde bu alan düşüldü. Levha kesimi, yan bitiş sacı ve bağlantı için birleşim detayı bekleniyor.','Sundurma yan alın');
   }
   if(G.roofs.some(z=>z.type==='bay'&&z.planVerandaBeams?.length))warn(l.name,'Cumba çatısı veranda kiriş kotunu belirlemez. Kat üst kotu kullanıldı. Veranda kirişinin mesnedini kontrol edin.','Veranda kirişi');
   if(G.roofs.filter(z=>z.type==='besik').length>1&&RoofStudio.model().gableReturns?.length)
    warn(l.name,'Alt beşik sacı ve mahyası ana alın duvarına kadar modellenir. Alın kaplaması, aşık ucu, birleşim sacı ve net kesim için detay teyidi gerekir.','Paralel beşik');
   for(const r of window.CompoundGable?.verandaLevels(G)||[])warn(l.name,CompoundGable.verandaText(r)+' · Döşemeden ölçülür. Flanş ve net kesim teyit bekler.',r.z.name);
    if(G.roofs.some(z=>z.compound?.version===4)){
     const t=G.roofs[0].compound.t;
     warn(l.name,'Gövde '+Math.round(t.span*10)+' mm. Ön kirişe yatay uzantı '+Math.round(t.tail*10)+' mm. Ek başlıklar, yavrular ve dere bağlantısı için atölye teyidi gerekir.','Karga burnu');
    }
    for(const z of G.roofs.filter(z=>z.porch))warn(l.name,z.porch.type==='return'?'Köşe dönüşlü sundurma. Örtü ve eğimler modellenmiştir. Taşıyıcılar, balkon kenarı, mesnetler ve kesim teyit bekler.':'Dışa eğimli sundurma. Aks açıklığı kesim boyu değildir. Alt U duvar dış yüzünde biter. Ara katta 1 cm kaplama payı ayrılır. Direk, kiriş ve duvar bağlantısını teyit edin.',z.name);
    if(G.roofs.some(z=>z.porch?.type==='return'))warn(l.name,'Ön sundurma taşıyıcıları makas toplamına dahil değildir. Üst balkon veya kat yüksekliği değişirse yeni kiriş kotunu kontrol edin.','Balkon çevresi');
    if(G.roofs.some(z=>z.autoBay&&z.h<G.opt.h))warn(l.name,'Cumba tavanında kot farkı var. Bu sınıra gelen 60 mm omega ve Mini H hatları ayrı kotlarda gösterilir. Tek hat toplamını kesim boyu olarak kullanmayın. Parçaları, düşey dönüşü ve eklerini ayrı teyit edin.','Cumba örtüsü');
    if(G.roofs.some(z=>z.compound?.version===3))warn(l.name,'Kısa aşıklar baş makas aksına uzanır. Dönüş başlığı, U profil ve alın levhası kesişimlerinde yuva ve uç kesimi onay bekler.','Kademeli beşik');
    if(l.rail)warn(l.name,'Balkon korkuluğu sunum amaçlı. Malzeme ve bağlantı hesabı bekliyor.');
   if(i<levels.length-1&&G.roofs.length&&+G.opt.roofBlanketLayers)warn(l.name,'Alt çatının şilte hesabını doğrulayın. Paketler bu katın brüt alanından gelir.');
   if(!G.segs.length)warn(l.name,'Kat planı boş.');
   if(l.panel==='Belirlenmedi')warn(l.name,'Duvar pano sistemi seçilmeli.');
   if(i===levels.length-1&&!G.roofs.length)warn(l.name,'Üst çatı henüz çizilmedi.');
   if(+l.plan.ky!==+l.plan.opt.h)warn(l.name,'Pano ve kat yüksekliği farklı. Kesiti doğrulayın.');
   for(const x of PlanProject.analyze(l.plan))if(x.level==='error')warn(l.name,x.message,x.id);
   G.reviewRoofOffset=levels.slice(0,i).reduce((n,l)=>n+(l.plan.roofs?.length||0),0);
   const data=LoadingList.calculate(),stock=[];
   for(const text of data.jobIssues||[])warn(l.name,text);
   for(const o of data.orphan||[])warn(l.name,'Eşleşmeyen manuel satır. '+(o.name||o.key||''));
   for(const r of data.rows){
    const sh=LoadingCore.shipment(r),refs=r.sources||[],panel=r.group==='Panel';
    const support=i<levels.length-1&&(refs.some(s=>s.hRule)||/saçak omegası|baş makas omegası|baş makas Z sacı/i.test(r.name));
    const note=support?'Ara kat mesnet ve makas teyidi':r.stale?'Ölçü değişti':r.status||'Kontrol';
    if(refs.some(s=>s.omegaSpan?.edgeRisk||s.omegaSpan?.stairTrim))warn(l.name,r.warning,r.size);
    const openingRule=refs[0]?.openPanelRule;
    if(openingRule&&r.warning&&refs.some(s=>s.openPanelRule?.check))warn(l.name,r.warning,r.size);
    const item=line(l.name,r.group,(panel&&!openingRule&&!refs[0]?.fill?l.panel+' · ':'')+r.name,r.size,r.unit,r.calculated??null,sh.spare??null,
     r.stale||support||panel&&l.panel==='Belirlenmedi'&&!refs[0]?.openPanelRule?null:r.qty??null,note,refs.map(s=>l.id+'/'+s.id));
    if(r.placement)item.msg+=' · '+r.frameNote;
    if(r.inPanel){item.inPanel=true;item.fillRate=r.fillRate;}
    if(r.packing||r.warning||r.stale)item.preparation={stock:r.packing?sh.base:null,warning:r.warning,stale:r.stale};
    if(r.warning?.startsWith('Karga burnu · stok')||r.warning?.startsWith('Sundurma · stok')||refs.some(s=>s.frame?.layoutOnly))warn(l.name,r.warning||'Makas yerleşimi teyit bekliyor.',r.size);
    if(item.qty==null&&!r.buyer&&!r.jobCost)warn(l.name,r.name+' · '+note,r.size);
    // Match the current floor's preliminary truss cost, without releasing any shipment.
    if(item.qty!=null||r.jobCost||r.placement||refs.some(s=>s.hRule?.custom||s.jobShell||s.jobFinish||s.ventDraft))stock.push({...r});
    for(const s of refs)if(s.point&&(s.postRule||s.cornerRule)){
     const key=postKey(s,r);
     if(!postGroups.has(key))postGroups.set(key,[]);
     postGroups.get(key).push({i,item,s,raw:r,profile:s.cornerRule?.sideMm||100});
    }
   }
   for(const s of LoadingList.items().filter(x=>x.group==='Panel'))cuts.push({where:l.name,id:l.id+'/'+s.source.id,name:s.name,size:s.size,note:l.panel});
   const fc=FactoryCost.calculate(G.opt.factory||{},stock,Joinery.calculate({}).rows);
   for(const x of fc.rows)cost.push({where:l.name,name:x.label,size:x.size,qty:x.qty,unit:x.unit,total:x.total??null,note:[x.missing?.join(', '),x.note].filter(Boolean).join(' · ')});
  });
  const used=new Set(),found=new Set();
  for(const [key,list] of postGroups){
   if(new Set(list.map(v=>v.i)).size<2)continue;
   const p=list[0].s.point,tag=list[0].item.name+' · '+p.x+', '+p.y+' cm';
   for(const a of list)for(const z of list)if(a.i<z.i){
    const run=list.filter(t=>t.i>=a.i&&t.i<=z.i);
    if(run.length!==z.i-a.i+1||new Set(run.map(t=>t.i)).size!==run.length)continue;
    const record=b.posts.find(t=>t.key===key&&t.a===a.i&&t.b===z.i&&JSON.stringify(t.approval)===JSON.stringify(C.signature(b,a.i,z.i)));
    connections.push({key,a:a.i,b:z.i,tag,record,run});
    if(record){
     found.add(record);
     if(run.some(t=>used.has(t)||t.item.qty==null||t.item.qty<=0||t.item.qty!==t.item.net)){warn('Ortak','Çakışan veya elle değiştirilmiş direk. '+tag);continue}
     for(const t of run){used.add(t);t.item.qty--;t.item.net--;t.item.ids=t.item.ids.filter(id=>id!==levels[t.i].id+'/'+t.s.id)}
     line('Ortak','Metal','Sürekli '+a.item.name.toLocaleLowerCase('tr'),a.profile+' × '+a.profile+' × '+record.mm+' mm','adet',1,0,1,levels[a.i].name+' → '+levels[z.i].name+' · '+tag,[key]);
    }
   }
   if(list.some(t=>!used.has(t)))warn('Ortak','Aynı aksta ayrı sayıldı. Sürekliliği doğrulayın.',tag);
  }
  for(const r of b.posts)if(!found.has(r))warn('Ortak','Eski direk eşleşmesi devre dışı.',r.key);
  assemblies.forEach((m,i)=>{
   const a=b.spans[i],where=name(i),checks=C.supports(b,i,m);
   m.checks=checks;
   if(a.exteriorStair){
    const s=a.exteriorStair,note='Ön yerleşim · imalat ölçüleri, bağlantılar ve mesnetler teyit bekliyor';
    warn(where,note,'Dış merdiven ve balkon');
    const flight=line(where,'Dış merdiven','Basamak',s.width+' × '+s.tread+' cm','adet',s.count,0,null,note);
    const landing=line(where,'Dış merdiven','Sahanlık yüzeyi',s.width+' × '+s.landing+' cm','adet',1,0,null,'Yüzey temsili · kaplama detayı teyit bekliyor');
    const {point,run}=OutsideStair.frame(s);
    flight.position=point(-s.width/2,-run/2);landing.position=point(-s.width/2,s.landing/2);
    for(const row of [flight,landing])row.span=i;
    const profiles=OutsideStair.landingParts(s,heights[i].next-heights[i].base);
    const profileNote='Model boyu · et kalınlığı, birleşim ve net kesim teyidi gerekli';
    for(const key of new Set(profiles.map(p=>p.key))){
     const parts=profiles.filter(p=>p.key===key),p=parts[0];
     const size=OutsideStair.section+' · '+p.mm.toLocaleString('tr-TR',{useGrouping:false})+' mm';
     const ids=parts.map(t=>levels[i+1].id+'/outside/'+t.id);
     const profile=line(where,'Dış merdiven',p.title,size,'adet',parts.length,0,null,profileNote,ids);
     profile.span=i;profile.position=point((p.x+p.X)/2,(p.y+p.Y)/2);
     for(const id of ids)cuts.push({where,id,name:p.title,size,note:profileNote});
    }
   }
   a.holes.forEach((h,j)=>{
    if(!h.kit)return;
    const id='U'+(i+1)+'-'+(j+1),position=where+' / '+h.name;
    const issue=BuildingStairs.fit(h,heights[i].next-heights[i].base);
    if(issue||!m.holes[j]){warn(position,issue||'Merdiven döşemeye yerleşmiyor.',id);return}
    const {lines,checks}=BuildingStairs.system(h.kit).records();
    for(const msg of checks)warn(position,msg,id);
    for(const r of lines){
     const source=id+'/'+r.key;
     line(position,'Merdiven korkuluğu',r.title,r.size,'adet',r.qty,null,null,r.note,[source]);
     cuts.push({where:position,id:source,name:r.title,size:r.size,note:r.note});
    }
   });
   for(const h of m.holes.filter(h=>h.stair))warn(where,'Merdiven örnek gösterimdir. Rıht, yön, sahanlık ve malzeme teyidi gerekli.',h.name);
   for(const msg of m.issues)warn(where,msg);
   for(const x of checks)warn(where,x.info,x.id);
   const ok=!m.issues.length&&!checks.length;
   for(const p of m.parts){
    const w=p.shopWidthMm,h=p.shopLengthMm,ready=!!(w&&h&&(!p.step||p.cut?.note));
    const note=p.invalid?'Geçersiz şerit':!w&&!h?'Net en ve boy bekliyor':!w?'Net en bekliyor':!h?'Net boy bekliyor':
     !ready?'Kademe imalat detayı bekleniyor':ok?'Ölçü belirlendi':'Montaj kontrolü';
    const shop=w&&h?'İmalat '+w+' × '+h+' mm':w?'İmalat eni '+w+' mm':h?'İmalat boyu '+h+' mm':'';
    const size=(shop?shop+' · ':'')+'Yerleşim '+p.w+' × '+p.h+' cm';
    const id=a.from+'/'+a.to+'/'+p.id;
    const chassis=line(where,'Şase',p.name+' şase',size+' · '+a.height+' cm','adet',1,0,ok&&ready?1:null,note,[id]);
    const c=p.cells[0];chassis.position={x:c.x+c.w/2,y:c.y+c.h/2};chassis.span=i;chassis.partCode=p.id;
    cuts.push({where,id,name:p.name+' şase',size,note:note+' · '+(p.cut?.note||'')+' · '+JSON.stringify(p.profile)});
   }
   if(m.bandLength){
    const edge=line(where,'Cephe','Ara kat çevre Betopanı',round(m.bandLength/100)+' m × '+round(a.height+a.deck)+' cm','m²',round(m.bandLength*(a.height+a.deck)/10000),0,null,'Bina tamamlandıktan sonra · ekler ve kesim teyidi');
    edge.span=i;
   }
   if(m.area>0)for(const [item,h] of [['Zemin '+C.deckName(a),a.deck],['Ara kat taş yünü',a.insulation]])if(h>0){
    const isWool=item==='Ara kat taş yünü',area=isWool?m.internalArea:m.area;
    if(!area)continue;
    const row=line(where,'Katman',item,isWool?h+' cm':round(h*10)+' mm','m²',area,0,null,isWool?'Kapalı döşeme alanı · açık balkon hariç · fire ve stok teyidi':'Net alan · stok ve fire teyidi');
    row.span=i;
    if(isWool){
     const rate=a.woolRate;
     cost.push({where,name:item,size:row.size,qty:area,unit:'m²',total:rate==null?null:Math.round(area*rate*100)/100,
      note:rate==null?'Birim fiyat bekliyor':rate.toLocaleString('tr-TR')+' TL/m² · doğrudan malzeme bedeli'});
    }
   }
  });
  const groups=new Map();
  for(const r of rows){
   if(!r.net&&r.qty===0)continue;
   const key=JSON.stringify([r.group,r.name,r.size,r.unit,r.group==='Şase'?r.ids[0]:'']);
   if(!groups.has(key))groups.set(key,{...r,where:'Bina',ids:[],net:0,spare:0,qty:0,origins:[]});
   const t=groups.get(key);
   for(const k of ['net','spare','qty'])t[k]=t[k]==null||r[k]==null?null:r.inPanel?Math.round((t[k]+r[k])*1e6)/1e6:round(t[k]+r[k]);
   t.ids.push(...r.ids);t.origins.push(r.where);t.msg=[...new Set(t.origins)].join(' · ')+(r.inPanel?' · Pano içinde':'')+(r.group==='Alıcı'?' · Alıcıya ait':r.group==='Saha işi'?' · Hizmet':t.qty==null?' · Kontrol':'');
  }
  if(b.posts.length){cost.length=0;warn('Maliyet','Sürekli direklerin fiyat ve işçilik reçetesi eksik. Kat maliyetleri birleştirilmedi.')}
  return {b,assemblies,heights,issues,connections,rows,totals:[...groups.values()],cuts,cost};
 }
 function book(data){
  const table=(title,head,rows,widths)=>({title,widths,table:[[data.b.levels[0].plan.projectName+' · '+title],['Ön çalışma · Teyit bekleyenler sevke dahil edilmedi'],['Kat sistemi · cm, imalat ölçüleri mm · Parça kimlikleri kat bazında'],head,...rows.map(r=>r.map(v=>v??''))]});
  const lines=(title,rows)=>table(title,['Bölüm','Grup','Malzeme','Ölçü','Birim','Hesap','Yedek','Sevk','Durum','Kaynak'],rows.map(r=>[r.where,r.group,r.name,r.size,r.unit,r.net,r.spare,r.inPanel?'Pano içinde':r.qty,(/^(Sundurma · stok|Karga burnu · stok|Atölye detayı |Ön makas |İkinci eğim )/.test(r.preparation?.warning||''))?r.msg+' · '+r.preparation.warning:r.msg,r.ids.join(' · ')]),[19,17,33,41,10,11,10,11,38,54]);
  return [lines('Bina toplamı',data.totals),lines('Kat ve montaj',data.rows),
   table('İmalat kontrolü',['Bölüm','Kimlik','Ürün','Ölçü','Sistem ve profil'],data.cuts.map(x=>[x.where,x.id,x.name,x.size,x.note]),[20,46,28,45,60]),
   table('Kontrol',['Bölüm','İnceleme','Konum'],data.issues.map(x=>[x.where,x.msg,x.id]),[21,73,44]),
   table('Kısmi maliyet',['Kat','Kalem','Ölçü','Miktar','Birim','TL','Eksik girdi veya not'],data.cost.map(x=>[x.where,x.name,x.size,x.qty,x.unit,x.total,x.note]),[22,32,43,12,11,15,58])];
 }
 return {current,transaction,activate,inPlan,underlay,snap,frames,compose,report,book,view,activeShedSolids,sceneKey:()=>[view.mode,view.selected,window.BuildingAssembly?.state]};
})();
