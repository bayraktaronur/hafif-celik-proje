/* Plan coordinates are cm. A shipment unit is not necessarily a physical occurrence. */
(function(root){
 'use strict';
 const xy=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y);
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 function opening(o,s,nodes){
  if(!o||!s||o.segId!==s.id||!Number.isFinite(o.t)||!(o.en>0&&Number.isFinite(o.en)))return null;
  const p=nodes.get(s.n1),q=nodes.get(s.n2);
  if(!xy(p)||!xy(q))return null;
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
  if(!len||o.t< -1e-8||o.t*len+o.en>len+.001)return null;
  const a={x:p.x+dx*o.t,y:p.y+dy*o.t},b={x:a.x+dx*o.en/len,y:a.y+dy*o.en/len};
  return {a,b,p:mid(a,b),start:len*o.t,end:len*(1-o.t)-o.en};
 }
 function geometry(g,balconies=new Map()){
  const nodes=new Map(g.nodes.map(n=>[n.id,n])),walls=new Map(g.segs.map(s=>[s.id,s])),openings=new Map();
  for(const o of g.elemanlar){
   const line=opening(o,walls.get(o.segId),nodes);
   if(line)openings.set(o.id,{...line,o});
  }
  function position(s){
   const o=openings.get(s.id);
   if(o)return {...o,id:s.id,kind:'opening'};
   // The generic list only knew point locations. Show both ends of a
   // roof axis even when the shipment row has no single point.
   const axis=s.roofTransfer==='frame'?s.frame:s.purlinRule||s.run;
   if(xy(axis?.p)&&xy(axis?.q)){
    const a=axis.p,b=axis.q;
    return {a,b,p:mid(a,b),id:s.id,kind:'source',label:axis.label||(axis.trussKind==='head'?'Baş makas':'Orta makas')};
   }
   if(!xy(s.point))return null;
   const p={x:s.point.x,y:s.point.y};
   const bay=/^balcony(H?):(.+):(\d+)$/.exec(s.id);
   if(bay){
    const segment=balconies.get(bay[2]),top=segment?.height;
    if(top>0&&Number.isFinite(top))p.topCm=top;
    const label=s.panelLabel||('Balkon '+(segment?.code||'')+(bay[1]?' · H ':' · Pano ')+(Number(bay[3])+(bay[1]?0:1)));
    if(bay[1])return {p,id:s.id,kind:'joint',label,balcony:true};
    if([s.a,s.b,s.ux,s.uy].every(Number.isFinite)){
     const d=(s.b-s.a)/2,edge=t=>({...p,x:p.x+t*s.ux,y:p.y+t*s.uy});
     return {p,a:edge(-d),b:edge(d),id:s.id,kind:'panel',label,balcony:true};
    }
   }
   if(s.id?.startsWith('panel:')&&[s.a,s.b,s.ux,s.uy].every(Number.isFinite)){
    const d=(s.b-s.a)/2,edge=t=>({x:p.x+t*s.ux,y:p.y+t*s.uy});
    return {p,a:edge(-d),b:edge(d),id:s.id,kind:'panel',label:s.panelLabel};
   }
   return {p,id:s.id,label:s.code,kind:s.id?.startsWith('joint:')?'joint':'source'};
  }
  return {nodes,walls,openings,position};
 }
 const norm=s=>String(s??'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function index(g,raw,buildingRows=null,balconies){
  const level=g.building?.levels[g.building.active],geo=geometry(g,balconies);
  const lookup=new Map(),catalog=buildingRows||raw;
  if(buildingRows)for(const r of raw)for(const s of r.sources||[])lookup.set(level.id+'/'+s.id,s);
  const rows=[];
  for(const r of catalog){
   const refs=buildingRows?(r.ids||[]).map(k=>lookup.get(k)).filter(Boolean):r.sources||[];
   const spanRow=buildingRows&&Number.isInteger(r.span)&&[r.span,r.span+1].includes(g.building?.active);
   if(buildingRows&&!refs.length&&r.where!==level.name&&!spanRow)continue;
   if(spanRow&&r.position)refs.push({id:'span/'+r.span+'/'+(r.ids?.[0]||r.name),point:r.position,code:r.partCode});
   const marks=[];
   for(const source of refs){
    const mark=geo.position(source);
    if(!mark)continue;
    const candidate=mark.o?.id??source.opening?.id;
    const openingId=geo.openings.has(candidate)?candidate:null;
    marks.push({...mark,source,openingId});
   }
   if(marks.length&&marks.every(m=>m.openingId!=null))marks.sort((a,b)=>String(a.openingId).localeCompare(String(b.openingId),'tr',{numeric:true}));
   const key=JSON.stringify([level?.id,r.where,r.group,r.name,r.size,r.unit,r.key,r.ids]);
   const group=marks.some(m=>m.kind==='joint')?'Birleşim':r.group;
   rows.push({key,r,refs,marks,floor:levelKey(g),group,search:norm([...refs.flatMap(s=>[s.id,s.opening?.id,...(s.segIds||[])]),r.group,r.name,r.size,r.where,group,...marks.map(m=>m.o?.tip_),...marks.map(m=>m.label)].join(' '))});
  }
  return {rows,geo};
 }
 // References are local to a document. Never persist list indices or display ordinals.
 function levelKey(g){return g.building?.levels?.[g.building.active]?.id??null;}
 function origin(g,type,id){
  if(id==null||!['eleman','seg','node'].includes(type))return null;
  const floor=levelKey(g);
  return {floor,type,id,key:JSON.stringify([floor,type,id])};
 }
 function sourceMatches(s,type,id){
  if(id==null)return false;
  if(type==='eleman')return s.id===id||s.opening?.id===id;
  if(type==='seg')return !!s.segIds?.includes(id);
  return type==='node'&&String(s.id).startsWith('joint:'+id+':');
 }
 function matches(entry,type,id){return entry.refs.some(s=>sourceMatches(s,type,id));}
 function linked(entry,ref){
  return !!ref&&entry.floor===ref.floor&&matches(entry,ref.type,ref.id);
 }
 function code(m,i){
  return m.roofCode||(/^[a-zA-Z]\d{1,3}$/.test(m.openingId)?m.openingId:i+1);
 }
 function amount(r,sh,format){
  const unit=n=>Number.isFinite(n)?(format(n)+' '+(r.unit||'')).trim():'—';
  if(r.inPanel){
   const volume=(r.calculated??r.net).toLocaleString('tr-TR',{maximumFractionDigits:6})+' m³';
   const notice=(r.warning||r.preparation?.warning||'').includes('Kesim teyidi')?'Ön hesap · Kesim enini doğrulayın.':'';
   return {total:'Pano içinde',tag:volume,calculated:volume,spare:'—',pending:false,notice,stock:null};
  }
  const external=r.buyer||r.group==='Alıcı',service=r.jobCost||r.group==='Saha işi';
  const pending=!external&&!service&&(r.stale||r.preparation?.stale||!Number.isFinite(r.qty));
  const total=external?'Alıcıya ait':service?'Sevk dışı':pending?'Teyit gerekli':unit(r.qty);
  const warning=r.warning||r.preparation?.warning||'';
  const stock=r.packing?unit(sh.base):Number.isFinite(r.preparation?.stock)?unit(r.preparation.stock):null;
  const notice=external||service?'':pending?'Miktar için teyit gerekli.':
    warning.includes('Kesim boşluğu teyit edilmedi')?'Kesim boşluğunu doğrulayın.':
    warning.includes('Ürün ölçüsü girilmedi')?'Ürün ölçüsü eksik. Hesap açıklığa göre.':
    /geçici 1:1/i.test(warning)?'Geçici 1:1 hesabı. Adedi doğrulayın.':
    /teyit edilmedi|teyit gerekli|geçici oran|kontrol bekliyor|doğrulanmadı/i.test(warning)?'Ayrıntılardaki uyarıyı kontrol edin.':'';
  return {total,pending,notice,calculated:unit(r.calculated??r.net),stock,
   spare:external||service||pending?'—':unit(sh.spare),tag:external||service||pending?total:total+(notice?' · teyit':' sevk')};
 }
 function primary(rows,type,id){
  return rows.find(x=>type==='eleman'?x.refs.some(s=>s.id===id):matches(x,type,id))||rows.find(x=>matches(x,type,id));
 }
 function place(marks,project,w,h,r=10){
  const used=[];
  return marks.map(({p},i)=>{
   const origin=project(p);if(!xy(origin))return null;
   const x=origin.x,y=origin.y;
   if(x<0||x>w||y<0||y>h)return null;
   let a=x,b=y,ok=false;
   for(const d of [1.65,2.8,4.2,5.5]){
    for(let n=0;n<8;n++){
     const theta=(n-2)*Math.PI/4,u=x+r*d*Math.cos(theta),v=y+r*d*Math.sin(theta);
     if(u<r+1||v<r+1||u>w-r-1||v>h-r-1||used.some(t=>Math.hypot(t.a-u,t.b-v)<2*r+2))continue;
     a=u;b=v;ok=true;break;
    }
    if(ok)break;
   }
   const spot={x,y,a,b,i};used.push(spot);return spot;
  });
 }
 // Only record exact model coincidences. A manually entered coordinate is deliberately independent.
 function references(nodes,segs,elements){
  const map=new Map(),geo=geometry({nodes,segs,elemanlar:elements});
  for(const n of nodes)map.set('n/'+n.id,n);
  for(const [id,o] of geo.openings)for(const k of ['a','p','b'])map.set('e/'+id+'/'+k,o[k]);
  for(const s of segs){
   const a=geo.nodes.get(s.n1),b=geo.nodes.get(s.n2);
   if(xy(a)&&xy(b))map.set('w/'+s.id,mid(a,b));
  }
  return map;
 }
 function rulerRef(list,nodes,segs,elements,fixtures,project){
  if(list[0]?.startsWith?.('fixture:')){
   const f=fixtures?.find(o=>'fixture:'+o.id===list[0]);
   if(!f)return 'null';
   const stamp=[f.id,f.kind,f.x,f.y,f.w,f.d,f.angle||0,!!f.mirror];
   if(list[1]==='drain'){
    const data=project.building?.active>0?null:project.foundation?.plumbing;
    const fixed=data?.points?.find(p=>p.source===f.id&&(p.method!=='Aday'||/Elle/.test(p.origin||'')));
    const link=data?.reservations?.linked?.find(o=>o.id===f.id&&o.kind===f.kind);
    const outlet=root.FoundationUI?.fixtureDrain?.(f,data||null);
    const automatic=f.kind==='shower'&&f.bathPort?.nearCorner&&!link&&!Number.isFinite(f.bathPort?.dx);
    stamp.push(fixed?['fixed',fixed.x,fixed.y]:[outlet?.x??link?.dx??f.bathPort?.dx,outlet?.y??link?.dy??f.bathPort?.dy,
      ...(automatic?[f.bathPort.cornerX,f.bathPort.cornerY]:[])]);
   }
   return JSON.stringify(stamp);
  }
  const ids=new Set(list),n=new Map(nodes.map(p=>[p.id,p]));
  return JSON.stringify([segs.filter(s=>ids.has(s.id)).map(s=>[s.id,n.get(s.n1)?.x,n.get(s.n1)?.y,n.get(s.n2)?.x,n.get(s.n2)?.y,s.k,s.pnlCfg?.dizi]),(elements||[]).filter(e=>ids.has(e.segId)).map(e=>[e.id,e.t,e.en,e.segId])]);
 }
 // Each end owns its own target. Screen-only movement uses the same resolver
 // as a committed edit, but never writes the ghost to the document or history.
 const isFitting=r=>typeof r?.ids?.[0]==='string'&&r.ids[0].startsWith('fixture:');
 const linkedMeasure=a=>!!a?.dimKind&&Array.isArray(a.planMeasureRefs)&&a.planMeasureRefs.some(isFitting);
 const rounded=v=>Math.round(v*1e9)/1e9;
 const extents=f=>Math.abs((f.angle||0)%180)===90?[f.d,f.w]:[f.w,f.d];
 const rectangular=f=>Math.abs((f.angle||0)%90)<1e-7;
 function target(p,ref,kind,clear){
  // A 403 file can already contain an out-of-date endpoint. Recover the
  // original location from its stored pose, never from the moved fixture.
  let pose;
  try{pose=JSON.parse(ref.stamp)}catch{return null}
  if(!Array.isArray(pose)||'fixture:'+pose[0]!==ref.ids[0])return null;
  const [,,x,y,w,d,angle,mirror]=pose;
  if(![x,y,w,d,angle].every(Number.isFinite)||w<=0||d<=0)return null;
  if(ref.ids[1]==='drain')return {type:'drain'};
  const dx=p.x-x,dy=p.y-y;
  if(Math.hypot(dx,dy)<1e-6)return {type:'center'};
  const old={w,d,angle},[spanX,spanY]=extents(old);
  // A clearance measures a facing edge in the plan, even after a quarter turn.
  if(clear&&rectangular(old)){
   const k=kind==='vertical'?'y':kind==='horizontal'?'x':null;
   const v=k==='y'?dy/spanY:dx/spanX;
   if(k&&Math.abs(Math.abs(v)-.5)<1e-5)
    return {type:'face',k,side:Math.sign(v),ratio:rounded(k==='y'?dx/spanX:dy/spanY)};
  }
  const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  return {type:'point',u:rounded((c*dx+s*dy)*(mirror?-1:1)/w),v:rounded((-s*dx+c*dy)/d)};
 }
 function locate(f,a,g){
  if(!a||!f)return null;
  if(a.type==='center')return {x:f.x,y:f.y};
  if(a.type==='drain'){
   const data=g.building?.active>0?null:g.foundation?.plumbing;
   const fixed=data?.points?.find(p=>p.source===f.id&&(p.method!=='Aday'||/Elle/.test(p.origin||'')));
   if(fixed)return {x:fixed.x,y:fixed.y};
   const port=root.FoundationUI?.fixtureDrain(f,data||null);
   return port&&root.BathPorts?.coords(f,port.x,port.y);
  }
  if(a.type==='face'&&rectangular(f)&&['x','y'].includes(a.k)&&[1,-1].includes(a.side)&&Number.isFinite(a.ratio)){
   const [w,d]=extents(f);
   return {x:f.x+w*(a.k==='x'?a.side/2:a.ratio),y:f.y+d*(a.k==='y'?a.side/2:a.ratio)};
  }
  if(a.type==='point'&&Number.isFinite(a.u)&&Number.isFinite(a.v)){
   const t=(f.angle||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t),u=a.u*f.w*(f.mirror?-1:1),v=a.v*f.d;
   return {x:f.x+c*u-s*v,y:f.y+s*u+c*v};
  }
  return null;
 }
 function follow(note,g,ghost=null){
  if(!linkedMeasure(note))return note;
  const refs=note.planMeasureRefs,rad=note.angle*Math.PI/180;
  const ends=[{x:note.x,y:note.y},{x:note.x+note.w*Math.cos(rad),y:note.y+note.w*Math.sin(rad)}];
  const marks=refs.slice(),otherRefs=Array.isArray(note.atelierRefs)?note.atelierRefs.slice():null;
  if(ghost&&!refs.some(r=>isFitting(r)&&r.ids[0]==='fixture:'+ghost.id))return note;
  const products=ends.map((p,i)=>{
   const r=refs[i];if(!isFitting(r))return null;
   const id=r.ids[0].slice(8);
   return ghost?.id===id?ghost:g.fixtures?.find(el=>el.id===id);
  });
  // For a 403 plan, infer a facing edge only on a square projection.
  const square=note.dimKind==='vertical'?Math.abs(ends[0].x-ends[1].x)<1e-5:
   note.dimKind==='horizontal'&&Math.abs(ends[0].y-ends[1].y)<1e-5;
  const anchors=products.map((f,i)=>f&&(refs[i].anchor||target(ends[i],refs[i],note.dimKind,square)));
  const [a0,a1]=anchors;
  // When two products pass each other, the clearance is still the distance
  // between their facing sides. Do not span both bodies from outside to outside.
  const pair=a0?.type==='face'&&a1?.type==='face'&&a0.k===a1.k&&a0.side===-a1.side;
  if(pair){
   const k=a0.k,sign=Math.sign(products[1][k]-products[0][k]);
   const size=f=>extents(f)[k==='x'?0:1];
   if(sign&&sign!==a0.side&&Math.abs(products[1][k]-products[0][k])>=(size(products[0])+size(products[1]))/2-1e-7){
    anchors[0]={...a0,side:sign};anchors[1]={...a1,side:-sign};
   }
  }
  let changed=false;
  for(let i=0;i<2;i++){
   const r=refs[i],anchor=anchors[i],f=products[i];
   if(!f)continue;
   const stamp=rulerRef(r.ids,g.nodes,g.segs,g.elemanlar,[f],g);
   if(stamp===r.stamp&&anchor?.side===(i?a1:a0)?.side)continue;
   const p=locate(f,anchor,g);
   if(!p||![p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<1e7))continue;
   ends[i]={x:rounded(p.x),y:rounded(p.y)};
   marks[i]={...r,anchor,stamp};
   if(otherRefs)otherRefs[i]=null;
   changed=true;
  }
  if(!changed)return note;
  const [a,b]=ends,dx=rounded(b.x-a.x),dy=rounded(b.y-a.y),w=Math.hypot(dx,dy);
  if(w>100000)return note;
  const angle=w<1e-9?note.angle:(Math.atan2(dy,dx)*180/Math.PI+360)%360;
  return {...note,x:a.x,y:a.y,w,angle,planMeasureRefs:marks,...(otherRefs?{atelierRefs:otherRefs}:{})};
 }
 // Pasting the product and its dimension together must not keep
 // the pasted endpoint bound to the original product.
 function remapFittings(d,map){
  for(const a of d.annotations||[]){
   if(!linkedMeasure(a))continue;
   for(const r of a.planMeasureRefs){
    if(!r?.ids?.length)continue;
    const fitting=isFitting(r);
    if(fitting){
     const id=map.get(r.ids[0].slice(8));
     if(!id){r.ids=['fixture:missing:'+a.id];r.stamp='';continue}
     r.ids[0]='fixture:'+id;
    }else if(r.ids.every(id=>map.has(id)))r.ids=r.ids.map(id=>map.get(id));
    else continue;
    r.stamp=rulerRef(r.ids,d.n,d.s,d.e,d.fixtures,d);
   }
   delete a.atelierRefs;
  }
 }
 // A wall-face clearance depends on the solid face at the measured point.
 // Older files stamped the entire panel, even segments in adjacent rooms.
 function sameFace(stamp,now,p){
  let old,current;
  try{old=JSON.parse(stamp);current=JSON.parse(now)}catch{return false}
  if(!Array.isArray(old?.[0])||!Array.isArray(old[1])||!Array.isArray(current?.[0]))return false;
  const candidates=([walls,holes])=>walls.filter(w=>{
   if(!Array.isArray(w))return false;
   const [id,x,y,u,v,k]=w,L=Math.hypot(u-x,v-y);
   if(!L||!Number.isFinite(k))return false;
   const t=((p.x-x)*(u-x)+(p.y-y)*(v-y))/L;
   const offset=Math.abs((p.x-x)*(v-y)-(p.y-y)*(u-x))/L;
   if(t<-.0001||t>L+.0001||Math.abs(offset-k/2)>.0001)return false;
   // Resolve an old entry by ID only when it still has the original pose.
   return !holes.some(h=>{
    if(!Array.isArray(h))return true;
    const seg=h[3]??current[1].find(c=>c[0]===h[0]&&c[1]===h[1]&&c[2]===h[2])?.[3];
    return (seg==null||seg===id)&&t>=h[1]*L-.0001&&t<=h[1]*L+h[2]+.0001;
   });
  }).map(w=>JSON.stringify(w.slice(0,6))).sort();
  const before=candidates(old),after=candidates(current);
  return before.length>0&&JSON.stringify(before)===JSON.stringify(after);
 }
 function wallChanged(ref,now,p,note){
  if(now===ref.stamp)return false;
  if(!isFitting(ref)){
   const [walls,holes]=JSON.parse(now);
   if(JSON.stringify([walls,holes.map(h=>h.slice(0,3))])===ref.stamp)return false;
  }
  if(isFitting(ref)||!(ref.face===true||(!('face' in ref)&&linkedMeasure(note))))return true;
  return !sameFace(ref.stamp,now,p);
 }
 function followOpening(note,all){
  if(!note.dimKind||!Array.isArray(note.atelierRefs))return;
  const rad=note.angle*Math.PI/180;
  const ends=[{x:note.x,y:note.y},{x:note.x+note.w*Math.cos(rad),y:note.y+note.w*Math.sin(rad)}];
  let moved=false;
  for(let i=0;i<2;i++){
   const key=note.atelierRefs[i];
   if(typeof key!=='string'||!key.startsWith('e/'))continue;
   const v=all.get(key);if(!xy(v))return;
   if(Math.hypot(ends[i].x-v.x,ends[i].y-v.y)<.0001)continue;
   ends[i]=v;moved=true;
  }
  if(!moved)return;
  const [a,b]=ends,dx=rounded(b.x-a.x),dy=rounded(b.y-a.y),w=Math.hypot(dx,dy);
  if(w<.01||w>100000)return;
  Object.assign(note,{x:a.x,y:a.y,w,angle:(Math.atan2(dy,dx)*180/Math.PI+360)%360});
 }
 function syncFittings(g){
  let all;
  for(const a of g.annotations||[]){
   if(Array.isArray(a.atelierRefs)&&a.atelierRefs.some(k=>typeof k==='string'&&k.startsWith('e/'))){
    all??=references(g.nodes,g.segs,g.elemanlar);
    followOpening(a,all);
   }
   if(!linkedMeasure(a))continue;
   const next=follow(a,g);
   if(next!==a)Object.assign(a,next);
  }
 }

 function bind(note,a,b,g){
  const marks=[a,b].map(p=>p.ids?.length?{ids:p.ids,stamp:rulerRef(p.ids,g.nodes,g.segs,g.elemanlar,g.fixtures,g)}:null);
  marks.forEach((r,i)=>{
   if(r&&!isFitting(r))r.face=(i?b:a).kind==='clearEnd';
   if(isFitting(r)){
    const p=i?b:a;
    r.anchor=target(p,r,note.dimKind,p.kind==='clearEnd');
   }
  });
  if(marks.some(Boolean))note.planMeasureRefs=marks;
  const all=references(g.nodes,g.segs,g.elemanlar);
  const refs=[a,b].map((p,i)=>{
   if(isFitting(marks[i]))return null;
   if(!xy(p)||p.label==='Elle girildi')return null;
   const keys=[...all].filter(([,v])=>xy(v)&&Math.hypot(v.x-p.x,v.y-p.y)<.0001).map(([k])=>k);
   return keys.length===1?keys[0]:null;
  });
  if(refs.some(Boolean))note.atelierRefs=refs;
 }
 // Do not issue an obsolete fitting measurement on a sheet, even when the
 // associated wall changed while the fitting itself stayed in place.
 function staleFitting(note,g){
  if(!linkedMeasure(note)&&!note.atelierRefs?.some?.(k=>typeof k==='string'&&k.startsWith('e/')))return false;
  return stale({n:g.nodes,s:g.segs,e:g.elemanlar,fixtures:g.fixtures,foundation:g.foundation,building:g.building,annotations:[note]}).length>0;
 }
 function stale(d){
  const notes=(d.annotations||[]).filter(o=>o.dimKind&&(Array.isArray(o.atelierRefs)||Array.isArray(o.planMeasureRefs)));
  if(!notes.length)return [];
  const all=references(d.n,d.s,d.e);
  return notes.flatMap(note=>{
   const rad=note.angle*Math.PI/180,length=note.w*(note.dimKind==='horizontal'?Math.abs(Math.cos(rad)):note.dimKind==='vertical'?Math.abs(Math.sin(rad)):1);
   const ends=[note,{x:note.x+note.w*Math.cos(rad),y:note.y+note.w*Math.sin(rad)}];
   return ends.flatMap((p,i)=>{
    const ref=note.planMeasureRefs?.[i];
   if(Array.isArray(ref?.ids)&&!note.atelierRefs?.[i]?.startsWith?.('e/')&&wallChanged(ref,rulerRef(ref.ids,d.n,d.s,d.e,d.fixtures,d),p,note))return [{id:note.id,side:i?'B':'A',key:ref.ids[0]?.startsWith?.('fixture:')?'Ürün bağlantısı bulunamadı':'Pano veya yüz değişti',gap:null,length}];
    const key=note.atelierRefs?.[i];if(!key)return [];
    const v=all.get(key),gap=xy(v)?Math.hypot(p.x-v.x,p.y-v.y):null;
    return gap!=null&&gap<.0001?[]:[{id:note.id,side:i?'B':'A',key,gap,length}];
   });
  });
 }

 root.AtelierMap={code,origin,sourceMatches,linked,amount,bind,stale,staleFitting,linkedMeasure,follow,syncFittings,remapFittings,xy,opening,geometry,norm,index,matches,primary,place};
})(typeof window==='undefined'?module.exports:window);
