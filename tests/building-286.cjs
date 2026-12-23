// node tests/building-286.cjs [--browser]    (Playwright + BROWSER_PATH for a system browser)
const path=require('node:path'), assert=require('node:assert/strict'), {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const C=require(path.join(root,'building-core.js'));
const plan={v:'5',sistem:'prefabrik',opt:{h:260},n:[],s:[],e:[],r:[],loading:{adjustments:[],manual:[{name:'Deneme'}]},roofs:[{id:'r1'}],projectName:'Deneme'};
const b=C.unpack(plan);
C.add(b,{kind:'empty',panel:'Pres',roof:'move'});
const a=b.spans[0];Object.assign(a,{box:{x:50,y:-12,w:600,h:400},pitch:100,stock:99,
 widths:[100,50,100,100,100,50,100],holes:[{x:150,y:0,w:150,h:100,name:'Test'}]});
const m=C.layout(a);
assert.equal(m.area,22.5);assert.equal(m.parts.filter(p=>p.step).length,1);
assert.equal(m.parts.filter(p=>p.h===300).length,1);assert.equal(m.parts.filter(p=>p.stock===495).length,2);
assert.equal(m.holes[0].x,200);
const rotated=C.layout({...a,dir:'x',box:{x:0,y:0,w:400,h:600},holes:[{x:0,y:150,w:100,h:150,name:'Test'}]});
assert.equal(rotated.area,m.area);assert.equal(rotated.parts.length,m.parts.length);
assert.equal(C.layout({...a,holes:a.holes.concat(a.holes)}).area,22.5);
assert.equal(C.layout({...a,widths:[60]}).parts.length,0);
assert.equal(C.layout({...a,holes:[{x:0,y:0,w:1000,h:20}]}).parts.length,0);
assert.equal(b.levels[0].plan.roofs.length,0);assert.equal(b.levels[1].plan.roofs[0].id,'r1');
assert.equal(b.levels[1].plan.loading.manual.length,0);
a.confirmed=true;
const approved=C.pack(b);assert(C.unpack(approved).spans[0].confirmed);
approved.opt.h=300;assert(!C.unpack(approved).spans[0].confirmed);
C.add(b,{kind:'shell'});assert.deepEqual(C.heights(b).map(h=>h.base),[0,281.6,563.2]);
assert.throws(()=>C.add(b));const saved=C.pack(b);C.validate(saved,d=>d);
assert.throws(()=>C.validate({...saved,building:{...saved.building,active:9}},d=>d));
C.removeTop(b);C.removeTop(b);assert.equal(C.pack(b).v,'5');assert.throws(()=>C.removeTop(b));
console.log('Kat, kot, boşluk, doğrultu, şase ve teyit testleri geçti.');
async function browser(){
 const {chromium}=require('playwright');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-webgl','--disable-background-networking']});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:950}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:/,r=>r.abort());
  await page.goto(pathToFileURL(path.join(root,'prefabrik-286.html')).href);
  await page.waitForTimeout(300);
  await page.evaluate(()=>{if(!G.segs.length)Studio.demo()});
  const a=await page.evaluate(()=>[Studio.state().v,G.segs.length,LoadingList.calculate().rows.length]);
  assert.equal(a[0],'5');assert(a[1]>0);
  await page.click('#bOpen');await page.selectOption('#bKind','all');await page.selectOption('#bGround','Karkaslı');await page.selectOption('#bType','Pres');
  const click=name=>page.locator('#buildingDialog [data-action="'+name+'"]').first().click({timeout:5000});
  await click('add');await click('tab1');await click('tab2');await click('tab3');await click('tab4');await click('tab0');await click('split');
  await page.waitForFunction(()=>RoofStudio.buildingStats()?.counts.length===2);
  assert.equal(await page.evaluate(()=>RoofStudio.buildingStats().mode),'split');
  await page.selectOption('#bMode','frames');await page.waitForFunction(()=>RoofStudio.buildingStats()?.mode==='frames');
  const test=await page.evaluate(()=>{
   RoofStudio.close();const B=BuildingStudio,C=BuildingCore;
   const n=G.segs.length;
   geriAl();const one=!G.building;ileriAl();const two=G.building?.levels.length===2;
   B.activate(0);const s=Studio.snapshot();
   const r=B.report(),clean=s===Studio.snapshot();
   const book=LoadingXlsx.create([],{},B.book(r)),plant=r.cuts.filter(c=>c.where!=='Ara kat 1');
   const unique=new Set(plant.map(x=>x.id)).size===plant.length;
   B.transaction(b=>C.add(b,{kind:'empty'}));
   const v=Studio.state();Studio.loadProject(JSON.parse(JSON.stringify(v)));
   const noWalls=!G.segs.length,spans=B.report().assemblies.length;
   B.activate(0);const count=G.segs.length;
   const restored=BuildingCore.pack({...B.current(),spans:[],posts:[],levels:B.current().levels.slice(0,1)});
   Studio.loadProject(restored);return [n,one,two,clean,book.length>500,unique,noWalls,spans,count,LoadingList.calculate().rows.length];
  });
  assert.deepEqual(test,[a[1],true,true,true,true,true,true,2,a[1],a[2]]);
  assert.deepEqual(errors,[]);console.log('Tek kat, üç kat, geri/ileri, kayıt, 3D, Excel ve benzersiz parçalar geçti.');
 }finally{await browser.close()}
}
if(process.argv.includes('--browser'))browser().catch(e=>{console.error(e);process.exitCode=1});
