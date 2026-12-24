// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1450,height:905}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-321.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 const res=await page.evaluate(()=>{
 const w=document.querySelector('iframe.active').contentWindow;
 const state=w.Studio.state();
 const run=w=>{
 function fixture(w,opt={}){
 const pts=[[753,0],[1071.75,0],[1327.75,0],[1327.75,251],[1327.75,690.25],[753,690.25],[753,376.5],[1071.75,376.5],[1071.75,251]];
 const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[6,7],[7,8],[8,1],[8,3]];
 const n=pts.map(([x,y],i)=>({id:'n'+i,x,y})),s=edges.map(([a,b],i)=>({id:'s'+i,n1:'n'+a,n2:'n'+b,k:10}));
 const d={v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Modül testi',catiYon:'yatay',ky:280,dy:320,fire:10,opt:{...w.PlanProject.DEFAULT_OPTIONS,ic:10},n,s,e:[],r:[]};
 if(opt.mirror)n.forEach(z=>z.x=2080.75-z.x);if(opt.swap)n.forEach(z=>[z.x,z.y]=[z.y,z.x]);
 if(opt.flip)s.forEach(t=>[t.n1,t.n2]=[t.n2,t.n1]);
 d.catiYon=opt.swap?'yatay':'dikey';s.forEach(t=>{t.kSabit=true; const axis=opt.swap?'y':'x';if(n.find(a=>a.id===t.n1)[axis]===n.find(a=>a.id===t.n2)[axis])t.panelAxisMode='shared'});
 if(opt.grid)s.forEach(t=>{if(n.find(a=>a.id===t.n1).y===n.find(a=>a.id===t.n2).y)t.panelAxisMode='shared'});
 if(!opt.auto){s[10].pnlCfg={explicit:true,dizi:opt.mirror?[120.5,125.5]:[125.5,120.5]};s[0].pnlCfg={explicit:true,dizi:[125.5,125.5,62.75,125.5,125.5]};}
 if(opt.translate)n.forEach(p=>{p.x+=opt.translate;p.y+=2*opt.translate});
 if(opt.skew)s[10].pnlCfg={explicit:true,dizi:[118.5,127.5]};
 w.Studio.loadProject(d);
}
function examine(w,opt){
 const out=()=>({bad:w.Modular.inspect().map(p=>p.key),runs:w.pfAnaliz().runs.map(r=>[r.owner.id,r.ax,r.ay,r.ux,r.L,r.s0,r.s1,r.panelOrg,r.slots.map(p=>p.w).join('+'),r.cfg?.dizi?.join('+')])});
 const b=w.Studio.state(),before=out(); const focus=w.getSeg(opt.id),a=w.getNode(focus.n1),b2=w.getNode(focus.n2),q={x:(a.x+b2.x)/2,y:(a.y+b2.y)/2}; const pos=opt.swap?'y':'x';w.wallDragBegin(focus,q,0,0);
 w.wallDragMove({...q,[pos]:q[pos]+(opt.mirror?-1:1)*(opt.length||62.75)},65,0);
 const preview=out();
 w.wallDragEnd();w.detectRooms();const final=out();return {before,preview,final,invalid:w.Modular.validate(b,w.Studio.state()).map(p=>p.key)}
}
 const tests=[];
 for(const swap of [false,true])for(const mirror of [false,true])for(const flip of [false,true])for(const auto of [false,true])for(const top of [false,true]){
  const opt={swap,mirror,flip,auto,top,translate:flip?123.75:0};fixture(w,opt);w.Prefab.mode('wall');
  const a=examine(w,{...opt,id:top?'s2':'s3'});const b=examine(w,{...opt,id:top?'s3':'s2'});
  tests.push({opt,bad:[a.preview.bad,b.preview.bad],end:b.final.runs,invalid:[...a.invalid,...b.invalid]});
 }
 return tests
};

 return {revision:state.revision,empty:!state.s.length && !state.referenceImages?.length,tests:run(w)};
 });
 assert.equal(res.revision,'5.9.321');
 assert.equal(res.empty,true);
 assert.equal(res.tests.length,32);
 for(const t of res.tests){
   assert.deepEqual(t.invalid,[], JSON.stringify(t.opt));
   assert.deepEqual(t.bad,[[],[]], JSON.stringify(t.opt));
   assert.ok(t.end.some(a=>a[4]===690.25 && a[8]==='125.5+125.5+125.5+125.5+125.5+62.75'));
 }
 assert.deepEqual(errors,[]);
 console.log('321 OK: blank project and 32 wall sequences');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
