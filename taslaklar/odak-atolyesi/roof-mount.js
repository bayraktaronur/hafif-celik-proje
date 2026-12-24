/* Measured roof sheets. The editor works in cm. Transfer only the geometry
   needed to read the drawing, in mm, without pricing or raw project data. */
window.RoofMount=(()=>{
 'use strict';
 const C=RoofCore, mm=n=>Math.round(n*10000)/1000, point=p=>({x:mm(p.x),y:mm(p.y)}),
       no=n=>String(n+1).padStart(2,'0'),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 function stock(run,cut){
  const L=run.lengthMm,q=cut?LoadingCore.purlinLap20(L):LoadingCore.purlinStock(L);
  if(!q)return null;
  const pieces=[],joints=[];
  // Only the explicit 200 mm option gives individual overlap positions.
  // The alternate stock solver supplies a SUM. Never distribute it silently.
  if(cut){
   let at=0;
   for(let i=0;i<q.pieces;i++){
    const len=i===q.pieces-1?q.lastMm:i<q.n4200?4200:3000;
    pieces.push([at,at+len]);at+=len-q.lapMm;
    if(i<q.pieces-1)joints.push([at,at+q.lapMm]);
   }
  }
  return {n4200:q.n4200,n3000:q.n3000,overlap:q.overlapMm,pieces,joints,offcut:q.offcutMm||0};
 }
 function readFloor(name,index,out){
  if(!G.roofs?.length)return;
  const model=RoofStudio.model(),lay=C.purlinRuns(G.roofs,model,!!G.opt.osb,true);
  const nodes=new Map(G.nodes.map(n=>[n.id,n])),walls=[];
  for(const s of G.segs){
   const a=nodes.get(s.n1),b=nodes.get(s.n2);if(!a||!b)continue;
   walls.push({p:point(a),q:point(b),v:s.tip==='veranda',k:mm(s.k||10)});
  }
  const doors=[];
  for(const e of G.elemanlar){
   if(e.tip_!=='kapi'||e.kapiTip!=='dis')continue;
   const s=G.segs.find(s=>s.id===e.segId);if(!s)continue;
   const p=nodes.get(s.n1),q=nodes.get(s.n2);
   if(!p||!q)continue;
   const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
   if(!len)continue;
   const t=e.t+e.en/(2*len),a=point({x:p.x+t*dx,y:p.y+t*dy});
   if(finite(a))doors.push(a);
  }
  for(const z of G.roofs){
   const seq=out.length+1,code='Ç'+String(seq).padStart(2,'0');
   const poly=C.footprint(z).map(p=>point(C.transform(z,p)));
   const edges=model.edges.filter(e=>e.zoneId===z.id&&['eave','ridge'].includes(e.type)).map(e=>({kind:e.type,p:point(e.p),q:point(e.q)}));
   const notes=[...new Set(lay.pending.filter(p=>p.zoneId===z.id).map(p=>p.reason))];
   let steel=null;
   const frames=RoofWorkflow.trusses(z).map((t,i)=>{
    const shape=window.PurlinAssembly?.profile?.(z,t,model);
    if(shape&&!steel)steel=shape;
    const p=point(t.p),q=point(t.q),axis=Math.abs(p.x-q.x)<Math.abs(p.y-q.y)?'x':'y';
    const m={key:'M'+no(i),ref:z.id+'-'+C.untransform(z,t.p).x,p,q,axis,pos:p[axis],width:Math.hypot(q.x-p.x,q.y-p.y),
      type:t.trussKind==='head'?'Baş':t.trussKind==='middle'?'Orta':'Özel',support:t.supported===true,role:t.role||'',extra:mm(t.extensionCm||0)};
    if(t.seats){
     m.brackets=t.seats.brackets;m.seats=[t.seats.from,t.seats.to];m.allowance=t.seats.pay.map(mm);m.net=mm(t.seats.net);
     m.miss=m.seats.map(k=>!['H','H3','uç'].includes(k));
    }
    m.steel=!!shape;
    return m
   });
   const axis=frames[0]?.axis||(Math.abs(Math.cos(z.angle*Math.PI/180))>.5?'x':'y');
   const aligned=frames.every(m=>m.axis===axis&&Math.abs(m.q[axis]-m.p[axis])<.01);
   let prev=null;
   frames.sort((a,b)=>a.pos-b.pos).forEach((m,i)=>{
    m.key='M'+no(i);m.offset=aligned?m.pos-frames[0].pos:null;m.gap=aligned&&prev?m.pos-prev.pos:null;
    if(m.gap!=null&&m.gap<.01){m.gap=null;m.shared=prev.shared=true}
    prev=m;
   });
   // A short terminal space is flagged relative to this drawing, never altered.
   const gaps=frames.map(f=>f.gap).filter(g=>g>0).sort((a,b)=>a-b);
   const typical=gaps[Math.floor(gaps.length/2)];
   for(const m of frames)m.check=!!(m.gap&&m.gap<typical*.5);
   const cut=!!G.opt.purlinLap20;
   const runs=lay.runs.filter(r=>r.zoneId===z.id).map((r,i)=>{
    const p=point(r.p),q=point(r.q),side=Math.sign(r.slope)||1;
    const v=C.untransform(z,r.p),factor=Math.hypot(1,r.slope),flat=r.stationMm/factor;
    const eave=v.y-side*flat/10;
    const base=point(C.transform(z,{x:v.x,y:eave}));
    const across=point(C.transform(z,{x:v.x,y:eave+side*10}));
    const dx=(across.x-base.x)/100,dy=(across.y-base.y)/100;
    const dir=Math.abs(dx)>.9?(dx>0?'Soldan sağa':'Sağdan sola'):(dy>0?'Yukarıdan aşağı':'Aşağıdan yukarı');
    const ridgeLines=edges.filter(e=>e.kind==='ridge').map(e=>{
     const a=C.untransform(z,{x:e.p.x/10,y:e.p.y/10}),b=C.untransform(z,{x:e.q.x/10,y:e.q.y/10});
     const end=C.untransform(z,r.q).x;
     return Math.abs(a.y-b.y)<.001&&Math.min(a.x,b.x)<end-.001&&Math.max(a.x,b.x)>v.x+.001?(a.y-eave)*side*10:null
    }).filter(n=>n>0&&n>=flat-.01);
    const ridge=ridgeLines.length?Math.min(...ridgeLines):null;
    return {key:'A'+no(i),ref:r.id,p,q,base,dx,dy,dir,side,flat,eave:mm(eave),slope:Math.abs(r.slope),station:r.stationMm,
      ridge,length:r.lengthMm,stock:stock(r,cut),fromCad:!!r.drawingRefs,returnMm:r.returnMm||0};
   });
   const slopes=[];
   for(const r of runs){
    let s=slopes.find(s=>s.side===r.side&&Math.abs(s.eave-r.eave)<.02&&Math.abs(s.slope-r.slope)<.00001&&(s.ridge==null?r.ridge==null:r.ridge!=null&&Math.abs(s.ridge-r.ridge)<.02));
    if(!s){s={side:r.side,eave:r.eave,slope:r.slope,dir:r.dir,ridge:r.ridge,keys:[]};slopes.push(s)}
    const last=s.keys.length?runs.find(t=>t.key===s.keys.at(-1)):null;
    r.gap=last?r.station-last.station:r.station;s.keys.push(r.key);r.face=slopes.indexOf(s)+1;
   }
   if(!frames.length)notes.push('Bu bölüm için hesaplanmış makas aksı yok.');
   if(!runs.length)notes.push('Bu bölüm için otomatik aşık hattı yok.');
   if(!aligned)notes.push('Makaslar aynı doğrultuda değil. Uç koordinatlarını kontrol edin.');
   if(frames.some(f=>!f.support))notes.push('Bazı makaslarda iki mesnet de doğrulanamadı.');
   if(frames.some(m=>m.miss?.some(Boolean)))notes.push(frames.filter(m=>m.miss?.some(Boolean)).map(m=>m.key).join(', ')+' • H aksı ve mesnet bağlantısı kontrol bekliyor.');
   if(runs.some(r=>!r.stock))notes.push('Özel aşık boyu veya ek kararı gerekiyor.');
   if(runs.some(r=>r.returnMm))notes.push('Duvara dönen aşıkların uçlarını kontrol edin.');
   if(![...frames,...runs].every(m=>finite(m.p)&&finite(m.q))||!poly.every(finite))throw Error('Çatı koordinatlarını kontrol edin.');
   const entries=doors.filter(d=>C.pointIn(poly,d));
   const ties=(window.JobSpec?.ties(z,notes)||[]).map(t=>({...t,p:point(t.p),q:point(t.q)}));out.push({ties,entries,steel,name:z.name||code,code,floor:name,level:index,frames,axis,runs,slopes,edges,poly,walls,cut,notes,aligned});
  }
 }
 function capture(){
  const zones=[],j=Studio.state();
  if(G.building){
   const b=BuildingStudio.current();
   b.levels.forEach((l,i)=>{if(l.plan.roofs?.length)BuildingStudio.inPlan(l.plan,()=>readFloor(l.name,i,zones))});
  }else readFloor('Kat planı',0,zones);
  return {project:j.projectName||'Proje',zones};
 }
 function html(data=capture()){
  if(!data.zones.length)throw Error('Önce Çatı planı bölümünde bir çatı oluşturun.');
  return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plan Studio · Çatı montaj paftaları</title><style>'+css+'</style></head><body>'+
  '<script id="roofData" type="application/json">'+JSON.stringify(data).replace(/</g,'\\u003c').replace(/&/g,'\\u0026')+'</script><script>('+viewer.toString()+')();</script></body></html>';
 }
 function open(){
  try{
   const page=html(),d=document.createElement('dialog'),f=document.createElement('iframe');
   d.id='roofMountDialog';d.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;padding:0;margin:0;border:none;background:white';
   f.style.cssText='display:block;width:100%;height:100%;border:none';f.title='Ölçülü çatı montaj paftaları';
   d.appendChild(f);document.body.appendChild(d);d.onclose=()=>d.remove();f.srcdoc=page;d.showModal();
  }catch(e){Studio.toast(e.message,true)}
 }
 const formats=document.querySelector('#singleExport > div');
 if(formats){
  const b=document.createElement('button');b.type='button';b.className='sib';b.id='exportRoofMount';b.textContent='Ölçülü çatı montaj paftaları';
  b.onclick=()=>{formats.closest('dialog').close();open()};formats.prepend(b)
 }
 const css="*{box-sizing:border-box}body{margin:0;color:#18384e;font:15px/1.4 'Segoe UI',Arial,sans-serif;background:#e9f0f2;font-variant-numeric:tabular-nums}nav,#tools,header,footer,figcaption,.metrics{display:flex;align-items:center;gap:12px}nav{padding:12px 2%;background:white;border-bottom:1px solid #c7d5dc}nav strong{margin-right:16px;font-size:17px;letter-spacing:.4px}button,select{font:inherit;color:inherit;border:1px solid #b8cbd3;background:white;border-radius:7px;padding:8px 13px;cursor:pointer}button:hover,select:hover{border-color:#008671}button:disabled{opacity:.4}#page{width:37%;flex:1;min-width:0}#prev,#next{font:25px/1 Arial;height:40px;padding:0;width:40px}#save{color:white;background:#006b5b;border-color:#006b5b}#tools{padding:10px 2%;font-size:14px;position:sticky;top:0;z-index:1;background:#e9f0f2}#readout{color:#124e49;font-weight:600}#tools[hidden],button[hidden]{display:none}main{margin:0 auto 30px;max-width:1510px;width:97%}article{background:white;padding:2% 2.3% 1.5%;display:none;box-shadow:0 4px 16px #18384e0c}article.on{display:block}header{justify-content:space-between;border-bottom:2px solid #18384e;padding-bottom:16px}h1,h3,p,figure{margin:0}h1{font-size:clamp(24px,2vw,32px);line-height:1.4}small{color:#006b5b;font-weight:650;font-size:14px}p{color:#456476;margin-top:3px}.project{text-align:right;display:grid;gap:3px;overflow-wrap:anywhere;max-width:40%}.project b{font-size:18px}.content{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(430px,1fr);gap:2%;padding:20px 0;align-items:center}figure{display:flex;flex-direction:column;justify-content:center;min-width:0}svg{width:100%;display:block;overflow:visible}figcaption{justify-content:center;font-size:14px;color:#486073;flex-wrap:wrap;margin:10px auto;gap:8px 16px}i{display:inline-block;vertical-align:middle;width:20px;height:3px;margin:0 6px 2px 0}aside{align-self:start;min-width:0}h3{font-size:18px;margin-bottom:12px}table{border-collapse:collapse;width:100%;text-align:right;font-size:clamp(13px,1.1vw,16px)}td,th{white-space:nowrap;border-bottom:1px solid #d6e1e5;padding:8px 6px}th{color:#395669;background:#eff4f6;font-size:.91em}td:first-child,th:first-child{text-align:left;color:#006b5b}tr[data-key],g[data-key]{cursor:pointer}tbody tr:hover,tr.hot{background:#d8f3ed}g.hot>line:not([stroke=\"transparent\"]),g[data-key]:hover>line:not([stroke=\"transparent\"]){stroke:#c04610;stroke-width:6}g.hot>rect{fill:#bc400b}em{font-style:normal;color:#a33b04;font-weight:700}.note{margin-top:14px;padding:6px 0 4px 13px;border-left:3px solid #abcbc8;color:#3b5665;overflow-wrap:anywhere}.note strong{display:block;margin-bottom:3px;color:#006b5b}.warn{background:#fff4df;border-color:#ce650c;padding:10px 14px}.warn,.warn strong{color:#883804}footer{border-top:1px solid #b7cad2;padding-top:14px;justify-content:space-between;font-size:13px;color:#4e6671}footer b{color:#933a0a}footer strong,footer b{white-space:nowrap}.metrics{justify-content:space-around;gap:12px;padding:18px;border-block:1px solid #b7cad2;margin:22px auto;font-size:15px;color:#456476}.metrics b{font-size:22px;color:#18384e}.section-drawing{padding:0 3%}.stock .section-drawing p{font-size:17px;color:#006b5b}.stock .section-drawing svg{max-height:420px}.coords table{font-size:15px}\n@media screen and (max-width:1020px){main{max-width:850px}.content{display:block}figure{margin-bottom:24px}nav strong{display:none}#tools{flex-wrap:wrap;gap:6px}#readout{flex:1;min-width:230px}article{padding:20px}footer{flex-wrap:wrap}table{font-size:15px}}\n@media screen and (max-width:630px){nav{flex-wrap:wrap;gap:5px;justify-content:center}nav select{flex:1;min-width:60%}#next{margin-right:1%}#tools{position:static}#readout{flex-basis:100%;font-size:13px;padding:5px;min-height:45px}button,select{font-size:14px;padding:8px}article{padding:14px 9px}.content{padding:9px 0}header{display:block;padding-bottom:9px}h1{font-size:22px}small{font-size:12px}.project{max-width:none;text-align:left;display:flex;align-items:baseline;gap:9px;margin-top:6px;flex-wrap:wrap}.project b,.project p{font-size:12px}.project small{display:none}table,.coords table{font-size:12px}td,th{padding:9px 3px}aside,figure{overflow:auto}figure>svg,.section-drawing{min-width:530px}.section-drawing{padding:10px}.metrics b{font-size:16px}figcaption{font-size:12px}.note{font-size:14px}}\n@page{size:A3 landscape;margin:10mm}\n@media print{*{print-color-adjust:exact;-webkit-print-color-adjust:exact}body{background:white;font-size:11pt}main{width:auto;max-width:none;margin:0}nav,#tools{display:none}article,article.on{padding:3mm;display:flex;flex-direction:column;min-height:272mm;box-shadow:none;break-before:page}article:first-child{break-before:auto}header{padding-bottom:3mm}.content{grid-template-columns:59% 39%;flex:1;align-items:center}aside{align-self:center}h1{font-size:24pt}svg{max-height:180mm}td,th{padding:6px 5px}tr.hot{background:white}footer{margin-top:auto}figcaption{margin:12px 0}table{font-size:11.5pt}.note{font-size:11pt}}\n\n@media screen and (max-width:630px){\n nav{display:grid;grid-template-columns:36px 1fr 1fr 36px;gap:6px}\n #prev{grid-column:1}#page{width:100%;grid-column:2/4}#next{grid-column:4}\n #print{grid-column:1/3}#save{grid-column:3/4}#exit{grid-column:4}\n #prev,#next{width:36px}\n figure>svg,.section-drawing{min-width:0;width:100%}\n .metrics{padding:9px;gap:8px;font-size:12px}\n #tools{font-size:13px}#tools label{display:none}#readout{min-height:32px}\n #zoom{margin-left:auto}\n body.zoomed figure>svg,body.zoomed .section-drawing{min-width:825px}\n .coords table{font-size:11px}\n}\n@media screen and (min-width:631px){#zoom{display:none}}\n";
 function viewer(){
 'use strict';
 const $=id=>document.getElementById(id),doc=$('roofData'),D=JSON.parse(doc.textContent);
 const fmt=n=>n==null||!Number.isFinite(n)?'—':(Math.abs(n)<.005?0:n).toLocaleString('tr-TR',{maximumFractionDigits:2,useGrouping:false});
 const pt=p=>fmt(p.x)+' / '+fmt(p.y),esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const green='#006b5b',navy='#18384e',orange='#aa4508',blue='#17579b',muted='#537082',soft='#a2b4bf';
 const P=(x,y)=>({x,y}),line=(a,b,c=muted,w=1.3,dash='')=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="'+c+'" stroke-width="'+w+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>',
 text=(p,s,c=navy,size=16,deg=0,weight=600,anchor='middle')=>'<text x="'+p.x+'" y="'+p.y+'" text-anchor="'+anchor+'" dominant-baseline="central" fill="'+c+'" font-weight="'+weight+'" font-size="'+size+'" transform="rotate('+deg+' '+p.x+' '+p.y+')">'+esc(s)+'</text>',
 dot=(p,c,r=4)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.5"/>',
 tag=(p,k,c)=>'<rect rx="4" x="'+(p.x-24)+'" y="'+(p.y-12)+'" width="48" height="24" fill="'+c+'"/>'+text(p,k,'white',15),
 svg=(s,h=616)=>'<svg viewBox="0 0 850 '+h+'" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>';
 function dim(p,q,msg,c=muted,off=0){
  const a=Math.atan2(q.y-p.y,q.x-p.x),u=Math.cos(a),v=Math.sin(a),len=Math.hypot(p.x-q.x,p.y-q.y);
  if(len<1)return '';
  const pos=(t,d)=>P(p.x+t*u-d*v,p.y+t*v+d*u);
  let s=line(pos(0,off),pos(len,off),c,1.1);
  for(const n of [0,len])s+=line(pos(n,Math.min(0,off)-5),pos(n,Math.max(0,off)+5),c,1)+line(pos(n-4,off+4),pos(n+4,off-4),c,1.8);
  if(len>String(msg).length*7.8+6)s+=text(pos(len/2,off-11),msg,c,15,a*180/Math.PI);
  return s
 }
 const cut=(arr,n)=>Array.from({length:Math.ceil(arr.length/n)},(_,i)=>arr.slice(i*n,i*n+n));

 function spread(vals,low,high,dist){
  const ix=vals.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v),out=[];
  dist=Math.min(dist,(high-low)/Math.max(1,vals.length-1));
  let after=low;
  for(const [i,{v,i:j}] of ix.entries()){
   out[j]=Math.min(high-(ix.length-1-i)*dist,Math.max(after,v));after=out[j]+dist;
  }return out
 }
 function mark(k,s){return '<g data-key="'+k+'">'+s+'</g>'}
 function plot(z,items,isM){
  const all=z.poly.concat(...z.frames.concat(z.runs).map(f=>[f.p,f.q]));
  const x=all.map(a=>a.x),y=all.map(a=>a.y),x0=Math.min(...x),y0=Math.min(...y);
  const w=Math.max(...x)-x0,h=Math.max(...y)-y0,sc=Math.min(646/(w||1),440/(h||1));
  const L=415-w*sc/2,T=310-h*sc/2,R=L+w*sc,B=T+h*sc;
  const pos=p=>P(L+(p.x-x0)*sc,T+(p.y-y0)*sc);
  const vertical=isM?z.axis==='x':z.axis==='y';
  const xy=(a,b)=>vertical?P(a,b):P(b,a);
  const ax=p=>vertical?p.x:p.y,lo=vertical?T:L,hi=vertical?B:R;
  const co=f=>ax(pos(f.p));
  let s='<defs><clipPath id="roofClip"><polygon points="'+z.poly.map(pos).map(p=>p.x+','+p.y).join(' ')+'"/></clipPath></defs>';
  const roof='<polygon fill="#f8fbfc" stroke="'+soft+'" stroke-width="1.3" stroke-dasharray="7 4" points="'+z.poly.map(pos).map(p=>p.x+','+p.y).join(' ')+'"/>';
  s+=roof+'<g clip-path="url(#roofClip)">';
  for(const r of z.walls)s+=line(pos(r.p),pos(r.q),isM?'#c1d1d9':'#e1e9ec',Math.max(2,sc*r.k),r.v?'5 5':'');
  s+='</g>';
  for(const f of z.frames)s+=line(pos(f.p),pos(f.q),'#8ba1ac',isM?1.2:2,'5 4');
  for(const r of z.runs)if(!isM)s+=line(pos(r.p),pos(r.q),'#bacbd2',1.5);
  for(const e of z.edges)if(e.kind==='ridge')s+=line(pos(e.p),pos(e.q),'#a55b02',2,'9 5');
  if(isM&&z.ties?.length){
   if(!items.length){
    const keys=new Set(z.ties.flatMap(t=>t.pair.split('–')));
    for(const f of z.frames.filter(f=>keys.has(f.key))){
     const a=pos(f.p),b=pos(f.q),p=vertical?P(a.x,T-22):P(L-28,a.y);
     s+=text(p,f.key,navy,13,0);
    }
   }
   for(const t of z.ties){
    const a=pos(t.p),b=pos(t.q),c='#a35c30',len=Math.hypot(a.x-b.x,a.y-b.y);
    const label=vertical?P((a.x+b.x)/2,a.y-10):P(a.x-12,(a.y+b.y)/2);
    const lines=line(a,b,c,3)+dot(a,c,3.6)+dot(b,c,3.6);
    s+=items.length?lines:mark(t.code,lines+line(a,b,'transparent',11)+(len>40?text(label,t.code,'#87471e',11,vertical?0:-90):''));
   }
  }
  const label=spread(items.map(co),vertical?42:50,vertical?808:565,vertical?52:28);
  const dimSide=hi+28;
  items.forEach((f,i)=>{
   const c=isM?(f.check||!f.support?orange:f.type==='Baş'?navy:blue):green;
   const p=pos(f.p),q=pos(f.q),a=co(f);
   const start=xy(a,lo-6),end=xy(label[i],lo-(vertical?34:44));
   let g=line(p,q,c,3.8)+line(p,q,'transparent',12)+dot(p,f.miss?.[0]?orange:c,f.miss?.[0]?8:4.6)+dot(q,f.miss?.[1]?orange:c,f.miss?.[1]?8:4.6);
   g+=line(xy(a,Math.min(vertical?p.y:p.x,vertical?q.y:q.x)),start,c,1)+line(start,end,c,1.2)+tag(end,f.key,c);
   if(z.aligned&&i){
    const prior=co(items[i-1]),u=Math.min(a,prior),v=Math.max(a,prior);
    const gap=fmt(isM?f.gap:f.flat-items[i-1].flat);
    g+=dim(xy(u,dimSide),xy(v,dimSide),gap,f.check?orange:muted);
    if(v-u<=gap.length*7.8+6){
     if(v-u>=13)g+=text(xy((v+u)/2,dimSide+33),gap,f.check?orange:muted,14,vertical?-90:0);
     else if(f.check){
      const e=xy(v+21,dimSide+7);g+=line(xy((v+u)/2,dimSide),e,orange)+text(xy(v+33,dimSide+7),gap,orange,14)
     }
    }
   }
   if(z.aligned)g+=line(xy(a,hi+3),xy(a,dimSide+4),soft,1);
   s+=mark(f.key,g)
  });
  if(items.length){
   const f=items[0],p=pos(f.p),q=pos(f.q),v=vertical?'y':'x',start=Math.min(p[v],q[v]),end=Math.max(p[v],q[v]);
   const a=(vertical?L:T)-28;
   s+=dim(xy(a,start),xy(a,end),f.key+'   '+fmt(isM?f.width:f.length),navy);
   s+=line(xy(a-4,start),xy(vertical?L:T,start),soft)+line(xy(a-4,end),xy(vertical?L:T,end),soft);
   if(isM&&z.aligned&&z.frames.length>1){
    const first=co(z.frames[0]),last=co(z.frames.at(-1));
    s+=dim(xy(first,hi+70),xy(last,hi+70),fmt(z.frames.at(-1).offset),navy)
   }
   if(!isM){
    const x=vertical?(co(items[0])+co(items.at(-1)))/2:(L+R)/2,y=vertical?(T+B)/2:(co(items[0])+co(items.at(-1)))/2;
    const a=P(x-f.dx*67,y-f.dy*67),b=P(x+f.dx*67,y+f.dy*67);
    s+='<g stroke="white" stroke-width="8" paint-order="stroke">'+text(P(x+(vertical?0:24),y-(vertical?24:0)),'Saçaktan mahyaya',green,15,vertical?0:-90)+'</g>';
    s+=line(a,b,'white',8)+line(a,b,green,3.5);
    for(const side of [-1,1])s+=line(b,P(b.x-13*f.dx+side*7*f.dy,b.y-13*f.dy-side*7*f.dx),green,3.5);
   }
  }
  if(isM)for(const d of z.entries){
   const p=pos(d);
   s+='<path d="M'+p.x+' '+(p.y-9)+' l9 9 -9 9 -9 -9 Z" fill="#823fa2" stroke="white" stroke-width="2"><title>Dış kapı merkezi</title></path>'
  }
  return svg(s)
 }
 function incline(s,runs){
  if(!s.ridge)return '';
  const hyp=Math.hypot(1,s.slope),length=s.ridge*hyp,k=Math.min(730/s.ridge,164/(s.ridge*s.slope||1));
  const x=(850-s.ridge*k)/2,y=296,to=n=>P(x+n*k/hyp,y-n*k*s.slope/hyp);
  const p=to(0),q=to(length),r=P(q.x,p.y);
  let a=line(p,q,navy,5)+line(q,r,soft,1.4,'5 4')+dim(p,r,'Yatay  '+fmt(s.ridge),muted,38);
  a+=text(P(p.x,p.y+16),'Saçak',navy,15,0,600,'start')+text(P(q.x,q.y+36),'Mahya',navy,15,0,600,'end');
  const labels=spread(runs.map(f=>to(f.station).x),35,815,54);
  let prior=runs[0].station;
  for(const [i,f] of runs.entries()){
   const b=to(f.station),e=P(labels[i],b.y-81);
   a+=mark(f.key,dim(to(prior),b,fmt(f.station-prior),blue,-20)+line(b,e,soft,1.1)+tag(e,f.key,green)+dot(b,green,5));
   prior=f.station;
  }
  if(length-prior>0)a+=dim(to(prior),q,fmt(length-prior),blue,-20);
  if(length-prior>0&&length-prior<60/k)a+=line(q,P(q.x+22,q.y-22),orange)+text(P(q.x+22,q.y-36),fmt(length-prior),orange,15);
  return svg(a,355)
 }


 function axon(z){
  // A true projection of the roof surface axes. No invented web or chord sizes.
  const s=z.slopes[0],r=z.runs[0],v=z.slopes[1];
  if(!s?.ridge||!v?.ridge||s.side===v.side||z.poly.length!==4||z.slopes.length!==2||!z.aligned||!z.frames.length||!z.runs.every(t=>Math.abs(t.length-r.length)<.05))return '';
  const d=a=>(a.x-r.base.x)*r.dx+(a.y-r.base.y)*r.dy;
  const rise=a=>d(a)<=s.ridge?d(a)*s.slope:s.ridge*s.slope-(d(a)-s.ridge)*v.slope;
  const eye=(a,h=rise(a))=>P(.84*a.x-.56*a.y,.29*a.x+.44*a.y-h*.95);
  const marks=z.edges.flatMap(e=>[eye(e.p),eye(e.q)]).concat(z.poly.map(a=>eye(a,0)),z.walls.flatMap(w=>[eye(w.p,0),eye(w.q,0)]));
  if(!marks.length)return '';
  const xs=marks.map(m=>m.x),ys=marks.map(m=>m.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const scale=Math.min(734/(w||1),479/(h||1));
  const loc=p=>P(430+(p.x-x-w/2)*scale,317+(p.y-y-h/2)*scale),to=p=>loc(eye(p));
  let g='';
  for(const edge of z.walls)g+=line(loc(eye(edge.p,0)),loc(eye(edge.q,0)),'#dbe5e8',3);
  for(const m of z.frames){
   const slice=a=>P(m.p.x+(a-d(m.p))*r.dx,m.p.y+(a-d(m.p))*r.dy);
   const p=to(slice(0)),q=to(slice(s.ridge)),t=to(slice(s.ridge+v.ridge));
   let body='';
   if(z.steel&&m.steel){
    const steel=z.steel,base=rise(m.p)-steel.heel;
    const pt=(x,y)=>loc(eye(P(m.p.x+(m.q.x-m.p.x)*x/steel.span,m.p.y+(m.q.y-m.p.y)*x/steel.span),base+y));
    body=line(pt(0,0),pt(steel.span,0),navy,2.8);
    for(const [a,b,c,d] of steel.webs)body+=line(pt(a,b),pt(c,d),'#4b7799',1.45);
   }
   g+=mark(m.key,body+line(p,q,blue,4)+line(q,t,blue,4)+line(p,q,'transparent',11)+line(q,t,'transparent',11));
  }
  for(const e of z.edges)if(e.kind==='ridge')g+=line(to(e.p),to(e.q),orange,2,'7 5');
  let annotations='';
  for(const f of z.runs){
   const a=to(f.p),b=to(f.q);
   let t=line(a,b,'white',5)+line(a,b,green,3)+line(a,b,'transparent',11);
   for(const p of [a.y<b.y?a:b])if(!f.gap||f.key===z.slopes[f.face-1].keys.at(-1)){
    const target=P(p.x+(f.gap?(f.face===1?29:-29):0),p.y-38);annotations+=mark(f.key,line(p,target,green)+tag(target,f.key,green));
   }
   g+=mark(f.key,t)
  }
  return svg(g+annotations)
 }
 const table=(titles,rows)=>'<table><thead><tr>'+titles.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([k,...cells])=>'<tr data-key="'+k+'" tabindex="0"><td><b>'+k+'</b></td>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const note=(title,s,warning=false)=>'<div class="note'+(warning?' warn':'')+'"><strong>'+esc(title)+'</strong>'+esc(s)+'</div>';
 const legend=(c,s)=>'<span><i style="background:'+c+'"></i>'+s+'</span>';
 const stockName=q=>!q?'Özel boy teyidi':[[q.n4200,4200],[q.n3000,3000]].filter(a=>a[0]).map(a=>a[0]+' × '+a[1]).join(' + ');
 function profile(z){
  if(z.poly.length!==4||!z.aligned||z.slopes.length!==2||z.frames.length<2)return;
  const f=z.frames[0],last=z.frames.at(-1),a=z.runs.find(t=>t.dx+t.dy>.9),other=z.runs.find(t=>t.dx+t.dy<-.9);
  if(!a?.ridge||!other?.ridge||!z.runs.every(t=>Math.abs(t.length-a.length)<.05))return;
  const axis=z.axis,cross=axis==='x'?'y':'x';
  const left=a.base[cross],ridge=left+a.ridge,right=other.base[cross];
  if(Math.abs(right-other.ridge-ridge)>.05||!z.frames.every(t=>Math.abs(t.p[cross]-f.p[cross])<.05&&Math.abs(t.q[cross]-f.q[cross])<.05))return;
  const m=Math.min(f.p[cross],f.q[cross]),n=Math.max(f.p[cross],f.q[cross]);
  const u=Math.min(a.p[axis],a.q[axis]),v=Math.max(a.p[axis],a.q[axis]);
  if(!z.runs.every(r=>Math.abs(Math.min(r.p[axis],r.q[axis])-u)<.05&&Math.abs(Math.max(r.p[axis],r.q[axis])-v)<.05))return;
  if(m<left-.05||n>right+.05||u>f.pos+.05||v<last.pos-.05)return;
  const rise=a.ridge*a.slope,rise2=other.ridge*other.slope;
  const sc=Math.min(694/(right-left),146/Math.max(1,rise,rise2)),top=61;
  const on=t=>P(425+sc*(t-(right+left)/2),top+(t<=ridge?(ridge-t)*a.slope:(t-ridge)*other.slope)*sc);
  const p=on(left),r=on(right),q=on(ridge),l=on(m),b=on(n);
  let g=text(P(27,20),'01   Makas doğrultusu • '+(cross==='x'?'soldan sağa':'yukarıdan aşağı'),navy,18,0,700,'start');
  g+=line(p,q,blue,4)+line(q,r,blue,4)+line(q,P(q.x,248),muted,1.2,'6 4')+text(P(q.x,39),'Mahya',orange);
  g+=line(l,P(l.x,247),navy,5)+line(b,P(b.x,247),navy,5);
  for(const [s,t,v] of [[p,l,m-left],[r,b,right-n]]){
   const d=s.x<t.x?1:-1;
   g+=line(s,P(s.x,249),soft,1.5,'5 3')+dot(t,navy,5)+dot(s,green,4);
   g+=line(s,P(s.x,s.y-42),green,1.3)+text(P(s.x,s.y-56),fmt(v),green);
  }
  g+=dim(P(l.x,246),P(b.x,246),'Mesnet açıklığı   '+fmt(n-m),navy);
  g+=dim(P(p.x,286),P(r.x,286),'Yatay toplam   '+fmt(right-left),muted);
  g+=line(P(25,321),P(825,321),'#cedcdf')+text(P(27,350),'02   Aşık doğrultusu • '+(axis==='x'?'soldan sağa':'yukarıdan aşağı'),navy,18,0,700,'start');
  const px=t=>78+694*(t-u)/(v-u),y=451;
  g+=line(P(78,y),P(772,y),green,6);
  const labels=spread(z.frames.map(t=>px(t.pos)),55,795,54);
  for(const [i,t] of z.frames.entries()){
   const x=px(t.pos);
   g+=mark(t.key,line(P(x,y-17),P(x,y+17),blue,3)+dot(P(x,y),blue,4));
   if(i===0||i===z.frames.length-1||z.frames.length<=12)g+=mark(t.key,line(P(x,y-18),P(labels[i],y-46),blue)+tag(P(labels[i],y-46),t.key,blue))
  }
  for(const [x,s,val] of [[78,1,f.pos-u],[772,-1,v-last.pos]]){
   g+=line(P(x,y),P(x,y+38),green)+text(P(x,y+52),fmt(val),green);
  }
  g+=dim(P(px(f.pos),y+48),P(px(last.pos),y+48),'İlk ve son makas arası   '+fmt(last.pos-f.pos),navy);
  g+=dim(P(78,y+87),P(772,y+87),'Net aşık hattı   '+fmt(v-u),green);
  const sum=(x,y,w)=>[x,y,w].map(fmt).join(' + ')+' = '+fmt(x+y+w)+' mm';
  push(z,'Saçak ve uç payları','İki ayrı doğrultuda ölçü kontrolü',svg(g,565),legend(blue,'Çatı eğimi ve makas aksları')+legend(green,'Aşık hattı ve yatay paylar'),
   '<h3>Önce iki yönü ayırın</h3>'+
   note('01   /   Makas boyunca','İki taraftaki yatay saçak payını duvar aksından çatı kenarına kadar okuyun. Ortadaki değer mesnet açıklığıdır.')+
   note('Çatı genişliği',sum(m-left,n-m,right-n))+
   note('02   /   Aşık boyunca','İlk ve son makasın dışında kalan mesafeler hat boyuna dahildir. Bu payları bir daha eklemeyin.')+
   note('Aşık uzunluğu',sum(f.pos-u,last.pos-f.pos,v-last.pos))+
   note('Uçlar','Üst çizimdeki dik çizgiler mesnet akslarıdır. Kesit çatı doğrultusunu gösterir. Makas imalat detayı ayrıca doğrulanmalı.',true),z.frames,'profile');
 }

 function jointPages(z){
  const rows=z.frames.filter(f=>f.seats),c=z.axis==='y'?'x':'y',dir=c==='x'?['Sol','Sağ']:['Üst','Alt'];
  const ordered=f=>f.p[c]<f.q[c]?f.seats:f.seats.slice().reverse();
  const ok=k=>['uç','H','H3'].includes(k);
  const name=k=>({'uç':'Köşe aksı','H3':'Üçlü H','H':'H','pencere':'Pencere','pano':'Pano','açıklık':'Açıklık'})[k]||'Kontrol';
  for(const part of cut(rows,10)){
   const r=part[0],v=r.allowance,miss=part.flatMap(f=>ordered(f).map((k,j)=>ok(k)?null:f.key+' / '+dir[j]+' • '+name(k)).filter(Boolean));
   const detail=part.flatMap(f=>f.brackets||[]).filter(Boolean);
   const near=detail.length===1?' Aksa göre pano sınırları '+fmt(detail[0][0])+' ve +'+fmt(detail[0][1])+' mm.':'';
   let g=text(P(425,35),'Karşılıklı iki saçak duvarı',navy,21);
   for(const j of [0,1]){
    const xx=j?674:176;
    g+=text(P(xx,70),dir[j]+' duvar',muted,16)+line(P(xx,93),P(xx,542),'#dbe7ed',17);
   }
   for(const [i,f] of part.entries()){
    const y=111+i*416/Math.max(1,part.length-1),seat=ordered(f),k=f.type==='Baş'?navy:blue;
    let t=tag(P(41,y),f.key,k)+line(P(176,y),P(674,y),k,2.8)+line(P(341,y),P(509,y),'white',24);
    t+=text(P(425,y+5),fmt(f.offset)+' mm',navy,16);
    for(const j of [0,1]){
     const x=j?674:176,a=seat[j],color=ok(a)?(a==='uç'?navy:green):orange;
     if(!ok(a))t+=dot(P(x,y),color,10)+text(P(x,y+5),'!', 'white',15);
     else if(a==='uç')t+='<rect x="'+(x-8)+'" y="'+(y-8)+'" height="16" width="16" fill="'+color+'"/>';
     else t+=line(P(x-11,y-6),P(x+11,y-6),color,3)+line(P(x-11,y+6),P(x+11,y+6),color,3)+line(P(x,y-6),P(x,y+6),color,3)+(a==='H3'?line(P(x+6,y+6),P(x+6,y+15),color,3):'');
     t+=text(P(j?694:156,y+5),name(a),color,15,0,650,j?'start':'end');
    }
    g+=mark(f.key,t);
   }
   g+=text(P(425,582),'Ortadaki ölçüler ilk makasın aksından alınır. Sıralar şematiktir.',muted,15);
   const labels=part.map(f=>[f.key,fmt(f.offset),...ordered(f).map(k=>ok(k)?name(k):'<em>'+name(k)+'</em>')]);
   push(z,'Makas uçları ve H profilleri','Saçak duvarlarında pano birleşim kontrolü',svg(g),legend(green,'H merkezi')+legend(orange,'H bulunamadı')+legend(navy,'Baş makas'),
    '<h3>İki ucu ayrı okuyun</h3>'+table(['Kod','M01’den',...dir],labels)+
    note('Uç payları dahil',fmt(v[0])+' + '+fmt(r.net)+' + '+fmt(v[1])+' = '+fmt(v[0]+r.net+v[1])+' mm. İki köşe payı ilk ve son aralığın içindedir.')+
    (miss.length?note('Bağlantı ayrıntısı gerekli',miss.join(' • ')+'.'+near+' H eşleşmesi yok. Mesnet çözümünü doğrulayın.',true):note('Plan kontrolü','H ile eşleşme geometriktir. Bağlantıyı taşıyıcı projeden kontrol edin.')),part,'frames');
  }
  const s=z.steel;
  if(!s)return;
  const K= Math.min(734/s.span,164/s.crest),map=(x,h)=>P(425+(x-s.span/2)*K,237-K*h);
  let g=text(P(30,29),'01    Çelik makasın görünüşü',navy,20,0,700,'start');
  const steel='#295775',web='#008576',brace='#567f9a';
  const seg=(x,y,u,v,c,w)=>line(map(x,y),map(u,v),c,w);
  const middle=s.depth/2, y0=s.heel-middle*Math.hypot(1,s.slope),y1=s.crest-middle*Math.hypot(1,s.slope);
  g+=seg(0,middle,s.span,middle,steel,s.depth*K)+seg(0,y0,s.span/2,y1,steel,s.depth*K)+seg(s.span/2,y1,s.span,y0,steel,s.depth*K);
  for(const [x,h,y,H] of s.webs)g+=seg(x,h,y,H,x===y?web:brace,Math.max(2,30*K));
  for(const x of [0,s.span]){
   const p=map(x,0);
   g+='<path d="M'+p.x+' 240l-10 13h20z" fill="'+navy+'"/>';
  }
  g+=dim(map(0,0),map(s.span,0),'Mesnet aksları   '+fmt(s.span)+' mm',navy,52);
  g+=text(P(425,323),'Dikme ve çaprazlar referans yerleşimidir. Kesim ölçüsü alınmaz.',orange,16);
  g+=line(P(28,351),P(822,351),'#d0dde1')+text(P(30,385),'02    Bükümlü çelik sac kesitleri',navy,20,0,700,'start');
  for(const j of [0,1]){
   const path=j?s.inner:s.channel,k=j?3.6:2.25,x=j?534:110,y=j?497:427,c=j?web:steel;
   const profile=path.map(([u,h])=>[x+u*k,y-h*k].join(',')).join(' ');
   g+='<polyline points="'+profile+'" stroke="'+c+'" stroke-width="'+(j?3:2.6)+'" fill="none" stroke-linejoin="round"/>';
   const left=j?635:226;
   g+=text(P(left,454),j?'İç profil':'Dış U profili',c,19,0,700,'start');
   for(const [i,t] of (j?['30 × 30 mm','Sac   0,8 mm','Açılım   112 mm']:['51 × 60,45 mm','Sac   1 mm','Açılım   200 mm']).entries())
    g+=text(P(left,488+i*29),t,navy,17,0,500,'start');
  }
  g+=text(P(425,601),'Kesitler farklı büyütmelerle gösterilmiştir.',muted,15);
  push(z,'Prefabrik çelik makas','Karkas ve profil kesitleri   /   Referans uyarlaması',svg(g,620),legend(steel,'Üst ve alt başlık')+legend(web,'Dikme')+legend(brace,'Çapraz'),
   '<h3>Çizimdeki ölçü ve kaynaklar</h3>'+
   note('Proje geometrisi','Mesnet açıklığı '+fmt(s.span)+' mm • Çatı eğimi %'+fmt(s.slope*100)+'. Baş makas ve orta makas kodları yerleşim paftasındadır.')+
   note('Dış U • üst ve alt başlık','Profilin açıklığı gövdeye bakar. Dış U ve iç profil kesitleri AutoCAD profil detayından alınmıştır.')+
   note('İç profil • dikme ve çapraz','SP255 çizimindeki 9360 mm makasın iç düzeni bu açıklığa görsel olarak uyarlandı. Ölçüler her iki projede farklı olabilir.')+
   note('İmalat onayı bekleniyor','Kesit seçimi, iç eleman boyları, delikler, ekler, mesnetler ve bağlantılar bu proje için teyit edilmelidir. Bu görünüşten kesim yapmayın.',true));
 }

 const plans=[];
 function push(z,title,sub,figure,cap,side,items=[],type=''){
  plans.push({z,title,sub,figure,cap,side,items,type})
 }
 for(const z of D.zones){
  const {frames:F,runs:A}=z;
  const first=F[0],dir=z.axis==='x'?'soldan sağa':'yukarıdan aşağı';
  const msg=z.notes.join(' ');
  const special=F.filter(f=>f.check).map(f=>F[F.indexOf(f)-1].key+'–'+f.key+' arası '+fmt(f.gap)+' mm').join(', ');
  const frameHint=special?note('Kısa aks aralığı',special+'. Modeldeki bu aralığı yerleştirmeden önce projeden doğrulayın.',true):'';
  for(const part of cut(F,11)){
   const missed=part.filter(f=>f.miss?.some(Boolean));
   const lines=part.map(f=>[f.key,esc(f.type)+(f.support&&!missed.includes(f)?'':' *'),fmt(f.offset),f===first?'—':f.shared&&!f.gap?'Ortak':(f.check?'<em>'+fmt(f.gap)+'</em>':fmt(f.gap)),fmt(f.width)]);
   push(z,'Makas yerleşimi',F.filter(f=>f.type==='Baş').length+' baş makas · '+F.filter(f=>f.type==='Orta').length+' orta makas · '+F.length+' konum',
    plot(z,part,true),legend(navy,'Baş')+legend(blue,'Orta')+legend(soft,'Duvar aksı')+legend('#a55b02','Mahya')+legend(orange,'Kontrol')+(z.entries.length?legend('#823fa2','Dış kapı') : ''),
    '<h3>İlk makasın ekseninden ölçün</h3>'+table(['Kod','Tür','M01’den','Aralık','Açıklık'],lines)+
    note('Başlangıç • M01',(z.entries.length?'Dış kapıyı mor işaretle eşleştirin. ':'')+(z.aligned?'M01’den '+dir+' okuyun. ':'')+'Aks makasın orta çizgisidir. Aralık bir önceki aksa uzaklıktır. Açıklık iki uç arasındaki yatay mesafedir. Kesim boyu olarak kullanmayın.')+
    (missed.length?note('* H profili bulunamadı',missed.map(f=>f.key).join(', ')+' • Turuncu uçta birleşimi kontrol edin. Makas uçları paftasına bakın.',true):'')+
    frameHint+(part.some(f=>!f.support)?note('* Mesnet kontrolü','İki uçta duvar eşleşmesi doğrulanamadı. Uç tablosuna bakın.',true):''),part,'frames');
  }
  if(!A.length&&!F.length)push(z,'Yerleşim bekliyor','Hesaplanabilir hat bulunamadı',plot(z,[],true),'Çatı izdüşümü',note('Eksik veri',msg,true));
  for(const ts of cut(z.ties||[],10)){
   if(!ts.length)continue;
   const rows=ts.map(t=>[t.code,esc(t.pair),fmt(t.offset*10),fmt(t.mm),fmt(t.z*10)]);
   const profile=[...new Set(ts.map(t=>t.code.split('-')[0]+' · '+t.profile+' · '+t.w+' × '+t.h+' mm'))].join(' / ');
   push(z,'Makas arası travers','Konum, aks boyu ve alt kot · mm',plot({...z,ties:ts},[],true),legend('#a35c30','Travers')+legend(soft,'Makas aksı'),table(['Kod','Makas','Konum','Aks','Kot'],rows)+note('Profil',profile)+note('Yerleşim','Konum en küçük '+ts[0].span.toUpperCase()+' makas ucu koordinatından, alt kot kat tabanından. Aks boyundan kesim yapmayın. Bağlantı payı ayrıca teyit edilmelidir.',true),ts.map(t=>({...t,key:t.code})));
  }
  jointPages(z);
  profile(z);
  for(const s of z.slopes){
   const runs=s.keys.map(k=>A.find(f=>f.key===k));
   for(const part of cut(runs,11)){
    const f=part[0],tail=runs.at(-1);
    const head='Yüz '+f.face+'  /  '+s.dir+' · eğim %'+fmt(s.slope*100);
    const start=pt(f.base);
    const tab=table(['Kod','Saçaktan','Öncekinden','Yatay','Hat boyu'],part.map(a=>[a.key,fmt(a.station),a===runs[0]?'—':fmt(a.gap),fmt(a.flat),fmt(a.length)]));
    push(z,'Aşık yerleşimi',head,plot(z,part,false),
     legend(green,'Bu yüzdeki aşıklar')+legend(soft,'Makas ve diğer yüz')+legend('#a55b02','Mahya'),
     '<h3>Saçaktan mahyaya doğru</h3>'+tab+
     note('İki farklı ölçü','Saçaktan sütunu toplam mesafeyi, Öncekinden sütunu bir önceki aşığa uzaklığı verir. İkisi de eğim boyuncadır. Yatay sütunu aynı mesafenin kat planındaki izdüşümüdür. Plandaki zincir ölçüler yataydır.')+
     note('Sıfır noktası','Bu yüzün saçak çizgisi. Referans noktası X / Y '+start+' mm. Hat boyu, aşık sırasının bir uçtan diğer uca net uzunluğudur.')+
     (part.some(a=>a.returnMm)?note('Dönüş','Duvara dönüş net boya dahil. Uçları kontrol edin.',true):''),part,'runs');
    const cutView=incline(s,part);
    if(!cutView)continue;
    const slopeLen=s.ridge*Math.hypot(1,s.slope),last=slopeLen-tail.station;
    push(z,'Eğimde aşık ölçüleri',head,
     '<div class="section-drawing">'+cutView+'<div class="metrics"><span>Saçak → mahya<br><b>'+fmt(slopeLen)+'</b></span><span>Yatay izdüşüm<br><b>'+fmt(s.ridge)+'</b></span><span>Yükselme<br><b>'+fmt(s.slope*s.ridge)+'</b></span></div></div>',
     legend(green,'Aşık eksenleri')+legend(blue,'Eğim üzerindeki aralıklar'),
     '<h3>Metreyi eğim yönünde okuyun</h3>'+tab+
     note('Ölçüyü kontrol edin',runs[0].key+' ekseni saçaktan '+fmt(runs[0].station)+' mm uzakta. '+tail.key+' ekseninden mahyaya '+fmt(last)+' mm kalır. Ölçüleri ilk kenardan tek tek doğrulayın.')+
     note('Ölçü kaynağı',f.fromCad?'Projeye kayıtlı makas paftasındaki akslar.':'Kaplama seçimi ve çatı geometrisinden hesaplanan akslar. Son aralık, diğer aralıklardan farklı olabilir.'),part,'slope')
   }
  }
  const iso=axon(z);
  if(iso)push(z,'Çatıda birlikte görünüm','Makas ve aşık eksenlerinin izdüşümü',iso,
   legend(blue,'Makas üst hatları')+legend(green,'Aşıklar')+legend(orange,'Mahya'),
   '<h3>Parçayı çizimde bulun</h3>'+note('M • Makas','Makaslar iki mesnet arasındadır. M01’i yerleşim paftasındaki aynı uçlarla eşleştirin. Mavi çizgiler üst eğim hatlarını gösterir.')+
   note('A • Aşık','Yeşil çizgiler makasların üzerinden geçen aşık eksenleridir. Her yüzün ölçüleri kendi saçağından başlar.')+
   note('Hatları kontrol edin','Ekranda bir çizgiye dokunun veya üstteki Hat listesinden seçim yapın. Basılı paftada kodların uçlarını koordinat tablosundan kontrol edin.')+
   note('Model kapsamı',z.steel?'Çelik makas iç düzeni referans uyarlamasıdır. Bağlantı detayları ve geçici destekler için onaylı proje gerekir.':'Çizim eksenleri gösterir. Makas iç çubukları, geçici destekler, birleşim ve bağlantı detayları için onaylı proje gerekir.',true),F.concat(A),'iso');
  const groups=new Map();
  for(const r of A){
   const sig=JSON.stringify([r.length,r.stock]);if(!groups.has(sig))groups.set(sig,[]);groups.get(sig).push(r)
  }
  for(const list of groups.values())for(const members of cut(list,18)){
   const f=members[0],q=f.stock,keys=members.map(r=>r.key).join(' · ');
   const total=q?q.n4200*4200+q.n3000*3000:0;
   let g=dim(P(55,68),P(795,68),'Net hat   '+fmt(f.length),navy)+line(P(55,92),P(795,92),green,6);
   const pieces=q?.pieces||[];
   if(pieces.length&&pieces.length<=8){
    const x=a=>55+740*a/f.length;
    pieces.forEach(([a,b],i)=>{
     const y=143+i*48;
     g+=line(P(x(a),y),P(x(b),y),blue,9)+text(P(x((a+b)/2),y-16),fmt(b-a),navy,15)
    });
    for(const [i,[a,b]]of q.joints.entries()){
     const y=143+i*48;
     g+='<rect x="'+x(a)+'" y="'+(y-7)+'" width="'+(x(b)-x(a))+'" height="62" fill="#dd8029" opacity=".52"/>';
    }
   }else{
    g+=text(P(425,162),stockName(q),blue,22)+text(P(425,203),!q?'Parça planı hesaplanamadı':pieces.length?'Ayrıntılar kesim listesinde':'Stok toplamı   '+fmt(total)+' mm',muted,17)
   }
   const desc=q?(q.pieces.length?'200 mm bindirmeli kesim seçeneği':'Kesimsiz stok hesabı'):'Stok teyidi gerekiyor';
   push(z,'Aşık boyları ve ekler',desc,
    '<div class="section-drawing">'+svg(g,pieces.length&&pieces.length<=8?145+48*pieces.length:245)+'<h3>Bu boydaki hatlar</h3><p>'+keys+'</p></div>',
    legend(green,'Net boy')+legend(blue,'Bir hat için stok')+(pieces.length?legend(orange,'Ortak uzunluk'):''),
    '<h3>Bir hat için ölçü kontrolü</h3>'+note('Net uzunluk',fmt(f.length)+' mm • '+stockName(q))+
    (q?note('Toplam bindirme',fmt(q.overlap)+' mm'+(z.cut?' • Artan '+fmt(q.offcut)+' mm':'')):'')+
    (pieces.length?note('Parça başlangıcı → bitişi',pieces.length>9?'Parçalar için ayrı ek tablosuna bakın.':pieces.map(([a,b],i)=>'P'+(i+1)+'   '+fmt(a)+' → '+fmt(b)).join('   /   ')):'')+
    note('Ek kontrolü',!q?'Özel boy ve ek çözümü projede eksik.':z.cut?'Ölçüler, hat başlangıcından alınan kesim taslağıdır. Ek konumunu ve bağlantı detayını onaylı projeden doğrulayın.':q.n3000+q.n4200===1?'Tek stok boyu. Uç bağlantılarını projeden doğrulayın.':'Toplam bindirmenin hangi eklerde ne kadar kullanılacağı tanımlı değil. Bu toplamı tek bir ek ölçüsü olarak kullanmayın.',true),members,'stock');
  }
  for(const list of groups.values()){
   const q=list[0].stock;
   if(q?.pieces.length>9)for(const block of cut(q.pieces.map(([a,b],i)=>['P'+(i+1),fmt(a),fmt(b),fmt(b-a)]),12))
    push(z,'Ek tablosu',fmt(list[0].length)+' mm hat · '+list[0].key+' ile aynı boydaki aşıklar',table(['Kod','Başlangıç','Bitiş','Boy'],block),'Hat başlangıcından mm',note('Kesim taslağı','Her bindirme 200 mm. Mesnet ve bağlantı kararını onaylı projeden doğrulayın.',true))
  }
  for(const part of cut(F.concat(A),14)){
   push(z,'Hat uçları ve açıklıklar','Kat planı koordinatları • X sağa, Y aşağı',
    table(['Kod','Başlangıç X','Y','Bitiş X','Y','Boy'],part.map(f=>[f.key,fmt(f.p.x),fmt(f.p.y),fmt(f.q.x),fmt(f.q.y),fmt(f.width??f.length)])),
    'Tüm değerler mm. Başlangıç ve bitiş, üstten görünüşteki eksen uçlarıdır.',
    '<h3>Paftayı okuma</h3>'+note('Referans','Plan Studio kat planının X / Y sıfırı kullanılır. Ekrandaki cm değerini mm ile karşılaştırırken 10 ile çarpın. Koordinatların sıfırı bina köşesi olmayabilir.')+
    note('M ve A kodları','Makas için boy iki mesnet arasındaki plan açıklığıdır. Aşık için boy tüm hattın uzunluğudur. Bu ölçüler tek tek profil kesim boyu değildir.')+
    frameHint+(msg?note('Kontrol',msg,true):'')+
    (part.some(m=>m.extra||m.role)?note('Özel makas',part.filter(m=>m.extra||m.role).map(m=>m.key+' '+m.role+' • uzantı '+fmt(m.extra)+' mm').join(' / '),true):''),part,'coords');
  }
 }


 const root=document.createElement('div');root.id='app';document.body.append(root);
 root.innerHTML='<nav><strong>PLAN STUDIO</strong><button id="prev" title="Önceki pafta">‹</button><select id="page" aria-label="Pafta seç">'+plans.map(({z,title,sub},i)=>'<option value="'+i+'">'+(i+1)+' / '+plans.length+'   '+z.code+'   '+esc(title)+'  ·  '+esc(sub)+'</option>').join('')+'</select><button id="next" title="Sonraki pafta">›</button><button id="print">Yazdır / PDF</button><button id="save">HTML indir</button><button id="exit" aria-label="Kapat">✕</button></nav><div id="tools"><label for="part">Hat</label><select id="part"></select><button id="step">Sıradaki hat</button><button id="zoom">Büyüt</button><span id="readout" aria-live="polite"></span></div><main id="sheets"></main>';
 let page=0;
 function paper(p,i){
  const z=p.z,bad=z.notes.length?z.notes.join(' '):'';
  const warning=bad?esc(bad):'Mesnetler, ekler, sabitleme ve geçici destekler için onaylı taşıyıcı proje gerekir.';
  const id='clip'+i;
  return '<article class="'+p.type+'" data-page="'+i+'"><header><div><small>'+esc(z.floor)+'   /   '+z.code+'   /   '+esc(z.name)+'</small><h1>'+esc(p.title)+'</h1><p>'+esc(p.sub)+'</p></div><div class="project"><small>'+esc(D.project)+'</small><b>Ölçü birimi   mm</b><p>'+String(i+1).padStart(2,'0')+' / '+String(plans.length).padStart(2,'0')+'</p></div></header><div class="content"><figure>'+p.figure.replaceAll('roofClip',id)+'<figcaption>'+p.cap+'</figcaption></figure><aside>'+p.side+'</aside></div><footer><b>Ön kontrol • Montaj onayı içermez</b><span>'+warning+'</span><strong>Ölçeksiz  /  A3</strong></footer></article>'
 }
 $('sheets').innerHTML=plans.map(paper).join('');
 function highlight(k){
  const f=plans[page].items.find(t=>t.key===k);
  const sheet=$('sheets').children[page];
  sheet.querySelectorAll('[data-key]').forEach(t=>t.classList.toggle('hot',t.dataset.key===k));
  $('part').value=k;
  $('readout').textContent=f?f.key+'   •   '+(f.pair?f.pair+'   ·   Konum '+fmt(f.offset*10)+'   ·   Alt kot '+fmt(f.z*10)+'   ·   Aks '+fmt(f.mm):f.width!=null?f.type+' makas   ·   M01’den '+fmt(f.offset)+'   ·   Açıklık '+fmt(f.width):'Yüz '+f.face+'   ·   Saçaktan eğimde '+fmt(f.station)+'   ·   Hat '+fmt(f.length))+' mm   |   X / Y   '+pt(f.p)+'  →  '+pt(f.q):'Çizimde veya tabloda bir hat seçin.';
 }
 function show(i){
  page=i;$('page').value=i;$('prev').disabled=!i;$('next').disabled=i===plans.length-1;
  [...$('sheets').children].forEach((t,n)=>t.classList.toggle('on',i===n));
  $('part').innerHTML='<option value="">Tümü</option>'+plans[i].items.map(f=>'<option>'+f.key+'</option>').join('');
  $('tools').hidden=!plans[i].items.length;highlight('');scrollTo(0,0)
 }
 $('zoom').onclick=()=>{$('zoom').textContent=document.body.classList.toggle('zoomed')?'Sığdır':'Büyüt'};
 $('part').onchange=e=>highlight(e.target.value);
 $('step').onclick=()=>{const items=plans[page].items;highlight(items[(items.findIndex(r=>r.key===$('part').value)+1)%items.length].key)};
 $('page').onchange=e=>show(+e.target.value);
 $('prev').onclick=()=>show(page-1);$('next').onclick=()=>show(page+1);
 $('sheets').onclick=e=>{const a=e.target.closest('[data-key]');if(a)highlight(a.dataset.key===$('part').value?'':a.dataset.key)};
 document.onkeydown=e=>{
  if(e.key==='Escape'&&window.parent!==window)$('exit').click();
  if(e.target.tagName==='SELECT')return;
  if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click();
  if((e.key==='Enter'||e.key===' ')&&e.target.dataset.key){e.preventDefault();e.target.click()}
 };
 $('exit').hidden=parent===window;$('exit').onclick=()=>window.frameElement?.closest('dialog')?.close();
 let prior='';
 addEventListener('beforeprint',()=>{prior=$('part').value;highlight('')});
 addEventListener('afterprint',()=>highlight(prior));
 $('print').onclick=()=>print();
 $('save').onclick=()=>{
  const copy=document.documentElement.cloneNode(true);copy.querySelector('#app').remove();copy.querySelector('body').classList.remove('zoomed');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['<!doctype html>',copy.outerHTML],{type:'text/html;charset=utf-8'}));
  a.download=(D.project||'Plan').replace(/[^\p{L}\p{N} ._-]/gu,'-')+' - Çatı montajı.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
 };
 show(0)
}

 // Shipment rows split head/middle and stock lengths. Number the individual
 // axes per roof, not by position in the active material filter.
 function number(rows){
  const groups=new Map();
  for(const row of rows)for(const s of row.refs){
   if(!s?.frame||s.roofTransfer!=='frame')continue;
   const t=s.frame,a=Math.abs(t.p.x-t.q.x)<Math.abs(t.p.y-t.q.y)?'x':'y';
   if(!groups.has(t.zoneId))groups.set(t.zoneId,new Map());
   groups.get(t.zoneId).set(s.id,mm(t.p[a]));
  }
  const codes=new Map();
  for(const g of groups.values())[...g].sort((a,b)=>a[1]-b[1]).forEach(([k],i)=>codes.set(k,'M'+no(i)));
  for(const row of rows){
   const marks=new Map(row.marks.map(m=>[m.id,m]));
   for(const s of row.refs){
    const m=marks.get(s.id);if(!m)continue;
    const run=s.purlinRule||s.run,index=Number(run?.id?.split(':').at(-1));
    const code=codes.get(s.id)||(Number.isInteger(index)&&index>0?'A'+no(index-1):null);
    if(!code)continue;
    m.roofCode=code;row.search+=' '+code.toLowerCase();
   }
  }
 }

 return {capture,html,open,number};
})();
