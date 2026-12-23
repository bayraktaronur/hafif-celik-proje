// Browser regression on a synthetic building, drawn both ways. No customer data.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.env.APP||path.join(__dirname,'../taslaklar/odak-atolyesi'),'prefabrik-305.html');
function fixture(rotate){
 const pts=[[5,5],[381.5,5],[381.5,386.5],[381.5,768],[5,768],[5,386.5]];
 const n=pts.map(([x,y],i)=>({id:'n'+i,x:rotate?y:x,y:rotate?x:y,koseTers:[0,1,3,4].includes(i)}));
 const s=[[0,1,3],[1,2,6],[2,3,0],[3,4,3],[4,5,6],[5,0,0],[5,2,0]].map(([a,b,count],i)=>({
  id:'w'+i,n1:'n'+a,n2:'n'+b,k:10,kSabit:true,...(count?{pnlCfg:{explicit:true,dizi:Array(count).fill(125.5)}}:{})
 }));
 const e=[1,2].map(i=>({id:'p'+i,tip_:'pencere',segId:'w'+i,en:120,yuk:120,t:(128.25+(i===1?5:0))/381.5}));
 return {v:'5',sistem:'prefabrik',projectName:'Aks testi',n,s,e,r:[],ky:280,dy:320,fire:10,opt:{dis:10,ic:10},catiYon:rotate?'yatay':'dikey',settings:{defaultK:10,panelDrawMode:'mixed',inputUnit:'panel'}};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-webgl','--disable-background-networking']});
 try{
 const p=await b.newPage({viewport:{width:1650,height:1000}}),errors=[];
 p.setDefaultTimeout(5000);p.on('pageerror',err=>errors.push(err.message));p.on('dialog',d=>d.accept());
 await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.Studio&&window.PlanAtelier);
 const reset=async d=>p.evaluate(d=>{Studio.loadProject(d);setTool('sec');G.zoom=.415;G.pan={x:170,y:96};draw()},d);
 const audit=()=>p.evaluate(()=>{const M=panelMetraj();return {
  invalid:Studio.issues().filter(i=>i.level==='error'||['module-width','module-axis','module-junction','opening-joint'].includes(i.code)).map(i=>i.message),
  widths:M.A.runs.map(r=>[r.owner.id,r.slots.map(p=>p.w)]),
  parts:[M.dis,M.ic,M.bag],rooms:[...pfRoomPanels(M.A,G.rooms).values()],
  openings:G.elemanlar.map(e=>{const s=getSeg(e.segId),a=getNode(s.n1),b=getNode(s.n2);return [a.x+e.t*(b.x-a.x),a.y+e.t*(b.y-a.y)]})
 }});
 for(const rotate of [false,true]){
  const place=async(x,y,click=false)=>{
   const [a,b]=await p.evaluate(([x,y])=>{const c=toCv(x,y),r=cv.getBoundingClientRect();return [c.x+r.left,c.y+r.top]},rotate?[y,x]:[x,y]);
   await p.mouse.move(a,b);if(click)await p.mouse.click(a,b);
  };
  const data=fixture(rotate);
  await reset(data);const orig=await audit();assert.deepEqual(orig.invalid,[]);
  assert.equal(orig.rooms.length,2);assert.equal(orig.parts[0].pencere,2);
  assert.deepEqual(orig.rooms.map(c=>[c.T,c.P]),[[9,1],[9,1]]);
  await place(170,210,true);await p.waitForFunction(()=>document.getElementById('atLink').textContent.includes('Pencereli'));
  assert.equal(await p.locator('#atLink').isVisible(),true);
  await p.locator('[data-at="layer:panos"]').click();assert.deepEqual((await audit()).parts,orig.parts);
  await p.locator('[data-at="layer:panos"]').click();
  for(const [y,panels,keyboard] of [[117,[125.5],false],[72,[62.75],false],[193,[125.5,62.75],true]]){
   await reset(data);await p.locator('[data-at="duvar"]').click();await place(130.5,5,true);await place(130.5,y);
   const prev=await p.evaluate(()=>({slots:pfCizimOnizleme(getNode(G.drawStart),G.snapPt)?.slots.map(p=>p.w),txt:document.getElementById('atLength').textContent,ink:getComputedStyle(document.getElementById('atLength')).color}));
   assert.deepEqual(prev.slots,panels);assert.equal(prev.ink,'rgb(255, 255, 255)');
   if(y===117)assert.match(prev.txt,/130,5 cm.*1 tam pano/);
   if(keyboard){await p.keyboard.type('1.5');await p.keyboard.press('Enter')}else await place(130.5,y,true);
   await p.keyboard.press('Escape');
   const out=await audit();assert.deepEqual(out.invalid,[]);
   assert.ok(out.widths.some(([id,ws])=>!id.startsWith('w')&&JSON.stringify(ws)===JSON.stringify(panels)),JSON.stringify(out.widths));
   assert.equal(await p.locator('#atLength').isVisible(),false);
  }
  for(const dx of [62.75,125.5]){
   await reset(data);await place(381.5,310);await p.mouse.down();await place(381.5+dx,310);
   await p.mouse.up();
   const moved=await audit();assert.deepEqual(moved.invalid,[]);
   assert.deepEqual(moved.widths.find(a=>a[0]==='w1')[1],[125.5,125.5,125.5]);
   assert.deepEqual(moved.widths.find(a=>a[0]==='w2')[1],[120.5,125.5,125.5]); // 5 cm T face deduction
   assert.deepEqual(moved.openings,orig.openings.map((xy,i)=>xy.map((v,j)=>v+(!i&&j===Number(rotate)?dx:0))));
   assert.deepEqual(moved.parts[0].pencere,2);
   await p.locator('[data-at=undo]').click();assert.deepEqual((await audit()).parts,orig.parts);
   await p.locator('[data-at=redo]').click();assert.deepEqual((await audit()).parts,moved.parts);
   await p.evaluate(()=>Studio.loadProject(JSON.parse(JSON.stringify(Studio.state()))));
   assert.deepEqual(await audit(),moved);
   await p.evaluate(()=>{setTool('sec');G.zoom=.415;G.pan={x:170,y:96};draw()});
   await place(381.5+dx,310);await p.mouse.down();await place(381.5+2*dx,310);await p.mouse.up();
   const next=await audit();assert.deepEqual(next.invalid,[]);
   assert.equal(next.openings[0][Number(rotate)],381.5+2*dx);
   assert.deepEqual(next.openings[1],orig.openings[1]);
  }
  console.log('PASS',rotate?'X':'Y','room counts, layer, snap, keyboard, step, openings, undo, redo and JSON');
 }
 for(const k of [6,10,15])for(const rotated of [false,true])for(const sign of [-1,1]){
  const result=await p.evaluate(({k,rotated,sign})=>{
   Studio.loadProject({v:'5',sistem:'prefabrik',catiYon:rotated?'dikey':'yatay',opt:{dis:k,ic:k},settings:{panelDrawMode:'mixed',defaultK:k},n:[],s:[],e:[],r:[]});
   G.tool='duvar';G.inputUnit='panel';G.drawStart=addNode(100,200);G.drawing=true;
   const steps=[];
   for(let [dx,dy,count] of [[1,0,2.5],[0,1,2],[-1,0,1],[0,1,1]]){
    dx*=sign;if(rotated)[dx,dy]=[dy,dx];const n=getNode(G.drawStart);
    G.drawPreviewPt={x:n.x+dx*1000,y:n.y+dy*1000};G.snapPt=G.drawPreviewPt;
    const L=numUzunluk(n,{x:dx,y:dy},count).L,preview=pfCizimOnizleme(n,{x:n.x+dx*L,y:n.y+dy*L});
    G.numBuf=String(count);numUygula();steps.push({count:G.segs.length,preview:preview?.slots.map(p=>p.w)});
   }
   const A=pfAnaliz(),r=A.runs.find(r=>r.items.some(it=>it.seg.id===G.segs.at(-1).id));
   return{steps,issues:Modular.inspect(),last:r.slots.map(p=>p.w),toast:document.getElementById('toast').textContent};
  },{k,rotated,sign});
  assert.deepEqual(result.steps.map(s=>s.count),[1,2,3,4],JSON.stringify({k,rotated,sign,result}));
  assert.deepEqual(result.issues,[],JSON.stringify({k,rotated,sign,result}));
  assert.deepEqual(result.steps.at(-1).preview,result.last);
 }
 console.log('PASS 12 stepped drawings on blank plans, 6/10/15 cm');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
