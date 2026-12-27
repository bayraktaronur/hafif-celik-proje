/* Çıkmalı ön cephede ana beşik, cumba ve verandaya uzayan dik kanat.
 * Plan birimi cm. Gövde ve uzantı ayrı tutulur. Otomatik kesim onayı vermez. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else {root.CompoundGable=api;api.install();}
})(globalThis,function(){
 'use strict';
 const close=(a,b)=>Math.abs(a-b)<.01;

 function detect(plan){
  const nodes=new Map((plan.nodes||plan.n).map(n=>[n.id,n]));
  const lines=(plan.segs||plan.s).filter(s=>s.dis||s.tip==='veranda').map(s=>({a:nodes.get(s.n1),b:nodes.get(s.n2),v:s.tip==='veranda',k:s.k}));
  const wall=lines.filter(s=>!s.v),k=wall[0]?.k;
  if(!(k>0)||lines.some(s=>!s.a||!s.b||(!s.v&&s.k!==k)||close(s.a.x,s.b.x)===close(s.a.y,s.b.y)))return null;
  const ps=wall.flatMap(s=>[s.a,s.b]),sorted=key=>[...new Set(ps.map(p=>p[key]))].sort((a,b)=>a-b);
  const xs=sorted('x'),ys=sorted('y'),x0=xs[0],x1=xs.at(-1),y0=ys[0],y1=ys.at(-1);
  const hor=wall.filter(s=>close(s.a.y,s.b.y)),vert=wall.filter(s=>close(s.a.x,s.b.x));
  const xu=[...new Set(vert.map(s=>s.a.x))].sort((a,b)=>a-b),yu=[...new Set(hor.map(s=>s.a.y))].sort((a,b)=>a-b);
  if(xu.length!==4||yu.length!==4)return null;
  const [,left,joint]=xu,[,inset,front]=yu;
  const todo=new Set(lines);
  function side(v,x,y,X,Y){
   const horizontal=close(y,Y),axis=horizontal?'x':'y',cross=horizontal?'y':'x',at=horizontal?y:x;
   let p=horizontal?x:y,q=horizontal?X:Y;
   const parts=lines.filter(s=>s.v===v&&close(s.a[cross],at)&&close(s.b[cross],at)).map(s=>[Math.min(s.a[axis],s.b[axis]),Math.max(s.a[axis],s.b[axis]),s]).sort((a,b)=>a[0]-b[0]);
   for(const [a,b,s]of parts){if(!close(p,a)||!todo.delete(s))return false;p=b;}
   return close(p,q);
  }
  if(!side(false,x0,y0,x1,y0)||!side(false,x0,y0,x0,front)||!side(false,x0,front,left,front)||
     !side(false,left,front,left,y1)||!side(false,left,y1,joint,y1)||!side(false,joint,inset,joint,y1)||
     !side(false,joint,inset,x1,inset)||!side(false,x1,y0,x1,inset)||!side(true,joint,y1,x1,y1)||
     !side(true,x1,inset,x1,y1)||todo.size)return null;
  return {x:x0-k/2,y:y0-k/2,width:x1-x0+k,depth:y1-y0+k,body:joint-x0+k,bay:left-x0,
   front:front-y0+k,recess:inset-y0+k,wall:k};
 }
 function solve(s,{eave=29,end=eave,pitch=28.82,base=250,tail,step=125.5}={}){
  if(!s)throw Error('Önde cumba ve sağında iki açık kenarlı veranda gerekiyor.');
  const {x,y,width:w,depth:h,body:a,bay:b,front:f,recess:r,wall:k}=s;
  // Only suggest the measured half-module offset. A drawing can specify its own tail.
  if(tail===undefined)tail=h-r-(step-k)/2;
  const foot=h-tail,span=foot+eave,peak=span/2-eave,join=a+eave,tip=join-span/2;
  const drop=tail*pitch/100,level=base-drop;
  if(![...Object.values(s),eave,end,pitch,base,tail,step].every(Number.isFinite)||step<50||w>100000||h>100000||pitch<=0||pitch>100||base<=0||
    eave<0||end<0||b<=a/2||b>=a-k||w<=join||h-f<=end||f<=r||r<=0||tail<0||foot<r||foot>f||level<0||tip<a/2-.01||
    f<=foot||a-b<=k)throw Error('Cumba, dere ve veranda sınırları uyuşmuyor. Ölçüleri kontrol edin.');
  return {...s,eave,end,pitch,base,step,tail,foot,span,peak,join,tip,drop,level};
 }
 function build(t,make){
  const {x,y,width:w,depth:h,body:a,bay:b,front:f,eave:e,end:g,pitch,level,base,foot,tip}=t;
  const poly=ps=>ps.map(([x,y])=>({x,y}));
  const common={type:'besik',datum:'trim',wallTop:base,h:base,pitch,ridge:50,parapet:0,fasciaDepth:12};
  const main=make({...common,name:'Ana beşik',x:x+a,y,w:f,d:a,angle:90,eaves:[g,g,e,e],production:{role:'main',relative:0,parentId:''}});
  const wing=make({...common,name:'Veranda kanadı',x:x+tip,y,w:w-tip,d:foot-e,angle:0,eaves:[0,g,e,e+t.tail],
    outline:poly([[0,0],[w-tip,0],[w-tip,h],[a-tip,h],[a-tip,foot-e],[0,foot-e]]),
    edgeEaves:[e,g,0,0,e,0],group:main.group,roofElevation:level,h:level,
    production:{role:'child',relative:90,parentId:main.id}});
  const bay=make({...common,name:'Cumba',x:x+a,y:y+f,w:h-f,d:a-b,angle:90,eaves:[0,g,e,e],group:main.group,
    production:{role:'child',relative:0,parentId:main.id}});
  return [main,wing,bay].map((z,i)=>({...z,compound:{part:i,version:1,t}}));
 }
 function frame(t,i){
  if(t.layout===2)return cornerFrames(t,i);
  const {x,y,width:w,depth:h,body:a,bay:b,front:f,eave:e,wall:k,step,join,foot,tip,peak,tail}=t;
  const point=(u,v)=>({x:x+u,y:y+v}),rows=[];
  function row(p,q,kind,end,role){
   rows.push({p,q,trussKind:kind,defaultPos:i===1?p.x:p.y,supported:false,role,extension:end,extensionCm:end?tail:0});
  }
  if(i===0){
   // Work inward from both outer faces. Keep a short closing bay between rows.
   const grid=[0,f];let lo=k+step,hi=f-k/2-step;
   while(lo<=hi+.01){grid.push(lo);if(hi-lo>step*.45)grid.push(hi-lo<step*.6?lo+step:hi);lo+=step;hi-=step;}
   for(const u of grid.sort((p,q)=>p-q))row(point(-e,u),point(join,u),u===0||u===f?'head':'middle',null,'Ana');
  }else if(i===1){
   for(let u=w;u>join+.01;u-=step+(u===w?k/2:0))row(point(u,-e),point(u,foot),u===w?'head':'middle',point(u,h),'Özel');
   // The valley ladders are measured from the joint, on a 125 cm pitch.
   for(let j=1;j*125<join-tip-62.5;j++)row(point(join-j*125,-e+j*125),point(join-j*125,foot-j*125),'middle',null,'Yavru');
   rows.sort((p,q)=>p.p.x-q.p.x);
  }else row(point(b-e,h),point(join,h),'head',null,'Cumba');
  return rows;
 }
 // Only the upper chord continues out over the veranda. The end wall
 // and its board takeoff both stop at the foot of the horizontal chord.
 // Coordinates here are local to the wing, including the rear eave.
 function infillEdge(z,v,w){
  if(![1,2].includes(z.compound?.version)||z.compound.part!==1||!close(v.x,z.w)||!close(w.x,z.w))return null;
  const end=z.compound.t.foot;
  const clip=p=>({...p,y:Math.min(p.y,end)});
  return [clip(v),clip(w)];
 }
 function under(items,zones){
  const z=zones.find(q=>q.compound?.part===1);if(!z)return;
  const t=z.compound.t,at=t.y+t.foot;
  for(const item of items.slice()){
   if(!['post','ceiling','soffit','cladding','beam','verandaBeam'].includes(item.kind)||!item.poly)continue;
   if(!item.poly.some(p=>p.x>=t.x+t.body-.01&&p.y>at))continue;
   if(t.layout===2&&item.kind==='beam')continue;
   if(t.layout===2&&item.kind==='post'){
    const seat=bearing(t,z);item.poly=item.poly.map(p=>({...p,z:Math.min(p.z,seat)}));continue;
   }
   if(item.kind==='cladding'&&(item.zone!==z.id||item.mountedGable&&!item.stepSkin))continue;
   if(item.kind==='soffit'&&item.zone!==z.id)continue;
   // The underside and the front post meet the sloping extension, never pierce it.
   if(item.kind==='soffit'&&!item.mounted&&item.poly.every(p=>p.x>=t.x+t.width-.1)){
    item.poly=item.poly.map(p=>({...p,z:t.base+(at-p.y)*t.pitch/100}));continue;
   }
   // The front beam is 100 mm deep in plan. The ceiling stops at its inner face.
   if(t.layout===2&&item.kind==='ceiling'){
    const stop=t.y+t.axis-5;
    item.poly=item.poly.map(p=>p.y>stop?{...p,y:stop}:p);
   }
   const poly=item.poly,out=[];
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length];out.push(a);
    if((a.y-at)*(b.y-at)<0)out.push({x:a.x+(b.x-a.x)*(at-a.y)/(b.y-a.y),y:at,z:a.z+(b.z-a.z)*(at-a.y)/(b.y-a.y)});
   }
   if(item.kind==='ceiling'&&poly.some(p=>p.y<at)){
    items.push({...item,poly:out.filter(p=>p.y<=at)});
    item.poly=out.filter(p=>p.y>=at).map(p=>({...p,z:t.base-(p.y-at)*t.pitch/100}));
    continue;
   }
   item.poly=out.map(p=>{
    if(item.kind==='cladding'&&p.x>=t.x+t.width-.1){
     const bottom=t.base-Math.max(0,p.y-at)*t.pitch/100,cap=t.base+11.75-(p.y-at)*t.pitch/100;
     return {...p,z:p.z>t.base?Math.min(p.z,cap):Math.min(p.z,bottom)};
    }
    if(p.y<=at||p.x<t.x+t.body-.01)return p;
    const fall=(p.y-at)*t.pitch/100;
    return {...p,z:Math.min(p.z,t.base-fall)};
   });
  }
 }
 function valid(g){
  const zs=g.roofs;if(zs?.[0]?.compound?.version===2){try{return validCorner(g)}catch{return false}}
  if(zs?.length!==3||!zs[0]?.compound||g.catiYon!=='dikey')return false;
  try{
   const old=zs[0].compound.t,s=detect(g);
   if(!s||!close(old.base,+g.opt.h)||Object.keys(s).some(k=>!close(s[k],old[k])))return false;
   const t=solve(s,old),expected=build(t,z=>z);
   return expected.every((a,i)=>{
    const b=zs[i];
    return b.compound?.version===1&&b.compound.part===i&&Object.keys(t).every(k=>close(t[k],b.compound.t[k]))&&
     b.type==='besik'&&!b.parapet&&['x','y','w','d','pitch','ridge','angle','h'].every(k=>close(a[k],b[k]))&&
     ['eaves','edgeEaves','outline'].every(k=>JSON.stringify(a[k]||[])===JSON.stringify(b[k]||[]));
   });
  }catch{return false;}
 }
 // Keep the surveyed wall axes and opening centres. Only refit end bays
 // where changing the truss direction actually changes a corner allowance.
 function orient(){
  if(G.catiYon==='dikey')return;
  const prior=new Map(pfAnaliz().runs.map(r=>[r.owner.id,{s0:r.s0,s1:r.s1,slots:r.slots.map(p=>({a:p.a,b:p.b,opening:!!p.el}))}]));
  G.catiYon='dikey';
  for(const r of pfAnaliz().runs){
   const old=prior.get(r.owner.id);
   if(!old||!r.owner.pnlCfg?.explicit||!old.slots.length||(close(r.s0,old.s0)&&close(r.s1,old.s1)))continue;
   const widths=[],end=r.L-r.s1;let last=r.s0,blank=[];
   function fit(stop){
    const n=blank.length,len=stop-last;
    if(!n&&Math.abs(len)<.01)return;
    if(!n||len<.01)throw Error('Köşe payı değişti. Uç panoyu kontrol edin.');
    const sizes=blank.map(p=>p.b-p.a);
    if(n>1&&sizes.slice(0,-1).every(v=>close(v,125.5))&&len<=n*125.5+.01)sizes[n-1]=len-(n-1)*125.5;
    else if(n===2&&close(sizes[0],sizes[1])&&sizes[0]<100)sizes.fill(len/2);
    else {sizes[0]+=blank[0].a-last;sizes[n-1]+=stop-blank[n-1].b;}
    if(sizes.some(v=>v<=0||v>125.51))throw Error('Yeni köşe payı pano sınırını aşıyor.');
    widths.push(...sizes);blank=[];
   }
   for(let i=0;i<old.slots.length;i++){
    const p=old.slots[i];
    if(!p.opening){blank.push(p);continue;}
    const w=p.b-p.a,a=i===0?r.s0:i===old.slots.length-1?end-w:p.a;
    fit(a);widths.push(w);last=a+w;
   }
   fit(end);
   r.owner.pnlCfg={...r.owner.pnlCfg,dizi:widths};
  }
  for(const r of pfAnaliz().runs)for(const it of r.items){
   for(const o of G.elemanlar.filter(e=>e.segId===it.seg.id)){
    const a=it.off+(it.rev?it.L-o.t*it.L-o.en:o.t*it.L);
    if(!r.slots.some(p=>a>=p.a-.01&&a+o.en<=p.b+.01))throw Error('Açıklık pano sınırını aşıyor. Pano dağılımını doğrulayın.');
   }
  }
 }

 // Right-hand recessed verandas. The bearing axis, the end of the
 // horizontal chord and the sheet edge are three independent stations.
 function cornerPlan(g){
  const nodes=new Map((g.nodes||g.n).map(p=>[p.id,p])),lines=(g.segs||g.s).filter(l=>l.dis||l.tip==='veranda')
   .map(l=>({a:nodes.get(l.n1),b:nodes.get(l.n2),v:l.tip==='veranda',k:l.k}));
  const walls=lines.filter(l=>!l.v),k=walls[0]?.k;
  if(!k||lines.some(l=>!l.a||!l.b||(!l.v&&l.k!==k)||close(l.a.x,l.b.x)===close(l.a.y,l.b.y)))return;
  const axes=axis=>[...new Set(walls.filter(l=>close(l.a[axis],l.b[axis])).map(l=>l.a[axis]))].sort((a,b)=>a-b);
  const xx=axes('x'),yy=axes('y');if(xx.length!==3||yy.length!==3)return;
  const [l,m,r]=xx,[a,b,c]=yy,rest=new Set(lines);
  function side(v,x,y,X,Y){
   const hor=close(y,Y),u=hor?'x':'y',w=hor?'y':'x',at=hor?y:x;
   let p=hor?x:y;
   const pieces=lines.filter(e=>e.v===v&&close(e.a[w],at)&&close(e.b[w],at))
    .map(e=>[Math.min(e.a[u],e.b[u]),Math.max(e.a[u],e.b[u]),e]).sort((a,b)=>a[0]-b[0]);
   for(const [start,end,e] of pieces){if(!close(start,p)||!rest.delete(e))return false;p=end}
   return close(p,hor?X:Y);
  }
  if(!side(false,l,a,r,a)||!side(false,l,a,l,c)||!side(false,l,c,m,c)||!side(false,m,b,m,c)||
     !side(false,m,b,r,b)||!side(false,r,a,r,b)||!side(true,m,c,r,c)||!side(true,r,b,r,c)||rest.size)return;
  return {x:l-k/2,y:a-k/2,width:r-l+k,depth:c-a+k,body:m-l+k,wall:k,recess:b-a+k,layout:2};
 }
 function solveCorner(s,{base,pitch,eave,tail,lip,step=125.5,webStep=125,beam=15}){
  if(!s)throw Error('Bu düzen için solda düz ön alın ve sağda iki açık kenarlı veranda gerekiyor.');
  const {width,depth,body,wall,recess}=s,axis=depth-wall/2,foot=axis-tail,span=foot+eave;
  const peak=span/2-eave,join=body+eave,half=body/2+eave,tip=foot-half;
  const drop=tail*pitch/100,level=base-drop,edge=level-lip*pitch/100;
  if(![...Object.values(s),base,pitch,eave,tail,lip,step,webStep,beam].every(Number.isFinite)||base<=0||base>20000||
     pitch<1||pitch>100||eave<1||eave>200||tail<1||foot<recess||tip<peak||foot-eave<50||
     width-join<wall||lip<0||lip>200||webStep<50||webStep>200||step<50||step>200||beam<1||beam>50||edge<0||level<=beam)
     throw Error('Çatı, yatay uzantı veya dere ölçüsü bu plana uymuyor. Eğim ve uzunlukları kontrol edin.');
  return {...s,base,pitch,eave,tail,lip,step,webStep,beam,axis,foot,span,peak,join,half,tip,drop,level,edge};
 }
 function buildCorner(t,make,rooms=[]){
  const {x,y,width:w,body:a,eave:e,axis,foot,tip,pitch,edge,base,lip}=t;
  const common={type:'besik',datum:'trim',wallTop:base,pitch,ridge:50,parapet:0,fasciaDepth:12};
  const main=make({...common,name:'Ana beşik · Karga burnu',x,y,w,d:foot-e,angle:0,eaves:[e,e,e,e+t.tail+lip],
   outline:[[0,0],[w,0],[w,axis],[a,axis],[a,foot-e],[0,foot-e]].map(([x,y])=>({x,y})),
   edgeEaves:[e,e,lip,0,e,e],h:edge,roofElevation:edge,planVerandaBeams:rooms,
   production:{role:'main',relative:0,parentId:''}});
  const front=make({...common,name:'Ön beşik · Cumba',x:x+a,y:y+tip,angle:90,w:axis-tip,d:a,eaves:[0,lip,e,e],group:main.group,h:base,
   production:{role:'child',relative:90,parentId:main.id}});
  return [main,front].map((z,i)=>({...z,compound:{version:2,part:1-i,t:{...t}}}));
 }
 function cornerFrames(t,i){
  const {x,y,width:w,body:a,eave:e,step,webStep,axis,foot,join,half,wall:k,tail}=t,rows=[];
  const pt=(u,v)=>({x:x+u,y:y+v});
  function frame(p,q,head,role,extension=null){
   rows.push({p,q,trussKind:head?'head':'middle',defaultPos:i?p.x:p.y,supported:false,role,extension,extensionCm:extension?tail:0,layoutOnly:true});
  }
  if(i===1){
   const xx=[0,w];for(let u=k/2+step;u<w-k-.01;u+=step)xx.push(u);
   for(const u of xx.sort((a,b)=>a-b)){
    const ext=u>join+.01;
    frame(pt(u,-e),pt(u,foot),u===0||u===w,ext?'Karga burnu':'Ana',ext?pt(u,axis):null);
   }
  }else{
   for(let n=Math.floor((half-1)/webStep);n>0;n--){
    const inset=n*webStep;
    frame(pt(-e+inset,foot-inset),pt(join-inset,foot-inset),false,'Yavru');
   }
   frame(pt(-e,foot),pt(join,foot),false,'Cumba');
   frame(pt(-e,axis),pt(join,axis),true,'Cumba');
  }
  return rows;
 }
 // Vertical seat under the 60 mm U. Offset 36.3 mm perpendicular to
 // the slope, as in the section used in purlin-assembly.
 function bearing(t,z){
  const layers=RoofCore.layers(z,!!G.opt.osb);
  const depth=layers.reduce((d,l)=>d+(l.id==='osb'?1.2:.08),.12);
  return t.level+12-depth-9.63*Math.hypot(1,t.pitch/100);
 }
 function validCorner(g){
  const zs=g.roofs,s=cornerPlan(g);if(!s||zs.length!==2||g.catiYon!=='yatay')return false;
  const t=solveCorner(s,zs[0].compound.t);
  if(!close(t.base,+g.opt.h))return false;
  return buildCorner(t,o=>o).every((r,i)=>{
   const z=zs[i];return z.compound?.version===2&&z.compound.part===r.compound.part&&
    z.type==='besik'&&!z.parapet&&z.group===zs[0].group&&(!i||z.production.parentId===zs[0].id)&&
    Object.keys(t).every(k=>close(t[k],z.compound.t[k]))&&
    ['x','y','w','d','pitch','ridge','angle','h'].every(k=>close(r[k],z[k]))&&
    ['eaves','edgeEaves','outline'].every(k=>JSON.stringify(r[k]||[])===JSON.stringify(z[k]||[]));
  });
 }
 function cornerPanel(R,btn){
  const launch=document.createElement('button');launch.id='cornerKarga';launch.type='button';
  launch.textContent='Karga burnu · sağ veranda';btn.before(launch);
  const box=document.createElement('dialog');box.id='cornerKargaForm';
  box.style.cssText='background:#fff;color:#173448;border:1px solid #ccdcdf;border-radius:14px;width:min(455px,90vw);padding:24px;line-height:1.55;max-height:90vh;overflow:auto';
  const fields={tail:'Yatay uzantı · cm',pitch:'Eğim · %',eave:'Arka saçak · cm',lip:'Ön aks dışı sac · cm',webStep:'Yavru makas aralığı · cm',beam:'Ön kiriş yüksekliği · cm'};
  box.innerHTML='<form><strong style="font-size:19px">Karga burnu · sağ veranda</strong><p>Ön alın solda kalır. Yalnız veranda tarafındaki üst başlık, ana eğimle ön kiriş aksına kadar iner.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+
    Object.entries(fields).map(([key,title])=>'<label style="font-size:13px">'+title+'<input style="display:block;width:100%;padding:8px" type="number" step="any" required name="'+key+'"></label>').join('')+
    '</div><p role="status" style="padding:12px;background:#eaf4f2;border-radius:8px"></p><p style="font-size:13px">Mevcut çatı bölümlerini değiştirir. Alt başlık ve uzantı ayrı ölçülür. Kesim ve mesnetler teyit bekler.</p><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button">Vazgeç</button><button style="background:#006957;color:#fff" type="submit">Çatıyı uygula</button></div></form>';
  document.body.append(box);
  const form=box.querySelector('form'),out=box.querySelector('[role=status]'),ok=box.querySelector('[type=submit]');
  const fmt=x=>x.toLocaleString('tr-TR',{maximumFractionDigits:2});
  function preview(){
   try{
    if(G.sistem!=='prefabrik'||G.building||G.catiYon!=='yatay')throw Error('Tek katlı prefabrik planda ana makas ilerleme yönü yatay olmalı.');
    if(G.trussOverrides?.length)throw Error('Elle düzenlediğiniz makasları önce kontrol edin.');
    const t=solveCorner(cornerPlan(G),{base:Number(G.opt.h),...Object.fromEntries(Object.keys(fields).map(k=>[k,form.elements[k].valueAsNumber]))});
    const row=cornerFrames(t,1),n=row.filter(f=>f.extension).length;
    const clear=bearing(t,G.roofs.find(r=>r.production?.role==='main')||{layers:[]})-t.beam;
    if(clear<=0||!n)throw Error('Ön kiriş kotunu ve uzatılan makasları kontrol edin.');
    out.textContent='Gövde '+fmt(t.span)+' cm · Yatay uzantı '+fmt(t.tail)+' cm · Düşüm '+fmt(t.drop)+' cm. '+n+' / '+row.length+' makas uzar. Ön aks alt kotu '+fmt(t.level)+' cm, saçak ucu alt kotu '+fmt(t.edge)+' cm, kiriş altı '+fmt(clear)+' cm. '+(Math.min(t.edge,clear)<210?'Düşük açıklığı ve bağlantıyı kontrol edin.':'');
    ok.disabled=false;return t;
   }catch(e){out.textContent=e.message;ok.disabled=true}
  }
  launch.onclick=()=>{
   const old=G.roofs.find(r=>r.compound?.version===2)?.compound.t;
   const values=old||{tail:'',pitch:G.opt.egim,eave:G.opt.sacak,lip:G.opt.sacak,webStep:125,beam:15};
   for(const k in fields)form.elements[k].value=values[k]??'';
   box.showModal();preview();if(!old&&cornerPlan(G))out.textContent='Makas detayındaki yatay uzantıyı girin. Veranda derinliğini kullanmayın.';
  };
  form.oninput=preview;form.querySelector('[type=button]').onclick=()=>box.close();
  form.onsubmit=ev=>{
   ev.preventDefault();const t=preview();if(!t)return;
   const prior=G.roofs,rs=G.rooms.filter(r=>r.tip==='veranda').map(r=>r.id);
   const zones=buildCorner(t,o=>{const old=prior.find(z=>z.production?.role===o.production.role);return R.make({...old&&Object.fromEntries(['id','layers','material','width','packageArea','fire','allowance','maxLength','lap','gutters','vergeWidth','floorLevel'].filter(k=>k in old).map(k=>[k,old[k]])),...o})},rs);
   if(R.commit(()=>{G.opt.egim=t.pitch;G.roofs=zones},{preserveLayout:true})){box.close();R.select(zones[0].id);R.notice('Karga burnu uygulandı. Saçak ucunu ve kiriş altını sağ cephede kontrol edin.')}
   else out.textContent=document.getElementById('roofHint')?.textContent||'Çatı uygulanamadı.';
  };
 }

 function install(){
  const R=window.RoofStudio,btn=document.getElementById('roofFromPlan');
  if(!R||!btn)return;cornerPanel(R,btn);
  const launch=document.createElement('button');launch.id='compoundRoof';launch.type='button';
  launch.textContent='Cumba ve sağ veranda';btn.before(launch);
  const panel=document.createElement('dialog');panel.style.cssText='background:#17262e;color:#edfaf6;border:1px solid #4c6a73;border-radius:12px;width:min(405px,85vw);padding:24px;line-height:1.55';
  panel.innerHTML='<form method="dialog"><strong style="font-size:18px">Cumba ve sağ veranda</strong><p>Geniş alın solda, cumba önde. Sağ makasın üst profili verandaya uzar.</p><label>Yatay uzantı (cm) <input type="number" step="any" min="0" required style="width:98px"></label><p></p><div style="display:flex;gap:10px"><button type="button">Vazgeç</button><button type="submit">Çatıyı oluştur</button></div></form>';
  document.body.append(panel);
  const input=panel.querySelector('input'),out=panel.querySelectorAll('p')[1],ok=panel.querySelector('[type=submit]');
  panel.querySelector('[type=button]').onclick=()=>panel.close();
  function preview(initial){
   try{
    if(G.sistem!=='prefabrik'||G.building)throw Error('Tek katlı prefabrik planında kullanılabilir.');
    if(G.trussOverrides?.length)throw Error('Elle taşınan makasları kontrol edin. Otomatik yerleşim uygulanmadı.');
    const s=detect(G),opts={eave:Number(G.opt.sacak??29),pitch:Number(G.opt.egim??28.82),base:Number(G.opt.h)};
    if(initial)input.value=valid(G)&&G.roofs[0].compound.version===1?G.roofs[0].compound.t.tail:solve(s,opts).tail;
    const t=solve(s,{...opts,tail:input.valueAsNumber});
    out.textContent='Sağ makas gövdesi '+t.span.toLocaleString('tr-TR')+' cm. Önerilen uzantı, ön kirişe kadar ölçülür. İmalat paftasındaki değeri kontrol edin. Kesim onayı bekler.';
    ok.textContent=G.roofs.length?'Mevcut çatıyı değiştir':'Çatıyı oluştur';ok.disabled=false;return t;
   }catch(e){out.textContent=e.message;ok.disabled=true;}
  }
  launch.onclick=()=>{preview(true);panel.showModal();};
  input.oninput=()=>preview(false);
  panel.querySelector('form').onsubmit=ev=>{
   ev.preventDefault();const t=preview(false);if(!t)return;
   const built=build(t,z=>R.make(z));
   let issue='';
   const done=R.commit(()=>{try{orient();G.roofs=built;}catch(err){issue=err.message;throw err;}},{preserveLayout:true});
   if(done){panel.close();window.catiBtnGuncelle?.();R.notice('Ana alın, cumba ve veranda yerleşti. Kesim öncesi makas ve mesnetleri doğrulayın.');}
   else out.textContent=issue||'Çatı uygulanamadı. Köşe paylarını ve açıklıkların pano içinde kaldığını kontrol edin.';
  };
 }


 return {bearing,cornerPlan,solveCorner,buildCorner,cornerFrames,detect,solve,build,frame,infillEdge,under,install,valid};
});
