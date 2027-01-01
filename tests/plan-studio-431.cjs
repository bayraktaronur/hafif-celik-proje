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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-431.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Aşık stok kesimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Aşık stok kesimi');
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

    const L=LoadingCore, layout=()=>RoofCore.purlinRuns(G.roofs,RoofStudio.model(),false,true).runs;
    const load=()=>LoadingList.calculate().rows.filter(r=>r.name.startsWith('Omega aşık'));
    const short=()=>load().find(r=>r.size==='3000 mm');
    const verify=()=>{
     const runs=layout(),row=short(),bay=runs.filter(r=>r.zoneId===B.id);
     check(bay.length===10&&bay.every(r=>r.lengthMm===1525&&r.baySpanMm===1255),'Measured lines and actual bearings');
     check(row?.calculated===5&&row.qty===5&&row.sources.length===10,'Five bars for ten runs');
     check(load().length===2&&load().some(r=>r.size==='4200 mm'&&r.qty===32),'Main roof unchanged');
     check(L.csv(load()).includes('5 × 3000 mm → 10 × 1500 mm'),'CSV link to cut plan');
     const totals=L.purlinLapSummary(runs);
     check(totals.n3000===5&&totals.totalMm===149400&&totals.shortMm===250&&totals.requiredMm===totals.lengthMm+totals.overlapMm-250,'Trial and normal use same halves');
    };
    run([A,B]);verify();
    const sheet=RoofMount.capture(),z=sheet.zones.find(z=>z.runs.some(r=>r.ref===B.id+':1'));
    check(z.runs.every((r,i)=>r.length===1525&&r.stock.half.bar===1+Math.floor(i/2)&&r.stock.half.slot===1+i%2&&r.stock.half.shortMm===25),'Pair order');
    const d=ProjectReview.current();
    check(d.list.filter(r=>r.detail?.includes('Hat 1525 mm · kesim 1500 mm · fark 25 mm')).length===10,'3D labels');
    check(d.materials.some(m=>m.name==='Omega aşık'&&m.qty===5&&m.steps.length===10&&!m.pending),'Material to all ten steps');
    check(FactoryCost.calculate().rows.some(r=>r.label==='Omega aşık'&&r.unit==='m'&&r.qty===15),'No duplicate costs');
    const saved=Studio.state(),row=short();
    for(const qty of [4,5,6]){
     const data=structuredClone(saved);
     data.loading.adjustments.push({key:row.key,basis:row.basis,referenceId:row.referenceId,qty,reason:'Test'});
     Studio.loadProject(PlanProject.validate(data));
     check(short().qty===(qty<5?null:qty),'Manual minimum '+qty);
    }
    Studio.loadProject(PlanProject.validate(saved));verify();
    G.opt.purlinLap20=true;verify();
    run([B,A]);verify();
    run([A,{...B,x:-B.w,eaves:[27,0,34,34]}]);verify();
    run([{...A,angle:90,x:A.d},{...B,angle:90,x:A.d,y:A.w}]);verify();
    run([B]);check(!short()&&load().every(r=>r.qty==null),'No cross-project reuse on a standalone roof');
    run([A,{...B,w:125.6}]);check(load().filter(r=>r.name.includes('boy kontrolü')).length===10,'26 mm difference');
    const makeLine=(zoneId,i,lengthMm=1525)=>({zoneId,id:zoneId+i,lengthMm,baySpanMm:1255});
    const odd=[makeLine('a',1,1500),makeLine('a',2,1510),makeLine('a',3),makeLine('b',1)];
    const plans=L.purlinSchedule(odd);
    check(plans.get('a2').half.shortMm===10&&plans.get('a3').half.spare&&plans.get('b1').half.spare,'No sharing across roofs');
    const sum=L.purlinLapSummary(odd);
    check(sum.n3000===3&&sum.requiredMm===6000&&sum.offcutMm===3000,'Odd count and surplus');
    for(const patch of [{lengthMm:1499},{lengthMm:1525.001},{baySpanMm:1501},{baySpanMm:null},{drawingRefs:[{}]}]){
      const r={...makeLine('z',1),...patch};check(L.purlinSchedule([r]).get(r.id)===null,'Out of scope '+JSON.stringify(patch));
    }
    return RoofMount.html(sheet);
  });
  await p.goto('about:blank');await p.setContent(result);
  const option=await p.locator('#page option').filter({hasText:'Kısa cumba aşıkları'}).getAttribute('value');
  await p.selectOption('#page',option);
  await p.locator('article.on td[data-key="A03"]').click();
  assert.equal(await p.inputValue('#part'),'A03');
  assert.match(await p.innerText('#readout'),/Kesim 1500 mm.*Fark 25 mm.*Stok 2/);
  await p.selectOption('#part','A04');
  assert.equal(await p.locator('article.on td.hot').getAttribute('data-key'),'A04');
  assert.deepEqual(errors,[]);console.log('431 OK · Cumba, 3000 / 2, pafta, sevk, maliyet ve montaj');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
