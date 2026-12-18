// Run with Node and the Plan Studio engine. No customer project is required.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8');
const mark=engine.indexOf('root.LoadingCore=api');
const lo=engine.lastIndexOf('(function(root,factory)',mark),hi=engine.indexOf('\n});',mark);
assert(mark>0&&lo>=0&&hi>mark);
const context={};
vm.runInNewContext(engine.slice(lo,hi+4),context);
const C=context.LoadingCore;
for(const axis of ['x','y']){
 const pt=(u,v)=>axis==='x'?{x:u,y:v}:{x:v,y:u};
 const nodes=[{id:'a',...pt(0,0)},{id:'b',...pt(502,0)}];
 const segs=[{id:'wall',n1:'a',n2:'b',k:10,dis:true}];
 const top=C.topProfiles(nodes,segs,[],()=>axis)[0];
 assert.equal(top.name,'Saçak omegası');assert.equal(top.axis,axis);
 const m={axis,no:1,pos:125.5,a:0,b:500,supported:false};
 const classify=(u,v,ext=true,axes=[top.axis])=>C.classifyH(pt(u,v),[m],ext,axes);
 for(const v of [0,500]){
  const h=classify(125.5,v);
  assert.equal(h.rule,'h-eave-omega-v1');
  assert.equal(h.label,'Kulaklı · dübelli');
  assert.equal(h.ear,true);assert.equal(h.dowel,true);
  assert.equal(h.matches[0].supported,false);
 }
 for(const u of [158,344]){
  const h=classify(u,0);
  assert.equal(h.label,'Kulaksız · dübelli');assert.equal(h.ear,false);assert.equal(h.dowel,true);
 }
 assert.equal(classify(125.5,200).ear,false);
 assert.equal(classify(125.5,0,false).label,'Kulaksız · dübelsiz');
 assert.equal(classify(125.5,0,true,[]).ear,null);
 assert.equal(classify(125.5,0,true,[axis==='x'?'y':'x']).ear,null);
 assert.equal(C.classifyH(pt(125.5,0),[],true,[axis]).ear,null);
 assert.equal(C.classifyH(pt(125.5,0),[{...m,supported:true}],true).ear,true);
 const product=(u)=>({group:'Metal',name:'H',size:classify(u,0).label,
  source:{id:'joint'+u,hRule:classify(u,0)}});
 const rows=C.build([125.5,158,344].map(product)).rows;
 assert.equal(rows.find(r=>r.size==='Kulaklı · dübelli').qty,1);
 assert.equal(rows.find(r=>r.size==='Kulaksız · dübelli').qty,2);
}
console.log('PASS 262 eave wall truss ends, orientation, off-axis H, interior, unresolved bearings and quantities');
