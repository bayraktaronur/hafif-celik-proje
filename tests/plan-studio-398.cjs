// Synthetic ground floor. Distances in cm, no customer files required.
const A=require('node:assert/strict');
const W=require('../taslaklar/odak-atolyesi/plan-studio-398/water-supply.js');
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
console.log("PASS · 398 · dual supply, appliances, overlap, branch, bridge, stock and wall endpoints");
