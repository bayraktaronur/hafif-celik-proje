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
const poly=[[0,0],[900,0],[900,320],[630,320],[630,710],[0,710]].map(p=>pt(...p));
for(const angle of [0,90,180,270]){
 const z={type:'besik',x:-35,y:73,w:900,d:710,outline:poly,angle};
 const axis=angle%180?'y':'x';
 const test=(a,b,roofs=[z])=>C.omegaDirection(R,roofs,R.transform(z,a),R.transform(z,b));
 assert.equal(test(pt(5,5),pt(895,5)),axis);
 assert.equal(test(pt(895,315),pt(635,315)),axis);
 assert.equal(test(pt(5,705),pt(625,705)),axis);
 assert.equal(test(pt(630,320),pt(630,705)),axis);
 assert.equal(test(pt(640,380),pt(850,380)),null);
 assert.equal(test(pt(300,380),pt(850,380)),null);
}
const notch={x:0,y:0,w:600,d:500,angle:0,outline:[[0,0],[600,0],[600,500],[155,500],[155,130],[150,130],[150,500],[0,500]].map(p=>pt(...p))};
assert.equal(C.omegaDirection(R,[notch],pt(5,250),pt(595,250)),null);
const seg=(start,end,y)=>({lengthCm:end-start,axis:'x',point:pt((start+end)/2,y)});
const parts=[seg(0,313.75,0),seg(313.75,502,0),seg(502,878.5,0),seg(627.5,878.5,318.75),seg(0,627.5,700.25)];
const plan=C.eaveCutPlan(parts);
assert.deepEqual(Array.from(plan.runs,t=>t.len),[8785,2510,6275]);
assert.equal(plan.lengthCm,1757);assert.equal(plan.full,5);assert.equal(plan.count,7);
assert.equal(plan.leftoverMm,2030);assert.deepEqual(Array.from(plan.bins[1].parts,p=>p.cutMm),[675,385]);
assert.deepEqual(C.eaveCutPlan([...parts].reverse()),plan);
assert.equal(C.eaveCutPlan([seg(0,150,0),seg(160,310,0),seg(0,150,50)]).count,3);
assert.equal(C.eaveCutPlan([seg(0,150,0),seg(150,300,0),seg(0,150,50)]).count,2);
assert.equal(C.eaveCutPlan([seg(0,100,0),{...seg(100,200,0),veranda:true}]).runs.length,2);
assert.equal(C.eaveCutPlan([seg(0,280,0)]).bins.length,0);
assert.equal(C.eaveCutPlan([seg(0,280.01,0)]).count,2);
assert.throws(()=>C.eaveCutPlan([seg(0,0,0)]));
for(let i=1;i<=75;i++){
 const input=Array.from({length:i%12+1},(_,j)=>({axis:'y',point:pt(j*125.5,0),lengthCm:((i*39+j*51)%247+1)*6.275}));
 const report=C.eaveCutPlan(input);
 assert(report.bins.every(b=>b.used<=2800.000001&&b.leftoverMm>=0));
 assert(Math.abs(report.count*2800-report.leftoverMm-input.reduce((n,r)=>n+r.lengthCm*10,0))<1e-6);
}
const items=parts.map((p,i)=>({group:'Metal',name:'Özel saçak omegası',size:'100 × 2800 mm',source:{id:'omega:'+i,point:p.point,omegaRule:{rule:'eave2800-shared-v1',lengthCm:p.lengthCm,axis:p.axis,widthMm:100}}}));
const rows=C.build(items).rows,r=rows.find(r=>r.name==='Özel saçak omegası');
assert.equal(r.qty,7);assert.equal(r.spare,0);assert.equal(r.leftoverMm,2030);
assert.equal(rows.find(r=>r.name==='Saçak sacı').qty,8);
assert(r.cutting.includes('675 mm + Hat 1 385 mm'));assert(C.csv(rows).includes('Boy 7'));
const cfg={manual:[],adjustments:[{key:r.key,basis:r.basis,qty:10,referenceId:'',reason:'Ek sevk'}]};
const manual=C.build(items,cfg).rows;
assert.equal(manual.find(t=>t.key===r.key).qty,10);
assert.equal(manual.find(t=>t.name==='Saçak sacı').qty,8);
assert.equal(C.build(items.slice(1),cfg).rows.find(t=>t.key===r.key).qty,null);
console.log('PASS 268 · recessed roof boundaries, common cuts, rotation, beam separation, stock, sheet, edits and CSV');
