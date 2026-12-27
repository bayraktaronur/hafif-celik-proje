/* Installed gable skin / gutter contact only. Manufacturing roof and run data stay intact. */
(function(root){
 function faceInfo(f,z,C){const base=z.childJoin?.support||C.basePolygon(z).map(p=>C.transform(z,p)),p=f.poly[0],q=f.poly.find(q=>Math.hypot(q.x-p.x,q.y-p.y)>.01);if(!q)return null;const L=Math.hypot(q.x-p.x,q.y-p.y),u={x:(q.x-p.x)/L,y:(q.y-p.y)/L};let n={x:-u.y,y:u.x};if(C.pointIn(base,{x:(p.x+q.x)/2+n.x*.1,y:(p.y+q.y)/2+n.y*.1}))n={x:-n.x,y:-n.y};
  // Overhang segments outside the wall polygon keep the same outward normal.
  if(f.outward)n=f.outward;
  if(f.shedEnd)return {n,offset:0}; // already at the outside beam face
  if(f.omegaPocket)return {n,offset:f.omegaPocket.front};
  let thickness=10;
  if(typeof G!=='undefined')for(const w of G.segs){if(w.tip==='veranda')continue;const a=getNode(w.n1),b=getNode(w.n2);if(!a||!b)continue;const length=Math.hypot(b.x-a.x,b.y-a.y);if(length&&Math.abs((b.x-a.x)*u.y-(b.y-a.y)*u.x)<length*.001&&Math.abs((a.x-p.x)*n.x+(a.y-p.y)*n.y)<(+w.k||10)/2+.5){thickness=+w.k||10;break;}}
  return {n,offset:f.gableOffset??(z.endPostSeat?Math.min(4.9,z.eaves[0],z.eaves[1]):thickness/2+1.31)};
 }
 // Only the true lower edge is seated. Sloping roof cuts and child-roof
 // intersections above the support are left at their original elevations.
 function lowerEdge(f){
  const {level,drop}=f.omegaPocket;
  return f.poly.map(p=>Math.abs(p.z-level)<.001?{...p,z:level-drop}:p);
 }
 function build(structure,zones,C){
  const out=[];
  for(const f of structure.filter(f=>f.roofBoundary)){
   const z=zones.find(z=>z.id===f.zone),info=faceInfo(f,z,C);
   if(!info)continue;
   const {n,offset}=info,level=z.wallTop??z.h,seat=f.omegaPocket;
   const poly=seat?lowerEdge(f):f.shedEnd?f.poly:f.poly.map(p=>Math.abs(p.z-level)<.001?{...p,z:level-1.5}:p);
   const front=poly.map(p=>({x:p.x+n.x*offset,y:p.y+n.y*offset,z:p.z}));
   const thickness=seat?.thickness??.8;
   const back=front.map(p=>({...p,x:p.x-n.x*thickness,y:p.y-n.y*thickness}));
   const meta={kind:'cladding',zone:z.id,mountedGable:true,...(f.shedEnd?{shedEnd:true}:{}),color:f.color,shade:f.shade,
    ...(seat?{omegaPocket:seat,gableEdge:f.gableEdge}:{}),...(f.seatConflict?{seatConflict:true}:{})};
   out.push({...meta,poly:front},{...meta,poly:back});
   front.forEach((p,i)=>{const j=(i+1)%front.length;out.push({...meta,poly:[p,front[j],back[j],back[i]]});});
  }
  return out;
 }
 function extension(r,zones,C){const own=zones.find(z=>z.id===r.zoneId),result={start:0,end:0};if(!own||own.outline||own.attachment||own.childJoin)return result;const footprint=C.footprint(own).map(p=>C.transform(own,p));
  for(const [key,end,sign] of [['start',r.p,-1],['end',r.q,1]]){let best=Infinity;for(const z of zones.filter(z=>z.id!==own.id&&z.group===own.group&&z.type==='besik'&&!z.parapet)){const base=C.basePolygon(z);for(let i=0;i<base.length;i++){const a=base[i],b=base[(i+1)%base.length];if(Math.abs(a.x-b.x)>.001)continue;const p=C.transform(z,a),q=C.transform(z,b),info=faceInfo({poly:[p,q]},z,C),n=info.n,contact={x:p.x+n.x*info.offset,y:p.y+n.y*info.offset},den=sign*(r.u.x*n.x+r.u.y*n.y);if(Math.abs(den)<.1)continue;const t=((contact.x-end.x)*n.x+(contact.y-end.y)*n.y)/den;if(t<.01||t>100||t>=best)continue;const hit={x:end.x+r.u.x*sign*t,y:end.y+r.u.y*sign*t};if(!C.contains(footprint,hit))continue;const local=C.untransform(z,hit);if(local.y<Math.min(a.y,b.y)-.1||local.y>Math.max(a.y,b.y)+.1)continue;const f=C.zoneFaces(z).find(f=>C.contains(f.poly,hit));if(!f||C.height(f,hit)<end.z+.1)continue;best=t;}}if(Number.isFinite(best))result[key]=best;}return result;
 }
 root.MountedGable={build,extension,faceInfo,lowerEdge};
})(window);
