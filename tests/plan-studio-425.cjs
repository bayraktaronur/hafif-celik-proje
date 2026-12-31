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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-425.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Makas denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }

    function sample(roofs,{reverse=false,wall=true,mask='',len=125.5,height=10}={}){
     run(roofs);
     const bay=G.roofs.find(z=>z.id===B.id),main=G.roofs.find(z=>z.id===A.id);
     if(bay.angle===270)G.nodes.push({id:'outer',x:753,y:627.5},{id:'inner',x:753,y:502});
     const scene=RoofStudio.model(), C=RoofCore, S=RoofWorkflow.bayPurlinSeats(G.roofs,scene);
     // Build a wall, open side and front return, in the local frame of the bay.
     const at=(x,y)=>C.transform(bay,{x,y});
     const reversed=bay.angle===180||bay.angle===270,high=bay.y===502||reversed;
     const left=bay.x<0||reversed, y=high?0:bay.d, dx=left?-1:1, x=left?bay.w:0;
     const a=at(x,y),b=at(x+dx*len,y),c=at(x,y+(high?-120:120)),d=at(x+dx*len,y+(high?120:-120));
     const nodes=[a,b,c,d].map((p,i)=>({...p,id:i+1}));
     const segs=[{id:'side',tip:'veranda',n1:reverse?2:1,n2:reverse?1:2,k:10},
      {id:'back',dis:wall,n1:1,n2:3,k:height},{id:'front',tip:'veranda',n1:2,n2:4,k:10}];
     const edges=scene.edges.map(e=>({...e,p:{...e.p},q:{...e.q}}));
     if(mask==='hide')for(const e of edges)if(e.zoneId===main.id&&e.type==='verge')e.type='hidden';
     if(mask==='gap')for(const e of edges)if(e.zoneId===bay.id&&e.type==='eave'&&e.p.y>250){const join=e.p.x<e.q.x?e.p:e.q;join.x+=1;}
     if(mask==='mixed')edges.push({zoneId:bay.id,type:'verge',p:at(50,285),q:at(60,285)});
     const contact=LoadingCore.omegaBeamRule(C,G.roofs,edges,S?.owners,S?.byBay);
     const codes=mask==='excluded'?new Map():new Map([['side','VK01']]);
     const parts=LoadingCore.topProfiles(nodes,segs,[],()=>bay.angle%180===90?'y':'x',contact,[],codes);
     const t=parts[0];
     return [t.contact,t.name,t.netMm,t.a?Math.round(10*Math.hypot(t.a.x-a.x,t.a.y-a.y)):null,t.b?Math.round(10*Math.hypot(t.b.x-b.x,t.b.y-b.y)):null];
    }
    const valid=[sample([A,B]),sample([B,A]),sample([{...A,eaves:[27,36,34,34]},B]),
     sample([A,{...B,y:502}]),sample([A,{...B,x:-125.5,eaves:[27,0,34,34]}]),
     sample([{...A,angle:90,x:753},{...B,angle:90,x:753,y:502}]),
     sample([{...A,angle:90,x:753},{...B,angle:270,x:502,y:627.5,eaves:[27,0,34,34]}]),
     sample([A,{...B,angle:180,x:627.5,y:251,eaves:[27,0,34,34]}])];
    const invalid=['hide','gap','mixed','excluded'].map(mask=>sample([A,B],{mask}));
    invalid.push(sample([A,B],{wall:false}),sample([A,B],{len:112}));
    function dispatch(stock){
     const name=stock===2500?'Saçak omegası':'Özel saçak omegası';
     const item={group:'Metal',name,size:'100 × '+stock+' mm',eaveAxis:'x',beamCode:'VK03',
      source:{id:'omega:side',point:{x:60,y:10},omegaRule:{rule:stock===2500?'top-omega250-v2':'eave2800-shared-v1',
       axis:'x',roofContact:'eave',lengthCm:115.5,widthMm:100,kind:name}}};
     const row=config=>LoadingCore.build([item],config).rows.find(r=>r.name===name);
     const before=row(),edit={adjustments:[{key:before.key,basis:before.basis,qty:2,reason:'Yedek',referenceId:''}],manual:[]};
     const csv=LoadingCore.csv([before]);
     item.beamCode='VK04';
     const renamed=row(edit);
     item.source.omegaRule.lengthCm=111.5;
     const changed=row(edit);
     return [before.qty,csv.includes('VK03 · 1155 mm net · tek parça'),renamed.cutting.includes('VK04'),renamed.qty,changed.stale,changed.qty];
    }
    return {dispatch:[dispatch(2500),dispatch(2800)],valid,invalid,reversed:sample([A,B],{reverse:true}),thin:sample([A,B],{height:6})};
  });
  const standard=['eave','Saçak omegası',1155,50,50];
  for(const [index,row] of result.valid.entries())assert.deepEqual(row,standard,'Yön '+index+' '+JSON.stringify(row));
  assert.deepEqual(result.reversed,['eave','Saçak omegası',1155,1205,1205]);
  assert.deepEqual(result.thin,['eave','Saçak omegası',1175,30,50]);
  for(const [index,row] of result.invalid.entries())assert.deepEqual(row.slice(0,2),['review','Omega — yön kontrolü'],'Engel '+index+' '+JSON.stringify(row));
  for(const row of result.dispatch)assert.deepEqual(row,[1,true,true,2,true,null]);
  assert.deepEqual(errors,[]);
  console.log('425 OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
