// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-351.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  d.opt.frameLines=[{x:0,y:873.25,x2:637.5,y2:873.25,count:3,beam:true,planFrame:true,z:240,w:100,h:100,profile:'Kutu',side:100,post:'Kutu'}];
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const wait=()=>page.waitForTimeout(300);
 await wait();
 const hit=async(button='left')=>{
  const b=await L('#cv').boundingBox(),p=await run(w=>w.toCv(318.75,781.75));
  await page.mouse.click(b.x+p.x,b.y+p.y,{button});await wait();
 };
 const area=()=>run(w=>w.VerandaArea.total());
 const physical=()=>run(w=>{
  const d=w.Studio.state();for(const l of d.opt.frameLines)delete l.verandaFace;
  return [d.n,d.s,d.e,d.r,d.opt.frameLines,d.opt.postWalls,d.roofs,d.foundation,
   w.LoadingList.calculate().rows.map(r=>[r.key,r.qty,r.calculated,r.unit,r.basis])];
 });
 const before=await physical();assert.equal(await area(),0);
 const upload=async(key,color)=>{
  const data=await page.evaluate(bg=>{
   const c=document.createElement('canvas');c.width=500;c.height=160;
   const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(10,20,130,120);
   ctx.font='bold 56px Arial';ctx.fillText('DENEME',173,100);
   return c.toDataURL().split(',')[1];
  },color);
  await L('#pb-file-'+key).setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')});
  await L('#pbSave:enabled').waitFor();await wait();
 };
 const select=(k,v)=>L('#psLogos [name='+k+']').selectOption(v);
 const slider=(k,v)=>L('#psLogos [name='+k+']').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input'))},v);
 const brand=()=>run(w=>w.Studio.state().sheetInfo);
 const initial=await brand();
 const open=async()=>{await run(w=>w.PlanExport.open('pdf'));await click('#sheetBrand')};
 const toWater=()=>click('#psLogos [data-slot=water]');
 await open();
 assert.equal(await L('#psLogos [name=water]').inputValue(),'off');
 await upload('logo','#123456');
 await click('.pb-foot [data-cancel]');await click('#exportCancel');
 assert.deepEqual(await brand(),initial);
 await open();
 await upload('logo','#123456');await upload('partnerLogo','#004080');
 await select('order','partner');await select('align','right');
 await slider('size',76);await slider('split',62);
 await toWater();await upload('waterLogo','#de0055');await upload('waterPartner','#497e8f');
 await select('pages','plan');await slider('opacity',21);await slider('width',43);
 await select('position','down');await slider('waterSplit',33);
 await click('#pbSave');await click('#exportCancel');
 const first=await brand();
 assert.equal(new Set(['logo','partnerLogo','waterLogo','waterPartner'].map(k=>first[k].join(''))).size,4);
 assert.deepEqual([first.branding.header,first.branding.water,first.branding.order,first.branding.waterOrder],['both','both','partner','main']);
 assert.deepEqual(await physical(),before);
 await run(w=>w.geriAl());assert.deepEqual(await brand(),initial);
 await run(w=>w.ileriAl());assert.deepEqual(await brand(),first);
 const samples=await run(async w=>{
  const d=w.Studio.state(),info=d.sheetInfo,B=w.PlanBrand;
  const header=B.boxes(info,'header'),mark=B.boxes(info,'water','plan');
  const canvas=w.document.createElement('canvas'),ctx=canvas.getContext('2d');
  const draws=[];ctx.drawImage=(img,x,y,width,height)=>draws.push([img.src,x,y,width,height,ctx.globalAlpha]);
  await w.TitleBlock.ready(info);
  const counts=[];
  for(const titleBlockMode of ['compact','full']){
   draws.length=0;
   const l={titleBlockMode,info,w:210,h:297,margin:12,scale:100,orientation:'portrait',paper:'A4',available:{width:186,height:170}};
   w.TitleBlock.paint(ctx,l,info);w.TitleBlock.watermark(ctx,l);
   counts.push(draws.length===4&&draws.every((p,i)=>p[0]===[...header,...mark][i].src&&p[3]>0&&p[4]>0&&Math.abs(p[5]-(i<2?1:.21))<.0001));
  }
  let invalid=0;
  for(const override of [{waterPartner:['data:image/png;base64,Zm9v']},{branding:{opacity:55}},{branding:{position:'bad'}},{logo:['x']}])
   try{w.PlanProject.validate({...d,sheetInfo:override})}catch{invalid++}
  const legacy=w.PlanProject.validate({...d,sheetInfo:{logo:info.logo}}).sheetInfo;
  return [header[0].src===info.partnerLogo.join(''),mark[0].src===info.waterLogo.join(''),B.boxes(info,'water','cover').length,
   header[0].w<header[1].w,mark[0].w<mark[1].w,invalid,counts,B.boxes(legacy,'header')[0].src===info.logo.join('')];
 });
 assert.deepEqual(samples,[true,true,0,true,true,4,[true,true],true]);
 await run(w=>{
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});
  b.active=0;b.levels[1].plan.sheetInfo={title:'Üst kat'};
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 await open();await toWater();
 await click('[data-clear=waterPartner]');
 assert.equal(await L('[name=water]').inputValue(),'main');
 await slider('opacity',18);await click('#pbSave');await click('#exportCancel');
 const edited=await brand();assert.deepEqual(edited.logo,first.logo);assert.deepEqual(edited.partnerLogo,first.partnerLogo);
 assert.equal(edited.branding.order,'partner');assert.equal(edited.branding.split,62);
 assert.equal(edited.branding.opacity,18);assert.equal(edited.waterPartner,undefined);
 await run(w=>{w.Studio.loadProject(JSON.parse(w.Studio.snapshot()));w.BuildingStudio.activate(1)});await wait();
 const other=await brand();
 assert.equal(other.title,'Üst kat');assert.deepEqual(other.branding,edited.branding);assert.deepEqual(other.waterLogo,edited.waterLogo);
 await run(w=>{w.BuildingStudio.activate(0)});await wait();
 await click('#atModes [data-at=tour]');await wait();
 await click('#atStory [data-at=deck]');await click('#psBrand');
 await toWater();await upload('waterPartner','#339933');await select('pages','plan');
 await click('#pbSave');await click('#psPreview');
 await L('#psOffline').waitFor({state:'visible',timeout:90000});
 await page.waitForFunction(()=>{
  const doc=document.querySelector('iframe.active').contentDocument.querySelector('#psOffline').closest('dialog').querySelector('iframe').contentDocument;
  return doc.readyState==='complete'&&doc.querySelectorAll('.page').length===7;
 },null,{timeout:30000});
 const deck=await run(w=>{
  const info=w.G.sheetInfo,doc=w.document.querySelector('#psOffline').closest('dialog').querySelector('iframe').contentDocument;
  const pages=[...doc.querySelectorAll('.page')];
  return [pages.length,pages.filter(el=>el.matches('.plan')).length,pages.every(el=>{
   const h=[...el.querySelectorAll('footer .ps-imprint')],s=[...el.querySelectorAll('main .ps-imprint')];
   return h.length===2&&h[0].src===info.partnerLogo.join('')&&h[1].src===info.logo.join('')&&
    (el.matches('.plan')?s.length===2&&s[0].src===info.waterLogo.join('')&&s[1].src===info.waterPartner.join('')&&s[1].style.opacity==='0.18':s.length===0);
  })];
 });
 assert.deepEqual(deck,[7,2,true]);assert.deepEqual(errors,[]);
 console.log('351 OK. Independent logos, both print formats, project import, cancel, history, quantities, two floors and seven customer sheets.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
