const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-405.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Banyo gider denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Banyo gider denemesi');
const f=await(await p.$('iframe.active')).contentFrame();

async function sample(){
 const nodes=[[0,0],[313.75,0],[439.25,0],[815.75,0],[815.75,376.5],[0,376.5],[313.75,251],[439.25,251]];
 const n=nodes.map(([x,y],i)=>({x,y,id:'n'+i}));
 const s=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,6],[2,7],[6,7]].map(([i,j],k)=>({id:'s'+k,n1:'n'+i,n2:'n'+j,k:6,dis:k<6}));
 const fixtures=[['wc',349.74,126.5,36.07,65.98,270],['prefPedestal',336.25,180,45,39,270],['shower',361.75,52,90,90,90]].map(([kind,x,y,w,d,angle])=>({id:'f-'+kind,kind,x,y,w,d,angle,mirror:false}));
 fixtures[2].bathPort={dx:-25,dy:25};
 const project={v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Banyo gider denemesi',catiYon:'yatay',ky:250,dy:300,fire:10,opt:{...PlanProject.DEFAULT_OPTIONS,dis:6,ic:6},n,s,r:[],e:[],fixtures};
 Studio.loadProject(project);Studio.fit();setTool('sec');draw();
}
await f.evaluate(sample);

async function openWater(){
 const $=id=>document.getElementById(id);FoundationUI.open();$('fdWater').click();
 const c=$('rvChoose');c.value='f:f-shower';c.dispatchEvent(new Event('change'));$('rvZoom').click()
}
await f.evaluate(openWater);
await p.waitForTimeout(250);
const rows=async()=>await f.evaluate(()=>FoundationUI.waterModel().reservations.map(({p,end,side,box,network:n,route,warn,code,f,bath})=>({code,name:f.kind,p,end,side,box,legs:n?.legs.map(q=>q.box),route,warn,bath})));
const change=mode=>f.locator('[data-bath-mode="'+mode+'"]').click();
const point=async (x,y)=>{const r=await f.locator('#foundationCanvas').boundingBox(),q=await f.evaluate(p=>FoundationUI.canvasPoint(p),{x,y});return [q.x+r.x,q.y+r.y]};
const slide=async(x,y,u,v)=>{await p.mouse.move(...await point(x,y));await p.mouse.down();await p.mouse.move(...await point(u,v),{steps:6});await p.mouse.up();await p.waitForTimeout(180)};

