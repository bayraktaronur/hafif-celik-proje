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
  if(t.layout===4)return centreFrames(t,i);
  if(t.layout===3)return stepFrames(t,i);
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
  const centre=zones.find(q=>q.compound?.version===4);
  if(centre){underCentre(items,centre);return}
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
  const zs=g.roofs;if(zs?.[0]?.compound?.version===4){try{return validCentre(g)}catch{return false}}
  if(zs?.[0]?.compound?.version===3){try{return validStep(g)}catch{return false}}
  if(zs?.[0]?.compound?.version===2){try{return validCorner(g)}catch{return false}}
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
 function bearing(t,z,osb=G.opt.osb){
  const layers=RoofCore.layers(z,!!osb);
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
   if(!old&&!cornerPlan(G)){R.notice('Karga burnu için sağda iki kenarı açık veranda gerekir. Bu planda Ana çatı çiz ile başlayın.',true);return;}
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


 // Opposite setbacks. All dimensions in cm except the optional workshop reference.
 function stepPlan(g){
  const nodes=new Map((g.nodes||g.n).map(p=>[p.id,p]));
  const lines=(g.segs||g.s).filter(l=>l.dis||l.tip==='veranda')
   .map(l=>({a:nodes.get(l.n1),b:nodes.get(l.n2),v:l.tip==='veranda',k:l.k}));
  const walls=lines.filter(l=>!l.v),k=walls[0]?.k;
  if(!(k>0)||lines.some(l=>!l.a||!l.b||(!l.v&&l.k!==k)||close(l.a.x,l.b.x)===close(l.a.y,l.b.y)))return;
  const pts=walls.flatMap(l=>[l.a,l.b]),x0=Math.min(...pts.map(p=>p.x)),x3=Math.max(...pts.map(p=>p.x)),
   y0=Math.min(...pts.map(p=>p.y)),y2=Math.max(...pts.map(p=>p.y));
  const x1=Math.min(...pts.filter(p=>close(p.y,y2)).map(p=>p.x)),x2=Math.max(...pts.filter(p=>close(p.y,y0)).map(p=>p.x)),
   y1=Math.max(...pts.filter(p=>close(p.x,x0)).map(p=>p.y));
  if(!(x0<x1&&x1<x2&&x2<x3&&y0<y1&&y1<y2))return;
  const v=lines.filter(l=>l.v).flatMap(l=>[l.a,l.b]);
  const l=Math.min(...v.map(p=>p.x)),r=Math.max(...v.map(p=>p.x)),f=Math.max(...v.map(p=>p.y));
  if(!(x1<l&&l<r&&r<x2&&f>y2))return;
  const unused=new Set(lines);
  function line(a,b,c,d,ver=false){
   const h=close(b,d),u=h?'x':'y',w=h?'y':'x',at=h?b:a;
   let start=h?a:b,end=h?c:d;
   const segs=[...unused].filter(e=>e.v===ver&&close(e.a[w],at)&&close(e.b[w],at))
    .map(e=>[Math.min(e.a[u],e.b[u]),Math.max(e.a[u],e.b[u]),e]).sort((a,b)=>a[0]-b[0]);
   for(const [lo,hi,e] of segs){
    if(hi<=start+.001||lo>=end-.001)continue;
    if(!close(lo,start)||hi>end+.001)return false;
    unused.delete(e);start=hi;
   }
   return close(start,end);
  }
  if(!line(x0,y0,x2,y0)||!line(x0,y0,x0,y1)||!line(x0,y1,x1,y1)||!line(x1,y1,x1,y2)||
     !line(x2,y0,x2,y1)||!line(x2,y1,x3,y1)||!line(x3,y1,x3,y2)||
     !line(l,y2,l,f,true)||!line(l,f,r,f,true)||!line(r,y2,r,f,true))return;
  const inset=[...unused].flatMap(e=>[e.a,e.b]).filter(p=>p.y<y2-.01);
  if(inset.length){
   const a=Math.min(...inset.map(p=>p.x)),b=Math.max(...inset.map(p=>p.x)),c=inset[0].y;
   if(a<l||b>r||a>=b||c<=y1||!line(x1,y2,a,y2)||!line(a,c,a,y2)||!line(a,c,b,c)||!line(b,c,b,y2)||!line(b,y2,x3,y2))return;
  }else if(!line(x1,y2,x3,y2))return;
  if(unused.size)return;
  return {layout:3,x:x0-k/2,y:y0-k/2,width:x3-x0+k,depth:y2-y0+k,wall:k,left:x1-x0,right:x3-x2,
    split:y1-y0+k/2,entry:l-x0,door:r-l+k,projection:f-y2};
 }
 function solveStep(s,{base,pitch,eave,lip,front,shop=0,step=125.5}){
  if(!s)throw Error('Sol arkada ve sağ önde çıkma, ortada ön veranda olan plan gerekir.');
  const {wall:k,width:w,depth:d,left,right,split,entry,door}=s;
  const span=d+2*eave,back=split+k/2+2*eave,fore=d-split+k/2+2*eave,gate=door+2*eave;
  const tip=d+eave-gate/2;
  if(![base,pitch,eave,lip,front,step].every(n=>Number.isFinite(n)&&n>0)||pitch>100||!Number.isFinite(shop)||shop<0||
   (shop&&!close(back,fore))||Math.abs(front-s.projection)>k/2||front<=eave||lip>=Math.min(left,right)||
   entry-eave<=left||entry+door+eave>=w-right||tip<=d/2||Math.min(back,fore)<=4*eave)
   throw Error('Çıkma, giriş aksı ve saçak değerlerini kontrol edin. Ortak atölye ölçüsü yalnız eşit kısa açıklıklarda kullanılabilir.');
  const t={...s,base,pitch,eave,lip,front,shop,step,span,back,fore,gate,tip};
  const a=stepFrames(t,3);
  if(a.some((r,i)=>i&&(r.p.x-a[i-1].p.x<k-.01||r.p.x-a[i-1].p.x>step+k+.01)))
    throw Error('Makas aralığı için yarım pano başlangıcını ve özel baş akslarını kontrol edin.');
  return t;
 }
 function buildStep(t,make,rooms=[]){
  const {x,y,width:w,depth:d,wall:k,left:a,right,split:m,lip:l,eave:e,pitch,base,entry,door,tip,front}=t,b=w-right;
  const common={type:'besik',datum:'trim',wallTop:base,pitch,ridge:50,parapet:0,fasciaDepth:12,h:base};
  const main=make({...common,name:'Kademeli beşik',x,y,w,d,angle:0,eaves:[l,l,e,e],
   outline:[[0,0],[b,0],[b,m-k/2],[w,m-k/2],[w,d],[a,d],[a,m+k/2],[0,m+k/2]].map(([x,y])=>({x,y})),
   edgeEaves:[e,l,e,l,e,l,e,l],planVerandaBeams:rooms,production:{role:'main',relative:0,parentId:''}});
  const porch=make({...common,name:'Giriş beşiği',x:x+entry+door,y:y+tip,w:d+front-tip,d:door,angle:90,
   eaves:[0,l,e,e],group:main.group,production:{role:'child',relative:90,parentId:main.id}});
  return [main,porch].map((z,i)=>({...z,compound:{version:3,part:i+3,t:{...t}}}));
 }
 function stepFrames(t,i){
  const {x,y,width:w,depth:d,wall:k,left,right,step,entry,door,eave:e,front,back,fore,shop}=t;
  const pt=(a,b)=>({x:x+a,y:y+b}),rows=[];
  function add(p,q,head,role,extra={}){
   rows.push({p,q,trussKind:head?'head':'middle',defaultPos:i===3?p.x:p.y,supported:false,role,layoutOnly:true,...extra});
  }
  if(i===3){
   const a=left+k/2,b=w-right-k/2;
   // Inner heads share the primary axis. A return chord is part of that head.
   const axes=[0,a,b,w];
   // Restart the half-panel module at the special head on either side.
   for(let u=a-step;u>k/2+.01;u-=step)axes.push(u);
   for(let u=a+step/2;u<b-.01;u+=step)axes.push(u);
   for(let u=b+step;u<w-k/2-.01;u+=step)axes.push(u);
   for(const u of axes.sort((a,b)=>a-b)){
    if(u<a)add(pt(u,-e),pt(u,back-e),u===0,'Sol kısa',{shop});
    else if(u>b)add(pt(u,d+e-fore),pt(u,d+e),u===w,'Sağ kısa',{shop});
    else {
     const head=u===a||u===b,wing=u===a?[-e+back/2,-e+back]:[d+e-fore,d+e-fore/2];
     add(pt(u,-e),pt(u,d+e),head,head?(u===a?'Özel baş · sol':'Özel baş · sağ'):'Ana gövde',
      head?{returnChord:wing}:{crossing:u>entry-e&&u<entry+door+e});
    }
   }
  }else if(i===4){
   const gate=(u,head)=>add(pt(entry-e,u),pt(entry+door+e,u),head,'Giriş');
   gate(d+e,false);gate(d+front,true);
  }
  return rows;
 }
 function validStep(g){
  const zs=g.roofs;if(zs.length!==2||g.catiYon!=='yatay'||g.sistem!=='prefabrik')return false;
  const t=solveStep(stepPlan(g),zs[0].compound.t);
  if(!close(t.base,+g.opt.h))return false;
  return buildStep(t,o=>o).every((r,i)=>{
   const z=zs[i];return z.compound?.version===3&&z.compound.part===i+3&&z.type==='besik'&&!z.parapet&&
    !z.attachment&&!z.childJoin&&!z.levelControl&&z.datum==='trim'&&z.group===zs[0].group&&
    z.production?.role===r.production.role&&(!i||z.production.parentId===zs[0].id)&&
    Object.keys(t).every(k=>close(t[k],z.compound.t[k]))&&
    ['x','y','w','d','pitch','ridge','angle','h','wallTop','fasciaDepth'].every(k=>close(r[k],z[k]))&&
    ['eaves','edgeEaves','outline'].every(k=>JSON.stringify(r[k]||[])===JSON.stringify(z[k]||[]));
  });
 }
 function stepPanel(R,btn){
  const launch=document.createElement('button');launch.id='stepGables';launch.type='button';
  launch.textContent='Kademeli beşik · iki çıkma';btn.before(launch);
  const box=document.createElement('dialog');box.id='stepGablesForm';
  box.style.cssText='background:#fff;color:#173448;border:1px solid #ccdcdf;border-radius:14px;width:min(455px,90vw);padding:24px;line-height:1.55;max-height:90vh;overflow:auto';
  const fields={pitch:'Eğim · %',eave:'Saçak · cm',lip:'Alın payı · cm',front:'Ön makas çıkması · cm',shop:'Kısa makas detayı · mm (yoksa 0)'};
  box.innerHTML='<form><strong style="font-size:19px">Kademeli beşik · iki çıkma</strong><p>Sol kısa beşik arka saçağı, sağ kısa beşik ön saçağı paylaşır. Giriş beşiği ön duvara diktir. Ön çıkmayı dış duvar yüzünden ölçün.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+
    Object.entries(fields).map(([key,title])=>'<label style="font-size:13px">'+title+'<input style="display:block;width:100%;padding:8px" type="number" step="any" required name="'+key+'"></label>').join('')+
    '</div><p role="status" style="padding:12px;background:#eaf4f2;border-radius:8px"></p><p style="font-size:13px">Mevcut çatı bölümlerini değiştirir. Kesim için atölye detayıyla karşılaştırın. Birleşimler ve mesnetler teyit bekler.</p><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button">Vazgeç</button><button style="background:#006957;color:#fff" type="submit">Çatıyı uygula</button></div></form>';
  document.body.append(box);
  const form=box.querySelector('form'),out=box.querySelector('[role=status]'),ok=box.querySelector('[type=submit]');
  const fmt=x=>x.toLocaleString('tr-TR',{maximumFractionDigits:2});
  function preview(){
   try{
    if(G.sistem!=='prefabrik'||G.building||G.catiYon!=='yatay')throw Error('Tek katlı prefabrik planda ana makas ilerleme yönü yatay olmalı.');
    if(G.trussOverrides?.length)throw Error('Elle düzenlediğiniz makasları önce kontrol edin.');
    const t=solveStep(stepPlan(G),{base:Number(G.opt.h),...Object.fromEntries(Object.keys(fields).map(k=>[k,form.elements[k].valueAsNumber]))});
     const row=stepFrames(t,3),n=row.filter(f=>f.shop!=null).length;
     out.textContent='Ana '+fmt(t.span)+' cm · Sol '+fmt(t.back)+' cm · Sağ '+fmt(t.fore)+' cm · Giriş '+fmt(t.gate)+' cm. '+(row.length-n)+' ana, '+n+' kısa, 2 giriş makası.'+
      (t.shop?' Kısa makas detay farkı '+fmt(t.shop-t.fore*10)+' mm.':'')+
      (close(t.front,t.projection)?'':' Ön makas ile veranda dış yüzü arasında '+fmt(Math.abs(t.front-t.projection))+' cm fark var.');
     ok.disabled=false;return t;
   }catch(e){out.textContent=e.message;ok.disabled=true}
  }
  launch.onclick=()=>{
   const old=G.roofs.find(r=>r.compound?.version===3)?.compound.t;
   const values=old||{pitch:G.opt.egim,eave:G.opt.sacak,lip:22,shop:0,front:stepPlan(G)?.projection};
   for(const k in fields)form.elements[k].value=values[k]??'';
   box.showModal();preview();
  };
  form.oninput=preview;form.querySelector('[type=button]').onclick=()=>box.close();
  form.onsubmit=ev=>{
   ev.preventDefault();const t=preview();if(!t)return;
   const prior=G.roofs,rs=G.rooms.filter(r=>r.tip==='veranda').map(r=>r.id);
   const zones=buildStep(t,o=>{const old=prior.find(z=>z.production?.role===o.production.role);return R.make({...old&&Object.fromEntries(['id','layers','material','width','packageArea','fire','allowance','maxLength','lap','gutters','vergeWidth','floorLevel'].filter(k=>k in old).map(k=>[k,old[k]])),...o})},rs);
   if(R.commit(()=>{G.opt.egim=t.pitch;G.roofs=zones},{preserveLayout:true})){box.close();R.select(zones[0].id);R.notice('Kademeli beşik uygulandı. Sağ ve sol özel baş makasları kontrol edin.')}
   else out.textContent=document.getElementById('roofHint')?.textContent||'Çatı uygulanamadı.';
  };
 }


 // Rectangular, three-sided open porches. Choose outward fall by the wall normal.
 function porches(g){
  const nodes=new Map((g.nodes||g.n).map(n=>[n.id,n])),segs=g.segs||g.s;
  return (g.rooms||g.r).filter(r=>r.tip==='veranda').flatMap(room=>{
   const edges=segs.filter(s=>s.tip==='veranda'&&room.nodeIds.includes(s.n1)&&room.nodeIds.includes(s.n2));
   if(edges.length!==3)return [];
   const free=id=>!segs.some(s=>s.tip!=='veranda'&&[s.n1,s.n2].includes(id));
   const front=edges.find(s=>free(s.n1)&&free(s.n2));if(!front)return [];
   const a=nodes.get(front.n1),b=nodes.get(front.n2);
   const horiz=close(a.y,b.y);if(!horiz&&!close(a.x,b.x))return [];
   const u=horiz?'x':'y',v=horiz?'y':'x';
   const roots=[a,b].map(p=>{
    const d=edges.find(s=>s!==front&&[s.n1,s.n2].includes(p.id));
    return d&&nodes.get(d.n1===p.id?d.n2:d.n1);
   });
   if(!roots.every((n,i)=>n&&close(n[u],[a,b][i][u]))||!close(roots[0][v],roots[1][v]))return [];
   const k=front.k,sign=Math.sign(a[v]-roots[0][v]),l=Math.min(a[u],b[u])-k/2,r=Math.max(a[u],b[u])+k/2;
   const end=a[v]+sign*k/2,wall=roots[0][v]+sign*k/2;
   const angle=horiz?(sign>0?180:0):(sign>0?90:270);
   const start=angle===180||angle===270?r:l;
   return [{id:room.id,x:horiz?start:end,y:horiz?end:start,w:r-l,d:Math.abs(end-wall),angle,wall,end,l,r,k}];
  });
 }
 function centrePlan(g,{pitch,eave,lip,foot,beam,webStep=125,step=125.5}){
  const vs=porches(g).filter(v=>v.angle===180);
  if(vs.length!==1||g.catiYon!=='yatay'||g.building||g.sistem!=='prefabrik')throw Error('Yatay makas yönü ve iki çıkma arasında tek bir ön veranda gerekir.');
  const v=vs[0],nodes=g.nodes||g.n,ids=new Set((g.segs||g.s).filter(s=>s.dis).flatMap(s=>[s.n1,s.n2]));
  const pts=nodes.filter(p=>ids.has(p.id)),k=v.k,x=Math.min(...pts.map(p=>p.x))-k/2,y=Math.min(...pts.map(p=>p.y))-k/2;
  const width=Math.max(...pts.map(p=>p.x))+k/2-x;
  const a=v.l-x+k,b=v.r-x-k,axis=v.end-k/2-y;
  const ends=[x+a-k/2,x+b+k/2].map(u=>Math.max(...pts.filter(p=>close(p.x,u)).map(p=>p.y))+k/2-y);
  const depth=ends[0],base=Number(g.opt.h);
  if(![pitch,eave,lip,foot,beam,webStep,step,depth].every(q=>Number.isFinite(q)&&q>0)||webStep<20||step<20||pitch>100||
    !close(depth,ends[1])||!pts.some(p=>close(p.y,y+k/2)&&close(p.x,x+k/2))||
    !pts.some(p=>close(p.y,y+k/2)&&close(p.x,x+width-k/2))||
    Math.min(a,width-b)<2*eave||b-a<2*eave||foot<=Math.min(...(g.rooms||g.r).find(r=>r.id===v.id).nodeIds.map(id=>nodes.find(n=>n.id===id).y))+k/2-y||foot>=axis||foot>=depth||axis<depth||
    Math.max(a,width-b)+2*eave>=foot+eave)throw Error('İki alın genişliğini, gövde bitişini ve ön kiriş aksını kontrol edin.');
  const tail=axis-foot,level=base-tail*pitch/100,edge=level-lip*pitch/100;
  if(edge<beam)throw Error('Eğim veya saçak payı fazla.');
  return {layout:4,x,y,width,depth,a,b,axis,wall:k,base,pitch,eave,lip,beam,step,webStep,foot,span:foot+eave,tail,level,edge};
 }
 function centreRoof(t,make,rooms){
  const {x,y,width:w,depth:d,a,b,eave:e,lip:l,axis,base,foot,pitch,edge,wall:k}=t;
  const shared={type:'besik',datum:'trim',wallTop:base,pitch,ridge:50,parapet:0,fasciaDepth:12};
  const main=make({...shared,name:'Orta veranda · Karga burnu',x,y,w,d:foot-e,angle:0,eaves:[e,e,e,t.tail+l+e],
   outline:[[0,0],[w,0],[w,foot-e],[b+k,foot-e],[b+k,axis],[a-k,axis],[a-k,foot-e],[0,foot-e]].map(([x,y])=>({x,y})),
   edgeEaves:[e,e,e,0,l,0,e,e],h:edge,roofElevation:edge,planVerandaBeams:rooms,
   production:{role:'main',relative:0,parentId:''}});
  const bay=(right,span,name)=>make({...shared,name,x:x+right,y:y+foot-span/2-e,w:d-foot+span/2+e,d:span,
   angle:90,eaves:[0,l,e,e],group:main.group,h:base,production:{role:'child',relative:90,parentId:main.id}});
  return [main,bay(a,a,'Sol alın'),bay(w,w-b,'Sağ alın')].map((z,i)=>({...z,compound:{version:4,part:5+i,t:{...t}}}));
 }
 function centreFrames(t,i){
  const {x,y,width:w,depth:d,wall:k,a,b,eave:e,step,foot,axis,tail}=t,rows=[];
  const pt=(u,v)=>({x:x+u,y:y+v});
  const add=(p,q,head,role,extension=null)=>rows.push({p,q,role,extension,extensionCm:extension?tail:0,
   trussKind:head?'head':'middle',defaultPos:i===5?p.x:p.y,supported:false,layoutOnly:true});
  if(i===5){
   const xx=[0,w,a-k/2,b+k/2];
   for(let u=k/2+step;u<w-k;u+=step)if(!xx.some(q=>Math.abs(q-u)<k))xx.push(u);
   for(const u of xx.sort((a,b)=>a-b)){
    const ext=u>a&&u<b;
    add(pt(u,-e),pt(u,foot),!u||u===w,ext?'Karga burnu':'Ana',ext?pt(u,axis):null);
   }
  }else{
   const l=i===6?-e:b-e,r=i===6?a+e:w+e;
   const m=t.webStep;
   for(let n=Math.floor(((r-l)/2-1)/m);n>0;n--)add(pt(l+n*m,foot-n*m),pt(r-n*m,foot-n*m),false,'Yavru');
   add(pt(l,foot),pt(r,foot),false,'Cumba');add(pt(l,d-k/2),pt(r,d-k/2),true,'Cumba');
  }
  return rows;
 }
 function validCentre(g){
  const zs=g.roofs.filter(z=>!z.autoBay);if(zs.length!==3)return false;
  const t=centrePlan(g,zs[0].compound.t);
  return centreRoof(t,o=>o,[]).every((r,i)=>{
   const z=zs[i];return z.compound?.version===4&&z.compound.part===i+5&&z.type==='besik'&&!z.parapet&&
    z.datum==='trim'&&z.group===zs[0].group&&z.production?.role===r.production.role&&(!i||z.production.parentId===zs[0].id)&&
    Object.keys(t).every(k=>close(t[k],z.compound.t[k]))&&
    ['x','y','w','d','pitch','ridge','angle','h','wallTop'].every(k=>close(r[k],z[k]))&&
    ['eaves','edgeEaves','outline'].every(k=>JSON.stringify(r[k]||[])===JSON.stringify(z[k]||[]));
  });
 }
 function underCentre(items,z){
  const t=z.compound.t,at=t.y+t.foot;
  for(const f of items.slice()){
   if(!f.poly||!['ceiling','soffit','post'].includes(f.kind)||!f.poly.some(p=>p.y>at))continue;
   if(f.kind==='post'){f.poly=f.poly.map(p=>({...p,z:Math.min(p.z,bearing(t,z))}));continue}
   if(f.kind==='soffit'&&f.zone!==z.id)continue;
   if(f.poly.every(p=>p.x<t.x+t.a-t.wall||p.x>t.x+t.b+t.wall))continue;
   let out=[];
   for(const [i,p] of f.poly.entries()){
    const q=f.poly[(i+1)%f.poly.length];out.push(p);
    if((p.y-at)*(q.y-at)<0)out.push({x:p.x+(q.x-p.x)*(at-p.y)/(q.y-p.y),y:at,z:p.z+(q.z-p.z)*(at-p.y)/(q.y-p.y)});
   }
   if(f.kind==='ceiling'&&out.some(p=>p.y<at))items.push({...f,poly:out.filter(p=>p.y<=at)});
   f.poly=out.filter(p=>f.kind!=='ceiling'||p.y>=at).map(p=>{
    const y=f.kind==='ceiling'?Math.min(p.y,t.y+t.axis-5):p.y;
    return {...p,y,z:Math.min(p.z,t.base-Math.max(0,y-at)*t.pitch/100)};
   });
  }
 }
// Local heights measured from the floor, not from the bottom of the concrete.
 function verandaDatum(plan,span){
  return Number(plan.opt.h)+(span?Number(span.height)+Number(span.deck):0);
 }
 function porchHeight(high,run,pitch,fascia=12){
  const h=high-run*pitch/100-fascia;
  if(![high,run,pitch,fascia,h].every(Number.isFinite)||run<=0||pitch<=0||pitch>100||h<=10)
   throw Error('Veranda üst kotu, saçak veya eğim geçersiz. Ön kiriş için yeterli yükseklik kalmıyor.');
  return h;
 }
 function syncPorch(g,upper,span){
  if(!g.roofs?.some(z=>z.porch))return;
  const vs=porches(g),deck=verandaDatum(g,span);
  for(const z of g.roofs.filter(z=>z.porch)){
   const v=vs.find(v=>z.planVerandaBeams?.includes(v.id));
   if(!v)throw Error('Sundurmanın bağlı olduğu veranda değişti. Çatı planında bağlantıyı kontrol edin.');
   if(z.porch.type==='return'){
    const options=upper?porches(upper).filter(q=>q.angle===180):[];
    if(!span||options.length!==1)throw Error('Köşe dönüşlü sundurma için üst balkonun sınırını kontrol edin.');
    const r=returnRoof(v,options[0],{pitch:+z.pitch,eave:+z.eaves[3],deck});
    for(const key of ['x','y','w','d','outline','edgeEaves','eaves','h','wallTop','roofElevation','porch'])z[key]=r[key];
   }else if(z.porch.type==='single'){
    const high=z.porch.fixedHigh??deck;
    const h=porchHeight(high,v.d+z.eaves[2],z.pitch);
    Object.assign(z,{x:v.x,y:v.y,w:v.w,d:v.d,angle:v.angle,h,wallTop:h,roofElevation:h});
    z.porch={...z.porch,band:1.2,deck:high};
   }
  }
 }
 function synchronizePorches(g){
  const b=g.building,i=b?.active??0;
  if(b)for(let k=0;k<b.levels.length;k++){
   const plan=k===i?g:b.levels[k].plan;
   const up=k+1===i?g:b.levels[k+1]?.plan;
   syncPorch(plan,up,b.spans[k]);
  }
  else syncPorch(g);
 }
 function verandaLevels(g){
  const rooms=g.rooms||g.r,levels=[];
  for(const z of g.roofs||[]){
   const t=[2,4].includes(z.compound?.version)?z.compound.t:null;
   if(!t&&!z.porch&&z.compound?.version!==3)continue;
   const top=t?bearing(t,z,g.opt.osb):z.wallTop,beam=t?.beam??10;
   const orientation=z.porch?.type==='single'?z.angle:180;
   const label={180:'Ön veranda',90:'Sağ giriş',270:'Sol giriş',0:'Arka giriş'}[orientation];
   for(const id of z.planVerandaBeams||[]){
    const room=rooms.find(r=>r.id===id&&r.tip==='veranda');
    if(room)levels.push({id,z,room,top,beam,clear:top-beam,orientation,label,high:z.porch?.deck});
   }
  }
  return levels;
 }
 function verandaAt(g,node){
  return verandaLevels(g).find(r=>r.room.nodeIds.includes(node.id));
 }
 function verandaText(r){
  const cm=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2})+' cm';
  return r.label+' · '+(r.high?'Üst birleşim '+cm(r.high)+' · ':'')+'Direk üstü '+cm(r.top)+' · Kiriş altı '+cm(r.clear)
   +(r.clear<210?' · Düşük geçişi kontrol edin.':'');
 }

 function returnRoof(v,upper,{pitch,eave,deck}){
  if(!v||!upper||v.angle!==180||upper.angle!==180||!close(v.wall,upper.wall)||upper.l<=v.l||upper.r>=v.r||upper.end>=v.end)
    throw Error('Üst balkon, ön verandadan daha dar ve daha kısa olmalı.');
  const w=v.w,d=v.d,a=upper.l-v.l,b=upper.r-v.l,c=upper.end-v.wall;
  // Equal run from the front corners of the balcony to all three eaves.
  const len=d-c+eave,left=len-a,right=len-(w-b),h=porchHeight(deck,len,pitch);
  if(Math.min(left,right)<0||Math.max(left,right)>100||h<=0)throw Error('Yan saçak payları veya balkon kotu uygun değil.');
  return {type:'kirma',porch:{type:'return',deck},name:'Balkon çevresi · üç yöne eğim',angle:0,x:v.l,y:v.wall,w,d,
   outline:[[0,0],[a,0],[a,c],[b,c],[b,0],[w,0],[w,d],[0,d]].map(([x,y])=>({x,y})),
   edgeEaves:[0,0,0,0,0,right,eave,left],eaves:[left,right,0,eave],pitch,h,wallTop:h,roofElevation:h,datum:'trim',fasciaDepth:12,
   planVerandaBeams:[v.id],production:{role:'main',relative:0,parentId:''}};
 }

 function standardPanel(R,btn){
  const start=document.createElement('button');start.type='button';start.id='standardRoofs';start.textContent='Özel çatı şablonları';
  start.style.cssText='padding:8px 6px;white-space:normal;font-weight:600';
  btn.parentElement.prepend(start);
  const sheet=document.createElement('style');
  sheet.textContent=`:is(#standardRoofForm,#stepGablesForm,#cornerKargaForm){margin:auto!important;box-shadow:0 20px 65px #133e4833;font-size:14px}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm)::backdrop{background:#14394555}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm) :is(input,select,button){font:inherit!important;color:#173b44!important;background:#fff!important;border:1px solid #bdd1d3!important;border-radius:7px!important;min-height:37px}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm) :is(input,select){margin-top:4px;min-width:0;box-sizing:border-box}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm) button{padding:8px 15px!important;cursor:pointer}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm) p{margin:10px 0!important}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm) button[type=submit]{background:#076a5b!important;color:white!important;font-weight:600!important}
  :is(#standardRoofForm,#stepGablesForm,#cornerKargaForm) button:disabled{opacity:.55;cursor:default}
  `;
  document.head.append(sheet);
  const box=document.createElement('dialog');box.id='standardRoofForm';
  box.style.cssText='background:white;color:#143a40;padding:22px;width:min(490px,92vw);max-height:90vh;border:1px solid #bfd4d5;border-radius:14px;overflow:auto;line-height:1.5';
  box.innerHTML='<form><strong style="font-size:19px">Özel çatı şablonları</strong><label style="display:block;margin-top:14px">Çatı düzeni<select name="layout" style="display:block;width:100%;padding:9px;margin-top:4px"><option value="">Düzen seçin…</option><option value="central">Karga burnu · orta veranda</option><option value="cornerKarga">Karga burnu · sağ veranda</option><option value="stepGables">Kademeli beşik · iki çıkma</option><option value="return">Balkon çevresi · köşe dönüşlü sundurma</option><option value="single">Dışa eğimli sundurma</option></select></label><p id="stdInfo"></p><label>Veranda<select name="room" style="width:100%;padding:8px"></select></label><div class="dims" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"></div><p role="status" style="padding:12px;border-radius:8px;background:#e9f5f2"></p><small>Seçili kattaki çatı bölümlerini değiştirir. Kayıttan önce kontrol edin. Kesim ve mesnetler teyit bekler.</small><div style="display:flex;justify-content:flex-end;gap:10px;margin-top:15px"><button type="button">Vazgeç</button><button type="submit" style="background:#006957;color:white">Çatıyı uygula</button></div></form>';
  document.body.append(box);
  const form=box.querySelector('form'),el=form.elements,ok=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');
  const fmt=x=>x.toLocaleString('tr-TR',{maximumFractionDigits:2}),fields={pitch:'Eğim · %',eave:'Saçak · cm',foot:'Arka dış yüzden gövde sonu · cm',lip:'Alın ve ön sac payı · cm',beam:'Ön kiriş yüksekliği · cm',webStep:'Yavru makas aralığı · cm'};
  const setup=()=>{
   ok.textContent="Çatıyı uygula";const mode=el.layout.value,c=mode==='central',single=mode==='single',flat=mode==='return';
   if(!mode){
    el.room.parentElement.hidden=true;form.querySelector('.dims').replaceChildren();
    form.querySelector('#stdInfo').textContent='Çatı düzenini seçin. Ölçüler açık katın duvar ve veranda akslarından alınır.';
    status.textContent='Karga burnu, kademeli beşik ve sundurma seçeneklerini yukarıdaki listeden açabilirsiniz.';
    ok.disabled=true;return;
   }
   if(!c&&!single&&!flat){box.close();document.getElementById(mode).click();return}
   const existing=G.roofs.find(z=>c?z.compound?.version===4:z.porch?.type===mode);
   const old=c?existing?.compound.t:null;
   const opts={pitch:old?.pitch??existing?.pitch??(c?G.opt.egim:12),eave:old?.eave??existing?.eaves[2]??(c?G.opt.sacak:25),foot:old?.foot??'',lip:old?.lip??22,beam:old?.beam??10,webStep:old?.webStep??125};
   if(flat&&existing)opts.eave=existing.eaves[3];
   el.room.parentElement.hidden=!single;el.room.replaceChildren();
   for(const v of porches(G)){
    const dir={0:'Arka',90:'Sağ',180:'Ön',270:'Sol'}[v.angle];
    el.room.add(new Option(dir+' · '+fmt(v.w)+' × '+fmt(v.d)+' cm',v.id));
   }
   if(single&&existing)el.room.value=existing.planVerandaBeams[0];
   el.room.onchange=()=>{
    const prev=G.roofs.find(z=>z.porch?.type==='single'&&z.planVerandaBeams?.includes(el.room.value));
    el.pitch.value=prev?.pitch??12;el.eave.value=prev?.eaves[2]??25;el.fixedHigh.value=prev?.porch?.fixedHigh??'';preview();
   };
   form.querySelector('.dims').innerHTML=Object.entries(fields).filter(([k])=>c||['pitch','eave'].includes(k)).map(([k,v])=>'<label style="font-size:13px">'+v+'<input type="number" step="any" required name="'+k+'" style="display:block;width:100%;padding:7px" value="'+opts[k]+'"></label>').join('');
   if(single)form.querySelector('.dims').insertAdjacentHTML('beforeend','<label style="grid-column:1/-1">Üst birleşim kotu · cm, döşemeden<input name="fixedHigh" type="number" min="1" step="any" placeholder="Otomatik · '+fmt(verandaDatum(G,G.building?.spans[G.building.active]))+' cm" style="display:block;padding:8px;width:100%" value="'+(Number(existing?.porch?.fixedHigh)||'')+'"></label>');
   form.querySelector('#stdInfo').textContent=c?'İki alın arasında ön veranda çizin. Makas gövdesinin bittiği yeri arka dış yüzden girin. Eğim ön kirişe kadar sürer.':flat?'Üst balkonun ön ve yan kenarları sabit kalır. İki köşe dışa doğru kırılır. Yan veranda dışa eğilir. Kayıtlı yan eğim ve saçak payı korunur.':'Boş bırakırsanız üst birleşim ara kat üstünü, tek katta duvar üstünü izler. Eğim, saçak ve 12 cm alın payı direk kotunu belirler.';
   preview();
  };
  function preview(){
   try{
    if(G.sistem!=='prefabrik'||G.trussOverrides?.length)throw Error('Prefabrik planı ve varsa elle taşınan makasları kontrol edin.');
    const mode=el.layout.value,prior=G.roofs.filter(z=>!z.autoBay),vs=porches(G);
    const o=Object.fromEntries([...form.querySelectorAll('input')].filter(a=>a.name!=='fixedHigh'||a.value!=='').map(a=>[a.name,a.valueAsNumber]));
    if(!Object.values(o).every(a=>a>0&&a<5000)||o.pitch>100||o.eave>500)throw Error('Ölçüleri girin. Eğim ve saçak payları pozitif olmalı.');
    let zones=[],info='';
    const make=(v,i)=>{
     const old=prior[i]||{},style=Object.fromEntries(['id','material','layers','width','fire','lap','allowance','packageArea','maxLength','gutters','floorLevel'].filter(k=>k in old).map(k=>[k,old[k]]));
     return R.make({...style,...v});
    };
    if(mode==='central'){
     const t=centrePlan(G,o);let n=0;
     zones=centreRoof(t,z=>make(z,n++),vs.map(v=>v.id));
     const clear=bearing(t,zones[0])-t.beam;
     info='Gövde '+fmt(t.span)+' cm · Ön kirişe yatay uzantı '+fmt(t.tail)+' cm · Düşüm '+fmt(t.base-t.level)+' cm. Saçak ucu altı '+fmt(t.edge)+' cm.';
    }else{
     const side=(v,i)=>{
      const span=G.building?.spans[G.building.active],high=o.fixedHigh??verandaDatum(G,span);
      const h=porchHeight(high,v.d+o.eave,o.pitch);
      return make({name:'Dışa eğimli sundurma',porch:{type:'single',band:1.2,deck:high,...(o.fixedHigh?{fixedHigh:high}:{})},type:'tek',angle:v.angle,x:v.x,y:v.y,w:v.w,d:v.d,
       eaves:[0,0,o.eave,0],pitch:o.pitch,wallTop:h,h,roofElevation:h,datum:'trim',sideGables:true,planVerandaBeams:[v.id],
       production:{role:'main',relative:0,parentId:''}},i);
     };
     if(mode==='single'){
      const v=vs.find(s=>s.id===el.room.value);if(!v)throw Error('Dış duvara bağlı, üç açık kenarlı veranda çizin.');
      const i=prior.findIndex(z=>z.planVerandaBeams?.includes(v.id)&&z.type==='tek'&&z.planVerandaBeams.length===1);
      if(prior.some((z,j)=>j!==i&&z.planVerandaBeams?.includes(v.id)))throw Error('Bu veranda başka bir çatıda kullanılıyor. Önce bağlantıyı ayırın.');
      zones=JSON.parse(JSON.stringify(prior));zones[i<0?zones.length:i]=side(v,i);
      info='Duvar ile saçak arası '+fmt(v.d+o.eave)+' cm. Düşüm '+fmt((v.d+o.eave)*o.pitch/100)+' cm. Yalnız seçilen veranda güncellenir.';
     }else{
      const b=BuildingStudio.current(),idx=b.active||0,span=b.spans[idx],next=b.levels[idx+1]?.plan;
      if(!next||!span)throw Error('Üst katta balkon çizin ve alt katta bu komutu açın.');
      const front=vs.filter(v=>v.angle===180),upper=porches(next).filter(v=>v.angle===180);
      if(front.length!==1||upper.length!==1)throw Error('Ön veranda ve üstünde tek bir balkon gerekir.');
      const r=returnRoof(front[0],upper[0],{...o,deck:+G.opt.h+span.height+span.deck});
      const existing=prior.findIndex(z=>z.porch?.type==='return');
      if(existing>=0){
       zones=JSON.parse(JSON.stringify(prior));
       zones[existing]=make(r,existing);
      }else if(prior.some(z=>z.porch?.type==='single')){
       zones=JSON.parse(JSON.stringify(prior));
       const replace=zones.findIndex(z=>z.planVerandaBeams?.includes(front[0].id));
       if(replace>=0)zones[replace]=make(r,replace);
       else zones.unshift(make(r,-1));
      }else zones=[make(r,0),...vs.filter(v=>v!==front[0]).map((v,i)=>{
       const prev=prior.find(z=>z.porch?.type==='single'&&z.planVerandaBeams?.includes(v.id));
       const fresh=side(v,i+1);
       if(!prev)return fresh;
       return R.make({...prev,x:fresh.x,y:fresh.y,w:fresh.w,d:fresh.d,angle:fresh.angle,wallTop:fresh.wallTop,
        h:fresh.h,roofElevation:fresh.roofElevation,porch:{...fresh.porch,...(prev.porch.fixedHigh?{fixedHigh:prev.porch.fixedHigh}:{})}});
      })];
      info='Balkon '+fmt(upper[0].w)+' × '+fmt(upper[0].d)+' cm. Ön saçak '+fmt(o.eave)+' cm · Sol '+fmt(r.eaves[0])+' cm · Sağ '+fmt(r.eaves[1])+' cm.';
     }
    }
    const project={rooms:G.rooms,nodes:G.nodes,segs:G.segs,opt:G.opt,roofs:zones};
    syncPorch(project,G.building?.levels[G.building.active+1]?.plan,G.building?.spans[G.building.active]);
    const levels=verandaLevels(project);
    if(levels.length)info+='\n'+levels.map(verandaText).join('\n');
    status.style.whiteSpace='pre-line';if(prior.length&&mode!=='single'&&!prior.some(z=>z.porch||z.compound?.version===4))info+='\nUygula ile bu kattaki '+prior.length+' çatı bölgesi yeni düzenle değişir. Cumba örtüleri korunur.';
    status.textContent=info;ok.disabled=false;return zones;
   }catch(ex){status.textContent=ex.message;ok.disabled=true;}
  }
  start.onclick=()=>{
   const current=G.roofs[0];
   const right=el.layout.querySelector('option[value="cornerKarga"]');
   right.disabled=current?.compound?.version!==2&&!cornerPlan(G);
   right.textContent=right.disabled?'Sağ veranda · Plan uygun değil':'Karga burnu · sağ veranda';
   el.layout.value=current?.compound?.version===4?'central':current?.porch?.type||'';
   if([2,3].includes(current?.compound?.version)){
    const mode=current.compound.version===3?'stepGables':'cornerKarga';
    el.layout.value=mode;
    el.room.parentElement.hidden=true;form.querySelector('.dims').replaceChildren();
    form.querySelector('#stdInfo').textContent='Kayıtlı düzenin ölçülerini açın veya listeden başka bir düzen seçin.';
    status.textContent=current.name;ok.textContent='Ölçüleri aç';ok.disabled=false;box.showModal();return;
   }
   box.showModal();setup();
  };
  el.layout.onchange=setup;form.oninput=e=>{if(e.target!==el.layout)preview()};
  form.querySelector('[type=button]').onclick=()=>box.close();
  form.onsubmit=ev=>{
   ev.preventDefault();if(!el.layout.value)return;if(['stepGables','cornerKarga'].includes(el.layout.value)){setup();return}const z=preview();if(!z)return;
   if(R.commit(()=>{G.roofs=z.concat(G.roofs.filter(a=>a.autoBay));if(z[0].compound?.version===4)G.opt.egim=z[0].pitch},{preserveLayout:true})){
    box.close();R.select(z[0].id);R.notice('Çatı uygulandı. Ön ve yan cephelerden kontrol edin.');
   }else status.textContent=document.getElementById('roofHint')?.textContent||'Çatı uygulanamadı.';
  };
 }

 function install(){
  const R=window.RoofStudio,btn=document.getElementById('roofFromPlan');
  if(!R||!btn)return;cornerPanel(R,btn);stepPanel(R,btn);standardPanel(R,btn);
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
   const done=R.commit(()=>{try{
      const turning=G.catiYon!=='dikey';
      if(turning){
       if(G.trussOverrides?.length)throw Error('Elle taşınmış makasları önce otomatik aksa döndürün.');
       const corners=pfAnaliz().bag.filter(j=>j.tip==='kose');
       for(const j of corners)delete getNode(j.nid).koseTers;
      }
      orient();G.roofs=built;
      if(turning)RoofWorkflow.approveCompound();
    }catch(err){issue=err.message;throw err;}},{preserveLayout:true});
   if(done){panel.close();window.catiBtnGuncelle?.();R.notice('Ana alın, cumba ve veranda yerleşti. Kesim öncesi makas ve mesnetleri doğrulayın.');}
   else out.textContent=issue||'Çatı uygulanamadı. Köşe paylarını ve açıklıkların pano içinde kaldığını kontrol edin.';
  };
 }


 // Use actual endpoints for both the elevation and the control list.
 function verandaExtension(t){
  if(!t||t.layout===3||!Number.isFinite(t.step)||t.step<=0)return null;
  const centre=t.layout===4;
  const rows=frame(t,centre?5:1).filter(r=>r.extension&&(centre||r.trussKind==='head'));
  const row=rows.sort((a,b)=>b.p.x-a.p.x)[0];
  if(!row||![row.p,row.q,row.extension].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const tail=dist(row.q,row.extension),span=dist(row.p,row.q);
  if(!(tail>0&&span>0))return null;
  return {row,tail,span,centre,drop:Number.isFinite(t.drop)?t.drop:t.base-t.level};
 }
 return {verandaExtension,verandaDatum,porchHeight,syncPorch,synchronizePorches,verandaLevels,verandaAt,verandaText,centrePlan,centreRoof,centreFrames,porches,returnRoof,stepPlan,solveStep,buildStep,stepFrames,bearing,cornerPlan,solveCorner,buildCorner,cornerFrames,detect,solve,build,frame,infillEdge,under,install,valid};
});
