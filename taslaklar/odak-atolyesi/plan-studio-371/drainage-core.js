/* Rainwater eaves and downpipes. World centimetres, before the common concrete lift. */
(function(root){
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x)),defaults={version:1,color:'#ecece7',outlet:5,wallGap:6,runs:{}};
 const settings=v=>({...clone(defaults),...clone(v||{}),runs:clone(v?.runs||{})});
 function validate(v){if(v==null)return;root.RainMount?.validate(v);if(v.version!==1||!/^#[0-9a-f]{6}$/i.test(v.color)||!Number.isFinite(v.outlet)||v.outlet<0||v.outlet>300||!Number.isFinite(v.wallGap)||v.wallGap<4.5||v.wallGap>100||!v.runs||typeof v.runs!=='object'||Array.isArray(v.runs))throw Error('Dere / iniş ayarları geçersiz.');if(Object.keys(v.runs).length>500)throw Error('En fazla 500 saçak ayarı saklanabilir.');for(const c of Object.values(v.runs)){if(typeof c.enabled!=='boolean'||!['both','start','end','custom','none'].includes(c.mode)||!Array.isArray(c.positions)||c.positions.length>30||c.positions.some(p=>!Number.isFinite(p)||p<0||p>20000))throw Error('İniş konumları geçersiz.');}}
 function runs(model,zones,C){
  const out=[];
  for(const e of model.edges.filter(e=>e.type==='eave')){
   const z=zones.find(z=>z.id===e.zoneId);if(!z||z.parapet||z.autoBay)continue;
   let p={...e.p},q={...e.q};const lp=C.untransform(z,p),lq=C.untransform(z,q);if(lp.x>lq.x+.001||(Math.abs(lp.x-lq.x)<.001&&lp.y>lq.y))[p,q]=[q,p];
   const len=Math.hypot(q.x-p.x,q.y-p.y);if(len<10)continue;const u={x:(q.x-p.x)/len,y:(q.y-p.y)/len},mid=e.exposedMid??{x:(p.x+q.x)/2,y:(p.y+q.y)/2};
   const face=model.faces.find(f=>f.zoneId===z.id&&f.poly.some((a,i)=>{const b=f.poly[(i+1)%f.poly.length],v={x:b.x-a.x,y:b.y-a.y},l=Math.hypot(v.x,v.y);return Math.abs(v.x*(mid.y-a.y)-v.y*(mid.x-a.x))<.01*l&&((mid.x-a.x)*v.x+(mid.y-a.y)*v.y)>=-.01&&((mid.x-b.x)*v.x+(mid.y-b.y)*v.y)<=.01;}));
   if(!face)continue;let inward={x:-u.y,y:u.x};if(face.a*inward.x+face.b*inward.y<0)inward={x:-inward.x,y:-inward.y};
   const base=(z.childJoin?.support||C.basePolygon(z).map(p=>C.transform(z,p)));
   const matches=base.map((a,side)=>{const b=base[(side+1)%base.length],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),d=(a.x-mid.x)*inward.x+(a.y-mid.y)*inward.y;return l>0&&Math.abs(dx*u.y-dy*u.x)<l*.0001&&d>=-.01?{side,d}:null;}).filter(Boolean).sort((a,b)=>a.d-b.d);
   const support=matches[0];if(!support)continue;
   const run={zoneId:z.id,name:z.name,side:support.side,p,q,len,u,inward,overhang:support.d,enabled:z.gutters!==false};
   const old=out.find(r=>r.zoneId===run.zoneId&&r.side===run.side&&Math.abs(r.p.z-p.z)<.001&&Math.abs(r.u.x*u.y-r.u.y*u.x)<1e-6&&Math.abs((p.x-r.p.x)*u.y-(p.y-r.p.y)*u.x)<.001&&Math.min(Math.hypot(r.q.x-p.x,r.q.y-p.y),Math.hypot(q.x-r.p.x,q.y-r.p.y))<.01);
   if(old){const points=[old.p,old.q,p,q].sort((a,b)=>(a.x-b.x)*u.x+(a.y-b.y)*u.y);old.p=points[0];old.q=points.at(-1);old.len=Math.hypot(old.q.x-old.p.x,old.q.y-old.p.y);}else out.push(run);
  }
  out.sort((a,b)=>a.zoneId.localeCompare(b.zoneId)||a.side-b.side||a.p.x-b.p.x||a.p.y-b.p.y);const counters={};
  for(const r of out){const base=r.zoneId+':'+r.side;r.key=base+':'+(counters[base]=(counters[base]||0)+1);r.label=r.name+' · Saçak '+(r.side+1)+(counters[base]>1?' / '+counters[base]:'');}return out;
 }
 function wallDistance(r,offset){
  if(typeof G==='undefined'||!G.nodes?.length)return r.overhang;
  const p={x:r.p.x+r.u.x*offset,y:r.p.y+r.u.y*offset},hits=[];
  for(const s of G.segs||[]){const a=G.nodes.find(n=>n.id===s.n1),b=G.nodes.find(n=>n.id===s.n2);if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,den=r.inward.x*dy-r.inward.y*dx,l=Math.hypot(dx,dy);if(Math.abs(den)<1e-7)continue;const vx=a.x-p.x,vy=a.y-p.y,t=(vx*dy-vy*dx)/den,u=(vx*r.inward.y-vy*r.inward.x)/den,half=(+s.k||10)/2;if(t<0||u<-half/l||u>1+half/l)continue;const d=t-half*l/Math.abs(den);if(d>=0&&d<=500)hits.push(d);}
  return hits.length?Math.min(...hits):r.overhang;
 }
 function automaticOffsets(r,a,b){
  if(typeof G==='undefined'||!G.nodes?.length)return[a,b];
  const spans=[];
  // A rectangular roof may extend over an open veranda. End downpipes follow the
  // nearest parallel exterior wall span, rather than hanging beyond its corner.
  for(const s of G.segs||[]){if(s.tip==='veranda'||s.dis===false)continue;const p=G.nodes.find(n=>n.id===s.n1),q=G.nodes.find(n=>n.id===s.n2);if(!p||!q)continue;const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy);if(L<16||Math.abs(dx*r.u.y-dy*r.u.x)>L*.001)continue;const distance=(p.x-r.p.x)*r.inward.x+(p.y-r.p.y)*r.inward.y-(+s.k||10)/2;if(distance<9.2||distance>500)continue;const ends=[p,q].map(p=>(p.x-r.p.x)*r.u.x+(p.y-r.p.y)*r.u.y).sort((a,b)=>a-b),lo=Math.max(4.5,ends[0]),hi=Math.min(r.len-4.5,ends[1]);if(hi-lo>16)spans.push({lo,hi,distance});}
  if(!spans.length)return[a,b];const nearest=Math.min(...spans.map(s=>s.distance)),outer=spans.filter(s=>s.distance<nearest+1);const lo=Math.min(...outer.map(s=>s.lo))+8,hi=Math.max(...outer.map(s=>s.hi))-8;
  return[Math.max(lo,Math.min(hi,a)),Math.max(lo,Math.min(hi,b))];
 }
