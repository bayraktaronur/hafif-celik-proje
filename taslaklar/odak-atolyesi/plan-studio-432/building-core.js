/* One legacy-compatible plan at the root. Inactive plans live once inside the building.
   Plane coordinates and layout dimensions are cm. A confirmed shop dimension is in mm. */
(function(root){
 'use strict';
 const copy=o=>JSON.parse(JSON.stringify(o)),round=x=>Math.round(x*1e4)/1e4;
 const ensure=(v,msg)=>{if(!v)throw Error(msg)};
 const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 const fits=(s,n)=>typeof s==='string'&&s.length<=n;
 const label=i=>i?i+'. kat':'Zemin kat';
 const uid=()=>('k'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10));
 const level=(i,plan)=>({id:uid(),name:label(i),panel:'Belirlenmedi',plan});
 const bare=d=>{const {building,...p}=d;return copy({...p,v:'5'})};
 // Approval is tied to the actual adjacent plans. Ordinary edits also go through
 // unpack, so the review expires even when the storey dialog has not been opened.
 function signature(b,from,to){
  return [b.levels.slice(from,to+1).map(({id,plan:p})=>[id,p.opt.h,
   p.n.map(n=>[n.id,n.x,n.y]),p.s.map(s=>[s.id,s.n1,s.n2,s.k,s.tip||'']),
   p.e.map(e=>[e.segId,e.t,e.en,e.yuk])]),
   b.spans.slice(from,to).map(a=>[a.height,a.deck,a.dir,a.box,a.widths,a.holes,a.pitch,a.stock,...(a.exteriorStair?[a.exteriorStair]:[])])];
 }
 function unpack(d){
  const b=d.building?copy(d.building):{schema:1,active:0,levels:[level(0,null)],spans:[],posts:[]};
  b.levels[b.active].plan=bare(d);
  if(!d.building&&d.opt?.panelSystem)b.levels[0].panel=d.opt.panelSystem;
  for(const l of b.levels){
   l.plan.projectName=d.projectName;
   if(l.plan.opt&&(l.panel!=='Belirlenmedi'||l.plan.opt.panelSystem!=null))l.plan.opt.panelSystem=l.panel;
  }
  for(const [i,a] of b.spans.entries())if(a.confirmed&&JSON.stringify(a.approval)!==JSON.stringify(signature(b,i,i+1)))a.confirmed=false;
  return b;
 }
 function pack(b){
  const t=copy(b),l=t.levels[t.active],d=l.plan;
  for(const floor of t.levels)if(floor.plan?.opt&&(floor.panel!=='Belirlenmedi'||floor.plan.opt.panelSystem!=null))floor.plan.opt.panelSystem=floor.panel;
  delete l.plan;
  if(t.levels.length===1)return d;
  for(const [i,a] of t.spans.entries()){
   if(a.confirmed&&!a.approval)a.approval=signature(b,i,i+1);
   if(!a.confirmed)delete a.approval;
  }
  return {...d,v:'5.2',building:t};
 }
 function validate(d,check){
  const b=d.building;
  ensure(d.v==='5.2'&&d.sistem==='prefabrik'&&b?.schema===1&&Array.isArray(b.levels)&&[2,3].includes(b.levels.length),'Çok katlı proje bilgisi eksik.');
  ensure(Number.isInteger(b.active)&&!!b.levels[b.active]&&Array.isArray(b.spans)&&b.spans.length===b.levels.length-1,'Kat sırası geçersiz.');
  if(b.exterior!==undefined){
   const e=b.exterior;
   ensure(e&&range(e.yaw,0,360)&&range(e.pitch,0,85)&&['glass','picket'].includes(e.rail)&&
    [e.color,e.band].every(s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s)),'Cephe görünümü geçersiz.');
  }
  const ids=new Set(),names=new Set();
  b.levels.forEach((l,i)=>{
   ensure(/^[a-z0-9_]{1,48}$/i.test(l.id)&&typeof l.id==='string'&&!ids.has(l.id)&&fits(l.name,32)&&l.name.trim()&&!names.has(l.name.trim().toLocaleLowerCase('tr')),'Kat adı veya kimliği geçersiz.');
   ids.add(l.id);names.add(l.name.trim().toLocaleLowerCase('tr'));
   ensure(l.rail==null||typeof l.rail==='boolean','Korkuluk görünümü geçersiz.');
   ensure(['Karkaslı','Pres','Belirlenmedi'].includes(l.panel),'Panel türü geçersiz.');
   if(i===b.active)ensure(!l.plan,'Etkin kat ikinci kez kaydedilmiş.');
   else{
    ensure(l.plan?.sistem==='prefabrik'&&!l.plan.building&&l.plan.v==='5','Bağımsız kat planı geçersiz.');
    l.plan=check(l.plan);
   }
   ensure(!i||!(i===b.active?d:l.plan).foundation,'Zemin betonu yalnız zemin katta olabilir.');
  });
  const box=r=>r&&range(r.x,-1e6,1e6)&&range(r.y,-1e6,1e6)&&range(r.w,.1,40000)&&range(r.h,.1,40000);
  for(const [i,a] of b.spans.entries()){
   ensure(a.from===b.levels[i].id&&a.to===b.levels[i+1].id&&['x','y'].includes(a.dir),'Ara kat bağlantısı hatalı.');
   ensure(range(a.height,1,150)&&range(a.deck,0,60)&&range(a.pitch,30,400)&&range(a.stock,1,a.pitch)&&range(a.insulation,0,a.height)&&typeof a.confirmed==='boolean','Şase, modül, yalıtım veya kaplama ölçüsü geçersiz.');
   ensure(a.deckMaterial==null||['betopan','fibercement'].includes(a.deckMaterial),'Ara kat kaplama türü geçersiz.');
   ensure(a.woolRate==null||range(a.woolRate,0,1e9),'Taş yünü birim fiyatını kontrol edin.');
   ensure(a.exteriorStair==null||root.OutsideStair?.valid(a.exteriorStair),'Dış merdiven ölçüleri geçersiz.');
   ensure((a.box==null||box(a.box))&&Array.isArray(a.holes)&&a.holes.length<=24&&a.holes.every(h=>box(h)&&fits(h.name,48)&&(h.stair==null||typeof h.stair==='boolean')&&(h.direction==null||['x','y'].includes(h.direction))&&(h.turnSide==null||['left','right'].includes(h.turnSide))&&(h.risers==null||Number.isInteger(h.risers)&&!(h.risers%2)&&h.risers>=10&&h.risers<=32)&&(h.kit===undefined||(!h.stair&&root.BuildingStairs?.valid(h.kit)))),'Döşeme sınırı veya boşluğu hatalı.');
   ensure(Array.isArray(a.widths)&&a.widths.length<=500&&a.widths.every(w=>range(w,1,1000)),'Modül dizilimi geçersiz.');
   ensure(Array.isArray(a.cuts)&&a.cuts.length<=500&&a.cuts.every(c=>fits(c.key,2048)&&range(c.w,1,400000)&&range(c.h,1,400000)&&fits(c.note,150))&&new Set(a.cuts.map(c=>c.key)).size===a.cuts.length,'Şase kesim kaydı geçersiz.');
  }
  ensure(Array.isArray(b.posts)&&b.posts.length<=500&&b.posts.every(p=>Number.isInteger(p.a)&&Number.isInteger(p.b)&&p.a>=0&&p.a<p.b&&p.b<b.levels.length&&fits(p.key,220)&&range(p.mm,10,100000)),'Ortak direk kaydı geçersiz.');
 }
 function add(b,{kind='shell',roof='keep',panel='Belirlenmedi'}={}){
  const i=b.levels.length;ensure(i<3,'En fazla üç kat destekleniyor.');
  const prev=b.levels[i-1],src=prev.plan,d=bare(src);
  if(d.opt)delete d.opt.wallStock;
  if(kind==='empty'&&d.opt?.jobSpec)delete d.opt.jobSpec.wool;
  if(d.opt?.customerSpec){
   delete d.opt.customerSpec.scope;
   if(kind==='empty')for(const k of ['inner','outer','brand'])delete d.opt.customerSpec[k];
   if(roof!=='move')delete d.opt.customerSpec.insulation;
  }
  if(d.opt){delete d.opt.jobCosts;if(kind!=='all')delete d.opt.frameLines;if(roof!=='move'||!src.roofs.length)delete d.opt.tieLines;else delete src.opt.tieLines;}
  // Local IDs form a namespace with level.id. References inside a copied plan stay valid.
  for(const k of ['foundation','cameraViews','sheetLayout','image3DLayout','referenceImages','rainDrainage'])delete d[k];
  if(kind!=='all')delete d.electricPlan;d.loading={adjustments:[],manual:[]};d.roofs=[];d.roofAssemblies=[];
  if(kind!=='all'){
   if(d.opt){delete d.opt.omega60Faces;delete d.opt.omega60Starts;delete d.opt.omega60Ship;
    if(d.opt.omega60Type==='face50'){delete d.opt.omega60Type;delete d.opt.omega60Step;}
   }
   d.s=kind==='empty'?[]:d.s.filter(s=>s.dis&&s.tip!=='veranda');
   const used=new Set(d.s.flatMap(s=>[s.n1,s.n2]));
   d.n=d.n.filter(n=>used.has(n.id));d.r=[];d.annotations=[];d.counters=[];d.fixtures=[];
   d.settings={...d.settings,trussOverrides:[]};d.paint3D={};
   d.e=kind==='openings'?d.e.filter(e=>d.s.some(s=>s.id===e.segId)):[];
   d.s.forEach(s=>{s.elemanlar=d.e.filter(e=>e.segId===s.id).map(e=>e.id)});
  }
  if(roof==='move'&&src.roofs.length){
   ensure(kind==='all'||!src.roofs.some(r=>r.sourceRoomId||r.attachment),'Bağlı sundurmayı taşımak için tam planı kopyalayın veya çatıyı yerinde bırakın.');
   for(const k of ['roofs','roofAssemblies','rainDrainage'])if(src[k]){d[k]=src[k];delete src[k]}
   // Bring the roof finish and its dependent trim colours with the moved geometry.
   for(const k of ['roof','shingle','eaves','gutter','pipe'])if(src.paint3D?.[k]){
    d.paint3D??={};d.paint3D[k]=copy(src.paint3D[k]);
   }
   src.opt.roofBlanketLayers=0;src.roofs=[];src.roofAssemblies=[];
  }
  const next=level(i,d);next.panel=panel;
  b.levels.push(next);b.active=i;
  b.spans.push({from:prev.id,to:next.id,dir:'y',height:20,deck:1.6,deckMaterial:'betopan',insulation:0,pitch:125.5,stock:125,box:null,confirmed:false,widths:[],holes:[],cuts:[]});
 }
 function removeTop(b){
  ensure(b.levels.length>1,'Zemin katı silemezsiniz.');
  b.levels.pop();b.spans.pop();b.posts=b.posts.filter(p=>p.b<b.levels.length);b.active=b.levels.length-1;
 }
 function heights(b){
  let z=0;
  return b.levels.map(({plan:p},i)=>{const base=z,top=round(z+Number(p.opt.h)),a=b.spans[i];z=round(top+(a?a.height+a.deck:0));return {base,top,next:z}});
 }
 function bounds(d){
  const m=new Map(d.n.map(n=>[n.id,n])),pts=[];
  for(const s of d.s){
   if(s.tip==='veranda')continue;
   const a=m.get(s.n1),b=m.get(s.n2);if(!a||!b)continue;
   const t=s.k/2;
   for(const p of [a,b])pts.push([p.x-t,p.y-t],[p.x+t,p.y+t]);
  }
  if(!pts.length)return null;
  const X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),x=Math.min(...X),y=Math.min(...Y);
  return {x:round(x),y:round(y),w:round(Math.max(...X)-x),h:round(Math.max(...Y)-y)};
 }
 function rotate(r){return {x:r.y,y:r.x,w:r.h,h:r.w}}
 const end=r=>round(r.x+r.w),bottom=r=>round(r.y+r.h);
 const uniq=xs=>[...new Set(xs.map(round))].sort((a,b)=>a-b);
 const area=r=>r.w*r.h;
 function overlap(p,q){return Math.min(end(p),end(q))-Math.max(p.x,q.x)>.001&&Math.min(bottom(p),bottom(q))-Math.max(p.y,q.y)>.001}
 function modules(width,holes,pitch){
  // Re-start the half-module at the opening edge closest to the respective end.
  const cuts=[0,width],half=pitch/2;
  for(const r of holes){
   const v=(r.x+end(r))/2<width/2?r.x:end(r);
   if(Math.abs(v-Math.round(v/half)*half)<.01)cuts.push(v);
  }
  const marks=uniq(cuts),widths=[];
  for(let i=1;i<marks.length;i++){
   const mirror=marks[i-1]>=width/2,run=[];
   let left=round(marks[i]-marks[i-1]);
   while(left>.0001){run.push(Math.min(left,pitch));left=round(left-pitch)}
   widths.push(...(mirror?run.reverse():run));
  }
  return widths;
 }
 // Decompose a single physical module after openings. Group connected rectangles,
 // keeping a handed, stepped footprint as one object. No offcut becomes a new module.
 function subtract(r,holes){
  const hits=holes.filter(h=>overlap(h,r)),xs=uniq([r.x,end(r),...hits.flatMap(h=>[Math.max(r.x,h.x),Math.min(end(r),end(h))])]);
  const cells=[];
  for(let i=1;i<xs.length;i++){
   const x=xs[i-1],w=round(xs[i]-x);let y=0;
   for(const h of hits.filter(h=>h.x<xs[i]&&end(h)>x).sort((p,q)=>p.y-q.y)){
    if(h.y>y)cells.push({x,w,y,h:round(h.y-y)});
    y=Math.max(y,bottom(h));
   }
   if(y<r.h)cells.push({x,w,y,h:round(r.h-y)});
  }
  const groups=[];
  while(cells.length){
   const set=[cells.pop()];
   for(const p of set)for(let j=cells.length-1;j>=0;j--){
    const q=cells[j];
    if((end(p)===q.x||end(q)===p.x)&&Math.min(bottom(p),bottom(q))>Math.max(p.y,q.y))set.push(...cells.splice(j,1));
   }
   groups.push(set.sort((a,b)=>a.x-b.x||a.y-b.y));
  }
  return groups.sort((a,b)=>a[0].y-b[0].y);
 }
 // Full and half widths are shop dimensions in mm. Keep the original placement
 // outline in cm, including the recess in a handed cassette.
 function shopWidth(a,width,cut){
  if(cut)return cut.w;
  if(a.stock!==125||![125,125.5].includes(a.pitch))return null;
  if(width===125.5||width===125)return 1250;
  if(width===62.75||width===62.5)return 625;
  return null;
 }
 // Perimeter segments follow the exposed edges generated for the band.
 function perimeter(cells,voids){
  if(!cells.length)return 0;

  let length=0;
  const adjacent=cells.concat(voids);
  for(const c of cells)for(const swap of [false,true]){
   const r=swap?rotate(c):c;
   for(const side of [-1,1]){
    const u=side>0?bottom(r):r.y;
    let intervals=[[r.x,end(r)]];
    for(const other of adjacent){
     if(other===c)continue;
     const t=swap?rotate(other):other;
     if((side>0?t.y:bottom(t))!==u)continue;
     intervals=intervals.flatMap(([a,b])=>[[a,Math.min(b,t.x)],[Math.max(a,end(t)),b]]).filter(([a,b])=>b-a>.001);
     if(!intervals.length)break;
    }
    for(const [a,b] of intervals)length+=b-a;
   }
  }
  return round(length);
 }
 const deckName=a=>a.deckMaterial==='fibercement'?'Fibercement':'Betopan';
 function layout(a,upper){
  const box=a.box||bounds(upper),issues=[],parts=[];
  const out={box,issues,parts,area:0,holes:[],missing:0};
  if(!box){issues.push('Üst kat sınırı tanımlı değil.');return out}
  const swap=r=>a.dir==='x'?rotate(r):r,frame=swap(box);
  const holes=a.holes.map(swap);
  out.internalArea=0;
  const s=a.exteriorStair;
  let extension,run;
  if(s?.balcony>0){
   const {x,y,balcony:w,landing:h,angle}=s;
   const r=[{x,y,w,h},{x:x-h,y,w:h,h:w},{x:x-w,y:y-h,w,h},{x,y:y-w,w:h,h:w}][angle/90];
   const q=swap({x:round(r.x-box.x),y:round(r.y-box.y),w:r.w,h:r.h});
   if((angle%180?'x':'y')!==a.dir||q.x<0||end(q)>frame.w||!(bottom(q)===0||q.y===frame.h)){
    issues.push('Balkon için şase yönünü ve cephenin dış yüzündeki sahanlık konumunu kontrol edin.');
   }else{extension=r;run=q;out.balcony=r}
  }
  if(holes.some(h=>h.x<0||h.y<0||end(h)>frame.w||bottom(h)>frame.h)){issues.push('Boşluk döşeme sınırını aşıyor.');return out}
  const world=r=>{const q=swap(r);return {...q,x:round(box.x+q.x),y:round(box.y+q.y)}};
  out.holes=a.holes.map(h=>({...h,x:round(box.x+h.x),y:round(box.y+h.y)}));
  if(out.holes.some(h=>h.stair))issues.push('Şematik merdiven. Rıht, geçiş, baş yüksekliği, korkuluk ve bağlantı projesi bekleniyor. İmalat ve sevke eklenmedi.');
  const nd=new Map((upper.n||[]).map(q=>[q.id,q]));
  const outside=(upper.s||[]).filter(w=>{
   if(w.tip==='veranda')return false;
   const p=nd.get(w.n1),q=nd.get(w.n2);if(!p||!q)return false;
   const x=(p.x+q.x)/2,y=(p.y+q.y)/2;
   return x<box.x||y<box.y||x>end(box)||y>bottom(box)||out.holes.some(h=>!h.stair&&x>h.x+.01&&y>h.y+.01&&x<end(h)-.01&&y<bottom(h)-.01)
  });
  if(outside.length)issues.push(outside.length+' üst duvar orta noktası şase alanı dışında veya boşlukta. Çıkma ve mesnet detayını kontrol edin.');
  if(holes.some((h,i)=>holes.slice(0,i).some(k=>overlap(h,k))))issues.push('Boşluklar kesişiyor. Ortak alan bir kez düşüldü.');
  const widths=a.widths.length?a.widths:modules(frame.w,holes,a.pitch);
  if(Math.abs(widths.reduce((n,v)=>n+v,0)-frame.w)>.001||widths.length>500){issues.push('Modül toplamı sınırla uyuşmuyor veya 500 parçayı aşıyor.');return out}
  let x=0;
  for(const w of widths){
   for(const cells of subtract({x,y:0,w,h:frame.h},holes)){
    out.internalArea+=cells.reduce((n,c)=>n+area(c),0)/10000;
    let balcony=false;
    if(run){
     const expanded=[];
     for(const cell of cells){
      const from=Math.max(run.x,cell.x),to=Math.min(end(run),end(cell));
      const fullEnd=run.y<0?cell.y===0:bottom(cell)===frame.h;
      if(from>=to||!fullEnd){expanded.push(cell);continue}
      balcony=true;
      if(from>cell.x)expanded.push({...cell,w:round(from-cell.x)});
      expanded.push({x:from,y:run.y<0?run.y:cell.y,w:round(to-from),h:round(cell.h+run.h)});
      if(to<end(cell))expanded.push({...cell,x:to,w:round(end(cell)-to)});
     }
     cells.splice(0,cells.length,...expanded);
    }
    const x0=cells[0].x,y0=Math.min(...cells.map(c=>c.y)),W=round(Math.max(...cells.map(end))-x0),H=round(Math.max(...cells.map(bottom))-y0);
    const invalid=W<=12||H<=12||cells.some(c=>c.h<=12);
    const step=cells.length>1,half=Math.abs(W-a.pitch/2)<.001,full=Math.abs(W-a.pitch)<.001;
    const short=H<frame.h-.001;
    const name=step?'Kademeli':(half?'Yarım':full?'Tam':'Özel')+(short?' · kısa':'');
    const id='Ş'+String(parts.length+1).padStart(2,'0');
    const profile=cells.map(c=>[round(c.x-x0),round(c.y-y0),c.w,c.h]);
    const key=JSON.stringify([a.dir,a.height,a.pitch,a.stock,x0,y0,profile]);
    const cut=a.cuts.find(c=>c.key===key);
    const candidate=step||!full&&!half?null:round(a.stock*(half?.5:1)*10);
    const net=cells.reduce((n,c)=>n+area(c),0);
    out.area+=net/10000;
    if(invalid)issues.push(id+' dar şerit. Özel kesim gerekli.');
    const shopWidthMm=invalid?null:shopWidth(a,W,cut);
    // One approved overall length, not a general rounding or end deduction rule.
    const shopLengthMm=invalid?null:(cut?.h??(H===700.25?7000:null));
    if(!shopWidthMm||!shopLengthMm)out.missing++;
    parts.push({id,key,name:name+(balcony?" · balkon":""),balcony,invalid,step,profile,w:W,h:H,cut,stock:candidate,shopWidthMm,shopLengthMm,net,cells:cells.map(world)});
   }
   x=round(x+w);
  }
  if(!parts.length)issues.push('Döşemeyi tamamen kesen boşluk.');
  if(extension&&Math.abs(out.area-out.internalArea-area(extension)/10000)>.0001)issues.push('Balkon altında döşeme boşluğu var. Şase yerleşimini kontrol edin.');
  out.extent=extension?{x:Math.min(extension.x,box.x),y:Math.min(extension.y,box.y),w:Math.max(end(extension),end(box))-Math.min(extension.x,box.x),h:Math.max(bottom(extension),bottom(box))-Math.min(extension.y,box.y)}:box;
  out.internalArea=round(out.internalArea);
  // A closed opening has its own rim. Exclude it from the facade strip.
  out.innerVoids=out.holes.filter(h=>h.x>box.x&&h.y>box.y&&end(h)<end(box)&&bottom(h)<bottom(box));
  out.bandLength=perimeter(parts.flatMap(p=>p.cells),out.innerVoids);
  if(a.cuts.some(c=>!parts.some(p=>p.key===c.key)))issues.push('Geometri değişti. Eşleşmeyen eski ölçüler devre dışı.');
  if(!a.confirmed)issues.push('Sınır, kesit, mesnet ve boşluklar teyit bekliyor.');
  const lengths=parts.filter(p=>!p.shopLengthMm),widthsPending=parts.filter(p=>!p.shopWidthMm);
  const details=parts.filter(p=>p.step&&!p.cut?.note&&p.shopWidthMm&&p.shopLengthMm);
  const ids=ps=>ps.length<=12?' ('+ps.map(p=>p.id).join(', ')+')':'';
  if(lengths.length)issues.push(lengths.length+' şasenin net boyu teyit bekliyor'+ids(lengths)+'.');
  if(widthsPending.length)issues.push(widthsPending.length+' şasenin net eni teyit bekliyor'+ids(widthsPending)+'.');
  if(details.length)issues.push('Kademe imalat detayı bekleniyor'+ids(details)+'.');
  out.area=round(out.area);return out;
 }
 function supports(b,i,plan){
  if(!plan.box)return [];
  const lower=b.levels[i].plan,upper=b.levels[i+1].plan;
  const at=(d,s)=>[s.n1,s.n2].map(id=>d.n.find(n=>n.id===id));
  const lines=lower.s.map(s=>[...at(lower,s),s.k]);
  const close=(p,[u,v,k])=>{
   if(!u||!v)return false;
   const dx=v.x-u.x,dy=v.y-u.y,t=Math.min(1,Math.max(0,((p.x-u.x)*dx+(p.y-u.y)*dy)/(dx*dx+dy*dy||1)));
   return Math.hypot(p.x-u.x-t*dx,p.y-u.y-t*dy)<=k/2+.01;
  };
  const warnings=[];
  for(const s of upper.s.filter(s=>s.tip!=='veranda')){
   const [p,q]=at(upper,s);if(!p||!q)continue;
   const points=[p,q,{x:(p.x+q.x)/2,y:(p.y+q.y)/2}];
   if(points.some(t=>!lines.some(l=>close(t,l))))warnings.push({id:s.id,info:'Alt duvar veya kiriş aksını kontrol et',points:[p,q]});
   const hit=r=>{let a=0,z=1;
    for(const [k,m] of [['x','w'],['y','h']]){
     const d=q[k]-p[k],u=r[k]+.01-p[k],v=u+r[m]-.02;
     if(!d){if(u>0||v<0)return false;continue}
     a=Math.max(a,Math.min(u/d,v/d));z=Math.min(z,Math.max(u/d,v/d));
    }return z>a};
   if(plan.holes.some(hit))warnings.push({id:s.id,info:'Üst duvar boşluktan geçiyor',points:[p,q]});
   if(points.some(t=>t.x<plan.box.x||t.x>end(plan.box)||t.y<plan.box.y||t.y>bottom(plan.box)))warnings.push({id:s.id,info:'Üst duvar döşeme sınırı dışında',points:[p,q]});
  }
  return warnings;
 }
 const api={deckName,signature,unpack,pack,add,removeTop,validate,heights,layout,bounds,supports,round,copy};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BuildingCore=api;
})(globalThis);
