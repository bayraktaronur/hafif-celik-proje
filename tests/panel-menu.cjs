const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
let pw;try{pw=require('playwright');}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));}
const Project=require('../src/project.js'),results=[];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const fixture=()=>({v:'5',settings:{panelDrawMode:'exception'},sistem:'prefabrik',projectName:'Panel düzenleme testi',catiYon:'yatay',ky:280,dy:320,fire:10,opt:{...Project.DEFAULT_OPTIONS},n:[{id:'e1',x:0,y:0},{id:'e2',x:564.75,y:0},{id:'e3',x:564.75,y:512},{id:'e4',x:0,y:512}],s:[{id:'e101',n1:'e1',n2:'e2',k:10},{id:'e102',n1:'e2',n2:'e3',k:10},{id:'e103',n1:'e3',n2:'e4',k:10},{id:'e104',n1:'e4',n2:'e1',k:10}],e:[],r:[]});
(async()=>{
const b=await pw.chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
try{
for(const file of process.argv.length>2?process.argv.slice(2):['plan_cizim.html','dist/plan_studio.html']){
 const p=await b.newPage({viewport:{width:1500,height:850}}),errors=[];
 p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
 await p.goto(pathToFileURL(path.resolve(file)).href);
 const reload=async key=>{const state=()=>p.evaluate(()=>[Studio.state().projectName,G.zoom,G.pan.x,G.pan.y,Studio.documents().active,Studio.documents().documents.length,G.elemanlar.map(o=>[o.id,o.t,o.en]),G.segs.length]);
 const before=await state();await Promise.all([p.waitForEvent('load'),p.keyboard.press(key)]);await p.waitForTimeout(300);assert.deepEqual(await state(),before);console.log(file,key,'OK')};
 await p.evaluate(()=>{G.zoom=.42;G.pan={x:94,y:122};draw()});
 await reload('F5');
 const d=fixture();d.e=[{id:'e200',tip_:'pencere',segId:'e102',t:(5+62.75-40)/512,en:80,yuk:125,penTip:'tek-kanat',catalogId:'p6',ad:'P6'},{id:'e201',tip_:'kapi',segId:'e102',t:(5+313.75-40)/512,en:80,yuk:205,kapiTip:'ic',yan:1,mentese:'a',ad:'Kapı'}];
 await p.evaluate(d=>{Studio.openDocument(d);Studio.fit()},d);
 const click=async y=>{const [x1,y1]=await p.evaluate(y=>{const r=cv.getBoundingClientRect(),a=toCv(564.75,y);return[r.left+a.x,r.top+a.y]},y);await p.mouse.click(x1,y1,{button:'right'})};
 const action=label=>p.locator('#openingActions button').filter({hasText:label}).click();
 const noShift=[];p.on('dialog',d=>noShift.push(d.message()));
 await click(67.75);await action('Aşağı taşı');near(await p.evaluate(()=>G.elemanlar[0].t*512),153.25);
 await click(318.75);await action('Aşağı taşı');near(await p.evaluate(()=>G.elemanlar[1].t*512),404.25);
 await click(67.75);await action('Aşağı taşı');near(await p.evaluate(()=>G.elemanlar[0].t*512),27.75);
 assert.equal(noShift.length,0);
 await p.evaluate(()=>{G.pan={x:122,y:62};G.zoom=.55;draw()});await reload('Control+F5');
 
 const check=await p.evaluate(()=>{
   const orig=window.confirm,messages=[];
   try{
    const snapshot=Studio.snapshot(),history=G.hist.length;
    window.confirm=text=>{messages.push(text);return false};
    for(const key of ['moveNeighbor','swap','swapLocal']){
      if(key==='moveNeighbor')Prefab.moveNeighbor('e101',3,1);
      else{Prefab.select('e101',3);Prefab[key](1)}
    }
    return {messages,same:snapshot===Studio.snapshot()&&G.hist.length===history};
   }finally{window.confirm=orig}
 });
 assert.equal(check.messages.length,3);assert.ok(check.messages.every(t=>t.includes('62,75 cm sola')));assert.ok(check.same);
 assert.deepEqual(errors,[]);await p.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
