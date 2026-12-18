// Run from repository root with Node and Playwright. No customer data is used.
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,args:['--disable-webgl','--disable-background-networking'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-260.html')).href);
  await page.waitForFunction(()=>window.LoadingCore&&window.FactoryCost&&window.Studio);

  const result=await page.evaluate(()=>{
   const C=LoadingCore,group='Metal',name='Duvar omegası';
   const wall=(id,lengthCm,widthMm=60)=>({group,name,size:widthMm+' × 2500 mm',
    source:{id,omegaRule:{lengthCm,widthMm}}});
   const span=(mm,roomId,review=false)=>({group,name:name+' · 60 mm özel boy',size:'60 × '+mm+' mm',
    source:{id:'cut'+roomId,omegaSpan:{roomId,name:'Oda '+roomId,netMm:mm,mm,review}}});
   const row=(items,adj)=>C.build(items,adj?{manual:[],adjustments:[adj]}:undefined).rows.find(r=>r.omegaStock);
   const items=[wall('a',125.5),span(1190,1),wall('b',500),wall('c',124,100),span(3700,2)];
   const rows=C.build(items).rows,r=row(items);
   const adj={key:r.key,basis:r.basis,qty:7,reason:'Onay',referenceId:''};
   const oldBasis=C.fingerprint(JSON.stringify(r.sources.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))));
   const pair=(mm,len)=>row([span(mm,1),wall('a',len)]);
   const full=row([span(1190,1),span(1190,2),wall('a',125.5)]);
   const multi=row([span(1200,1),span(1950,2),wall('a',125),wall('b',50),wall('c',5)]);
   const single=row([span(1300,1),span(1300,2),wall('a',120)]);
   return {
    shared:[r.calculated,r.qty,C.shipment(r).base,r.spare,r.leftoverMm,r.omegaStock.sharedCount],
    cost:FactoryCost.calculate({},rows,[]).rows.find(r=>r.id==='wall60-2500').qty,
    csv:C.csv([r]).includes(r.cutting),cutting:r.cutting,reverse:row(items.slice().reverse()).cutting,
    limit:[pair(1245,125.5).qty,pair(1245.5,125.5).qty,pair(2500,1).qty],
    other:rows.filter(q=>q.key!==r.key).map(q=>[q.size,q.qty]).sort(),
    intact:[full.qty,full.leftoverMm,single.qty,single.leftoverMm],
    multi:[multi.qty,multi.omegaStock.sharedCount,multi.leftoverMm],
    approval:[row(items.slice().reverse(),adj).qty,row(items,{...adj,basis:oldBasis}).qty,
     row([...items,wall('d',30)],adj).stale,row([wall('a',125.5),span(1190,1,true)]).qty]
   };
  });
  assert.deepEqual(result.shared,[3,3,3,0,55,1]);
  assert.equal(result.cost,3);assert(result.csv);assert.equal(result.cutting,result.reverse);
  assert.match(result.cutting,/1190 mm\) \+ Duvar üstü 1255 mm \(a\) · artık 55 mm/);
  assert.deepEqual(result.limit,[1,2,2]);
  assert.deepEqual(result.other,[['100 × 2500 mm',1],['60 × 3700 mm',1]]);
  assert.deepEqual(result.intact,[2,120,2,1200]);
  assert.deepEqual(result.multi,[2,2,50]);
  assert.deepEqual(result.approval,[7,null,true,null]);
  console.log('PASS 260 shared omega stock, isolation, cut trace, limits, review, shipment and cost');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
