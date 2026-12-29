/* Work in a run's wall coordinates. The origin is the start of the counter
   at the wall, not the centre of the fridge. Dimensions are centimetres. */
(()=>{
 'use strict';
 const dot=(a,b)=>a.x*b.x+a.y*b.y, sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
 const add=(a,b,n)=>({x:a.x+b.x*n,y:a.y+b.y*n});
 const near=(a,b)=>Math.abs(a-b)<.01,round=n=>Math.round(n*1e5)/1e5;
 const pin=f=>['sink','sinkDouble'].includes(f.kind);
 const span=(f,u)=>Math.max(...CounterCut.footprint(f).map(p=>dot(sub(p,f),u)));
 const name=f=>({sink:'Evye',hob:'Ocak',sinkDouble:'Çift gözlü evye',dishwasher:'Bulaşık makinesi',fridge:'Buzdolabı',oven:'Ankastre fırın',coffeeMachine:'Kahve makinesi',kitchenIsland:'Mutfak adası'}[f.kind]||PlanLibraryCore.items[f.kind]?.label||'Ürün');
 const fail=s=>{throw Error(s)};
 const horizontal=u=>Math.abs(u.x)>.7;
 function row(c,i){
  const p=CounterEditor.params(c),r=c.runs[i],flat=p.side==='none',right=i===2||p.side==='end'&&i===1;
  const v=!i?p.v:right?{x:-p.u.x,y:-p.u.y}:p.u;
  let u=i?p.v:p.u;
  if(flat?(horizontal(u)?u.x<0:u.y<0):!i&&p.side==='end')u={x:-u.x,y:-u.y};
  const L=r.length,D=p.D,o=add(add(r,u,-L/2),v,-D/2);
  const t=f=>round(dot(sub(f,o),u)),z=f=>round(dot(sub(f,o),v));
  const world=(s,n)=>{const a=add(add(o,u,s),v,n);return Math.abs(u.x*u.y)<1e-12?{x:round(a.x),y:round(a.y)}:a};
  const items=(G.fixtures||[]).filter(f=>CounterFit.appliance(f)&&CounterFit.inside(f,c)&&
    !(f.kind==='oven'&&CounterFit.partner(f))&&
    t(f)>=span(f,u)-.001&&t(f)<=L-span(f,u)+.001&&z(f)>=span(f,v)-.001&&z(f)<=D-span(f,v)+.001).sort((a,b)=>t(a)-t(b));
  const matches=[];
  if(i||p.side!=='u')for(const f of G.fixtures||[]){
   if(f.kind!=='fridge'||!near(z(f),f.d/2)||!near(span(f,u),f.w/2))continue;
   const side=t(f)<0?-1:1,gap=round(side<0?-t(f)-f.w/2:t(f)-f.w/2-L);
   if(side<0&&!flat||gap<-.01)continue;
   // Read pre-link files once. Subsequent edits only write kitchenLink.
   const paired=f.kitchenLink?.counter===c.id&&f.kitchenLink?.run===i&&f.kitchenLink.side===side;
   if(gap>.01&&!paired)continue;
   matches.push({f,side,gap,linked:gap<=.01&&(paired?f.kitchenLink.connected!==false:f.testLink!==false)});
  }
  return {c,i,p,u,v,t,z,L,D,o,world,items,flat,horizontal:horizontal(u),multiple:matches.length>1,...matches[0]};
 }
 function model(c,focus){
  const rows=c.runs.map((_,i)=>row(c,i));
  const m=rows.find(r=>r.f&&r.f.id===focus?.id)||rows.find(r=>r.f)||rows.find(r=>r.items.some(a=>a.id===focus?.id))||rows[0];
  return {...m,rows};
 }
 function locate(f){
  if(!f)return;
  for(const c of G.counters||[]){
   if(f.id===c.id)return model(c);
   if(CounterFit.appliance(f)&&CounterFit.inside(f,c))return model(c,f);
   if(f.kind==='fridge'){const m=model(c,f);if(m.f?.id===f.id)return m}
  }
 }
 function safe(m,f){
  const a=m.t(f)-f.w/2,b=m.t(f)+f.w/2;
  const intersects=(lo,hi)=>b>lo+.001&&a<hi-.001;
  // A fast mouse move can otherwise jump across a wall without intersecting
  // it at the destination. Test the whole path on the current end.
  const dir=f.kitchenLink.side,mid=m.L/2;
  const through=(lo,hi)=>intersects(lo,hi)||(dir<0?a<hi-.001&&hi<=mid:b>lo+.001&&lo>=mid);
  const from=m.t(m.f),to=m.t(f);
  const swept=(lo,hi)=>intersects(lo,hi)||dir===m.side&&Math.min(from,to)<hi&&Math.max(from,to)>lo;
  for(const s of G.segs||[]){
   if(s.tip==='veranda')continue;
   const x=getNode(s.n1),y=getNode(s.n2);if(!x||!y)continue;
   const ax=m.t(x),bx=m.t(y),ay=m.z(x),by=m.z(y);
   if(near(ay,by)&&near(ay,-s.k/2)){
    for(const e of G.elemanlar||[])if(e.segId===s.id){
     const p=ax+(bx-ax)*e.t,q=p+Math.sign(bx-ax)*e.en;
     if(swept(Math.min(p,q),Math.max(p,q)))fail('Bu uçta buzdolabı '+(e.tip_==='pencere'?'pencerenin':'kapının')+' önüne geliyor.');
    }
   }
   if(near(ax,bx)&&Math.min(ay,by)<f.d-.001&&Math.max(ay,by)>.001&&through(ax-s.k/2,ax+s.k/2))
    fail('Buzdolabı duvarı aşıyor. Tezgâhı kısaltın veya daha dar bir en seçin.');
   if(near(ay,by)&&ay+s.k/2>.01&&ay-s.k/2<f.d-.01&&intersects(Math.min(ax,bx),Math.max(ax,bx)))fail('Buzdolabının önünde yeterli alan yok.');
  }
  for(const g of G.fixtures||[])if(g.id!==f.id&&!m.items.includes(g)&&!(g.kind==='oven'&&m.items.includes(CounterFit.partner(g)))&&!PlanLibraryCore.items[g.kind]?.underlay&&CounterFit.conflicts(f,g))fail('Bu uçta başka bir ürün var.');
  for(const c of G.counters||[])if(c.id!==m.c.id&&CounterCut.difference(CounterCut.footprint(f),[c.points]).area<f.w*f.d-.001)fail('Buzdolabı diğer tezgâha denk geliyor.');
 }
 // Fit each free interval between fixed centres. Do not shrink products to fit.
 function arrange(m,order,desired,lo,hi,fixed){
  const left=[],result=[];let cursor=lo;
  const widths=order.map(f=>span(f,m.u));
  const locked=f=>f.locked||CounterFit.partner(f)?.locked||fixed&&pin(f);
  const space=()=>fail('Bu sıra mevcut alana sığmıyor. Kilitli ürünleri ve evye konumunu kontrol edin.');
  for(let i=0;i<order.length;i++){
   const f=order[i],h=widths[i];
   left[i]=locked(f)?m.t(f):cursor+h;
   if(left[i]<cursor+h-.001)space();
   cursor=left[i]+h;
  }
  if(cursor>hi+.001)space();
  cursor=hi;
  for(let i=order.length-1;i>=0;i--){
   const f=order[i],h=widths[i],t=locked(f)?m.t(f):Math.min(cursor-h,Math.max(left[i],desired[i]));
   if(t>cursor-h+.001)space();
   result[i]={...f,...m.world(t,m.z(f))};
   cursor=t-h;
  }
  return result;
 }
 function top(m,a,b){
  if(b-a<Math.max(m.D,60)-.001)fail('Tezgâh çok kısa.');
  if(near(a,0)&&near(b,m.L))return m.c;
  if(m.flat){
   const dir=round((Math.atan2(m.u.y,m.u.x)*180/Math.PI+360)%360);
   return {...m.c,points:[m.world(a,0),m.world(b,0),m.world(b,m.D),m.world(a,m.D)],runs:[{...m.world((a+b)/2,m.D/2),angle:dir,length:round(b-a)}]};
  }
  return CounterEditor.make(m.c,{[['L','R','R2'][m.i]]:round(b)});
 }
 function propose(m,opts={}){
  if(m.c.locked||m.multiple)fail('Bu düzen için önce tezgâh kilidini veya ikinci buzdolabını kontrol edin.');
  let a=0,b=m.L,fridge;
  const f=m.f,side=opts.side??m.side,flip=!!f&&side!==m.side;
  if(f){
   const w=opts.width??f.w,connected=opts.connected??m.linked;
   if(!Number.isFinite(w)||w<1)fail('Buzdolabı enini kontrol edin.');
   if(flip&&!m.flat)fail('L veya U tezgâhın köşesine buzdolabı yerleştirilemez.');
   if(flip&&!connected)fail('Uç değiştirmek için önce buzdolabını tezgâha bağlayın.');
   const low=m.side<0?m.t(f)-f.w/2:0,high=m.side>0?m.t(f)+f.w/2:m.L;
   let center=m.t(f);
   if(connected){
    const length=opts.length??(high-low-w);
    if(!Number.isFinite(length))fail('Tezgâh boyunu kontrol edin.');
    a=side<0?high-length:low;b=side<0?high:low+length;
    center=side<0?a-w/2:b+w/2;
   }else{
    center=opts.center??(m.t(f)+side*(w-f.w)/2);
    if(side<0?center+w/2>.001:center-w/2<m.L-.001)fail('Buzdolabı tezgâhı kesiyor.');
   }
   fridge={...f,w,...m.world(center,f.d/2),kitchenLink:{counter:m.c.id,run:m.i,side,connected}};
   if(f.locked&&(!near(center,m.t(f))||w!==f.w))fail('Önce buzdolabının yer kilidini açın.');
   delete fridge.testLink;
   safe(m,fridge);
  }
  const order=m.items.slice(),desired=m.items.map(m.t);
  if(flip||opts.reverse){
   order.reverse();desired.reverse();
   for(let j=0;j<order.length;j++)desired[j]=(flip?m.L+a:m.L)-desired[j];
  }
  if(opts.swap){
   const [i,j]=opts.swap;
   if(!order[i]||!order[j]||Math.abs(i-j)!==1)fail('Sıra güncel değil. Ürünü yeniden seçin.');
   [order[i],order[j]]=[order[j],order[i]];
  }
  const rearranged=flip||opts.reverse||opts.swap;
  const updated=rearranged?arrange(m,order,desired,a,b,opts.fixed!==false):m.items.slice();
  for(const g of updated.slice()){
   if(g.kind!=='hob')continue;
   const mate=CounterFit.partner(m.items.find(v=>v.id===g.id));
   if(mate)updated.push({...mate,x:g.x,y:g.y});
  }
  const c=top(m,a,b);
  for(const g of updated)if(!CounterFit.inside(g,c))fail(name(g)+' bu boya sığmıyor. Önce ürünü taşıyın.');
  if(fridge)updated.push(fridge);
  const byId=new Map(updated.map(g=>[g.id,g]));
  const next={counters:G.counters.map(old=>old.id===c.id?c:old),fixtures:G.fixtures.map(old=>byId.get(old.id)||old)};
  CounterFit.validate(G,next);
  return {c,next,fridge};
 }
 function commit(result){
  for(const f of result.next.fixtures)if(pin(f)){
   const prev=G.fixtures.find(x=>x.id===f.id);
   if(prev&&(!near(prev.x,f.x)||!near(prev.y,f.y))&&window.FoundationUI?.allowFixture(f)===false)return false;
  }
  return Studio.edit(()=>{G.fixtures=result.next.fixtures;G.counters=result.next.counters;});
 }
 function move(m,p){
  const f=m.f,side=m.side,step=side*(m.t(p)-m.t(f));
  const attempt=d=>propose(m,m.linked?{length:m.L+d}:{center:m.t(f)+side*d});
  const shift=round(Math.round(step*4)/4);
  try{return attempt(shift)}catch{
   let lo=0,hi=Math.abs(shift),last=null;
   while(hi-lo>.015){const mid=(lo+hi)/2;try{last=attempt(Math.sign(shift)*mid);lo=mid}catch{hi=mid}}
   if(!last)return null;
   const snapped=Math.sign(shift)*Math.floor((lo+.015)*4)/4;
   try{return attempt(snapped)}catch{return last}
  }
 }
 // Preserve attachment on shape changes. A former return becomes run 0
 // after straightening. Unrelated runs must never inherit its link.
 function resize(c,next){
  const m=model(c),f=m.f;
  if(!f||m.multiple)return;
  const matched=next.runs.map((_,i)=>row(next,i)).find(r=>Math.abs(dot(r.u,m.u))>.999&&Math.abs(r.z(f)-f.d/2)<.01);
  if(!matched){if(f.kitchenLink?.counter===c.id)delete f.kitchenLink;return}
  const side=matched.t(f)<matched.L/2?-1:1;
  if(!matched.flat&&side<0)fail('Buzdolabı dönüşe denk geliyor. Önce karşı uca alın.');
  const t=side<0?-f.w/2:matched.L+f.w/2;
  const fridge={...f,...(m.linked?matched.world(t,f.d/2):{}),kitchenLink:{counter:next.id,run:matched.i,side,connected:m.linked}};
  if(!m.linked&&(side<0?matched.t(f)>t+.001:matched.t(f)<t-.001))fail('Tezgâh buzdolabına denk geliyor.');
  if(f.locked&&Math.hypot(fridge.x-f.x,fridge.y-f.y)>.001)fail('Önce buzdolabının yer kilidini açın.');
  if(m.linked)safe({...matched,f,side},fridge);
  Object.assign(f,fridge);
 }
 // The front faces the room, even on a reversed or mirrored return.
 const front=CounterFit.front;
 function addOven(hob){
  const pos=front(hob);
  if(!pos)fail('Fırın kapağı için kesintisiz bir ön yüz gerekiyor. Ocağı köşeden uzaklaştırın.');
  if(CounterFit.partner(hob))fail('Ocağın altında zaten fırın var.');
  const [w,d]=PlanLibraryCore.items.oven.sizes[0];
  const f={id:'fixture-'+crypto.randomUUID(),kind:'oven',x:hob.x,y:hob.y,w,d,angle:pos.angle,mirror:false,locked:false};
  if(!CounterFit.stack(f,hob)||!CounterFit.under(f))fail('Bu ocağın altında 60 × 60 cm fırın için yer yok.');
  CounterFit.validate(G,{counters:G.counters,fixtures:[...G.fixtures,f]});
  if(!Studio.edit(()=>G.fixtures.push(f)))fail('Fırın eklenemedi. Yerleşimi kontrol edin.');
  return f;
 }
 window.KitchenLayout={front,addOven,model,locate,propose,commit,move,name,pin,resize};
})();
