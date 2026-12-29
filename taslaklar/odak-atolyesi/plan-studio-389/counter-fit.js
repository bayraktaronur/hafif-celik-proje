/* All lengths in cm. Use the same worktop geometry for preview and edits.
   Bind by geometry, so old projects need no new link fields or migration. */
(()=>{
 'use strict';
 const eps=1e-6, rad=Math.PI/180;
 const sub=(p,q)=>({x:p.x-q.x,y:p.y-q.y}),dot=(p,u)=>p.x*u.x+p.y*u.y;
 const axis=a=>({x:Math.cos(a*rad),y:Math.sin(a*rad)}),normal=u=>({x:-u.y,y:u.x});
 const at=(r,u,t)=>({x:r.x+t*u.x,y:r.y+t*u.y});
 const shape=f=>window.PlanLibraryCore?.items[f.kind];
 function builtIn(f){
  if(['sink','sinkDouble','hob'].includes(f.kind))return true;
  const item=shape(f);
  return !!item?.paths&&item.category==='kitchen'&&/^(Evye|Ocak) · /.test(item.label);
 }
 const appliance=f=>builtIn(f)||['dishwasher','oven','coffeeMachine'].includes(f.kind);
 const relevant=f=>appliance(f)||['fridge','kitchenIsland'].includes(f.kind);
 const message='Ürün tezgâha sığmıyor. Tezgâhta boş bir yer seçin veya ölçüyü değiştirin.';
 const footprint=f=>CounterCut.footprint({...f,angle:f.angle||0});
 const inside=(f,c)=>CounterCut.difference(footprint(f),[c.points]).area<eps;
 const overlap=(f,c)=>CounterCut.difference(footprint(f),[c.points]).area<f.w*f.d-eps;
 function surfaces(state){
  return [...(state.counters||[]),...(state.fixtures||[]).filter(f=>f.kind==='kitchenIsland').map(f=>({
   id:f.id,points:footprint(f),runs:[{x:f.x,y:f.y,length:f.w,angle:f.angle||0}],depth:f.d
  }))];
 }
 // Separating axes of the two rectangular footprints. A shared edge is allowed.
 function half(f,u){
  const a=axis(f.angle||0);
  return (Math.abs(dot(a,u))*f.w+Math.abs(dot(normal(a),u))*f.d)/2;
 }
 // Match the standard oven and hob only when concentric and aligned.
 // The full footprint is still used for the worktop and every other obstacle.
 function stack(f,g){
  const [oven,hob]=f.kind==='oven'?[f,g]:[g,f];
  return oven.kind==='oven'&&hob.kind==='hob'&&Math.abs(oven.w-hob.w)<eps&&oven.d>=hob.d&&
   Math.hypot(oven.x-hob.x,oven.y-hob.y)<eps&&Math.abs(Math.sin(((oven.angle||0)-(hob.angle||0))*rad))<eps;
 }
 function partner(f,state=G){
  if(!f||!['hob','oven'].includes(f.kind))return;
  return (state.fixtures||[]).find(g=>stack(f,g));
 }
 function under(f,state=G){
  return f.kind==='oven'&&surfaces(state).some(c=>inside(f,c));
 }
 // A footprint in a blind corner can fit from above but have no usable front.
 function exposed(f,c){
  const wall=c.depth?null:CounterEditor.params(c);
  const D=c.depth??wall.D;
  for(const [i,r] of c.runs.entries()){
   const u=axis(r.angle),v=!wall?normal(u):!i?wall.v:i===2||wall.side==='end'?{x:-wall.u.x,y:-wall.u.y}:wall.u;
   const hw=half(f,u),offset=sub(f,r),t=dot(offset,u)+r.length/2;
   const lo=i||['start','u'].includes(wall?.side)?D:0;
   const hi=r.length-(!i&&['end','u'].includes(wall?.side)?D:0);
   if(t-hw<lo-.001||t+hw>hi+.001||Math.abs(dot(offset,v))+half(f,v)>D/2+.001)continue;
   return {angle:(Math.atan2(-v.x,v.y)*180/Math.PI+360)%360,depth:D/2-dot(offset,v),width:2*hw,index:i};
  }
 }
 function front(f,state=G){
  for(const c of surfaces(state))if(inside(f,c)){
   const m=exposed(f,c);if(m)return m;
  }
 }
 function conflicts(f,g){
  const a=axis(f.angle||0),b=axis(g.angle||0),delta=sub(f,g);
  return [a,normal(a),b,normal(b)].every(u=>Math.abs(dot(delta,u))<half(f,u)+half(g,u)-eps);
 }
 const obstacles=(state,f)=>(state.fixtures||[]).filter(g=>(!f.id||g.id!==f.id)&&(g.kind==='fridge'||appliance(g)));
 // Each run has its own local coordinate system, including the two returns
 // of a U. Clip the whole rotated rectangle, then check the actual polygon.
 function project(f,p,c,blocks,draft){
  let best=null;
  const depth=c.depth??CounterEditor.params(c).D;
  for(const r of c.runs){
   const u=axis(r.angle),v=normal(u);
   // A mirrored return has the same run angle but the opposite wall face.
   const wall=c.depth?null:CounterEditor.params(c);
   const inward=wall&&(r===c.runs[0]?wall.v:(r===c.runs[2]||wall.side==='end'?{x:-wall.u.x,y:-wall.u.y}:wall.u));
   const turn=inward&&dot(inward,v)<0?180:0;
   const angle=draft?(r.angle+turn+(f.angle||0)+360)%360:f.angle||0;
   const box={...f,angle},hw=half(box,u),hd=half(box,v);
   const end=r.length/2-hw;
   if(end < -eps||hd>depth/2+eps)continue;
   const t=dot(sub(p,r),u),choices=[Math.max(-end,Math.min(end,t)),-end,end];
   if(f.kind==='oven'&&wall)for(const vertex of c.points){
    const d=dot(sub(vertex,r),u);choices.push(d+hw,d-hw);
   }
   for(const g of blocks){
    const along=dot(sub(g,r),u),span=hw+half(g,u);
    if(stack({...box,...at(r,u,along)},g))choices.push(along);
    if(Math.abs(dot(sub(g,r),v))<hd+half(g,v)-eps)choices.push(along-span,along+span);
   }
   for(const s of choices){
    if(Math.abs(s)>end+eps)continue;
    const q=at(r,u,s),distance=Math.hypot(q.x-p.x,q.y-p.y);
    if(best&&distance>=best.distance-eps)continue;
    const item={...box,...q};
    if(f.kind==='oven'&&!exposed(item,c))continue;
    if(blocks.some(g=>conflicts(item,g)&&!stack(item,g))||!inside(item,c))continue;
    best={point:{...q,angle},distance};
   }
  }
  return best;
 }
 function resolve(f,p,{draft=false,copy=false}={}){
  if(!appliance(f))return p;
  const tops=surfaces(G),candidate={...f,...p};
  const attached=!draft&&tops.filter(c=>inside(f,c));
  if(!builtIn(f)&&!attached.length&&!tops.some(c=>overlap(candidate,c)))return p;
  const mate=!draft&&!copy&&f.kind==='hob'&&partner(f);
  if(mate?.locked)return {blocked:'Önce tezgâh altındaki fırının yer kilidini açın.'};
  const blocks=obstacles(G,copy?{}:f).filter(g=>g!==mate);
  const unit=mate?{...mate,angle:f.angle}:f;
  let best=null;
  for(const c of tops){
   const old=!draft&&!copy&&attached.includes(c);
   if(!old&&!overlap(candidate,c))continue;
   const fit=project(unit,p,c,blocks,draft);
   if(fit&&(!best||fit.distance<best.distance))best=fit;
  }
  if(best)return best.point;
  return {blocked:tops.length?message:'Önce bir mutfak tezgâhı veya ada yerleştirin.'};
 }
 function checkCounter(c,next){
  for(const f of G.fixtures||[])if(appliance(f)&&!inside(f,next)&&(inside(f,c)||overlap(f,next)&&!overlap(f,c))){
   const name=shape(f)?.label||'Ürün';
   throw Error(name+' tezgâhtan taşar. Önce ürünü kalacak bölüme taşıyın veya ölçüyü değiştirin.');
  }
 }
 // The transaction guard also covers resize/rotation, counter removal and
 // moving a fridge cutout beneath a mounted fixture. Ignore legacy errors on
 // unrelated edits, including projects opened for inspection.
 function validate(before,after){
  const old=(before.fixtures||[]).filter(relevant),now=(after.fixtures||[]).filter(relevant);
  if(!now.some(appliance))return;
  const key=f=>[f.id,f.kind,f.x,f.y,f.w,f.d,f.angle||0].join('|');
  if(JSON.stringify(before.counters)===JSON.stringify(after.counters)&&
     old.length===now.length&&old.every((f,i)=>key(f)===key(now[i])))return;
  const prev=surfaces(before),next=surfaces(after);
  for(const f of now.filter(appliance)){
   const prior=old.find(g=>g.id===f.id&&g.kind===f.kind);
   const changed=!prior||key(prior)!==key(f);
   const mounted=prior&&prev.some(c=>inside(prior,c));
   const supported=next.some(c=>inside(f,c));
   if(!supported){
    const partial=next.some(c=>overlap(f,c)&&(changed||!prev.some(o=>o.id===c.id&&JSON.stringify(o.points)===JSON.stringify(c.points))));
    if(mounted||partial||changed&&builtIn(f))throw Error(message);
    continue;
   }
   if(f.kind==='oven'&&!front(f,after)&&(changed||!mounted||front(prior,before)))
    throw Error('Fırın kapağı için kesintisiz bir ön yüz gerekiyor. Köşeden uzaklaşın.');
   for(const g of obstacles(after,f)){
    if(!conflicts(f,g)||stack(f,g))continue;
    const was=old.find(h=>h.id===g.id);
    if(!changed&&was&&key(was)===key(g)&&mounted)continue;
    throw Error('Bu konumda başka bir mutfak ürünü var. Tezgâhta boş bir yer seçin.');
   }
  }
 }
 window.CounterFit={front,stack,partner,under,appliance,inside,resolve,checkCounter,validate,conflicts};
})();
