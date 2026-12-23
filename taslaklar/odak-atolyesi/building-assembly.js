/* Inspection geometry for the building editor. cm. No quantities or approvals are set here. */
window.BuildingAssembly=(()=>{
 const modes=[['layers','Katmanları ayır'],['seated','Duvar üstünde şase'],['stack','Katlar birlikte · çatısız']];
 const labels=Object.fromEntries([...modes,['frames','Galvaniz şaseler']]);
 const state={gap:100,deck:true,insulation:true,chassis:true,ceiling:true};
 const accepts=m=>Object.hasOwn(labels,m);
 const round=n=>Math.round(n*1e4)/1e4;
 // Keep each change in the opening outline on a cassette boundary for unmeasured layouts.
 function widths(a){
  const horiz=a.dir==='x',start=horiz?'y':'x',len=horiz?'h':'w',pitch=a.stock;
  if(!a.box||!Number.isFinite(pitch)||pitch<30)throw Error('Döşeme ölçüsü ve stok eni gerekli.');
  const xs=[...new Set([0,a.box[len],...a.holes.flatMap(h=>[h[start],round(h[start]+h[len])])])].sort((a,b)=>a-b);
  const out=[];
  for(let j=1;j<xs.length;j++){
   let w=round(xs[j]-xs[j-1]);
   while(w>pitch+.001){
    if(out.length>=500)throw Error('Şase adedi sınırı aşıldı.');
    // Balance the final pair if one end would be less than half a module.
    const s=w<1.5*pitch?round(w/2):pitch;
    out.push(s);w=round(w-s);
   }
   if(w>.001)out.push(w);
  }
  return out;
 }
 // Scan across the length. Two legs of one stepped cassette keep a single ID.
 function strips(a,s){
  const horiz=a.dir==='x',rects=s.cells.map(c=>horiz?{x:c.y,y:c.x,w:c.h,h:c.w}:c);
  const ys=[...new Set(rects.flatMap(r=>[r.y,round(r.y+r.h)]))].sort((a,b)=>a-b);
  const fs=[];
  for(let j=1;j<ys.length;j++){
   const y=ys[j-1],mid=(ys[j]+y)/2;
   const spans=rects.filter(r=>r.y<mid&&r.y+r.h>mid).sort((a,b)=>a.x-b.x);
   let f;
   for(const r of spans){
    if(f&&Math.abs(f.x+f.width-r.x)<.001)f.width+=r.w;
    else{f={x:r.x,y,width:r.w,length:round(ys[j]-y),direction:a.dir};fs.push(f)}
   }
  }
  return fs;
 }
 function endRails(f,fs,top){
  let intervals=[[f.x,f.x+f.width]];
  for(const g of fs){
   if(g===f||Math.abs(top?g.y+g.length-f.y:g.y-f.y-f.length)>.001)continue;
   // At an aligned step, carry the wider end rail all the way between its
   // side members. The narrow leg terminates against it without a second rail.
   const left=g.x-f.x,right=f.x+f.width-g.x-g.width;
   if(g.width<f.width-.001&&left>=-.001&&right>=-.001&&Math.min(left,right)<.001)continue;
   intervals=intervals.flatMap(([x,end])=>[[x,Math.min(end,g.x)],[Math.max(x,g.x+g.width),end]]).filter(([x,end])=>end-x>.001);
  }
  return intervals;
 }
 const lift=(s,z)=>z?{...s,poly:s.poly.map(p=>({...p,z:p.z+z}))}:s;
 function assembly(a,m,plan,base,i,view,v=state){
  const items=[],mode=view.mode,only=mode==='frames'||mode==='seated',gap=mode==='layers'?v.gap:0;
  const lower={nodes:plan.n,segs:plan.s},ref=FRAME_REFERENCE.members;
  const fallback=[],infill=a.insulation;
  for(const s of m.parts){
   const key=i+'-'+s.id,selected=key===view.selected,fs=strips(a,s);
   const width=s.shopWidthMm??s.stock;
   const inset=width==null?0:Math.max(0,(s.w-width/10)/2);
   const start=Math.min(...fs.map(f=>f.x))+inset,end=start+s.w-2*inset;
   // Apply the width allowance at the two outside edges only. The inner
   // return remains on the original opening coordinate.
   // Centre the steel within the placement length for display only. Clip the
   // two outer ends, keeping internal shoulders and the deck on their axes.
   const trim=s.shopLengthMm==null?0:Math.max(0,(s.h-s.shopLengthMm/10)/2);
   const first=Math.min(...fs.map(f=>f.y))+trim,last=first+s.h-2*trim;
   const members=fs.map(f=>{
    const x=Math.max(f.x,start),y=Math.max(f.y,first);
    return {...f,id:key,x,y,width:Math.min(f.x+f.width,end)-x,length:Math.min(f.y+f.length,last)-y};
   });
   const exact=a.height===20&&!s.invalid&&members.every(f=>f.width>ref.left.extent[0]+ref.right.extent[0]&&f.length>18.1);
   if(!exact)fallback.push(key);
   for(const [j,f] of fs.entries()){
    const member=members[j];
    const solid=(r,z,h,color,kind)=>{
     if(h<=0||r.x1<=r.x0||r.y1<=r.y0)return;
     const p=[[r.x0,r.y0],[r.x1,r.y0],[r.x1,r.y1],[r.x0,r.y1]].map(([x,y])=>DraftFrames.world(f,x,y,z)),q=p.map(t=>({...t,z:z+h}));
     const face=poly=>items.push({poly,kind,partId:key,layerId:kind,color});
     face(q);face(p.slice().reverse());for(let k=0;k<4;k++){const n=(k+1)%4;face([p[k],p[n],q[n],q[k]])}
    };
    if(exact&&(only||v.chassis)){
     const head=endRails(member,members,true),tail=endRails(member,members,false),z=base+1.05*gap;
     const push=t=>items.push({...t,layerId:'chassis',color:selected?'#32ad8d':t.member==='cross'?'#93a9b9':'#748fa2'});
     for(const t of DraftFrames.mesh(member,z,selected)){
      if(t.member==='head'&&fs.length>1||t.member==='tail'&&fs.length>1)continue;
      push(t);
     }
     if(fs.length>1)for(const [side,ends] of [['head',head],['tail',tail]])for(const [x,end] of ends){
      const start=x+ref.left.extent[0],w=end-x-ref.left.extent[0]-ref.right.extent[0],r=ref[side];
      if(w<=0)continue;
      const verts=r.vertices;
      for(let k=0;k<verts.length;k+=9){
       const poly=[0,3,6].map(d=>DraftFrames.world(member,start-member.x+verts[k+d]*w/r.extent[0],(side==='head'?0:member.length-r.extent[1])+verts[k+d+1],z+Math.min(20,r.z+verts[k+d+2])));
       push({kind:'chassis',partId:key,member:side,poly});
      }
     }
    }
    if(only)continue;
    if(v.deck&&a.deck>0)solid({x0:0,x1:f.width,y0:0,y1:f.length},base+a.height+gap*2.35,a.deck,a.deckMaterial==='fibercement'?'#c8cecf':'#d9d2c0','deck');
    if(v.insulation&&infill>0&&!s.invalid)for(const r of DraftFloorLayers.cavities(member)){
     const limits=f.direction==='y'?{u:m.box.x,w:m.box.w,v:m.box.y,h:m.box.h}:{u:m.box.y,w:m.box.h,v:m.box.x,h:m.box.w};
     solid({x0:Math.max(r.x0+member.x,limits.u)-f.x,x1:Math.min(r.x1+member.x,limits.u+limits.w)-f.x,
      y0:Math.max(r.y0+member.y,limits.v)-f.y,y1:Math.min(r.y1+member.y,limits.v+limits.h)-f.y},
      base+(a.height-infill)/2+gap*1.7,infill,'#c2c983','insulation');
    }
    if(v.ceiling)for(const r of DraftFloorLayers.ceilingRects(f,lower)){
     for(let x=r.x0;x<r.x1;x+=60)for(let y=r.y0;y<r.y1;y+=120)
      solid({x0:x,x1:Math.min(x+59.75,r.x1),y0:y,y1:Math.min(y+119.75,r.y1)},base+gap*.4-1.25,1.25,'#e6e7df','ceiling');
    }
   }
  }
  return {items,fallback};
 }
 function compose(b,view,original){
  const mode=view.mode,steel=mode==='frames',gap=mode==='layers'?state.gap:0;
  const source=original(steel?'frames':'all'),base=b.levels[0].plan.foundation?.height||0,z=BuildingCore.heights(b);
  const items=[],walls=new Set(['wallPanel','wallJoint','opening','steelDoorSTL','doorSTL','windowSTL','post','rail']),fallback=[];
  for(const s of source.items){
   if(steel){if(s.kind==='outsideLanding')items.push(s);continue}
   if(s.kind?.startsWith('outside')){
    const i=b.levels.findIndex(l=>l.id===s.storey)-1;
    if(mode==='stack'||mode==='layers'){
     if(s.kind==='outsideLanding'&&!state.chassis||s.kind==='outsideSurface'&&!state.deck)continue;
     const platform=['outsideGuard','outsideLanding','outsideSurface'].includes(s.kind);
     items.push(lift(s,(i*3+(platform?2.35:0))*gap));
    }
    continue;
   }
   if(s.kind==='stair'&&mode==='stack'){items.push(s);continue}
   if(!walls.has(s.kind)&&!s.kind?.startsWith('foundation'))continue;
   const i=b.levels.findIndex(l=>l.id===s.storey||s.partId?.startsWith(l.id+'/'));
   if(i<0||mode==='seated'&&i!==0)continue;
   items.push(lift(s,i*3*gap));
  }
  b.spans.forEach((a,i)=>{
   if(mode==='seated'&&i)return;
   const m=BuildingCore.layout(a,b.levels[i+1].plan);
   const result=assembly(a,m,b.levels[i].plan,base+z[i].top+3*i*gap,i,view);
   for(const t of result.items)items.push(t);
   fallback.push(...result.fallback);
   if((steel||mode==='seated'||state.chassis)&&result.fallback.length)for(const t of source.items)
    if(t.kind==='chassis'&&result.fallback.includes(t.partId))items.push(lift(t,(3*i+1.05)*gap));
  });
  const included=b.spans.some(a=>a.insulation>0);
  const note=mode==='layers'||mode==='stack'?' · Alt tavan temsili'+(included?'':' · Ara kat taş yünü seçilmedi'):'';
  return {items,edges:[],building:{...source.building,mode},caption:labels[mode]+' · '+source.building.frames.slice(0,mode==='seated'?1:undefined).join(' + ')+' şase · Travers dağılımı ve birleşimler temsili'+note+(fallback.length?' · '+fallback.length+' özel kesit yalnız sınırla gösterildi.':'')};
 }
 function mount(){
  const el=document.createElement('div');
  el.id='bLayers';el.hidden=true;
  el.innerHTML=DraftFloorLayers.definitions.map(d=>'<label><input type="checkbox" checked data-layer="'+d.id+'"><i style="background:'+d.color+'"></i>'+(d.id==='insulation'?'Taş yünü':d.name)+'</label>').join('')+'<label>Aralık <input type="range" min="0" max="180" step="5" value="100" aria-label="Görsel katman aralığı"></label>';
  document.getElementById('roofStage').append(el);
  el.addEventListener('change',e=>{
   const id=e.target.dataset.layer;
   if(id)state[id]=e.target.checked;else state.gap=+e.target.value;
   RoofStudio.repaint();
  });
  return el;
 }
 function show(mode){
  const el=document.getElementById('bLayers')||mount();
  el.hidden=mode!=='layers'&&mode!=='stack';
  el.lastElementChild.hidden=mode!=='layers';
  const wool=el.querySelector('[data-layer="insulation"]');
  wool.closest('label').hidden=!G.building?.spans?.some(a=>a.insulation>0);
  wool.title='Seçili taş yününü göster veya gizle. Proje seçimi için Katlar → Ara kat şasesi.';
 }
 function camera(mode){
  show(mode);
  if(accepts(mode))RoofStudio.setCamera({yaw:G.building?.spans.some(a=>a.exteriorStair)?-32:33,pitch:mode==='frames'?52:mode==='seated'?39:26,zoom:1,panX:0,panY:0,projection:'parallel'});
  else if(mode==='all'&&G.building?.exterior)document.getElementById('bFacade').click();
  else RoofStudio.repaint();
 }
 // Explicit import for a new span. Manual boundaries and confirmed cuts are never overwritten.
 function footprint(plan,a){
  if(a.box||a.holes.length||a.cuts.length||a.widths.length||a.confirmed||a.stock!==125||a.height!==20)
   throw Error('Plan izini yalnız boş, 125 × 20 cm bir yerleşime aktarın.');
  const nodes=new Map(plan.n.map(p=>[p.id,p])),rooms=plan.r.map(r=>({...r,points:r.nodeIds.map(n=>nodes.get(n))}));
  if(!rooms.length||rooms.some(r=>r.points.length<3||r.points.some(p=>!p))||plan.s.some(s=>{
   const p=nodes.get(s.n1),q=nodes.get(s.n2);return !p||!q||p.x!==q.x&&p.y!==q.y;
  }))throw Error('Kapalı, dik açılı üst kat planı gerekli.');
  const fs=DraftFrames.layout({nodes:plan.n,segs:plan.s,rooms},a.dir);
  if(!fs.length||fs.length>500||fs.some(f=>f.invalid))throw Error('Oturumda geçersiz veya çok dar parça var. Sınırları elle girin.');
  const xy=(x,y,w,h)=>a.dir==='x'?{x:y,y:x,w:h,h:w}:{x,y,w,h};
  const X=Math.min(...fs.map(f=>f.x)),Y=Math.min(...fs.map(f=>f.y)),end=Math.max(...fs.map(f=>f.y+f.length));
  const starts=[...new Set(fs.map(f=>f.x))].sort((a,b)=>a-b),widths=[],holes=[];
  for(const x of starts){
   const runs=fs.filter(f=>f.x===x).sort((a,b)=>a.y-b.y),w=runs[0].width;let y=Y;
   widths.push(w);
   for(const r of [...runs,{y:end,length:0}]){
    if(r.y>y+.001){
     const old=holes.find(h=>h.y===y-Y&&h.h===r.y-y&&Math.abs(h.x+h.w-(x-X))<.001);
     if(old)old.w=round(old.w+w);else holes.push({x:x-X,y:y-Y,w,h:r.y-y});
    }
    y=r.y+r.length;
   }
  }
  if(holes.length>24)throw Error('Çok fazla girinti. Sınırı elle çizin.');
  const next={...a,pitch:125,widths,box:xy(X,Y,round(widths.reduce((s,w)=>s+w,0)),round(end-Y)),holes:holes.map((h,i)=>({...xy(h.x,h.y,h.w,h.h),name:'Plan girintisi '+(i+1)}))};
  const result=BuildingCore.layout(next,plan);
  if(result.parts.length!==fs.length||Math.abs(fs.reduce((s,f)=>s+f.length*f.width/10000,0)-result.area)>.001)
   throw Error('Döşeme sınırlarını elle kontrol edin.');
  return next;
 }
 function populate(b,source,mode){
  // The closed building uses the same members. Preserve exterior fascia, stair trims and actual roof details.
  if(mode!=='all'&&mode!=='split')return source;
  const z=BuildingCore.heights(b),base=b.levels[0].plan.foundation?.height||0;
  const replace=new Set(),added=[];
  b.spans.forEach((a,i)=>{
   const m=BuildingCore.layout(a,b.levels[i+1].plan);
   const out=assembly(a,m,b.levels[i].plan,base+z[i].top+(mode==='split'?(2*i+1)*180:0),i,{mode:'stack'},{chassis:true,insulation:true,ceiling:false,deck:false});
   for(const t of out.items){added.push(t);if(t.kind==='chassis')replace.add(t.partId)}
  });
  source.items=source.items.filter(s=>s.kind!=='chassis'||!replace.has(s.partId)).concat(added);
  return source;
 }
 return {accepts,compose,assembly,modes,state,widths,show,camera,footprint,populate};
})();
