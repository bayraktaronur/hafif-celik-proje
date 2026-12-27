const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1420,height:860}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('dialog',e=>e.accept());page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-371.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Sınama');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Sınama');
  const f=await(await page.$('iframe.active')).contentFrame(),click=s=>f.locator(s).click(),data=()=>f.evaluate(()=>Studio.state());
  const result=await f.evaluate(()=>{
   const K=CompoundGable;

   const plan=(pts,ends,other,room=[])=>({
    n:pts.map(([x,y],i)=>({id:'n'+i,x:x+34,y:y-22})),
    s:ends.concat(other).map(([a,b],i)=>({id:'w'+i,n1:'n'+a,n2:'n'+b,tip:i<ends.length?'duvar':'veranda',dis:i<ends.length,k:10})),
    sistem:'prefabrik',catiYon:'yatay',opt:{h:250},r:room.length?[{id:'ver',tip:'veranda',nodeIds:room.map(n=>'n'+n)}]:[]
   });
   const ring=n=>Array.from({length:n},(_,i)=>[i,(i+1)%n]);
   const g=plan([[5,5],[946.25,5],[946.25,386.5],[1009,386.5],[1009,768],[695.25,768],[444.25,768],[193.25,768],[193.25,386.5],[5,386.5],[444.25,892],[695.25,892]],
    ring(10),[[6,10],[10,11],[11,5]],[5,6,10,11]);
   const t=K.solveStep(K.stepPlan(g),{base:250,pitch:28.82,eave:29,lip:22,front:125,shop:4500});
   const tr=[...K.stepFrames(t,3),...K.stepFrames(t,4)];
   let id=0;
   const make=o=>RoofStudio.make({id:'zone'+(++id),group:'main',material:'trapez',...o});
   g.roofs=K.buildStep(t,make,['ver']);
   const valid=K.valid(g);
   g.n[0].x+=1;
   const stale=!K.valid(g);
   const mid=plan([[5,5],[1385,5],[1385,705],[1008.5,705],[1008.5,579.75],[381.5,579.75],[381.5,705],[5,705],[381.5,764],[1008.5,764]],ring(8),[[6,8],[8,9],[9,3]],[3,4,5,6,8,9]);
   const opt={pitch:28.82,eave:29,foot:637.5,lip:22,beam:10,webStep:125};
   const q=K.centrePlan(mid,opt),main=K.centreFrames(q,5),ext=main.filter(f=>f.extension);
   mid.roofs=K.centreRoof(q,make,['ver']);
   const fit=K.valid(mid),alt=K.centrePlan(mid,{...opt,pitch:24});
   const seat=K.bearing(q,mid.roofs[0])-q.beam;
   const lower=K.porches(mid)[0],upper={...lower,l:lower.l+120,r:lower.r-120,w:lower.w-240,end:lower.end-40};
   const right=plan([[5,5],[605,5],[605,255],[5,255],[715,5],[715,255]],ring(4),[[1,4],[4,5],[5,2]],[1,4,5,2]);
   const lean=K.porches(right)[0];
   const near=(a,b)=>{if(!Number.isFinite(a)||Math.abs(a-b)>.001)throw Error('Kot '+a+' / '+b)};
   right.roofs=[{porch:{type:'single'},pitch:12,eaves:[0,0,25,0],planVerandaBeams:['ver']}];
   const refresh=(plan,upper=null,h=20)=>{K.syncPorch(plan,upper,{height:h,deck:1.6});return K.verandaLevels(plan)[0]};
   const rr=refresh(right);
   near(rr.top,243.4);near(rr.clear,233.4);near(rr.high,271.6);
   near(refresh(right,null,25).top,248.4);
   right.roofs[0].porch.fixedHigh=268;right.roofs[0].pitch=15;
   near(refresh(right,null,25).top,235.75);
   right.roofs[0].eaves[2]=30;
   near(refresh(right,null,32).clear,225);
   near(right.opt.h,250);
   for(const pitch of [0,NaN,-4,200]){
    let rejected=false;
    try{K.porchHeight(260,130,pitch)}catch{rejected=true}
    if(!rejected)throw Error('Geçersiz eğim kabul edildi.');
   }
   near(K.porchHeight(271.6,151,12),241.48);
   near(K.porchHeight(271.6,150.5,12),241.54);
   near(K.verandaLevels(mid)[0].clear,205.4);
   const v={angle:180,wall:700,w:640,d:250,l:0,r:640,end:950,id:'V'};
   const b={...v,l:125,r:515,w:390,d:125,end:825};
   const ret=K.returnRoof(v,b,{pitch:12,eave:25,deck:271.6});
   near(ret.h,241.6);
   // Both porches of one building, with different datum policies.
   const floor=plan([[0,0],[630,0],[630,700],[0,700],[0,951],[630,951],[755.5,0],[755.5,700]],ring(4),
    [[3,4],[4,5],[5,2],[1,6],[6,7],[7,2]],[2,3,4,5]);
   floor.r.push({id:'gate',tip:'veranda',nodeIds:['n1','n6','n7','n2']});
   const balcony=plan([[125,0],[505,0],[505,700],[125,700],[125,825],[505,825]],ring(4),[[3,4],[4,5],[5,2]],[2,3,4,5]);
   floor.roofs=[{porch:{type:'return'},pitch:12,eaves:[25,25,0,25],planVerandaBeams:['ver']},
    {porch:{type:'single'},pitch:12,eaves:[0,0,25,0],planVerandaBeams:['gate']}];
   near(refresh(floor,balcony).clear,231.48);
   near(K.verandaLevels(floor)[1].clear,231.54);
   const side=floor.roofs[1];side.porch.fixedHigh=268;side.pitch=15;side.eaves[2]=30;
   const saved=JSON.parse(JSON.stringify(floor));
   near(refresh(saved,balcony,25).top,246.48);
   near(K.verandaLevels(saved)[1].top,232.675);
   near(K.verandaLevels(saved)[1].clear,222.675);
   near(saved.roofs[1].porch.band,1.2);
   near(saved.opt.h,250);
   saved.roofs[0].pitch=13;
   near(refresh(saved,balcony,25).top,244.97);
   near(K.verandaLevels(saved)[1].top,232.675);
   let bad=0;
   for(const fn of [()=>K.centrePlan(mid,{...opt,foot:840}),()=>K.centrePlan(mid,{...opt,webStep:0}),()=>K.returnRoof(v,v,{pitch:12,eave:25,deck:270})]){
    try{fn()}catch{bad++}
   }
   return {valid,stale,span:[t.span,t.back,t.fore,t.gate],count:tr.length,heads:tr.filter(r=>r.returnChord).map(r=>r.p.x-t.x),
    fit,main:main.length,tail:ext.length,end:ext.every(f=>f.extension.y===q.y+q.axis&&f.q.y===q.y+q.foot),
    different:alt.level>q.level,seat:Math.round(seat*100),short:K.centreFrames(q,6).length,
    angle:lean.angle,depth:lean.d,form:ret.porch.type,eaves:ret.eaves,bad};
  });
  assert.deepEqual(result,{valid:true,stale:true,span:[831,449.5,449.5,319],count:13,heads:[193.25,946.25],
    fit:true,main:12,tail:4,end:true,different:true,seat:20540,short:3,angle:90,depth:110,form:'return',eaves:[25,25,0,25],bad:3});
  await f.evaluate(()=>{RoofStudio.open();document.getElementById('roof-task-edges').click()});
  await click('#re-standards');
  const sel=f.locator('#standardRoofForm select[name=layout]');
  assert.deepEqual(await sel.locator('option').evaluateAll(a=>a.map(o=>o.value)),['','central','cornerKarga','stepGables','return','single']);
  await sel.selectOption('central');
  assert.equal(await f.locator('#standardRoofForm button[type=submit]').isDisabled(),true);
  await sel.selectOption('stepGables');
  assert.equal(await f.locator('#stepGablesForm').isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log('371 OK · Standart çatı araçları, çıkma ve karga burnu, veranda yönü ve balkon çevresi');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
