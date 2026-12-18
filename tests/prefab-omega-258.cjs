// Run from repository root with Node and Playwright. No customer data is used.
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,args:['--disable-webgl','--disable-background-networking'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-258.html')).href);
  await page.waitForFunction(()=>window.LoadingCore&&window.FactoryCost&&window.Studio);
  const result=await page.evaluate(()=>{
   const C=LoadingCore;
   const wall=(cm,width=60)=>({group:'Metal',name:'Duvar omegası',size:width+' × 2500 mm',
    source:{id:'wall'+width,omegaRule:{lengthCm:cm,widthMm:width}}});
   const span=(mm,i,review=false)=>({group:'Metal',name:'Duvar omegası · 60 mm özel boy',size:'60 × '+mm+' mm',
    source:{id:'cut'+i,omegaSpan:{roomId:i,name:'Oda '+i,netMm:mm,mm,review}}});
   const calc=(items,cfg)=>C.build(items,cfg).rows;
   const cuts=[1190,1190,2430,2450,2450].map((mm,i)=>span(mm,i));
   const items=[...cuts,wall(3596.75),wall(251,100),span(2501,6),span(3700,7)];
   const rows=calc(items),stock=rows.find(r=>r.omegaStock);
   const adj={key:stock.key,basis:stock.basis,qty:22,reason:'Saha talebi',referenceId:''};
   const manual=items=>calc(items,{manual:[],adjustments:[adj]}).find(r=>r.omegaStock);
   const changed=manual([...items,span(400,8)]),review=calc([span(2500,1,true),wall(600)])[0];
   const cases=[[2500],[1250,1250],[1250.5,1249.5],[1250.5,1250],[1300,1300,1300],[2500,2000,500,2490,10]];
   const only=calc([wall(251)])[0];
   const cost=FactoryCost.calculate({rates:{galv:2,'kg-om60':1}},rows,[]).rows;
   return {
    count:rows.length,stock:[stock.calculated,stock.qty,C.shipment(stock).base,stock.spare,stock.leftoverMm,stock.sources.length],
    specials:rows.filter(r=>r.name.includes('özel boy')).map(r=>r.size).sort(),
    cases:cases.map(lengths=>calc(lengths.map((mm,i)=>span(mm,i)))[0].qty),
    others:[rows.find(r=>r.size==='100 × 2500 mm').qty,only.qty,calc([]).length],
    approval:[manual(items.slice().reverse()).qty,changed.stale,changed.qty,review.qty,review.status],
    cost:cost.filter(r=>r.id==='wall60-2500').map(r=>r.qty),
    csv:C.csv([stock]).includes(stock.cutting),panels:C.packPanels([{cutMm:651},{cutMm:600}]).length
   };
  });
  assert.deepEqual(result.stock,[19,19,19,0,290,6]);
  assert.equal(result.count,4);
  assert.deepEqual(result.specials,['60 × 2501 mm','60 × 3700 mm']);
  assert.deepEqual(result.cases,[1,1,1,2,3,3]);
  assert.deepEqual(result.others,[2,2,0]);
  assert.deepEqual(result.approval,[22,true,null,null,'Kural bekliyor']);
  assert.deepEqual(result.cost,[19]);assert(result.csv);assert.equal(result.panels,2);
  console.log('PASS 258 omega stock, cut packing, length boundary, isolation, manual edits, review, CSV and cost');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
