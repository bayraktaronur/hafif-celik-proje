// Node, synthetic roofs only. An exposed roof patch and the finished eave have different limits.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const read=f=>fs.readFileSync(path.join(app,f),'utf8').replaceAll('\r\n','\n');
const engine=read('single-engine.js'),context={};
for(const name of ['RoofCore','LoadingCore']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),context);
}
vm.runInNewContext(read('drainage-core.js'),context);
const {RoofCore:R,LoadingCore:L,RainDrainage:rain}=context;
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
const shape=points=>points.map(([x,y])=>({x,y}));
const roof=overrides=>R.defaults({x:-5,y:-5,w:888.5,d:710.25,pitch:28.82,datum:'trim',fasciaDepth:12,production:{role:'main',parentId:'',relative:0},
 outline:shape([[0,0],[888.5,0],[888.5,328.75],[637.5,328.75],[637.5,710.25],[0,710.25]]),...overrides});
const checked=z=>{
 const before=JSON.stringify(z),m=R.calculate([z]);
 assert.equal(JSON.stringify(z),before);
 const sum=m.edges.filter(e=>e.type==='eave').reduce((n,e)=>n+e.length*100,0);
 near(sum,m.lengths.eave*100);
 near(rain.runs(m,[z],R).reduce((n,r)=>n+r.len,0),sum);
 near(m.planArea*10000,R.area(R.footprint(z)));
 for(const {p,q,length} of m.edges)near(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),length*100);
 const rows=L.build(L.boardexItems(m.edges,{eave:{front:194,under:600}})).rows;
 assert.equal(rows.length,2);
 for(const r of rows){near(r.boardexMm,sum*10);assert.equal(r.qty,null)}
 return m;
};
for(const angle of [0,90,180,270,37]){
 for(const g of [0,22,30,40,45,60,82.5]){
  const z=roof({angle,eaves:[g,g,g,g]}),m=checked(z);
  const run=m.edges.find(e=>e.type==='eave'&&Math.abs(R.untransform(z,e.p).y-(328.75+g))<.001);
  near(run.length*100,251+g);
  near(R.untransform(z,run.q).x,637.5);near(R.untransform(z,run.p).x,888.5+g);
  near(m.lengths.eave*100,888.5+2*g+637.5+2*g+251+g);
  assert.equal(m.edges.filter(e=>e.returnCm).length,g===0?0:1);
  near(run.returnCm||0,g);
 }
 // Unequal offsets. The return reaches the wall even when the gable and side differ.
 const z=roof({angle,edgeEaves:[29,40,29,22,29,22],vergeWidth:600});
 const m=checked(z),e=m.edges.find(e=>e.returnCm);
 near(e.returnCm,22);near(e.length*100,291);
 // The other eave is uninterrupted. Rotating and mirroring the notch must not duplicate the return.
 const left=roof({angle,w:900,d:700,outline:shape([[0,0],[900,0],[900,700],[300,700],[300,312],[0,312]]),edgeEaves:[30,22,30,22,30,22]});
 const mirrored=checked(left).edges.filter(e=>e.returnCm);
 assert.equal(mirrored.length,1);near(mirrored[0].length*100,322);
 // Two different inner ends on the same short eave.
 const recess=roof({angle,w:1000,d:800,outline:shape([[0,0],[1000,0],[1000,800],[700,800],[700,400],[300,400],[300,800],[0,800]]),edgeEaves:[30,22,30,41,30,17,30,22]});
 const inset=checked(recess).edges.filter(e=>e.returnCm);
 assert.equal(inset.length,1);near(inset[0].returnCm,58);near(inset[0].length*100,400);
 // A narrow bay's finished midpoint may lie under the upper roof.
 const narrow=roof({angle,w:700,outline:shape([[0,0],[700,0],[700,350],[650,350],[650,710.25],[0,710.25]]),edgeEaves:[30,30,30,60,30,30]});
 near(checked(narrow).edges.find(e=>e.returnCm).length*100,80);
}
const box=checked(roof({outline:undefined,eaves:[22,40,30,45]}));
near(box.lengths.eave*100,2*(888.5+22+40));assert(!box.edges.some(e=>e.returnCm));
const z=roof({edgeEaves:Array(6).fill(60)}),m=checked(z);
near(m.lengths.eave,20.77);near(m.lengths.ridge,10.085);
near(m.lengths.verge+m.lengths.step,19.615919028662023);
const cover={eave:{front:194,under:600},verge:{front:194,under:600}};
const items=L.boardexItems(m.edges,cover),a=L.build(items).rows.map(row=>({key:row.key,basis:row.basis,qty:7,referenceId:'',reason:'Örnek'}));
const cfg={manual:[],adjustments:a};
assert(L.build(items,cfg).rows.every(r=>r.qty===7&&!r.stale));
const old=items.map(t=>t.source.boardexRule.returnMm?{...t,source:{...t.source,id:'old-'+t.source.id}}:t);
const changed=L.build(old,cfg).rows;
assert(changed.filter(r=>r.stale&&r.qty===null).length===2);
assert(L.csv(L.build(items,cfg).rows).includes('2510 + 600 mm'));
console.log('PASS 271 · eave returns, mirrored and rotated gables, unequal offsets, double recess, narrow bay, gutters, Boardex and CSV');
