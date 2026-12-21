// Run with Node and the Plan Studio engine. Synthetic panel joints only.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8').replaceAll('\r\n','\n');
const mark=engine.indexOf('root.LoadingCore=api');
const ctx={};vm.runInNewContext(engine.slice(engine.lastIndexOf('(function(root,factory)',mark),engine.indexOf('\n});',mark)+4),ctx);
const C=ctx.LoadingCore;
for(const name of ['H','Üçlü H','Dörtlü H']){
 const joints=['j1','j2','j3'].map(id=>({group:'Metal',name,size:'280 cm',source:{id,hRule:{ear:false,dowel:true}}}));
 const original=C.build(joints).rows[0],{key,basis}=original;
 const config={adjustments:[{key,basis,qty:4,reason:'Bu sevkiyata bir yedek',referenceId:''}],manual:[]};
 const row=(cfg,p=joints)=>C.build(p,cfg).rows[0];
 assert.equal(C.shipment(row(config)).spare,null);
 const adjusted=JSON.parse(JSON.stringify(config));
 adjusted.adjustments[0].hSpare=1;
 const r=row(adjusted);
 assert.equal(r.qty,4);assert.equal(r.calculated,3);assert.equal(r.sources.length,3);
 assert.equal(C.shipment(r).base,3);assert.equal(C.shipment(r).spare,1);
 assert.equal(C.shipment(row(adjusted,joints.slice().reverse())).spare,1);
 const stale=row(adjusted,joints.slice(1));
 assert(stale.stale);assert.equal(stale.qty,null);assert.equal(C.shipment(stale).spare,null);
 assert.equal(row(null).qty,3);assert.equal(C.shipment(row(null)).spare,0);
 assert.equal(C.build([],adjusted).orphan.length,1);
 for(const bad of [-1,0,2,0.5,4,'1'])assert.throws(()=>row({manual:[],adjustments:[{...adjusted.adjustments[0],hSpare:bad}]}));
}
assert(!C.canSetHSpare({group:'Metal',name:'H',sources:[{hRule:{ear:null}}],unit:'adet',calculated:1}));
console.log('PASS H project spare, totals, legacy adjustments, stale geometry, reset and invalid quantities');