const click=id=>f.click('#'+id);
const near=(x,y)=>assert.ok(Math.abs(x-y)<.002,x+' vs '+y);
const drains=r=>r.map(q=>q.p);
const ready=async()=>{
 const r=await rows();
 assert.ok(r.every(q=>q.route&&!q.route.issue&&!q.warn.length),JSON.stringify(r.map(q=>q.warn)));
 for(const q of r)assert.ok([q.box,...q.legs||[]].some(b=>q.p.x>=b.x-.001&&q.p.x<=b.x+b.w+.001&&q.p.y>=b.y-.001&&q.p.y<=b.y+b.h+.001),q.code+' uncovered');
 return r
};
const saveOpen=async()=>{
 await f.evaluate(()=>{FoundationUI.apply();FoundationUI.close();
  Studio.loadProject(PlanProject.validate(structuredClone(Studio.state())))});
 await f.evaluate(openWater);await p.waitForTimeout(180);
};
const initial=await rows(),orig=drains(initial),wc=initial[0];
assert.deepEqual(initial.map(q=>q.code),['B01','B02','B03']);
assert.ok(initial[2].warn.some(q=>q.includes('kesişiyor')));
assert.ok(await f.locator('#rvMerge').isVisible());
// Independently shifted channels must never take a drain with them.
await slide(336.75,100,324.25,100);
const shifted=await ready();near(shifted[2].box.x,316.75);near(shifted[2].box.w,15);
assert.deepEqual(shifted[0].end,wc.end);assert.deepEqual(drains(shifted),orig);
await click('fdUndo');assert.deepEqual(await rows(),initial);
await click('fdRedo');assert.deepEqual(await ready(),shifted);
await click('fdUndo');await f.selectOption('#rvChoose','f:f-shower');await click('rvChannel');await click('rvAgainst');
assert.deepEqual(await ready(),shifted);
await click('fdUndo');await f.selectOption('#rvChoose','f:f-shower');await click('rvChannel');await f.fill('#rvDistance','4');await f.press('#rvDistance','Enter');
const entered=await ready();near(entered[2].box.x,320.75);assert.deepEqual(drains(entered),orig);
await f.fill('#rvDistance','98');await click('rvPlace');assert.deepEqual(await ready(),entered);
await click('fdUndo');assert.deepEqual(await rows(),initial);
await click('rvZoom');
const dotA=()=>slide(336.75,27,319.75,27),dotB=()=>slide(338.98,180,319.98,180);
await dotB();near((await ready())[1].p.x,319.98);await click('fdUndo');
await click('rvZoom');await dotA();let r=await ready();
near(r[2].p.x,319.75);assert.deepEqual(r[1].p,orig[1]);assert.deepEqual(r[0].p,orig[0]);
await dotB();r=await ready();near(r[1].p.x,319.98);near(r[2].p.x,319.75);
assert.deepEqual(r[2].end,shifted[2].end);
await saveOpen();assert.deepEqual(await ready(),r);
await change('one');assert.deepEqual(drains(await ready()),drains(r));
await change('base');assert.deepEqual(await ready(),r);
await f.evaluate(()=>FoundationUI.close());await f.evaluate(sample);await f.evaluate(openWater);
const beforeMerge=await rows();await click('rvMerge');const merged=await ready();
const checkOne=rr=>{
 assert.ok(rr.every(q=>q.bath.mode==='one'&&q.end.x===wc.end.x&&q.end.y===wc.end.y&&q.box.w===20));
 assert.equal(new Set(rr.map(q=>q.route.key)).size,1);
};
checkOne(merged);assert.deepEqual(drains(merged),orig);
assert.ok(merged[0].legs.some(b=>b.w===15&&b.y===wc.p.y));
assert.ok(merged[0].legs.every(b=>b.y>=3&&b.x>=316.75&&b.x+b.w<=436.25));
assert.equal(merged[0].legs.filter(b=>b.y<80&&b.y+b.h>80).length,0);
await click('fdUndo');assert.deepEqual(await rows(),beforeMerge);
await click('fdRedo');await click('rvZoom');
await slide(349.74,90,326.75,90);
r=await ready();checkOne(r);assert.deepEqual(drains(r),orig);assert.equal(r[0].route.handles[0].gap,0);
const mergedSheet=await f.evaluate(()=>FoundationUI.waterHtml(true));
for(const text of ['data-branch-span="B01+B03"','data-branch-span="B02"','Dönüş aksı 36 cm içeride · kol eni 20 cm'])assert.ok(mergedSheet.includes(text),text);
await dotA();await dotB();r=await ready();checkOne(r);
near(r[2].p.x,319.75);near(r[1].p.x,319.98);
await saveOpen();assert.deepEqual(await ready(),r);
const html=await f.evaluate(()=>FoundationUI.waterHtml(false));for(const id of ['B01','B02','B03'])assert.ok(html.includes(id));
console.log('PASS 405 · side-by-side conflict, track drag, wall snap, cm entry, either yellow drain first, one WC mouth, undo/redo, persistence, sheet');

