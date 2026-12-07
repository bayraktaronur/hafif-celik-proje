const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),cp=require('child_process');
const root=__dirname;
const source=fs.readFileSync(root+'/src/engine.js','utf8');
const fn=source.slice(source.indexOf('function drawSegs(){'),source.indexOf('function getMiterPt'));
for(const scale of [.2,1,3])for(const reverse of [false,true]){
 const lines=[],nodes=[{id:'a',x:0,y:0},{id:'b',x:0,y:130.5},{id:'c',x:125.5,y:0}];
 const G={segs:[{id:'w',n1:reverse?'b':'a',n2:reverse?'a':'b',k:10},{id:'j',n1:'a',n2:'c',k:10}]};
 const old=JSON.stringify(G);let begin,end;
 const ctx={save(){},restore(){},beginPath(){},moveTo(x,y){begin=[x,y]},lineTo(x,y){end=[x,y]},stroke(){lines.push({begin,end,cap:this.lineCap})}};
 vm.runInNewContext(fn+';drawSegs();',{G,ctx,getNode:id=>nodes.find(n=>n.id===id),isSegSel:()=>false,toCv:(x,y)=>({x:x*scale,y:y*scale}),sc:()=>scale,TH:{wall:'#fff'}});
 assert.equal(lines[0].cap,'butt');const free=reverse?lines[0].begin:lines[0].end,connected=reverse?lines[0].end:lines[0].begin;
 assert.deepEqual(free,[0,130.5*scale]);assert.equal(connected[1],-Math.max(2,10*scale)/2);assert.equal(JSON.stringify(G),old);
}
console.log('PASS free endpoint exactly matches measured node at 3 zooms, both directions; connected cap retained; model untouched');
