// Synthetic walls only. No customer files, drawings or pricing.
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-433.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Makas kontrolü');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas kontrolü');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state();
    const ok=(x,label)=>{if(!x)throw Error(label)};
    const R=TrussReview;
    const zone=id=>({id,name:'Çatı '+id}), z=[zone('a'),zone('b')];
    const frame=(zoneId,x,y,d=700.25)=>({zoneId,p:{x,y},q:{x,y:y+d},trussKind:'head',supported:false});
    const a=frame('a',125.5,0),b=frame('b',125.5,305,400),c=frame('a',0,0);
    const check=R.collect(z,[a,c,b],2);
    ok(check.items[0].ref==='Ç03/M02'&&check.items[2].ref==='Ç04/M01','Sıra, kat ve bölüm kodu');
    ok(check.pairs.length===1&&check.pairs[0].cm===395.25,'Aynı eksende kısmi kesişim');
    ok(R.shared(a,{p:a.q,q:a.p}).cm===700.25,'Ters yön');
    ok(!R.shared(a,frame('b',125.5,700.25))&&!R.shared(a,frame('b',125.51,0))&&!R.shared(a,{p:{x:0,y:30},q:{x:400,y:30}}),'Uç, paralel, dik kesişim');
    const row={name:'Baş makas — yerleşim',group:'Çatı',size:'Çatı 2 · mesnet açıklığı 7002.5 mm',calculated:1,unit:'adet',qty:null,sources:[{id:'ax',roofTransfer:'frame',frame:a}]};
    const report={rows:[row]};
    R.apply(report,check);
    ok(report.frameSummary.total===3&&report.frameSummary.unconfirmed===3&&report.frameSummary.shared===1&&row.placement.includes('Ç03/M02'),'Yerleşim sayısı');
    ok(row.qty===null&&LoadingCore.shipment(row).base===null&&LoadingCore.shipment(row).spare===null,'Teyitsiz sevk');
    ok(LoadingCore.csv(report.rows).includes('395,25 cm'),'CSV inceleme notu');
    const fc=FactoryCost.calculate({},[row],[]);
    ok(fc.rows[0].id==='endtruss'&&Math.abs(R.spanMetres(row)-7.0025)<1e-8&&fc.parts.some(p=>Math.abs(p.amount-21.0075)<1e-7),'Küsuratlı açıklık ve cıvata girdisi');
    ok(R.spanMetres({...row,size:'Çatı 8 · mesnet açıklığı 7002,5 mm',sources:[]})===7.0025,'Eski satırı oku');
    const n=[[0,0],[502,0],[502,500.25],[0,500.25],[0,250],[502,250]].map(([x,y],i)=>({id:'n'+i,x,y}));
    const s=[[0,1],[1,5],[5,2],[2,3],[3,4],[4,0],[4,5]].map(([i,j],k)=>({id:'s'+k,n1:'n'+i,n2:'n'+j,k:k===6?6:10,dis:k!==6,kSabit:true}));
    const e=[{id:'door',segId:'s6',t:200/502,tip_:'kapi',en:88,yuk:205,kapiTip:'ic'},
             {id:'window',segId:'s0',t:220/502,tip_:'pencere',en:60,yuk:60,penTip:'vasistas',production:{kind:'Oyma'}}];
    Studio.loadProject(PlanProject.validate({...seed,sistem:'prefabrik',catiYon:'yatay',opt:{...PlanProject.DEFAULT_OPTIONS},n,s,e,r:[],roofs:[]}));
    Studio.fit();draw();RoofStudio.fromPlan();
    const issues=Prefab.issues(),door=issues.find(i=>i.code==='truss-crossing'&&i.id==='door'),win=issues.find(i=>i.code==='truss-support'&&i.id==='window');
    ok(door?.level==='info'&&door.type==='eleman'&&door.message.includes('kapı')&&win?.message.includes('vasistas (Oyma)')&&win.no===door.no,'İç kapı ve dış vasistas '+JSON.stringify(issues));
    const fs=RoofMount.capture().zones.flatMap(z=>z.frames.map(t=>[t.planNo,z.code+'/'+t.key]));
    ok(fs.length&&makasAnaliz().makaslar.every(m=>fs.some(([n,k])=>n===m.no&&k===m.ref)),'Pafta ve plan');
    Studio.tab('analysis');
    const button=[...document.querySelectorAll('#analysisResults button')].find(b=>b.textContent.includes('88 cm kapı'));
    button.click();ok(G.secili?.id==='door'&&+document.getElementById('trussSelect').value===door.no-1,'Kapı ve aks seçimi');
    const project=Studio.state(),measure=()=>JSON.stringify(LoadingList.calculate().rows.map(r=>[r.size,r.calculated,r.qty,r.placement]));
    const old=measure();Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(project))));
    ok(measure()===old,'Kayıt ve tekrar açma');
    const building=BuildingStudio.report(),br=building.rows.filter(r=>r.name.includes('makas — yerleşim')),bc=building.cost.filter(r=>r.name.includes('makas — yerleşim'));
    ok(br.length>0&&bc.length===br.length&&br.every(r=>r.qty==null&&r.spare==null)&&bc.every(x=>x.note.includes('Taslak adet')),'Bina maliyetinde taslak, sevkte boş');
    return true;
  });
  await f.evaluate(()=>RoofMount.open());
  const sheet=f.frameLocator('#roofMountDialog iframe');
  await sheet.locator('#page').selectOption({index:await sheet.locator('#page option').evaluateAll(os=>os.findIndex(o=>o.textContent.includes('Makas yerleşimi')))});
  const row=sheet.locator('article.on tr[data-key="M02"]');
  await row.click();
  assert.equal(await sheet.locator('#part').inputValue(),'M02');
  assert.match(await row.innerText(),/M2/);
  assert.ok(await sheet.locator('article.on svg .hot[data-key="M02"]').count());
  assert.equal(result,true);assert.deepEqual(errors,[]);console.log('433 OK · Makas kodları, iç geçiş, üst üste aks, taslak adet, küsuratlı maliyet ve tekrar açma');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
