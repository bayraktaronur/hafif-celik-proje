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
 const p=(a,b)=>axis==='x'?{x:a,y:b}:{x:b,y:a};
 const cross=axis==='x'?'y':'x';
 const m={no:4,axis,pos:502,a:0,b:753,supported:true,trussKind:'middle'};
 const classify=(a,b,fields={},frames=[m])=>C.classifyH(p(a,b),frames,true,[axis],
  {tip:'H3',returnAxis:axis,verandaAxes:[],...fields});
 const j=classify(502,251);
 assert.equal(j.rule,'h3-return-through-v1');
 assert.equal(j.ear,false);assert.equal(j.dowel,false);
 assert.equal(j.matches.length,1);assert.equal(j.matches[0].no,4);
 assert.equal(classify(502,251,{},[{...m,a:753,b:0}]).dowel,false);
 // End support and the middle truss over a veranda retain precedence.
 const atEnd=classify(502,0);
 for(const t of [atEnd,classify(502,753),classify(502,.4),classify(502,251,{},[m,{...m,a:251}]),
  classify(502,251,{verandaAxes:[axis]})]){
  assert.equal(t.ear,true);assert.equal(t.dowel,true);
 }
 const ordinary=classify(502,251,{returnAxis:undefined});
 for(const t of [ordinary,classify(502,251,{returnAxis:cross}),classify(502,251,{tip:'H'}),
  classify(502,251,{tip:'X'}),classify(503,251),classify(502,755),classify(502,-1)]){
  assert.equal(t.ear,false);assert.equal(t.dowel,true);
 }
 assert.equal(classify(502,251,{},[]).ear,null);
 const inner=C.classifyH(p(502,251),[m],false,[axis],{tip:'H3',returnAxis:axis});
 assert.equal(inner.rule,'h-interior-earless-no-dowel-v2');
 const rows=C.build([ordinary,j,ordinary,atEnd,inner,inner].map((h,i)=>({
  group:'Metal',name:'Üçlü H',size:h.label,source:{id:'h'+i,hRule:h}
 }))).rows;
 assert.equal(rows.length,3);
 assert.equal(rows.find(r=>r.size==='Kulaklı · dübelli').qty,1);
 assert.equal(rows.find(r=>r.size==='Kulaksız · dübelli').qty,2);
 assert.equal(rows.find(r=>r.size==='Kulaksız · dübelsiz').qty,3);
}
console.log('PASS 264 H3 at wall return, truss span, end support, veranda and BOM');
