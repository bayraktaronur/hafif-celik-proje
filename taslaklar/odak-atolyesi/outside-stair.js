/* Exterior straight flight. Local origin is the inside corner where the landing
   meets the facade. All dimensions in cm. Both plans and the model use this frame. */
window.OutsideStair=(()=>{
 'use strict';
 const inRange=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 function valid(s){
  return !!s&&inRange(s.x,-1e6,1e6)&&inRange(s.y,-1e6,1e6)&&[0,90,180,270].includes(s.angle)
   &&inRange(s.width,30,900)&&inRange(s.landing,30,900)&&inRange(s.balcony,0,5000)
   &&inRange(s.count,2,80)&&Number.isInteger(s.count)&&inRange(s.tread,5,100)
   &&inRange(s.guard,20,250)&&inRange(s.start,0,40)&&inRange(s.apron,0,300);
 }
 function frame(s){
  const v=s.angle/90,cs=[1,0,-1,0][v],sn=[0,1,0,-1][v];
  const point=(x,y,z=0)=>({x:s.x+cs*x-sn*y,y:s.y+sn*x+cs*y,z});
  const local=p=>({x:cs*(p.x-s.x)+sn*(p.y-s.y),y:cs*(p.y-s.y)-sn*(p.x-s.x)});
  return {point,local,run:s.tread*s.count};
 }
 // Exterior landing only. Use cm for geometry and mm for section labels.
 const side=10,section=side*10+' × '+side*10+' mm';
 function landingParts(s,rise){
  const w=s.width,L=s.landing,d=side,seat=rise-d,parts=[];
  const add=(key,title,x,y,z,X,Y,Z,len)=>{
   const post=key==='support',num=1+parts.filter(p=>p.key===key).length;
   parts.push({key,id:key+'-'+num,title,kind:post?'outsidePost':'outsideLanding',
    x,y,z,X,Y,Z,mm:Math.round(len*10000)/1000});
  };
  // Full-width end rails bear on the four corner posts. Side rails fit between them.
  if(seat>0)for(const x of [-w,-d])for(const y of [0,L-d])
   add('support','Sahanlık direği',x,y,0,x+d,y+d,seat,seat);
  for(const y of [0,L-d])add('end','Sahanlık karkası · en',-w,y,seat,0,y+d,rise,w);
  for(const x of [-w,-d])add('side','Sahanlık karkası · yan',x,d,seat,x+d,L-d,rise,L-2*d);
  return parts;
 }
 function adjacent(b){
  if(!b)return [];
  return [b.spans[b.active-1]?.exteriorStair,b.spans[b.active]?.exteriorStair].filter(valid);
 }
 function corners(b){
  return adjacent(b).flatMap(s=>{
   const {point,run}=frame(s),y=-run-s.apron;
   return [point(-s.width,y),point(0,y),point(-s.width,s.landing),point(0,s.landing),point(s.balcony,s.landing),point(s.balcony,0)];
  });
 }
 function paint(c,b,project,light){
  for(const s of adjacent(b)){
   const {point,run}=frame(s),w=s.width,L=s.landing;
   const at=(x,y)=>project(point(x,y));
   function trace(points,fill){
    c.beginPath();for(const [i,v] of points.entries()){const p=at(...v);if(!i)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y)}
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}c.stroke();
   }
   c.save();c.setLineDash([]);c.lineJoin='round';c.lineWidth=1.2;
   c.strokeStyle=light?'#3b5763':'#b4cdd4';
   trace([[-w,-run-s.apron],[0,-run-s.apron],[0,0],[-w,0]],light?'#edf3f5':'#213945');
   trace([[-w,0],[0,0],[0,L],[-w,L]],light?'#dcefe9':'#294b49');
   c.lineWidth=.9;
   {const d=side;
   trace([[-w+d,d],[-d,d],[-d,L-d],[-w+d,L-d]],light?'#f2f9f7':'#213945');
   for(const x of [-w,-d])for(const y of [0,L-d])
    trace([[x,y],[x+d,y],[x+d,y+d],[x,y+d]],light?'#496673' : '#98c7c3');}
   for(let i=0;i<s.count;i++)trace([[-w+5,-i*s.tread],[ -5,-i*s.tread]]);
   for(const x of [-w+5,-5])trace([[x,-run-s.apron],[x,0]]);
   if(s.balcony)trace([[0,L],[s.balcony,L],[s.balcony,0]]);
   const u=-w/2,g=Math.min(w*.14,s.tread*.66);
   c.beginPath();const a=at(u,-run),d=at(u,0);
   c.moveTo(a.x,a.y);c.lineTo(d.x,d.y);c.strokeStyle=light?'#f7fafb':'#20303d';c.lineWidth=3.8;c.stroke();
   c.strokeStyle=light?'#036753':'#80dfbd';c.lineWidth=1.6;trace([[u,-run],[u,-4]]);
   trace([[u-g,-4-g*1.4],[u,-4],[u+g,-4-g*1.4]],c.strokeStyle);
   const p=at(u,L/2),size=Math.min(Math.hypot(a.x-d.x,a.y-d.y)/run*Math.min(w,L)*.183,12);
   if(size>7){c.fillStyle=c.strokeStyle;c.font='600 '+size+'px Segoe UI, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Sahanlık',p.x,p.y)}
   c.restore();
  }
 }
 function owns(s,p){
  if(!s?.balcony||!p)return false;
  const o=frame(s).local(p);
  return o.x>=-7&&o.x<=s.balcony+7&&o.y>0&&o.y<=s.landing+7;
 }
 function center(poly){return poly.reduce((m,p)=>({x:m.x+p.x/poly.length,y:m.y+p.y/poly.length}),{x:0,y:0})}
 function model(b,i,z0,rise,items,frameOnly=false){
  const a=b.spans[i],s=a.exteriorStair;if(!valid(s)||rise<=s.start)return;
  const {point,run}=frame(s),w=s.width,L=s.landing,W=s.balcony,H=s.guard;
  const storey=b.levels[i+1].id,steel='#42565d',dark=b.exterior?.color||'#314950',deck='#eae6db';
  const delta=(rise-s.start)/s.count;
  function box(id,kind,x,y,z,X,Y,Z,color,lift=0,profile=''){
   const v=[point(x,y,z0+z),point(X,y,z0+z),point(X,Y,z0+z+lift),point(x,Y,z0+z+lift)];
   v.push(...v.map(p=>({...p,z:p.z+Z-z})));
   for(const f of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
    items.push({partId:storey+'/outside/'+id,kind,storey,profile,poly:f.map(k=>v[k]),color});
  }
  for(const p of landingParts(s,rise)){
   if(frameOnly&&p.kind==='outsidePost')continue;
   box(p.id,p.kind,p.x,p.y,p.z,p.X,p.Y,p.Z,steel,0,section+' · '+p.mm.toLocaleString('tr-TR',{useGrouping:false})+' mm');
  }
  if(frameOnly)return;
  // Walking surface is indicative. Do not assign a sheet thickness or change the landing elevation.
  items.push({partId:storey+'/outside/surface',kind:'outsideSurface',storey,color:'#9aa4aa',
   poly:[[-w+side,side],[-side,side],[-side,L-side],[-w+side,L-side]].map(([x,y])=>point(x,y,z0+rise))});
  for(const x of [-w,-6]){
   const t=Math.min(10,s.start+1);
   box('flight','outsideFlight',x,-run,0,x+6,0,t,steel,rise-t);
   for(let k=0;k<=s.count;k+=1)if(k%4===0||k===s.count){
    const y=-run+k*s.tread,z=s.start+k*delta;
    box('hand','outsideHand',x,y,Math.max(0,z-5),x+5,y+5,z+H,dark);
   }
   for(const h of [8,H*.52,H-4])box('hand','outsideHand',x,-run,s.start+h,x+5,0,s.start+h+4,dark,rise-s.start);
  }
  for(let k=0;k<s.count;k++){
   const y=-run+s.tread*k,z=s.start+k*delta;
   box('treads','outsideTreads',-w+5,y,Math.max(0,z-3),-5,y+s.tread,Math.max(z,.2),'#9aa4aa');
  }
  function fence(x,y,len,vert){
   const piece=(p,d,z,h)=>box('guard','outsideGuard',x+(vert?0:p),y+(vert?p:0),rise+z,x+(vert?5:p+d),y+(vert?p+d:5),rise+z+h,dark);
   for(const z of [0,H-5])piece(0,len,z,5);
   const n=Math.ceil(len/15);
   for(let j=0;j<=n;j++)piece((len-3)*j/n,3,5,H-10);
  }
  fence(-w,0,L,true);fence(-w,L-5,w+W,false);if(W)fence(W-5,0,L,true);
 }
 // Allow dimension strings to clear a run outside an elevation.
 function margin(b,x,y,nx,ny){
  const points=corners(b);
  if(!points.length)return 0;
  const axis=p=>(p.x-x)*nx+(p.y-y)*ny;
  const ds=points.map(axis);
  if(Math.min(...ds)>7||Math.max(...ds)<8)return 0;
  return Math.max(...ds);
 }
 function diagram(s){
  const w=s.width,L=s.landing,run=s.count*s.tread;
  let out='<g transform="translate('+s.x+' '+s.y+') rotate('+s.angle+')"><rect x="'+(-w)+'" y="'+(-run-s.apron)+'" width="'+w+'" height="'+(run+L+s.apron)+'" stroke="#476979" stroke-width="2" fill="#d9eae7"/>';
  out+='<rect x="'+(-w+side)+'" y="'+side+'" width="'+(w-2*side)+'" height="'+(L-2*side)+'" fill="none" stroke="#476979"/>';
  for(const x of [-w,-side])for(const y of [0,L-side])
   out+='<rect x="'+x+'" y="'+y+'" width="'+side+'" height="'+side+'" fill="#476979"/>';
  for(let j=0;j<=s.count;j++)out+='<path d="M-'+w+' '+(-j*s.tread)+'h'+w+'" stroke="#476979" stroke-width="2"/>';
  return out+'<g transform="translate('+(-w/2)+' 0)"><path d="M0 -'+run+'V-8m-15 -20l15 20 15 -20" fill="none" stroke="#136552" stroke-width="6"/></g></g>';
 }
 return {valid,corners,paint,model,owns,center,margin,frame,diagram,section,landingParts};
})();
