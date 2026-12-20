// Run with Node and the Plan Studio engine. No customer project is required.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8');
const mark=engine.indexOf('root.LoadingCore=api');
const lo=engine.lastIndexOf('(function(root,factory)',mark),hi=engine.indexOf('\n});',mark);
assert(mark>0&&lo>=0&&hi>mark);
const context={};
vm.runInNewContext(engine.slice(lo,hi+4),context);
const C=context.LoadingCore;
function sample({width=10,outer=false,slots=[[5,105],[105,200],[200,305]],reverse=false}={}){
 const nodes=[{id:'a',x:0,y:0},{id:'b',x:150,y:0},{id:'c',x:310,y:0}];
 const segs=['ab','bc'].map(([p,q],i)=>({id:'s'+i,n1:reverse?q:p,n2:reverse?p:q,dis:outer,k:width}));
 const run={items:segs.map((seg,i)=>({seg,off:i*150,L:i?160:150,rev:reverse})),
  slots:slots.map(([a,b],i)=>({a,b,acik:['kapi','pencere',''][i]}))};
 return C.topProfiles(nodes,segs,[],()=> 'x',null,[run]);
}
const lengths=opts=>Array.from(sample(opts),p=>p.lengthCm);
assert.deepEqual(lengths(),[145,155]);
assert.deepEqual(lengths({reverse:true}),[145,155]);
assert.deepEqual(lengths({slots:[[200,305],[105,200],[5,105]]}),[145,155]);
assert.deepEqual(lengths({slots:[[0,310]]}),[150,160]);
assert.deepEqual(lengths({slots:[[5,100],[100,140],[160,310]]}),[135,150]);
assert.deepEqual(lengths({slots:[[0,170],[145,310]]}),[150,160]);
assert.deepEqual(lengths({slots:[]}),[null,null]);
assert.deepEqual(lengths({width:6}),[150,160]);
assert.deepEqual(lengths({outer:true}),[150,160]);
assert(sample({outer:true}).every(p=>p.name==='Saçak omegası'));
function item(id,lengthCm,panel=true){
 const info=panel?{rule:'panel-omega100-v1',axisLengthCm:lengthCm+5}:{rule:'top-omega250-v2'};
 return {group:'Metal',name:'Duvar omegası',size:'100 × 2500 mm',
  source:{id:'omega:'+id,omegaRule:{...info,lengthCm,widthMm:100}}};
}
const parts=[188.25,120.5,188.25,120.5,178.25,308.75,125.5].map((cm,i)=>item(i,cm));
const row=(items,cfg)=>C.build(items,cfg).rows[0],z=row(parts);
assert.equal(z.lengthCm,1230);assert.equal(z.qty,5);assert.equal(z.spare,0);
assert(z.reason.includes('1230'));assert(z.cutting.includes('188,25'));
assert.equal(row([item(0,125),item(1,125,false)]).qty,1);
assert.equal(row([item(0,125),item(1,125.01,false)]).qty,2);
const cfg={manual:[],adjustments:[{key:z.key,basis:z.basis,qty:9,referenceId:'',reason:'Ek sevk'}]};
assert.equal(row([...parts].reverse(),cfg).qty,9);
assert.equal(row([item(0,188.25,false),...parts.slice(1)],cfg).qty,null);
assert.equal(row([item(0,188.25),...parts.slice(1),item(8,25)],cfg).qty,null);
console.log('PASS 267 · panel intervals, split slots, openings, axis isolation, mixed walls, stale approvals');
