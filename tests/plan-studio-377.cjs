// Node test for the shared omega calculation. Only synthetic walls are bundled.
// Optional argument: local floor data captured from the matching editor version.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'../taslaklar/odak-atolyesi/plan-studio-377');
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
 const beamId=outside+'-1',spec={roomId:outside,segmentId:beamId};
 const extend=(rule,opts={})=>calc.build({...opts,omega60Faces:[rule]});
 const toOuter=extend(spec);
 assert.equal(get(toOuter,outside).ends.find(e=>e.segmentId===beamId).count,3);
 assert.deepEqual(axes(toOuter),[507,632.5,758]);
 assert.deepEqual(rest(toOuter),rest(plan));
 assert.deepEqual(select(toOuter,outside).map(q=>q.a.y),select(plan,outside).map(q=>q.a.y));
 assert(select(toOuter,outside).every(q=>q.b.y===820.75&&q.netMm===1882.5&&q.clearMm===1782.5&&q.mm===1880&&q.review));
 assert.equal(select(toOuter,outside).length,3);
 for(const wrong of [{...spec,roomId:other},{...spec,segmentId:'shared'},{...spec,segmentId:outside+'-3'},{...spec,segmentId:'deleted'}]){
  const safe=extend(wrong);
  assert.deepEqual(safe.parts,plan.parts);
  assert(safe.notes.some(n=>n.includes('uygulanmadı')));
 }
 assert.deepEqual(extend(spec,{omega60Axis:'x'}).parts,calc.build({omega60Axis:'x'}).parts);
 assert(select(extend(spec,{omega60Exact:true}),outside).every(q=>q.mm===1882.5));
 assert(select(extend(spec,{omega60Limit:1820}),outside).every(q=>q.over));
 assert.deepEqual(calc.build(),plan);
 const shift=roomId=>calc.build({omega60Starts:[{roomId,step:125.5,angle:90,edge:'min',offset:115.5}]});
 const changed=shift(outside);
 assert.deepEqual(rest(changed),rest(plan));
 assert.notDeepEqual(axes(changed),axes(plan));
 assert(axes(changed).slice(1).every((a,i)=>a-axes(changed)[i]===125.5));
 const movedInside=shift(other);
 assert.notDeepEqual([...get(movedInside,other).axes],[...get(plan,other).axes]);
 assert.deepEqual(select(movedInside,outside),select(plan,outside));
 assert.deepEqual(calc.build(),plan);
 if(!expected){
  // The 100 × 100 mm porch beam and the opposing wall have independent thicknesses.
  const backWall=G.rooms.find(r=>r.id===outside).edges[3];
  const saved=backWall[4];
  try{
   for(const otherWidth of [6,15]){
    backWall[4]=otherWidth;
    const a=calc.build(),b=extend(spec);
    assert.deepEqual(axes(b),axes(a));
    assert.deepEqual(rest(b),rest(a));
    assert.equal(select(b,outside).length,3);
    assert(select(b,outside).every(p=>p.a.y===627.5+otherWidth/2&&p.b.y===820.75&&p.netMm-p.clearMm===100));
   }
  }finally{backWall[4]=saved;}
  assert.deepEqual(calc.build(),plan);
 }
 console.log('PASS 125.50 cm veranda, independent first axis both ways, outer end +10 cm, clear span preserved, restored layout, '+rest(plan).length+' other parts');
}
test([inside,upperPorch,veranda],[]);
if(process.argv[2]){
 const q=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 test(q.rooms,q.hs,q.expected);
}

const B=require(path.join(dir,'building-core.js'));
for(const kind of ['all','empty','shell','openings']){
 const opt={omega60Type:'reverse',omega60Step:60,omega60Ship:[{}],omega60Faces:[{}],omega60Starts:[{}]};
 const b={levels:[{id:'ground',plan:{opt,n:[],s:[],r:[],e:[],roofs:[]}}],spans:[],posts:[]};
 B.add(b,{kind});
 const p=b.levels[1].plan.opt;
 assert.equal(p.omega60Type,'reverse');
 assert.equal(!!p.omega60Faces,kind==='all');assert.equal(!!p.omega60Starts,kind==='all');assert.equal(!!p.omega60Ship,kind==='all');
 assert.equal(opt.omega60Starts.length,1);
}
console.log('PASS only a full floor copy keeps beam face, first axis and stock choices');
