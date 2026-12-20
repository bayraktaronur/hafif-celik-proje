// Synthetic roofs only. Exercise the same core used by the standalone page.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore','LoadingRoofBridge']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx;
const bridge=ctx.LoadingRoofBridge,standalone=require(path.join(path.resolve(app),'loading-roof-bridge.js'));
function make(points,rings,layers=1){
 const nodes=points.map(([x,y],i)=>({id:String(i),x,y}));
 const segs=[],seen=new Set();
 const rooms=rings.map((ids,i)=>{
  const nodeIds=ids.map(String);
  nodeIds.forEach((n1,j)=>{
   const n2=nodeIds[(j+1)%ids.length],key=[n1,n2].sort().join('/');
   if(!seen.has(key))segs.push({n1,n2,k:10,tip:i?'veranda':''});
   seen.add(key);
  });
  return {nodeIds,tip:i?'veranda':''};
 });
 return {nodes,segs,rooms,sistem:'prefabrik',roofs:[{},{}],opt:{roofBlanketLayers:layers}};
}
const rect=(w,h,layers)=>make([[0,0],[w-10,0],[w-10,h-10],[0,h-10]],[[0,1,2,3]],layers);
function check(plan,area,qty){
 const order=bridge.blanketOrder(plan);
 assert.equal(JSON.stringify(order),JSON.stringify(standalone.blanketOrder(plan)));
 assert.equal(order.grossArea,area);assert.equal(order.qty,qty);assert.equal(order.spare,0);
 return order;
}
// Offset outside only. The shared wall has no effect, even with a wider section.
const mixed=make([[0,0],[490,0],[690,0],[690,590],[490,590],[0,590]],[[0,1,4,5],[4,3,2,1]]);
mixed.segs[1].k=15;
check(mixed,42,4);
const bay=make([[0,0],[790,0],[790,390],[490,390],[490,690],[0,690]],[[0,1,2,3,4,5]]);
check(bay,47,5);
for(const a of [Math.PI/6,Math.PI/2,Math.PI]){
 const nodes=bay.nodes.map(({id,x,y})=>({id,x:x*Math.cos(a)-y*Math.sin(a)+1040,y:y*Math.cos(a)+x*Math.sin(a)-1370}));
 check({...bay,nodes},47,5);
}
const detached=make([[0,0],[390,0],[390,290],[0,290],[600,0],[990,0],[990,290],[600,290]],[[0,1,2,3],[4,5,6,7]]);
check(detached,24,3);
const island=make([[0,0],[590,0],[590,590],[0,590],[200,200],[300,200],[300,300],[200,300]],[[0,1,2,3],[4,5,6,7]]);
check(island,36,4);
const single=rect(600,400);
check(single,24,3);
check(rect(599.99,400),24,2); // displayed area must not drive rounding
const double=rect(600,400,2),pair=check(double,24,5);
assert.equal(pair.suppliedArea,48);assert.equal(pair.difference,0);
const below=check(rect(500,600),30,3);
assert.equal(below.difference,-1.2);assert.match(bridge.blanketText(below),/altında/);
check(rect(100,100),1,0);
for(const plan of [{...bay,roofs:[]},{...bay,sistem:'celik'},{...bay,rooms:[]},rect(600,400,0)]){
 assert.equal(bridge.blanketOrder(plan),null);
}
const z=R.defaults({type:'besik',w:600,d:400,eaves:[45,45,45,45],material:'trapez'});
const model=R.calculate([z],[],true);
function calc(plan,cfg){
 const blanket=bridge.blanketOrder(plan);
 return bridge.append({rows:[],orphan:cfg?.adjustments||[]},{zones:[z],model,frames:[],blanket},cfg,L);
}
const find=(plan,cfg)=>calc(plan,cfg).rows.find(r=>r.name==='Çatı şiltesi');
const r=find(single);
assert.equal(r.qty,3);assert.equal(r.unit,'paket');assert.equal(L.shipment(r).spare,0);
assert.equal(find(rect(100,100)).qty,0);
assert.equal(find({...bay,segs:[]}).qty,null);
const cfg={manual:[],adjustments:[{key:r.key,basis:r.basis,qty:4,reason:'Saha isteği',referenceId:''}]};
assert.equal(find(single,cfg).qty,4);assert.equal(find(double,cfg).qty,null);
assert.equal(calc({...single,roofs:[]},cfg).orphan.length,1);
console.log('Şilte · veranda, brüt sınır, kademeler, tek/çift kat, yuvarlama ve sevk OK');
