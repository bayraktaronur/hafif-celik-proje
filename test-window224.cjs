const fs=require('fs'),assert=require('assert/strict'),path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const repo=__dirname;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{const p=await b.newPage({viewport:{width:1700,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(repo+'/taslaklar/odak-atolyesi/prefabrik-224.html').href);
const source=JSON.parse(fs.readFileSync(process.argv[2]));
await p.evaluate(d=>{Studio.loadProject(d);Studio.fit();},source);
const capture=()=>({panels:pfAnaliz().runs.flatMap(r=>r.slots.map(p=>[r.ax+r.ux*p.a,r.ay+r.uy*p.a,r.ux,r.uy,p.w,p.k])).sort(),bag:panelMetraj().bag});
for(const x of [900,960]){
 await p.evaluate(d=>{Studio.loadProject(d);Studio.fit();},source);const before=await p.evaluate(()=>Studio.state()),geometry=await p.evaluate(capture);
 await p.evaluate(x=>{const r=pfAnaliz().runs.find(r=>r.ux>.9&&Math.abs(r.ay-1066.75)<.1&&r.ax<x&&r.ax+r.L>x),it=r.items.find(it=>x-r.ax>=it.off&&x-r.ax<=it.off+it.L);openModal('pencere',it.seg,{x,y:1066.75},{x,y:1066.75});},x);
 await p.fill('#mEn','120');await p.fill('#mYuk','120');await p.evaluate(()=>modalOk());
 const after=await p.evaluate(()=>Studio.state());assert.equal(after.e.length,before.e.length+1,await p.locator('#toast').textContent());assert.deepEqual(await p.evaluate(capture),geometry);assert.equal(await p.evaluate(()=>Studio.openingError(G.elemanlar.at(-1))),null);
 const el=await p.evaluate(()=>{const e=G.elemanlar.at(-1),s=getSeg(e.segId),a=getNode(s.n1),b=getNode(s.n2);return{en:e.en,x:a.x+(b.x-a.x)*e.t};});console.log('PASS 120 window',x,el);
 await p.evaluate(()=>geriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),before);await p.evaluate(()=>ileriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),after);await p.evaluate(()=>Studio.flush());await p.reload();assert.deepEqual(await p.evaluate(()=>Studio.state()),after);
 await p.evaluate(()=>{const e=G.elemanlar.at(-1);openModal('pencere',getSeg(e.segId),{x:940,y:1066.75},{x:940,y:1066.75});document.getElementById('mEn').value=120;modalOk();});assert.deepEqual(await p.evaluate(()=>Studio.state()),after);console.log('PASS overlap rejection');
}
for(const reverse of [false,true])for(const en of [160,400]){
 await p.evaluate(({d,reverse})=>{Studio.loadProject(d);if(reverse)for(const s of G.segs){[s.n1,s.n2]=[s.n2,s.n1];for(const e of G.elemanlar.filter(e=>e.segId===s.id))e.t=1-e.t-e.en/_segLen(s);}detectRooms();Studio.fit();},{d:source,reverse});
 const before=await p.evaluate(()=>Studio.state());
 await p.evaluate(()=>{const x=970,r=pfAnaliz().runs.find(r=>Math.abs(r.ax-815.75)<.1&&Math.abs(r.ay-1066.75)<.1&&r.ux>.9),it=r.items.find(it=>x-r.ax>=it.off&&x-r.ax<=it.off+it.L);openModal('pencere',it.seg,{x,y:1066.75},{x,y:1066.75});});
 await p.fill('#mEn',String(en));await p.fill('#mYuk','120');await p.evaluate(()=>modalOk());
 const after=await p.evaluate(()=>Studio.state());
 if(en===400){assert.deepEqual(after,before);console.log('PASS real junction limit rollback',reverse);}
 else {assert.equal(after.e.length,before.e.length+1,await p.locator('#toast').textContent());assert.equal(await p.evaluate(()=>Studio.openingError(G.elemanlar.at(-1))),null);assert.ok(await p.evaluate(()=>pfRunOf(getSeg(G.elemanlar.at(-1).segId)).run.slots.some(p=>Math.abs(p.w-166)<.01)));console.log('PASS 166 cm wide panel',reverse);}
}
assert.deepEqual(errors,[]);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
