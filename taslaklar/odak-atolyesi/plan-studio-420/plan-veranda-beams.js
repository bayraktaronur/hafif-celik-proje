(function(){
 function build(G){const out=[],done=new Set(),built=new Set();
  for(const roof of G.roofs){for(const id of roof.planVerandaBeams||[]){if(done.has(id)||G.roofs.some(r=>r.sourceRoomId===id))continue;done.add(id);const room=G.rooms.find(r=>r.id===id&&r.tip==='veranda');if(!room)continue;
   for(const s of G.segs.filter(s=>s.tip==='veranda'&&room.nodeIds.includes(s.n1)&&room.nodeIds.includes(s.n2))){const a=G.nodes.find(n=>n.id===s.n1),b=G.nodes.find(n=>n.id===s.n2);if(!a||!b)continue;const L=Math.hypot(b.x-a.x,b.y-a.y);if(L<=10||built.has(s.id))continue;built.add(s.id);const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;
    const trim=n=>{let value=0;for(const w of G.segs.filter(w=>w.tip!=='veranda'&&(w.n1===n.id||w.n2===n.id))){const p=G.nodes.find(n=>n.id===w.n1),q=G.nodes.find(n=>n.id===w.n2),l=Math.hypot(q.x-p.x,q.y-p.y),dot=Math.abs(ux*(q.y-p.y)/l-uy*(q.x-p.x)/l);if(dot>.001)value=Math.max(value,w.k/2/dot);}return value||5;};
    const t=[2,4].includes(roof.compound?.version)?roof.compound.t:null;
    if(t&&(Math.abs(a.y-b.y)>.01||Math.abs(a.y-t.y-t.axis)>.01))continue;
    const start=trim(a),end=L-trim(b);if(end<=start)continue;const level=window.CompoundGable?.verandaLevels(G).find(r=>r.id===id);
    const top=level?.top??(Number(roof.type==='bay'||roof.autoBay?G.opt.h:roof.wallTop??G.opt.h)||280),bottom=level?.clear??(top-10);
    const poly=[[start,-5],[end,-5],[end,5],[start,5]].map(([d,t])=>({x:a.x+ux*d-uy*t,y:a.y+uy*d+ux*t}));
    const low=poly.map(p=>({...p,z:bottom})),high=poly.map(p=>({...p,z:top})),meta={kind:'beam',sourceSegmentId:s.id,roomId:id,color:'#aebdcc',shade:.9};out.push({...meta,poly:low.slice().reverse()},{...meta,poly:high});for(let i=0;i<4;i++){const j=(i+1)%4;out.push({...meta,poly:[low[i],low[j],high[j],high[i]]});}
   }
  }}return out;
 }
 // Remove occupied portions of a vertical end board in its own plane.
 // Distance along the board is X and storey-relative elevation is Y.
 function clearEnd(poly,normal,solids){
  if(!solids?.length)return [poly];
  const p=poly[0],q=poly.find(t=>Math.hypot(t.x-p.x,t.y-p.y)>.001);
  if(!q)return [];
  const L=Math.hypot(q.x-p.x,q.y-p.y),u={x:(q.x-p.x)/L,y:(q.y-p.y)/L};
  const face=poly.map(t=>({x:(t.x-p.x)*u.x+(t.y-p.y)*u.y,y:t.z}));
  let parts=[face];
  for(const r of solids){
   let a=-Infinity,b=Infinity;
   for(const k of ['x','y']){
    const delta=normal[k]*.8,lo=r[k]+Math.min(0,delta),hi=r[k]+r[k==='x'?'w':'h']+Math.max(0,delta);
    if(Math.abs(u[k])<1e-7){
     if(p[k]<=lo+.0001||p[k]>=hi-.0001){b=-Infinity;break}
    }else{
     const x=(lo-p[k])/u[k],y=(hi-p[k])/u[k];
     a=Math.max(a,Math.min(x,y));b=Math.min(b,Math.max(x,y));
    }
   }
   if(b-a<.001||r.hi<=r.lo)continue;
   const rect=[{x:a,y:r.lo},{x:b,y:r.lo},{x:b,y:r.hi},{x:a,y:r.hi}];
   if(parts.some(part=>RoofCore.intersect(part,rect).length))solids.notched=true;
   parts=parts.flatMap(part=>RoofCore.subtract(part,rect));
  }
  return parts.map(part=>part.map(t=>({x:p.x+t.x*u.x,y:p.y+t.x*u.y,z:t.y})));
 }
 // Standard porches are framed on real plan nodes, not roof rectangle corners.
 // A sketch with no support settings may span several roof sections on one porch.
 function outlineOnly(g,z){
  return !!z.sourceRoomId&&!z.attachment&&!z.supports&&!z.compound&&g.rooms.some(r=>r.id===z.sourceRoomId&&r.tip==='veranda');
 }
 function standard(g,issues){
  const empty={posts:[],beams:[]};
  if(g.sistem!=='prefabrik'||!g.segs.some(s=>s.tip==='veranda'))return empty;
  const nodes=new Map(g.nodes.map(n=>[n.id,n])),adj=new Map(),posts=new Map(),beams=[];
  for(const s of g.segs)for(const id of [s.n1,s.n2]){
   if(!adj.has(id))adj.set(id,[]);
   adj.get(id).push(s);
  }
  const at=id=>adj.get(id)||[],free=id=>at(id).every(s=>s.tip==='veranda');
  const rooms=g.rooms.filter(r=>r.tip==='veranda'),levels=CompoundGable.verandaLevels(g);
  const close=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)<.01;
  const children=new Map(),bad=new Set(),occupied=new Set(),seen=new Set();
  const reject=(s,why)=>{
   issues.push('Veranda '+s.id+' · '+why);
   bad.add(s.n1);bad.add(s.n2);
  };
  // Explicit child roofs must reference the same joints. Respect disabled beams
  // and non-standard profiles. Never redraw an unmatched support as a standard one.
  function child(z){
   if(children.has(z.id))return children.get(z.id);
   const base=z.attachment?.base||z;
   const list=RoofStudio.verandaMembers(z).map(m=>({...m,center:RoofCore.transform(base,m),key:[z.id,m.kind,m.x,m.y].join('/')}));
   children.set(z.id,list);return list;
  }
  for(const s of g.segs){
   if(s.tip!=='veranda')continue;
   const a=nodes.get(s.n1),b=nodes.get(s.n2);
   if(!a||!b||!free(a.id)&&!free(b.id))continue;
   const group=rooms.filter(r=>r.nodeIds.includes(a.id)&&r.nodeIds.includes(b.id)).map(r=>r.id);
   const owners=g.roofs.filter(z=>group.includes(z.sourceRoomId)||z.planVerandaBeams?.some(id=>group.includes(id)));
   const levelsHere=levels.filter(l=>group.includes(l.id));
   if(owners.some(z=>z.compound&&[2,4].includes(z.compound.version))||levelsHere.some(l=>l.beam!==10)){
    bad.add(a.id);bad.add(b.id);continue;
   }
   const axis=Math.abs(a.y-b.y)<.001?'x':Math.abs(a.x-b.x)<.001?'y':null;
   const L=Math.hypot(b.x-a.x,b.y-a.y);
   if(!axis||L<.001){reject(s,'Doğrultu ve geçme açısını kontrol edin.');continue;}
   const {cutA,cutB,netMm}=LoadingCore.verandaSpan(nodes,at,s,axis,L);
   if(!netMm){reject(s,'Direk yüzleri arasında kiriş için yer yok.');continue;}
   const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;
   const p={x:a.x+cutA*ux,y:a.y+cutA*uy},q={x:b.x-cutB*ux,y:b.y-cutB*uy};
   const owner=owners.find(z=>z.planVerandaBeams?.some(id=>group.includes(id)));
   const explicit=owners.filter(z=>group.includes(z.sourceRoomId)&&!outlineOnly(g,z));
   const anchors=[a,b].filter(n=>free(n.id)),picks=new Map();
   let top=levelsHere[0]?.top??(owner&&!owner.autoBay&&owner.type!=='bay'?owner.wallTop:null)??g.opt.h;
   let pickMember;
   if(explicit.length){
    if(explicit.length!==1){reject(s,'Çatıların ortak mesnedini kontrol edin.');continue;}
    const z=explicit[0],sp=z.supports||{};
    if([sp.post?.width,sp.post?.depth,sp.beam?.width,sp.beam?.depth].some(d=>d!=null&&d!==100)||(z.floorLevel||0)!==0){
     reject(s,'Özel kesit veya taban kotu korunuyor. Bağlantıyı kontrol edin.');continue;
    }
    const members=child(z);
    const match=members.find(m=>m.kind==='beam'&&close(m.center,{x:(p.x+q.x)/2,y:(p.y+q.y)/2})&&Math.abs(m.length-netMm/10)<.01);
    if(!match){if(members.some(m=>m.kind==='beam'&&m.sourceSegmentId===s.id))reject(s,'Kiriş uçlarını kontrol edin.');continue;}
    pickMember=match.key;top=match.top;
    for(const n of anchors){
     const member=members.find(m=>m.kind==='post'&&close(m.center,n)&&Math.abs(m.top-top)<.001);
     if(member)picks.set(n.id,member.key);
    }
    if(picks.size!==anchors.length){reject(s,'Yavru çatı direk aksını kontrol edin.');continue;}
   }
   if(!(top>10.5)||!Number.isFinite(top)||levelsHere.some(l=>Math.abs(l.top-top)>.001)){
    reject(s,'Kiriş ve direk üst kotlarını kontrol edin.');continue;
   }
   const ends=[a.id,b.id].sort().join('/');
   if(seen.has(ends)){reject(s,'Üst üste kirişler var. U adedini kontrol edin.');continue;}
   seen.add(ends);
   for(const n of anchors){
    const prev=posts.get(n.id),face=[n.id,axis,Math.sign((n===a?b:a)[axis]-n[axis])].join('/');
    if(occupied.has(face)||prev&&(Math.abs(prev.top-top)>.001||prev.pickMember!==picks.get(n.id))){
     bad.add(n.id);issues.push('Veranda '+n.id+' · Aynı yüzde iki kiriş veya farklı kot var. Geçme detayını kontrol edin.');
    }
    occupied.add(face);
    if(!prev)posts.set(n.id,{node:n,top,pickMember:picks.get(n.id)});
   }
   beams.push({seg:s,group,p,q,netMm,axisMm:L*10,top,anchors,pickMember});
  }
  // Leave a conflicted run in the legacy preview as a whole, without partial counts.
  let changed=true;
  while(changed){
   changed=false;
   for(const b of beams)if(b.anchors.some(n=>bad.has(n.id)))for(const n of b.anchors)if(!bad.has(n.id)){bad.add(n.id);changed=true;}
  }
  return {posts:[...posts.values()].filter(p=>!bad.has(p.node.id)),beams:beams.filter(b=>b.anchors.every(n=>!bad.has(n.id)))};
 }
 window.PlanVerandaBeams={build,clearEnd,standard,outlineOnly};
})();
