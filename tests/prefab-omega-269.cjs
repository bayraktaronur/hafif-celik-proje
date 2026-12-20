// Run with Node. Synthetic outlines and cuts only.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8').replaceAll('\r\n','\n');
const context={};
for(const name of ['RoofCore','LoadingCore']){
 const mark=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',mark),hi=engine.indexOf('\n});',mark);
 assert(mark>0&&lo>=0&&hi>mark);vm.runInNewContext(engine.slice(lo,hi+4),context);
}
const {LoadingCore:C,RoofCore:R}=context;
const pt=(x,y)=>({x,y});
const seg=(start,end,y)=>({lengthCm:end-start,axis:'x',point:pt((start+end)/2,y)});
const parts=[seg(0,313.75,0),seg(313.75,502,0),seg(502,878.5,0),seg(627.5,878.5,318.75),seg(0,627.5,700.25)];
const items=parts.map((p,i)=>({group:'Metal',name:'Özel saçak omegası',size:'100 × 2800 mm',source:{id:'omega:'+i,point:p.point,omegaRule:{rule:'eave2800-shared-v1',lengthCm:p.lengthCm,axis:p.axis,widthMm:100}}}));
const plan=C.specialSheetPlan(parts);
assert.deepEqual(Array.from(plan.runs,r=>[r.len,r.joints,r.lapMm,r.full,r.tail]),[[8785,3,300,3,1285],[2510,0,0,0,2510],[6275,2,300,2,1275]]);
assert.deepEqual(C.specialSheetPlan(parts.slice().reverse()),plan);
assert.equal(plan.count,7);assert.equal(plan.grossMm,19070);assert.equal(plan.leftoverMm,530);
assert.equal(plan.bins[1].used,2560);assert.equal(plan.joints,5);
assert.equal(C.eaveCutPlan(parts).leftoverMm,2030);
const run=(...lens)=>C.specialSheetPlan(lens.map((x,i)=>seg(0,x/10,i*100)));
assert.equal(run(2800).joints,0);assert.equal(run(2800,2100).joints,0);
assert.equal(run(2801).joints,1);assert.equal(run(5600).joints,2);
for(const lap of [150,170,200,230,250,300]){
 const single=run(5600-lap);
 assert.equal(single.count,2);assert.equal(single.runs[0].lapMm,lap);
 assert.equal(single.full,2);assert.equal(single.leftoverMm,0);
 const shared=run(4100,4300-2*lap);
 assert.equal(shared.count,3);assert.equal(shared.joints,2);
 assert(shared.runs.every(r=>r.lapMm===lap));assert.equal(shared.leftoverMm,0);
}
assert.equal(run(5460).count,2);assert.equal(run(5460).review,true);
assert.equal(run(5460).runs[0].lapMm,140);
assert.equal(run(5425,5330).lapTotalMm,445);
assert.equal(C.specialSheetPlan([seg(0,150,0),seg(150,310,0)]).joints,1);
assert.equal(C.specialSheetPlan([seg(0,150,0),seg(160,320,0)]).joints,0);
assert.equal(C.specialSheetPlan([seg(0,150,0),{...seg(150,320,0),veranda:true}]).joints,0);
assert.throws(()=>run(0));
for(let i=1;i<=180;i++){
 const lens=Array.from({length:i%11+1},(_,j)=>((i*39+j*51)%1147+1)*62.75);
 const report=run(...lens);
 assert.equal(report.count,report.full+report.bins.length);
 assert.equal(report.count*2800,report.grossMm+report.leftoverMm);
 assert.equal(report.grossMm,lens.reduce((n,x)=>n+x,0)+report.lapTotalMm);
 assert.equal(report.leftoverMm,report.bins.reduce((n,b)=>n+b.leftoverMm,0));
 assert(report.bins.every(b=>b.used<=2800&&b.leftoverMm>=0));
 for(const r of report.runs){
  assert.equal(r.joints,r.full+Number(!!r.tail)-1);
  assert.equal(r.grossMm,r.full*2800+r.tail);
  assert.equal(r.grossMm-r.joints*r.lapMm,r.len);
  assert(r.joints?r.lapMm>0&&r.lapMm<=300:r.lapMm===0);
  assert(!r.tail||r.tail>r.lapMm);
 }
}
const get=(input=items,c)=>C.build(input,c,300,'mixed',true).rows;
const rows=get(),sheet=rows.find(r=>r.name==='Özel saçak sacı');
assert.equal(sheet.qty,7);assert.equal(sheet.spare,0);assert.equal(sheet.leftoverMm,530);
assert(!rows.some(r=>r.name==='Saçak sacı'));
assert.equal(C.build(items).rows.find(r=>r.name==='Saçak sacı').qty,8);
assert(C.csv(rows).includes('3 ek × 300 mm'));assert(C.csv(rows).includes('Boy 7'));
const cfg={manual:[],adjustments:[{key:sheet.key,basis:sheet.basis,qty:9,referenceId:'',reason:'Ek sevk'}]};
assert.equal(get(items,cfg).find(r=>r.key===sheet.key).qty,9);
assert.equal(get(items.slice(1),cfg).find(r=>r.key===sheet.key).qty,null);
const beam={...items[0],eaveAxis:'y',name:'Saçak omegası',size:'100 × 2500 mm',source:{...items[0].source,omegaRule:{rule:'top-omega250-v2',lengthCm:497,trussAxis:null,roofContact:'eave'}}};
assert.equal(get([beam]).find(r=>r.key===sheet.key).qty,2);
assert.equal(get([{...beam,eaveAxis:null}]).find(r=>r.key===sheet.key).qty,null);
console.log('PASS 269 · sheet stock, joints, variable and shared laps, split spans, edits, CSV and 180 material balances');
