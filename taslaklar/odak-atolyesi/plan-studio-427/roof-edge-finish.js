/* Installed sheet-metal junctions, in centimetres. Do not edit the manufacturing edges. */
(function(root){
 'use strict';
 const dot=(a,b)=>a.x*b.x+a.y*b.y;
 const delta=(p,q)=>({x:p.x-q.x,y:p.y-q.y});
 const move=(p,u,t)=>({...p,x:p.x+t*u.x,y:p.y+t*u.y});
 const near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)<.01;
 const white='#e9ebe7',gap=.25; // Same display separation as the outside face of the verge.
 const ends=e=>[[e.p,e.q],[e.q,e.p]];
 function junctions(m,zones,C,drains){
  const cuts=[],caps=[],returns=[],gutters=[],edges=new Map(),zonesById=new Map(zones.map(z=>[z.id,z]));
  const runs=drains.runs,side=root.RainDrainage.endProfile();
  const rakes=m.edges.filter(e=>['verge','step'].includes(e.type)&&!zonesById.get(e.zoneId)?.parapet);
  for(const r of runs){
   const z=zonesById.get(r.zoneId);
   if(!z||z.autoBay||z.parapet)continue;
   const along=p=>dot(delta(p,r.p),r.u);
   const ext=root.MountedGable.extension(r,zones,C);
   for(const [key,sign,p] of [['start',-1,r.p],['end',1,r.q]]){
    const u={x:r.u.x*sign,y:r.u.y*sign};
    const e=m.edges.find(e=>e.type==='eave'&&e.zoneId===r.zoneId&&(near(e.p,p)||near(e.q,p))&&
      Math.abs(dot(delta(e.q,e.p),r.inward))<.01&&Math.abs(e.p.z-p.z)<.01);
    if(!e)continue;
    // A lower sheet may be drawn all the way to the support axis (local span),
    // or only to the overhang of a higher neighbouring roof (separate zones).
    const hit=rakes.find(v=>v.type==='step'&&v.group===e.group&&ends(v).some(([a,b],i)=>{
     const d=delta(a,p),s=dot(d,u);
     if(a.z<=p.z+.01||Math.abs(dot(d,r.inward))>.01||Math.abs(dot(delta(a,b),u))>.01)return false;
     if(v.zoneId===z.id)return e.returnCm>0&&v.stepBase&&Math.abs(v.stepBase[i]-p.z)<.01&&s<0&&-s<=e.returnCm+.01;
     return near(a,p)&&ext[key]>.01;
    }));
    if(hit&&r.overhang>.01){
     const a=ends(hit).map(row=>row[0]).find(a=>Math.abs(dot(delta(a,p),r.inward))<.01);
     const own=hit.zoneId===z.id;
     const axis=own?p:move(p,u,ext[key]);
     const wall=root.MountedGable.faceInfo({poly:[axis,move(axis,r.inward,r.overhang)],outward:{x:-u.x,y:-u.y}},zonesById.get(hit.zoneId),C);
     const contact=own?move(p,u,-Math.min(wall.offset,Math.hypot(a.x-p.x,a.y-p.y))):axis;
     const back=move(contact,r.inward,r.overhang);
     const stop=own?p:move(contact,u,wall.offset);
     const poly=[contact,stop,move(stop,r.inward,r.overhang),back];
     if(u.x*r.inward.y-u.y*r.inward.x<0)poly.reverse();
     const adjust=edges.get(e)||{...e};
     adjust[near(e.p,p)?'p':'q']=contact;
     if((along(adjust.q)-along(adjust.p))*Math.sign(along(e.q)-along(e.p))>.01){
      edges.set(e,adjust);
      cuts.push({zone:z.id,key:r.key,end:key,poly,contact,back,outer:{x:a.x,y:a.y,z:p.z},
        bottom:p.z-(z.fasciaDepth??12),offset:dot(delta(contact,p),u),axis:stop});
     }
     continue;
    }
    // Only the free lower end of a rake can wrap around the end of a gutter.
    // A mitred corner, through-run, parapet or buried joint has no such end.
    if(ext[key]>.01||runs.some(s=>s!==r&&s.active&&[s.p,s.q].some(q=>near(q,p)&&Math.abs(q.z-p.z)<.01)))continue;
    const rake=rakes.find(v=>v.type==='verge'&&v.zoneId===z.id&&ends(v).some(([a,b])=>
      near(a,p)&&Math.abs(a.z-p.z)<.01&&b.z>a.z+.001&&dot(delta(b,a),r.inward)>.001&&Math.abs(dot(delta(b,a),u))<.01));
    if(!rake)continue;
    if(z.type==='besik'&&r.overhang>.01){
     // Project the end of the flat return at its actual support. The sloping
     // underside occupies the adjacent strip, never a second horizontal sheet.
     const q=C.untransform(z,p);
     const support=C.basePolygon(z).filter((a,i,base)=>{
      const b=base[(i+1)%base.length];
      return Math.abs(a.x-b.x)<.001&&Math.min(Math.abs(a.y-q.y),Math.abs(b.y-q.y))<=r.overhang+.01;
     }).map(a=>-dot(delta(C.transform(z,a),p),u)).filter(t=>t>=-.001&&t<r.len).sort((a,b)=>a-b)[0];
     if(support>.01){const bend=move(p,u,-support);returns.push([bend,move(bend,r.inward,r.overhang)]);}
    }
    if(!r.active||!side.length)continue;
    const edge=move(p,u,gap);
    const poly=side.map(([d,h])=>({...move(edge,r.inward,-d),z:edge.z+h}));
    caps.push({zone:z.id,key:r.key,end:key,edge,poly,outer:move(edge,r.inward,-Math.max(...side.map(s=>s[0])))});
   }
   if(r.active&&side.length){
    const width=Math.max(...side.map(s=>s[0]));
    const offset=end=>cuts.find(c=>c.key===r.key&&c.end===end)?.offset??ext[end];
    const a=move(r.p,r.u,-offset('start')),b=move(r.q,r.u,offset('end'));
    gutters.push([a,b,move(b,r.inward,-width),move(a,r.inward,-width)]);
   }
  }
  return {cuts,caps,edges,returns,gutters};
 }
 function endFaces(j){
  // One side plate only. The top of the channel stays open.
  return j.caps.map(c=>({kind:'vergeEnd',edgeType:'verge',zone:c.zone,runKey:c.key,end:c.end,
   poly:c.poly,color:white,shade:.87}));
 }
 function notch(faces,j,C){
  if(!j.cuts.length)return faces;
  return faces.flatMap(f=>{
   // The horizontal sheet butts against the gable. The upper soffit is
   // continuous here, so a wall-height closure across the rake is spurious.
   if(f.kind==='soffitCorner'&&j.cuts.some(c=>{
    if(c.zone!==f.zone)return false;
    const v=delta(c.axis,c.outer),ll=dot(v,v);
    return ll>.001&&f.poly.every(p=>{
     const d=delta(p,c.outer),t=dot(v,d)/ll;
     return Math.abs(v.x*d.y-v.y*d.x)<.01*Math.sqrt(ll)&&t>=-.001&&t<=1.001;
    });
   }))return [];
   if(f.kind!=='soffit')return [f];
   let parts=[f.poly];
   for(const c of j.cuts){
    if(c.zone!==f.zone||!f.poly.every(p=>Math.abs(p.z-c.bottom)<.01))continue;
    parts=parts.flatMap(poly=>C.subtract(poly,c.poly));
   }
   if(parts.length===1&&parts[0]===f.poly)return [f];
   return parts.filter(poly=>C.area(poly)>.001).map(poly=>({...f,siteCut:true,poly:poly.map(p=>({...p,z:f.poly[0].z}))}));
  });
 }
 // On stepped spans the lower covering continues under the overhang as far
 // as the mounted gable skin. Reuse the actual lower plane and rib origin.
 function coverings(m,items,C,faces){
  if(!items.some(f=>f.stepReturn))return faces;
  const out=faces.slice();
  for(let i=items.length-1;i>=0;i--){
   const item=items[i];
   if(!item.stepReturn)continue;
   const [a,b]=item.poly,mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   // A corner shared by the two slopes can have a cladding clearance.
   // Read both unshifted heights from the step, not from the wall skin.
   const edge=m.edges.find(e=>e.stepBase&&e.zoneId===item.zone&&near(e.p,a)&&near(e.q,b));
   if(!edge)continue;
   const lower=m.faces.find(f=>f.zoneId===item.zone&&C.contains(f.poly,mid)&&
    Math.abs(C.height(f,a)-edge.stepBase[0])<.01&&Math.abs(C.height(f,b)-edge.stepBase[1])<.01);
   if(!lower)continue;
   const poly=item.poly.map(({x,y})=>({x,y}));
   if(C.area(poly)<.001)continue;
   if(poly.reduce((sum,p,k)=>{const q=poly[(k+1)%poly.length];return sum+p.x*q.y-p.y*q.x;},0)<0)poly.reverse();
   out.push({...lower,poly,mountedContinuation:true});
   items.splice(i,1);
  }
  return out;
 }
 // The review includes steel behind the finished sheet. Clip the displayed
 // outer flange of a parallel purlin only where its run meets a fascia.
 function behindFascia(items,layout,m,zones,C){
  const planes=new Map(),runs=root.RainDrainage.runs(m,zones,C);
  for(const row of layout.runs){
   const line=runs.find(r=>{
    if(r.zoneId!==row.zoneId)return false;
    const a=delta(row.p,r.p),b=delta(row.q,r.p);
    const d=dot(a,r.inward),u=dot(a,r.u),v=dot(b,r.u);
    // At a shared head the omega continues under the main roof, beyond the
    // exposed gutter. Carry the same fascia plane through that reach only.
    const lo=Math.min(u,v),hi=Math.max(u,v);
    const beyond=Math.max(0,-lo)+Math.max(0,hi-r.len);
    return d>=-.01&&d<10&&Math.abs(dot(b,r.inward)-d)<.01&&
     Math.min(hi,r.len)-Math.max(lo,0)>.01&&beyond<=(row.headReachMm||0)/10+.01;
   });
   if(line)planes.set(row.id,line);
  }
  return items.flatMap(f=>{
   const r=planes.get(f.asikId);
   if(!r||f.kind!=='omegaPurlin')return [f];
   const distance=p=>dot(delta(p,r.p),r.inward)-.04;
   if(f.poly.every(p=>distance(p)>=0))return [f];
   const poly=[];
   f.poly.forEach((p,i)=>{
    const q=f.poly[(i+1)%f.poly.length],a=distance(p),b=distance(q);
    if(a>=0)poly.push(p);
    if((a>=0)!==(b>=0)){
     const t=a/(a-b);
     poly.push({x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y),z:p.z+t*(q.z-p.z)});
    }
   });
   return poly.length>=3?[{...f,poly}]:[];
  });
 }
 function draw(ctx,at,j,trims,width=ctx.canvas.width,height=ctx.canvas.height){
  const line=(pts,color,width,dash=[])=>{
   ctx.beginPath();pts.map(at).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();
  };
  ctx.save();ctx.lineJoin='round';ctx.lineCap='butt';
  for(const band of j.gutters){
   ctx.beginPath();band.map(at).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
   ctx.closePath();ctx.fillStyle='#64829366';ctx.fill();
   line(band.slice(2),'#a0b9c8',1);
  }
  for(const f of trims)if(f.kind==='vergeTrim'){
   ctx.beginPath();f.poly.map(at).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
   ctx.closePath();ctx.fillStyle=white;ctx.fill();
  }
  for(const seg of j.returns)line(seg,'#dce7ea',1.25,[3,2]);
  for(const c of j.caps)line([c.edge,c.outer],white,2);
  for(const c of j.cuts){
   const points=[c.outer,c.contact,c.back];
   line(points,'#172935',4);
   line(points,'#ffb857',2.2);
   const p=at(c.contact),q=at(c.back);
   if(p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height&&Math.hypot(p.x-q.x,p.y-q.y)>38){
    const text='Montaj kesimi';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const w=ctx.measureText(text).width+12,x=Math.max(w/2+2,Math.min(width-w/2-2,p.x));
    const y=p.y+(p.y<28||p.y>=q.y&&p.y<=height-28?17:-17);
    ctx.fillStyle='#172935';ctx.fillRect(x-w/2,y-9,w,18);ctx.fillStyle='#ffca78';ctx.fillText(text,x,y);
   }
  }
  ctx.restore();
 }
 root.RoofEdgeFinish={junctions,endFaces,notch,coverings,behindFascia,draw,white};
})(window);
