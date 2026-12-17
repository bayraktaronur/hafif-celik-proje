// Run at repository root. Ephemeral browser only, no customer drawings or prices.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const b=await pw.chromium.launch({headless:true,args:['--disable-webgl'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await b.newPage({viewport:{width:1560,height:940}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-256.html')).href);
  await p.waitForFunction(()=>window.Joinery&&window.FiratpenCore&&G.rooms.length>0);
  const result=await p.evaluate(async()=>{
   const F=window.FactoryCost;
   const stock=[{name:'Duvar omegası · 60 mm özel boy',group:'Metal',unit:'adet',calculated:3,qty:3,size:'60 × 1250 mm'}];
   const cfg={rates:{'kg-om60':4,galv:10},params:{overhead:20,reserve:10,waste:5}};
   const lookup={items:[{no:1,id:'wall60-1250',name:'Test',qty:4,amount:120,measure:'adet'}]};
   G.opt.joineryRates={A:300000};
   const before=F.calculate(cfg,stock,[]);
   const comp=F.compare(before,lookup);
   lookup.items[0].amount=1;G.opt.factoryOrder=lookup;
   const after=F.calculate(cfg,stock,[]);
   const second=F.compare(after);
   const none=F.calculate({},stock,[]);
   const stockDouble=F.calculate(cfg,[{...stock[0],qty:6}],[]);
   const sample={key:'A',kind:'sample',label:'Test',ids:['one','two'],items:[{name:'Leaf',key:'x',amount:4,unit:'m'}],notes:[]};
   const parts={rates:{'part:x':10,hour:120,'min:A':15},params:{waste:10,overhead:10}};
   const join=F.calculate(parts,[{group:'Kapı / PVC',name:'Test',qty:2}],[sample]);
   parts.rates['item:A']=50;
   const kit=F.calculate(parts,[],[sample]);
   delete parts.rates['item:A'];delete parts.rates.hour;
   const incomplete=F.calculate(parts,[],[sample]);
   const refBook=LoadingXlsx.create([],{},[{title:'Synthetic',widths:[12,40,28,10,13,15],table:[['Test'],['Demo'],[''],['S.No','Malzeme','Malzeme Ölçüsü','Adet','Birim Fiyatı','TOPLAM'],[1,'Duvar Omegası','60*1250',4,30,120],[null,null,null,'GENEL TOPLAM',null,120]]}]);
   const ref=await F.orderFile(new File([refBook],'synthetic.xlsx'));
   return [before.total,after.total,stockDouble.total,comp.diff,comp.qtyDiff,comp.priceDiff,second.diff,none.rows[0].total,join.total,join.rows.length,kit.total,incomplete.rows[0].total,ref.items[0].id,F.compare(after,ref).diff]
  });
  assert.deepEqual(result,[83.16,83.16,166.32,-36.84,-30,-6.84,82.16,null,114.4,1,110,null,'wall60-1250',-36.84]);
  await p.evaluate(()=>{delete G.opt.factoryOrder;metrajAc()});await p.click('#singleCost');await p.waitForSelector('#costSheet .stats');await p.click('#costSheet [data-close]');
  assert.deepEqual(errors,[]);console.log('PASS isolated order, cost recipes, stock, waste, labor, missing rates, kit, XLSX import and UI')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
