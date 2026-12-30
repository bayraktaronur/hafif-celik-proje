// Synthetic ground floor. Distances in cm, no customer files required.
const A=require('node:assert/strict');
const W=require('../taslaklar/odak-atolyesi/plan-studio-401/water-supply.js');
const pt=W.pt,box=(x,y,r,b)=>[pt(x,y),pt(r,y),pt(r,b),pt(x,b)];
const poly=box(300,5,565,310),floor=box(5,5,865,810);
const walls=[...floor.map((a,i)=>({a,b:floor[(i+1)%4],k:10})),...poly.slice(1).map((a,i)=>({a,b:poly[(i+2)%4],k:6})),{a:pt(5,460),b:pt(300,460),k:6}];
const product=(kind,x,y,angle,w,d,feed)=>({id:kind,kind,x,y,angle,w,d,feed});
const input={walls,outline:box(0,0,870,815),rooms:[{poly}],fixtures:[
 {...product('shower',348,55,0,90,90,pt(303,55)),bathPort:{side:'left'}},
 product('wc',432,43,0,36,66),product('basin',542,204,90,45,40),
 product('washer',532,113,90,60,60,pt(562,98)),
 product('sink',40,640,270,45,46),product('dishwasher',40,710,270,60,60)]};
const s=W.layout(input,{pack:{elbow:20,caps:18}}),r=W.bom(s,input),value=(report,key)=>report.rows.find(q=>q.id===key);
A.deepEqual(r.warnings,[]);A.equal(r.totals.c.ends,7);A.equal(r.totals.h.ends,3);
A.equal(value(r,'elbow').diff,-2);A.equal(value(r,'tee').q,8);
A.equal(value(r,'caps').diff,null);A.ok(r.bins.every(x=>x<=400));A.equal(r.bins.reduce((a,b)=>a+b,0),r.total);
const ids=Object.keys(s.c.p),washer=ids.find(i=>s.c.p[i].type==='washer'),w=s.c.p[washer];
const g=structuredClone(s.c),seg=g.e.find(e=>W.edge(g,e).every(p=>p.x===549)&&W.edge(g,e).some(p=>p.y===98)&&W.edge(g,e).some(p=>p.y>100));A.ok(seg);
seg.bridge=true;
const branched=W.manual(g,[pt(549,154),pt(477,154)]),br=W.bom({...s,c:branched},input);
A.equal(value(br,'bridge').q,1);A.equal(value(br,'tee').q,9);A.ok(br.warnings.length);
const leaf=branched.e.find(e=>W.edge(branched,e).some(p=>p.x===477&&p.y===154));
const cut=W.bom({...s,c:W.remove(branched,leaf.id)},input);
A.equal(cut.total,r.total);A.equal(value(cut,'bridge').q,1);
const bumped=W.move(g,seg.id,536);A.ok(W.overlap({...s,c:bumped}));A.equal(W.overlap(s),'');
const edited={...s,c:W.move(g,seg.id,542),manual:true};
const next=structuredClone(input);next.fixtures[3].feed.y+=10;next.fixtures[3].y+=10;
const synced=W.sync(edited,next);
A.equal(synced.c.p[washer].y,w.y+10);A.deepEqual(W.bom(synced,next).warnings,[]);
const reduced=structuredClone(input);reduced.fixtures.splice(3,1);
const less=W.bom(W.sync(edited,reduced),reduced);A.equal(less.totals.c.ends,6);A.equal(value(less,'tee').q,7);A.deepEqual(less.warnings,[]);
A.equal(W.bom(W.layout(input,{spray:false}),input).totals.c.ends,6);
A.throws(()=>W.layout({...input,fixtures:[]}));
// Supply choices operate on fixture IDs and do not mutate the building or its drain points.
const fixtures=JSON.stringify(input),ports=W.ports(input,{}).filter(p=>['shower','sink','basin'].includes(p.type));
const left={x:308,y:210,model:'E7'},right={x:558,y:275,model:'E9'};
let ok=0,refused=0;
for(const heater of [null,left,right])for(const feed of ['top','left','split'])for(let k=0;k<64;k++){
 const off=ports.filter((p,j)=>k&(1<<j)).map(p=>p.tag),cfg={heater,feed,off};
 const desired=W.ports(input,cfg),hot=desired.filter(p=>p.net==='h');
 if(heater&&!hot.some(p=>feed!=='split'||p.type!=='sink')){
  A.throws(()=>W.layout(input,cfg),/sıcak uç/);refused++;continue
 }
 const n=W.layout(input,cfg),report=W.bom(n,input);
 A.deepEqual(report.warnings,[],JSON.stringify({heater,feed,off,warnings:report.warnings}));
 A.equal(report.totals.h.ends,hot.length);
 A.equal(report.totals.c.ends,desired.length-hot.length);
 A.equal(report.bins.reduce((a,b)=>a+b,0).toFixed(3),report.total.toFixed(3));
 for(const net of ['c','h']){
  const nodes=Object.values(n[net].p),sources=nodes.filter(p=>p.type==='in');
  A.equal(nodes.filter(p=>p.type===(net==='c'?'heaterIn':'heaterOut')).length,+!!heater);
  A.equal(nodes.filter(p=>off.includes(p.tag)).length,0);
  if(feed==='left')A.ok(sources.every(p=>p.x<0));
  if(feed==='split')A.equal(sources.filter(p=>p.x<0).length,+desired.some(p=>p.net===net&&['sink','dish'].includes(p.type)));
  if(heater&&net==='h')A.ok(sources.every(p=>feed==='split'&&p.x<0));
  W.validate(n[net])
 }
 if(heater)A.equal(value(report,'heater').q,1);
 ok++
}
A.equal(ok,512);A.equal(refused,64);A.equal(fixtures,JSON.stringify(input));
const closed=W.closePort(edited,input,'h|basin|basin');
A.deepEqual(closed.c,edited.c);
A.ok(!Object.values(closed.h.p).some(p=>p.type==='basin'));
A.equal(W.bom(closed,input).totals.h.ends,2);
A.deepEqual(W.bom(closed,input).warnings,[]);
const n=W.layout(input,{heater:right}),inlet=n.c.e.find(e=>W.edge(n.c,e).some(p=>p.type==='heaterIn'));
A.ok(W.bom({...n,c:W.remove(n.c,inlet.id)},input).warnings.some(w=>/Isıtıcının/.test(w)));
const conflict=structuredClone(input);conflict.fixtures[3].y=275;
A.ok(W.bom(n,conflict).warnings.some(w=>/Isıtıcı yerini/.test(w)));
A.throws(()=>W.heaterAt(input,pt(308,67)),/ürün/);
const withDoor=structuredClone(input);
withDoor.walls[5].id='door';withDoor.openings=[{segId:'door',t:.5,en:80}];
A.throws(()=>W.heaterAt(withDoor,pt(432,300)),/açıklığı/);
A.throws(()=>W.heaterAt({...input,joints:[{kind:'H',x:300,y:210}]},left),/profili/);
A.throws(()=>W.heaterAt(input,pt(310,297),'E7','left'),/köşe/);
const adjusted=W.layout(input,{heater:left,heights:{heaterIn:100,heaterOut:85}});
A.equal(W.bom(W.layout(input,{heater:left}),input).total-W.bom(adjusted,input).total,55);
// Free last turns must not cross each other. Compare against pinned ports.
const basin=(s,n)=>Object.values(s[n].p).find(p=>p.type==='basin');
const pinned=structuredClone(input);pinned.fixtures[2].fixed=true;
for(const heater of [null,left]){
 const before=W.layout(pinned,{heater}),after=W.layout(input,{heater});
 A.deepEqual([basin(before,'c').y,basin(before,'h').y],[211.5,196.5]);
 A.deepEqual([basin(after,'c').y,basin(after,'h').y],[196.5,211.5]);
 A.ok(W.crossings(before).some(p=>p.x===549&&p.y===196.5));
 A.ok(!W.crossings(after).some(p=>p.x>530&&p.y>=190&&p.y<=220));
 A.equal(W.crossings(after).length,W.crossings(before).length-1);
 const a=W.bom(before,pinned),b=W.bom(after,input);
 A.equal(a.totals.c.flat-b.totals.c.flat,15);
 A.equal(b.totals.h.flat-a.totals.h.flat,15);
 A.equal(a.total,b.total);A.deepEqual(a.rows,b.rows);
 A.deepEqual(W.sync(JSON.parse(JSON.stringify(after)),input),after);
 A.deepEqual(W.sync({...after,manual:true},input),{...after,manual:true});
 A.deepEqual(W.orderOutlets(after),after);
 for(const net of ['c','h']){
  const other=net==='h'?'c':'h';
  const partial=W.layout(input,{...after.cfg,off:[basin(after,net).tag]});
  A.equal(basin(partial,other).y,basin(after,other).y);
  A.equal(basin(partial,net),undefined);
  A.deepEqual(W.layout(input,{...partial.cfg,off:[]}).c,after.c)
 }
}
// Rotated and reversed runs, plus continuation to another consumer.
function line(net,offset,end,reverse=false,pass=false){
 const g=W.empty(),sign=reverse?-1:1;
 g.p.a=pt(0,offset);g.p.b=pt(end*sign,offset);
 g.p.c={...pt(end*sign,0),tag:net+'|m|sink',unit:'m',vertical:false,type:'sink'};
 g.e=[{id:'run',a:'a',b:'b'},{id:'turn',a:'b',b:'c'}];
 if(pass){g.p.d=pt(sign*90,offset);g.e.push({id:'continue',a:'b',b:'d'})}
 return g
}
for(const reverse of [false,true]){
 const pair={cfg:{},c:line('c',10,55,reverse),h:line('h',22,40,reverse)};
 const out=W.orderOutlets(pair);
 A.equal(W.crossings(pair).length,1);A.equal(W.crossings(out).length,0);
 A.equal(out.c.p.c.x,reverse?-40:40);
 A.equal(out.h.p.c.x,reverse?-55:55);
 const through={...pair,c:line('c',10,55,reverse,true)};
 A.deepEqual(W.orderOutlets(through),through);
 const manual={...pair,manual:true};A.deepEqual(W.orderOutlets(manual),manual)
}
// Dragging a tee or an elbow off-axis must not create an extra return at a fixed port.
const outlet=(g,kind)=>Object.keys(g.p).find(id=>g.p[id].type===kind);
const tip=(g,id)=>{const e=W.adj(g,id)[0];return e.a===id?e.b:e.a};
const moved=structuredClone(s);moved.manual=true;
for(const n of ['c','h']){
 const g=s[n],id=outlet(g,'sink'),j=tip(g,id),p=g.p[j],e=W.adj(g,id)[0];
 A.equal(W.run(g,e).anchor,id);
 A.equal(W.move(g,e.id,p.y+1),g);
 A.equal(W.moveCorner(g,j,pt(p.x,p.y+1)),g);
 for(const dx of [-4,2])for(const dy of [-3,-1,1,3]){
  const changed=W.moveCorner(g,j,pt(p.x+dx,p.y+dy));
  A.equal(changed.p[j].x,p.x+dx);A.equal(changed.p[j].y,p.y);
  A.deepEqual(changed.p[id],g.p[id]);A.deepEqual(changed.e,g.e);
  A.deepEqual(W.bom({...s,[n]:changed},input).warnings,[]);
  moved[n]=changed
 }
}
A.deepEqual(W.repairs(moved),[]);
// Recreate the old 1 cm offset and a second return at the hot outlet.
const legacy=structuredClone(moved);
for(const n of ['c','h']){
 const g=legacy[n],id=outlet(g,'sink'),j=tip(g,id),p=g.p[id];
 g.p[j].y++;
 g.e=g.e.filter(e=>e.a!==id&&e.b!==id);
 const v=pt(p.x+(n==='h'?1:0),p.y+1);
 g.p.v=v;g.e.push({a:j,b:'v',id:'oldRun'});
 if(n==='h'){
  g.p.u=pt(p.x+1,p.y);g.e.push({a:'v',b:'u',id:'offset'},{a:'u',b:id,id:'oldHot'})
 }else g.e.push({a:'v',b:id,id:'oldCold'});
 W.validate(g)
}
const snapshot=JSON.stringify(legacy),fix=W.repairs(legacy);
A.equal(fix.length,1);A.equal(fix[0].count,3);A.equal(snapshot,JSON.stringify(legacy));
const repaired=fix[0].plan,report=W.bom(repaired,input),old=W.bom(legacy,input);
A.equal(value(old,'elbow').q-value(report,'elbow').q,3);
A.equal(value(old,'tee').q,value(report,'tee').q);
A.equal(old.total-report.total,3);
A.deepEqual(report,W.bom(moved,input));A.deepEqual(report.warnings,[]);
A.deepEqual(W.repairs(repaired),[]);
A.deepEqual(W.sync(JSON.parse(JSON.stringify(repaired)),input),repaired);
for(const n of ['c','h'])A.deepEqual(repaired[n].p,moved[n].p);
const protectedPlan=structuredClone(legacy);
for(const n of ['c','h'])protectedPlan[n].e.find(e=>e.id==='oldRun').bridge=true;
A.deepEqual(W.repairs(protectedPlan),[]);
console.log('PASS 401 · anchored turns, tee and dishwasher, legacy repair, materials, 512 layouts and 64 guards');