// Select only visible post faces on the eave side. Keep a user-defined outlet at its given position.
function postTargets(r,wallGap){
 if(typeof G==='undefined'||!root.RainMount)return [];
 const veranda=r.overhang<60&&!r.wideSupport;
 if(veranda&&!G.segs?.some(s=>s.tip==='veranda'))return [];
 if(!G.opt?.frameLines?.length&&!G.segs?.some(s=>s.tip==='veranda')&&!G.roofs?.some(z=>z.sourceRoomId))return [];
 const seen=new Set();
 return root.RainMount.candidates(r,0).filter(f=>{
  if(f.kind!=='post'||f.hi<r.p.z-60||f.distance>wallGap+35||(veranda?(!f.id.startsWith('veranda:')||f.distance>wallDistance(r,f.offset)+.5):f.distance>=wallDistance(r,f.offset)-10))return false;
  const k=Math.round(f.offset*100);
  if(seen.has(k))return false;seen.add(k);return true;
 }).sort((a,b)=>a.offset-b.offset)
}
// Keep the supplied outlet shoe. Trim the bend from the original model at a
// horizontal section in the straight tube and extend it into the gutter.
let clippedShoe;
function postPipe(M,pipe,cfg,r,id,add,xs,ys,zshift){
 if(!clippedShoe){
  clippedShoe=[];
  for(const f of M.lower){
   const poly=[];
   f.forEach((p,i)=>{
    const q=f[(i+1)%f.length],inside=p[2]<=200;
    if(inside)poly.push(p);
    if(inside!==(q[2]<=200)){
     const k=(200-p[2])/(q[2]-p[2]);
     poly.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,200]);
    }
   });
   if(poly.length>=3)clippedShoe.push(poly)
  }
 }
 const center=pipe.post.face-cfg.wallGap,vertical=pipe.top-11.45;
 const end=cfg.outlet+13,neck=Math.max(end+1,vertical-Math.abs(center+5.04)-5);
 const at=p=>[p[0]+xs,p[1]+ys+center-9.19512,p[2]<=13?cfg.outlet+p[2]:end+(p[2]-13)*(neck-end)/187];
 add(clippedShoe,at,'rainDownpipe',r,id);
 // A short adapter joins the gutter outlet to the post without an eave-length diagonal.
 const ring=(i,y,z)=>[pipe.offset+3.35*Math.cos(i*Math.PI/16),y+3.35*Math.sin(i*Math.PI/16),z];
 const path=[[-5.04,vertical+.4],[-5.04,vertical-2],[center,neck+1],[center,neck-.5]];
 for(let j=1;j<path.length;j++)for(let i=0;i<32;i++)
  add([[ring(i,...path[j-1]),ring(i+1,...path[j-1]),ring(i+1,...path[j]),ring(i,...path[j])]],p=>p,'rainDownpipe',r,id);
 const n=root.RainDrainage.clamps(pipe,cfg);
 for(let i=0;i<n;i++){
  const z=end+11+i*Math.max(0,Math.min(neck-10,pipe.post.height-4)-end-11)/(n-1),cid=id+':clamp'+i;
  add(M.clamp,p=>[p[0]+xs,p[1]+ys+center-9.19512,p[2]-203.45152+z],'pipeClamp',r,cid);
  const block=(i,y)=>[pipe.offset+(i===0||i===3?-1:1),y,z+(i<2?-.45:.45)];
  for(let k=0;k<4;k++)add([[block(k,center+4),block((k+1)%4,center+4),block((k+1)%4,pipe.post.face),block(k,pipe.post.face)]],p=>p,'pipeClamp',r,cid)
 }
}

 // Use the installed vertical axis, not the gutter edge, for interference checks.
 function obstruction(r,offset,distance,stack,C){
  if(typeof G==='undefined'||!G.nodes)return '';
  const p={x:r.p.x+offset*r.u.x+distance*r.inward.x,y:r.p.y+offset*r.u.y+distance*r.inward.y};
  const current={s:G.segs,n:G.nodes,e:G.elemanlar};
  for(const l of [current,...(stack?.below||[])]){
   if(l!==current&&l.roofs?.some(z=>C.pointIn(C.footprint(z),C.untransform(z,p))))return 'alt çatı';
   for(const s of l.s||[]){
    if(s.tip==='veranda')continue;
    const a=l.n.find(t=>t.id===s.n1),b=l.n.find(t=>t.id===s.n2);
    if(!a||!b)continue;
    const x=b.x-a.x,y=b.y-a.y,L=Math.hypot(x,y);if(L<.01)continue;
    const u=((p.x-a.x)*x+(p.y-a.y)*y)/L;
    if(u< -4||u>L+4)continue;
    const d=Math.abs((p.x-a.x)*y-(p.y-a.y)*x)/L,half=(s.k||10)/2;
    if(l!==current&&d<half+2)return 'alt kat duvarı';
    if(d<half+16&&(l.e||[]).some(e=>e.segId===s.id&&u>e.t*L-5&&u<e.t*L+e.en+5))return 'kapı veya pencere';
   }
  }
  return '';
 }
 function layout(model,zones,C,value){
  const cfg=settings(value);validate(cfg);const list=runs(model,zones,C),warnings=[],result=[];
  // The outlet value is stored relative to the building base. Only the composed
  // building and its combined bill use this offset. Never mutate saved settings.
  const stack=typeof G!=='undefined'?G.rainStack:null;
  if(stack?.drop>0)cfg.outlet-=stack.drop;
  for(const r of list){const opt=cfg.runs[r.key]||{enabled:true,mode:'both',positions:[]};r.active=r.enabled&&opt.enabled;r.option=opt;r.pipes=[];if(!r.active){result.push(r);continue;}
   const inset=Math.min(r.len/2,Math.max(20,r.overhang+8)),[a,b]=automaticOffsets(r,inset,r.len-inset);
   // A standard downpipe cannot pass through a lower roof. Keep its gutter.
   const overRoof=zones.some(z=>{
     if(z.compound?.version!==4||z.compound.part!==5||z.id===r.zoneId)return false;
     const t=z.compound.t,x=(r.p.x+r.q.x)/2-t.x;
     return x>t.a-t.wall&&x<t.b+t.wall&&Math.min(r.p.y,r.q.y)>=t.y+t.foot-.1;
   })||zones.some(z=>z.id!==r.zoneId&&[1,2].includes(z.compound?.version)&&z.compound.part===1&&
     z.compound.t&&Math.abs((r.p.x+r.q.x)/2-z.compound.t.x-z.compound.t.join)<.1&&
     Math.min(r.p.y,r.q.y)>=z.compound.t.y+z.compound.t.foot-.1);
   if(overRoof&&opt.mode!=='none')warnings.push(r.label+' · Alt çatı üzerinde iniş detayı gerekiyor.');
   const targets=postTargets(r,cfg.wallGap);
   const first=targets.find(p=>p.offset<=r.len/2),last=targets.filter(p=>p.offset>r.len/2).at(-1);
   const A=first?.offset??a,B=last?.offset??b;
   const positions=overRoof||opt.mode==='none'?[]:opt.mode==='custom'?opt.positions:opt.mode==='start'?[A]:opt.mode==='end'?[B]:B-A<12?[first?.offset??last?.offset??(a+b)/2]:[A,B];
   for(const offset of positions){if(offset<4.5||offset>r.len-4.5){warnings.push(r.label+': '+offset+' cm iniş konumu saçak dışında; konumu düzenleyin.');continue;}if(r.pipes.some(p=>Math.abs(p.offset-offset)<12)){warnings.push(r.label+': inişler birbirine çok yakın.');continue;}
    const mounted=root.RainMount?.distance(r,offset,cfg);
    if(opt.mounts?.[String(offset)]&&mounted==null)warnings.push(r.label+': kayıtlı montaj yüzeyi değişti; inişi yeniden yakalayın.');
    const manual=opt.mounts?.[String(offset)];
    const post=targets.find(t=>Math.abs(t.offset-offset)<.01&&(!manual||manual.id===t.id));
    if(post){
     const top=r.p.z+1,straight=top-11.45-cfg.outlet-13;
     if(straight<15){warnings.push(r.label+' · Direkte iniş yüksekliği yetersiz.');continue}
     r.pipes.push({offset,top,extra:0,straight,post:{id:post.id,label:post.label,face:post.distance,height:post.hi}});
     continue;
    }
    const wall=mounted??wallDistance(r,offset);
    if(wall-cfg.wallGap<9.19512){warnings.push(r.label+': saçak mesafesi bu STL dirseğine dar geliyor; iniş yerleşimini kontrol edin.');continue;}
    const top=r.p.z+1,extra=Math.max(0,wall-cfg.wallGap-9.19512),height=top-251.0739746+216-extra-(cfg.outlet+13);
    if(height<15){warnings.push(r.label+': iniş için yeterli düşey mesafe yok; alt uç kotunu kontrol edin.');continue;}
    r.pipes.push({offset,top,extra,straight:height});
   }
   if(typeof G!=='undefined'&&G.nodes){
    r.pipes=r.pipes.filter(p=>{
     const why=obstruction(r,p.offset,p.post?p.post.face-cfg.wallGap:9.19512+p.extra,stack,C);
     if(!why)return true;
     const manual=opt.mode==='custom'||opt.mounts?.[String(p.offset)];
     warnings.push(r.label+' · '+p.offset.toFixed(1)+' cm konumunda '+why+' var. '+(manual?'Elle girilen inişi kontrol edin.':'Otomatik iniş eklenmedi. İniş yerini seçin.'));
     return !!manual;
    });
   }
   result.push(r);
  }
  for(const key of Object.keys(cfg.runs))if(!list.some(r=>r.key===key))warnings.push('Çatı değişti: eski bir saçak ayarı artık kullanılmıyor.');
  return {runs:result,cfg,warnings,totals:{gutter:result.filter(r=>r.active).reduce((s,r)=>s+r.len/100,0),pipes:result.reduce((s,r)=>s+r.pipes.length,0)}};
 }
 // Gutter coordinates in the stored mounting profile. Project its outer envelope,
 // not a rectangle, onto the open end shared with the verge.
 const anchorY=15.9,anchorZ=251.0739746;
 let cachedGutter,profile;
 function endProfile(){
  const gutter=root.DrainageModel?.gutter;
  if(!gutter)return [];
  if(cachedGutter===gutter)return profile;
  const pts=gutter.flat().filter(p=>p[0]<.01).map(p=>[Math.max(0,anchorY-p[1]),p[2]+1-anchorZ]);
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function half(points){
   const out=[];
   for(const p of points){
    while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=1e-7)out.pop();
    out.push(p);
   }
   out.pop();return out;
  }
  cachedGutter=gutter;
  profile=half(pts).concat(half(pts.reverse()));
  return profile;
 }
 function mesh(model,zones,C,value,data=layout(model,zones,C,value),cuts=[]){
  const M=root.DrainageModel,items=[];if(!M)return{...data,items};const {cfg}=data;
  const add=(polys,transform,kind,r,id)=>{for(const poly of polys)items.push({kind,drainage:true,runKey:r.key,zone:r.zoneId,partId:id,color:cfg.color,poly:poly.map(p=>{const a=transform(p);return{x:r.p.x+r.u.x*a[0]+r.inward.x*a[1],y:r.p.y+r.u.y*a[0]+r.inward.y*a[1],z:a[2]};})});};
  for(const r of data.runs){if(!r.active)continue;const zshift=r.p.z+1-anchorZ,ys=-anchorY;
   const join=end=>{const p=r[end],other=data.runs.find(a=>a!==r&&a.active&&Math.abs(a.p.z-p.z)<.01&&[a.p,a.q].some(q=>Math.hypot(q.x-p.x,q.y-p.y)<.01));if(!other)return 0;const d=other.inward.x*r.u.x+other.inward.y*r.u.y;return Math.abs(d)>.1?(1-other.inward.x*r.inward.x-other.inward.y*r.inward.y)/d:0;},startJoin=join('p'),endJoin=join('q');
   const extension=root.MountedGable?.extension(r,zones,C)||{start:0,end:0};
   for(const cut of cuts)if(cut.key===r.key)extension[cut.end]=cut.offset;
   const displayLen=r.len+extension.start+extension.end;
   const stretch=x=>(x<1?x:x>199.758?displayLen-(200.758-x):1+(x-1)*(displayLen-2)/198.758)-extension.start;
   add(M.gutter,p=>{const t=p[0]/200.758,Y=p[1]+ys;return[stretch(p[0])+((1-t)*startJoin+t*endJoin)*Y,Y,p[2]+zshift];},'rainGutter',r,'gutter:'+r.key);
   const hangers=root.RainDrainage.hangers(r);for(let i=0;i<hangers;i++)add(M.hanger,p=>[p[0]-167.264+i*(displayLen-2)/(hangers-1)+1-extension.start,p[1]+ys,p[2]+zshift],'gutterHanger',r,'hanger:'+r.key+':'+i);
   for(const pipe of r.pipes){const id='pipe:'+r.key+':'+pipe.offset,xs=pipe.offset-163.72885,extra=pipe.extra;
    if(pipe.post){postPipe(M,pipe,cfg,r,id,add,xs,ys,zshift);continue}
    const upper=p=>[p[0]+xs,p[1]+ys,p[2]+zshift];
    const lower=p=>{let z=p[2];if(z<=13)z+=cfg.outlet;else if(z>=216)z+=zshift-extra;else{const t=(z-13)/203,anchor=cfg.outlet+13+pipe.straight*(135/203);z=z<147?cfg.outlet+13+(z-13)*(anchor-1-cfg.outlet-13)/134:z<=149?anchor+(z-148):anchor+1+(z-149)*(pipe.straight+cfg.outlet+13-anchor-1)/67;}return[p[0]+xs,p[1]+ys+extra,z];};
    add(M.upper,upper,'rainDownpipe',r,id);add(M.lower,lower,'rainDownpipe',r,id);
    if(extra>1e-5)for(const pair of M.bridge){const a=upper(pair[0]),b=upper(pair[1]),c=lower(pair[1]),d=lower(pair[0]);add([[a,b,c,d]],p=>p,'rainDownpipe',r,id);}
    const clamps=root.RainDrainage.clamps(pipe,cfg);for(let i=0;i<clamps;i++){const z=cfg.outlet+22+i*Math.max(0,pipe.straight-20)/(clamps-1);add(M.clamp,p=>[p[0]+xs,p[1]+ys+extra,p[2]-203.45152+z],'pipeClamp',r,id+':clamp'+i);}
   }
  }return{...data,items};
 }
 function billRows(model,zones,C,value){const d=layout(model,zones,C,value),row=(kalem,olcu,birim,miktar)=>({grup:'Yağmur suyu',kalem,olcu,birim,miktar}),rows=[row('Yağmur deresi','STL kesiti · açık saçak boyunca','m',d.totals.gutter)];for(const r of d.runs)for(const p of r.pipes)rows.push(row('Yağmur inişi',r.label+(p.post?' · '+p.post.label+' · düşey iniş':'')+' · A’dan '+p.offset.toFixed(1)+' cm · düşey boy '+(p.top-d.cfg.outlet).toFixed(1)+' cm','adet',1));return rows;}
 function hangers(r){return Math.max(2,Math.ceil(r.len/90)+1)}
 function clamps(pipe,cfg){
  const height=pipe.post?Math.max(1,pipe.top-11.45-Math.abs(pipe.post.face-cfg.wallGap+5.04)-5-cfg.outlet-13):pipe.straight;
  return Math.max(2,Math.ceil(height/90)+1)
 }
 root.RainDrainage={hangers,clamps,settings,validate,runs,layout,mesh,billRows,endProfile};
})(typeof window==='undefined'?globalThis:window);
