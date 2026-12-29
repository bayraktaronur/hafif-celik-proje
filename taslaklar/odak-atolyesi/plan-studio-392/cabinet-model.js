// One centimetre model for the plan, inside elevations and furnished views.
// Only preferences are saved. Wall openings, bays and solids follow the plan.
(()=>{
 'use strict';
 const defaults={lower:true,upper:true,bottom:140,height:72,depth:32,width:60,base:'#69877e',wall:'#d9b995',top:'#f3eee5'};
 const close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.01;
 const ranges={bottom:[105,210],height:[30,110],depth:[20,45],width:[30,90]};
 const round=n=>Math.round(n*10000)/10000;
 const choices={
  face:{plain:'Düz',frame:'Çerçeveli',rib:'Çıtalı'},
  pull:{bar:'Çubuk',knob:'Düğme',line:'Gizli profil',none:'Kulpsuz'},
  finish:{custom:'Özel',oak:'Meşe',walnut:'Ceviz',sage:'Adaçayı',snow:'Kırık beyaz',slate:'Antrasit',stone:'Kuvars'},
  hood:{none:'Yok',chimney:'Davlumbaz',slim:'Aspiratör'},
  mechanism:{blind:'Kör köşe',carousel:'Döner raf',basket:'Çekilir sepet'}
 };
 const swatches={oak:'#d9b995',walnut:'#966747',sage:'#69877e',snow:'#f3eee5',slate:'#48555c',stone:'#d0cec8'};
 const safe=(list,value,fallback)=>Object.hasOwn(list,value)?value:fallback;
 function sizes(p,key,l,h){
  const span=h-l,n=Math.max(1,Math.ceil((span-.001)/p.width));
  const stored=p.widths[key];
  if(Array.isArray(stored)&&stored.length&&stored.every(x=>Number.isFinite(x)&&x>0)&&
     Math.abs(stored.reduce((a,b)=>a+b,0)-span)<.005)return stored;
  const at=j=>j===0?l:j===n?h:Math.round((l+span*j/n)*100)/100;
  return Array.from({length:n},(_,j)=>round(at(j+1)-at(j)));
 }
 function resize(slot,width){
  const group=slot.group;
  if(!group||!Number.isFinite(width)||width<17||width>group.h-group.l+.001)throw Error('Bu bölümde kullanılabilir eni kontrol edin.');
  const values=group.values.slice(),j=slot.pos;
  if(values.length===1)return width<values[0]-.01?[width,round(values[0]-width)]:values;
  const k=j===values.length-1?j-1:j+1;
  const rest=round(values[j]+values[k]-width);
  if(rest<.01)throw Error('Bu iki modülün toplamı '+round(values[j]+values[k]).toLocaleString('tr-TR')+' cm. Önce komşu modülü düzenleyin.');
  values[j]=width;values[k]=rest;
  return values;
 }
 function towerRequest(r,slot,type,width){
  if(!['pantry','tower'].includes(type))throw Error('Dolap tipini seçin.');
  const group=slot.group;
  const w=type==='tower'?60:width;
  if(!Number.isFinite(w)||w<30||w>120||r.D<55)throw Error('Boy dolabı için 30–120 cm en ve en az 55 cm derinlik gerekli.');
  const left=slot.tall?slot.l:Math.max(group.l,Math.min(group.h-w,slot.l+(slot.h-slot.l-w)/2));
  const l=slot.tall&&slot.h>=r.L-.01?r.L-w:left;
  if(!slot.tall&&group.h-group.l<w-.001)throw Error('Bu aralıkta '+w+' cm boş yer yok.');
  return {type,w,side:l+w/2>r.L/2?'end':'start',gap:round(l+w/2>r.L/2?r.L-l-w:l)};
 }
 function towerPolys(c){
  if(!c.cabinets?.towers||!Object.keys(c.cabinets.towers).length)return [];
  return model(c).rows.flatMap(r=>r.slots.filter(s=>s.tall).map(s=>[r.world(s.l,0),r.world(s.h,0),r.world(s.h,r.D),r.world(s.l,r.D)]));
 }
 const tint=(c,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
 function settings(c){
  const s=c.cabinets||{},p={...defaults};
  for(const key of ['base','wall','top'])if(/^#[a-f0-9]{6}$/i.test(s[key]))p[key]=s[key];
  for(const [key,[a,b]] of Object.entries(ranges))if(Number.isFinite(s[key]))p[key]=Math.max(a,Math.min(b,s[key]));
  for(const key of ['lower','upper'])p[key]=s[key]!==false;
  for(const k of ['styles','details','widths','hoods','corners','towers'])p[k]=s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k])?s[k]:{};
  p.face=safe(choices.face,s.face,'plain');
  p.pull=safe(choices.pull,s.pull,'bar');
  return p;
 }
 function openings(row){
  const result=[];
  for(const seg of G.segs||[]){
   const p=getNode(seg.n1),q=getNode(seg.n2);
   if(!p||!q||[p,q].some(n=>Math.abs(row.z(n)+(seg.k||10)/2)>.55))continue;
   for(const el of G.elemanlar||[]){
    if(el.segId!==seg.id||!(el.en>0))continue;
    const dx=row.t(q)-row.t(p),a=row.t(p)+el.t*dx,b=a+Math.sign(dx)*el.en;
    const l=Math.min(a,b),h=Math.max(a,b);
    if(l>=row.L||h<=0)continue;
    const door=el.tip_==='kapi',z=door?0:PanelProduction.sill(el);
    result.push({l,h,z,top:z+Number(el.yuk),door});
   }
  }
  return result;
 }
 // Look towards the wall from the room. Left and right reverse on opposing walls.
 function orient(r,rows){
  const rev=r.u.x*r.v.y-r.u.y*r.v.x<0;
  const t=p=>rev?r.L-r.t(p):r.t(p),world=(x,y)=>r.world(rev?r.L-x:x,y);
  const corner=x=>rows.some(s=>s!==r&&[0,s.L].some(k=>close(s.world(k,0),world(x,0))));
  const row={...r,t,world,rev,left:corner(0),right:corner(r.L),boxes:[],slots:[],alerts:[]};
  row.windows=openings(row);
  row.devices=r.items.filter(f=>{
   const face=CounterFit.front(f);
   if(face)return face.index===r.i;
   // A blind-corner appliance can be contained by both runs.
   const angle=(f.angle||0)*Math.PI/180;
   const score=s=>Math.abs(s.u.x*Math.cos(angle)+s.u.y*Math.sin(angle));
   return rows.filter(s=>s.items.includes(f)).sort((a,b)=>score(b)-score(a))[0]===r;
  }).map(f=>{
   const a=CounterCut.footprint(f);
   return {f,l:Math.min(...a.map(t)),h:Math.max(...a.map(t)),back:Math.min(...a.map(r.z)),front:Math.max(...a.map(r.z))};
  }).sort((a,b)=>a.l-b.l);
  return row;
 }
 function spans(a,b,blocks,fn){
  let cursor=a;
  for(const item of blocks.slice().sort((v,w)=>v.l-w.l)){
   if(item.l>cursor)fn(cursor,Math.min(item.l,b));
   cursor=Math.max(cursor,item.h);
   if(cursor>=b)return;
  }
  if(b>cursor)fn(cursor,b);
 }
 // Slice the same clipped polygon that supplies the plan area. Slabs
 // between successive vertices are convex, even with several angled cuts.
 function cutTop(r,left,right,holes,color){
  const poly=[{x:left,y:0},{x:right,y:0},{x:right,y:r.D},{x:left,y:r.D}];
  const {edges}=CounterCut.difference(poly,holes);
  const xs=[...new Set(edges.flatMap(e=>[e.a.x,e.b.x]))].sort((a,b)=>a-b);
  const at=(e,x)=>e.a.y+(e.b.y-e.a.y)*(x-e.a.x)/(e.b.x-e.a.x);
  for(let j=1;j<xs.length;j++){
   const l=xs[j-1],h=xs[j],mid=(l+h)/2;
   if(h-l<1e-6)continue;
   const spans=edges.filter(({a,b})=>(a.x-mid)*(b.x-mid)<0).sort((a,b)=>at(a,mid)-at(b,mid));
   for(let k=1;k<spans.length;k+=2){
    const a=spans[k-1],b=spans[k];
    const outline=[[l,at(a,l)],[h,at(a,h)],[h,at(b,h)],[l,at(b,l)]];
    r.boxes.push({l,h,y:at(a,mid),d:at(b,mid),z:83,end:86,outline,color,id:r.c.id});
   }
  }
 }
 function populate(r,p){
  const {D,L,i,boxes,slots}=r;
  const shade='#485957',steel='#cbd2d2',dark='#20363b',black='#142632';
  const wallH=Number(G.opt.h)||250;
  const bottom=p.bottom,top=Math.min(bottom+p.height,wallH),ud=Math.min(D-1,p.depth);
  const a=r.left?D:0,b=L-(r.right?D:0),ua=r.left?ud:0,ub=L-(r.right?ud:0);
  const box=(l,h,y,d,z,end,color,id=r.c.id,slot=null,context=false)=>{
   if(h-l>.001&&d-y>.001&&end-z>.001)boxes.push({l,h,y,d,z,end,color,id,slot,context});
  };
  // Openings are only drawn in the isolated kitchen. Main 3D owns its joinery.
  r.from=0;r.to=L;r.height=wallH;
  for(const w of r.windows){
   const l=Math.max(0,w.l),h=Math.min(L,w.h),z=w.z,t=w.top;
   const frame=(a,b,c,d,y,color)=>box(a,b,-3,y,c,d,color,r.c.id,null,true);
   frame(l,h,z,t,-1,w.door?'#cab195':'#bbd3d9');
   for(const x of [l,h-4,...(!w.door&&h-l>=95?[(l+h)/2-1.5]:[])])frame(x,x+4,z,t,0,'#fafaf9');
   for(const x of [z,t-4])frame(l,h,x,x+4,0,'#fafaf9');
   if(!w.door)frame(l,h,z-2,z,3,'#ebe8df');
   if(z<86)r.alerts.push(w.door?'Tezgâh kapı açıklığında.':'Pencere altı tezgâhtan alçak.');
  }
  if(p.upper&&(top<bottom+p.height||ud<p.depth))r.alerts.push('Üst dolap ölçüsü alana göre sınırlandı.');
  const lowerBlocks=r.devices.filter(e=>e.f.kind!=='coffeeMachine').map(e=>({...e}));
  // Allow space on either side of a bowl without moving the sink centre.
  for(const [j,e] of lowerBlocks.entries())if(e.f.kind.startsWith('sink')){
   const extra=Math.max(2,(60-(e.h-e.l))/2);
   const lo=lowerBlocks[j-1]?.h??a,hi=lowerBlocks[j+1]?.l??b;
   e.l=Math.min(e.l,Math.max(lo,e.l-extra));
   e.h=Math.max(e.h,Math.min(hi,e.h+extra));
   if(e.l-lo<17&&e.l>lo)e.l=lo;
   if(hi-e.h<17&&hi>e.h)e.h=hi;
  }
  for(const hob of r.devices.filter(e=>e.f.kind==='hob'))for(const w of r.windows)if(!w.door){
   const overlap=Math.min(hob.h,w.h)-Math.max(hob.l,w.l);
   if(overlap>.01)r.alerts.push('Ocağın '+Number(overlap.toFixed(2)).toLocaleString('tr-TR')+' cm’lik kısmı pencere önünde.');
  }
  const upperBlocks=[...r.windows.filter(w=>w.z<top&&w.top>bottom),...r.devices.filter(e=>e.f.kind==='hob')];
  const bounds=(x,y)=>[Math.max(0,x),Math.min(L,y)];
  const [cl,ch]=bounds(i?a:0,i?b:L);
  const fridges=(G.fixtures||[]).filter(f=>f.kind==='fridge'&&f!==r.f);
  const cuts=[],holes=[];
  for(const f of fridges){
   const pts=CounterCut.footprint(f),t=pts.map(r.t),z=pts.map(r.z);
   const l=Math.min(...t),h=Math.max(...t);
   if(h<cl+.001||l>ch-.001||Math.min(...z)>D-.001||Math.max(...z)<.001)continue;
   const hole=t.map((x,k)=>({x,y:z[k]}));
   const poly=[{x:cl,y:0},{x:ch,y:0},{x:ch,y:D},{x:cl,y:D}];
   if(CounterCut.difference(poly,[hole]).area>=(ch-cl)*D-.001)continue;
   r.alerts.push('Buzdolabı tezgâhla çakışıyor. Yerleşimi kontrol edin.');
   holes.push(hole);cuts.push({l,h});upperBlocks.push({l,h});lowerBlocks.push({l,h,f});
  }
  // Free-standing tall units replace the counter at their exact footprints.
  // A later plan edit may block a unit. Keep its setting, never cover a device.
  const tall=[];
  r.blocked=[];
  const overlaps=(a,b)=>Math.min(a.h,b.h)-Math.max(a.l,b.l)>.001;
  for(const [key,v] of Object.entries(p.towers)){
   if(!key.startsWith(i+'-t-')||!v||!Number.isFinite(v.gap)||!Number.isFinite(v.w))continue;
   const width=v.type==='tower'?60:v.w;
   const l=v.side==='end'?L-v.gap-width:v.gap,h=l+width,t={l,h,key,type:v.type};
   if(l<a-.001||h>b+.001||width<30||width>120||D<55||[...lowerBlocks,...r.devices,...r.windows,...tall].some(s=>overlaps(t,s))){
    r.blocked.push(key);r.alerts.push('Boy dolabına yer kalmadı. Düzeni kontrol edin.');continue;
   }
   tall.push(t);holes.push([{x:l,y:0},{x:h,y:0},{x:h,y:D},{x:l,y:D}]);
   cuts.push(t);lowerBlocks.push({...t,f:{kind:'tall'}});upperBlocks.push(t);
  }
  r.hoods=[];
  for(const [j,hob] of r.devices.filter(s=>s.f.kind==='hob').entries()){
   const key=i+'-h-'+j,style=safe(choices.hood,p.hoods[key],'none'),{l,h}=hob;
   const blocked=r.windows.some(w=>w.top>150&&w.z<(style==='slim'?164:wallH)&&overlaps(hob,w))||l<a-.001||h>b+.001;
   r.hoods.push({l,h,key,style,blocked,hobId:hob.f.id});
   if(style==='none')continue;
   if(blocked){r.alerts.push('Ocak üstü açık kalmalı. Önce ocağı pencere veya köşeden uzaklaştırın.');continue}
   const x=(l+h)/2;
   if(style==='chimney'){
    box(x-12,x+12,1,22,164,wallH,steel);
    for(let n=0;n<9;n++)box(l+n*1.7,h-n*1.7,0,Math.min(D,45)-n*2,156+n,157+n,steel);
   }else box(l,h,0,Math.min(36,D),155,164,p.wall);
   const d=Math.min(D,style==='slim'?36:46);
   box(l,h,0,d,151,156,shade);box(l+.5,h-.5,d,d+.8,152,155,black);
   for(const dx of [-4,0,4])box(x+dx,x+dx+1,d+.8,d+1,153,154,steel);
  }
  // One shared corner volume belongs to the main wall. The selected hardware
  // can be inspected from above in the kitchen-only cutaway.
  function corner(l,h,key){
   if(h-l<D-.001)return;
   const mech=safe(choices.mechanism,p.corners[key],'blind');
   const unit={key,l,h,mech},x=(l+h)/2,mid=D/2;
   r.corners.push(unit);
   const piece=(a,b,y,d,z,t,c)=>box(a,b,y,d,z,t,c,r.c.id,unit);
   if(mech==='blind'){piece(l,h,0,D-.5,10,83,p.base);return}
   piece(l,h,0,1,10,83,p.base);
   piece(l,h,1,D-1,10,12,p.base);
   for(const z of [22,53]){
    if(mech==='carousel'){
     const circle=Array.from({length:32},(_,j)=>[x+(mid-3)*Math.cos(j*Math.PI/16),mid+(mid-3)*Math.sin(j*Math.PI/16)]);
     boxes.push({l:l+3,h:h-3,y:3,d:D-3,z,end:z+2,color:steel,id:r.c.id,outline:circle,slot:unit});
    }else{
     piece(l+3,h-3,3,D-3,z,z+2,steel);
     for(const u of [l+3,h-4])piece(u,u+1,3,D-3,z+2,z+11,shade);
     for(const t of [z+3,z+7,z+10])piece(l+3,h-3,D-4,D-3,t,t+1,steel);
    }
   }
   if(mech==='carousel')piece(x-1,x+1,mid-1,mid+1,12,82,shade);
   else for(const u of [l+1,h-2])piece(u,u+1,1,D-2,12,83,shade);
  }
  r.corners=[];
  if(holes.length)cutTop(r,cl,ch,holes,p.top);
  else box(cl,ch,0,D,83,86,p.top);
  spans(cl,ch,cuts,(lo,hi)=>{
   if(!p.lower)return;
   box(lo,hi,1,D-6,0,10,shade);
   if(!i&&a)corner(lo,Math.min(hi,a),'0-left');
   if(!i&&b<L)corner(Math.max(lo,b),hi,'0-right');
  });
  const indexes=[0,0],groups=[0,0];
  function module(l,h,upper,extra={}){
   const z=upper?bottom:10,end=extra.tall?Math.min(wallH,Math.max(200,bottom+p.height)):upper?top:83,d=upper?ud:D-1;
   const color=upper?p.wall:p.base,w=h-l,x=(h+l)/2;
   if(w<.02||end-z<1)return;
   const key=extra.key||i+'-'+(upper?'u':'b')+'-'+indexes[+upper]++;
   const allowed=upper?['door','shelf']:extra.sink||extra.tall?['door']:['door','drawer','shelf'];
   const style=w<17?'fill':allowed.includes(p.styles[key])?p.styles[key]:'door';
   const options=p.details[key]||{};
   const drawers=[1,2,3,4,5].includes(options.drawers)?options.drawers:3;
   const doors=[1,2].includes(options.doors)?options.doors:w>50?2:1;
   const slot={l,h,d,z,end,upper,key,style,sink:false,allowed,doors,drawers,...extra};
   slots.push(slot);
   const part=(x1,x2,y1,y2,z1,z2,c)=>box(x1,x2,y1,y2,z1,z2,c,r.c.id,slot);
   if(style==='shelf'){
    part(l,h,0,1,z,end,'#917b62');
    for(const u of [l,h-1.7])part(u,u+1.7,1,d,z,end,color);
    for(const m of [z,(z+end)/2-.9,end-1.8])part(l,h,1,d,m,m+1.8,color);
    return;
   }
   if(style==='fill'){part(l,h,0,d,z,end,color);return}
   part(l,h,0,d-2.4,z,end,color);
   part(l+.05,h-.05,d-2.4,d-2,z+.05,end-.05,'#3f4d49');
   const trim=tint(color,.81);
   function panel(a,b,lo,hi,j,drawer=false){
    const y=(a+b)/2;
    part(a+.3,b-.3,d-2,d,lo+.28,hi-.28,color);
    if(p.face==='frame'){
     for(const k of [a+2.3,b-2.9])part(k,k+.6,d,d+.23,lo+2.4,hi-2.4,trim);
     for(const k of [lo+2.4,hi-3])part(a+2.3,b-2.3,d,d+.24,k,k+.6,trim);
    }else if(p.face==='rib'){
     for(let k=a+2;k<b-1;k+=3)part(k,k+.42,d,d+.2,lo+.55,hi-.55,trim);
    }
    const u=j===0?b-3.8:a+3.8,t=upper||lo>=135?lo+5:hi-5;
    if(p.pull==='line'){
     const z=upper||lo>=135?lo+.4:hi-1.7;
     part(a+.4,b-.4,d+.22,d+.52,z,z+1.3,dark);
    }else if(p.pull==='knob'){
     const k=drawer?y:u;
     part(k-1.3,k+1.3,d+.2,d+2,t-1.3,t+1.3,dark);
    }else if(p.pull==='bar'){
     if(drawer)part(y-6,y+6,d+.2,d+1.6,t,t+1,dark);
     else part(u-.55,u+.55,d+.2,d+1.6,Math.min(t,t+(upper||lo>=135?11:-11)),Math.max(t,t+(upper||lo>=135?11:-11)),dark);
    }
   }
   const leaves=(lo,hi)=>{for(let j=0;j<doors;j++)panel(l+w*j/doors,l+w*(j+1)/doors,lo,hi,j)};
   if(extra.tall){
    part(l,h,1,D-6,0,10,shade);
    if(extra.type==='tower'){
     leaves(10,80);leaves(140,end);
     part(l+.3,h-.3,d-2,d,80,140,'#34454b');
     part(l+2,h-2,d,d+.5,83,128,black);
     part(l+.3,h-.3,d,d+1,129,140,steel);
     part(l+5,h-5,d+.5,d+3,123,125,steel);
     for(const k of [l+7,h-7])part(k-2,k+2,d+1,d+2,132,136,dark);
     part(x-5,x+5,d+1,d+1.5,132,136,black);
    }else {leaves(z,140);leaves(140,end)}
   }else if(style==='drawer'){
    for(let j=0;j<drawers;j++)panel(l,h,z+j*(end-z)/drawers,z+(j+1)*(end-z)/drawers,0,true);
   }else leaves(z,end);
  }
  function group(l,h,upper,protectedBay=false){
   if(h-l<.02)return;
   const key=i+'-'+(upper?'u':'b')+'-'+groups[+upper]++;
   const values=sizes(p,key,l,h),group={l,h,key,values};
   let x=l;
   for(const [pos,w] of values.entries()){
    const next=pos===values.length-1?h:x+w;
    module(x,next,upper,{pos,group,protectedBay});x=next;
   }
  }
  if(p.upper&&top>bottom){
   spans(ua,ub,upperBlocks,(x,y)=>group(x,y,true));
   r.upperBlocks=upperBlocks;
  }
  if(p.lower){
   spans(a,b,lowerBlocks,(x,y)=>group(x,y,false));
   for(const {l,h,f} of lowerBlocks){
    if(f.kind==='fridge'||f.kind==='tall')continue;
    if(l<a-.01||h>b+.01){r.alerts.push('Köşedeki cihazın önünü kontrol edin.');continue}
    if(f.kind==='hob'&&!CounterFit.partner(f))group(l,h,false,true);
    if(f.kind==='sink'||f.kind==='sinkDouble')module(l,h,false,{sink:true});
   }
  }
  for(const t of tall)module(t.l,t.h,false,{...t,tall:true});
  if(r.f){
   const f=r.f,x=r.t(f),l=x-f.w/2,h=x+f.w/2,d=f.d;
   r.from=Math.min(0,l);r.to=Math.max(L,h);
   box(l,h,0,d-3,0,185,'#909e9e',f.id);
   for(const [z,t] of [[2,58],[59,185]])box(l+.4,h-.4,d-3,d-1.5,z,t,steel,f.id);
   for(const [z,t] of [[28,54],[64,122]])box(h-6,h-4,d-1.5,d,z,t,shade,f.id);
  }
  for(const {f,l,h,back,front} of r.devices){
   const x=(l+h)/2,y=(back+front)/2;
   const oven=f.kind==='oven'?f:CounterFit.partner(f);
   if(oven){
    const s=CounterCut.footprint(oven).map(r.t),a=Math.min(...s),b=Math.max(...s);
    const face=D-3;
    box(a,b,2,face,14,81,'#36484c',oven.id);
    box(a+2,b-2,face,face+.5,18,64,black,oven.id);
    box(a,b,face,face+1,68,81,steel,oven.id);
    box(a+6,b-6,face+.5,face+3,59,61,steel,oven.id);
    for(const k of [a+8,b-8])box(k-2,k+2,face+1,face+2,72,76,dark,oven.id);
    box(x-6,x+6,face+1,face+1.5,72,76,black,oven.id);
    box(a,b,2,D-1,10,14,shade);box(a,b,2,D-1,81,83,shade);
   }
   if(f.kind==='hob'){
    box(l,h,back,front,86,88,black,f.id);
    for(const k of [.25,.75])for(const j of [.26,.74]){
     const a=l+k*(h-l),b=back+j*(front-back);
     box(a-6,a+6,b-6,b+6,88,89,'#657074',f.id);
     box(a-5,a+5,b-5,b+5,89,89.3,dark,f.id);
    }
   }
   if(f.kind==='dishwasher'){
    box(l,h,1,D-1.5,10,83,steel,f.id);
    box(l+1,h-1,D-1.5,D-.5,73,82,shade,f.id);
    box(x-9,x+9,D-.5,D,75,77,black,f.id);
   }
   if(f.kind==='sink'||f.kind==='sinkDouble'){
    box(l,h,back,front,86,87,steel,f.id);
    box(l+3,h-3,back+4,front-3,87,87.3,'#73919b',f.id);
    if(f.kind==='sinkDouble')box(x-1,x+1,back+4,front-3,87.3,87.6,steel,f.id);
    box(x-1.6,x+1.6,back,back+3,87,114,shade,f.id);
    box(x-1.6,x+1.6,back,y,112,115,shade,f.id);
    box(x-1.6,x+1.6,y-3,y,108,112,shade,f.id);
    box(x-4,x+4,back,back+3,87,90,shade,f.id);
   }
   if(f.kind==='coffeeMachine'){
    box(l,h,back,front-1,86,120,shade,f.id);
    box(l+3,h-3,front-1,front,90,108,black,f.id);
   }
  }
  slots.sort((v,w)=>Number(v.upper)-Number(w.upper)||v.l-w.l);
  return r;
 }
 function model(c){
  const p=settings(c),runs=KitchenLayout.model(c).rows;
  const rows=runs.map(r=>populate(orient(r,runs),p));
  // Allocate each blind upper corner to the main run only. A return opening
  // must also clear the shared volume. In elevation the other face is context.
  const main=rows[0];
  if(p.upper&&rows.length>1){
   const d=Math.min(p.depth,main.D-1),end=Math.min(p.bottom+p.height,main.height);
   for(const side of rows.slice(1)){
    const left=close(main.world(0,0),side.world(side.left?0:side.L,0));
    const l=left?0:main.L-d,x=side.left?0:side.L-d;
    const clear=(r,s)=>!r.upperBlocks?.some(b=>b.l<s+d-.001&&b.h>s+.001);
    if(end<=p.bottom||!clear(main,l)||!clear(side,x))continue;
    const piece={l,h:l+d,y:0,d,z:p.bottom,end,color:p.wall,id:c.id,corner:true};
    main.boxes.push(piece);
    side.boxes.push({...piece,l:x,h:x+d,projectionOnly:true});
   }
  }
  return {c,p,rows};
 }
 function faces(m,items,context=false){
  const ids=new Set();
  for(const r of m.rows)for(const b of r.boxes){
   if(b.projectionOnly||(!context&&b.context))continue;
   const {l,h,y,d,z,end,color,id}=b;
   ids.add(id);
   const pts=(b.outline||[[l,y],[h,y],[h,d],[l,d]]).map(([a,n])=>r.world(a,n));
   const v=[z,end].flatMap(z=>pts.map(p=>({...p,z})));
   function add(shade,...indices){
    items.push({kind:'presentationFixture',schematic:true,poly:indices.map(k=>v[k]),color,shade,partId:'display:'+id});
   }
   if(pts.length>4){
    const n=pts.length;
    // Convex tray, split into triangles for the same rasterizer as the building.
    for(let j=1;j<n-1;j++){add(.81,0,j,j+1);add(1.03,n,j+n,j+n+1)}
    for(let j=0;j<n;j++){const k=(j+1)%n;add(.88,j,k,k+n,j+n)}
    continue;
   }
   add(.81,0,1,2,3);add(1.03,4,5,6,7);add(.87,0,1,5,4);
   add(.85,1,2,6,5);add(1,2,3,7,6);add(.91,3,0,4,7);
  }
  return ids;
 }
 function furnish(items){
  const used=new Set();
  for(const c of G.counters||[])if(c.runs?.length)for(const id of faces(model(c),items))used.add(id);
  return used;
 }
 function plan(ctx,c){
  if(!c.runs?.length||!(c.cabinets||window.KitchenCabinetUI?.active(c)))return;
  ctx.save();ctx.lineWidth=1;
  for(const r of model(c).rows){
   const path=(s,d,move=false)=>{
    const p=r.world(s,d),q=toCv(p.x,p.y);ctx[move?'moveTo':'lineTo'](q.x,q.y);
   };
   for(const s of r.slots)if(s.tall){
    ctx.beginPath();path(s.l,0,true);path(s.h,0);path(s.h,r.D);path(s.l,r.D);ctx.closePath();
    ctx.fillStyle=settings(c).base;ctx.fill();ctx.strokeStyle='#2c4e4d';ctx.stroke();
    ctx.beginPath();path(s.l,0,true);path(s.h,r.D);path(s.l,r.D,true);path(s.h,0);ctx.stroke();
   }
   if(TH.export)continue;
   ctx.strokeStyle='#344c4e88';ctx.setLineDash([]);ctx.beginPath();
   for(const s of r.slots)if(!s.upper){path(s.l,r.D-7,true);path(s.l,r.D);path(s.h,r.D);path(s.h,r.D-7)}
   ctx.stroke();ctx.setLineDash([4,3]);ctx.strokeStyle='#165d57';ctx.beginPath();
   for(const s of r.slots)if(s.upper){path(s.l,0,true);path(s.l,s.d);path(s.h,s.d);path(s.h,0)}
   ctx.stroke();
  }
  ctx.restore();
 }
 // Suggest only a translation along the same wall. Do not reorder devices.
 function hoodShift(r,h){
  if(!h.blocked||r.c.locked)return null;
  const hob=r.devices.find(x=>x.f.id===h.hobId)?.f;
  if(!hob||hob.locked)return null;
  const mate=CounterFit.partner(hob);
  if(mate?.locked)return null;
  const ids=[hob.id,...(mate?[mate.id]:[])];
  const windows=r.windows.filter(w=>w.top>150&&w.z<(h.style==='slim'?164:r.height));
  const lo=r.left?r.D:0,hi=r.L-(r.right?r.D:0);
  const barriers=[...r.devices.filter(s=>!ids.includes(s.f.id)),...r.slots.filter(s=>s.tall)];
  const deltas=[lo-h.l,hi-h.h,...windows.flatMap(w=>[w.l-h.h,w.h-h.l])];
  for(const delta of deltas.sort((x,y)=>Math.abs(x)-Math.abs(y))){
   const l=h.l+delta,u=h.h+delta;
   if(Math.abs(delta)<.001||l<lo-.001||u>hi+.001)continue;
   if(windows.some(w=>Math.min(u,w.h)-Math.max(l,w.l)>.001))continue;
   if(barriers.some(s=>Math.min(Math.max(u,h.h),s.h)-Math.max(Math.min(l,h.l),s.l)>.001))continue;
   const p=r.world(r.t(hob)+delta,r.z(hob)),fit=CounterFit.resolve(hob,p);
   if(fit.blocked||!close(fit,p))continue;
   return {ids,delta,point:p};
  }
  return null;
 }
 window.KitchenCabinets={model,hoodShift,settings,ranges,faces,furnish,plan,choices,swatches,resize,towerRequest,towerPolys};
})();
