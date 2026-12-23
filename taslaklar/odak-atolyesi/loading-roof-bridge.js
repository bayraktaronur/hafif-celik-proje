/* Projection only: consume the existing roof calculations without adding a recipe. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LoadingRoofBridge=api;})(globalThis,function(){
 'use strict';
 const number=n=>Math.round(n*1000)/1000;
 // Physical ridge lines, in mm. Topology splits are not separate stock orders.
 function ridgeStock(edges,stockMm=2800,lapMm=200){
  if(!(stockMm>lapMm&&lapMm>=0))throw Error('Geçersiz mahya stok/bindirme boyu');
  const lines=[];
  for(const e of edges){
   const a=['x','y','z'].map(k=>e.p?.[k]*10),b=['x','y','z'].map(k=>e.q?.[k]*10);
   if(![...a,...b].every(Number.isFinite))return null;
   const v=b.map((x,i)=>x-a[i]),length=Math.hypot(...v);if(length<.001)continue;
   const u=v.map(x=>x/length);let line=lines.find(l=>{
    const dot=u.reduce((s,x,i)=>s+x*l.u[i],0),w=a.map((x,i)=>x-l.o[i]),t=w.reduce((s,x,i)=>s+x*l.u[i],0);
    return Math.abs(Math.abs(dot)-1)<1e-8&&Math.hypot(...w.map((x,i)=>x-t*l.u[i]))<.01;
   });
   if(!line){line={o:a,u,intervals:[]};lines.push(line);}
   const ts=[a,b].map(p=>p.reduce((s,x,i)=>s+(x-line.o[i])*line.u[i],0));
   line.intervals.push({lo:Math.min(...ts),hi:Math.max(...ts),zones:[e.zoneId]});
  }
  const runs=[];
  for(const l of lines){const merged=[];
   for(const r of l.intervals.sort((a,b)=>a.lo-b.lo)){const last=merged.at(-1);
    if(last&&r.lo<=last.hi+.01){last.hi=Math.max(last.hi,r.hi);last.zones.push(...r.zones);}else merged.push({...r});
   }
   for(const r of merged){const lengthMm=r.hi-r.lo,qty=Math.max(1,Math.ceil((lengthMm-lapMm-1e-7)/(stockMm-lapMm)));
    runs.push({lengthMm,qty,zoneIds:[...new Set(r.zones)].sort(),p:l.o.map((x,i)=>x+r.lo*l.u[i]),q:l.o.map((x,i)=>x+r.hi*l.u[i])});
   }
  }
  return {rule:'ridge2800-lap200-v1',stockMm,lapMm,spare:0,runs,qty:runs.reduce((s,r)=>s+r.qty,0),netMm:runs.reduce((s,r)=>s+r.lengthMm,0)};
 }
 // Use the physical straight ridge. The extra eave length in the unfolded
 // sheet layout does not extend it. Allow a small shortfall once per run.
 function osbRidgeStock(model){
  const zones=new Set((model.layerTotals||[]).filter(l=>l.layer==='osb'&&l.pieces>0).map(l=>l.zoneId));
  if(!zones.size)return null;
  const stockMm=2500,shortLimitMm=75,groups=new Map(),runs=[];
  for(const e of model.edges||[]){
   if(e.noRidgeCap||e.type!=='ridge'||!zones.has(e.zoneId))continue;
   const key=e.group??'';
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(e);
  }
  for(const edges of groups.values()){
   const geometry=ridgeStock(edges,stockMm,0);
   if(!geometry)return null;
   for(const r of geometry.runs){
    const lengthMm=number(r.lengthMm);
    const qty=Math.max(1,Math.ceil((lengthMm-shortLimitMm)/stockMm));
    runs.push({...r,lengthMm,qty,shortMm:number(Math.max(0,lengthMm-qty*stockMm))});
   }
  }
  if(!runs.length)return null;
  runs.sort((a,b)=>b.lengthMm-a.lengthMm);
  runs.forEach((r,i)=>{r.label=i<26?String.fromCharCode(65+i):String(i+1)});
  return {rule:'osb-ridge-v1',stockMm,shortLimitMm,lapMm:0,spare:0,runs,
   qty:runs.reduce((n,r)=>n+r.qty,0),netMm:number(runs.reduce((n,r)=>n+r.lengthMm,0))};
 }
 function osbRidgeText(stock){
  const mm=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:3});
  return stock.runs.map(r=>r.label+' · '+mm(r.lengthMm)+' mm → '+r.qty+' boy'+
   (r.shortMm?' ('+mm(r.shortMm)+' mm kısa)':'')).join(' / ')+
   '. Her sürekli hatta en fazla '+stock.shortLimitMm+' mm kısalık. Bindirme ve yedek eklenmedi.';
 }
 function membraneText(order){
  const fmt=v=>v.toLocaleString('tr-TR',{maximumFractionDigits:3});
  return (order.basis==='osb'?'Net OSB ':'Net çatı ')+fmt(order.netArea)+' m² + %'+fmt(order.fire)+
   ' fire → '+fmt(order.requiredArea)+' m² · '+order.quantity+' rulo × '+fmt(order.rollArea)+' m² = '+
   fmt(order.purchaseArea)+' m².'+(order.zones.length>1?' Aynı ölçüdeki rulolar bölümler arasında ortak kullanılır.':'')+
   (order.review?' Sevk için teyit gerekli.':'');
 }
 // The visible upper crease can change pitch at the main ridge. B follows
 // the lower roof at the foot of the riser. Never substitute the upper edge.
 function specialRidgeEdges(model,zoneId){
  const result=[];
  for(const e of model.edges||[]){
   if(e.noRidgeCap||e.type!=='step'||(zoneId!=null&&e.zoneId!==zoneId))continue;
   const h=e.stepBase;
   if(!Array.isArray(h)||h.length!==2||![...h,e.p?.x,e.p?.y,e.p?.z,e.q?.x,e.q?.y,e.q?.z].every(Number.isFinite))continue;
   const a=e.p.z-h[0],b=e.q.z-h[1];
   if(Math.min(a,b)<-1e-6||Math.max(a,b)<=1e-6||Math.hypot(e.p.x-e.q.x,e.p.y-e.q.y)<1e-6)continue;
   result.push({zoneId:e.zoneId,group:e.group,p:{...e.p,z:h[0]},q:{...e.q,z:h[1]},top:[e.p,e.q]});
  }
  return result;
 }
 function specialRidgeStock(model,zoneId){
  const stockMm=2500,groups=new Map(),runs=[];
  for(const edge of specialRidgeEdges(model,zoneId)){
   const key=JSON.stringify([edge.group,edge.zoneId]);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(edge);
  }
  for(const edges of groups.values()){
   for(const run of ridgeStock(edges,stockMm,0).runs){
    runs.push({...run,lengthMm:number(run.lengthMm),review:run.qty>1});
   }
  }
  if(!runs.length)return null;
  return {rule:'special-ridge-B-v1',stockMm,runs,review:runs.some(r=>r.review),spare:0,
   netMm:number(runs.reduce((n,r)=>n+r.lengthMm,0)),qty:runs.reduce((n,r)=>n+r.qty,0)};
 }
 function specialRidgeText(stock){
  const cm=mm=>(mm/10).toLocaleString('tr-TR',{maximumFractionDigits:2});
  return 'B · Cumba ile duvarın alt birleşimi · '+stock.runs.map((r,i)=>
   (stock.runs.length>1?'B'+(i+1)+' · ':'')+cm(r.lengthMm)+' cm → '+
   (r.review?'en az '+r.qty+' boy, ek payını doğrulayın':r.qty+' boy')).join(' / ');
 }

 // Work from closed plan contours in cm. A shared partition or a wall
 // traversed out and back is internal. Veranda beams count at their outer face.
 function grossPlanArea({nodes,segs,rooms}){
  const at=new Map(nodes.map(p=>[p.id,p])),key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
  const walls=new Map(segs.map(s=>[key(s.n1,s.n2),s])),usage=new Map();
  for(const room of rooms){
   const ids=room.nodeIds;
   if(!Array.isArray(ids)||ids.length<3)return null;
   for(let i=0;i<ids.length;i++){
    const k=key(ids[i],ids[(i+1)%ids.length]);
    if(!walls.has(k))return null;
    usage.set(k,(usage.get(k)||0)+1);
   }
  }
  const adjacent=new Map();
  for(const [k,n] of usage){
   if(n===2)continue;
   if(n!==1)return null;
   const {n1,n2}=walls.get(k);
   for(const [a,b] of [[n1,n2],[n2,n1]]){
    if(!at.has(a))return null;
    if(!adjacent.has(a))adjacent.set(a,[]);
    adjacent.get(a).push(b);
   }
  }
  const signed=poly=>poly.reduce((sum,p,i)=>{
   const q=poly[(i+1)%poly.length],o=poly[0];
   return sum+(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x);
  },0)/2;
  const seen=new Set(),loops=[];
  for(const start of adjacent.keys()){
   if(seen.has(start))continue;
   const ids=[];let a=start,prev;
   do{
    const ns=adjacent.get(a);
    if(ns.length!==2||seen.has(a))return null;
    seen.add(a);ids.push(a);
    [prev,a]=[a,ns[0]===prev?ns[1]:ns[0]];
   }while(a!==start);
   if(ids.length<3)return null;
   if(signed(ids.map(id=>at.get(id)))<0)ids.reverse();
   loops.push(ids);
  }
  // A closed room island inside an existing envelope adds no extra floor.
  function contains(ids,p){
   let hit=false;
   for(let i=0;i<ids.length;i++){
    const a=at.get(ids[i]),b=at.get(ids[(i+1)%ids.length]);
    if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y))hit=!hit;
   }
   return hit;
  }
  let cm2=0;
  for(const ids of loops){
   if(loops.some(other=>other!==ids&&contains(other,at.get(ids[0]))))continue;
   const lines=[];
   for(let i=0;i<ids.length;i++){
    const a=at.get(ids[i]),b=at.get(ids[(i+1)%ids.length]),half=walls.get(key(a.id,b.id)).k/2;
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    if(!(length>0&&half>0))return null;
    const x=(b.x-a.x)/length,y=(b.y-a.y)/length;
    lines.push({x,y,a:{x:a.x+y*half,y:a.y-x*half},b:{x:b.x+y*half,y:b.y-x*half}});
   }
   const poly=[];
   for(let i=0;i<lines.length;i++){
    const u=lines[(i+lines.length-1)%lines.length],v=lines[i],det=u.x*v.y-u.y*v.x;
    if(Math.abs(det)<1e-8){
     if(u.x*v.x+u.y*v.y<0)return null;
     poly.push(u.b,v.a);
    }else{
     const t=((v.a.x-u.b.x)*v.y-(v.a.y-u.b.y)*v.x)/det;
     poly.push({x:u.b.x+t*u.x,y:u.b.y+t*u.y});
    }
   }
   const area=signed(poly);
   if(!(area>0&&Number.isFinite(area)))return null;
   cm2+=area;
  }
  return cm2>0?cm2/10000:null;
 }
 function blanketOrder(plan){
  if(plan?.sistem!=='prefabrik'||!plan.roofs?.length||!plan.rooms?.length)return null;
  const layers=plan.opt?.roofBlanketLayers??1;
  if(layers===0)return null;
  const gross=grossPlanArea(plan),packArea=9.6,thicknessMm=100;
  if(gross==null||![1,2].includes(layers))return {review:true,thicknessMm,packArea,layers,qty:null};
  const required=gross*layers;
  // No per-room or per-layer rounding. Absorb only coordinate noise at half a pack.
  const qty=Math.round(required/packArea+1e-10);
  return {rule:'blanket-gross-nearest-v1',layers,thicknessMm,packArea,qty,
   grossArea:number(gross),requiredArea:number(required),suppliedArea:number(qty*packArea),
   difference:number(qty*packArea-required),spare:0};
 }
 function blanketText(order){
  if(order.review)return 'Dış sınır doğrulanamadı. Veranda ve duvar birleşimlerini kontrol edin.';
  const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:3});
  const diff=order.difference;
  return 'Veranda dahil brüt '+fmt(order.grossArea)+' m² × '+order.layers+' kat = '+fmt(order.requiredArea)+
   ' m². Paket başına '+fmt(order.packArea)+' m² → '+order.qty+' paket ('+fmt(order.suppliedArea)+' m²). '+
   (diff?'Brüt ihtiyacın '+fmt(Math.abs(diff))+' m² '+(diff<0?'altında.':'üzerinde.'):'Brüt ihtiyaca eşit.');
 }

 function append(base,data,config,core){
  const groups=new Map(),cfg=core.validate(config),zones=new Map(data.zones.map(z=>[z.id,z]));
  function add(name,size,unit,amount,source,reason){
   if(!Number.isFinite(amount)||amount<0||(amount===0&&source.roofTransfer!=='blanket'))return;
   const key=JSON.stringify(['Çatı',name,size]);
   if(!groups.has(key))groups.set(key,{key,group:'Çatı',name,size,unit,calculated:0,sources:[],warning:reason,reason});
   const row=groups.get(key);row.calculated+=amount;row.sources.push(source);
  }
  const source=(id,extra)=>({id,segIds:[],point:null,...extra});
  for(const c of data.model.cutList||[]){
   const material=data.model.materials.find(m=>m.id===c.material),zone=zones.get(c.zoneId);
   if(c.tile?.rule==='metal-course-v1'){
    add('Metal kiremit', (zone?.name||c.name)+' · '+number(c.width*10)+' × '+number(c.length*10)+' mm','adet',1,
     source('roof-cut:'+c.zoneId+':'+c.face+':'+c.strip+':'+c.part,{roofTransfer:'tile',cut:c}),'Metal kiremit stok kesimi');
    continue;
   }
   add((material?.name||c.material)+' — kesim taslağı',`${zone?.name||c.name} · ${number(c.width*10)} × ${number(c.length*10)} mm`,'adet',c.quantity??1,
    source('roof-cut:'+c.zoneId+':'+c.face+':'+c.strip+':'+c.part,{roofTransfer:'cut',cut:c}),
    'Mevcut çatı kesim listesinden aynen aktarıldı. Kesim parçası sipariş/stok levhası değildir. Stok boyuna dönüşüm ve imalat kontrolü bekliyor; sevk adedi otomatik verilmedi.');
  }
  for(const m of data.model.totals||[])if(!data.model.cutList.some(c=>c.material===m.material||c.material===m.id)){
   // Package/area products are already calculated by RoofCore; retain their units.
   if(m.unit==='package')add((m.name||m.material)+' — paket hesabı','Mevcut çatı metrajı','paket',m.packages,source('roof-total:'+(m.material||m.id||m.name),{roofTransfer:'cover-total',total:m}),'Mevcut çatı paket hesabı; sevk/sipariş teyidi bekliyor.');
  }
  for(const f of data.frames||[]){const z=zones.get(f.zoneId);if(!z)continue;
   add((f.trussKind==='head'?'Baş makas':f.trussKind==='middle'?'Orta makas':'Makas')+' — yerleşim',z.compound&&f.role?`${z.name} · ${f.role} · gövde ${number(Math.hypot(f.q.x-f.p.x,f.q.y-f.p.y)*10)} mm${f.extensionCm?' + yatay uzantı '+number(f.extensionCm*10)+' mm':''}`:`${z.name} · mesnet açıklığı ${number(Math.hypot(f.q.x-f.p.x,f.q.y-f.p.y)*10)} mm`,'adet',1,
    source('roof-frame:'+f.zoneId+':'+JSON.stringify([f.p,f.q]),{roofTransfer:'frame',frame:f}),
    z.compound&&f.role?'İzdüşüm ölçüsüdür. Gövde, yatay uzantı ve eğimli profil ayrı ölçülür. Mesnet ve kesim teyidi bekliyor.':'Mevcut makas yerleşiminden aktarıldı. Çatı sınırındaki uçlar, veranda birleşim ucu dahil baş makastır; aradakiler orta makastır. Mesnet açıklığı imalat makas boyu değildir. İmalat ölçüsü ve mesnet uygunluğu teyit bekliyor; sevk adedi verilmedi.');
  }
  for(const [kind,name] of [['ridge','Düz mahya — net uzunluk'],['hip','Eğik mahya — net uzunluk']]){
   const edges=(data.model.edges||[]).filter(e=>!e.noRidgeCap&&e.type===kind);
   if(!edges.length&&!data.model.lengths[kind])continue;
   const stock=kind==='ridge'&&edges.length?ridgeStock(edges):null;
   if(stock&&stock.qty>0&&Math.abs(stock.netMm/1000-data.model.lengths[kind])<.001){
    const explanation=stock.runs.map(r=>`${r.zoneIds.map(id=>zones.get(id)?.name||id).join(' / ')}: ${number(r.lengthMm)} mm → ${r.qty} adet`).join('; ');
    add('Düz mahya','2800 mm','adet',stock.qty,source('roof-ridge-stock',{roofTransfer:'ridge-stock',ridgeStock:stock}),
     '2800 mm stok, her ekte en az 200 mm bindirme. Sürekli hatlar birleştirilir, ayrı hatlar ayrı yuvarlanır; ayrıca yedek eklenmez. '+explanation);
    continue;
   }
   add(name,'Net m · stok boyu / bindirme bekliyor','m',data.model.lengths[kind]||0,
    source('roof-edge:'+kind,{roofTransfer:'edge',kind,edges,length:data.model.lengths[kind]||0}),
    'Mevcut çatı kenar hesabındaki net uzunluk aktarıldı. Stok boyu, bindirme ve yedek kuralı tanımlanmadan sevk adedine çevrilmedi.');
  }
  for(const order of data.model.membraneOrders||[]){
   const size=number(order.width*10)+' × '+number(order.length*10)+' mm · '+number(order.rollArea)+' m²/rulo';
   const scope=order.review?(order.basis==='osb'?' · yüzeyi kontrol edin':' · OSB yok · %'+number(order.fire)):'';
   add('Membran',size+scope,'rulo',order.quantity,
    source('roof-membrane:'+order.zones.map(z=>z.id).join('/'),{roofTransfer:'membrane',order}),membraneText(order));
  }
  for(const l of data.model.layerTotals||[]){
   if(l.rule==='membrane-area-v1'&&data.model.membraneOrders)continue;
   if(l.rule==='osb-cut-v1'&&!l.review){
    const info=l.pieces+' parça · '+l.stockSheets+' net levha + '+l.spare+' yedek. Aynı boyda ortak kesim, 3 mm kesim arası.'+l.returns.map(t=>' Cumba '+number(t.to)+' cm, '+number(t.returnCm)+' cm dönüş dahil.').join('');
    add(l.name+' — alt katman',l.zoneName+' · '+number(l.width*10)+' × '+number(l.length*10)+' mm',l.unit,l.quantity,
     source('roof-layer:'+l.zoneId+':'+l.layer,{roofTransfer:'osb',layer:l}),info);
    continue;
   }
   add(l.name+' — alt katman',`${l.zoneName} · ${number(l.width*10)} × ${number(l.length*10)} mm`,l.unit,l.quantity,
   source('roof-layer:'+l.zoneId+':'+l.layer,{roofTransfer:'layer',layer:l}),
   l.review?'OSB kademesi için dönüş ölçüsü teyidi gerekli.':'Mevcut alt katman metrajı fire dahil aynen aktarıldı; ikinci kez fire veya yedek eklenmedi. Sipariş teyidi bekliyor.');
  }
  const osbCap=osbRidgeStock(data.model);
  if(osbCap)add('OSB mahyası',osbCap.stockMm+' mm','adet',osbCap.qty,
   source('roof-osb-ridge',{roofTransfer:'osb-ridge',ridgeStock:osbCap}),osbRidgeText(osbCap));
  const special=specialRidgeStock(data.model);
  if(special)add('Özel mahya',special.stockMm+' mm','adet',special.qty,
   source('roof-special-ridge',{roofTransfer:'special-ridge',ridgeStock:special}),specialRidgeText(special));
  const blanket=data.blanket;
  if(blanket)add('Çatı şiltesi','100 mm · 9,6 m²/paket','paket',blanket.qty??0,
   source('roof-blanket',{roofTransfer:'blanket',order:blanket}),blanketText(blanket));
  const extra=[...groups.values()].map(r=>{
   r.calculated=number(r.calculated);r.basis=core.fingerprint(JSON.stringify(r.sources));
   const a=cfg.adjustments.find(a=>a.key===r.key);r.stale=!!a&&a.basis!==r.basis;
   if(r.sources.every(s=>s.roofTransfer==='tile')){
    const parts=r.sources.flatMap(s=>s.cut.tile.parts),notes=[];
    for(const p of parts){
     if(p.lapMm)notes.push('Mahya yanında '+p.lapMm+' mm bindirme');
     if(p.trimMm)notes.push('Kısa eğimde '+p.trimMm+' mm boy kesimi');
     if(p.offset)notes.push('Artandan '+number(p.width*10)+' mm eninde şerit');
    }
    const info=r.calculated+' stok levha · '+parts.length+' parça. '+[...new Set(notes)].join(' · ');
    return {...r,qty:a?(r.stale?null:a.qty):r.calculated,spare:0,referenceId:a?.referenceId||'',
     status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':'Metal kiremit stok kesimi',warning:info,reason:a?.reason||info};
   }
   if(r.sources.every(s=>s.roofTransfer==='membrane')){
    const review=r.sources.some(s=>s.order.review);
    return {...r,qty:a?(r.stale?null:a.qty):review?null:r.calculated,spare:0,referenceId:a?.referenceId||'',
     status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':review?'Çatı hesabı · sevk kuralı bekliyor':'OSB yüzeyinden membran',reason:a?.reason||r.reason};
   }
   if(r.sources.every(s=>s.roofTransfer==='blanket')){
    const order=r.sources[0].order;
    return {...r,calculated:order.qty,qty:a?(r.stale?null:a.qty):order.qty,spare:0,referenceId:a?.referenceId||'',
     status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':order.review?'Çatı hesabı · sevk kuralı bekliyor':'Brüt alandan şilte',reason:a?.reason||r.reason};
   }
   if(r.sources.every(s=>s.roofTransfer==='special-ridge')){
    const review=r.sources.some(s=>s.ridgeStock.review);
    return {...r,qty:a?(r.stale?null:a.qty):review?null:r.calculated,spare:0,referenceId:a?.referenceId||'',
     status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':review?'Çatı hesabı · sevk kuralı bekliyor':'Otomatik özel mahya',reason:a?.reason||r.reason};
   }
   if(r.sources.every(s=>s.roofTransfer==='osb-ridge')){
    return {...r,qty:a?(r.stale?null:a.qty):r.calculated,spare:0,referenceId:a?.referenceId||'',
     status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':'Otomatik OSB mahyası',reason:a?.reason||r.reason};
   }
   if(r.sources.every(s=>s.roofTransfer==='osb')){
    const spare=r.sources.reduce((n,s)=>n+s.layer.spare,0);
    return {...r,calculated:r.calculated-spare,spare,qty:a?(r.stale?null:a.qty):r.calculated,referenceId:a?.referenceId||'',
     status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':'OSB ortak kesim',reason:a?.reason||r.reason};
   }
   const automatic=r.sources.every(s=>s.roofTransfer==='ridge-stock');
   return {...r,qty:a?(r.stale?null:a.qty):automatic?r.calculated:null,spare:0,referenceId:a?.referenceId||'',status:r.stale?'Çizim değişti':a?'Manuel doğrulandı':automatic?'Otomatik düz mahya':'Çatı hesabı · sevk kuralı bekliyor',reason:a?.reason||r.reason};
  });
  return {...base,rows:[...base.rows,...extra],orphan:base.orphan.filter(a=>!groups.has(a.key))};
 }
 return {append,ridgeStock,osbRidgeStock,osbRidgeText,membraneText,specialRidgeEdges,specialRidgeStock,specialRidgeText,grossPlanArea,blanketOrder,blanketText};
});
