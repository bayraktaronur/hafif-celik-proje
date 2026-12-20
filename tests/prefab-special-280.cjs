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
const edge=(a,b,zoneId='bay',group='main',rise=18)=>({
 type:'step',zoneId,group,p:{x:0,y:a,z:400+rise},q:{x:0,y:b,z:400},stepBase:[330-a*.25,330-b*.25]
});
function test(edges,expected){
 const model={edges},stock=bridge.specialRidgeStock(model);
 assert.equal(JSON.stringify(stock),JSON.stringify(standalone.specialRidgeStock(model)));
 if(!expected)return assert.equal(stock,null);
 assert.deepEqual(Array.from(stock.runs,r=>[r.lengthMm,r.qty,r.review]),expected);
 assert.equal(stock.stockMm,2500);assert.equal(stock.spare,0);
 assert.equal(stock.qty,expected.reduce((s,r)=>s+r[1],0));
 return stock;
}
const first=edge(0,110),other=edge(110,200),backwards=edge(200,110);
const plan=test([first,other,backwards,edge(90,150)],[[2061.553,1,false]]);
assert.equal(plan.runs[0].p[2],3300);assert.equal(plan.runs[0].q[2],2800);
test([edge(0,110,'bay','main',250),other],[[2061.553,1,false]]);
test([edge(0,100),edge(110,210)],[[1030.776,1,false],[1030.776,1,false]]);
test([edge(0,100),edge(0,100,'other'),edge(0,100,'bay','other')],Array(3).fill([1030.776,1,false]));
test([{...first,type:'ridge'},{...first,stepBase:undefined},{...first,stepBase:[NaN,1]},
 {...first,stepBase:[420,300]},{...first,stepBase:[418,400]},edge(10,10)],null);
test([{...edge(0,250),stepBase:[418,418-18]}],null);
test([{...edge(0,250),stepBase:[400,400]}],[[2500,1,false]]);
test([{...edge(0,251),stepBase:[345,345]}],[[2510,2,true]]);
const simple=R.defaults({type:'besik',w:600,d:420,eaves:[45,45,45,45],pitch:22,layers:[],material:'metal'});
const outline=[[0,0],[980,0],[980,440],[635,440],[635,870],[0,870]].map(([x,y])=>({x,y}));
const z={...simple,w:980,d:870,datum:'trim',edgeEaves:Array(6).fill(45),outline,production:{role:'main',parentId:'',relative:0}};
function calc(z,cfg,override){
 const model=R.calculate([z],[],true);
 if(override)model.edges=override;
 return bridge.append({rows:[],orphan:cfg?.adjustments||[]},{zones:[z],model,frames:[]},cfg,L);
}
const special=(...args)=>calc(...args).rows.find(r=>r.name==='Özel mahya');
assert.equal(special(simple),undefined);
for(const angle of [0,30,90,180,270]){
 const zone={...z,angle},r=special(zone);
 assert.equal(r.calculated,2);assert.equal(r.qty,null);
 assert.equal(r.sources[0].ridgeStock.runs.length,1);
 assert.match(r.warning,/ek payını doğrulayın/);
}
const shortBay=outline.map(v=>({...v,y:v.y===440?300:v.y}));
for(const angle of [0,30,90,180,270]){
 const row=special({...z,angle,outline:shortBay});
 assert.equal(row.qty,1);
 assert.equal(row.sources[0].ridgeStock.runs.length,1);
 assert.equal(row.sources[0].ridgeStock.netMm,Math.round(Math.hypot(1950,1950*.22)*1000)/1000);
}
const r=special(simple,undefined,[first,other]);
assert.equal(r.calculated,1);assert.equal(r.qty,1);assert.equal(r.spare,0);assert.equal(L.shipment(r).base,1);
const cfg={manual:[],adjustments:[{key:r.key,basis:r.basis,qty:2,reason:'Saha talebi',referenceId:''}]};
assert.equal(special(simple,cfg,[first,other]).qty,2);
assert.equal(special(simple,cfg,[first]).qty,null);
assert.equal(calc(simple,cfg).orphan.length,1);
assert.equal(calc(simple,cfg,[first]).orphan.length,0);
console.log('Özel mahya · B eğimi, ortak hat, kot, açı, stok, eski onay ve yükleme OK');
