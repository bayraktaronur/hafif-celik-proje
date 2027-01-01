/* Offline review includes geometry, labels, quantities and notes. No prices or raw plans. */
(function(){
 'use strict';
 const phases=['Zemin betonu','Duvar ve birleşimler','Kapı ve pencereler','Ara kat ve merdiven','Çelik makaslar','Aşıklar','Alın ve üst örtü','Tavan','Saçak ve yağmur inişleri'];
 const groups={
  lining:[1,'Duvar kaplaması'],footRail:[1,'Alt çerçeve'],topRail:[1,'Omega'],zRail:[8,'Baş makas Z sacı'],omega60:[1,'60 mm omega'],miniRail:[7,'Mini H'],endCap:[6,'Aşık kapama U'],blanket:[7,'Çatı şiltesi'],ridgeCap:[8,'Mahya'],gutterHanger:[8,'Oluk askısı'],pipeClamp:[8,'Kelepçe'],foundation:[0,'Temel'],foundationStep:[0,'Basamak'],foundationSide:[0,'Beton kenarı'],foundationLanding:[0,'Sahanlık'],
  gableVent:[6,'Baş makas menfezi'],woodTrim:[2,'Cephe latası'],wallPanel:[1,'Duvar panosu'],wallJoint:[1,'Birleşim'],hCover:[1,'H kapak'],post:[1,'Dikme'],beam:[1,'Kiriş'],wall:[1,'Duvar'],
  steelDoorSTL:[2,'Kapı'],doorSTL:[2,'Kapı'],opening:[2,'Doğrama'],door:[2,'Kapı'],windowSTL:[2,'Pencere'],
  rail:[3,'Korkuluk'],chassis:[3,'Ara kat karkası'],deck:[3,'Döşeme'],band:[3,'Kat bandı'],stair:[3,'Merdiven'],
  insulation:[3,'Ara kat taş yünü'],outsidePost:[3,'Sahanlık direği'],outsideLanding:[3,'Sahanlık karkası'],outsideSurface:[3,'Sahanlık yüzeyi'],outsideFlight:[3,'Dış merdiven taşıyıcısı'],outsideTreads:[3,'Dış merdiven basamakları'],outsideHand:[3,'Merdiven korkuluğu'],outsideGuard:[3,'Balkon korkuluğu'],
  jobFrame:[1,'İç taşıyıcı'],jobTie:[4,'Travers'],jobGuard:[2,'Ferforje'],jobFixture:[8,'Tefriş'],
  trussU:[4,'Makas üst başlığı'],omegaPurlin:[5,'Omega aşık'],cladding:[6,'Makas alnı'],gableOmega:[6,'Alın omega'],
  shingle:[6,'Shingle'],roofLayer:[6,'Çatı alt katmanı'],roofLayerEdge:[6,'Katman kenarı'],trapezProfile:[6,'Trapez sac'],ceiling:[7,'Tavan'],
  vergeBottom:[8,'Eğimli saçak altı'],vergeLip:[8,'Alın V'],vergeTrim:[8,'Alın V üst kanadı'],vergeFold:[8,'Alın V dönüşü'],vergeEnd:[8,'Alın V dere ucu'],soffitCorner:[8,'Saçak köşesi'],fascia:[8,'Saçak sacı'],soffit:[8,'Saçak altı'],rainDownpipe:[8,'İniş borusu'],rainGutter:[8,'Oluk'],pipeClamp:[8,'Kelepçe'],gutterHanger:[8,'Oluk askısı']
 };
 // Build the review from floor-local model geometry and the same take-off used by the editor.
 // No source IDs, customer fields, unit costs or internal adjustment comments leave pack().
 const tr=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const jointNames={kose:'Köşe direği',H:'Düz H',H3:'Üçlü H',U:'Çektirme U',X:'Dörtlü H'};
 const round=v=>Math.round(v*1000)/1000;
 const seq=i=>String(i).padStart(2,'0');
 function splitAt(poly,d){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],x=d(a),y=d(b);
   if(x>=-1e-7)out.push(a);
   if((x>1e-7&&y<-1e-7)||(x<-1e-7&&y>1e-7)){
    const t=x/(x-y);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
   }
  }return out;
 }
 function prepareFloor(scene,model,ledger,idx){
  const floor=ledger.floors[idx]||'',start=ledger.rows.length;
  let stock;
  try{stock=LoadingList.calculate();stock.rows=stock.rows.filter(r=>!r.inPanel)}catch{ledger.warnings.push((floor?floor+' · ':'')+'Malzeme listesi okunamadı. Metrajı kontrol edin.');return}
  if(stock.orphan?.length)ledger.warnings.push((floor?floor+' · ':'')+stock.orphan.length+' eski metraj düzenlemesi yeniden kontrol edilmeli.');
  for(const warning of stock.jobIssues||[])if(typeof warning==='string')ledger.warnings.push((floor?floor+' · ':'')+warning);
  const onSite=new Set(),paired=new Set(),catalog=new Map(),refs=new Map(),byKind=new Map(),cuts=new Map(),frames=[],geo=scene.items.filter(f=>f.kind!=='wallTopOmega').map(f=>({...f,
    ...(f.reviewPanel?{reviewPanel:{...f.reviewPanel}}:{}),
    ...(f.reviewJoint?{reviewJoint:{...f.reviewJoint}}:{})
  }));
  const pair=(id,i)=>{if(!id)return;if(!refs.has(id))refs.set(id,new Set());refs.get(id).add(i)};
  const group=(k,i)=>{if(!byKind.has(k))byKind.set(k,new Set());byKind.get(k).add(i)};
  const windowPanels=new Map();
  let ridge,lowerRidge;
  for(const [j,r] of stock.rows.entries()){
   const i=start+j,qty=Number.isFinite(r.qty)?r.qty:null;
   const row={name:r.name,size:r.size||'',unit:r.unit||'',qty,group:r.group,calc:r.calculated??null,spare:r.zLengthMm!=null||r.placement?LoadingCore.shipment(r).spare:r.spare||0,status:r.status||'',level:floor,
    pending:qty===null||!!r.stale||/geçici|teyi[td]|kontrol|bekliyor|belirsiz|seçilmedi/i.test(r.status+' '+r.size),steps:[]};
   ledger.rows.push(row);
   for(const s of r.sources||[]){
    pair(s.id,i);
    if(s.panelHost){
     pair(s.panelHost,i);
     windowPanels.set(s.panelHost,s.openPanelRule.splitWindow.label);
     row.note=r.warning;
    }
    if(s.purlinRule)pair(s.purlinRule.id,i);
    if(s.purlinRule?.half)row.note=r.halfSummary;
    if(s.frame){frames.push([s.frame,i]);if(r.frameNote)row.note=r.frameNote;}
    if(s.roofTransfer==='ridge-stock'&&s.ridgeStock){ridge=s.ridgeStock;group('edge:ridge',i)}
    if(s.roofTransfer==='osb-ridge'&&s.ridgeStock)group('edge:ridge',i);
    if(s.roofTransfer==='special-ridge'&&s.ridgeStock){lowerRidge=s.ridgeStock;group('edge:special',i)}
    if(s.roofTransfer==='cover-total'&&s.total?.material)group('package:'+s.total.material,i);
    if(s.roofTransfer==='edge')group('edge:'+s.kind,i);
    if(s.stockRule?.siteStockMm||s.stockRule?.cutMm===625&&!s.stockRule.shortMm)onSite.add(s.id);
    if(s.cutBasis==='catalog-cut'){
     const mm=s.stockRule?.cutMm??s.openPanelRule?.cutMm;
     if(Number.isFinite(mm))catalog.set(s.panelHost||s.id,mm);
    }
    if(s.stockRule?.siteStockMm)row.note=r.warning;
    if(s.stockRule?.pairKey&&r.packing?.some(b=>b.site&&b.parts.length===2&&b.parts.some(p=>p.id===s.id)))paired.add(s.id);
    if(!row.issue&&s.stockRule?.rule==='solid-stock1250-ffd-v1')row.note='Hesap yerleşen parçaları, sevk kesim planındaki stok panoları sayar.';
    if(s.id==='gypsum-wall-screw')row.note='Kaplama alanına bağlı tahmin. Vidalar tek tek modellenmedi.';
    if(s.zRule){row.issue=r.warning;row.pending=true}
    if(/et teyi[td]/i.test(row.size))row.issue='Et kalınlığı teyit edilmeli';
    if(s.roofTransfer==='sandwich')row.note=r.warning;
    if(s.cut){
     const c=s.cut;if(!cuts.has(c.zoneId))cuts.set(c.zoneId,[]);
     cuts.get(c.zoneId).push({c,i});
    }
    if(s.openPanelRule?.type==='Belirlenmedi')row.pending=true;
    if(s.hRule&&s.hRule.ear==null)row.pending=true;
    if(s.omegaSpan?.review)row.pending=true;
    if(s.omegaSpan?.edgeRisk)row.issue='Kenara yakın omega. Modeldeki profil dudağını inceleyin.';
    if(s.omegaSpan?.stairTrim)row.issue='Merdiven kenarındaki oturma detayını doğrulayın.';
    if(s.id?.startsWith('hangers:'))pair(s.id.replace('hangers:','hanger:'),i);
    if(s.id?.startsWith('clamp:'))pair('clampref:'+s.id.slice(6),i);
    if(s.id?.startsWith('cap:verge:'))group('endCap',i);
    if(s.id?.startsWith('verge:'))for(const k of ['vergeLip','vergeTrim','vergeFold','vergeEnd'])group(k,i);
    if(s.id?.startsWith('sheet:omega:'))group('fascia',i);
    if(s.id==='roof-betopan')group('cladding',i);
    if(s.id==='ceiling-mini-h')group('miniRail',i);
    if(s.id==='roof-blanket')group('blanket',i);
    if(s.id==='gypsum:beyazTavan')group('ceiling:white',i);
    if(s.id==='gypsum:yesilTavan')group('ceiling:green',i);
    if(s.id==='gypsum:verTavan')group('ceiling:veranda',i);
   }
  }
  const base=Number(G.foundation?.height||0),top=base+Number(G.opt.h||250);
  const segment=new Map(G.segs.map(s=>[s.id,s])),node=new Map(G.nodes.map(n=>[n.id,n]));
  const pto=(a,b,k)=>[a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k];
  // Visual rails only. No stock length is used to position a part or generate another takeoff.
  function rail(id,kind,name,a,b,k,z,depth,rows,detail,shape='omega'){
   if(!a||!b||![a.x,a.y,b.x,b.y,k,z].every(Number.isFinite))return;
   if(kind==='topRail'&&G.roofs.some(q=>q.porch||q.compound?.version===4)){
    const span=Math.hypot(a.x-b.x,a.y-b.y);
    const trim=(p,q)=>{
     const n=G.nodes.find(v=>Math.hypot(v.x-p.x,v.y-p.y)<.01);
     if(!n||span<=10)return p;
     const lines=G.segs.filter(l=>l.n1===n.id||l.n2===n.id);
     const other=G.nodes.find(v=>Math.hypot(v.x-q.x,v.y-q.y)<.01);
     if(!other||!lines.some(l=>l.tip==='veranda'&&[l.n1,l.n2].includes(other.id)))return p;
     const [x,y]=pto(p,q,5/span);return {x,y};
    };
    [a,b]=[trim(a,b),trim(b,a)];
    const clear=Math.hypot(a.x-b.x,a.y-b.y);
    if(clear<span-.01)detail='Aks '+tr(span)+' cm · Yüzler arası '+tr(clear)+' cm · Kesimi teyit edin.';
   }
   const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
   if(L<.01||k<=0)return;
   // Split at changes in ceiling level without adding stock or extra installation steps.
   let elevation=()=>z;
   if(['omega60','miniRail','topRail'].includes(kind)){
    const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const edge=kind==='topRail';
    const split=f=>{
     if(!(f>1e-6&&f<1-1e-6))return false;
     const c={x:a.x+dx*f,y:a.y+dy*f};
     rail(id,kind,name,a,c,k,z,depth,rows,detail,shape);
     rail(id,kind,name,c,b,k,z,depth,rows,detail,shape);return true;
    };
    for(const bay of G.roofs.filter(q=>q.autoBay)){
     const u=RoofCore.untransform(bay,a),v=RoofCore.untransform(bay,b),f=u.y/(u.y-v.y),x=u.x+(v.x-u.x)*f;
     if(x>=0&&x<=bay.w&&f>1e-6&&f<1-1e-6){
      const lengths=[f,1-f].map(q=>tr(q*L*10)).join(' + ');
      detail='Yatay parçalar '+lengths+' mm · Kot farkı '+tr(top-base-bay.h)+' cm. Dönüş ve kesim teyidi gerekir.';
      if(split(f))return;
     }
     const m=RoofCore.untransform(bay,mid);
     if(m.x>=0&&m.x<=bay.w&&m.y>0&&m.y<=bay.d+.01)z=Math.min(z,base+bay.h);
    }
    const zone=G.roofs.find(q=>q.compound?.version===4&&q.compound.part===5);
    if(zone){
     const t=zone.compound.t,l=t.x+t.a-t.wall,r=t.x+t.b+t.wall,start=t.y+t.foot;
     if(mid.x>=l&&mid.x<=r){
      if(split((start-a.y)/dy))return;
      if(mid.y>start){
       if(edge&&Math.min(a.y,b.y)>=t.y+t.depth-t.wall/2-.01)z=Math.min(z,base+CompoundGable.bearing(t,zone)-t.beam);
       elevation=p=>Math.min(z,base+t.base-Math.max(0,p.y-start)*t.pitch/100);
      }
     }
    }
    for(const q of G.roofs.filter(q=>q.porch?.type==='single')){
     const m=RoofCore.untransform(q,mid);
     if(m.x>=0&&m.x<=q.w&&m.y>=0&&m.y<q.d+.01)z=Math.min(z,base+q.wallTop-(edge?10:0));
    }
    for(const q of G.roofs.filter(q=>q.porch?.type==='return')){
     if(!edge&&mid.y>=q.y&&mid.x>=q.x&&mid.x<=q.x+q.w){
      if(split((q.y-a.y)/dy))return;
      z=Math.min(z,base+q.wallTop);
     }
     if(edge&&mid.y>=q.y&&mid.x>=q.x&&mid.x<=q.x+q.w)z=Math.min(z,base+q.wallTop-10);
    }
   }
   const pt=(p,n,v)=>({x:p.x-dy/L*n,y:p.y+dx/L*n,z:elevation(p)+v});

   const h=k/2,t=.10,d=depth;
   const strips=shape==='mini'?[[-h,h,-.1,0]]:
    shape==='base'?[[-h,h,0,t],[-h,-h+t,t,d],[h-t,h,t,d]]:
    [[-h,h,-t,0],[-h,-h+t,-d,0],[h-t,h,-d,0],[-h-1.2,-h,-d,-d+t],[h,h+1.2,-d,-d+t]];
   for(const [l,r,bot,up] of strips){
    const v=[a,b].flatMap(p=>[pt(p,l,bot),pt(p,r,bot),pt(p,r,up),pt(p,l,up)]);
    for(const ids of [[0,1,2,3],[7,6,5,4],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
     geo.push({kind,partId:id,jobLabel:name,jobDetail:detail||('Hat '+tr(L)+' cm'),guide:true,mat:rows,line:[a.x,a.y,b.x,b.y,k],poly:ids.map(i=>v[i]),color:'#a5b2b9'});
    }
   }
  }
  function addRails(){
   if(!isPref())return;
   const roofEdges=new Set(geo.filter(f=>f.kind==='gableOmega').map(f=>f.segmentId));
   const bayLevels=window.AutoBay?.levels(G);
   const runs=pfAnaliz().runs,profiles=new Map(omegaProfilesForPlan(runs).map(x=>[x.id,x]));
   const byId=id=>[...(refs.get(id)||[])];
   let bNo=0,oNo=0,zNo=0;
   for(const r of stock.rows)for(const s of r.sources||[]){
    const id=s.id||'',wid=s.frameRule?.widthMm;
    if(id.startsWith('frame:')){
     if(s.bay){
      rail(id,'footRail','Balkon alt çerçevesi · '+s.bay.code,s.bay.a,s.bay.b,Number(wid)/10,base,3,byId(id),'Net '+tr(s.frameRule.lengthCm)+' cm · Flanş uçlarını kontrol edin','base');
      continue;
     }
     const wall=segment.get(id.slice(6));if(!wall)continue;
     const a=node.get(wall.n1),b=node.get(wall.n2);
     if(!a||!b)continue;
     rail(id,'footRail','Alt çerçeve · AÇ'+seq(++bNo),a,b,Number(wall.k),base,3,byId(id),'Aks '+tr(Math.hypot(a.x-b.x,a.y-b.y))+' cm · '+tr(wid||wall.k*10)+' mm'+(s.balconyNetCm?' · Balkon pano hattı '+tr(s.balconyNetCm)+' cm net · Çerçeve kesimini teyit edin.':''),'base');
    }else if(s.omegaSpan){
     const {a,b,netMm}=s.omegaSpan;
     rail(id,'omega60','60 mm omega · O'+seq(++oNo),a,b,6,top,3,byId(id),s.omegaSpan.outerEnds?'Kiriş dış yüzü · Net açıklık '+tr(s.omegaSpan.clearMm)+' mm · Yerleşim '+tr(netMm)+' mm · Hesaplanan kesim '+tr(s.omegaSpan.mm)+' mm · Kiriş üstü profille birleşimi ve kesimi kontrol edin.':'Net '+tr(netMm)+' mm');
    }else if(s.zRule){
     // A single ribbon marks the path beneath the cap before the verge skin is fitted.
     // It carries no manufacturing cross-section, joint offsets or cutting dimensions.
     const {p,q,type,lengthMm,zoneId}=s.zRule;
     const zone=G.roofs.find(z=>z.id===zoneId),slope=(q.z-p.z)/Math.hypot(q.x-p.x,q.y-p.y);
     const drop=zone?PurlinAssembly.seatDepth(zone,slope):4;
     const at=(v,d)=>({x:v.x,y:v.y,z:base+v.z-d});
     geo.push({kind:'zRail',partId:id,guide:true,jobLabel:'Baş makas Z sacı · Z'+seq(++zNo),mat:byId(id),
      jobDetail:(type==='step'?'Kot farkı üst kenarı':'Alın V eğimi')+' · '+tr(lengthMm)+' mm · Hat gösterimi. Kesit ve büküm teyit bekliyor.',
      color:'#197b79',poly:[at(p,drop),at(q,drop),at(q,drop+3),at(p,drop+3)]});
    }else if(id.startsWith('omega:')&&s.omegaRule){
     const key=id.slice(6),pr=profiles.get(key),wall=segment.get(key);
     if(!pr||roofEdges.has(key))continue;
     let a=pr.a||node.get(wall?.n1),b=pr.b||node.get(wall?.n2);
     if(!a||!b)continue;
     const k=s.omegaRule.widthMm/10,localTop=bayLevels?.seg.has(key)?base+bayLevels.seg.get(key):top;
     {
      const spans=pr.panelSpans??[[a,b]];
      if(!spans?.length){ledger.warnings.push('Duvar omegası için pano sınırı bulunamadı.');continue}
      for(const [p,q] of spans){
       const length=Math.hypot(p.x-q.x,p.y-q.y);
       rail(id+':'+oNo,'topRail',pr.name+' · O'+seq(++oNo),p,q,k,localTop,3,byId(id),(pr.beamCode?pr.beamCode+' · ':'')+'Metraj hattı '+tr(length)+' cm · '+tr(k*10)+' mm');
      }
     }
    }
   }
   let n=0;
   const ceil=CeilingPanels.build();
   for(const l of ceil.lines.filter(l=>l.kind==='miniH'))rail('mini:'+n,'miniRail','Mini H · MH'+seq(++n),l.p,l.q,1.7,base+l.p.z-.05,.1,[...(byKind.get('miniRail')||[])],'Tavan birleşim hattı '+tr(l.length*100)+' cm','mini');
  }
  try{addRails()}catch{ledger.warnings.push((floor?floor+' · ':'')+'Profil hatlarının bir kısmı oluşturulamadı.')}
  const special=new Map();
  for(const f of geo)if(f.kind==='trussU'&&!special.has(f.asikId)){
   const t=frames.find(([v])=>v.p&&G.roofs.some(z=>z.id===v.zoneId&&f.asikId===v.zoneId+'-'+RoofCore.untransform(z,v.p).x));
   if(t)special.set(f.asikId,t[1]);
  }
  const area=ps=>Math.abs(ps.reduce((v,p,i)=>{let q=ps[(i+1)%ps.length];return v+p.x*q.y-p.y*q.x},0)/2);
  function sheetDetail(c){
   const v=c.sandwich;
   if(!v)return (c.coveredWidth?'Planda kapattığı en '+tr(c.coveredWidth*10)+' mm · Levha ':'')+tr(c.width)+' × '+tr(c.length)+' cm · Kesim taslağı';
   const text=['Panel #'+v.sheet,'Planda kapattığı en '+tr(v.widthMm)+' mm','Kesim '+tr(c.length*10)+' mm'];
   if(v.edge)text.push(v.edge+' kenar · L'+seq(v.other)+' ile aynı panel · Ortada '+tr(v.restMm)+' mm');
   else if(v.marginMm&&(c.strip===1||c.strip===lastStrip.get(c.face)))text.push('Alın V altında '+tr(v.marginMm)+' mm');
   if(v.stockMm)text.push((v.short?'Yetersiz boy ':'Sevk boyu ')+tr(v.stockMm)+' mm');
   return text.join(' · ');
  }
  const lastStrip=new Map();
  for(const rows of cuts.values())for(const {c} of rows)if(c.sandwich)lastStrip.set(c.face,Math.max(lastStrip.get(c.face)||0,c.strip));
  function sheets(f){
   // Split the visible corrugation along the actual sheet footprints; on an unsupported
   // polygon fall back to the intact face rather than lose or duplicate any surface.
   const stripes=cuts.get(f.zone)||[],out=[];
   const surf=area(f.poly);
   if(!surf||!stripes.length)return;
   for(const {c,i} of stripes){
    if(c.material!==(f.reviewCover||'trapez')||f.reviewFace&&c.face!==f.reviewFace)continue;
    for(const clip of c.polygons||[]){
     let poly=f.poly;
     const center=clip.reduce((v,p)=>({x:v.x+p.x/clip.length,y:v.y+p.y/clip.length}),{x:0,y:0});
     for(let j=0;j<clip.length&&poly.length>=3;j++){
      const a=clip[j],b=clip[(j+1)%clip.length],side=p=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
      const sign=Math.sign(side(center));
      if(sign)poly=splitAt(poly,p=>sign*side(p));
     }
     if(poly.length>=3&&area(poly)>.000001)out.push({...f,poly,mat:[i],partId:'sheet:'+c.zoneId+'-'+c.face+'-'+c.number,jobLabel:(f.reviewCover?model.materials.find(m=>m.id===f.reviewCover)?.name||'Çatı örtüsü':'Trapez sac')+' · L'+seq(c.number),jobDetail:sheetDetail(c)});
    }
   }
   if(out.length&&Math.abs(out.reduce((a,p)=>a+area(p.poly),0)-surf)<.0001)return out;
  }
  function caps(f){
   if(!ridge||f.edgeType!=='ridge')return;
   // An edge may be split by an adjoining roof. Match the physical line
   // before numbering pieces, so separate ridges never share a stock pitch.
   const candidates=ridge.runs.filter(a=>a.zoneIds?.includes(f.zone)&&a.qty>0&&a.qty<5000&&a.p&&a.q&&a.lengthMm>0);
   const run=candidates.length===1?candidates[0]:candidates.find(a=>{
    const [x,y]=a.p,dx=a.q[0]-x,dy=a.q[1]-y,L=Math.hypot(dx,dy);
    if(L<1)return false;
    const offsets=f.poly.map(p=>((p.x*10-x)*dy-(p.y*10-y)*dx)/L);
    const positions=f.poly.map(p=>((p.x*10-x)*dx+(p.y*10-y)*dy)/L);
    return Math.min(...offsets)<.01&&Math.max(...offsets)>-.01&&Math.min(...positions)<L-.01&&Math.max(...positions)>.01;
   });
   if(!run)return;
   const line=ridge.runs.indexOf(run),offset=ridge.runs.slice(0,line).reduce((n,r)=>n+r.qty,0);
   const [x,y]=run.p,dx=run.q[0]-x,dy=run.q[1]-y,L=Math.hypot(dx,dy);
   if(L<1)return;
   const pos=p=>((p.x*10-x)*dx+(p.y*10-y)*dy)/L,out=[],lap=run.lapMm??ridge.lapMm,pitch=ridge.stockMm-lap;
   if(!(pitch>0))return;
   for(let n=0;n<run.qty;n++){
    let poly=n?splitAt(f.poly,p=>pos(p)-n*pitch):f.poly;
    if(n+1<run.qty)poly=splitAt(poly,p=>(n+1)*pitch-pos(p));
    if(poly.length>=3&&area(poly)>1e-5)out.push({...f,poly,partId:'ridge:'+(ridge.runs.length===1?f.zone:'line-'+line)+':'+n,jobLabel:'Düz mahya · M'+seq(offset+n+1),jobDetail:(n+1)+' / '+run.qty+' · Hat '+(line+1)+' · '+tr(run.lengthMm/10)+' cm'+(run.qty>1?' · Bindirme '+tr(lap)+' mm':' · Eksiz'),guide:true});
   }
   if(out.length&&Math.abs(out.reduce((a,p)=>a+area(p.poly),0)-area(f.poly))<.0001)return out;
  }
  // The closed web covers the purlin ends. Both schematic returns point into the roof.
  // Read the installed lip, including rotated and stepped edges, rather than guessing from winding.
  const lips=geo.filter(t=>t.kind==='vergeLip');
  let capsNo=0;
  for(const r of stock.rows)for(const source of r.sources||[])if(source.capRule&&source.vergeRule){
   const {p,q,lengthMm,zoneId}=source.vergeRule;
   if(!p||!q||!Number.isFinite(p.z+q.z))continue;
   const span=Math.hypot(p.x-q.x,p.y-q.y);if(span<.1)continue;
   const id='end-cap:'+ ++capsNo,zone=G.roofs.find(z=>z.id===zoneId);
   const lip=lips.find(t=>t.zone===zoneId&&t.pickEdge===[t.edgeType,p.x,p.y,q.x,q.y].join('/'));
   const nx=(p.y-q.y)/span,ny=(q.x-p.x)/span;
   const dir=lip&&Math.sign((p.x-lip.poly[0].x)*nx+(p.y-lip.poly[0].y)*ny);
   if(!dir||!zone){
    ledger.warnings.push('AK'+seq(capsNo)+' · Alın V iç yüzü doğrulanamadı. Kapama U konumunu kontrol edin.');
    continue;
   }
   const top=PurlinAssembly.layerDepth(zone),bottom=PurlinAssembly.seatDepth(zone,(q.z-p.z)/span);
   const v=[p,q].flatMap(t=>[top,bottom].flatMap(d=>[0,2].map(u=>({x:t.x+dir*nx*u,y:t.y+dir*ny*u,z:t.z+base-d}))));
   for(const ix of [[0,1,5,4],[0,2,6,4],[2,3,7,6]]){
    geo.push({kind:'endCap',partId:id,guide:true,jobLabel:'Aşık kapama U · AK'+seq(capsNo),jobDetail:'Alın V içi · Aşık uçları · '+tr(lengthMm/10)+' cm · Şematik',mat:[...(refs.get(source.id)||[])],color:'#9aa7ad',poly:ix.map(i=>v[i])});
   }
  }
  // Keep room boundaries and holes. These layers only illustrate the area to cover.
  if(isPref()){
   const original=geo.filter(f=>f.kind==='wallPanel'&&f.layer==='betopan');
   const rooms=G.rooms.map(room=>({room,poly:odaIcGeometri(room)?.poly})).filter(o=>o.poly?.length);
   for(const [j,row] of stock.rows.entries()){
    const s=row.sources?.[0];
    if(!s?.gypsumRule?.field?.endsWith('Duvar'))continue;
    const green=s.gypsumRule.field==='yesilDuvar';
    for(const {room,poly} of rooms){
     if(room.tip==='veranda'||!odaDuvarAlci(room)||!!ALCI.ISLAK[room.tip]!==green)continue;
     for(const f of original){
      const a=f.poly[0],b=f.poly[1];if(!f.poly.some(t=>Math.abs(t.z-a.z)>.01))continue;
      const span=Math.hypot(b.x-a.x,b.y-a.y);if(span<1)continue;
      const nx=(a.y-b.y)/span,ny=(b.x-a.x)/span;
      for(let k=0;k<poly.length;k++){
       const u=poly[k],v=poly[(k+1)%poly.length],dx=v.x-u.x,dy=v.y-u.y,L=Math.hypot(dx,dy);
       if(L<.01||Math.abs(nx*dx+ny*dy)>.005||Math.abs((a.x-u.x)*nx+(a.y-u.y)*ny)>.55)continue;
       const along=p=>((p.x-u.x)*dx+(p.y-u.y)*dy)/L;
       const path=splitAt(splitAt(f.poly,along),p=>L-along(p));
       if(path.length<3)continue;
       const sign=RoofCore.pointIn(poly,{x:(u.x+v.x)/2+nx,y:(u.y+v.y)/2+ny})?1:-1;
       const mats=[start+j];if(green)mats.push(...(refs.get('gypsum-wall-screw')||[]));
       geo.push({kind:'lining',partId:'lining:'+room.id+':'+k,jobLabel:roomLabel(room)+' · Duvar kaplaması '+(k+1),guide:true,mat:mats,jobDetail:row.name+' · Yüzey gösterimi',color:green?'#a9c4ae':'#efeee8',poly:path.map(p=>({...p,x:p.x+nx*sign*.25,y:p.y+ny*sign*.25}))});
       break;
      }
     }
    }
   }
   const ceilings=geo.filter(f=>f.kind==='ceiling');
   if(byKind.has('blanket'))for(const c of ceilings)if(!c.outsideCeiling){
    geo.push({kind:'blanket',partId:'blanket:'+(c.areaId||'0'),guide:true,mat:[...byKind.get('blanket')],jobLabel:'Çatı şiltesi · '+(c.roomLabel||'Tavan'),jobDetail:'Örtülen alan · Temsili yüzey',color:'#dbc593',poly:c.poly.map(p=>({...p,z:p.z+.15}))});
   }
  }
  function boards(f){
   const box=f.cell;if(!box||!f.areaId||!f.poly.every(p=>Number.isFinite(p.z)))return;
   const {xmin,ymin,dx,dy}=box,range=(k,b,d)=>[Math.floor((Math.min(...f.poly.map(p=>p[k]))-b)/d),Math.floor((Math.max(...f.poly.map(p=>p[k]))-b)/d)];
   const [a,b]=range('x',xmin,dx),[c,d]=range('y',ymin,dy),out=[];
   if((b-a+1)*(d-c+1)>2000)return;
   for(let u=a;u<=b;u++)for(let v=c;v<=d;v++){
    const x=xmin+u*dx,y=ymin+v*dy;
    let poly=splitAt(splitAt(f.poly,p=>p.x-x),p=>x+dx-p.x);
    poly=splitAt(splitAt(poly,p=>p.y-y),p=>y+dy-p.y);
    if(poly.length>=3&&area(poly)>1e-6)out.push({...f,poly,partId:'ceiling:'+f.areaId+':'+u+':'+v,jobLabel:(f.roomLabel||'Tavan')+' · Tavan '+(u+1)+'/'+(v+1),jobDetail:(f.outsideCeiling?'Yeşil alçıpan · ':'')+'Yerleşim modülü '+tr(dx)+' × '+tr(dy)+' cm'});
   }
   if(out.length&&Math.abs(out.reduce((a,p)=>a+area(p.poly),0)-area(f.poly))<.0001)return out;
  }
  const next=[];
  // One location strip per continuous lower joint. No section or stock joints
  // are inferred from the marker. Use the same 3D endpoints as the takeoff.
  for(const [j,run] of (lowerRidge?.runs||[]).entries()){
   const pt=([x,y,z])=>({x:x/10,y:y/10,z:z/10}),a=pt(run.p),b=pt(run.q);
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   if(len<.001)continue;
   const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2};
   const shift=(v,w)=>({x:v.x-dy*w/len,y:v.y+dx*w/len});
   const plane=model.faces.find(f=>[a,b].every(v=>Math.abs(RoofCore.height(f,v)-v.z)<.001)&&
    [1,-1].some(d=>RoofCore.contains(f.poly,shift(mid,d*.001))));
   if(!plane)continue;
   const sign=RoofCore.contains(plane.poly,shift(mid,.001))?1:-1;
   const trapez=G.roofs.find(z=>z.id===plane.zoneId)?.material==='trapez';
   const lift=base+(trapez?Math.max(3.3,RoofCore.ribHeight*Math.hypot(1,plane.a,plane.b)+.25):.4);
   const at=(v,w)=>{const t=shift(v,w*sign);return {...t,z:RoofCore.height(plane,t)+lift}};
   const width=Math.min(5,len/10);
   geo.push({kind:'ridgeCap',edgeType:'special',zone:plane.zoneId,partId:'special-ridge:'+j,
    guide:true,jobLabel:'Özel mahya · B'+seq(j+1),color:'#8e6952',
    jobDetail:'Cumba alt birleşimi · '+tr(run.lengthMm)+' mm · '+(run.review?'En az '+run.qty+' boy, ek payını doğrulayın':'1 boy')+' · Konum şematik',
    poly:[at(a,0),at(b,0),at(b,width),at(a,width)]});
  }
  const bayHeights=new Map(stock.rows.flatMap(r=>r.sources||[]).filter(s=>s.bayHeightMm).map(s=>[s.id,s.bayHeightMm]));
  for(let f of geo){
   if(f.reviewSlot){f={...f,...f.reviewSlot,openingId:null}}
   const id=f.partId||'',as=f.asikId,k=f.kind,mat=new Set(f.mat||[]);
   for(const r of [id,f.openingId,as,k==='gutterHanger'?id.split(':').slice(0,-1).join(':'):'',k==='pipeClamp'?'clampref:'+id.slice(5).split(':clamp')[0]:'',k==='gableOmega'?'omega:'+f.segmentId:''])for(const i of refs.get(r)||[])mat.add(i);
   if(id.startsWith('bayHeader:')){
    for(const i of refs.get('roof-edge:bayWall:'+id.slice('bayHeader:'.length))||[])mat.add(i);
   }
   if(k==='post'||k==='beam'){
    const key=k==='post'?'veranda:'+f.sourceNodeId:k==='beam'?'beam:'+f.sourceSegmentId:null;
    if(k==='post'&&node.has(f.sourceNodeId)){
     const at=window.CompoundGable?.verandaAt(G,node.get(f.sourceNodeId));
     if(at){f.partId='porch-post:'+at.id;f.jobLabel=at.label+' · Direkler'}
    }
    if(k==='beam'&&f.roomId)f.partId='porch-beam:'+f.roomId;
    if(key)for(const i of refs.get(key)||[]){
     mat.add(i);const row=ledger.rows[i];row.pending=true;
     row.note=stock.rows[i-start]?.warning||row.note||'Yerleşim ve mesnet teyidi gerekiyor.';f.jobDetail=row.note;
    }
   }
   if(special.has(as))mat.add(special.get(as));
   for(const i of byKind.get(k==='ridgeCap'?'edge:'+f.edgeType:k==='ceiling'?k+':'+(f.outsideCeiling?'veranda':f.gypsum):k)||[])mat.add(i);
   f.mat=[...mat];
   const bayHeight=bayHeights.get(id);
   if(bayHeight)f.jobDetail='Cumba yerleşimi '+bayHeight+' mm · Stok ölçüsü ayrı. Net kesimi teyit edin.';
   if(windowPanels.has(id))f.jobDetail=windowPanels.get(id)+' · Metal kasa şematik, iç ölçüyü doğrulayın';
   if(f.reviewPanel&&onSite.has(id))f.reviewPanel.fieldCut=true;
   if(f.reviewPanel&&paired.has(id))f.reviewPanel.pairedCut=true;
   if(f.reviewPanel&&catalog.has(id))f.reviewPanel.cutMm=catalog.get(id);
   if(k==='wallJoint'&&f.reviewJoint)f.reviewJoint.spec=ledger.rows[f.mat[0]]?.size||'';
   if(k==='shingle'||f.reviewCover){
    const cover=f.reviewCover||'shingle';
    for(const i of byKind.get('package:'+cover)||[])mat.add(i);
    f.mat=[...mat];
   }
   if(k==='trapezProfile'||k==='ridgeCap'||f.reviewCover){
    const result=k==='ridgeCap'?caps(f):sheets(f);
    if(result){next.push(...result);continue;}
   }
   if(k==='ceiling'){const results=boards(f);if(results){next.push(...results);continue}}
   if(k==='gableOmega')f.partId='omega:'+f.segmentId;
   if(f.mountedGable&&f.omegaPocket){
    f.partId='gable-board:'+f.zone+':'+f.gableEdge;
    f.jobLabel='Baş makas Betopanı · '+f.omegaPocket.label;
    const s=f.omegaPocket;
    f.jobDetail='Betopan '+tr(s.thickness*10)+' mm · Omega yuvası '+tr(s.mouthMm)+' mm · Alt kıvrıma geçme '+tr(s.insertMm)+' mm';
   }
   if(f.mountedGable&&!f.shedEnd&&isPref()){
    const roof=G.roofs.find(z=>z.id===f.zone);
    if(roof?.type==='besik'&&!roof.autoBay){
     if(!f.jobLabel&&roof.name)f.jobLabel='Baş makas Betopanı · '+roof.name;
     f.jobDetail=[f.jobDetail,'Betopan makasın üst başlığında biter. Aşıklar üzerinden geçer.'].filter(Boolean).join(' · ');
    }
   }
   if(f.seatConflict)f.jobDetail='Omega yuvaları farklı düzlemlerde. Oturmayı kontrol edin.';
   next.push(f);
  }
  scene.items=next;
 }
 // Project the existing model at the lower chord end. No joint, support or fastener is inferred.
 function trussEnd(faces){
  const bottom=faces.filter(f=>f.steelWeb==='lower');if(!bottom.length)return;
  let len=0,ux,uy,origin;
  for(const f of bottom)for(const [i,a] of f.poly.entries()){
   const b=f.poly[(i+1)%f.poly.length];
   const L=Math.hypot(a.x-b.x,a.y-b.y);
   if(L>len){len=L;ux=(b.x-a.x)/L;uy=(b.y-a.y)/L;origin=a}
  }
  if(!len)return;
  const x=p=>10*((p.x-origin.x)*ux+(p.y-origin.y)*uy);
  const axis=Math.min(...bottom.flatMap(f=>f.poly.map(x)));
  const top=Math.max(...bottom.flatMap(f=>f.poly.map(p=>p.z)));
  let gap=Infinity;
  const paths=[];
  for(const face of faces){
   const pts=face.poly.map(p=>[x(p)-axis,(p.z-top)*10]);
   if(!face.steelWeb)for(const [i,[a,b]] of pts.entries()){
    const [c,d]=pts[(i+1)%pts.length];
    if(Math.abs(a)<.001)gap=Math.min(gap,b);
    if(a*c<0)gap=Math.min(gap,b+(d-b)*a/(a-c));
   }
   if(Math.min(...pts.map(p=>p[0]))>425||Math.max(...pts.map(p=>p[0]))< -120)continue;
   if(Math.abs(pts.reduce((sum,[u,v],i)=>{const [a,b]=pts[(i+1)%pts.length];return sum+u*b-v*a},0))<.005)continue;
   paths.push([face.steelWeb||'upper',pts.map(([a,b])=>[round(a),round(b)])]);
  }
  if(paths.length&&Number.isFinite(gap))return {gap:round(gap),paths};
 }
 // Each floor's wall is walked once. Profiles are inserted at the boundary of the
 // corresponding slot. No synthetic H is created at an interior T connection.
 function arrange(parts){
  const result=[],bins=new Map();
  for(const p of parts){
   const f=p.faces[0],k=f.kind;
   p.kind=k;p.mat=[...new Set(p.faces.flatMap(s=>s.mat||[]))];p.guide=!!f.guide;
   if(f.line)p.line=f.line;
   if(k==='trussU'){
    p.heel=trussEnd(p.faces);
    if(p.heel?.gap>0)p.review={text:'Alt başlık ucunda düşey boşluk '+tr(p.heel.gap)+' mm. Birleşim detayı teyit edilmeli.'};
   }
   if(p.phase===0){
    p.kind='foundation';p.title=phases[0];
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
    for(const face of p.faces)for(const v of face.poly)for(const [i,a] of [v.x,v.y,v.z].entries()){
     lo[i]=Math.min(lo[i],a);hi[i]=Math.max(hi[i],a);
    }
    const entrance=p.faces.some(face=>face.kind==='foundationLanding'||face.kind==='foundationStep');
    p.detail=(entrance?'Giriş dahil dış sınır ':'Dış sınır ')+tr(hi[0]-lo[0])+' × '+tr(hi[1]-lo[1])+' cm · Kot '+tr(lo[2])+' – '+tr(hi[2])+' cm';
   }
   const level=p.level?p.level+' · ':'',base=Math.floor(p.step/4)*4;
   function stage(rank,label){p.step=rank;p.category=level+label}
   if(k==='lining')stage(4*Math.max(1,G.building?.levels?.length||1)+1.1,'İç duvar kaplamaları');
   if(k==='footRail')stage(base+.7,'Alt çerçeve');
   if(f.balconyId){stage(base+1.6,'Balkon duvarları');p.phase=f.balconyOrder;}
   if(k==='jobFrame'||k==='post'||k==='beam')stage(base+1.4,'Direk ve kirişler');
   if(k==='topRail')stage(base+2.7,'Duvar üstü profiller');
   if(k==='omega60')stage(base+2.8,'Tavan omega hatları');
   if(k==='gableOmega')stage(4*Math.max(1,G.building?.levels?.length||1)-1.3,'Duvar üstü profiller');
   if(k==='gableOmega'){p.title='Baş makas omegası';p.phase=1}
   if(k==='zRail')stage(4*Math.max(1,G.building?.levels?.length||1)+1.45,'Baş makas Z hatları');
   if(k==='ceiling'||k==='miniRail')stage(4*Math.max(1,G.building?.levels?.length||1)+1.15,'Tavan ve birleşimler');
   if(k==='cladding'||k==='gableVent')stage(4*Math.max(1,G.building?.levels?.length||1)+1.4,'Alın kaplaması');
   if(k==='endCap')stage(4*Math.max(1,G.building?.levels?.length||1)+1.5,'Aşık kapama profilleri');
   if(k==='blanket')stage(4*Math.max(1,G.building?.levels?.length||1)+1.3,'Çatı şiltesi');
   if(k==='ridgeCap'){
    const name=({ridge:'Düz mahya',hip:'Eğik mahya',valley:'Dere sacı',step:'Kot farkı sacı'})[f.edgeType]||'Çatı birleşimi';
    p.title=f.jobLabel||name;
    stage(4*Math.max(1,G.building?.levels?.length||1)+(['hip','ridge'].includes(f.edgeType)?(f.edgeType==='ridge'?31:30):1.7),['hip','ridge'].includes(f.edgeType)?'Mahya':'Çatı birleşimleri');
   }
   if(k==='trapezProfile'||f.reviewCover||k==='shingle')p.category=level+'Çatı kaplaması';
   if(k==='gutterHanger')p.step+=.05;
   if(k==='rainGutter')p.step+=.1;
   if(k==='rainDownpipe'||k==='pipeClamp')p.step+=.15;
   const key=p.step+'/'+p.category;
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push(p);
  }
  for(const items of [...bins.values()].sort((a,b)=>a[0].step-b[0].step)){
   const f=p=>p.faces[0],links=new Map(),runs=new Map(),done=new Set(),ids=new Map();
   function add(p){if(!done.has(p)){done.add(p);result.push(p)}}
   if(f(items[0]).balconyId)items.sort((a,b)=>f(a).balconyId.localeCompare(f(b).balconyId)||f(a).balconyOrder-f(b).balconyOrder);
   const panels=new Map(items.filter(a=>f(a).reviewPanel).map(p=>[f(p).storey?f(p).partId.slice(f(p).storey.length+1):f(p).partId,p]));
   const num=new Map();
   for(const p of items){
    const a=f(p),s=a.reviewPanel,j=a.reviewJoint;
    if(a.kind==='gableOmega')p.title+=' · '+seq(items.filter(q=>q.kind==='gableOmega').indexOf(p)+1);
    if(s){
     if(!runs.has(s.run))runs.set(s.run,[]);
     runs.get(s.run).push(p);
     p.line=[...s.line,s.k];p.code=a.panelLabel||'';
     p.detail=['Yerleşim '+tr(s.b-s.a)+' cm',tr(s.k)+' cm duvar',s.cutMm?'Katalog kesimi '+tr(s.cutMm)+' mm':'',s.pairedCut?'İki 400 mm parça aynı 1250 mm tam panodan montajda kesilir':s.fieldCut?'1250 mm tam panodan montajda kesilir':'',p.detail].filter(Boolean).join(' · ');
    }
    if(!j)continue;
    const n=(num.get(j.type)||0)+1;num.set(j.type,n);
    const code=({kose:'KD',H:'H',H3:'H3-',X:'H4-',U:'U'})[j.type]+seq(n);
    p.title=(jointNames[j.type]||'Birleşim')+' · '+code;
    p.detail=[j.spec||('Duvar '+j.k+' cm'),p.detail&&(!(j.spec||'').includes(p.detail)||j.type==='U')?p.detail:''].filter(Boolean).join(' · ');
    const polygons=[],unique=new Set();
    for(const face of p.faces){
     const path=face.poly;if(path.length<3||path.some(v=>Math.abs(v.z-path[0].z)>.0001))continue;
     const pts=path.map(v=>[round(v.x),round(v.y)]),key=JSON.stringify(pts);
     if(!unique.has(key)){polygons.push(pts);unique.add(key)}
    }
    p.profile={type:j.type,at:j.at,code,polygons,panels:[],k:j.k};
    for(const rel of j.links){
     const q=panels.get(rel.id);
     if(!q)continue;
     if(!links.has(q))links.set(q,[]);
     links.get(q).push({p,at:rel.at,host:rel.host});p.profile.panels.push(q);
    }
   }
   const todo=[...runs.values()];
   for(const r of todo)r.sort((a,b)=>f(a).reviewPanel.a-f(b).reviewPanel.a);
   let tail;
   while(todo.length){
    let score=Infinity,at=0,reverse=false;
    for(let i=0;i<todo.length;i++)for(const rev of [false,true]){
     const q=rev?todo[i].at(-1):todo[i][0],s=f(q).reviewPanel;
     const [x,y]=s.line.slice(rev?2:0),match=(links.get(q)||[]).some(t=>done.has(t.p));
     const cost=(s.outside?0:1e7)+(match?0:1e5)+(tail?Math.hypot(x-tail[0],y-tail[1]):0);
     if(cost<score){at=i;reverse=rev;score=cost}
    }
    const run=todo.splice(at,1)[0];
    if(reverse)run.reverse();
    for(const q of run){
     const s=f(q).reviewPanel,mid=(s.a+s.b)/2;
     const ns=(links.get(q)||[]).sort((a,b)=>(a.at-b.at)*(reverse?-1:1));
     for(const a of ns)if(!a.host&&(reverse?a.at>mid:a.at<mid))add(a.p);
     add(q);
     for(const a of ns)add(a.p);
     tail=s.line.slice(reverse?0:2,reverse?2:4);
    }
   }
   for(const p of items)add(p);
  }
  return result;
 }
 function ledgerSummary(data,ledger){
  for(const [i,p] of data.list.entries())for(const j of p.mat||[]){
   const row=ledger.rows[j];if(!row)continue;
   row.steps.push(i);
   if(p.joint){
    row.pending=true;
    row.issue=({u:'U ölçüleri ve sac kalınlığını teyit edin',base:'Delik çapı, yeri ve ankrajı teyit edin',post:'Profil eti ve kesim boyunu teyit edin',front:'U ve kiriş kesimini teyit edin',side:'U, duvar ucu ve yan kiriş kesimini teyit edin'})[p.joint.role];
   }
   if(p.review){
    row.pending=true;row.issue=p.heel?'Makas uç birleşimini kontrol edin':'Aşık aralığını kontrol edin';
    (row.checkSteps??=[]).push(i);
   }
  }
  for(const row of ledger.rows){
   if(row.qty===0&&row.calc===0)continue;
   if(!row.steps.length)row.pending=true;
   if(['H','Üçlü H','Köşe direği','Çektirme U','Dörtlü H','Baş makas direği','Baş makas kirişi','Kiriş direği','Plan kirişi','Direk taban flanşı','Kiriş bağlantı U’su'].includes(row.name)&&
    (row.calc!==row.steps.length||row.qty!=null&&row.qty<row.steps.length)){row.issue='Model ve malzeme adedi farklı';row.pending=true;}
  }
  return {...data,materials:ledger.rows,warnings:ledger.warnings};
 }
 function collect(items,ledger){
  const roofLabels=new Map();
  if(window.RoofMount&&items.some(f=>f.asikId)){
   for(const z of RoofMount.capture().zones){
    const flags=new Map(),width=window.PurlinAssembly?.widthMm;
    // Compare parallel profiles only where their lengths also overlap on the same roof face.
    const byFace=new Map();
    for(const r of z.runs){
     if(r.pitchReview){
      const text=z.code+' '+r.pitchReview;
      flags.set(r.ref,{text,wide:true});
      if(ledger)ledger.warnings.push(text);
     }
     if(!byFace.has(r.face))byFace.set(r.face,[]);
     byFace.get(r.face).push(r);
    }
    for(const lines of byFace.values()){
     lines.sort((a,b)=>a.station-b.station);
     for(const [idx,r] of lines.entries()){
      const dx=r.q.x-r.p.x,dy=r.q.y-r.p.y,len=Math.hypot(dx,dy);
      if(!len)continue;
      const along=p=>((p.x-r.p.x)*dx+(p.y-r.p.y)*dy)/len;
      for(let k=idx+1;k<lines.length;k++){
       const s=lines[k],gap=s.station-r.station;
       if(!(gap<width-.01))break;
       const a=along(s.p),b=along(s.q);
       if(Math.min(len,Math.max(a,b))-Math.max(0,Math.min(a,b))<.01)continue;
       const notice=z.code+' '+r.key+'–'+s.key+' · Aks arası '+tr(gap)+' mm, profil eni '+tr(width)+' mm. Olası çakışma '+tr(width-gap)+' mm.';
       for(const key of [s.ref,r.ref])flags.set(key,{text:[flags.get(key)?.text,notice].filter(Boolean).join(' '),gap,section:window.PurlinAssembly.sectionMm(),codes:[r.key,s.key]});
       if(ledger)ledger.warnings.push(notice);
      }
     }
    }
    for(const a of [...z.frames,...z.runs]){
     const k=z.level+'/'+a.ref,txt=z.code+' / '+a.key;
     const value=v=>v==null?'—':v.toLocaleString('tr-TR',{maximumFractionDigits:2,useGrouping:false});
     const note=a.width!=null?(a.role?a.role+' · ':'')+a.type+(a.steel?' · İç düzen referans':' · Üst başlık')+(a.miss?.some(Boolean)?' · H aksı eksik':'')+(a.bearing?' · Özel baştan '+value(a.bayDistance):' · M01’den '+value(a.offset))+' mm · '+(a.role?'Gövde ':'Açıklık ')+value(a.width)+' mm'+(a.shop?' · Atölye detayı '+value(a.shop)+' mm · Fark '+value(a.shop-a.width)+' mm, kesim teyidi gerekli':a.baySlope?' · Cumba eğimi bu makasın içinde':a.inner?' · Ek eğim aynı makasta':'')+(a.extra?' · Yatay uzantı '+value(a.extra)+' mm':''):
      'Yüz '+a.face+' · Saçaktan eğimde '+value(a.station)+' mm · '+(a.stock?.half?LoadingCore.halfText({lengthMm:a.length,half:a.stock.half}):'Hat '+value(a.length)+' mm')+(a.headReachMm?' · Özel baş aksına kadar '+value(a.headReachMm)+' mm dahil':'')+(a.equalized?' · Son iki aralık otomatik eşitlendi':'');
     const prior=roofLabels.get(k);
     roofLabels.set(k,prior?{txt:prior.txt+' + '+a.key,note:'Aynı eksende birden çok hat. Paftaya bakın.'}:{txt,note,frameName:a.baySlope?'Özel baş makas':a.bearing?'Cumba baş makası':'',review:flags.get(a.ref)});
    }
   }
  }
  const levels=G.building?BuildingStudio.current().levels:[],seen=new Map(),counter=new Map();
  const openings=new Map(G.elemanlar.map(e=>[e.id,e]));
  for(const f of items){
   const spanIndex=Number(String(f.partId).split('-')[0]);
   const floor=Number.isInteger(spanIndex)&&['deck','band','chassis','insulation'].includes(f.kind)?spanIndex:Math.max(0,levels.findIndex(l=>l.id===f.storey)),level=levels[floor];
   const opening=f.openingId&&(level?level.plan?.e?.find(e=>e.id===f.openingId):openings.get(f.openingId));
   const [phase,label]=opening?[2,opening.tip_==='kapi'?'Kapı':'Pencere']:groups[f.kind]||(f.roof?[6,'Çatı örtüsü']:[8,'Bitiş profili']);
   let step=phase<=3?floor*4+phase:4*Math.max(levels.length,1)+phase-4;
   let category=(level&&phase<=3?level.name+' · ':'')+phases[phase];
   const joint=spanIndex;
   if(['chassis','insulation','deck','band'].includes(f.kind)&&Number.isInteger(joint)){
    // Install each floor before the storey it carries. Close exposed edges last.
    const i=joint+1;
    if(f.kind==='band'){step=4*levels.length+10+joint;category='Cephe · Ara kat '+i+' çevre Betopanı'}
    else{
     step=joint*4+3+({chassis:0,insulation:.1,deck:.2})[f.kind];
     category='Ara kat '+i+' · '+(f.kind==='deck'?(f.board||'Zemin levhası'):f.kind==='insulation'?'Taş yünü':'Şaseler');
    }
   }
   if(f.kind?.startsWith('outside')){step=floor*4+3.4;category='Dış merdiven ve balkon · '+level.name}
   if(f.kind==='gableVent'){step+=.2;category='Baş makas menfezleri'}
    if(f.kind==='hCover'){
     step=floor*4+(f.coverRole==='post'?2.51:['left','right'].includes(f.coverRole)?2.52:2.53);
     category=(level?level.name+' · ':'')+'Dış cephe · H kapak ve pencere lataları';
    }
   if(f.kind==='woodTrim'){step=floor*4+2.6;category=(level?level.name+' · ':'')+'Dış cephe · H lataları ve söveler'}
   // Phase 0 contains only the concrete solid. Keep all its faces together per floor,
   // before indexing the timeline, material links, notes and offline model.
   const key=phase===0?step+'/'+floor+'/foundation':[step,floor,opening?'opening':f.kind||label,f.asikId||f.partId||(f.kind==='ridgeCap'?f.edgeType+'/'+f.zone:f.zone)||f.zoneId||f.segmentId||''].join('/');
   if(!seen.has(key)){
    const index=opening&&!opening.service?Joinery.ordinal(opening,level?.plan?.e||G.elemanlar):0;
    const n=index||(counter.get(label)||0)+1;counter.set(label,Math.max(n,counter.get(label)||0));
    const detail=opening?opening.en+' × '+opening.yuk+' cm':(f.kind==='outsidePost'||f.kind==='outsideLanding'?f.profile:'')||f.panelLabel||f.jointType||'';
    const title=f.kind==='chassis'&&f.partId?.includes('-Ş')?'Ara kat şasesi '+f.partId.split('-').at(-1):f.kind==='band'?'Cephe Betopanı '+n:f.kind==='deck'&&f.board?f.board+' · '+n:String(f.partId||'').includes('bayHeader:')?'Çıkma üstü cephe':label+' '+n+(detail?' · '+detail:'');
    const code=f.asikId&&roofLabels.get(floor+'/'+f.asikId);
   const product=opening&&!opening.service&&(level?.plan?.sistem||G.sistem)==='prefabrik'
     ?Joinery.info(opening,level?.plan?.opt||G.opt).label:'';
    const barel=opening&&opening.tip_==='kapi'&&(level?.plan?.opt||G.opt).jobSpec?.lock&&['american','melamine'].includes(OpeningCatalog.find(c=>c.id===opening.catalogId)?.style);
    seen.set(key,{review:code?.review,title:f.jobLabel||(code?code.txt+' · '+(code.frameName||(f.kind==='trussU'&&code.note.includes('İç düzen')?'Çelik makas':label)):title),detail:f.jobDetail||[product,barel?"Barelli iç kapı kilidi ve silindir":code?.note].filter(Boolean).join(" · "),category,step,phase,faces:[],level:level?.name||''});
   }
   seen.get(key).faces.push(f);
  }
  const order=t=>t.startsWith('Ara kat karkası')||t.startsWith('Balkon şasesi')?0:t.startsWith('Ara kat taş yünü')?1:t.startsWith('Sahanlık direği')?2:t.startsWith('Sahanlık karkası')?3:t.startsWith('Sahanlık yüzeyi')?4:5;
  return arrange([...seen.values()].sort((a,b)=>a.step-b.step||order(a.title)-order(b.title)));
 }
 // Indexed positions in hundredths of a centimetre. Do not include raw project data or material prices.
 function pack(name,parts,info){
  const xyz=[],tri=[],list=[],points=new Map(),keys=[],marks=[];
  function index(p){
   const x=Math.round(p.x*100),y=Math.round(p.y*100),z=Math.round(p.z*100),key=x+','+y+','+z;
   let i=points.get(key);if(i==null){i=xyz.length/3;points.set(key,i);xyz.push(x,y,z);}return i;
  }
  const positions=new Map();
  for(const part of parts){
   const start=tri.length;
   for(const f of part.faces){
    const poly=f.poly;if(!poly||poly.length<3||!poly.every(v=>Number.isFinite(v.x+v.y+v.z)))continue;
    const col=/^#[a-f0-9]{6}$/i.test(f.color)?parseInt(f.color.slice(1),16):0xb1bdbe;
    const color=col+((f.alpha??1)<.9?0x1000000:0);
    const role=f.steelWeb==='lower'?'lower':f.kind==='jobFrame'&&String(f.partId).split('/').at(-1).startsWith('job:YK')?'side':'';
    if(role!==(marks.at(-1)?.[1]||''))marks.push([tri.length,role]);
    const a=index(poly[0]);let b=index(poly[1]);
    for(let i=2;i<poly.length;i++){
     const c=index(poly[i]);if(a!==b&&a!==c&&b!==c)tri.push(a,b,c,color);b=c;
    }
   }
   if(start===tri.length)continue;
   if(keys.at(-1)!==part.category)keys.push(part.category);
   positions.set(part,list.length);
   list.push({pocket:part.faces[0].omegaPocket,joint:part.faces[0].joint,heel:part.heel,review:part.review?.text,clearance:part.heel||part.review?.wide?undefined:part.review,kind:part.kind,mat:part.mat,guide:part.guide||undefined,code:part.code||undefined,line:part.line?.map(round),name:part.title,group:keys.length-1,phase:part.phase,end:tri.length,level:part.level||'',detail:part.detail||''});
  }
  for(const [part,index] of positions)if(part.profile)list[index].profile={...part.profile,panels:part.profile.panels.map(p=>positions.get(p)).filter(Number.isInteger)};
  if(!list.length)throw Error('Önce planda en az bir duvar veya bir çatı oluşturun.');
  return {name,info,xyz,tri,list,keys,notes:[],marks:marks.some(m=>m[1]==='side')?marks:[]};
 }
 const safe=d=>JSON.stringify(d).replace(/</g,'\\u003c').replace(/&/g,'\\u0026');
 function page(d){
 return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Plan Studio · 3D inceleme</title><style>'+style+'</style></head><body>'+body+
 '<script id="modelData" type="application/json">'+safe(d)+'</script><script>'+frameDetail.toString()+';('+viewer.toString()+')();</script></body></html>';
 }
 function current(){
  const j=Studio.state(),ledger={floors:G.building?BuildingStudio.current().levels.map(l=>l.name):[],rows:[],warnings:[]};
  let idx=0;
  const items=RoofStudio.reviewScene((scene,m)=>prepareFloor(scene,m,ledger,idx++));
  const data=pack(j.projectName||'Proje',collect(items,ledger),'Plan Studio · '+j.revision+'   /   Görsel montaj sırası. Profil hatları ve hareketler temsilidir. Çelik makas iç düzeni referans uyarlamasıdır. H aksları için paftayı kontrol edin. İmalat ve saha sırasını uygulama projesinden doğrulayın.');
  return ledgerSummary(data,ledger);
 }
 function steelOnly(){
  const parts=collect(RoofStudio.reviewScene()).filter(p=>p.phase===4||p.phase===5);
  if(!parts.some(p=>p.phase===4))throw Error('Bu çatıda makas görünümü bulunamadı.');
  return pack((Studio.state().projectName||'Proje')+' · Çelik makas',parts,'Çelik makas • İç düzen referans uyarlamasıdır. Kesim ve bağlantı için kullanmayın. Mesnetler için montaj paftasına bakın.');
 }
 function open(steel=false){
  try{
   const html=page(steel===true?steelOnly():current()),dialog=document.createElement('dialog'),frame=document.createElement('iframe');
   dialog.id='reviewDialog';dialog.style.cssText='position:fixed;margin:0;padding:0;border:0;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#eef2f4;border-radius:0';
   frame.style.cssText='width:100%;height:100%;border:none;display:block';frame.title='3D montaj ve müşteri dosyası';
   dialog.append(frame);document.body.append(dialog);dialog.onclose=()=>dialog.remove();frame.srcdoc=html;dialog.showModal();
  }catch(e){Studio.toast('3D inceleme açılamadı. '+e.message,true);}
 }
 const formats=document.querySelector('#singleExport > div');
 if(formats){
  const b=document.createElement('button');b.type='button';b.id='exportReview';b.className='sib';
  b.textContent='Teknik 3D montaj · HTML';b.onclick=()=>{formats.closest('dialog').close();open();};formats.querySelector('#single-format-pdf').after(b);
 }
 function frameDetail(D,currentStep=-1){
  // Read the exact triangles used by the offline assembly viewer. Clip only the
  // far ends for the local view. The insertion slider is a detail illustration.
  const posts=D.list.filter(a=>a.joint?.role==='post');
  if(!posts.length)return;
  const dlg=document.createElement('dialog');
  dlg.id='postDetail';
  dlg.style.cssText='position:fixed;inset:0;margin:auto;width:min(1100px,97vw);height:min(740px,95dvh);max-height:none;max-width:none;box-sizing:border-box;border:0;border-radius:16px;padding:0;overflow:hidden;background:white;box-shadow:0 10px 80px #0d29394d;color:#173345';
  const host=document.createElement('div');host.style.height='100%';dlg.append(host);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  *{box-sizing:border-box} :host{display:block;font:14px/1.45 "Segoe UI",Arial,sans-serif;--green:#086956;--line:#d6e2e4}
  :host::backdrop{background:#102b3c80}
  main{height:100%;display:grid;grid-template-rows:auto 1fr auto;overflow:auto}
  header,footer,.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  header,footer{padding:15px 21px;border-bottom:1px solid var(--line)}
  h2{font-size:19px;margin:0 auto 0 0} small{font-weight:700;letter-spacing:1.5px;color:var(--green);font-size:11px;display:block}
  button,select{font:600 14px "Segoe UI",Arial,sans-serif;color:#244154;border:1px solid #c8d8dc;border-radius:8px;padding:0 14px;background:white;cursor:pointer;height:38px}
  button[aria-pressed=true],#playJoint{background:var(--green);color:white;border-color:var(--green)}
  button:hover,select:hover{border-color:var(--green)}
  section{display:grid;grid-template-columns:minmax(0,1fr) 292px;min-height:315px}
  figure{margin:0;position:relative;overflow:hidden;background:radial-gradient(circle,#b7c8ce5c .8px,transparent 1px) 0 0/21px 21px,linear-gradient(#f4f8f9,#e9eff0)}
  canvas{width:100%;height:100%;cursor:grab;touch-action:none;position:absolute;inset:0}
  canvas:active{cursor:grabbing}
  #cam{position:absolute;right:14px;top:14px;gap:5px} #cam button{height:33px;padding:0 10px}
  #hint{position:absolute;bottom:11px;left:17px;font-size:12px;color:#476272;pointer-events:none}
  aside{padding:22px 19px;border-left:1px solid var(--line);overflow:auto}
  h3{font-size:20px;line-height:1.25;margin:6px 0 12px}
  p{line-height:1.55;color:#465f70;margin:10px 0 16px}
  article{padding:10px 0;border-top:1px solid var(--line);font-size:13px}
  article b{display:block;font-size:14px}
  article span{line-height:1.6;color:#436073}
  #warn{background:#fff5e3;color:#814611;padding:10px 13px;border-radius:8px;font-size:12px;margin:10px 0}
  footer{border-top:1px solid var(--line);border-bottom:0}
  input{accent-color:var(--green);min-width:110px;flex:1} label{color:#3b5868;font-size:13px}
  #steps{flex:1;gap:5px} .sw{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:7px}
  #slider{flex:1;min-width:225px}
  @media(max-width:800px){section{grid-template-columns:1fr;grid-template-rows:minmax(300px,1fr) auto;min-height:490px}aside{padding:12px 15px;max-height:210px;border-top:1px solid var(--line)}header,footer{padding:9px;gap:6px}h2{font-size:16px}header small{display:none}button,select{font-size:13px;padding:0 9px}#steps{flex-basis:100%}#hint{font-size:11px}}
  @media(max-width:800px),(max-height:540px){
   main{grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden}
   section{min-height:0;grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr) 236px}
   header,footer{padding:6px 10px;gap:6px}header small{display:block;font-size:10px}
   aside{min-height:0;max-height:none;padding:10px}#hint{display:none}
   #cam{right:6px;top:6px}#cam button{height:28px;font-size:12px}
   button,select{padding:0 9px;font-size:13px;height:32px}#steps{flex-basis:auto}h2{font-size:15px}
   h3{font-size:17px;margin:0}article,p{padding:4px 0;margin:2px 0;font-size:12px}
  }
  @media(max-width:600px) and (min-height:480px){
   section{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) 31%}
   aside{border-top:1px solid var(--line);padding:7px 13px}
   #steps{flex-basis:100%}#steps button{flex:1;padding:0 6px;white-space:nowrap}
   #slider{min-width:0;flex:1}input{min-width:0}#slider label{font-size:11px}
   button,select{padding:0 7px;font-size:12px}#choose{max-width:106px}h2{flex:1;min-width:125px}
   header small{font-size:9px;letter-spacing:.4px}
  }
  @media(max-width:600px) and (max-height:479px){section{grid-template-columns:minmax(0,1fr) 38%}#slider{display:none}}
  </style>
  <main><header><h2><small>MONTAJ &nbsp; / &nbsp; TEMSİLİ DETAY</small>Direk ve kiriş birleşimi</h2><select aria-label="Direk" id="choose"></select><button id="close" aria-label="Kapat">✕</button></header>
  <section><figure><canvas aria-label="Döndürülebilir bağlantı modeli"></canvas>
  <div id="cam" class="row"><button id="less" aria-label="Uzaklaştır">−</button><button id="more" aria-label="Yaklaştır">+</button><button id="fit">Sığdır</button></div>
  <div id="hint">Sürükle ve döndür &nbsp; · &nbsp; Tekerlekle yakınlaş</div></figure>
  <aside><small id="where"></small><h3 id="label"></h3><p id="caption"></p><div id="legend"></div>
  <p id="warn">Turuncu renk U’ları ayırt etmek içindir. Geçme hareketi temsilidir. U ölçüleri, profil etleri, delik çapı ve konumları teyit bekliyor. Statik hesap ve imalat onayı yok.</p></aside></section>
  <footer><div class="row" id="steps"><button data-pos="-1">Taban</button><button data-pos="0">Ayrık</button><button data-pos="1">Yan kiriş</button><button data-pos="2">Birleşik</button></div>
  <button id="playJoint">▶ Oynat</button><div class="row" id="slider"><label for="progress">Ayrık</label><input id="progress" type="range" min="0" max="2" step=".01" value="0"><label for="progress">Birleşik</label></div></footer></main>`;
  const $=s=>root.getElementById(s),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),select=$('choose');
  const selected=D.list[currentStep],same=(p,s)=>p.level===s.level&&s.joint?.links.includes(p.joint.code);
  for(const [i,p] of posts.entries())select.add(new Option([p.level,p.joint.code].filter(Boolean).join(' · '),i));
  select.selectedIndex=Math.max(0,posts.findIndex(p=>selected&&same(p,selected)));
  const fmt=n=>Number(n.toFixed(2)).toLocaleString('tr-TR');
  let zoom=1,yaw,pitch,az,parts,base,hasSide,post,anchor,t=0,raf=0;
  function fetchParts(){
   post=posts[select.selectedIndex];parts=[];
   let begin=0;
   for(const row of D.list){
    if(same(post,row)){
     const {role,links,code,dir}=row.joint,triangles=[],lo=[Infinity,Infinity,Infinity],hi=lo.map(n=>-n);
     const xyz=i=>[0,1,2].map(k=>{const v=D.xyz[3*i+k]/100;lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);return v});
     for(let i=begin;i<row.end;i+=4)triangles.push([xyz(D.tri[i]),xyz(D.tri[i+1]),xyz(D.tri[i+2])]);
     const s=role==='side'||links[0]!==post.joint.code?-1:1;
     parts.push({role,code,row,triangles,dir:dir?.map(x=>x*s),lo,hi});
    }
    begin=row.end;
   }
   base=parts.find(a=>a.role==='base');anchor=parts.find(a=>a.role==='post');
   const beams=parts.filter(a=>['front','side'].includes(a.role));
   hasSide=beams.some(a=>a.role==='side');
   const [x,y]=beams.reduce(([x,y],a)=>[x+a.dir[0],y+a.dir[1]],[0,0]);
   const v=beams[0]?.dir||[1,0];az=Math.hypot(x,y)>.1?Math.atan2(y,x):Math.atan2(v[1],v[0])+1.2;
   if(beams.length===1)az+=.95;
   root.querySelector('[data-pos="1"]').hidden=!hasSide;
   const turning=beams.some(a=>Math.abs(a.dir[0]*v[1]-a.dir[1]*v[0])>.01);
   $('where').textContent=post.joint.code+'   /   '+(beams.length>2?'ÇOK YÖNLÜ DİREK':turning?'KÖŞE DİREĞİ':beams.length>1?'ORTA DİREK':'UÇ DİREĞİ');
  }
  function fit(){zoom=1;yaw=t<0?-.94:az;pitch=t<0?.57:.56;draw()}
  function draw(){
   const W=canvas.width,H=canvas.height;
   if(!W||!H)return;
   const low=t<0,frame=ctx.createImageData(W,H),buf=frame.data,depth=new Float32Array(W*H).fill(-Infinity);
   const cs=Math.cos(yaw),sn=Math.sin(yaw),up=Math.sin(pitch),flat=Math.cos(pitch);
   const center=[0,1,2].map(i=>i===2?low?base.lo[i]:anchor.hi[i]:(anchor.lo[i]+anchor.hi[i])/2);
   const data=[],bounds=[Infinity,Infinity,-Infinity,-Infinity];
   for(const part of parts){
    const {role,dir}=part;
    if(low?role!=='base'&&role!=='post':role==='base')continue;
    const u=role==='side'?Math.min(1,t):role==='front'?hasSide?Math.max(0,t-1):t/2:1;
    const gap=12*(1-u*u*(3-2*u));
    const colour=role==='u'?[242,168,71]:role==='base'?[141,158,169]:role==='post'?[147,166,178]:[158,177,189];
    const project=v=>{
     let x=v[0]-center[0],y=v[1]-center[1],z=v[2]-center[2];
     if(role==='post')z=low?Math.min(18,z):Math.max(-24,z);
     if(role==='front'||role==='side'){
      const delta=gap-Math.max(0,x*dir[0]+y*dir[1]-23);
      x+=dir[0]*delta;y+=dir[1]*delta;
     }
     const d=x*cs+y*sn;
     return [y*cs-x*sn,up*d-z*flat,d*flat+z*up];
    };
    for(const triangle of part.triangles){
     const pts=triangle.map(project);
     for(const [x,y] of pts){bounds[0]=Math.min(x,bounds[0]);bounds[1]=Math.min(y,bounds[1]);bounds[2]=Math.max(x,bounds[2]);bounds[3]=Math.max(y,bounds[3])}
     data.push([pts,colour]);
    }
   }
   const [x0,y0,x1,y1]=bounds,scale=Math.min(.86*W/(x1-x0),.73*H/(y1-y0))*zoom;
   for(const [pts,colour] of data){
    const [[x,y,z],[a,b,c],[d,e,f]]=pts.map(([x,y,z])=>[W/2+(x-(x0+x1)/2)*scale,H*.515+(y-(y0+y1)/2)*scale,z*scale]);
    const A=a-x,B=b-y,C=c-z,L=d-x,M=e-y,N=f-z,den=A*M-B*L;
    if(Math.abs(den)<.001)continue;
    const X=B*N-C*M,Y=C*L-A*N,Z=den,norm=Math.hypot(X,Y,Z)*Math.sign(Z);
    const light=.59+.59*Math.max(0,(-.38*X-.79*Y+.48*Z)/norm);
    const rgb=colour.map(c=>c*light);
    const l=Math.max(0,Math.floor(Math.min(x,a,d))),r=Math.min(W-1,Math.ceil(Math.max(x,a,d)));
    const bottom=Math.min(H-1,Math.ceil(Math.max(y,b,e)));
    for(let j=Math.max(0,Math.floor(Math.min(y,b,e)));j<=bottom;j++){
     for(let i=l;i<=r;i++){
      const u=((i-x)*M-(j-y)*L)/den,v=((j-y)*A-(i-x)*B)/den;
      if(u<-.000001||v<-.000001||u+v>1.000001)continue;
      const at=j*W+i,k=at*4,D=z+u*C+v*N;
      if(D<=depth[at])continue;
      depth[at]=D;buf[k]=rgb[0];buf[k+1]=rgb[1];buf[k+2]=rgb[2];buf[k+3]=255;
     }
    }
   }
   ctx.putImageData(frame,0,0);
  }
  function status(next){
   const was=t<0;t=next;
   $('progress').value=Math.max(0,t);
   for(const b of root.querySelectorAll('[data-pos]'))b.setAttribute('aria-pressed',String(t===Number(b.dataset.pos)));
   const stage=t<0?'base':t===0?'open':t===2?'done':hasSide&&t<=1?'side':'front';
   const title={base:'Taban flanşı',open:'U bağlantıları',done:'Birleşik görünüm',side:'Yan kiriş',front:'Ön kiriş'};
   $('label').textContent=title[stage];
   $('caption').textContent=t<0?'Direk, dört delikli flanşın merkezinde. Üst kot hesabına flanş kalınlığı dahil.':t===2?'Kirişler direk yüzlerinde biter. U kanatları kutu profillerin içinde kalır.':post.joint.code.startsWith('VD')?'Her kiriş kendi U kulağına geçer. Direk ve kirişlerin üst yüzleri aynı kottadır.':hasSide?'Köşede iki U birbirine dik. Ön ve yan kirişler kendi U bağlantısının üzerine geçer.':parts.filter(p=>p.role==='front').length>1?'Karşılıklı iki yüzde ayrı U var. Her ön kiriş kendi direk yüzünde biter.':'Ön kiriş, direk yüzündeki U bağlantısına geçer.';
   const rows=$('legend');rows.replaceChildren();
   const row=(name,line,color='#8499a4')=>{
    const art=document.createElement('article'),b=document.createElement('b'),dot=document.createElement('i'),s=document.createElement('span');
    dot.className='sw';dot.style.background=color;b.append(dot,name);s.textContent=line;art.append(b,s);rows.append(art);
   };
   if(t<0)row(base.code+' · Taban flanşı',base.row.detail.split(' · ')[0]+' · 4 delik');
   const mm=(a,i)=>Math.round((a.hi[i]-a.lo[i])*1000)/100;
   const body=mm(anchor,2),plate=base?mm(base,2):0;
   row(anchor.code+' · Direk · '+fmt(mm(anchor,0))+' × '+fmt(mm(anchor,1))+' mm',base?
    fmt(body)+' mm gövde + '+fmt(plate)+' mm flanş = '+fmt(body+plate)+' mm toplam':'Gövde '+fmt(body)+' mm');
   if(t>=0){
    row('Bağlantı U’su · '+parts.filter(p=>p.role==='u').length+' adet',parts.filter(p=>p.role==='u').map(a=>a.code).join('  /  '),'#e49731');
    for(const a of parts.filter(p=>p.role==='side'||p.role==='front')){
     row(a.code+' · '+(a.role==='side'?'Yan kiriş':'Ön kiriş'),a.row.detail.split(' · sevk')[0]);
    }
   }
   if(was!==(t<0))fit();else draw();
  }
  function stop(){cancelAnimationFrame(raf);raf=0;$('playJoint').textContent='▶ Oynat'}
  function play(){
   if(raf){stop();return}
   if(t<0||t>=2)status(0);
   const start=performance.now()-t*1900;
   $('playJoint').textContent='Ⅱ Duraklat';
   function step(now){status(Math.max(0,Math.min(2,(now-start)/1900)));if(t<2)raf=requestAnimationFrame(step);else stop()}
   raf=requestAnimationFrame(step);
  }
  const scale=f=>{zoom=Math.max(.45,Math.min(4,zoom*f));draw()};
  $('playJoint').onclick=play;$('close').onclick=()=>dlg.close();$('fit').onclick=fit;
  $('more').onclick=()=>scale(1.16);$('less').onclick=()=>scale(1/1.16);
  select.onchange=()=>{stop();fetchParts();status(t<0?-1:0);fit()};
  $('progress').oninput=e=>{stop();status(Number(e.target.value))};
  for(const b of root.querySelectorAll('[data-pos]'))b.onclick=()=>{stop();status(Number(b.dataset.pos))};
  let last=null;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e;canvas.style.cursor='grabbing'};
  canvas.onpointermove=e=>{
   if(!last)return;yaw-=(e.clientX-last.clientX)*.009;pitch=Math.max(-1.49,Math.min(1.49,pitch+(e.clientY-last.clientY)*.009));last=e;draw();
  };
  canvas.onlostpointercapture=()=>{last=null;canvas.style.cursor=''};
  canvas.onwheel=e=>{e.preventDefault();scale(e.deltaY>0?.9:1.1)};
  const observer=new ResizeObserver(()=>{
   canvas.width=Math.round(canvas.clientWidth*1.65);canvas.height=Math.round(canvas.clientHeight*1.65);draw();
  });
  dlg.onclose=()=>{stop();observer.disconnect();dlg.remove()};
  document.body.append(dlg);dlg.showModal();fetchParts();fit();status(selected?.joint?.role==='base'?-1:0);observer.observe(canvas);
 }
 window.ProjectReview={partName:f=>jointNames[f.jointType]||groups[f.kind]?.[1],open,current,frameDetail:(code,level='')=>{
   const d=current(),index=code?d.list.findIndex(p=>p.joint?.code===code&&p.level===level):-1;
   if(code&&index<0)return RoofStudio.notice('Bu parça için bağlantı detayı bulunamadı.',true);
   frameDetail(d,index);
  },pack,page,steelOnly};
 const style=`
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;color:#17343c;font:14px 'Segoe UI',system-ui,sans-serif;background:#eef3f4}
:root{--green:#006b5b;--ink:#15363c;--muted:#526b71;--border:#d8e3e2;--shade:0 3px 13px #183d4512}
body{display:grid;grid-template-rows:64px minmax(0,1fr) auto}
button,input,select,textarea{font:inherit;color:inherit}button,select{cursor:pointer;white-space:nowrap;font-weight:600;background:#fff;border:1px solid var(--border);border-radius:9px;min-height:36px;padding:0 12px;touch-action:manipulation}
button:hover{background:#edf5f3}button:active{transform:translateY(1px)}button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #4ba596;outline-offset:1px}
button:disabled{opacity:.42;cursor:default}.primary,.primary:hover,button.on{color:#fff;background:var(--green);border-color:var(--green)}[hidden]{display:none!important}
header,footer,nav,.row,.bar{display:flex;align-items:center;gap:8px}
header,footer{background:white;padding:0 20px;z-index:2}header{border-bottom:1px solid var(--border)}
.logo{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--green);color:white;font:bold 24px Georgia;flex:none}
.identity{overflow:hidden;flex:1}.identity small,.micro{color:var(--muted);font-weight:700;font-size:10px;letter-spacing:1.5px}.identity strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:16px}
main{display:grid;min-height:0;grid-template-columns:298px minmax(0,1fr)}aside{display:flex;min-height:0;flex-direction:column;background:#fff;border-right:1px solid var(--border);z-index:1}
nav{border-bottom:1px solid var(--border);padding:12px 12px 0;gap:2px}nav button{background:none;border:0;border-radius:0;min-height:44px;padding:0 8px;flex:1;color:var(--muted);font-size:13px}nav button[aria-selected=true]{border-bottom:3px solid var(--green);color:var(--green)}
#rows{padding:12px;overflow:auto;min-height:0;flex:1;scrollbar-width:thin}.chapter,.part,.memo{display:flex;gap:10px;padding:12px 9px;align-items:center;white-space:normal;width:100%;text-align:left;border-color:transparent;min-height:54px;line-height:1.35;margin-bottom:3px}
.chapter i{display:grid;place-items:center;border:1px solid #ccdedb;border-radius:50%;font-style:normal;color:var(--green);font-size:12px;width:28px;height:28px;flex:none}.chapter.done i{background:#ddf1ea;border:0}.chapter.active i{color:white;background:var(--green);border:none}
.chapter.active,.part.active,.memo.active{background:#e3f3ef;color:#005f4d}.part{font-size:13px;min-height:45px;padding:9px}.sub{display:block;font-weight:400;font-size:12px;color:var(--muted);margin-top:3px;overflow-wrap:anywhere}
#finding{padding:10px 14px 0;display:grid;gap:6px}input[type=search],textarea,input[type=text]{width:100%;border:1px solid var(--border);padding:10px;border-radius:8px;min-width:0}textarea{resize:vertical;min-height:90px}
#panelInfo{padding:12px 18px;font-size:11.5px;line-height:1.45;color:var(--muted);border-top:1px solid var(--border)}
#stage{min-width:0;min-height:0;position:relative;overflow:hidden;background:linear-gradient(#eff4f6,#fbfcfb 60%,#e7edeb)}
canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none}canvas:active{cursor:grabbing}canvas.point{cursor:crosshair}
.bar{position:absolute;background:#ffffffef;padding:4px;border:1px solid #dce7e6;box-shadow:var(--shade);border-radius:13px;gap:3px}
.bar button,.bar select{border:0;background:transparent;min-height:34px;font-size:13px;padding:0 11px}.bar button:hover{background:#edf4f2}.bar button.on{background:#096858;color:#fff}.bar .sep{height:20px;border-left:1px solid var(--border)}
.views{top:16px;left:16px}.tools{bottom:17px;left:50%;transform:translateX(-50%)}.zoom{right:16px;top:16px}.zoom button{font-size:18px;width:35px;padding:0}.zoom #fit{font-size:13px;width:auto;padding:0 10px}
#hint,#picked{position:absolute;left:50%;transform:translateX(-50%);max-width:94%;width:max-content;background:#15363cf0;color:white;box-shadow:var(--shade);border-radius:11px;padding:9px 14px;font-size:13px;text-align:center;line-height:1.5}
#hint{top:71px;pointer-events:none}#picked{bottom:75px;display:flex;gap:10px;align-items:center;text-align:left}#picked button{font-size:12px;min-height:30px;padding:0 9px;color:var(--ink)}#picked span{min-width:0;overflow-wrap:anywhere}
footer{border-top:1px solid var(--border);padding:13px 20px max(14px,env(safe-area-inset-bottom));gap:14px}
#current{min-width:0;flex:1}#current strong,#current small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#current small{margin-top:4px;color:var(--muted)}#progress{flex:1.3;min-width:0;display:flex;align-items:center;gap:14px}input[type=range]{width:100%;min-width:55px;accent-color:var(--green);cursor:pointer}#count{white-space:nowrap;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}#play{min-width:100px}
dialog{max-width:min(92vw,435px);width:100%;border:0;border-radius:16px;padding:23px;color:var(--ink);box-shadow:0 10px 65px #1a373341}dialog::backdrop{background:#123a465e}dialog h2{margin:0 0 13px;font-size:19px}dialog p{font-size:14px;line-height:1.5}dialog .row{justify-content:flex-end;flex-wrap:wrap;margin-top:15px}#noteList{display:grid;gap:5px}.memo{display:block;border-color:var(--border);overflow-wrap:anywhere}.memoActions{display:flex;gap:6px;margin:0 0 12px}.memoActions button{font-size:12px;min-height:30px;flex:1}
#screenMenu,#shade,#closeSide,#paper{display:none}#rows p{padding:5px 8px;color:var(--muted);line-height:1.5}
@media(max-width:1030px){main{grid-template-columns:254px minmax(0,1fr)}.bar button,.bar select{padding:0 7px;font-size:12px}.zoom button{font-size:17px}.zoom{right:10px}.views{left:10px}.tools{bottom:10px}#rows{padding:7px}#panelInfo{font-size:11px;padding:11px}header,footer{padding-left:12px;padding-right:12px}}
@media(max-width:880px),(max-height:510px){
 body{grid-template-rows:54px minmax(0,1fr) auto}main{display:block;position:relative}#stage{width:100%;height:100%}
 aside{display:none;position:absolute;left:0;top:0;bottom:0;z-index:6;width:min(340px,90vw);box-shadow:var(--shade)}
 .drawer aside{display:flex}.drawer #shade{display:block;position:absolute;inset:0;z-index:5;background:#102c3844}
 #screenMenu,#closeSide{display:block}#screenMenu{padding:0 8px}.logo,.wide{display:none}header{padding:0 8px;gap:5px}header button{padding:0 9px;font-size:12px;min-height:36px}
 .identity strong{font-size:13px}.identity small{font-size:9px;letter-spacing:1px}
 footer{gap:6px;display:grid;grid-template-columns:1fr auto;grid-template-areas:'current current' 'progress progress' 'buttons speed';padding:9px 12px max(10px,env(safe-area-inset-bottom))}
 #current{grid-area:current;font-size:13px}#current small{margin-top:1px}#progress{grid-area:progress}#count{font-size:11px}#controls{grid-area:buttons;gap:5px}#controls button{min-height:36px}#speed{grid-area:speed}
 .bar{border-radius:10px;gap:0;padding:3px}.tools{bottom:9px;max-width:calc(100% - 10px);overflow:auto}.zoom,.views{top:9px}.views{left:8px}.zoom{right:8px}.zoom button{width:30px}#hint{top:57px;font-size:12px}#picked{bottom:58px;padding:6px 9px;font-size:12px;gap:4px}
 #view{max-width:103px}#panelInfo{max-height:22%;overflow:auto}
}
@media(max-width:455px){.bar button{font-size:12px;padding:0 7px}.zoom button{font-size:16px}.tools .sep{display:none}.tools{gap:2px}.identity strong{font-size:12px}#screenMenu{font-size:17px}.bar select{padding:0 3px}#help{padding:0 8px}#roof{max-width:115px}}
@media(max-width:545px){.views{max-width:calc(100% - 123px)}.views select{min-width:0;padding:0 2px}.views #fit{padding:0 4px}.views .sep{display:none}}
@media(max-height:510px){body{grid-template-rows:45px minmax(0,1fr) auto}footer{display:flex;padding:5px 8px;gap:9px}#current small,#panelInfo{display:none}#play{min-width:80px}.bar{zoom:.9}.tools{bottom:5px}#hint{top:47px}#picked{bottom:46px}#progress{flex:1}}
@media print{html,body{height:auto;overflow:visible;background:white;display:block}header{padding:12px 0}header button,footer,aside,.bar,#hint,#picked,#shade,.drawer aside,.drawer #shade,dialog{display:none!important}main,#paper{display:block}#stage{width:100%;height:auto;background:white}canvas{width:100%;height:auto;max-height:62vh;object-fit:contain}#paper p{break-inside:avoid;overflow-wrap:anywhere}#paper{padding:12px 0}}
#guide p,#stock .sub{line-height:1.45}
:root{--line:#d6e1e2;--amber:#ab520c;--dark:#143940}
main{grid-template-columns:246px minmax(0,1fr)}
main.hasDetail{grid-template-columns:246px minmax(0,1fr) clamp(270px,21vw,322px)}
nav{padding:5px 6px 0}
nav button{padding:0 5px}
#rows{padding:8px}
.chapter{padding:9px 8px;min-height:50px;font-size:13px}
.chapter .sub{margin-top:2px}
#inspector{display:flex;flex-direction:column;background:#fff;border-left:1px solid var(--line);padding:14px 17px 12px;overflow:auto;scrollbar-width:thin;min-height:0;gap:10px}
.inspectHead,.between,#jumpTools,#findStock,#quick,#prefs{display:flex;gap:6px;align-items:center;justify-content:space-between}
#phase{font-weight:600;color:#006b5b;font-size:13px}
#closeInfo{border:0;padding:0 5px;color:var(--muted);min-height:24px;font-size:20px}
#partName{display:block;font-size:20px;line-height:1.25;letter-spacing:-.4px}
#spec,#near,#cutLabel,#upcoming,#supply{font-size:13px;line-height:1.48;color:#385461;overflow-wrap:anywhere}
#spec{margin-top:5px}
#cutView,#drawing{background-color:#f3f7f7;background-image:radial-gradient(#d2dfde 0.7px,transparent .9px);background-size:13px 13px;border:1px solid #e0e8e7;border-radius:8px}
#cutView{width:100%;position:relative;flex:none;display:block;padding:0;overflow:hidden}
#cutView svg,#drawing{display:block;width:100%;height:auto}
#expand{position:absolute;bottom:5px;right:7px;font-size:17px;color:#006b5b}
#cutLabel{margin-top:-5px;font-size:12px}
#near b,#upcoming b{color:var(--dark);display:block;font-size:13px}
#near:empty,#supply:empty,#upcoming:empty,.empty{display:none}
#supply{border-top:1px solid var(--line);padding-top:11px}
#supply button{width:100%;text-align:left;white-space:normal;padding:8px 10px;display:block;font-size:13px;color:#16483d;background:#f3f9f7;border:0}
#supply button span{display:block;font-size:12px;font-weight:400;color:#47645f}
#upcoming{margin-top:auto;padding-top:10px;border-top:1px solid var(--line)}
#large{width:min(94vw,600px);max-width:none}
#drawing{max-height:54vh;margin-top:12px}
#largeNote{color:#5a6e74;font-size:13px}
#guide,#stock,#large{border-radius:12px}
.between h2{margin:0}
#stock{width:min(94vw,1000px);max-width:none;max-height:92dvh}
#stock[open]{display:flex;flex-direction:column;gap:13px}
#summary{font-size:14px;color:#41646a}
#findStock input{flex:1;min-width:90px}
#warns{color:#873510;font-size:13px;overflow:auto;max-height:14vh;flex-shrink:0}
#warns:empty{display:none}
#inventory{overflow:auto;min-height:72px;overscroll-behavior:contain}
#inventory table{border-collapse:separate;border-spacing:0;width:100%;text-align:left;font-size:13px}
#inventory th,#inventory td{border-bottom:1px solid var(--line);padding:9px 7px;vertical-align:middle}
#inventory th{background:#edf4f3;color:#335257;position:sticky;top:0}
#inventory td:nth-child(1){width:39%}
#inventory td:last-child{min-width:116px}
#inventory td:nth-child(2),#inventory td:nth-child(3){font-variant-numeric:tabular-nums}
#inventory button{padding:0 8px;min-height:30px;color:var(--green);font-size:12px}
.attn,#inventory .attn,#supply .attn,#warnCount{color:#914000}
#jumpTools{padding:9px 12px 7px}
#jumpTools button{flex:1;padding:0 7px;font-size:12px;min-height:32px}
#jumpTools button:nth-child(2){flex:3}
#prefs{display:grid;padding:6px 12px 10px;gap:6px;border-bottom:1px solid var(--line);font-size:12px}
#prefs label{display:flex;align-items:center;gap:7px;cursor:pointer}
#prefs input{accent-color:#006b5b;width:15px;height:15px;margin:0}
#frameKey{top:12px!important;box-shadow:var(--shade)!important}
#frameKey button{font-size:12px;min-height:32px;padding:0 7px}
#frameKey[hidden]{display:none!important}
#stage{container-type:inline-size}
@container(max-width:605px){#frameKey{top:61px!important}}
#quick{gap:4px}
#quick button{padding:0 10px;font-size:13px}
#play{min-width:109px}#again{font-size:18px;padding:0 9px}
#controls{gap:5px}
#progress{flex:1.05}
#timeline{margin:0}
#current strong{font-size:15px}
footer{padding:14px 16px;gap:12px}
#playPrefs{display:none}
#picked{max-width:96%}#picked.awayFromEnd{top:min(112px,24%);bottom:auto}
@media(min-width:881px) and (max-width:1140px){
 main,main.hasDetail{grid-template-columns:203px minmax(0,1fr)}
 main.hasDetail{grid-template-columns:203px minmax(0,1fr) 242px}
 #inspector{padding:12px}#jumpTools{padding-inline:6px}
 .chapter{gap:6px;font-size:12px}
 #stage .bar.tools button{padding:0 6px}
}
@media(max-width:880px),(max-height:510px){
 main.hasDetail{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
 main.hasDetail #inspector{display:grid;grid-template-columns:min(32vw,162px) 1fr;grid-template-rows:auto auto auto;gap:3px 12px;border-top:1px solid var(--line);border-left:0;padding:8px 12px;position:relative;max-height:152px}
 #cutView{grid-column:1;grid-row:1/4;align-self:center}
 #identity,#cutLabel,#near{grid-column:2}#identity{padding-right:25px}
 #cutLabel{margin:0}
 #partName{font-size:15px}#near,#spec,#cutLabel{font-size:12px;margin:0}
 #near b{display:inline;margin-right:4px}
 #supply,#upcoming,#phase{display:none}
 .inspectHead{position:absolute;right:9px;top:6px}
 #quick button{padding:0 6px;font-size:12px}#quick{gap:4px}
 #play{min-width:82px}#again{padding:0 7px}footer{gap:4px;padding:7px 10px}
 #current strong{font-size:13px}#current small{font-size:11px}
 #frameKey button{font-size:11px}
 #inventory td,#inventory th{padding:7px 4px}#inventory table{font-size:12px}
 #stock{padding:13px}#findStock{flex-wrap:wrap}
 #large h2,#stock h2{font-size:18px}
}
@media(max-width:630px){#help.wide{display:none}header{gap:4px}header button{padding:0 6px}#save,#report{padding-inline:6px}#frameKey{top:55px!important}.identity small{letter-spacing:0}}
@media(max-width:510px){.identity small{display:none}#quick{flex:none}#controls button{padding-inline:8px}#speed{max-width:68px}#spec{line-height:1.3}#stock{max-height:95dvh}#findStock select{max-width:140px}}
@media(max-height:510px){main.hasDetail{grid-template-columns:minmax(0,1fr) 195px;grid-template-rows:1fr}main.hasDetail #inspector{display:flex;max-height:none}#cutView{width:124px}#near{display:none}#current{display:none}#controls button{padding-inline:6px}}
@media print{#inspector,#quick{display:none!important}}
@media(max-width:880px){
 #supply:not(:empty){display:block;grid-column:2;padding:0;border:0}
 #supply button{padding:3px 5px;font-size:12px}#supply button span{font-size:11px}
 #supply button b{margin-right:5px}#supply button span:first-of-type{display:inline}
 #supply button span:not(:first-of-type):not(.attn){display:none}
 #supply button:has(.attn) b,#supply button:has(.attn) span:not(.attn){display:none}
 #near:has(+ #supply:not(:empty)) .sub{display:none}
}
@media(max-width:555px){
 body{grid-template-rows:73px minmax(0,1fr) auto}
 header{flex-wrap:wrap;align-content:center;justify-content:space-between;gap:4px;padding:0 6px}
 .identity{order:-1;flex:0 0 100%;text-align:center}
 .identity small{display:none}.identity strong{font-size:12px}
 #quick{flex:none}
 #screenMenu,#save,#report,#quick button,#help,#exit{padding:0 5px}
 #controls{gap:3px}#controls button{padding:0 6px}#play{min-width:80px}
}
@media(max-width:360px){
 #screenMenu,#save,#report,#quick button,#help,#exit{padding:0 3px;font-size:11px}
 #stage .tools button{padding:0 4px;font-size:11px}
 #controls button{padding:0 4px}#speed{width:55px;padding:0 3px}footer{padding-inline:5px}
 #controls{gap:2px}#controls button{min-width:28px}#controls #play{min-width:76px}
}
#near .attn{font-weight:600;display:block}
@media print{
 #paper article:has(.printDetail) img{max-height:91mm}
 .printDetail{display:flex;gap:6mm;align-items:center;break-inside:avoid}
 .printDetail svg{flex:none}
 #paper .printDetail p{font-size:9pt;margin:1mm 0}
 #paper .printDetail p:first-child{font-size:11pt;font-weight:bold}
}
@page{size:A4 landscape;margin:12mm}
@media print{
 body.printing header,body.printing main{display:none!important}body.printing #paper{padding:0}
 #paper article{break-before:page;color:#18343b}#paper article:first-child{break-before:auto}
 #paper .stamp{display:flex;align-items:center;justify-content:space-between;gap:1em;border-bottom:2px solid #007568;padding-bottom:3mm;font-weight:bold;letter-spacing:1px;color:#00695d}
 #paper .stamp span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0}
 #paper h2{font-size:17pt;margin:3mm 0 1mm}#paper img{width:100%;max-height:123mm;object-fit:contain;display:block}
 #paper p{margin:2mm 0;color:#405968;font-size:10pt}#paper .foot{border-top:1px solid #bdd0ce;padding-top:2mm;font-size:9pt}
}
`;
 const body=`<header><div class="logo">P</div><button id="screenMenu" aria-label="Montaj, parçalar ve notlar">☰</button>
<div class="identity"><small>PLAN STUDIO · 3D</small><strong id="name"></strong></div>
<div id="quick"><button id="infoBtn" class="on" aria-pressed="true">Detay</button><button id="stockBtn">Malzeme<span id="warnCount"></span></button></div>
<button id="jointDetail" hidden>Direk<span class="wide"> bağlantısı</span></button><button id="help" title="Kullanım" aria-label="Kullanım">?</button><button id="report">Yazdır<span class="wide"> / PDF</span></button>
<button class="primary" id="save">İndir<span class="wide"> · HTML</span></button><button id="exit" hidden aria-label="Projeye dön">✕</button></header>
<main><div id="shade"></div><aside><nav><button id="stages">Montaj</button><button id="parts">Parçalar</button><button id="notes">Notlar</button><button id="closeSide" aria-label="Menüyü kapat">✕</button></nav>
<div id="finding" hidden><input type="search" id="search" placeholder="Parça ara" aria-label="Parça ara"><select id="level" aria-label="Kat"></select></div>
<div id="jumpTools"><button id="prevJoint" title="Önceki birleşim" aria-label="Önceki birleşim">‹</button><button id="firstJoint" title="İlk birleşime git">Birleşimler</button><button id="nextJoint" title="Sonraki birleşim" aria-label="Sonraki birleşim">›</button></div>
<div id="prefs"><label><input id="hold" type="checkbox">Birleşimlerde dur</label><label><input id="checkStop" type="checkbox">Teyit gerekenlerde dur</label><label><input id="motion" type="checkbox">Parça hareketi</label></div>
<div id="rows"></div><div id="panelInfo"></div></aside>
<dialog id="printChoice"><h2>Yazdır / PDF</h2><p>Seçiminiz yazdırma ekranında açılır. PDF oluşturmak için hedef olarak PDF’ye kaydet seçeneğini kullanın.</p><div style="display:grid;gap:9px"><button class="primary" id="printView">Bu görünüm, notlar ve ölçüler</button><button id="printSequence">Tüm montaj aşamaları</button><button id="printBack">Vazgeç</button></div></dialog>
<section id="stage"><canvas id="cv" tabindex="0" aria-label="3D proje. Sürükleyerek döndürün, tıklayarak parça seçin."></canvas>
<div class="bar views"><select id="view" aria-label="Bakış"><option value="iso">3D görünüm</option><option value="front">Ön</option><option value="right">Sağ</option><option value="back">Arka</option><option value="left">Sol</option><option value="top">Üst</option><option value="custom" disabled>Serbest</option></select><div class="sep"></div><select aria-label="İzdüşüm" id="projection"><option value="perspective">Perspektif</option><option value="parallel">Paralel</option></select><div class="sep"></div><button id="fit">Sığdır</button></div>
<div class="bar zoom"><button id="minus" aria-label="Uzaklaştır">−</button><button id="plus" aria-label="Yakınlaştır">+</button><button id="full" aria-label="Tam ekran">⛶</button></div>
<div id="frameKey" hidden style="position:absolute;display:none;z-index:2;left:50%;transform:translateX(-50%);top:17px;background:#fff;border-radius:10px;box-shadow:0 2px 12px #18374617;padding:3px;white-space:nowrap"><button id="markSide" title="Yan kirişleri renkle göster" aria-pressed="false">Yan kirişleri vurgula</button><button id="markLower" aria-pressed="false">Alt başlıklar</button></div><div id="hint" role="status" hidden></div><div id="picked" hidden></div>
<div class="bar tools"><button id="orbit" class="on">Döndür</button><button id="pan">Kaydır</button><div class="sep"></div><button id="measure">Ölç</button><button id="note">Not ekle</button><div class="sep"></div><button id="roof">Çatıyı gizle</button></div>
</section><section id="inspector" aria-label="Montaj detayı">
 <div class="inspectHead"><span id="phase"></span><button id="closeInfo" aria-label="Detayı kapat">×</button></div>
 <div id="identity"><strong id="partName"></strong><div id="spec"></div></div>
 <button id="cutView" title="Detayı büyüt" aria-label="Detayı büyüt"><svg id="diagram" viewBox="0 0 252 178" role="img" aria-label="Adım detayı"></svg><span id="expand">⤢</span></button>
 <div id="cutLabel"></div>
 <div id="near"></div>
 <div id="supply"></div>
 <div id="upcoming"></div>
</section></main><dialog id="large"><div class="between"><h2 id="largeName"></h2><button id="closeLarge">Kapat</button></div><svg viewBox="0 0 252 178" id="drawing"></svg><p id="largeDetail"></p><p id="largeNote"></p></dialog>
<dialog id="stock"><div class="between"><h2>Malzeme kontrolü</h2><button id="closeStock">Kapat</button></div>
 <div id="summary"></div><div id="warns"></div>
 <div id="findStock"><input type="search" id="query" placeholder="Malzeme veya ölçü ara" aria-label="Malzeme ara"><select id="filter" aria-label="Durum"><option value="all">Tüm kalemler</option><option value="pending">Kontrol gerekenler</option><option value="miss">3B eşleşmesi yok</option><option value="unlisted">Listede olmayan adımlar</option><option value="current">Bu adım</option></select><button id="csv">CSV indir</button></div>
 <div id="inventory"></div>
 <div class="sub">Sevk miktarı stok ve yedekleri içerebilir. Adımlar modeldeki karşılığı gösterir. Boş sevk miktarı için karar bekleniyor.</div>
</dialog>
<footer><div id="controls" class="row"><button id="again" aria-label="Baştan oynat" title="Baştan oynat">↺</button>
<button id="prev" aria-label="Önceki adım">‹</button><button id="play" class="primary">▶ Oynat</button><button id="next" aria-label="Sonraki adım">›</button><button id="end">Tümü</button></div>
<div id="current"><strong id="title"></strong><small id="detail"></small></div><div id="progress"><input id="timeline" type="range" min="0" aria-label="Montaj adımı"><span id="count"></span></div><select id="speed" aria-label="Oynatma hızı"><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></footer>
<dialog id="edit"><h2>Proje notu</h2><p id="where"></p><input type="text" id="author" maxlength="60" placeholder="Adınız (isteğe bağlı)"><textarea id="message" maxlength="1500" placeholder="Bu noktada neyi değiştirelim?"></textarea><div class="row"><button id="cancel">Vazgeç</button><button class="primary" id="confirm">Notu kaydet</button></div></dialog>
<dialog id="guide"><h2>Modeli inceleyin</h2><p>Sürükleyerek döndürün. İki parmakla veya tekerlekle yakınlaşın. Parçaya dokunup tek başına inceleyin. Montajı izlemek için Oynat’a basın. Ok tuşlarıyla adım değiştirin. Bölüm adına dokununca o bölümün ilk adımını görürsünüz. Birleşimler ile ilk profile, yan oklarla diğer profillere gidin. Detayı büyütmek için kesite dokunun. Malzeme içinde satırdaki adım düğmesiyle ilgili konuma geçin. CSV açık filtreyi indirir. Hareketler şematiktir. Sahada uygulanacak sıra ve montaj için onaylı detayları kullanın.</p><p><b>Ölç</b> ile iki görünür köşe ya da yüzey noktası seçin. Düz mesafe, yatay açıklık ve kot farkı model üzerinden hesaplanır. Hassas seçim için önce yakınlaşın.</p><p><b>Not ekle</b> ile modelde bir noktaya dokunun. Not ve ölçülerinizi göndermek için <b>İndir</b> ile yeni HTML dosyasını kaydedin. Dosyayı kendiniz paylaşana kadar değişiklikler bu ekranda kalır.</p><p id="about"></p><div class="row"><button id="picture">PNG kaydet</button><button class="primary" id="done">Anladım</button></div></dialog><section id="paper"></section>`;
 function viewer(){
  'use strict';
  const $=id=>document.getElementById(id),cv=$('cv'),ctx=cv.getContext('2d'),dataEl=$('modelData');
  const D=JSON.parse(dataEl.textContent),{list,keys,notes}=D,last=list.length-1;
  if(list.some(p=>p.joint?.role==='post')){
   const button=document.getElementById('jointDetail');
   button.hidden=false;button.onclick=()=>{stop();frameDetail(D,step)};
   if(location.hash==='#direk'||D.openJoint)setTimeout(()=>button.click(),0);
  }
  const xyz=Float64Array.from(D.xyz,v=>v/100),tris=Uint32Array.from(D.tri),N=xyz.length/3;
  const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N);
  const shade=new Uint32Array(tris.length/4);
  const records=keys.map((name,i)=>({name,start:list.findIndex(p=>p.group===i),count:list.filter(p=>p.group===i).length}));
  const text=(id,value)=>$(id).textContent=value;
  const val=x=>Number(x).toLocaleString('tr-TR',{maximumFractionDigits:2}),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const point=i=>[xyz[3*i],xyz[3*i+1],xyz[3*i+2]];
  const corners=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  const all=corners(),extend=(b,i)=>{for(let j=0;j<3;j++){const x=xyz[i*3+j];b[j]=Math.min(b[j],x);b[j+3]=Math.max(b[j+3],x);}};
  const info=list.map((p,i)=>{
   const b=corners(),start=i?list[i-1].end:0;
   for(let k=start;k<p.end;k+=4){
    const u=tris[k],v=tris[k+1],w=tris[k+2],a=u*3,c=v*3,d=w*3;
    extend(b,u);extend(b,v);extend(b,w);
    const ax=xyz[c]-xyz[a],ay=xyz[c+1]-xyz[a+1],az=xyz[c+2]-xyz[a+2];
    const bx=xyz[d]-xyz[a],by=xyz[d+1]-xyz[a+1],bz=xyz[d+2]-xyz[a+2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz)||1;
    const light=.69+.18*Math.abs(ny/l)+.27*Math.abs(nz/l)+.08*Math.abs((nx*.5+ny*.6+nz*.7)/l);
    const col=tris[k+3],channel=s=>Math.min(255,Math.round(((col>>>s)&255)*light));
    shade[k/4]=(channel(0)<<16)|(channel(8)<<8)|channel(16);
   }
   return {b,start};
  });
  for(let i=0;i<N;i++)extend(all,i);
  let step=Number.isInteger(D.start)?clamp(D.start,0,last):last,playing=false,selected=-1,alone=-1,hide=false,level='',tab='stages',mode='orbit',first=null;
  const iso=list.some(q=>q.name.startsWith('Dış merdiven'))?[-31,16]:[23,23];
  let cam={perspective:true,yaw:iso[0],pitch:iso[1],zoom:1,x:0,y:0},w=0,h=0,ratio=1,scale=1,project,need=0,timer=0,until=0,duration=0,dirty=false;
  let pixels,img,depth,hit,active=-1,focus=-1,waiting=null;
  const savedView=D.viewCamera;
  if(savedView&&['yaw','pitch','x','y','zoom'].every(k=>Number.isFinite(savedView[k]))){
   cam={yaw:savedView.yaw%360,pitch:clamp(savedView.pitch,0,90),x:savedView.x,y:savedView.y,zoom:clamp(savedView.zoom,.18,65),perspective:!!savedView.perspective};
   $('view').value=savedView.view||'custom';
  }
  const embedded=window.self!==window.top;
  $('exit').hidden=!embedded;
  $('exit').onclick=()=>{if(allowClose())window.frameElement?.closest('dialog')?.close();};
  if(embedded&&window.frameElement)window.frameElement.closest('dialog')?.addEventListener('cancel',e=>{if(!allowClose())e.preventDefault();});
  function allowClose(){return !dirty||confirm('Notları içeren kopya henüz indirilmedi. Kaydetmeden kapatılsın mı?');}
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true;}});
  document.title=D.name+' · 3D inceleme';text('name',D.name);text('about',D.info);
  text('panelInfo','Görsel montaj sırası. Turuncu işaret etkin parçayı gösterir. Uygulama için onaylı projeyi esas alın.');
  const filename=D.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,75);
  function download(blob,n){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename+n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000);
  }
  // Rebuild the pristine interface. Annotations stay data even if they contain HTML.
  const original=document.documentElement.cloneNode(true);
  $('save').onclick=()=>{
   stop();const doc=original.cloneNode(true);
   if(atStep)D.start=step;else delete D.start;
   if(alone<0)D.viewCamera={...cam,view:$('view').value};else delete D.viewCamera;
   doc.querySelector('#exit').hidden=true;
   doc.querySelector('#modelData').textContent=JSON.stringify(D).replace(/</g,'\\u003c').replace(/&/g,'\\u0026');
   download(new Blob(['<!doctype html>',doc.outerHTML],{type:'text/html;charset=utf-8'}),notes.length?'-notlu.html':'-3D.html');
   dirty=false;hint('Dosya indirmeye hazır. '+notes.length+' kayıt eklendi.');
  };
  function showHelp(){stop();$('guide').showModal();}
  $('help').onclick=showHelp;$('done').onclick=()=>$('guide').close();
  $('picture').onclick=()=>{$('guide').close();paint();cv.toBlob(b=>{if(b)download(b,'-gorunum.png');});};
  let hintTimer;
  function hint(s,d=2900){clearTimeout(hintTimer);text('hint',s);$('hint').hidden=!s;if(d)hintTimer=setTimeout(()=>$('hint').hidden=true,d);}
  let sequence=false;
  function resize(fast){
   const rect=sequence?{width:1060,height:500}:cv.getBoundingClientRect(),dpr=Math.max(1,window.devicePixelRatio||1);
   // Sample each settled display pixel up to 2 × 2. Bound the image, depth and picking buffers together.
   const small=Math.min(screen.width,screen.height)<650||navigator.deviceMemory<=4;
   const budget=fast?(small?1200000:2750000):(small?4200000:10600000);
   const mult=sequence?1.6:fast?Math.min(1.75,Math.max(1.25,dpr)):Math.min(4,2*dpr);
   ratio=Math.min(mult,Math.sqrt(budget/Math.max(1,rect.width*rect.height)),8192/Math.max(1,rect.width,rect.height));
   const W=Math.max(1,Math.round(rect.width*ratio)),H=Math.max(1,Math.round(rect.height*ratio));
   if(w===W&&h===H)return;
   w=cv.width=W;h=cv.height=H;img=ctx.createImageData(w,h);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(w*h);hit=new Int32Array(w*h);
  }
  const fixed={X,Y,Z},Q=new Float32Array(N);let buffer,moving;
  function camera(){
   const bounds=alone<0?all:info[alone].b;
   const rad=Math.PI/180,A=Math.cos(cam.yaw*rad),B=Math.sin(cam.yaw*rad),C=Math.cos(cam.pitch*rad),S=Math.sin(cam.pitch*rad);
   const cx=(bounds[3]+bounds[0])/2,cy=(bounds[4]+bounds[1])/2,cz=(bounds[5]+bounds[2])/2;
   const sx=bounds[3]-bounds[0],sy=bounds[4]-bounds[1],sz=bounds[5]-bounds[2];
      // Fit the projected box. Z*q varies linearly on screen, q is the reciprocal camera distance.
   const distance=cam.perspective?Math.max(1,1.75*Math.hypot(sx,sy,sz)):Infinity;
   const factor=z=>1/Math.max(.05,1-z/distance);
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
   for(const x of [-sx/2,sx/2])for(const y of [-sy/2,sy/2])for(const z of [-sz/2,sz/2]){
    const d=B*x+A*y,q=factor(d*C+z*S),u=(x*A-y*B)*q,v=(d*S-z*C)*q;
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
   }
   scale=Math.min(w*.89/Math.max(1,right-left),(sequence?h*.90:Math.max(h*.38,h-155*ratio))/Math.max(1,bottom-top))*cam.zoom;
   const x0=(.5+cam.x)*w-(left+right)*scale/2,y0=(.5+cam.y)*h-(top+bottom)*scale/2;
   function vertex(i,out,dx,dy,dz){
    const k=i*3,x=xyz[k]-cx+dx,y=xyz[k+1]-cy+dy,z=xyz[k+2]-cz+dz,d=B*x+A*y,t=d*C+z*S,q=factor(t);
    out.X[i]=x0+(x*A-y*B)*scale*q;out.Y[i]=y0+(d*S-z*C)*scale*q;out.Z[i]=t*q;
    if(out===fixed)Q[i]=q;
   }
   for(let i=0;i<N;i++)vertex(i,fixed,0,0,0);
   const [dx,dy,dz]=movement();
   moving=null;
   if(dx||dy||dz){
    moving=buffer??={X:new Float32Array(N),Y:new Float32Array(N),Z:new Float32Array(N)};
    for(let k=info[step].start;k<list[step].end;k+=4)for(let j=0;j<3;j++)vertex(tris[k+j],moving,dx,dy,dz);
   }
   project=([x,y,z])=>{x-=cx;y-=cy;z-=cz;const d=B*x+A*y,t=d*C+z*S,q=factor(t);return [x0+(x*A-y*B)*scale*q,y0+(d*S-z*C)*scale*q,t*q];};
   $('projection').value=cam.perspective?'perspective':'parallel';
   return [scale*C,scale*S,S];
  }
  // Software depth buffer keeps the offline file usable without WebGL or any external assets.
  function triangle(k,col,glass,{X,Y,Z}){
   const u=tris[k],v=tris[k+1],q=tris[k+2],x=X[u],y=Y[u],z=Z[u];
   const bx=X[v]-X[u],by=Y[v]-Y[u],cx=X[q]-X[u],cy=Y[q]-Y[u],det=bx*cy-cx*by;
   if(Math.abs(det)<.02)return;
   const x1=Math.max(0,Math.ceil(Math.min(x,x+bx,x+cx))),x2=Math.min(w-1,Math.floor(Math.max(x,x+bx,x+cx)));
   const y1=Math.max(0,Math.ceil(y+Math.min(0,by,cy))),y2=Math.min(h-1,Math.floor(y+Math.max(0,by,cy)));
   if(x2<x1||y2<y1)return;
   const ux=cy/det,uy=-cx/det,vx=-by/det,vy=bx/det,bz=Z[v]-Z[u],cz=Z[q]-Z[u];
   for(let j=y1;j<=y2;j++){
    let a=ux*(x1-x)+uy*(j-y),b=vx*(x1-x)+vy*(j-y),m=j*w+x1;
    // Clip each scan line against the three barycentric half-planes before rasterizing.
    // This skips empty pixels around long, narrow roof and frame triangles.
    let end=x2;
    if(x2-x1>10){
     let lo=0,hi=x2-x1;
     if(ux>0)lo=Math.max(lo,(-.00001-a)/ux);else if(ux<0)hi=Math.min(hi,(-.00001-a)/ux);else if(a<-.00001)continue;
     if(vx>0)lo=Math.max(lo,(-.00001-b)/vx);else if(vx<0)hi=Math.min(hi,(-.00001-b)/vx);else if(b<-.00001)continue;
     const slope=ux+vx;
     if(slope>0)hi=Math.min(hi,(1.00001-a-b)/slope);else if(slope<0)lo=Math.max(lo,(1.00001-a-b)/slope);else if(a+b>1.00001)continue;
     if(hi<lo-1e-6)continue;
     const skip=Math.floor(lo);m+=skip;a+=ux*skip;b+=vx*skip;end=x1+Math.ceil(hi);
    }
    for(let i=m-j*w;i<=end;i++,m++,a+=ux,b+=vx){
     if(a<-.00001||b<-.00001||a+b>1.00001)continue;
     const value=z+bz*a+cz*b;
     if(value<depth[m]-.00001)continue;
     depth[m]=value;hit[m]=k;
     if(glass&&pixels[m]){
      const o=pixels[m];pixels[m]=0xff000000|((((col&0xff00ff)+(o&0xff00ff))>>>1)&0xff00ff)|((((col&0xff00)+(o&0xff00))>>>1)&0xff00);
     }else pixels[m]=0xff000000|col;
    }
   }
  }
  const visible=i=>i<=step&&(alone<0||i===alone)&&(!level||level===list[i].level)&&(!hide||list[i].phase<4);
  const roles=new Uint8Array(tris.length/4);
  let sideOn=!!D.highlight,lowerOn=!!D.highlight;
  if(D.marks?.length){
   D.marks.forEach(([at,k],i)=>roles.fill(k==='side'?1:k==='lower'?2:0,at/4,(D.marks[i+1]?.[0]??tris.length)/4));
   const ui=$('frameKey');ui.hidden=false;ui.style.display='flex';
   function sizeKey(){ui.style.top=cv.clientWidth<920?'67px':'17px';}
   new ResizeObserver(sizeKey).observe(cv);sizeKey();
   function mark(){
    for(const [id,on,col] of [['markSide',sideOn,'#007756'],['markLower',lowerOn,'#ba3925']]){
     const b=$(id);b.setAttribute('aria-pressed',String(on));b.style.color=on?'white':col;b.style.backgroundColor=on?col:'white';b.style.fontWeight='600';
    }
   }
   $('markSide').onclick=()=>{sideOn=!sideOn;mark();redraw();
    if(sideOn&&mode==='orbit')hint('Düzenlemek için projede 3D → Yan kirişleri düzenle seçeneğini açın.',4200);
   };
   $('markLower').onclick=()=>{lowerOn=!lowerOn;mark();redraw()};mark();
  }
  let settled=null;
  function drawParts(pass,from,to){
   for(let i=from;i<to;i++){
    if(!visible(i))continue;
    const moved=i===step&&(playing||paused);
    for(let k=info[i].start;k<list[i].end;k+=4){
     if((tris[k+3]>>>24)!==pass)continue;
     const c=shade[k/4],hot=(i===selected&&!(alone===i&&list[i].phase===4))||i===step&&list[i].kind!=='foundation'&&atStep&&selected<0&&alone<0&&!sequence&&mode==='orbit'&&active<0;
     const role=roles[k/4],accent=sideOn&&role===1?0x52db00:lowerOn&&role===2?0x1837ff:0;
     const color=hot?((c&0xfcfcfc)>>>2)+0x0855bb:accent?((accent&0xfefefe)>>>1)+((accent&0xfcfcfc)>>>2)+((c&0xfcfcfc)>>>2):c;
     triangle(k,color,pass,moved&&moving?moving:fixed);
    }
   }
  }
  function paint(fast=false){
   resize(fast);const [vertical,,s]=camera();
   // Keep the selected purlin visible above the bottom controls in the top view.
   if(!sequence&&!$('picked').hidden){
    const box=selected>=0&&list[selected].kind==='omegaPurlin'&&info[selected].b;
    const low=box&&project([0,1,2].map(i=>(box[i]+box[i+3])/2))[1]>.7*h;
    $('picked').classList.toggle('awayFromEnd',!!low);
   }
   // Reuse only opaque parts behind the current step while playing a fixed view.
   // Moving parts and glass are composited again after restoring depth and picking.
   const cache=playing&&fast&&!sequence&&step>24&&alone<0&&selected<0;
   const key=cache&&JSON.stringify([w,h,ratio,cam,level,hide,sideOn,lowerOn]);
   if(!cache)settled=null;
   let from=0;
   if(cache&&settled?.key===key&&settled.count<=step){
    pixels.set(settled.pixels);depth.set(settled.depth);hit.set(settled.hit);from=settled.count;
   }else{
    pixels.fill(0);depth.fill(-Infinity);hit.fill(-1);
   }
   if(cache&&from<step){
    drawParts(0,from,step);
    if(!settled||settled.pixels.length!==pixels.length){
     settled={pixels:pixels.slice(),depth:depth.slice(),hit:hit.slice()};
    }else{
     settled.pixels.set(pixels);settled.depth.set(depth);settled.hit.set(hit);
    }
    settled.key=key;settled.count=step;from=step;
   }
   drawParts(0,from,step+1);drawParts(1,0,step+1);
   if(!fast){
    const limit=Math.max(1.6,3/scale);
    for(let i=w+1;i<w*h-1;i++)if(pixels[i]&&(depth[i]-depth[i-1]>limit||depth[i]-depth[i-w]>limit)){
     const c=pixels[i];pixels[i]=0xff000000|((c&0xfcfcfc)>>>2)*3;
    }
   }
   ctx.putImageData(img,0,0);ctx.save();ctx.globalCompositeOperation='destination-over';
   const floor=project([(all[0]+all[3])/2,(all[1]+all[4])/2,all[2]]);
   if(alone<0&&cam.pitch<82){ctx.translate(floor[0],floor[1]);ctx.scale(Math.max(1,(all[3]-all[0]+all[4]-all[1])*.49*scale),Math.max(1,(all[4]-all[1]+all[3]-all[0])*.23*scale*s));
    const shade=ctx.createRadialGradient(0,0,.07,0,0,1);shade.addColorStop(0,'#203e463d');shade.addColorStop(1,'#203e4600');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);}
   ctx.restore();if(!sequence){indicator();drawMarks()}
  }
  function drawMarks(){
   ctx.save();ctx.scale(ratio,ratio);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 12px Segoe UI, sans-serif';
   const pos=a=>{const [x,y]=project(a);return [x/ratio,y/ratio];};
   function tag(x,y,s,c){const r=ctx.measureText(s).width/2+8;ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x-r,y-12,2*r,24,9);ctx.fill();ctx.fillStyle='white';ctx.fillText(s,x,y);}
   function dot(x,y){ctx.fillStyle='#007767';ctx.strokeStyle='white';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.stroke();}
   notes.forEach((n,i)=>{
    if(playing||!visible(n.part)||(n.b&&!visible(n.to)))return;
    const [x,y]=pos(n.a);
    if(n.b){const [u,v]=pos(n.b);ctx.lineWidth=4;ctx.strokeStyle='white';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#007767';ctx.stroke();dot(x,y);dot(u,v);tag((x+u)/2,(y+v)/2-16,measure(n.a,n.b)[0],i===active?'#aa541c':'#006554');}
    else{ctx.strokeStyle='#a95221';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+17,y-22);ctx.stroke();dot(x,y);tag(x+17,y-24,String(i+1),i===active?'#15363c':'#ae511f');}
   });
   if(first)dot(...pos(first.p));ctx.restore();
  }
  function redraw(fast=false){
   if(readyUI)refresh();
   if($('oneSteel'))text('oneSteel',alone<0?'Tek makas':'Karkas');
   clearTimeout(timer);cancelAnimationFrame(need);
   need=requestAnimationFrame(()=>{
    paint(fast||playing);
    // Start the idle interval after painting. Slow frames must not trigger a full redraw mid-drag.
    if(fast&&!playing)timer=setTimeout(()=>redraw(),145);
   });
  }
  function partAt(k){let a=0,b=last;while(a<b){const m=(a+b)>>1;if(list[m].end<=k)a=m+1;else b=m;}return a;}
  function pick(x,y){
   x=Math.round(x*ratio);y=Math.round(y*ratio);
   let k=-1,dist=Infinity,best=null;
   const rad=Math.ceil((mode==='measure'?12:4)*ratio),seen=new Set();
   for(let j=Math.max(0,y-rad);j<=Math.min(y+rad,h-1);j++)for(let i=Math.max(0,x-rad);i<=Math.min(x+rad,w-1);i++){
    const t=hit[j*w+i];if(t<0)continue;
    const d=(i-x)**2+(j-y)**2;if(d<dist){k=t;dist=d;best=[i,j];}if(mode==='measure')seen.add(t);
   }
   if(k<0)return;
   let closest=rad*rad,vertex;
   for(const t of seen)for(let offset=0;offset<3;offset++){
    const i=tris[t+offset],d=(X[i]-x)**2+(Y[i]-y)**2;
    if(d>=closest)continue;
    const near=depth[Math.round(Y[i])*w+Math.round(X[i])];if(near>Z[i]+Math.max(.3,1/scale))continue;
    vertex=i;closest=d;k=t;
   }
   if(vertex!=null)return {p:point(vertex),part:partAt(k),corner:true};
   const u=tris[k],v=tris[k+1],r=tris[k+2],bx=X[v]-X[u],by=Y[v]-Y[u],cx=X[r]-X[u],cy=Y[r]-Y[u],det=bx*cy-cx*by;
   const dx=best[0]-X[u],dy=best[1]-Y[u],a=(dx*cy-dy*cx)/det,b=(dy*bx-dx*by)/det;
   const U=(1-a-b)*Q[u],V=a*Q[v],W=b*Q[r];
   const p=point(u).map((s,j)=>(s*U+V*xyz[v*3+j]+W*xyz[r*3+j])/(U+V+W));
   return {p,part:partAt(k),corner:false};
  }
  const btn=(s,fn,cls='')=>{const b=document.createElement('button');b.className=cls;b.textContent=s;b.onclick=fn;return b;};
  const el=(tag,s,cls)=>{const e=document.createElement(tag);e.textContent=s;e.className=cls||'';return e;};
  const drawer=on=>document.body.classList.toggle('drawer',on);
  $('screenMenu').onclick=()=>drawer(true);$('closeSide').onclick=$('shade').onclick=()=>drawer(false);
  const setLevel=l=>{level=l;$('level').value=l;};
  $('level').add(new Option('Bütün katlar',''));
  for(const n of new Set(list.map(p=>p.level).filter(Boolean)))$('level').add(new Option(n,n));
  $('level').hidden=$('level').length<3;
  $('level').onchange=()=>{setLevel($('level').value);go(last,true);renderRows();};
  function renderRows(which=tab){
   const rows=$('rows');tab=which;
   for(const id of ['stages','parts','notes'])$(id).setAttribute('aria-selected',String(id===tab));
   $('finding').hidden=tab!=='parts';rows.replaceChildren();
   text('notes','Notlar'+(notes.length?' ('+notes.length+')':''));
   if(tab==='stages'){
    records.forEach(({name,start,count},i)=>{
     const b=btn('',()=>{drawer(false);setLevel('');setHide(false);go(start);},'chapter');
     const label=el('span',name);label.append(el('span',count+' adım','sub'));
     b.append(el('i',String(i+1).padStart(2,'0')),label);rows.append(b);
    });
   }else if(tab==='parts'){
    const term=low($('search').value).trim(),sheetCode=/^l[0-9]+$/.test(term);
    list.forEach((p,i)=>{
     if((level&&level!==p.level)||(sheetCode&&!low(p.name).endsWith(' · '+term))||!low(p.name+' '+(p.profile?.type||'')+' '+p.detail).includes(term))return;
     const b=btn('',()=>{drawer(false);setHide(false);go(i);choose(i);},'part'+(selected===i?' active':''));
     const s=el('span',p.name);s.append(el('span',keys[p.group],'sub'));b.append(s);rows.append(b);
    });
    if(!rows.children.length)rows.append(el('p','Eşleşen parça yok.'));
   }else{
    if(!notes.length)rows.append(el('p','Ölç veya Not ekle aracını seçip model üzerinde bir noktaya dokunun.'));
    notes.forEach((n,i)=>{
     const b=btn('',()=>{drawer(false);showNote(i);},'memo'+(active===i?' active':''));
     b.append(el('strong',(i+1)+'. '+(n.b?measure(n.a,n.b)[0]:n.author||'Not')),el('span',n.b?measure(n.a,n.b)[1]:n.msg,'sub'),el('span',list[n.part].name,'sub'));
     const div=el('div','','memoActions');
     if(!n.b)div.append(btn('Düzenle',()=>edit(n,i)));
     div.append(btn('Sil',()=>{notes.splice(i,1);dirty=true;active=-1;clearPick();renderRows();redraw();}));
     rows.append(b,div);
    });
    if(notes.length)rows.append(el('p','Notları ve ölçüleri iletmek için İndir ile bir kopya kaydedin.'));
   }
   update();
  }
  for(const id of ['stages','parts','notes'])$(id).onclick=()=>renderRows(id);
  $('search').oninput=()=>renderRows('parts');
  function update(){
   const p=list[step];refresh();$('timeline').value=step;text('count',(step+1)+' / '+list.length);
   text('title',step===last&&selected<0&&!atStep?'Tamamlanmış model':list[nowPart()].name);
   text('detail',step===last&&selected<0&&!atStep?list.length+' parça grubu · '+keys.length+' bölüm':list[nowPart()].detail||keys[list[nowPart()].group]);
   if(tab==='stages')[...$('rows').children].forEach((b,i)=>{b.classList.toggle('active',p.group===i);b.classList.toggle('done',p.group>i);});
   $('prev').disabled=step===0;$('next').disabled=step===last;
  }
  function clearPick(){selected=alone=-1;$('picked').hidden=true;active=-1;first=null;if(readyUI)update();}
  function pickBar(name,detail,actions=[]){
   const b=$('picked');b.replaceChildren();const s=el('span',name);s.append(el('small',detail,'sub'));s.lastChild.style.color='#d0e2e4';b.append(s,...actions,btn('✕',()=>{clearPick();resetFit();redraw();}));b.hidden=false;
  }
  function choose(i){
   selected=i;active=-1;
   const p=list[i],b=info[i].b;
   const lengths=[0,1,2].map(j=>val(b[j+3]-b[j]));
   pickBar(p.name,p.detail||'Parça ölçüleri · '+lengths.join(' × ')+' cm',[btn(alone===i?'Tümü':'Tek göster',()=>{alone=alone===i?-1:i;resetFit();choose(i);})]);
   if(tab==='parts')renderRows();update();redraw();
  }
  function measure(a,b){
   const dx=a[0]-b[0],dy=a[1]-b[1],dz=Math.abs(a[2]-b[2]);
   return [val(Math.hypot(dx,dy,dz))+' cm','Yatay '+val(Math.hypot(dx,dy))+' cm · Kot '+val(dz)+' cm'];
  }
  function showNote(i){
   const n=notes[i];go(n.step??last);setLevel(n.level||'');setHide(!!n.hide);if(n.cam){cam={...n.cam};$('view').value=n.view||'custom';}alone=n.alone??-1;active=i;
   if(n.b)pickBar(...measure(n.a,n.b));else pickBar(n.author||'Not '+(i+1),n.msg,[btn('Düzenle',()=>edit(n,i))]);
   renderRows('notes');redraw();
  }
  function edit(n,i){
   waiting={n,i};text('where',list[n.part].name);$('message').value=n.msg||'';$('author').value=n.author||$('author').value;
   $('edit').showModal();$('message').focus();
  }
  $('cancel').onclick=()=>$('edit').close();
  $('confirm').onclick=()=>{
   const msg=$('message').value.trim();if(!msg){$('message').focus();return;}
   const {n,i}=waiting;n.msg=msg;n.author=$('author').value.trim();if(i<0)notes.push(n);
   dirty=true;$('edit').close();tool('orbit');showNote(i<0?notes.length-1:i);drawer(false);hint('Not kaydedildi. Paylaşmak için kopyayı indirin.');
  };
  function oneClick(x,y){
   stop();paint();const t=pick(x,y);
   if(!t){if(mode==='orbit'||mode==='pan'){clearPick();redraw();}else hint('Görünür bir yüzeye dokunun.');return;}
   const n={part:t.part,a:t.p,cam:{...cam},step,alone,hide,level,view:$('view').value};
   if(mode==='note'){edit(n,-1);return;}
   if(mode==='measure'){
    if(!first){first=t;hint((t.corner?'Köşe':'Yüzey')+' seçildi. İkinci noktayı seçin.',0);redraw();return;}
    if(Math.hypot(...t.p.map((x,i)=>x-first.p[i]))<.01){hint('Farklı bir nokta seçin.');return;}
    n.a=first.p;n.b=t.p;n.part=first.part;n.to=t.part;n.snap=first.corner&&t.corner;
    first=null;notes.push(n);dirty=true;active=notes.length-1;renderRows('notes');pickBar(...measure(n.a,n.b));
    hint(n.snap?'İki köşe arası':'Yüzey ölçümü · Yaklaşık');redraw();return;
   }
   choose(t.part);
  }
  function tool(id){
   stop();mode=id;first=null;hint('');$('picked').hidden=true;selected=-1;update();
   for(const name of ['orbit','pan','measure','note'])$(name).classList.toggle('on',name===id);
   cv.classList.toggle('point',id==='note'||id==='measure');
   if(id==='note')hint('Not bırakılacak noktaya dokunun.',0);
   if(id==='measure')hint('İki köşe veya yüzey noktası seçin.',0);redraw();
  }
  for(const id of ['orbit','pan','measure','note'])$(id).onclick=()=>tool(id);
  function setHide(v){hide=v;text('roof',hide?'Çatıyı göster':'Çatıyı gizle');$('roof').classList.toggle('on',hide);}
  $('roof').onclick=()=>{stop();clearPick();setHide(!hide);update();redraw();};
  $('roof').hidden=!list.some(p=>p.phase>=4)||!list.some(p=>p.phase<4);
  if(list.every(p=>p.phase===4||p.phase===5)&&list.some(p=>p.phase===4)){
   const label=document.createElement('span');label.textContent=list.some(m=>m.detail.includes('İç düzen'))?'İç düzen referanstır · Kesim için kullanmayın':'Üst başlıklar · Ön inceleme';
   label.style.cssText='position:absolute;top:64px;left:50%;transform:translateX(-50%);padding:4px 9px;font-size:12px;color:#754719;background:#fff4de;border-radius:6px;white-space:nowrap;pointer-events:none';
   $('stage').prepend(label);
   const b=document.createElement('button');b.id='oneSteel';b.textContent='Tek makas';b.title='Seçilen veya ilk makası karşıdan göster';
   $('roof').after(b);
   b.onclick=()=>{
    stop();tool('orbit');
    if(alone>=0){clearPick();cam.perspective=true;[cam.yaw,cam.pitch]=iso;$('view').value='iso';resetFit();redraw();return}
    const i=list[selected]?.phase===4?selected:list[step]?.phase===4?step:list.findIndex(p=>p.phase===4);
    clearPick();if(i>step){step=i;update()}
    alone=i;const edge=info[i].b,front=edge[3]-edge[0]>edge[4]-edge[1];
    cam.perspective=false;cam.yaw=front?0:90;cam.pitch=0;$('view').value=front?'front':'right';
    resetFit();choose(i);
   };
  }
  function resetFit(){cam.zoom=1;cam.x=cam.y=0;}
  $('fit').onclick=()=>{resetFit();redraw();};
  $('projection').onchange=e=>{cam.perspective=e.target.value==='perspective';redraw()};
  $('view').onchange=()=>{const a={iso,front:[0,0],right:[90,0],left:[270,0],back:[180,0],top:[0,90]}[$('view').value];if(a){cam.perspective=a===iso;$('projection').value=cam.perspective?'perspective':'parallel';[cam.yaw,cam.pitch]=a;resetFit();redraw();}};
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{hint('Tam ekran için tarayıcı menüsünü kullanın.');}};
  if(!document.fullscreenEnabled)$('full').hidden=true;
  function go(i,overview=false){
   stop();if(mode==='note'||mode==='measure')tool('orbit');clearPick();step=clamp(i,0,last);atStep=!overview;if(!overview&&!visible(step)){if(hide&&list[step].phase>=4)setHide(false);if(level&&level!==list[step].level)setLevel('')}update();redraw();
  }
  $('timeline').max=last;$('timeline').oninput=()=>go(+$('timeline').value);
  $('prev').onclick=()=>go(step-1);$('next').onclick=()=>go(step+1);
  $('end').onclick=()=>{setLevel('');setHide(false);go(last,true);resetFit();renderRows('stages');};
  let readyUI=false;
  let loop=0,position=1,paused=false,t0=0,atStep=Number.isInteger(D.start);
  const pref=matchMedia('(prefers-reduced-motion: reduce)');
  $('motion').checked=!pref.matches;
  pref.addEventListener?.('change',()=>{$('motion').checked=!pref.matches;redraw()});
  const speed=()=>Number($('speed').value);
  function timeFor(p){
   if(p.profile)return 2450;
   if(p.kind==='wallPanel'||p.kind==='jobFrame'||p.kind==='trussU'||p.kind==='ridgeCap')return 1390;
   if(p.kind==='ceiling'||p.kind==='miniRail'||p.kind==='pipeClamp'||p.kind==='gutterHanger')return 610;
   return p.phase===2?1450:950;
  }
  function movement(){
   if(!playing&&!paused||!$('motion').checked||step<0||list[step].kind==='foundation'||position>=.72)return [0,0,0];
   const a=position/.72,t=1-a*a*(3-2*a),p=list[step],b=info[step].b;
   if(p.joint?.role==='u')return [...p.joint.dir.map(x=>x*8*t),0];
   if(p.joint?.role==='side')return [...p.joint.dir.map(x=>-x*9*t),0];
   if(p.joint?.role==='front')return [0,0,0];
   if(p.phase===0)return [0,0,t*12];
   if(p.phase===2||['rainGutter','pipeClamp','rainDownpipe','gutterHanger','lining'].includes(p.kind)){
    const [x,y]=center(step),u=x-(all[0]+all[3])/2,v=y-(all[1]+all[4])/2;
    const side=b[3]-b[0]<b[4]-b[1];
    return [side?Math.sign(u||1)*t*40:0,side?0:Math.sign(v||1)*t*40,t*6];
   }
   if(p.kind==='wallPanel'&&p.line){
    const [a,b,c,d]=p.line,l=Math.hypot(c-a,d-b)||1;
    const lastJoint=list[step-1]?.profile,[x,y]=lastJoint?.at||[a,b];
    const sign=(x-(c+a)/2)*(c-a)+(y-(b+d)/2)*(d-b)>0?-1:1;
    return [sign*(c-a)/l*15*t,sign*(d-b)/l*15*t,43*t*t];
   }
   return [0,0,t*(p.profile?65:p.phase===4?62:p.kind==='footRail'||p.kind==='miniRail'?14:35)];
  }
  function indicator(){
   if(sequence||alone>=0||mode==='measure'||mode==='note'||active>=0)return;
   const i=nowPart(),p=list[i];
   if(!p||!visible(i)||selected<0&&!atStep)return;
   const a=info[i].b,v=center(i);
   // The bounding box top is the high end of a slope, not the centre of the Z guide.
   if(p.kind!=='zRail'&&p.kind!=='endCap'&&p.kind!=='ridgeCap'&&!p.name.startsWith('Sandviç panel · L'))v[2]=a[5];
   if(p.profile)[v[0],v[1]]=p.profile.at;
   const [dx,dy,dz]=movement(),[x,y]=project(v),[X,Y]=project([v[0]+dx,v[1]+dy,v[2]+dz]);
   if(!Number.isFinite(X+Y)||X<0||X>w||Y<0||Y>h)return;
   ctx.save();ctx.scale(ratio,ratio);const u=X/ratio,r=Y/ratio;
   ctx.lineWidth=1.6;ctx.strokeStyle='#b35400';ctx.fillStyle='#fff';
   if(Math.hypot(x-X,y-Y)>6*ratio){
    ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(u,r);ctx.lineTo(x/ratio,y/ratio);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(x/ratio,y/ratio,4,0,7);ctx.stroke();
   }
   ctx.fillStyle='#ed871c';ctx.strokeStyle='#fff';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(u,r,5,0,7);ctx.fill();ctx.stroke();
   const label=p.profile?.code||p.code||p.name.split(' · ').at(-1);
   if(label&&label.length<22&&w/ratio>260&&h/ratio>205){
    ctx.font='600 12px Segoe UI, sans-serif';const R=ctx.measureText(label).width/2+10;
    const U=clamp(u+(u>w/ratio*.58?-1:1)*(R+24),R+8,w/ratio-R-8),V=clamp(r<100?r+29:r-30,78,h/ratio-77);
    ctx.strokeStyle='#935012';ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(u,r);ctx.lineTo(U,V);ctx.stroke();
    ctx.fillStyle='#783b10';ctx.beginPath();ctx.roundRect(U-R,V-12,R*2,24,6);ctx.fill();
    ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,U,V);
   }
   ctx.restore();
  }
  function stop(freeze=false){
   cancelAnimationFrame(loop);
   if(freeze&&playing)paused=true;
   if(!freeze){paused=false;position=1}
   playing=false;text('play',paused?'▶ Devam':'▶ Oynat');redraw();
  }
  function startStep(i){
   step=i;position=0;atStep=true;duration=timeFor(list[step]);update();
   if(tab==='stages'){
    const row=$('rows').querySelector('.active');
    if(row&&row.offsetParent)row.scrollIntoView({block:'nearest'});
   }
  }
  function tick(now){
   if(!playing)return;
   position=clamp(position+Math.max(0,Math.min(140,now-t0))*speed()/duration,0,1);t0=now;
   if(position>=1){
    if(($('hold').checked&&(list[step].profile||list[step].pocket))||($('checkStop').checked&&D.materials&&
      (list[step].review||!list[step].mat?.length||list[step].mat?.some(id=>materials[id]?.pending&&(!materials[id].checkSteps||materials[id].checkSteps.includes(step)))))){stop();text('play','▶ Devam');update();return}
    if(step===last){stop();update();return}
    startStep(step+1);
   }
   paint(true);loop=requestAnimationFrame(tick);
  }
  function play(first=false){
   if(playing&&!first){stop(true);return}
   const resume=paused&&!first,from=step;
   const pos=position;stop();clearPick();tool('orbit');setLevel('');setHide(false);
   if(first)resetFit();
   playing=true;t0=performance.now();
   if(resume){position=pos;update()}else startStep(first||from===last?0:from+1);
   text('play','Ⅱ Duraklat');tick(t0);
  }
  $('play').onclick=()=>play();$('again').onclick=()=>play(true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop(true)});
  $('motion').onchange=()=>redraw();
  // Details are computed from the packed model, also in a downloaded, offline copy.
  const materials=D.materials||[],joints=[],byPanel=new Map();
  list.forEach((p,i)=>{if(p.pocket)joints.push(i);if(!p.profile)return;joints.push(i);for(const a of p.profile.panels){
    if(!byPanel.has(a))byPanel.set(a,[]);byPanel.get(a).push(i)
  }});
  const stage=$('stage').parentNode;
  const firstFrame=list.findIndex(p=>p.kind==='jobFrame'||p.kind==='trussU');
  const concreteCheck='Beton metrajını Su basmanı paftasından kontrol edin.';
  const missing=D.materials?list.flatMap((p,i)=>p.mat?.length?[]:[{name:p.name,level:p.level,group:keys[p.group],size:p.detail,issue:p.kind==='foundation'?concreteCheck:'Malzeme satırı yok · ayrı kontrol',steps:[i],pending:true}]):[];
  let inspecting=true,reading=-2,cutIndex=-1,shown=-1;
  const nowPart=()=>selected>=0?selected:alone>=0?alone:step;
  const quantity=(r,v)=>v==null?'—':val(v)+' '+r.unit;
  const nameAt=i=>list[i].code||list[i].name;
  const here=i=>list[i]?.level||'';
  const center=i=>info[i].b.slice(0,3).map((v,j)=>(v+info[i].b[j+3])/2);
  function jump(i){
    if(i==null||i<0)return;
    drawer(false);setLevel('');setHide(false);go(i);resetFit();
    if(tab!=='stages')renderRows('stages');
    const row=$('rows').querySelector('.active');if(row)row.scrollIntoView({block:'nearest'});
  }
  function turn(dir){
   const i=nowPart(),at=dir===1?joints.find(n=>n>i):joints.findLast(n=>n<i);
   jump(at??(dir===1?joints[0]:joints.at(-1)));
  }
  $('nextJoint').onclick=()=>turn(1);$('prevJoint').onclick=()=>turn(-1);
  $('jumpTools').hidden=!joints.length;$('hold').parentNode.hidden=!joints.length;
  $('firstJoint').onclick=()=>jump(joints[0]);

  $('infoBtn').onclick=()=>{inspecting=!inspecting;reading=-2;refresh();redraw()};
  $('closeInfo').onclick=()=>$('infoBtn').click();
  function svg(root,tag,props,t){
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const k in props)node.setAttribute(k,props[k]);if(t!=null)node.textContent=t;root.append(node);return node;
  }
  function drawSection(root,j,i){
   const g=list[j].profile,[x,y]=g.at;
   const edge=Math.max(12,...g.polygons.flatMap(p=>p.map(a=>Math.hypot(a[0]-x,a[1]-y))));
   const scale=56/edge,to=([a,b])=>[126+(a-x)*scale,89+(b-y)*scale];
   const line=(a,b,width,c,dash)=>svg(root,'line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],'stroke-width':width,stroke:c,'stroke-dasharray':dash||'none'});
   const tags=[];
   for(const n of g.panels){
    if(!list[n]?.line)continue;
    const [x1,y1,x2,y2,k]=list[n].line,a=to([x1,y1]),b=to([x2,y2]);
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;
    const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len;
    const isPlaced=n<=i,arm=n===i;
    line(a,b,k*scale,arm?'#bf650b':isPlaced?'#6b8b86':'#adbdc1');
    line(a,b,Math.max(1,k*scale-2),arm?'#ffe2ad':isPlaced?'#c1ded9':'#e3eaea');
    line(a,b,1,isPlaced?'#64938d':'#a2b8bb','5 4');
    const start=(a[0]-126)*dx+(a[1]-89)*dy,end=start+len;
    const lenTo=Math.min(102/Math.max(.01,Math.abs(dx)),70/Math.max(.01,Math.abs(dy)));
    const t=clamp((end>-start?lenTo:-lenTo)-start,0,len);
    tags.push([a[0]+t*dx,a[1]+t*dy,nameAt(n),arm?'#964005':isPlaced?'#095c51':'#425d62']);
   }
   for(const path of g.polygons)svg(root,'polygon',{points:path.map(p=>to(p).join(',')).join(' '),fill:'#0a5350',stroke:'#073f3c','stroke-width':1.6,'stroke-linejoin':'round'});
   for(const [a,b,name,col] of tags){
    const u=clamp(a,22,230),v=clamp(b,13,165);
    svg(root,'rect',{x:u-18,y:v-10,width:36,height:20,rx:4,fill:'#fff',opacity:.95});
    svg(root,'text',{x:u,y:v+4,'text-anchor':'middle','font-size':11,fill:col,'font-weight':700},name);
   }
  }
  // Vertical section at a supported point, in mm. The display crop ends
  // inside the support. No extra profile is implied at post locations.
  function showPocket(root,d){
   const steel='#304e60',green='#086e5f',orange='#ad4d0e';
   const s=3.45,x=88,floor=144,y=floor-d.insertMm*s,edge=x+d.mouthMm*s;
   const t=d.sheet*10*s,back=x+d.gapMm*s,front=edge-d.gapMm*s;
   const rect=(x,y,width,height,fill)=>svg(root,'rect',{x,y,width,height,fill});
   const path=(points,stroke,width=.9,dash='')=>svg(root,'polyline',{points:points.map(q=>q.join(',')).join(' '),fill:'none',stroke,'stroke-width':width,'stroke-dasharray':dash});
   const label=(a,b,v,color=steel,size=10,align='start')=>svg(root,'text',{x:a,y:b,fill:color,'font-size':size,'font-weight':650,'text-anchor':align},v);
   const cap=floor-d.drop*10*s;
   rect(36,cap,x-t-36,158-cap,'#dae4e8');
   rect(36,cap-t,x-36,t,steel);rect(x-t,cap,t,floor-cap+t,steel);
   rect(x,floor,edge-x+t,t,steel);rect(edge,y,t,floor-y,steel);
   rect(back,13,front-back,floor-13,'#b4ddd0');
   path([[back,13],[back,floor],[front,floor],[front,13]],green,1.05);
   for(let v=13;v<floor-10;v+=9)path([[back+1,v+8],[front-1,v]],'#78b5a4',.52);
   path([[(front+back)/2,23],[137,23]],green);label(142,26,'Betopan',green,11);
   label(142,39,val(d.thickness*10)+' mm',green);
   label(14,21,'İÇ',steel,9);label(237,21,'DIŞ →',steel,9,'end');
   label(13,68,'Omega',steel);path([[55,65],[x-t/2,65]],steel);
   path([[edge+t,y],[204,y]],orange,.9,'3 2');path([[edge+t,floor],[204,floor]],orange,.9,'3 2');
   const mx=158;
   path([[mx,y],[mx,floor]],orange,1.3);
   for(const [v,sign] of [[y,1],[floor,-1]])svg(root,'polygon',{points:[[mx,v],[mx-2.7,v+sign*6],[mx+2.7,v+sign*6]].map(p=>p.join(',')).join(' '),fill:orange});
   label(141,y-6,'Dudak üstü',orange,9);label(169,(floor+y)/2+4,val(d.insertMm)+' mm',orange,13);
   label(142,158,'Alt kıvrım',orange,9);
   path([[x,151],[x,157],[edge,157],[edge,151]],steel,.9);
   label((x+edge)/2,170,val(d.mouthMm)+' mm',steel,10,'middle');
  }
  function showEnd(root,d){
   const s=Math.min(.47,104/(Math.abs(d.gap)+71)),px=x=>62+x*s,py=y=>128-y*s;
   for(const [kind,points] of d.paths){
    svg(root,'polygon',{points:points.map(([x,y])=>[px(x),py(y)].join(',')).join(' '),fill:kind==='upper'?'#7f9b9f':kind==='lower'?'#305961':'#aababe'});
   }
   const x=px(0),y=py(d.gap);
   svg(root,'line',{x1:x,x2:x,y1:24,y2:163,stroke:'#345862','stroke-dasharray':'4 4'});
   for(const v of [128,y])svg(root,'line',{x1:x-20,x2:x+12,y1:v,y2:v,stroke:'#b4520d','stroke-width':1.5});
   svg(root,'line',{x1:x-7,x2:x-7,y1:128,y2:y,stroke:'#b4520d','stroke-width':2});
   svg(root,'text',{x:87,y:121,'font-size':12,fill:'#943806','font-weight':700},val(d.gap)+' mm');
   svg(root,'text',{x:13,y:18,'font-size':11,fill:'#244d54'},'Makas ucu');
  }
  function showGap(root,d){
   const {section, gap, codes}=d;
   const a=Math.min(...section.map(v=>v[0])),b=Math.max(...section.map(v=>v[0])),s=212/(gap+b-a);
   const px=x=>20+(x-a)*s;
   svg(root,'rect',{x:px(gap+a),y:50,width:(b-a-gap)*s,height:65,fill:'#ffdbb3'});
   for(const [n,c] of codes.entries()){
    const x=n*gap;
    svg(root,'polyline',{points:section.map(([u,v])=>[px(x+u),109-v*s].join(',')).join(' '),stroke:n?'#b44b14':'#006a59','stroke-width':2.1,fill:'none'});
    svg(root,'text',{x:px(x),y:30,'text-anchor':'middle',fill:n?'#963d0a':'#015b4a','font-size':13,'font-weight':700},c);
    svg(root,'line',{x1:px(x),x2:px(x),y1:37,y2:133,stroke:'#708790','stroke-dasharray':'4 3'});
   }
   svg(root,'line',{x1:px(0),x2:px(gap),y1:130,y2:130,stroke:'#576f76'});
   svg(root,'text',{x:126,y:151,'text-anchor':'middle',fill:'#173c49','font-size':12},val(gap)+' mm');
  }
  function map(root,i){
   const b=info[i].b,flat=list.filter(p=>p.kind==='wallPanel'&&p.line&&(!here(i)||p.level===here(i)));
   const dx=all[3]-all[0],dy=all[4]-all[1],scale=Math.min(214/(dx||1),145/(dy||1));
   const px=x=>126+(x-all[0]-dx/2)*scale,py=y=>89+(y-all[1]-dy/2)*scale;
   function bar(l,c,sz){svg(root,'line',{x1:px(l[0]),y1:py(l[1]),x2:px(l[2]),y2:py(l[3]),stroke:c,'stroke-width':sz})}
   for(const p of flat)bar(p.line,'#81a09d',Math.max(1.2,p.line[4]*scale));
   if(list[i].kind==='foundation'){
    // The envelope includes the entrance. Project its top faces and risers instead
    // of showing a rectangle as wide as the entire slab in front of the steps.
    const tops=[],edges=new Set();
    for(let j=info[i].start;j<list[i].end;j+=4){
     const t=[point(tris[j]),point(tris[j+1]),point(tris[j+2])];
     const xy=t.map(([x,y])=>px(x)+','+py(y));
     if(t.every(v=>v[2]===t[0][2])){
      if(t[0][2]>b[2])tops.push('M'+xy.join('L')+'Z');
     }else{
      const side=[...new Set(xy)].sort();
      if(side.length===2)edges.add('M'+side.join('L'));
     }
    }
    svg(root,'path',{d:tops.join(''),fill:'#ed962e','fill-opacity':.24});
    svg(root,'path',{d:[...edges].join(''),fill:'none',stroke:'#bf650b','stroke-width':1.8,'stroke-linecap':'round'});
   }else if(list[i].line)bar(list[i].line,'#c3610c',4);
   else{
    const x=px(b[0]),y=py(b[1]),w=(b[3]-b[0])*scale,h=(b[4]-b[1])*scale;
    svg(root,'rect',{x,y,width:Math.max(w,2),height:Math.max(h,2),stroke:'#bf650b',fill:'#ed962e','fill-opacity':.24,'stroke-width':1.8});
   }
   const [x,y]=center(i);
   svg(root,'circle',{cx:px(x),cy:py(y),r:4.3,fill:'#bf5208',stroke:'#fff','stroke-width':1.5});
   svg(root,'text',{x:10,y:17,fill:'#516967','font-size':10},'Plan');
  }
  function refresh(){
   const i=nowPart(),p=list[i];
   const overview=i===last&&selected<0&&alone<0&&!playing&&!atStep;
   $('frameKey').hidden=!D.marks?.length||hide||step<firstFrame;
   const open=inspecting&&!!p&&visible(i)&&!overview&&mode!=='measure'&&mode!=='note'&&active<0;
   $('infoBtn').setAttribute('aria-pressed',String(inspecting));$('infoBtn').classList.toggle('on',inspecting);
   stage.classList.toggle('hasDetail',open);$('inspector').hidden=!open;
   if(!open){reading=-2;return}
   if(reading===i)return;reading=i;
   $('inspector').scrollTop=0;
   const closest=byPanel.get(i)||[],j=p.profile?i:closest.find(n=>n===i-1)??closest.find(n=>n===i+1)??closest[0];
   const g=list[j]?.profile;
   cutIndex=g?j:-1;
   text('phase',keys[p.group]+'  ·  '+(i+1));
   text('partName',p.name);
   text('spec',p.detail||'');
   const root=$('diagram');root.replaceChildren();root.style.overflow='hidden';
   if(g)drawSection(root,j,i);else if(p.pocket)showPocket(root,p.pocket);else if(p.heel)showEnd(root,p.heel);else if(p.clearance)showGap(root,p.clearance);else map(root,i);
   text('cutLabel',p.pocket?'Betopan ve omega · düşey kesit':p.heel?'Uç görünüşü · modelden':p.clearance?'Aşık kesiti · profil sınırları':g?(j===i?'Model kesiti · üstten':list[j].name+' · kesit'):(p.guide?'Temsili konum · üstten':'Modeldeki konumu · üstten'));
   const near=$('near');near.replaceChildren();
   if(g){
    near.append(el('b','Bağlanan panolar'),document.createTextNode(g.panels.map(nameAt).join(' · ')||'Pano bağlantısı kontrol edilmeli'));
    if(p.profile)near.append(el('span','Kesit şematiktir.','sub'));
   }else if(p.guide)near.append(el('span','Hat gösterimi · Kesim için kullanmayın.','sub'));
   const supply=$('supply');supply.replaceChildren();
   if(p.review)near.append(el('span',p.review,'attn'));
   if(D.materials&&!p.mat?.length)supply.append(el('span',p.kind==='foundation'?concreteCheck:'Bu adımın malzeme satırı yok. Ayrı kontrol edin.','attn'));
   for(const id of p.mat||[]){
    const r=materials[id];if(!r)continue;
    const b=btn('',()=>openStock('current'));
    b.append(el('b',r.name+(r.size&&p.mat.length>1?' · '+r.size:'')),el('span',(r.qty==null?'Sevk miktarı bekleniyor':'Sevk toplamı '+quantity(r,r.qty))+(r.spare?' · '+val(r.spare)+' yedek dahil':'')));
    if(r.note)b.append(el('span',r.note));
    const issue=r.pending&&!(p.review&&r.checkSteps?.length)?warning(r):'';
    if(issue&&![...b.children].some(child=>child.textContent===issue))b.append(el('span',issue,'attn'));
    supply.append(b);
   }
   const up=$('upcoming');up.replaceChildren();
   if(list[i+1])up.append(el('b','Sıradaki'),document.createTextNode(list[i+1].name));
  }
  $('cutView').onclick=()=>{
   stop();const i=nowPart(),p=list[i];
   $('drawing').replaceChildren(...[...$('diagram').childNodes].map(s=>s.cloneNode(true)));
   text('largeName',cutIndex<0?p.name:list[cutIndex].name);
   text('largeDetail',cutIndex<0?(p.detail||keys[p.group]):[list[cutIndex].detail,list[cutIndex].profile.panels.map(nameAt).join(' · ')].filter(Boolean).join(' / '));
   const seat=p.pocket;
   text('largeNote',seat?'Omega bulunan kesitte levha alt kıvrıma oturur. Her iki yanda '+val(seat.gapMm)+' mm model boşluğu var. Bu kesit imalat toleransı belirtmez.':p.review||(cutIndex<0?'Modeldeki konum, üstten görünüş.':"Koyu çizgiler metal profili gösterir. Yeşil panolar yerleşti, gri panolar sırada. Bu şematik model kesiti imalat detayı içermez."));
   $('large').showModal();
  };
  $('closeLarge').onclick=()=>$('large').close();
  function openStock(filter){
   stop();$('filter').value=filter;$('query').value='';drawStock();$('stock').showModal();
  }
  const low=s=>String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
  const warning=r=>r.issue||(!r.steps.length?'3B eşleşmesi yok':r.qty==null?'Sevk miktarı bekleniyor':/seçilmedi/.test(r.size)?'Tür seçimi bekleniyor':r.pending?'Teyit gerekiyor':'');
  function drawStock(){
   const i=nowPart(),filter=$('filter').value,term=low($('query').value);
   const source=filter==='unlisted'?missing:filter==='current'?[...materials,...missing]:materials;
   const rows=source.filter(r=>(filter==='unlisted'||filter==='all'||filter==='pending'&&r.pending||filter==='miss'&&!r.steps.length||filter==='current'&&r.steps.includes(i))&&low([r.level,r.group,r.name,r.size,r.status].join(' ')).includes(term));
   const box=$('inventory'),table=el('table',''),head=table.createTHead().insertRow();
   for(const title of ['Kalem ve ölçü','Hesap','Sevk','Montaj'])head.append(el('th',title));
   const body=table.createTBody();
   for(const r of rows){
    const tr=body.insertRow(),name=tr.insertCell();
    name.append(el('strong',r.name),el('span',[r.level,r.size].filter(Boolean).join(' · '),'sub'));
    if(r.note)name.append(el('span',r.note,'sub'));
    tr.insertCell().textContent=quantity(r,r.calc);
    const stock=tr.insertCell();stock.textContent=quantity(r,r.qty);
    if(r.spare)stock.append(el('span',val(r.spare)+' yedek dahil','sub'));
    const c=tr.insertCell();
    if(r.steps.length){
     const steps=filter==='pending'&&r.checkSteps?.length?r.checkSteps:r.steps;
     const n=steps.find(k=>k>i)??steps[0];
     const btnGo=btn('Adım '+(n+1)+' ↗',()=>{$('stock').close();jump(n);});
     c.append(btnGo,el('span',r.steps.length+' eşleşme','sub'));
    }
    if(r.pending)c.append(el('span',warning(r),'attn sub'));
    else c.append(el('span',r.status,'sub'));
   }
   box.replaceChildren(rows.length?table:el('p','Bu filtrede kalem yok.'));box.scrollTop=0;
   shown=rows;
   text('summary',rows.length+' sonuç · '+materials.length+' kalemden '+materials.filter(r=>r.pending).length+' teyit · '+materials.filter(r=>!r.steps.length).length+' kalem 3B’de yok · '+missing.length+' adım listede yok');
   text('warns',(D.warnings||[]).join(' '));
  }
  $('query').oninput=drawStock;$('filter').onchange=drawStock;
  $('stockBtn').onclick=()=>openStock('all');$('stockBtn').hidden=!materials.length&&!missing.length&&!D.warnings?.length;
  text('warnCount',materials.some(r=>r.pending)?' · '+materials.filter(r=>r.pending).length+' teyit bekliyor':'');
  $('closeStock').onclick=()=>$('stock').close();
  $('csv').onclick=()=>{
   const row=v=>v.map(s=>{s=String(s??'');if(/^\s*[+=@\x2d]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(';');
   const lines=[row(['Kat','Grup','Malzeme','Ölçü','Birim','Hesap','Sevk','Yedek dahil','Durum','Kontrol','Açıklama','Montaj adımları'])];
   for(const r of shown)lines.push(row([r.level,r.group,r.name,r.size,r.unit,r.calc==null?'':val(r.calc),r.qty==null?'':val(r.qty),r.spare??'',r.status,warning(r),[r.note,...new Set((r.checkSteps||[]).map(n=>list[n].review))].filter(Boolean).join(' '),r.steps.map(n=>n+1).join(', ')]));
   download(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/csv;charset=utf-8'}),'-montaj-kontrol.csv');
  };
  readyUI=true;
  const held=new Map();let down=null;
  const distance=()=>{const [a,b]=[...held.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1;};
  const zoom=(factor,x=0,y=0)=>{const old=cam.zoom;cam.zoom=clamp(old*factor,.18,65);cam.x=x+(cam.x-x)*cam.zoom/old;cam.y=y+(cam.y-y)*cam.zoom/old;};
  $('plus').onclick=()=>{zoom(1.3);redraw();};$('minus').onclick=()=>{zoom(1/1.3);redraw();};
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0016),e.offsetX/cv.clientWidth-.5,e.offsetY/cv.clientHeight-.5);redraw(true);},{passive:false});
  cv.oncontextmenu=e=>e.preventDefault();
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);held.set(e.pointerId,{x:e.clientX,y:e.clientY});down=held.size===1?{x:e.clientX,y:e.clientY}:null;};
  cv.onpointermove=e=>{
   const p=held.get(e.pointerId);if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y,two=held.size>1,old=two?distance():1;
   p.x=e.clientX;p.y=e.clientY;
   if(down&&Math.hypot(down.x-p.x,down.y-p.y)<4)return;down=null;
   if(two){zoom(distance()/old);cam.x+=dx/(2*cv.clientWidth);cam.y+=dy/(2*cv.clientHeight);}
   else if(mode==='pan'||e.shiftKey||e.buttons!==1){cam.x+=dx/cv.clientWidth;cam.y+=dy/cv.clientHeight;}
   else{cam.yaw+=dx*.4;cam.pitch=clamp(cam.pitch+dy*.32,0,90);$('view').value='custom';}
   redraw(true);
  };
  cv.onpointerup=e=>{held.delete(e.pointerId);if(down&&e.button===0)oneClick(e.offsetX,e.offsetY);down=null;redraw();};
  cv.onpointercancel=()=>{held.clear();down=null;redraw();};
  window.addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
   if(e.key==='ArrowRight')go(step+1);if(e.key==='ArrowLeft')go(step-1);
   if(e.key==='Escape'){clearPick();tool('orbit');drawer(false);}
   if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();$('play').click();}
  });
  $('report').onclick=()=>{stop();$('printChoice').showModal();};
  $('printBack').onclick=()=>$('printChoice').close();
  $('printView').onclick=()=>printProject(false);
  $('printSequence').onclick=()=>printProject(true);
  const paper=$('paper');
  window.addEventListener('afterprint',()=>{document.body.classList.remove('printing');paper.replaceChildren();redraw();});
  async function printProject(series){
   $('printChoice').close();stop();paper.replaceChildren();
   const state=[cam,step,selected,alone,hide,level],ready=[];
   function sheet(i,title,subtitle){
    paint();const page=el('article',''),head=el('div','PLAN STUDIO   /   '+i,'stamp');
    head.append(el('span',D.name));const pic=new Image();pic.src=cv.toDataURL('image/png');
    if(pic.decode)ready.push(pic.decode());
    page.append(head,el('h2',title),el('p',subtitle),pic);paper.append(page);return page;
   }
   try{
    if(series){
     sequence=true;selected=alone=-1;level='';hide=false;
     records.forEach(({name,start,count},i)=>{
      step=start+count-1;cam={perspective:state[0].perspective,yaw:iso[0],pitch:list[step].phase<=3?38:23,zoom:1,x:0,y:0};
      sheet(String(i+1).padStart(2,'0')+' / '+records.length,name,'Montaj adımları '+(start+1)+' – '+(step+1)+'   ·   '+list.length+' adım').append(el('p',D.info,'foot'));
     });
    }else{
     const page=sheet('3D İNCELEME',alone>=0?list[alone].name:keys[list[step].group],(step+1)+' / '+list.length+' adım · '+notes.length+' kayıt');
     if(!$('inspector').hidden){
      const block=el('div','','printDetail'),root=$('diagram').cloneNode(true),meta=el('div','');
      root.removeAttribute('id');root.setAttribute('width','180');root.setAttribute('height','127');
      for(const section of ['partName','spec','cutLabel','near','supply']){
       const copy=$(section).cloneNode(true);
       for(const item of copy.querySelectorAll('b,span,button'))item.append(' ');
       if(copy.textContent.trim())meta.append(el('p',copy.textContent.trim()));
      }
      block.append(root,meta);page.append(block);
     }
     notes.forEach((n,i)=>page.append(el('p',(i+1)+'. '+list[n.part].name+' — '+(n.b?measure(n.a,n.b).join(' · ')+(n.snap?'':' (yüzey)'):(n.author?n.author+' · ':'')+n.msg))));
     page.append(el('p',D.info,'foot'));
    }
   }finally{sequence=false;[cam,step,selected,alone,hide,level]=state;paint();}
   await Promise.all(ready);document.body.classList.add('printing');window.print();
  }
  renderRows(notes.length?'notes':'stages');new ResizeObserver(()=>redraw()).observe(cv);paint();
  if(D.showPocket&&list[step]?.pocket){jump(step);refresh();$('cutView').click()}
 }
})();
/* Project review */
