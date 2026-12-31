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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-430.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Panel kesimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Panel kesimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const near=(a,b)=>Math.abs(a-b)<.001;
    A.w=B.x=753; A.d=888.5; B.d=381.5; A.pitch=B.pitch=28.818828451883014;
    A.sandwichStockMm=5000; B.sandwichStockMm=2500;
    const core=(zones)=>RoofCore.calculate(structuredClone(zones),[],false,()=>759.05);
    const m=core([A,B]), [main,bay]=m.sandwichPlans;
    check(main.sheets===16&&main.parts===16&&near(main.marginMm,35),'Main end allowances');
    check(bay.parts===4&&bay.sheets===3&&bay.pair.restMm===10.5,'One shared blank');
    const [left,right]=bay.pair.parts;
    check([left.widthMm,right.widthMm].sort().join(',')==='464.5,525'&&left.startMm===0&&right.startMm===1000-right.widthMm,'Opposite edges');
    check(left.sheet===right.sheet&&!left.reuse&&right.reuse&&left.other===right.number,'Pair identity');
    check(m.cutList.length===20&&m.totals[0].pieces===19&&near(m.totals[0].blankArea,87.5),'Installed vs stock');
    check(m.faces.some(f=>f.bayReturn&&near(f.bayReturn.to[0].x,759.05)),'Bay contact');
    const xs=m.cutList.filter(c=>c.zoneId===A.id).flatMap(c=>c.polygons.flat().map(p=>p.x));
    check(near(Math.min(...xs),-23.5)&&near(Math.max(...xs),776.5)&&xs.some(x=>near(x,753)),'Limit the deduction to exposed ends');
    const stock=()=>LoadingList.calculate().rows.filter(r=>r.name.startsWith('Sandviç panel'));
    const verify=()=>{
      const model=RoofStudio.model(), d=ProjectReview.current(), rows=stock();
      const cost=FactoryCost.calculate().rows.filter(r=>r.label.startsWith('Sandviç panel'));
      check(rows.length===2&&rows.some(r=>r.qty===16&&r.size.includes('5000'))&&rows.some(r=>r.qty===3&&r.size.includes('2500')),'Shipment lengths');
      check(cost.length===2&&cost.reduce((n,r)=>n+r.qty,0)===19,'Cost');
      check(d.list.filter(p=>p.name.startsWith('Sandviç panel · L')).length===20,'Installed pieces');
      check(d.materials.some(r=>r.name==='Sandviç panel'&&r.qty===3&&r.steps.length===4),'Material links');
      check(RoofStudio.csv().includes('Ortak panel'),'CSV');
      return JSON.stringify(model.sandwichPlans);
    };
    // Mirror the bay, rotate each pair and swap the draw order.
    for(const side of [-1,1])for(const far of [false,true])for(const angle of [0,90,180,270]){
      const main={...A,angle},xy=RoofCore.transform(main,{x:side>0?A.w:-B.w,y:far?A.d-B.d:0});
      const bay={...B,...xy,angle,eaves:side>0?[0,27,34,34]:[27,0,34,34]};
      for(const roofs of [[main,bay],[bay,main]]){
        const calc=RoofCore.calculate(roofs,[],false,()=>side>0?759.05:-6.05);
        const pair=calc.sandwichPlans.find(t=>t.bay)?.pair;
        check(calc.totals[0].pieces===19&&calc.cutList.length===20&&near(calc.totals[0].blankArea,87.5),'Order, orientation or mirror changed stock');
        check(pair?.parts.map(p=>p.widthMm).sort().join(',')==='464.5,525','Reversed bay cut');
      }
    }
    run([B,A]);verify();
    run([A,B]);const plans=verify();
    Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));
    check(plans===verify(),'Save and reopen');
    run([A,{...B,sandwichStockMm:2300}]);
    check(stock().some(r=>r.qty===null&&r.status.includes('yetersiz')),'Short blank');
    run([{...A,sandwichStockMm:0}]);
    check(stock().some(r=>r.qty===null&&r.calculated===16&&r.status==='Sevk boyu bekliyor'),'Unspecified length');
    check(RoofStudio.billRows().some(r=>r.kalem.includes('hesaplanan panel')&&r.olcu==='Sevk boyu bekliyor'&&r.miktar===16),'Pending order label');
    check(FactoryCost.calculate().rows.some(r=>r.label.startsWith('Sandviç panel')&&r.qty===16&&r.note.includes('Taslak')),'Provisional cost');
    for(const w of [126.025,126.01,127]){
      const t=core([A,{...B,w}]).sandwichPlans[1];
      check(!t.pair&&t.sheets===4,'Insufficient or unknown cutting allowance');
    }
    for(const angle of [0,90,180,270]){
      const t=core([{...A,angle}]);
      check(t.cutList.length===16&&near(t.sandwichPlans[0].marginMm,35),'Rotation '+angle);
    }
    check(core([{...A,w:753.1}]).cutList.length===18,'Over 35 mm per end');
    for(const changes of [{material:'trapez'},{maxLength:280},{allowance:1}]){
      check(!core([{...A,...changes}]).sandwichPlans.length,'Do not alter other layouts');
    }
    return [main.sheets,bay.sheets,m.cutList.length,bay.pair.restMm];
  });
  assert.deepEqual(errors,[]);console.log('430 OK',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