const wcPick=async()=>{await f.selectOption('#rvChoose','f:f-wc');await click('rvDrain')};
const value=async(id,val)=>{await f.fill('#rv'+id,val);await f.press('#rv'+id,'Enter')};
const data=()=>f.evaluate(()=>{
 const m=FoundationUI.waterModel(),w=m.reservations.find(r=>r.f.kind==='wc'),pt=m.points.find(p=>p.source===w.f.id);
 return {p:w.p,xy:[w.f.x,w.f.y],back:w.wcBack,height:w.wcHeight,skip:w.skip,spec:pt.spec,pt:[pt.x,pt.y],id:pt.id,heading:document.querySelector('#rvOnEdgeY')?.parentElement.innerText,ax:w.dx}
});
await wcPick();
const was=await data();assert.equal(was.back,false);await click('rvPanExample');
const moved=await data();near(moved.p.x,337.75);assert.match(moved.spec,/duvardan 21 cm/);assert.deepEqual(moved.xy,was.xy);
await value('OnEdgeY','16,5');near((await data()).p.x,333.25);
await slide(333.25,126.5,325.25,126.5);
const close=await data();near(close.p.x,325.25);near(close.p.y,126.5);assert.equal(close.id,was.id);
assert.deepEqual(close.xy,was.xy);checkOne(await ready());
await click('rvPanBack');let back=await data();assert.ok(back.back&&back.skip);assert.equal(back.height,null);near(back.p.x,316.75);
await click('rvPanExample');back=await data();assert.equal(back.height,18);assert.deepEqual(back.pt,[316.75,126.5]);
await value('OnEdgeY','19,5');await value('EdgeX','17');back=await data();
near(back.height,19.5);near(back.p.x,316.75);near(back.p.y,127.535);
assert.match(back.spec,/Bitmiş zeminden 19,5 cm/);
const wallSheet=await f.evaluate(()=>FoundationUI.waterHtml(true));assert.ok(wallSheet.includes('B01 Arkadan · Bitmiş zeminden 19,5 cm'));
assert.ok(!(await rows()).slice(1).some(q=>q.route?.key.includes('f:f-wc')));
await saveOpen();await wcPick();assert.deepEqual(await data(),back);
await click('rvPanFloor');const returned=await data();assert.ok(!returned.back&&!returned.skip);
assert.deepEqual(returned.p,close.p);assert.deepEqual(returned.xy,was.xy);checkOne(await ready());
await click('fdUndo');assert.equal((await data()).height,19.5);assert.ok((await data()).back);
await click('fdRedo');assert.deepEqual((await data()).p,close.p);
// Fresh plan with both wash drains just 3 cm inside the wall.
await f.evaluate(()=>FoundationUI.close());await f.evaluate(sample);await f.evaluate(()=>{
 const d=Studio.state();d.fixtures[1].bathPort={dx:0,dy:-16.5};d.fixtures[2].bathPort={dx:-25,dy:42};
 Studio.loadProject(d)
});
await f.evaluate(openWater);await change('one');r=await ready();checkOne(r);near(r[2].p.x,319.75);near(r[1].p.x,319.75);
console.log('PASS 405 · floor outlet, rear outlet, live height, linked point, sheet, stored floor axis, 3 cm edge');

// A plan rotated around the bowl must measure from the actual wall face,
// not the centre or a nominal panel axis. The back edge is 4 cm off the wall.
for(const angle of [0,90,180,270]){
 await f.evaluate(()=>FoundationUI.close());await f.evaluate(sample);
 await f.evaluate(angle=>{
  const d=Studio.state(),w=d.fixtures[0];d.fixtures=[w];
  if(angle===180)d.n.forEach(n=>n.y=376.5-n.y);
  w.angle=angle;w.mirror=angle===90||angle===270;
  w.x=angle===90?436.25-w.d/2-4:angle===270?316.75+w.d/2+4:376.5;
  w.y=angle===0?3+w.d/2+4:angle===180?373.5-w.d/2-4:125.5;
  Studio.loadProject(d);FoundationUI.open();document.getElementById('fdWater').click();
 },angle);
 await wcPick();assert.equal(await f.inputValue('#rvEdgeY'),'36,99');
 await value('EdgeY','21');const out=await data();
 assert.match(out.spec,/duvardan 21 cm/);near([out.p.y-3,436.25-out.p.x,373.5-out.p.y,out.p.x-316.75][angle/90],21);
}
console.log('PASS 405 · four wall orientations, mirrored pans and a measured 4 cm gap behind the fixture');

assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1});
