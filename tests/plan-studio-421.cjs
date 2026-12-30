const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-421.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Makas denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denemesi');
const f=await(await p.$('iframe.active')).contentFrame();


// Sentetik açık uçlar. Müşteri dosyasına ihtiyaç duymaz.
await f.evaluate(()=>{
 const n=[[0,0],[512,0],[512,386],[0,386],[190,245],[190,119.5],[300,260],[425.5,260]].map(([x,y],i)=>({id:'n'+i,x,y}));
 const s=n.slice(0,4).map((v,i)=>({id:'s'+i,n1:v.id,n2:n[(i+1)%4].id,k:10,dis:true}));
 s.push({id:'s4',n1:'n4',n2:'n5',k:6,kSabit:true,dis:false},{id:'s5',n1:'n6',n2:'n7',k:10,kSabit:true,dis:false});
 Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Makas denemesi',ky:250,dy:300,fire:10,catiYon:'yatay',
 opt:{...PlanProject.DEFAULT_OPTIONS,dis:10,ic:6},n,s,e:[],r:[],fixtures:[]});
 Studio.fit();draw();CommandUI.syncGroup('frame');
});
const hit=async(x,y)=>{
 const v=await f.evaluate(([x,y])=>toCv(x,y),[x,y]),box=await f.locator('#cv').boundingBox();
 return [v.x+box.x,v.y+box.y];
};
const check=()=>f.evaluate(()=>{
 const issues=[],rows=LoadingList.calculate().rows;
 const parts=JobSpec.structure(issues).filter(t=>t.openingPost);
 const state=PostLayout.rows().filter(l=>l.openingPost);
 const doc=PlanExport.makeDxf(),paper=JSON.stringify(PlanExport.record(1));
 return {items:state.map(l=>[l.x,l.y,l.side,l.z,l.openingNode||null]),issues,
  fit:parts.map(t=>t.extra),qty:rows.filter(r=>/^Kutu profil · /.test(r.name)).map(r=>[r.size,r.qty]),
  u:rows.filter(r=>/Çektirme U|flanş|bağlantı U/i.test(r.name)).map(r=>[r.name,r.size,r.calculated,r.qty]),
  plot:paper.includes('DIREK'),dxf:doc.includes('ACIKLIK_DIREGI_60'),client:PlanExport.clientPosts().posts,
  alert:document.getElementById('pd-receiver').innerText};
});
const before=await check();assert.deepEqual(before.items,[]);assert(!before.dxf&&!before.plot);
assert(before.u.length);
await f.click('#t-frame-opening');await p.mouse.click(...await hit(190,119.5));
let r=await check();assert.deepEqual(r.items,[[190,116.5,60,250,'n5']]);
assert.deepEqual(r.u,before.u);assert.deepEqual(r.qty,[['60 × 60 × 2500 mm',1]]);
assert.match(r.fit[0],/vidalar/);assert(r.dxf&&r.plot);assert.equal(r.client.length,1);
await f.click('#pd-100');r=await check();assert.deepEqual(r.items,[[190,114.5,100,250,'n5']]);
assert.match(r.alert,/Kesitler farklı/);assert.match(r.fit[0],/imalat teyidi/);assert.doesNotMatch(r.fit[0],/vidala/);
assert(r.issues.some(t=>t.includes('Kesitler farklı')));assert.deepEqual(r.u,before.u);
await f.click('#pd-60');
await f.fill('#pd-top','200');await f.click('#pd-apply');r=await check();
assert.match(r.fit[0],/Yükseklikler farklı/);assert.doesNotMatch(r.fit[0],/vidala/);
await f.fill('#pd-top','250');await f.click('#pd-apply');
await f.click('#pd-remove');assert.deepEqual((await check()).items,[]);
await p.keyboard.press('Control+z');assert.deepEqual((await check()).items,[[190,116.5,60,250,'n5']]);
await f.evaluate(()=>{Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));Studio.fit();draw();CommandUI.syncGroup('frame')});
r=await check();assert.match(r.fit[0],/vidalar/);assert.deepEqual(r.u,before.u);assert(r.dxf&&r.plot);
await f.click('#t-frame-opening');await f.click('#pd-100');await p.mouse.click(...await hit(366,175));
r=await check();assert.equal(r.items.length,2);assert.equal(r.items[1][2],100);assert.equal(r.items[1][4],null);
assert.match(r.fit[1],/Serbest konum/);assert.deepEqual(r.u,before.u);
const probe=await f.evaluate(()=>{
 const P=PostLayout;
 let blocked=false;
 try{P.edit(()=>P.create({x:190,y:165},60,250,true))}catch(e){blocked=/duvarla/.test(e.message)}
 const ends=P.openingEnds(100).filter(e=>e.width===100);
 const t=P.list().find(p=>p.side===10);
 const hits=[];
 for(const e of ends){
  P.edit(()=>P.update(t,e,100,250));
  const l=P.rows()[t.i];hits.push([l.x,l.y,l.openingNode,!!P.openingJoint(l).warning]);
 }
 const o=P.openingEnds(60).find(e=>e.id==='n4');
 P.edit(()=>P.update(t,o,60,250));const l=P.rows()[t.i];
 hits.push([l.x,l.y,l.openingNode,!!P.openingJoint(l).warning]);
 P.edit(()=>P.update(t,{x:363,y:181},60,250));
 return {blocked,hits,unbound:!l.openingNode&&P.openingJoint(l).note.includes('Serbest')};
});
assert(probe.blocked&&probe.unbound);assert.deepEqual(probe.hits,[[295,260,'n6',false],[430.5,260,'n7',false],[190,248,'n4',false]]);
assert.deepEqual((await check()).u,before.u);
assert.deepEqual(errors,[]);
console.log('PASS 421 · Açıklık direği, dört uç, kesit, U, çıktı, kayıt, geri alma');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
