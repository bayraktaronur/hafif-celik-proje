const assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const {chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const repo=__dirname;
const fixture=(swap=false)=>({v:'5',sistem:'prefabrik',catiYon:swap?'dikey':'yatay',projectName:'Panel uzatma testi',ky:250,dy:320,fire:10,
 n:[[0,0],[753,0],[753,512],[0,512]].map(([x,y],i)=>({id:'e'+(i+1),x:swap?y:x,y:swap?x:y})),
 s:[1,2,3,4].map(i=>({id:'e'+(100+i),n1:'e'+i,n2:'e'+(i%4+1),k:10})),e:[],r:[],settings:{panelDrawMode:'mixed',snapGrid:true,snapWall:true,gridCm:62.75}});
(async()=>{const b=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{
 const p=await b.newPage({viewport:{width:1600,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(repo+'/taslaklar/odak-atolyesi/prefabrik.html').href);await p.waitForFunction(()=>window.WallMoveStep);
 const load=async(swap=false)=>p.evaluate(d=>{Studio.loadProject(d);ViewFilters.preset('full');Studio.fit();G.zoom*=.6;draw();},fixture(swap));
 const coords=async(x,y)=>p.evaluate(({x,y})=>{const q=toCv(x,y),r=cv.getBoundingClientRect();return {x:q.x+r.left,y:q.y+r.top};},{x,y});
 const drag=async(swap,raw)=>{await p.click('#t-sec');await p.click('[data-select="wall"]');const a=await coords(swap?512:376.5,swap?376.5:512),z=await coords(swap?512+raw:376.5,swap?376.5:512+raw);await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(z.x,z.y,{steps:8});const preview=await p.evaluate(()=>G.wallDrag&&({off:G.wallDrag.off,active:G.wallDrag.active}));await p.mouse.up();return preview;};
 for(const swap of [false,true])for(const [unit,raw,expected] of [[62.75,80,62.75],[62.75,190,188.25],[125.5,140,125.5],[125.5,-130,-125.5]]){
  await load(swap);await p.evaluate(()=>{G.secili=getSeg('e103');G.seciliTip='seg';G.selSegs=['e103'];updateSidebar();draw();});await p.selectOption('#wallMoveStep',String(unit));const before=await p.evaluate(()=>Studio.state()),issues=await p.evaluate(()=>Modular.inspect());
  const preview=await drag(swap,raw);const after=await p.evaluate(()=>Studio.state());assert.ok(preview?.active,JSON.stringify(preview));assert.equal(preview.off,swap?expected:-expected);
  assert.equal(after.n.find(n=>n.id==='e3')[swap?'x':'y'],512+expected,JSON.stringify({preview,toast:await p.locator('#toast').textContent(),issues}));
  assert.deepEqual(await p.evaluate(([a,b])=>Modular.validate(a,b),[before,after]),[]);
  await p.evaluate(()=>geriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),before);
  await p.evaluate(()=>ileriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),after);
 }
 // A projecting corner like the reported plan: two short return walls follow the selected wall.
 const stepped=fixture();stepped.n=[[0,0],[753,0],[753,574.75],[439.25,574.75],[439.25,512],[0,512]].map(([x,y],i)=>({id:'e'+(i+1),x,y}));stepped.s=[1,2,3,4,5,6].map(i=>({id:'e'+(100+i),n1:'e'+i,n2:'e'+(i%6+1),k:10}));
 await p.evaluate(d=>{Studio.loadProject(d);Studio.fit();G.zoom*=.6;G.secili=getSeg('e103');G.seciliTip='seg';G.selSegs=['e103'];updateSidebar();draw();},stepped);await p.selectOption('#wallMoveStep','62.75');
 const stepBefore=await p.evaluate(()=>Studio.state());await p.click('#t-sec');await p.click('[data-select="wall"]');let a=await coords(590,574.75),z=await coords(590,679.96);await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(z.x,z.y,{steps:8});await p.mouse.up();
 assert.equal(await p.evaluate(()=>getNode('e3').y),700.25);assert.equal(await p.evaluate(()=>getNode('e4').y),700.25);assert.deepEqual(await p.evaluate(before=>Modular.validate(before,Studio.state()),stepBefore),[]);
 console.log('PASS stepped corner, 105.21 cm pointer -> 125.5 cm extension, attached returns');
 // Explicit custom input is exact, independent of the selected panel drag step.
 await load();await p.evaluate(()=>{G.secili=getSeg('e103');G.seciliTip='seg';G.selSegs=['e103'];updateSidebar();draw();});await p.selectOption('#wallMoveStep','125.5');
 await p.click('#singleMoveByOffset');await p.fill('#singleMoveValue','13,7');await p.selectOption('#singleMoveDirection','-1');await p.click('#singleMoveApply');
 assert.equal(await p.evaluate(()=>getNode('e3').y),525.7);assert.equal(await p.evaluate(()=>G.panelDrawMode),'mixed');assert.equal(await p.locator('#wallMoveStep').inputValue(),'125.5');
 assert.ok(await p.evaluate(()=>pfAnaliz().runs.some(r=>r.slots.some(s=>s.tip==='ozel'))));
 const saved=await p.evaluate(()=>{Studio.flush();return Studio.state();});await p.reload();assert.deepEqual(await p.evaluate(()=>Studio.state()),saved);assert.equal(await p.locator('#wallMoveStep').inputValue(),'125.5');
 console.log('PASS exact 13.7 cm input, custom panel, saved/reopened geometry and step preference');
 await p.evaluate(()=>{G.secili=getSeg('e103');G.seciliTip='seg';G.selSegs=['e103'];updateSidebar();draw();});
 assert.deepEqual(errors,[]);console.log('PASS modular drag cases');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
