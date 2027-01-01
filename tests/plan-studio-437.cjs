// Synthetic roofs only. No customer files, drawings or pricing.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1500,height:920}});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-437.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Mahya hattı');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Mahya hattı');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const C=RoofCore,check=(v,m)=>{if(!v)throw Error(m)},same=(x,y)=>Math.abs(x-y)<1e-6;
   let count=0;
   for(const angle of [0,90,180,270])for(const reverse of [false,true]){
    const p=C.defaults({id:'a',group:'a',type:'besik',angle,x:180,y:210,w:1000,d:600,h:250,pitch:28,eaves:[0,0,0,0]});
    const points=[[300,600],[300,800],[700,800],[700,600]].map(([x,y])=>C.transform(p,{x,y}));
    const z=C.defaults({id:'b',group:'a',type:'besik',h:250,pitch:42,d:400,eaves:[22,0,0,0],childJoin:{points},production:{role:'child',parentId:'a',relative:90}});
    const c=C.connectChild(z,p);
    check(same(c.w,500),'ridge end '+angle+' '+c.w);
    const run=(child)=>{
     const zones=reverse?[child,p]:[p,child],prior=JSON.stringify(zones),m=C.calculate(zones);
     check(prior===JSON.stringify(zones),'saved geometry mutated');
     return m;
    };
    // The old algorithm started 0.0001 cm inside the mouth and then added 0.01 cm.
    const normal=run(c),legacy=run({...c,w:c.w+.0099});
    for(const m of [normal,legacy]){
     check(same(m.lengths.ridge,15.22),'ridge '+angle+' '+m.lengths.ridge);
     check(m.edges.filter(e=>e.type==='valley').length===2,'valleys '+m.lengths.valley);
     check(!m.edges.some(e=>e.type==='step'),'false step');
     check(same(m.area,normal.area)&&same(m.lengths.valley,normal.lengths.valley),'legacy envelope');
     count++;
    }
    const lower=C.connectChild({...z,pitch:35},p);
    check(same(lower.w,450.0099),'lower overlap '+lower.w);
    const low=run(lower);
    check(low.lengths.ridge<15.22&&low.lengths.valley>0,'lower roof');
    count++;
   }
   return count;
  });
  assert.deepEqual(errors,[]);
  console.log('PASS 437 · '+result+' roof cases');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
