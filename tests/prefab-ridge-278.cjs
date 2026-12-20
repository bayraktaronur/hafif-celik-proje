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
const edge=(lo,hi,zoneId='a',group='same',z=350)=>({type:'ridge',group,zoneId,p:{x:lo,y:0,z},q:{x:hi,y:0,z}});
function test(edges,expected){
 const model={edges,layerTotals:['a','b'].map(zoneId=>({zoneId,layer:'osb',pieces:2}))};
 const plan=bridge.osbRidgeStock(model);
 assert.equal(JSON.stringify(plan),JSON.stringify(standalone.osbRidgeStock(model)));
 if(!expected)return assert.equal(plan,null);
 assert.deepEqual(Array.from(plan.runs,r=>[r.lengthMm,r.qty,r.shortMm]),expected);
 assert.equal(plan.qty,expected.reduce((n,r)=>n+r[1],0));
 assert.equal(plan.stockMm,2500);assert.equal(plan.lapMm,0);assert.equal(plan.spare,0);
}
test([edge(0,250),edge(250,507.5,'b'),edge(200,0)],[[5075,2,75]]);
test([edge(0,507.6)],[[5076,3,0]]);
test([edge(0,760)],[[7600,4,0]]);
test([edge(0,2)],[[20,1,0]]);
test([edge(0,251.5),edge(260,512)],[[2520,1,20],[2515,1,15]]);
test([edge(0,220),edge(0,220,'a','other')],[[2200,1,0],[2200,1,0]]);
test([edge(0,235),edge(0,235,'b','same',338)],[[2350,1,0],[2350,1,0]]);
test([edge(0,250),edge(250,500,'none')],[[2500,1,0]]);
test([{...edge(0,400),type:'hip'},edge(0,400,'none')],null);
const osb={...R.LAYERS.find(l=>l.id==='osb')};
const simple=R.defaults({type:'besik',layers:[osb],w:705,d:560,eaves:[25,25,25,25],material:'trapez'});
function rows(z,cfg){
 const model=R.calculate([z],[],true);
 return bridge.append({rows:[],orphan:[]},{zones:[z],model,frames:[]},cfg,L).rows;
}
const cap=(z,cfg)=>rows(z,cfg).find(r=>r.name==='OSB mahyası');
for(const angle of [0,30,90,180,270]){
 const z={...simple,angle},r=cap(z);
 assert.equal(r.qty,3);assert.equal(r.calculated,3);assert.equal(r.spare,0);
 assert.equal(L.shipment(r).base,3);assert.equal(r.sources[0].ridgeStock.runs[0].shortMm,50);
 assert.equal(rows(z).find(r=>r.name==='Düz mahya').size,'2800 mm');
 assert.equal(rows(z).find(r=>r.name==='OSB — alt katman').spare,1);
}
assert.equal(cap({...simple,layers:undefined}).qty,3);
assert.equal(cap({...simple,layers:[]}),undefined);
assert.equal(cap({...simple,layers:[{...R.LAYERS.find(l=>l.id==='membran')}]}),undefined);
assert.equal(cap({...simple,type:'tek'}),undefined);
const {basis,key}=cap(simple),cfg={manual:[],adjustments:[{key,basis,qty:4,reason:'Saha talebi',referenceId:''}]};
assert.equal(cap(simple,cfg).qty,4);
assert.equal(cap({...simple,w:715},cfg).qty,null);
console.log('OSB mahyası · kesintisiz hat, tolerans, çatı grubu, katman ve manuel sevk OK');
