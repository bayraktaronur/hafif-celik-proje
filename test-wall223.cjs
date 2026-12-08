const fs=require('fs'),assert=require('assert/strict'),path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const repo=__dirname;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{const p=await b.newPage({viewport:{width:1700,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(repo+'/taslaklar/odak-atolyesi/prefabrik.html').href);
const source=JSON.parse(fs.readFileSync(process.argv[2]));
const point=async(x,y)=>p.evaluate(({x,y})=>{const v=toCv(x,y),r=cv.getBoundingClientRect();return{x:v.x+r.left,y:v.y+r.top};},{x,y});
const capture=()=>({panels:pfAnaliz().runs.flatMap(r=>r.slots.map(p=>[r.ax+r.ux*p.a,r.ay+r.uy*p.a,r.ux,r.uy,p.w,p.k])).sort(),bag:panelMetraj().bag,issues:Modular.inspect()});
for(const mirror of [1,-1])for(const count of [.5,1]){
 await p.evaluate(d=>{Studio.loadProject(d);removeSeg('e4217');Studio.fit();G.zoom*=.85;G.defaultK=10;draw();},mirror===1?source:{...source,n:source.n.map(n=>({...n,x:-n.x,pfCornerArms:n.pfCornerArms?.map(a=>[-a[0],a[1]])}))});const old=await p.evaluate(capture),before=await p.evaluate(()=>Studio.state());
 await p.click('#t-duvar');const a=await point(mirror*1004,1066.75),z=await point(mirror*(1004-count*125.5),1066.75);await p.mouse.click(a.x,a.y);await p.mouse.move(z.x,z.y);const preview=await p.evaluate(()=>pfCizimOnizleme(getNode(G.drawStart),G.snapPt));await p.keyboard.type(String(count));await p.keyboard.press('Enter');await p.keyboard.press('Escape');
 const after=await p.evaluate(()=>Studio.state()),result=await p.evaluate(capture);assert.equal(after.s.length,before.s.length+1,await p.locator('#toast').textContent());assert.deepEqual(result.issues,old.issues);
 assert.ok(old.panels.every(x=>result.panels.some(y=>JSON.stringify(y)===JSON.stringify(x))),'existing panels keep widths and positions');const added=result.panels.filter(x=>!old.panels.some(y=>JSON.stringify(y)===JSON.stringify(x)));assert.deepEqual(added.map(x=>x[4]),[count*125.5]);assert.deepEqual(preview.slots.map(s=>s.w),[count*125.5]);
 await p.evaluate(()=>geriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),before);await p.evaluate(()=>ileriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),after);await p.evaluate(()=>Studio.flush());await p.reload();assert.deepEqual(await p.evaluate(capture),result);
 console.log('PASS prepend '+count+' panel: old explicit 120.5 stays in place, preview, validation, undo/redo, reload');
}
assert.deepEqual(errors,[]);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
