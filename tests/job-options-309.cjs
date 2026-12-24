// Run with APP pointing to the unpacked program, or use the versioned repository launcher.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
(async()=>{
 const b=await chromium.launch({headless:true,channel:process.env.CHANNEL||(process.platform==='win32'?'msedge':undefined),args:['--disable-webgl','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const p=await b.newPage({viewport:{width:1400,height:920}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
  await p.goto(pathToFileURL(path.join(app,'prefabrik-309.html')).href);
  await p.waitForFunction(()=>window.PlanAtelier&&window.JobSpec);
  console.log(await p.evaluate(()=>{
   const n=[[0,0],[753,0],[753,512],[0,512],[376.5,0],[376.5,512],[753,256],[376.5,256]].map(([x,y],i)=>({id:'e'+(i+1),x,y}));
   const s=[[1,5],[5,2],[2,7],[7,3],[3,6],[6,4],[4,1],[5,8],[8,6],[8,7]].map(([a,b],i)=>({id:'e'+(i+20),n1:'e'+a,n2:'e'+b,kSabit:true,k:i<7?10:6,elemanlar:[]}));
   const doc={v:'5',sistem:'prefabrik',n,s,e:[],r:[],ky:280,dy:320,fire:10,catiYon:'yatay',opt:{...Studio.state().opt}};
   doc.opt.h=280;doc.opt.panelSystem='Karkaslı';
   doc.e=[
    {id:'winA',segId:'e20',t:.38,en:80,yuk:125,penTip:'tek-kanat',catalogId:'p6',tip_:'pencere'},
    {id:'winB',segId:'e21',t:.38,en:80,yuk:125,penTip:'tek-kanat',catalogId:'p6',tip_:'pencere'},
    {id:'doorA',segId:'e27',t:.25,en:80,yuk:205,tip_:'kapi',catalogId:'american-sol',kapiTip:'ic',kapiYon:'ic',mentese:'a',hand:'sol'}
   ];
   for(const s of doc.s)s.elemanlar=doc.e.filter(e=>e.segId===s.id).map(e=>e.id);
   doc.roofs=[RoofCore.defaults({id:'test',name:'Demo',w:753,d:512,eaves:[20,20,30,30],pitch:25,x:0,y:0,angle:0,material:'trapez'})];
   Studio.loadProject(doc);
   const test=(ok,msg)=>{if(!ok)throw Error(msg)};
   const original=Studio.state();
   const rules=()=>LoadingList.items().filter(r=>r.source.hRule).map(r=>({id:r.source.id,ear:r.source.hRule.ear,dowel:r.source.hRule.dowel,size:r.size}));
   const base=rules(),remember=JSON.stringify(LoadingList.calculate().rows.map(r=>[r.key,r.qty]));
   test(base.some(r=>!r.dowel)&&base.some(r=>r.dowel),'auto H mix');
   const cfg={spec:{},frames:[],ties:[],windows:[],costs:{}};
   for(const h12 of [false,true])for(const allAnchored of [false,true]){
    JobSpec.apply({...cfg,spec:{h12,allAnchored}});
    const now=rules();
    test(now.length===base.length&&now.every((r,i)=>r.id===base[i].id&&r.ear===base[i].ear&&r.dowel===(allAnchored||base[i].dowel)&&r.size.includes('1,2 mm')===h12),'H toggle / ear');
   }
   const sample=[{group:'Metal',name:'Dörtlü H',size:'98 × 98 × 2800 mm · Kulaksız',source:{hRule:{ear:false,dowel:false,label:'Kulaksız'}}}];
   JobSpec.prepare(sample);test(sample[0].source.hRule.dowel&&!sample[0].source.hRule.ear,'four way');
   JobSpec.apply(cfg);
   test(JSON.stringify(LoadingList.calculate().rows.map(r=>[r.key,r.qty]))===remember,'revert quantities');
   const frame={x:100,y:200,x2:600,y2:200,count:6,side:100,z:265,post:'Test A',beam:true,w:100,h:150,profile:'Test B'};
   const tie={zone:'test',offset:145,z:280,w:50,h:50,profile:'Test C'};
   const config={spec:{h12:true,allAnchored:true,lock:true,wool:true,density:80,supply:{hearth:'buyer',guard:'buyer'}},frames:[frame],ties:[tie],costs:{crane:'buyer',freight:'factory'},windows:[{id:'winA',type:'service',w:100,h:90,sill:100},{id:'winB',type:'guard',w:120,h:200}]};
   const fails=patch=>{const start=JSON.stringify(Studio.state());let raised=false;try{JobSpec.apply({...config,...patch})}catch(e){raised=true}test(raised&&JSON.stringify(Studio.state())===start,'refuse invalid records atomically')};
   fails({frames:[frame,frame]});fails({ties:[{...tie,offset:55555}]});fails({windows:[{id:'winA',type:'service',h:120,w:100,sill:190}]});
   JobSpec.apply(config);
   const d=JSON.parse(JSON.stringify(Studio.state()));
   d.fixtures=['hearth','squat','dining8','dining10'].map((kind,i)=>{const [w,depth]=PlanLibraryCore.items[kind].sizes[0];return {id:'fix'+i,kind,x:100+i*163,y:270,w,d:depth,angle:0,mirror:false}});
   Studio.loadProject(d);
   test(G.opt.jobSpec.density===80&&G.elemanlar[0].service&&G.elemanlar[1].guard,'save / open');
   test(RoofProjectFinish.apply({material:'trapez',width:100,color:'RAL 9002'}),'apply roof paint');
   const r=LoadingList.calculate().rows,has=name=>r.find(o=>o.name===name);
   test(r.some(o=>o.size.includes('RAL 9002'))&&SteelDoor3D.sheetFinish.tone==='RAL 9001','roof vs sheet door');
   test(has('Nakliye').qty===null&&has('Vinç').buyer,'non-shipping');
   test(has('İç kolon').qty===6&&has('İç kiriş').qty===1&&has('Makas arası travers').qty===6,'frame totals');
   test(r.filter(o=>o.name.includes('Servis boşluklu')).length===1,'single service panel');
   test(r.filter(o=>o.name==='Duvar taş yünü').every(o=>o.qty>0)&&r.filter(o=>o.group==='Panel').every(o=>o.name.includes('dolgu hariç')),'panel core');
   const j=Joinery.calculate().rows;
   test(j.length===2&&!j.some(a=>a.ids.includes('winA'))&&j.find(a=>a.door).items.some(p=>p.name.includes('Barelli')),'kit');
   const f=FactoryCost.calculate();
   test(!f.rows.some(a=>/Vinç|Ferforje|Şömine/.test(a.label))&&!f.parts.some(p=>/EPS|strafor/i.test(p.name)),'buyer excluded / no double insulation');
   test(f.rows.find(a=>a.label==='Nakliye').total===null,'missing stays missing');
   const rates=Object.fromEntries(f.fields.filter(a=>a.key.startsWith('["stock",')).map(a=>[a.key,10]));
   const costs=FactoryCost.calculate({rates});
   test(costs.rows.find(a=>a.label==='Nakliye').total===10&&costs.rows.find(a=>a.label==='İç kolon').total===60,'costs');
   test(costs.rows.filter(a=>a.label==='H').every(a=>a.total===a.qty*10),'H price');
   const cap=RoofMount.capture();
   test(cap.zones[0].ties.length===6&&RoofMount.html(cap).includes('Makas arası travers'),'roof sheet');
   const model=ProjectReview.current().list;
   test(model.filter(a=>a.name.includes('travers')).length===6&&model.some(a=>a.name.includes('Ferforje'))&&model.some(a=>a.name.includes('Servis boşluklu')),'review');
   test(model.filter(a=>a.name.includes('kişilik')).length===2&&model.some(a=>a.name.includes('Alaturka')),'fixtures');
   test(JobSpec.report().includes('Alıcıya ait'),'supplement');
   JobSpec.apply({...cfg,windows:[{id:'winA',type:'normal'},{id:'winB',type:'normal'}]});
   test(G.elemanlar[0].en===80&&G.elemanlar[0].yuk===125&&Math.abs(G.elemanlar[0].t-.38)<1e-8&&Joinery.calculate().rows.some(a=>a.ids.includes('winA')),'restore opening');
   Studio.loadProject(original);window.testBase=base;
   return 'PASS H/H3/X, default, pricing, opening, lock, wool, 6 posts, 6 ties, RAL, buyer, 3D, save/load';
  }));
  await p.locator('[data-at=job]').first().click();
  await p.check('#job309 [name=allAnchored]');await p.click('[data-job=tab4]');
  await p.selectOption('#job309 [name=freight]','factory');await p.selectOption('#job309 [name=crane]','buyer');
  await p.click('[data-job=tab6]');await p.fill('#job309 [aria-label=Nakliye]','315.5');await p.click('#job309 .primary');
  assert.equal(await p.locator('#job309').count(),0);
  console.log(await p.evaluate(()=>{
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   check(FactoryCost.calculate().rows.find(r=>r.label==='Nakliye')?.total===315.5,'UI cost');
   BuildingStudio.transaction(b=>BuildingCore.add(b,{kind:'all',roof:'move',panel:'Karkaslı'}));
   check(G.opt.jobSpec.allAnchored&&!G.opt.jobCosts,'new floor');
   const totals=BuildingStudio.report();
   check(totals.cost.filter(a=>a.name==='Nakliye').length===1&&!totals.cost.some(a=>a.name==='Vinç'),'once per building');
   yeniPlan();check(!G.opt.jobSpec&&!G.opt.jobCosts&&!G.opt.tieLines&&!G.opt.frameLines,'new project');
   return 'PASS dialog, one delivery for two floors, fresh project';
  }));
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
