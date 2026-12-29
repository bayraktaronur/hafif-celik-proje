// Orthographic product and cutaway previews. The mesh is shared with the building.
(()=>{
 'use strict';
 const B=BathFittings,picks=new WeakMap();
 function pick(canvas,clientX,clientY){
  const q=picks.get(canvas),b=canvas.getBoundingClientRect();
  if(!q||!b.width||!b.height)return;
  const x=Math.floor((clientX-b.left)*canvas.width/b.width),y=Math.floor((clientY-b.top)*canvas.height/b.height);
  if(x>=0&&x<canvas.width&&y>=0&&y<canvas.height)return q.ids[q.hit[y*canvas.width+x]];
 }
 function roomOf(f){
  for(const r of G.rooms||[]){
   if(!['banyo','wc','ebanyo'].includes(r.tip))continue;
   const geo=odaIcGeometri(r);
   if(!geo)continue;
   const poly=geo.poly.filter((p,i,a)=>Math.hypot(p.x-a[(i+1)%a.length].x,p.y-a[(i+1)%a.length].y)>.001);
   if(poly.length>2&&CounterCut.inside(f,poly))return {geo,poly,r};
  }
  return null;
 }
 function cutaway(out,room,yaw){
  const {geo,poly}=room;
  function face(poly,color,extra={}){out.push({poly,color,...extra})}
  for(const pts of RoofCore.triangulate(poly))face(pts.map(p=>({...p,z:.25})),'#c0c5be',{floor:true});
  const H=+G.opt.h||250;
  for(const [i,b] of geo.kenar.entries()){
   const {e,L}=b,P=geo.poly[2*i];
   const back=-Math.sin(yaw)*e.nx+Math.cos(yaw)*e.ny>.02;
   const to=(s,z,n=0)=>({x:P.x+s*e.ux+n*e.nx,y:P.y+s*e.uy+n*e.ny,z});
   const surface=(a,b,z,t,color,extra,n=0)=>face([to(a,z,n),to(b,z,n),to(b,t,n),to(a,t,n)],color,extra);
   const openings=[];
   for(const o of G.elemanlar){
    if(o.segId!==e.seg.id)continue;
    const start=e.a.id===e.seg.n1?o.t*e.L:(1-o.t)*e.L-o.en;
    const x=start+(e.a.x-P.x)*e.ux+(e.a.y-P.y)*e.uy;
    const z=o.tip_==='kapi'?0:PanelProduction.sill(o);
    openings.push({l:Math.max(0,x),h:Math.min(L,x+o.en),z,end:z+o.yuk});
   }
   function wall(l,h,z,t){
    if(h-l<.001||t-z<.001)return;
    const n=e.k||6;
    surface(l,h,z,t,'#ebe9e2',{wall:true});
    face([to(l,t),to(h,t),to(h,t,-n),to(l,t,-n)],'#f5f5f2');
    for(const x of [l,h])face([to(x,z),to(x,t),to(x,t,-n),to(x,z,-n)],'#b7beb9');
    if(z===0)surface(l,h,0,Math.min(6,t),'#a6afa9',{},.15);
   }
   const end=back?H:9;
   let cursor=0;
   for(const o of openings.sort((a,b)=>a.l-b.l)){
    wall(cursor,o.l,0,end);wall(o.l,o.h,0,Math.min(end,o.z));
    if(back){
     wall(o.l,o.h,o.end,H);
     if(o.z>0){
      surface(o.l,o.h,o.z,o.end,'#ffffff',{},-.4);
      surface(o.l+4,o.h-4,o.z+4,o.end-4,'#bad2da',{},-.1);
     }
    }
    cursor=o.h;
   }
   wall(cursor,L,0,end);
  }
 }
 function draw(canvas,products,{room=null,yaw=.61,pitch=.53,fast=false,thumb=false}={}){
  picks.delete(canvas);
  const scene=[];
  for(const f of products)B.mesh(f,scene,!thumb);
  if(room)cutaway(scene,room,yaw);
  if(!scene.length||!canvas.clientWidth)return;
  const C=Math.cos(yaw),S=Math.sin(yaw),c=Math.cos(pitch),s=Math.sin(pitch);
  const dpi=fast?.9:thumb?1.5:Math.min(2,1400/canvas.clientWidth,1260/canvas.clientHeight);
  const W=canvas.width=Math.max(1,Math.round(canvas.clientWidth*dpi)),H=canvas.height=Math.max(1,Math.round(canvas.clientHeight*dpi));
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(W,H),rgb=img.data;
  const depth=new Float32Array(W*H).fill(-1e6),glass=new Float32Array(W*H).fill(-1e6);
  const hit=thumb?null:new Uint16Array(W*H),panes=thumb?null:new Uint16Array(W*H);
  const ids=[null,...products.map(f=>f.id)],key=new Map(products.map((f,i)=>['display:'+f.id,i+1]));
  let owner=0;
  const glassOpacity=new Uint8Array(W*H),surface=new Uint8Array(W*H);
  let l=1e8,r=-1e8,t=1e8,b=-1e8;
  function project(p){
   const u=C*p.x+S*p.y,v=C*p.y-S*p.x;
   return [u,v*s-c*p.z,c*v+s*p.z];
  }
  for(const item of scene)item.points=item.poly.map(p=>{
   const q=project(p);l=Math.min(l,q[0]);r=Math.max(r,q[0]);t=Math.min(t,q[1]);b=Math.max(b,q[1]);return q;
  });
  const sc=(thumb?.90:room?.91:.82)*Math.min(W/(r-l||1),H/(b-t||1));
  const ox=(W-(r+l)*sc)/2,oy=(H-(b+t)*sc)/2;
  // Depth-buffer both layers separately so glass never obscures another fitting.
  function triangle(A,B,D,cr,cg,cb,op,flag){
   const [x,y,z]=A,u=B[0]-x,v=B[1]-y,a=D[0]-x,m=D[1]-y,g=u*m-v*a;
   if(Math.abs(g)<.00001)return;
   const x0=Math.max(0,Math.ceil(Math.min(x,B[0],D[0]))),y0=Math.max(0,Math.ceil(Math.min(y,B[1],D[1])));
   const x1=Math.min(W-1,Math.floor(Math.max(x,B[0],D[0]))),y1=Math.min(H-1,Math.floor(Math.max(y,B[1],D[1])));
   for(let j=y0;j<=y1;j++){
    let w1=((x0-x)*m-(j-y)*a)/g,w2=(u*(j-y)-v*(x0-x))/g;
    for(let i=x0;i<=x1;i++,w1+=m/g,w2-=v/g){
     if(w1<-.00001||w2<-.00001||w1+w2>1.00001)continue;
     const d=z+(B[2]-z)*w1+(D[2]-z)*w2,k=j*W+i;
     if(op){if(d>glass[k]){glass[k]=d;glassOpacity[k]=op;if(panes)panes[k]=owner}continue}
     if(d<depth[k])continue;
     depth[k]=d;surface[k]=flag;if(hit)hit[k]=owner;const n=k*4;
     rgb[n]=cr;rgb[n+1]=cg;rgb[n+2]=cb;rgb[n+3]=255;
    }
   }
  }
  for(const item of scene){
   owner=key.get(item.partId)||0;
   const pts=item.points.map(([x,y,z])=>[ox+sc*x,oy+sc*y,z]);
   const [A,E,F]=item.poly;
   let nx=(E.y-A.y)*(F.z-A.z)-(F.y-A.y)*(E.z-A.z),ny=(E.z-A.z)*(F.x-A.x)-(F.z-A.z)*(E.x-A.x),nz=(E.x-A.x)*(F.y-A.y)-(F.x-A.x)*(E.y-A.y);
   let n=Math.hypot(nx,ny,nz)||1;
   if((ny*C-nx*S)*c+nz*s<0)n=-n;
   nx/=n;ny/=n;nz/=n;
   const diffuse=Math.max(0,-.28*nx+.47*ny+.83*nz);
   const shine=Math.pow(Math.max(0,-.5*nx+.54*ny+.68*nz),14);
   const shade=.746+.26*diffuse+.07*shine;
   const value=parseInt(item.color.slice(1),16);
   for(let i=2;i<pts.length;i++)triangle(pts[0],pts[i-1],pts[i],(value>>16)*shade,(value>>8&255)*shade,(value&255)*shade,item.alpha?255*item.alpha:0,item.floor?1:item.wall?2:0);
  }
  const rad=Math.max(1,Math.round(Math.min(14,sc*3.1)));
  for(let k=0;k<depth.length;k++){
   const i=k%W,j=Math.floor(k/W),d=depth[k],n=4*k;
   if(d>-1e5){
    let value=1;
    if(!fast&&!thumb){
     for(const off of [1,-1,W,-W,rad,-rad,W*rad,-W*rad]){
      const h=depth[k+off]-d;
      if(h>Math.max(.8,Math.abs(off)>=rad?rad/sc*1.85:.7)&&h<65)value-=.046;
     }
    }
    if(surface[k]){
     const u=(i-ox)/sc,v=(j-oy)/sc*s+d*c,z=d*s-(j-oy)/sc*c;
     const x=u*C-v*S,y=u*S+v*C;
     if(surface[k]===1){
      if(Math.abs(x-60*Math.round(x/60))<.32||Math.abs(y-60*Math.round(y/60))<.32)value*=.88;
      for(const q of products){
       const a=(q.angle||0)*Math.PI/180,dx=x-q.x,dy=y-q.y;
       const ex=Math.max(0,Math.abs(dx*Math.cos(a)+dy*Math.sin(a))-q.w*.43),ey=Math.max(0,Math.abs(dy*Math.cos(a)-dx*Math.sin(a))-q.d*.40);
       value*=1-.28*Math.exp(-(ex*ex+ey*ey)/240);
      }
     }else{
      if(Math.abs(z-40*Math.round(z/40))<.26)value*=.93;
      value*=.92+.08*Math.min(1,z/110);
     }
    }
    for(let j=0;j<3;j++)rgb[n+j]*=value;
   }
   if(glass[k]>d){
    if(hit&&panes[k]&&!hit[k])hit[k]=panes[k];
    const a=glassOpacity[k]/255;
    if(!rgb[n+3]){rgb[n]=119;rgb[n+1]=170;rgb[n+2]=179;rgb[n+3]=a*315}
    else{rgb[n]=rgb[n]*(1-a)+107*a;rgb[n+1]=rgb[n+1]*(1-a)+174*a;rgb[n+2]=rgb[n+2]*(1-a)+186*a}
   }
  }
  ctx.putImageData(img,0,0);if(hit)picks.set(canvas,{hit,ids});
 }
 window.BathView={roomOf,draw,pick};
})();
