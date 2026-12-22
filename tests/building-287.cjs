// node tests/building-287.cjs [--browser]   Set BROWSER_PATH for a system Chromium.
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const C=require(path.join(root,'building-core.js'));
const ext={yaw:331,pitch:3,color:'#282828',band:'#e0e0df',rail:'glass'};
const b=C.unpack({v:'5',sistem:'prefabrik',opt:{h:250},n:[],s:[],e:[],r:[],roofs:[],projectName:'Deneme'});
C.add(b,{kind:'empty'});
const save=C.pack({...b,exterior:ext});
C.validate(save,d=>d);
assert.deepEqual(C.unpack(save).exterior,ext);
for(const bad of [{yaw:361},{pitch:90},{color:'123456'},{rail:'x'}, {band:null}]){
 assert.throws(()=>C.validate(C.pack({...b,exterior:{...ext,...bad}}),d=>d),/Cephe/);
}
console.log('Cephe verisi ve kayıt denetimi geçti.');
async function browser(){
 const {chromium}=require('playwright');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-webgl','--disable-background-networking']});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:950}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:/,r=>r.abort());
  await page.goto(pathToFileURL(path.join(root,'prefabrik-287.html')).href);await page.waitForTimeout(300);
  const res=await page.evaluate(ext=>{
   if(!G.segs.length)Studio.demo();
   const b=BuildingCore.unpack(Studio.state());
   BuildingCore.add(b,{kind:'all',roof:'move'});
   const before=BuildingCore.pack(b);Studio.loadProject(before);
   const count=BuildingStudio.report().rows.length;
   b.exterior=ext;
   Studio.loadProject(BuildingCore.pack(b));
   const doc=Studio.state(),same=count===BuildingStudio.report().rows.length;
   Studio.loadProject(JSON.parse(JSON.stringify(doc)));
   SingleStorey.show('model');
   return [doc.revision,same];
  },ext);
  assert.deepEqual(res,['5.9.287',true]);
  await page.waitForFunction(()=>RoofStudio.buildingStats()?.mode==='all',null,{timeout:8000});
  assert.equal(await page.evaluate(()=>RoofStudio.getCamera().yaw),ext.yaw);
  assert.equal(await page.evaluate(()=>{
   RoofStudio.setCamera({...RoofStudio.getCamera(),yaw:76});RoofStudio.repaint();
   return RoofStudio.getCamera().yaw;
  }),76);
  await page.selectOption('#bMode','frames');await page.click('#bFacade');
  assert.deepEqual(await page.evaluate(()=>[RoofStudio.buildingStats().mode,RoofStudio.getCamera().yaw]),['all',ext.yaw]);
  assert.deepEqual(errors,[]);console.log('Katlı bina, cephe, serbest kamera ve metraj kontrolü geçti.');
 }finally{await browser.close()}
}
if(process.argv.includes('--browser'))browser().catch(e=>{console.error(e);process.exitCode=1});
