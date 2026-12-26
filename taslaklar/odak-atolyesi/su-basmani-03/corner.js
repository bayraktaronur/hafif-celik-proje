/* Rectangular foundation. Local x follows the front from left to right, +y points out. */
(function(root){
 'use strict';
 const eps=1e-6, pos=x=>x>eps?x:0;
 function layout({width,axis,span,depth,rise,top,risers,tread,left=0,right=0,endStyle='long'}){
  if(![width,axis,span,depth,rise,top,risers,tread,left,right].every(Number.isFinite)||
     axis<0||axis>width||Math.min(width,span,depth)<=0||Math.min(left,right,tread,rise)<0||
     !Number.isInteger(risers)||risers<1||risers>40)throw Error('Giriş ölçülerini kontrol edin.');
  const N=rise>0?risers:0,count=Math.max(N-1,0),start=axis-span/2,end=axis+span/2;
  function side(extra,step,i){
   const turn=pos(extra);
   if(!turn)return {bent:pos(extra+step*i)>0,length:pos(extra+step*i)};
   const factor=endStyle==='short'?-1:endStyle==='level'?0:1;
   return {bent:true,length:pos(turn+factor*step*i)};
  }
  const levels=[];
  for(let i=0;i<=count;i++){
   const d=depth+tread*i,z=top-(N?rise*i/N:0);
   const L=side(-start,left,i),R=side(end-width,right,i);
   const a=L.bent?0:Math.max(0,start-i*left),b=R.bent?width:Math.min(width,end+i*right);
   // The front includes each square corner once. The adjacent legs stop at y=0.
   const x0=L.bent?-d:a,x1=R.bent?width+d:b;
   const boxes=[[x0,0,x1,d]],poly=[[a,0],[b,0]];
   if(R.length){boxes.push([width,-R.length,x1,0]);poly.push([width,-R.length],[x1,-R.length])}
   else if(R.bent)poly.push([x1,0]);
   poly.push([x1,d],[x0,d]);
   if(L.length){boxes.push([x0,-L.length,0,0]);poly.push([x0,-L.length],[0,-L.length])}
   else if(L.bent)poly.push([x0,0]);
   levels.push({a,b,x0,x1,d,z,boxes,poly,left:L.length,right:R.length,leftTurn:L.bent,rightTurn:R.bent});
  }
  const pad=levels[0],outer=levels.at(-1);
  return {N,count,start:pad.a,end:pad.b,x0:outer.x0,x1:outer.x1,reach:outer.d,
   maxL:Math.max(...levels.map(q=>q.left)),maxR:Math.max(...levels.map(q=>q.right)),
   cutX:(pad.a+pad.b)/2,sections:levels};
 }
 function parts(levels,origin,id='G1'){
  return levels.flatMap((level,i)=>level.boxes.map(([a,y,b,Y],j)=>({
   kind:i?'foundationStep':'foundationLanding',id:id+'-'+i+'-'+j,height:level.z,
   poly:[[a,y],[b,y],[b,Y],[a,Y]].map(([x,y])=>({x:origin.x+x,y:origin.y+y}))
  })));
 }
 // Top envelope for orthographic views. Expose only faces between different levels.
 function cells(levels,ground){
  const boxes=levels.flatMap(({z,boxes},i)=>boxes.map(([x,y,X,Y])=>({x,y,X,Y,z,i})));
  const coords=(a,b)=>[...new Set(boxes.flatMap(r=>[r[a],r[b]]))].sort((a,b)=>a-b);
  const xs=coords('x','X'),ys=coords('y','Y'),grid=[];
  for(let j=0;j<ys.length-1;j++)grid.push(xs.slice(0,-1).map((x,i)=>{
   const y=ys[j],X=xs[i+1],Y=ys[j+1],q=boxes.find(r=>x>=r.x&&X<=r.X&&y>=r.y&&Y<=r.Y);
   return q?{x,y,X,Y,z:q.z,i:q.i}:null;
  }));
  return grid.flatMap((row,j)=>row.map((q,i)=>q&&({...q,
    left:row[i-1]?.z??ground,right:row[i+1]?.z??ground,
    back:grid[j-1]?.[i]?.z??ground,front:grid[j+1]?.[i]?.z??ground
  })).filter(Boolean));
 }
 // Distances measured along the slab faces, excluding each outside corner square.
 function dimensions(levels,width,slabDepth){
  const rows=levels.map(q=>({
   left:pos(q.a),front:q.b-q.a,right:pos(width-q.b),
   returns:{left:q.left,right:q.right},
   rear:{left:q.leftTurn?slabDepth-q.left:null,right:q.rightTurn?slabDepth-q.right:null}
  }));
  const upper=rows[0],lower=rows.at(-1);
  if(!upper)return null;
  const shoulders={left:upper.left-lower.left,right:upper.right-lower.right};
  return {upper,lower,shoulders,rows};
 }
 // Snap only a direct pointer drag. Numeric inputs and post/door constraints stay exact.
 function snapAxis(x,width,span,count,left,right,threshold){
  let best=null;
  for(let i=0;i<=count;i++){
   for(const [side,axis] of [['left',span/2+i*left],['right',width-span/2-i*right]]){
    const delta=Math.abs(axis-x);
    if(axis>=0&&axis<=width&&delta<=threshold&&(!best||delta<best.delta))
     best={side,axis,delta,level:i};
   }
  }
  return best;
 }
 const api={layout,parts,cells,dimensions,snapAxis};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.CornerEntry=api;
})(globalThis);
