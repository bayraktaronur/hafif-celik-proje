const fs=require('fs'),assert=require('assert/strict'),path=require('path'),{pathToFileURL}=require('url');const {chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const repo=__dirname;
(async()=>{const b=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{const p=await b.newPage({viewport:{width:1700,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(repo+'/taslaklar/odak-atolyesi/prefabrik.html').href);
const source=JSON.parse(fs.readFileSync(process.argv[2]));
const point=async(x,y)=>p.evaluate(({x,y})=>{const v=toCv(x,y),r=cv.getBoundingClientRect();return{x:v.x+r.left,y:v.y+r.top};},{x,y});
const capture=()=>({panels:pfAnaliz().runs.flatMap(r=>r.slots.map(p=>[r.ax+r.ux*p.a,r.ay+r.uy*p.a,r.ux,r.uy,p.w,p.k])).sort(),bag:panelMetraj().bag,issues:Modular.inspect(),joint:['e3029','e1348'].map(id=>pfAnaliz().bag.filter(b=>b.nid===id).map(b=>b.tip))});
for(const rev of [false,true])for(const fromTop of [false,true]){
 await p.evaluate(d=>{Studio.loadProject(d);Studio.fit();G.zoom*=.7;G.defaultK=10;draw();},source);const old=await p.evaluate(capture),x=rev?815.75:564.75,other=rev?564.75:815.75;
 await p.click('#t-duvar');const a=await point(x,1767),z=await point(x,1897.5);await p.mouse.click(a.x,a.y);await p.mouse.move(z.x,z.y);await p.keyboard.type('1');await p.keyboard.press('Enter');
 const lower=await point(other,1897.5);await p.mouse.move(lower.x,lower.y);await p.keyboard.type('2');await p.keyboard.press('Enter');await p.keyboard.press('Escape');
 const before=await p.evaluate(()=>Studio.state());assert.equal(before.s.length,source.s.length+2);const bottom=before.n.find(n=>n.x===other&&n.y>1767);assert.ok(bottom);console.log('chain',rev,fromTop,'bottom',bottom.x,bottom.y);
 async function close(){await p.click('#t-duvar');const start=await point(other,fromTop?1767:bottom.y),end=await point(other,fromTop?bottom.y:1767);await p.mouse.click(start.x,start.y);await p.mouse.move(end.x,end.y);const preview=await p.evaluate(()=>pfCizimOnizleme(getNode(G.drawStart),G.snapPt));await p.mouse.click(end.x,end.y);await p.keyboard.press('Escape');return preview;}
 const preview=await close(),after=await p.evaluate(()=>Studio.state()),result=await p.evaluate(capture);assert.equal(after.s.length,before.s.length+1,await p.locator('#toast').textContent());assert.deepEqual(result.issues,[]);assert.deepEqual(result.joint,[['H3'],['H3']]);
 assert.ok(old.panels.every(x=>result.panels.some(y=>JSON.stringify(y)===JSON.stringify(x))),'existing building panels unchanged');
 const added=result.panels.filter(x=>!old.panels.some(y=>JSON.stringify(y)===JSON.stringify(x)));assert.deepEqual(added.map(x=>x[4]).sort((a,b)=>a-b),[62.75,62.75,125.5,125.5,125.5]);assert.deepEqual(preview.slots.map(s=>s.w),[125.5]);
 await p.evaluate(()=>geriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),before);await p.evaluate(()=>ileriAl());assert.deepEqual(await p.evaluate(()=>Studio.state()),after);
 await p.evaluate(({before})=>{const last=G.segs.find(s=>!before.s.some(o=>o.id===s.id));setTool('sec');G.secili=last;G.seciliTip='seg';G.selSegs=[last.id];},{before});await p.keyboard.press('Delete');await close();assert.deepEqual(await p.evaluate(capture),result);
 await p.evaluate(()=>Studio.flush());await p.reload();assert.deepEqual(await p.evaluate(capture),result);
 console.log('PASS chain reverse='+rev+' closing fromTop='+fromTop+': exact full panels, preview, H3, old building, delete/redraw, undo/redo, reload');
}
assert.deepEqual(errors,[]);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
