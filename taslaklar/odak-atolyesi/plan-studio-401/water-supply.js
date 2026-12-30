// Orthogonal supply networks. Plan distances and risers in cm. No changes to the drain schema.
(function(root){
'use strict';
const round=n=>+n.toFixed(4),pt=(x,y)=>({x:round(x),y:round(y)}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const axis=(a,b)=>a.x===b.x?'y':a.y===b.y?'x':null,across=k=>k==='x'?'y':'x';
const close=(a,b)=>dist(a,b)<.001,within=(n,a,b)=>n>=Math.min(a,b)-.001&&n<=Math.max(a,b)+.001;
const edge=(g,e)=>[g.p[e.a],g.p[e.b]],length=(g,e)=>dist(...edge(g,e));
const adj=(g,i)=>g.e.filter(e=>e.a==i||e.b==i),other=(e,i)=>e.a==i?e.b:e.a;
const fail=t=>{throw Error(t)};
function add(g,p,info={}){
 const found=Object.keys(g.p).find(i=>close(g.p[i],p));
 if(found){
  if(info.tag&&g.p[found].tag&&g.p[found].tag!==info.tag)fail('İki uç aynı yerde. Bağlantı yerini değiştirin.');
  Object.assign(g.p[found],info);return found
 }
 const id='n'+(++g.seq);g.p[id]={...pt(p.x,p.y),...info};return id
}
function join(g,a,b){
 if(a===b)return;
 if(!axis(g.p[a],g.p[b]))fail('Dönüş için bir köşe ekleyin.');
 if(!adj(g,a).some(e=>other(e,a)===b))g.e.push({id:'s'+(++g.seq),a,b});
}
function split(g,p){
 for(const e of [...g.e]){
  const [a,b]=edge(g,e);
  if(!close(a,p)&&!close(b,p)&&within(p.x,a.x,b.x)&&within(p.y,a.y,b.y)){
   const i=add(g,p);g.e.splice(g.e.indexOf(e),1);join(g,e.a,i);join(g,i,e.b);
   if(e.bridge)g.e.at(dist(a,p)>=dist(p,b)?-2:-1).bridge=true;
  }
 }
 return add(g,p)
}
function simplify(g){
 for(const i of Object.keys(g.p)){
  const a=g.p[i],es=adj(g,i);if(a.tag)continue;
  if(!es.length){delete g.p[i];continue}
  if(es.length===2){
   const [l,r]=es.map(e=>other(e,i));
   if(!es.every(e=>e.bridge)&&axis(g.p[l],g.p[r])&&within(a.x,g.p[l].x,g.p[r].x)&&within(a.y,g.p[l].y,g.p[r].y)){
    g.e=g.e.filter(e=>!es.includes(e));delete g.p[i];join(g,l,r);if(es.some(e=>e.bridge))g.e.at(-1).bridge=true
   }
  }
 }
 return g
}
function validate(g){
 for(const e of g.e){
  const [a,b]=edge(g,e);if(!axis(a,b)||dist(a,b)<.01)fail('Köşeler üst üste geldi. Boruya biraz daha yer bırakın.');
 }
 for(const [i,p] of Object.entries(g.p)){
  const es=adj(g,i);
  if(es.length>3)fail('Dört yönlü birleşim için iki ayrı T kullanın.');
  if(p.tag&&es.length>1)fail('Ürün ucundan devam etmeyin. Borunun üzerinden bir T alın.');
  for(const e of g.e)if(e.a!==i&&e.b!==i){
   const [a,b]=edge(g,e);
   if(within(p.x,a.x,b.x)&&within(p.y,a.y,b.y))fail('Aynı boruyla çakışıyor. Başlangıç veya bitişi hatta bağlayın.');
  }
 }
 return g
}
function manual(g,path){
 const out=structuredClone(g);let prev;
 for(const p of path){const id=split(out,p);if(prev)join(out,prev,id);prev=id}
 return validate(simplify(out))
}
function remove(g,eid){
 const out=structuredClone(g);out.e=out.e.filter(e=>e.id!==eid);return simplify(out)
}
// A straight run may extend through tees. A fixed outlet locks this axis only.
function run(g,e){
 const k=axis(...edge(g,e)),q=across(k);
 const ids=new Set([e.a,e.b]);
 for(const i of ids)for(const t of adj(g,i))if(axis(...edge(g,t))===k)ids.add(other(t,i));
 const anchor=[...ids].find(i=>g.p[i].tag);
 return {ids,k,q,anchor}
}
function move(g,eid,value,corner=false){
 const e=g.e.find(e=>e.id===eid);if(!e)return g;
 const {ids,q,anchor}=run(g,e),v=round(value);
 if(anchor||Math.abs(g.p[e.a][q]-v)<.001)return g;
 const out=structuredClone(g);
 for(const i of ids)out.p[i][q]=v;
 return corner?out:validate(out)
}
function moveCorner(g,id,p){
 if(!g.p[id]||g.p[id].tag)return g;
 let out=g;
 const done=new Set();
 for(const e of adj(g,id)){
  const q=across(axis(...edge(g,e)));if(done.has(q))continue;
  done.add(q);out=move(out,e.id,p[q],true)
 }
 return validate(out)
}
// Offer a local, undoable repair for old offsets. 2 cm is a detection tolerance,
// not a minimum pipe length. Keep the terminal, main run and fittings in place.
function straightOutlet(s,net,id){
 const g=s[net],p=g.p[id];
 if(!p?.unit||typeof p.vertical!=='boolean'||adj(g,id).length!==1)return;
 const k=p.vertical?'x':'y',q=across(k),chain=[],turns=[];
 let i=id;
 while(chain.length<5){
  const e=adj(g,i).find(t=>!chain.includes(t));
  if(!e||e.bridge)return;
  chain.push(e);i=other(e,i);
  const v=g.p[i],rest=adj(g,i).filter(t=>t!==e);
  if(!v||v.tag||v.cap||v.thread&&rest.length!==2||!rest.length||i===id)return;
  if(axis(...edge(g,e))===k&&length(g,e)>2){
   if(!turns.length||Math.abs(p[q]-v[q])>2||Math.abs(p[k]-v[k])<=2)return;
   if(!rest.every(t=>{
    const a=g.p[other(t,i)];
    return axis(v,a)===q&&(a[q]-v[q])*(a[q]-p[q])>0
   }))return;
   const out=structuredClone(g);
   out.e=out.e.filter(t=>!chain.some(c=>c.id===t.id));
   for(const j of turns)delete out.p[j];
   out.p[i][q]=p[q];
   join(out,id,i);
   const trial={...s,[net]:out};
   try{validate(out)}catch{return}
   if(overlap(trial)||crossings(trial).length>crossings(s).length)return;
   if(out.e.reduce((n,t)=>n+length(out,t),0)>g.e.reduce((n,t)=>n+length(g,t),0)+.001)return;
   return {plan:trial,count:turns.length,unit:p.unit,name:p.name,net}
  }
  if(rest.length!==1||length(g,e)>2||Math.abs(v[q]-p[q])>2||
     Math.abs(v[k]-p[k])>2||axis(...edge(g,e))===axis(...edge(g,rest[0])))return;
  turns.push(i)
 }
}
function repairs(s){
 const groups=new Map();
 if(!s?.manual)return [];
 for(const net of ['c','h'])for(const [id,p] of Object.entries(s[net].p)){
  if(!p.unit)continue;
  const prev=groups.get(p.unit),result=straightOutlet(prev?.plan||s,net,id);
  if(result)groups.set(p.unit,{...result,count:result.count+(prev?.count||0),nets:[...(prev?.nets||[]),net]})
 }
 return [...groups.values()]
}
const kinds={wc:'wc',wallwc:'wc',prefWallWC:'wc',squat:'wc',prefPedestal:'basin',basin:'basin',vanity:'basin',bathDouble:'basin',shower:'shower',bath:'shower',bathtub:'shower',tub:'shower',washer:'washer',dishwasher:'dish',sink:'sink',sinkDouble:'sink',urinal:'urinal'};
const names={wc:'Rezervuar',spray:'Taharet',basin:'Lavabo',shower:'Duş',washer:'Çamaşır mak.',sink:'Evye',dish:'Bulaşık mak.',urinal:'Pisuar'};
const defaults={wc:30,spray:40,basin:55,shower:110,washer:65,sink:55,dish:55,urinal:90};
const empty=()=>({seq:0,p:{},e:[]});
function wallNear(p,walls,dir){
 let best;
 for(const w of walls){
  const k=axis(w.a,w.b);if(!k||w.ver)continue;
  const q=across(k);if(dir&&q!==(dir==='left'||dir==='right'?'x':'y'))continue;
  if(!within(p[k],w.a[k],w.b[k]))continue;
  const v=w.a[q]+(p[q]<w.a[q]?-1:1)*w.k/2,d=Math.abs(v-p[q]);
  if(!best||d<best.d)best={d,q,v,w};
 }
 return best
}
function ports(input,cfg){
 const list=[];
 for(const f of input.fixtures){
  const kind=kinds[f.kind];if(!kind)continue;
  const left=Math.round(Math.sin((f.angle||0)*Math.PI/180)),back=-Math.round(Math.cos((f.angle||0)*Math.PI/180));
  let base=pt(f.x+left*f.d/2,f.y+back*f.d/2),side=left?'left':'top';
  if(f.feed){base=pt(f.feed.x,f.feed.y);side=f.kind==='shower'?f.bathPort?.side||'top':side}
  const wall=wallNear(base,input.walls,side);
  if(wall&&wall.d<12&&!f.fixed)base[wall.q]=wall.v;
  const vertical=side==='left'||side==='right',tangent=vertical?'y':'x';
  function put(type,net,off){
   const pos={...base};pos[tangent]=round(pos[tangent]+off);
   const tag=net+'|'+f.id+'|'+type;
   if(cfg.off?.includes(tag))return;
   list.push({...pos,tag,net,type,name:names[type],unit:f.id,vertical,
    height:cfg.heights?.[tag]??defaults[type],fixed:!!f.fixed,loose:!wall||wall.d>12})
  }
  if(['shower','basin','sink'].includes(kind)){
   const dir=kind==='shower'?(side==='left'?-1:side==='right'?1:side==='bottom'?-1:1):(vertical?left:-back);
   const offset=dir*(!f.fixed&&cfg.flipPairs?.includes(f.id)?-7.5:7.5);
   put(kind,'c',offset);put(kind,'h',-offset)
  }else if(kind==='wc'){
   put(kind,'c',-11);if(cfg.spray!==false)put('spray','c',11)
  }else put(kind,'c',0)
 }
 return list
}
function bounds(pts){return {l:Math.min(...pts.map(p=>p.x)),r:Math.max(...pts.map(p=>p.x)),t:Math.min(...pts.map(p=>p.y)),b:Math.max(...pts.map(p=>p.y))}}
const kitchenPort=p=>p.type==='sink'||p.type==='dish';
function bathBox(input){
 const bath=input.fixtures.find(f=>kinds[f.kind]==='shower')||input.fixtures.find(f=>kinds[f.kind]==='basin')||input.fixtures[0];
 const room=bath&&input.rooms.find(r=>r.poly&&inside(bath,r.poly));
 return bounds(room?.poly||input.outline)
}
// Flow E7/E9 envelope in plan. Port offsets are schematic and do not define drill positions.
function heaterAt(input,p,model='E7',face){
 const candidates=[];
 for(const w of input.walls){
  const k=axis(w.a,w.b);if(!k||w.ver)continue;
  const q=across(k),lo=Math.min(w.a[k],w.b[k])+11.75,hi=Math.max(w.a[k],w.b[k])-11.75;
  if(lo>hi)continue;
  const s=face?(face==='left'||face==='top'?1:-1):p[q]>=w.a[q]?1:-1;
  const dir=q==='x'?(s===1?'left':'right'):(s===1?'top':'bottom');
  if(face&&face!==dir)continue;
  const h={model:model==='E9'?'E9':'E7',face:dir,[k]:round(Math.max(lo,Math.min(p[k],hi))),[q]:round(w.a[q]+s*(w.k/2+4.7))};
  if(dist(h,p)>64||!inside(h,input.outline))continue;
  candidates.push({h,w,k,q})
 }
 const {h,w,k,q}=candidates.sort((a,b)=>dist(a.h,p)-dist(b.h,p))[0]||{};
 if(!h)fail('Cihaz için duvarın iç tarafına, duvara yakın bir yere tıklayın.');
 const rect=heaterBox(h);
 if(input.openings?.some(o=>o.segId===w.id&&Math.abs(h[k]-(w.a[k]+o.t*(w.b[k]-w.a[k])))<11.75+o.en/2))
  fail('Isıtıcı kapı veya pencere açıklığına geliyor. Boş bir duvar seçin.');
 for(const u of input.walls){
  if(u===w||u.ver||axis(u.a,u.b)!==q)continue;
  if(Math.abs(u.a[k]-h[k])<11.75+u.k/2-.01&&within(h[q],u.a[q]-Math.sign(u.b[q]-u.a[q])*4.69,u.b[q]+Math.sign(u.b[q]-u.a[q])*4.69))
   fail('Isıtıcı köşedeki duvara taşıyor. Köşeden biraz uzaklaştırın.')
 }
 if(input.joints?.some(j=>/^H/.test(j.kind)&&Math.abs(j[q]-w.a[q])<=w.k/2&&Math.abs(j[k]-h[k])<14.75))
  fail('Isıtıcı H profiline geliyor. Duvar üzerinde başka bir yer seçin.');
 for(const f of input.fixtures){
  const v=Math.abs(Math.sin((f.angle||0)*Math.PI/180))>.7;
  if(Math.abs(h.x-f.x)<(rect.w+(v?f.d:f.w))/2-.01&&Math.abs(h.y-f.y)<(rect.d+(v?f.w:f.d))/2-.01)
   fail('Burada bir ürün var. Duvarın boş kısmını seçin.')
 }
 return h
}
function heaterBox(h){
 const v=['left','right'].includes(h.face);
 return {w:v?9.4:23.5,d:v?23.5:9.4}
}
function heaterPort(h,net,cfg){
 const cold=net==='c',tag=cold?'heaterIn':'heaterOut';
 const s=h.face==='left'||h.face==='top'?1:-1,v=h.face==='left'||h.face==='right';
 const a=s*4.7,b=cold?-5:5;
 return {...pt(h.x+(v?a:b),h.y+(v?b:a)),name:cold?'Isıtıcı girişi':'Isıtıcı çıkışı',type:tag,tag,height:cfg.heights?.[tag]??120}
}
function prune(g,i){
 while(i&&g.p[i]&&adj(g,i).length<2){
  const e=adj(g,i)[0];delete g.p[i];if(!e)break;
  g.e.splice(g.e.indexOf(e),1);i=other(e,i);
  if(g.p[i].tag)break
 }
 simplify(g)
}
// Try perpendicular taps, existing corners and short doglegs. Never join at another terminal.
function branch(g,p,replace,otherNet){
 const paths=[];
 for(const e of g.e){
  const [a,b]=edge(g,e),k=axis(a,b),q=across(k);
  for(const t of [p[k],a[k],b[k],round((a[k]+b[k])/2)]){
   if(!within(t,a[k],b[k]))continue;
   const v={[k]:t,[q]:a[q]};
   if(close(p,v))continue;
   const cost=dist(p,{...p,[k]:t})+Math.abs(p[q]-v[q]);
   if(axis(p,v))paths.push({cost,path:[p,v]});
   else for(const j of [k,q])paths.push({cost:cost+3,path:[p,{...pt(p.x,p.y),[j]:v[j]},v]})
  }
 }
 for(const {path} of paths.sort((a,b)=>a.cost-b.cost)){
  const trial=structuredClone(g);
  try{
   let i=add(trial,p,p);for(const v of path.slice(1)){const j=split(trial,v);join(trial,i,j);i=j}
   validate(trial);
   if(replace)prune(trial,Object.keys(trial.p).find(i=>trial.p[i].type==='in'));
   if(otherNet&&overlap({c:otherNet,h:trial}))continue;
   return validate(simplify(trial))
  }catch{continue}
 }
 fail('Buradan bağlantı kurulamıyor. Duvar üzerinde başka bir yer seçin.')
}
// Count real plan intersections, including a contact at an elbow or tee.
// Adjacent segments meeting at the same point count once.
function crossings(s){
 const found=new Map();
 for(const cold of s.c.e)for(const hot of s.h.e){
  const [a,b]=edge(s.c,cold),[c,d]=edge(s.h,hot),k=axis(a,b),q=across(k);
  if(!k||axis(c,d)!==q||!within(c[k],a[k],b[k])||!within(a[q],c[q],d[q]))continue;
  const p={[k]:c[k],[q]:a[q]};
  found.set(p.x+','+p.y,p)
 }
 return [...found.values()]
}
// A wall outlet may change order only if its last bend can follow it.
// Never move a tee, another consumer, the mixer centre or a fixed connection.
function tail(g,id){
 const p=g.p[id],k=p.vertical?'y':'x',tap=adj(g,id);
 if(p.fixed||tap.length!==1||axis(...edge(g,tap[0]))!==across(k))return;
 const bend=other(tap[0],id),links=adj(g,bend);
 if(g.p[bend].tag||links.length!==2)return;
 const run=links.find(e=>e!==tap[0]);
 if(axis(...edge(g,run))!==k)return;
 return {bend,k,start:g.p[other(run,bend)][k],finish:p[k]}
}
function orderOutlets(s){
 if(s.manual)return s;
 let hits=crossings(s);
 for(const [cid,c] of Object.entries(s.c.p)){
  if(!hits.length)break;
  if(!c.unit||!['basin','sink','shower'].includes(c.type))continue;
  const hid=Object.keys(s.h.p).find(i=>s.h.p[i].unit===c.unit&&s.h.p[i].type===c.type);
  if(!hid)continue;
  const cold=tail(s.c,cid),hot=tail(s.h,hid);
  if(!cold||!hot||cold.k!==hot.k)continue;
  const k=cold.k,q=across(k),h=s.h.p[hid];
  if(c[q]!==h[q]||Math.abs(c[k]-h[k])<.01)continue;
  // The two runs have to approach the outlets from the same side.
  const direction=Math.sign(cold.finish-cold.start);
  if(direction!==Math.sign(hot.finish-hot.start)||
     direction!==Math.sign(hot.finish-cold.start)||direction!==Math.sign(cold.finish-hot.start))continue;
  const trial={c:structuredClone(s.c),h:structuredClone(s.h)};
  trial.c.p[cid][k]=trial.c.p[cold.bend][k]=hot.finish;
  trial.h.p[hid][k]=trial.h.p[hot.bend][k]=cold.finish;
  try{validate(trial.c);validate(trial.h)}catch{continue}
  if(overlap(trial))continue;
  const next=crossings(trial);
  if(next.length>=hits.length||next.some(p=>!hits.some(old=>close(p,old))))continue;
  const flip=new Set(s.cfg.flipPairs);
  if(flip.has(c.unit))flip.delete(c.unit);else flip.add(c.unit);
  s={...s,...trial,cfg:{...s.cfg,flipPairs:[...flip]}};hits=next
 }
 return s
}
function layout(input,cfg={}){
 // Re-evaluate complete pairs from their default order on each automatic redraw.
 // Keep the remaining end in place when a user switches off its partner.
 if(cfg.flipPairs?.length){
  const keep=cfg.flipPairs.filter(id=>input.fixtures.some(f=>f.id===id&&!f.fixed&&
   ['c','h'].some(n=>cfg.off?.includes(n+'|'+id+'|'+kinds[f.kind]))));
  cfg={...cfg};if(keep.length)cfg.flipPairs=keep;else delete cfg.flipPairs
 }
 const list=ports(input,cfg);if(!list.length)fail('En az bir su bağlantısı bırakın.');
 const box=bathBox(input),out=bounds(input.outline);
 const separate=cfg.feed==='split',left=cfg.feed==='left';
 const main=list.filter(p=>!separate||!kitchenPort(p));
 const hot=main.some(p=>p.net==='h');
 const heater=cfg.heater&&heaterAt(input,cfg.heater,cfg.heater.model,cfg.heater.face);
 if(heater&&!hot)fail(separate?'Isıtıcı için banyoda en az bir sıcak uç açık kalmalı. Cihazı kaldırmak için Dışarıdan seçin.':'Isıtıcı için en az bir sıcak uç açın veya cihazı kaldırın.');
 if(heater&&!main.some(p=>p.net==='c'))fail('Isıtıcı için soğuk su beslemesini açık bırakın.');
 if(heater)cfg={...cfg,heater};
 const sink=ports(input,{...cfg,off:[],flipPairs:[]}).find(p=>p.type==='sink');
 if((separate||left)&&(!sink||!sink.vertical||sink.x>box.l))fail('Sol giriş için sol duvara yerleştirilmiş bir evye gerekli.');
 const mx=(box.l+box.r)/2,top=box.t;
 const mid=cfg.entry??Math.min(out.r-32,box.r-44);
 const s={version:1,cfg:{...cfg,entry:mid},c:empty(),h:empty()};
 for(const net of ['c','h']){
  const g=s[net],cold=net==='c',gap=cold?16:29;
  const src=pt(mid+(cold?10:-10),out.t-40),rail=top+gap;
  const ps=main.filter(p=>p.net===net);if(!ps.length)continue;
  const fromLeft=left&&(cold||!heater);
  if(fromLeft)ps.push({...pt(out.l-40,sink.y-(cold?24:8)),type:'in',tag:'left'+net,side:'left',name:cold?'Soğuk giriş':'Sıcak giriş',height:0});
  const taps=[{...src,tag:'in'+net,name:cold?'Soğuk giriş':'Sıcak giriş',type:'in',height:0},...ps.filter(p=>!p.vertical&&p.x>=box.l&&p.x<=box.r&&p.y<rail)];
  const rest=ps.filter(p=>!taps.includes(p));
  const spine=[];
  for(const p of taps){
   const id=add(g,p,p),a=add(g,pt(p.x,rail));join(g,id,a);spine.push(a)
  }
  for(const sign of [-1,1]){
   const group=rest.filter(p=>(p.x<mx?-1:1)===sign);if(!group.length)continue;
   const x=(sign<0?box.l:box.r)-sign*gap;
   const start=add(g,pt(x,rail));spine.push(start);
   const down=[start];
   const kitchen=group.filter(p=>(kitchenPort(p)||p.side==='left')&&(p.x<box.l||p.x>box.r)&&p.y>box.b);
   for(const p of group.filter(p=>!kitchen.includes(p))){
    const a=add(g,pt(x,p.y)),id=add(g,p,p);join(g,a,id);down.push(a)
   }
   if(kitchen.length){
    const y0=Math.min(...kitchen.map(p=>p.y)),endwall=fromLeft?sink.x:kitchen[0].x;
    const w=input.walls.filter(w=>!w.ver&&axis(w.a,w.b)==='x'&&w.a.y<y0-gap&&w.a.y>=box.b-1&&within(endwall,w.a.x,w.b.x)).sort((a,b)=>b.a.y-a.a.y)[0];
    const y=(w?.a.y??box.b)+gap,xx=endwall-sign*(gap-5);
    const a=add(g,pt(x,y)),b=add(g,pt(xx,y));down.push(a);join(g,a,b);
    const sub=[b];
    for(const p of kitchen){const v=add(g,pt(xx,p.y));join(g,v,add(g,p,p));sub.push(v)}
    chain(g,sub,'y')
   }
   chain(g,down,'y')
  }
  chain(g,spine,'x');validate(simplify(g));
  if(fromLeft)prune(g,Object.keys(g.p).find(i=>g.p[i].tag==='in'+net));
  if(heater)s[net]=branch(s[net],heaterPort(heater,net,cfg),!cold,cold?null:s.c)
 }
 if(separate)for(const net of ['c','h']){
  const g=s[net],cold=net==='c',ps=list.filter(p=>p.net===net&&kitchenPort(p));
  if(!ps.length)continue;
  const y=sink.y-(cold?24:8),x=sink.x+(cold?11:24),start=pt(out.l-40,y);
  const a=add(g,start,{tag:'left'+net,type:'in',side:'left',name:cold?'Mutfak · soğuk':'Mutfak · sıcak',height:0});
  const ids=[add(g,pt(x,y))];join(g,a,ids[0]);
  for(const p of ps){const v=add(g,pt(x,p.y));join(g,v,add(g,p,p));ids.push(v)}
  chain(g,ids,'y');validate(simplify(g))
 }
 return orderOutlets(s)
}
function inside(p,poly){
 let on=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j];if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)on=!on
 }return on
}
function chain(g,ids,k){
 const arr=[...new Set(ids)].sort((a,b)=>g.p[a][k]-g.p[b][k]);
 for(let j=1;j<arr.length;j++)join(g,arr[j-1],arr[j])
}

