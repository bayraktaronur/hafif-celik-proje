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
 const point=(u,v)=>axis==='x'?{x:u,y:v}:{x:v,y:u};
 const other=axis==='x'?'y':'x';
 const m={axis,trussKind:'middle',no:3,pos:251,a:0,b:900,supported:false};
 const test=(u,v,frame=m,tip='H3',exterior=true,verandaAxes=[axis])=>
  C.classifyH(point(u,v),[frame],exterior,[],{tip,verandaAxes});
 const mid=test(251,700);
 assert.equal(mid.rule,'h3-veranda-middle-v1');
 assert.equal(mid.label,'Kulaklı · dübelli');
 assert.equal(mid.matches.length,1);
 assert.equal(mid.matches[0].supported,false);
 assert.equal(mid.matches[0].trussKind,'middle');
 assert.equal(m.supported,false);
 assert.equal(test(251,700,{...m,a:900,b:0,supported:true}).ear,true);
 assert.equal(test(251.5,700).ear,true);
 // A straight seam now shares the middle-truss crossing rule with a tee.
 const seam=test(251,700,m,'H');
 assert.equal(seam.rule,'h-veranda-middle-v1');
 assert.equal(seam.label,mid.label);
 assert.deepEqual(seam.matches,mid.matches);
 assert.equal(test(251,700,{...m,a:900,b:0},'H').ear,true);
 assert.equal(test(251,700,m,'H',false).dowel,false);
 assert.equal(test(251,700,m,'H',false).ear,false);
 assert.equal(test(251,900,m,'H').ear,null);
 for(const otherH of [test(251,700,m,'H',true,[other]),test(251,700,{...m,trussKind:'head'},'H'),
    test(251.61,700,m,'H'),test(251,902,m,'H'),test(251,700,{...m,trussKind:undefined},'H')]){
   assert.equal(otherH.ear,false);assert.equal(otherH.dowel,true);
 }
 const head=test(251,410,{...m,trussKind:'head',supported:true},'H3',true,[]);
 for(const ref of [head,test(251,410,{...m,trussKind:'head'}),test(251,410,{...m,trussKind:undefined}),
    test(251,700,m,'H',true,[]),test(251,700,m,'X'),test(251,700,m,'H3',true,[other]),
    test(251,700,m,'H3',true,[]),test(251.61,700),test(251,902),test(251,-2)]){
  assert.equal(ref.ear,false);assert.equal(ref.dowel,true);
 }
 assert.equal(test(251,700,m,'H3',false).label,'Kulaksız · dübelsiz');
 assert.equal(test(251,900).ear,null);
 assert.equal(C.classifyH(point(251,900),[m],true,[axis]).rule,'h-eave-omega-v1');
 assert.equal(C.classifyH(point(251,700),[],true).ear,null);
 const rows=C.build([mid,head].map((r,i)=>({group:'Metal',name:'Üçlü H',size:r.label,source:{id:'h'+i,hRule:r}}))).rows;
 assert.equal(rows.find(r=>r.size==='Kulaklı · dübelli').qty,1);
 assert.equal(rows.find(r=>r.size==='Kulaksız · dübelli').qty,1);
}
console.log('PASS veranda H/H3 crossing, gable, interior, direction, ends and quantities');
