const assert=require('node:assert/strict');
const {AtelierMap:A}=require('../taslaklar/odak-atolyesi/atelier-map.js');
const nodes=[{id:'p',x:130,y:15},{id:'q',x:5,y:15}],s={id:'w',n1:'p',n2:'q'};
const door={id:'d',segId:'w',en:80,t:.2},g={nodes,segs:[s],elemanlar:[door]};
const m=A.geometry(g),loc=m.openings.get('d');
assert.deepEqual([loc.a.x,loc.p.x,loc.b.x,loc.start,loc.end],[105,65,25,25,20]);
assert.equal(A.opening({...door,t:.9},s,m.nodes),null);
assert.equal(A.opening({...door,t:NaN},s,m.nodes),null);
assert.equal(A.opening(door,{...s,n1:'q'},m.nodes),null);
const raw=[{name:'Panel',group:'Panel',sources:[{id:'panel:w:0:125',a:0,b:125,ux:-1,uy:0,segIds:['w'],opening:{id:'d'},point:{x:67.5,y:15}}]},
 {name:'Kapı',group:'Kapı / PVC',sources:[{id:'d',segIds:['w'],point:loc.a}]},
 {name:'Çektirme U',group:'Metal',calculated:1,spare:1,qty:2,sources:[{id:'joint:p:U',point:nodes[0]}]},
 {name:'Makas',group:'Metal',sources:[{id:'total'}]}];
const {rows}=A.index(g,raw);
assert.equal(A.primary(rows,'eleman','d').r.name,'Kapı');
assert.equal(rows[0].marks[0].a.x,130);
assert.equal(rows[1].marks[0].p.x,65);
assert.equal(rows[2].marks.length,1);
assert.equal(rows[3].marks.length,0);
assert.equal(rows[2].group,'Birleşim');
assert(A.matches(rows[2],'node','p'));
assert(rows[2].search.includes('cektirme'));
const b={levels:[{id:'l1',name:'Zemin'},{id:'l2',name:'Üst'}],active:1};
const combined=[{ids:['l1/d'],where:'Zemin'},{ids:['l2/d'],where:'Üst',name:'Kapı',qty:null}];
const high=A.index({...g,building:b},raw,combined);
assert.equal(high.rows.length,1);
assert.equal(high.rows[0].r.qty,null);
assert.equal(high.rows[0].marks[0].p.x,65);
const spots=A.place([...rows[1].marks,...rows[1].marks],p=>p,150,150);
assert.notDeepEqual([spots[0].a,spots[0].b],[spots[1].a,spots[1].b]);
const note={id:'dim',x:130,y:15,w:125,angle:180,dimKind:'aligned'};
A.bind(note,...nodes,g);
const d={n:nodes,s:g.segs,e:g.elemanlar,annotations:[note]};
assert.equal(A.stale(d).length,0);
assert.equal(A.stale({...d,n:[nodes[0],{...nodes[1],x:5.25}]})[0].gap,.25);
assert.equal(A.stale({...d,n:[nodes[0]]})[0].gap,null);
const free={};A.bind(free,...nodes.map(n=>({...n,label:'Elle girildi'})),g);
assert.equal(free.atelierRefs,undefined);
console.log('295 · açıklık yönü, panel, kat, yedek, konum ve sabit ölçü doğrulandı.');
