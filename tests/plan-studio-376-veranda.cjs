// Node test for the shared omega calculation. Only synthetic walls are bundled.
// Optional argument: local floor data captured from the matching editor version.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../taslaklar/odak-atolyesi/plan-studio-376');
const source=fs.readFileSync(path.join(dir,'single-engine.js'),'utf8');
const start=source.indexOf('// PrefabOmega60: independent'),end=source.indexOf('// PrefabOmega60 review',start);
assert(start>=0&&end>start);
const pt=(x,y)=>({x,y});
const wall=(x,y,u,v,beam=false)=>[x,y,u,v,10,!beam,beam?'veranda':null];
const inside={id:'inside',name:'Salon',tip:'',edges:[
 wall(381.5,0,763,0),wall(763,0,763,627.5),wall(763,627.5,381.5,627.5),wall(381.5,627.5,381.5,0)
]};
const veranda={id:'outside',name:'Veranda 2',tip:'veranda',edges:[
 wall(888.5,376.5,888.5,815.75,true),wall(888.5,815.75,381.5,815.75,true),
 wall(381.5,815.75,381.5,627.5),wall(381.5,627.5,763,627.5),
 wall(763,627.5,763,376.5),wall(763,376.5,888.5,376.5,true)
]};
const upperPorch={id:'upper',name:'Veranda 1',tip:'veranda',edges:[
 wall(888.5,0,888.5,376.5,true),wall(888.5,376.5,763,376.5,true),
 wall(763,376.5,763,0),wall(763,0,888.5,0,true)
]};
function test(rooms,hs,expected){
 const G={opt:{},segs:[],catiYon:'dikey',rooms:rooms.map(r=>({...r,ad:r.name}))};
 const context={window:{},G,isPref:()=>true,
  pfAnaliz:()=>({bag:hs.map(([x,y,tip],i)=>({tip,nid:i+1}))}),
  getNode:i=>pt(...hs[i-1]),
  odaIcGeometri:r=>({spikes:[],kenar:r.edges.map(([x,y,u,v,k,dis,tip],i)=>({
   e:{a:pt(x,y),b:pt(u,v),seg:{k,dis,tip,id:y===376.5&&v===376.5&&Math.abs(x-u)===125.5?'shared':r.id+'-'+i}}
  }))})};
 vm.runInNewContext(source.slice(start,end),context);
 const calc=context.window.PrefabOmega60;
 const outside=rooms.find(r=>r.name===veranda.name).id;
 const other=rooms.find(r=>r.tip!=='veranda').id;
 const plan=calc.build();
 const get=(p,id)=>p.rooms.find(r=>r.id===id);
 const axes=p=>[...get(p,outside).axes];
 const select=(p,id)=>p.parts.filter(q=>q.roomId===id);
 const rest=p=>p.parts.filter(q=>q.roomId!==outside);
 const coords=parts=>Array.from(parts,q=>[q.a.x,q.a.y,q.b.x,q.b.y]).sort();
 const shared=plan.rooms.flatMap(r=>r.edges.filter(e=>e.id==='shared'));
 assert.equal(shared.length,2);
 assert(shared.every(e=>e.beam&&!e.inner&&e.k===10));
 assert.equal(plan.cfg.step,125.5);
 assert.deepEqual(axes(plan),[507,632.5,758]);
 assert.equal(select(plan,outside).length,3);
 assert(select(plan,outside).every(q=>q.a.y===632.5&&q.b.y===810.75&&q.netMm===1782.5));
 if(expected)assert.deepEqual(coords(plan.parts),expected.slice().sort());
 const shift=roomId=>calc.build({omega60Starts:[{roomId,step:125.5,angle:90,edge:'min',offset:115.5}]});
 const changed=shift(outside);
 assert.deepEqual(rest(changed),rest(plan));
 assert.notDeepEqual(axes(changed),axes(plan));
 assert(axes(changed).slice(1).every((a,i)=>a-axes(changed)[i]===125.5));
 const movedInside=shift(other);
 assert.notDeepEqual([...get(movedInside,other).axes],[...get(plan,other).axes]);
 assert.deepEqual(select(movedInside,outside),select(plan,outside));
 assert.deepEqual(calc.build(),plan);
 console.log('PASS 125.50 cm veranda, independent first axis both ways, unchanged length and restored layout, '+rest(plan).length+' other parts');
}
test([inside,upperPorch,veranda],[]);
if(process.argv[2]){
 const q=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 test(q.rooms,q.hs,q.expected);
}
