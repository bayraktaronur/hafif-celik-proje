/* Plan coordinates are cm. A shipment unit is not necessarily a physical occurrence. */
(function(root){
 'use strict';
 const xy=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y);
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 function opening(o,s,nodes){
  if(!o||!s||o.segId!==s.id||!Number.isFinite(o.t)||!(o.en>0&&Number.isFinite(o.en)))return null;
  const p=nodes.get(s.n1),q=nodes.get(s.n2);
  if(!xy(p)||!xy(q))return null;
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
  if(!len||o.t< -1e-8||o.t*len+o.en>len+.001)return null;
  const a={x:p.x+dx*o.t,y:p.y+dy*o.t},b={x:a.x+dx*o.en/len,y:a.y+dy*o.en/len};
  return {a,b,p:mid(a,b),start:len*o.t,end:len*(1-o.t)-o.en};
 }
 function geometry(g){
  const nodes=new Map(g.nodes.map(n=>[n.id,n])),walls=new Map(g.segs.map(s=>[s.id,s])),openings=new Map();
  for(const o of g.elemanlar){
   const line=opening(o,walls.get(o.segId),nodes);
   if(line)openings.set(o.id,{...line,o});
  }
  function position(s){
   const o=openings.get(s.id);
   if(o)return {...o,id:s.id,kind:'opening'};
   // The generic list only knew point locations. Show both ends of a
   // roof axis even when the shipment row has no single point.
   const axis=s.roofTransfer==='frame'?s.frame:s.purlinRule||s.run;
   if(xy(axis?.p)&&xy(axis?.q)){
    const a=axis.p,b=axis.q;
    return {a,b,p:mid(a,b),id:s.id,kind:'source',label:axis.label||(axis.trussKind==='head'?'Baş makas':'Orta makas')};
   }
   if(!xy(s.point))return null;
   const p={x:s.point.x,y:s.point.y};
   if(s.id?.startsWith('panel:')&&[s.a,s.b,s.ux,s.uy].every(Number.isFinite)){
    const d=(s.b-s.a)/2,edge=t=>({x:p.x+t*s.ux,y:p.y+t*s.uy});
    return {p,a:edge(-d),b:edge(d),id:s.id,kind:'panel',label:s.panelLabel};
   }
   return {p,id:s.id,kind:s.id?.startsWith('joint:')?'joint':'source'};
  }
  return {nodes,walls,openings,position};
 }
 const norm=s=>String(s??'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function index(g,raw,buildingRows=null){
  const level=g.building?.levels[g.building.active],geo=geometry(g);
  const lookup=new Map(),catalog=buildingRows||raw;
  if(buildingRows)for(const r of raw)for(const s of r.sources||[])lookup.set(level.id+'/'+s.id,s);
  const rows=[];
  for(const r of catalog){
   const refs=buildingRows?(r.ids||[]).map(k=>lookup.get(k)).filter(Boolean):r.sources||[];
   const spanRow=buildingRows&&Number.isInteger(r.span)&&[r.span,r.span+1].includes(g.building?.active);
   if(buildingRows&&!refs.length&&r.where!==level.name&&!spanRow)continue;
   if(spanRow&&r.position)refs.push({id:'span/'+r.span+'/'+(r.ids?.[0]||r.name),point:r.position});
   const marks=refs.map(geo.position).filter(Boolean);
   const key=JSON.stringify([level?.id,r.where,r.group,r.name,r.size,r.key]);
   const group=marks.some(m=>m.kind==='joint')?'Birleşim':r.group;
   rows.push({key,r,refs,marks,group,search:norm([r.group,r.name,r.size,r.where,group,...marks.map(m=>m.o?.tip_),...marks.map(m=>m.label)].join(' '))});
  }
  return {rows,geo};
 }
 function matches(entry,type,id){
  return entry.refs.some(s=>type==='eleman'?s.id===id||s.opening?.id===id:type==='seg'?s.segIds?.includes(id):type==='node'?s.id?.startsWith('joint:'+id+':'):false);
 }
 function primary(rows,type,id){
  return rows.find(x=>type==='eleman'?x.refs.some(s=>s.id===id):matches(x,type,id))||rows.find(x=>matches(x,type,id));
 }
 function place(marks,project,w,h,r=10){
  const used=[];
  return marks.map(({p},i)=>{
   const origin=project(p);if(!xy(origin))return null;
   const x=origin.x,y=origin.y;
   if(x<0||x>w||y<0||y>h)return null;
   let a=x,b=y,ok=false;
   for(const d of [1.65,2.8,4.2,5.5]){
    for(let n=0;n<8;n++){
     const theta=(n-2)*Math.PI/4,u=x+r*d*Math.cos(theta),v=y+r*d*Math.sin(theta);
     if(u<r+1||v<r+1||u>w-r-1||v>h-r-1||used.some(t=>Math.hypot(t.a-u,t.b-v)<2*r+2))continue;
     a=u;b=v;ok=true;break;
    }
    if(ok)break;
   }
   const spot={x,y,a,b,i};used.push(spot);return spot;
  });
 }
 // Only record exact model coincidences. A manually entered coordinate is deliberately independent.
 function references(nodes,segs,elements){
  const map=new Map(),geo=geometry({nodes,segs,elemanlar:elements});
  for(const n of nodes)map.set('n/'+n.id,n);
  for(const [id,o] of geo.openings)for(const k of ['a','p','b'])map.set('e/'+id+'/'+k,o[k]);
  for(const s of segs){
   const a=geo.nodes.get(s.n1),b=geo.nodes.get(s.n2);
   if(xy(a)&&xy(b))map.set('w/'+s.id,mid(a,b));
  }
  return map;
 }
 function rulerRef(list,nodes,segs,elements){
  const ids=new Set(list),n=new Map(nodes.map(p=>[p.id,p]));
  return JSON.stringify([segs.filter(s=>ids.has(s.id)).map(s=>[s.id,n.get(s.n1)?.x,n.get(s.n1)?.y,n.get(s.n2)?.x,n.get(s.n2)?.y,s.k,s.pnlCfg?.dizi]),(elements||[]).filter(e=>ids.has(e.segId)).map(e=>[e.id,e.t,e.en])]);
 }
 function bind(note,a,b,g){
  const marks=[a,b].map(p=>p.ids?.length?{ids:p.ids,stamp:rulerRef(p.ids,g.nodes,g.segs,g.elemanlar)}:null);
  if(marks.some(Boolean))note.planMeasureRefs=marks;
  const all=references(g.nodes,g.segs,g.elemanlar);
  const refs=[a,b].map(p=>{
   if(!xy(p)||p.label==='Elle girildi')return null;
   const keys=[...all].filter(([,v])=>xy(v)&&Math.hypot(v.x-p.x,v.y-p.y)<.0001).map(([k])=>k);
   return keys.length===1?keys[0]:null;
  });
  if(refs.some(Boolean))note.atelierRefs=refs;
 }
 function stale(d){
  const notes=(d.annotations||[]).filter(o=>o.dimKind&&(Array.isArray(o.atelierRefs)||Array.isArray(o.planMeasureRefs)));
  if(!notes.length)return [];
  const all=references(d.n,d.s,d.e);
  return notes.flatMap(note=>{
   const rad=note.angle*Math.PI/180,length=note.w*(note.dimKind==='horizontal'?Math.abs(Math.cos(rad)):note.dimKind==='vertical'?Math.abs(Math.sin(rad)):1);
   const ends=[note,{x:note.x+note.w*Math.cos(rad),y:note.y+note.w*Math.sin(rad)}];
   return ends.flatMap((p,i)=>{
    const ref=note.planMeasureRefs?.[i];
    if(Array.isArray(ref?.ids)&&ref.stamp!==rulerRef(ref.ids,d.n,d.s,d.e))return [{id:note.id,side:i?'B':'A',key:'Pano veya yüz değişti',gap:null,length}];
    const key=note.atelierRefs?.[i];if(!key)return [];
    const v=all.get(key),gap=xy(v)?Math.hypot(p.x-v.x,p.y-v.y):null;
    return gap!=null&&gap<.0001?[]:[{id:note.id,side:i?'B':'A',key,gap,length}];
   });
  });
 }

 root.AtelierMap={bind,stale,xy,opening,geometry,norm,index,matches,primary,place};
})(typeof window==='undefined'?module.exports:window);