function sync(s,input){
 const cfg=s.cfg||{},expected=ports(input,cfg);
 if(!s.manual){
  try{return layout(input,cfg)}catch{return s}
 }
 const o=structuredClone(s);
 for(const net of ['c','h']){
  const g=o[net];
  for(const [i,p] of Object.entries(g.p)){
   if(!p.unit)continue;
   const next=expected.find(a=>a.tag===p.tag);
   if(!next){
    prune(g,i);continue
   }
   if(!close(p,next)){
    const e=adj(g,i)[0];
    if(e){
     const j=other(e,i),a=g.p[j],k=axis(p,a);
     const q=across(k);
     if(!a.tag&&adj(g,j).every(t=>t===e||axis(...edge(g,t))===q)){
      const trial=structuredClone(g);trial.p[j][q]=next[q];Object.assign(trial.p[i],next);
      try{validate(trial);a[q]=next[q]}catch{}
     }
     if(k&&!axis(next,a)){
      const v=add(g,{...a,[across(k)]:next[across(k)]});
      if(e.a===i)e.b=v;else e.a=v;join(g,v,j)
     }
    }
   }
   Object.assign(p,next)
  }
  try{validate(simplify(g))}catch{return s}
 }
 return o
}
function overlap(s){
 for(const u of s.c.e)for(const v of s.h.e){
  const [a,b]=edge(s.c,u),[c,d]=edge(s.h,v),k=axis(a,b),q=across(k);
  if(k!==axis(c,d)||Math.abs(a[q]-c[q])>.001)continue;
  const n=Math.min(Math.max(a[k],b[k]),Math.max(c[k],d[k]))-Math.max(Math.min(a[k],b[k]),Math.min(c[k],d[k]));
  if(n>.001)return 'Sıcak ve soğuk borular üst üste geliyor. Hatları ayırın.'
 }
 for(const a of Object.values(s.c.p))for(const b of Object.values(s.h.p))
  if(a.tag&&b.tag&&close(a,b))return 'Sıcak ve soğuk su uçlarını ayırın.';
 return ''
}
// A clean manual network can lose a single branch without redrawing the other runs.
// Return null for an ambiguous edit so that the editor requests permission to redraw.
function closePort(s,input,tag){
 if(!s.manual||bom(s,input).warnings.length)return null;
 const cfg={...s.cfg,off:[...new Set([...(s.cfg.off||[]),tag])]};
 const next=sync({...s,cfg},input);
 for(const g of [next.c,next.h]){
  for(const [i,p] of Object.entries(g.p)){
   if(p.tag===tag)return null;
   if(p.type==='in'&&!adj(g,i).length)delete g.p[i]
  }
 }
 return bom(next,input).warnings.length?null:next
}
function bom(s,input){
 const rows=[],warnings=[],cuts=[],expected=ports(input,s.cfg);
 let elbow=0,wall=0,tee=0,thread=0,bridge=0,caps=0,sleeve=0;
 const totals={};const issue=overlap(s);if(issue)warnings.push(issue);
 if(s.cfg.heater)try{
  const h=s.cfg.heater;
  if(!close(h,heaterAt(input,h,h.model,h.face)))warnings.push('Isıtıcı artık duvara oturmuyor. Yerini yeniden seçin.')
 }catch(err){warnings.push('Isıtıcı yerini kontrol edin. '+err.message)}
 let powered=false;
 for(const net of ['c','h']){
  const g=s[net],name=net==='c'?'Soğuk':'Sıcak';
  const roots=Object.keys(g.p).filter(i=>g.p[i].type==='in'||g.p[i].type==='heaterOut'&&powered);
  const seen=new Set();
  for(const source of roots){
   if(seen.has(source)){warnings.push(name+' su kaynakları birbirine bağlı. Girişleri ayırın.');continue}
   if(g.p[source].type==='in'&&inside(g.p[source],input.outline))warnings.push(name+' girişini betonun dışına alın.');
   const group=new Set([source]);
   for(const i of group){seen.add(i);for(const e of adj(g,i))group.add(other(e,i))}
   if(![...group].some(i=>g.p[i].unit||g.p[i].type==='heaterIn'))warnings.push(g.p[source].name+' bir ürüne bağlı değil.')
  }
  if(s.cfg.heater&&net==='c'){
   powered=[...seen].some(i=>g.p[i].type==='heaterIn');
   if(!powered)warnings.push('Isıtıcının soğuk su girişi bağlı değil.')
  }
  if(g.e.some(e=>!seen.has(e.a)))warnings.push(name+' hatta girişten kopuk boru var.');
  const missing=expected.filter(p=>p.net===net&&!Array.from(seen).some(i=>p.tag===g.p[i].tag&&close(p,g.p[i])));
  if(missing.length)warnings.push(name+' su bağlantısını kontrol edin · '+missing.map(p=>p.name).join(', '));
  let flat=0,rise=0,ends=0;
  for(const e of g.e){
   const l=length(g,e);flat+=l;cuts.push(l);
   if(e.bridge)bridge++;
  }
  for(const [i,p] of Object.entries(g.p)){
   const es=adj(g,i);
   if(p.type==='in')continue;
   if(p.type==='heaterIn'||p.type==='heaterOut'){
    if(es.length){rise+=p.height;if(p.height>0){cuts.push(p.height);elbow++}wall++}
    continue
   }
   if(p.unit){
    if(!expected.some(a=>a.tag===p.tag))warnings.push(p.name+' için eski bağlantı kaldı.');
    if(p.loose)warnings.push(p.name+' duvar bağlantısını kontrol edin.');
    if(es.length){
     ends++;rise+=p.height;
     if(p.height>0){cuts.push(p.height);elbow++}
     wall++;
    }
   }else if(es.length===3){if(p.thread)thread++;else tee++}
   else if(es.length===2&&axis(...edge(g,es[0]))!==axis(...edge(g,es[1])))elbow++;
   else if(es.length===1){if(p.cap)caps++;else warnings.push(name+' hatta açık uç var. Hattı bağlayın veya tapayı seçin.')}
  }
  totals[net]={flat:round(flat),rise:round(rise),sum:round(flat+rise),ends}
 }
 // First-fit decreasing. Splice only continuous runs longer than one stock length.
 const bins=[],parts=[];
 for(let n of cuts){
  while(n>400.0001){parts.push(400);n-=400;sleeve++}
  if(n>.0001)parts.push(n)
 }
 for(const n of parts.sort((a,b)=>b-a)){
  const i=bins.findIndex(b=>b+n<=400.0001);if(i<0)bins.push(n);else bins[i]+=n
 }
 const total=round(totals.c.sum+totals.h.sum);
 const ref=s.cfg.pack;
 function row(id,label,q,u='adet'){const ship=ref?.[id]??null;
  rows.push({id,label,q,u,ship,diff:id!=='caps'&&q!=null&&ship!=null?round(ship-q):null})}
 row('metres','Boru · m',round(total/100),'m');row('stock','4 m boy',bins.length,'boy');
 row('elbow','Normal dirsek',elbow);row('wall','Kulaklı dirsek',wall);
 row('tee','Düz T',tee);row('thread','İç dişli T',thread);row('bridge','Atlama',bridge);row('sleeve','Manşon',sleeve);
 row('caps','Kör tapa',caps||null);row('hose','Spiral hortum',null);row('tape','Teflon bant',null);
 if(s.cfg.heater)row('heater','Veito Flow '+(s.cfg.heater.model==='E9'?'E9':'E7'),1);
 return {rows,totals,total,bins:bins.map(round),warnings:[...new Set(warnings)]}
}
const api={ports,layout,move,moveCorner,run,repairs,manual,remove,adj,axis,across,edge,dist,length,bounds,wallNear,bom,sync,empty,validate,pt,inside,overlap,bathBox,heaterAt,heaterBox,closePort,crossings,orderOutlets};
if(typeof module==='object'&&module.exports)module.exports=api;else root.SupplyPlan=api
})(globalThis);
