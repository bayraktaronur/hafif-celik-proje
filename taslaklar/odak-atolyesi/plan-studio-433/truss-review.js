// Drawing-wide M number + sheet-local key. This is a projection check only.
// Never combine steel, approve a bearing or change a saved adjustment here.
window.TrussReview=(()=>{
 'use strict';
 const pad=i=>String(i+1).padStart(2,'0');
 const fmt=x=>Number(x.toFixed(3)).toLocaleString('tr-TR',{maximumFractionDigits:3});
 const length=t=>Math.hypot(t.q.x-t.p.x,t.q.y-t.p.y);
 function shared(a,b){
  const {p,q}=a,L=length(a),eps=1e-5;
  if(!(L>eps&&length(b)>eps))return null;
  const dx=(q.x-p.x)/L,dy=(q.y-p.y)/L;
  const distance=r=>Math.abs((r.y-p.y)*dx-(r.x-p.x)*dy);
  if(distance(b.p)>eps||distance(b.q)>eps)return null;
  const st=r=>(r.x-p.x)*dx+(r.y-p.y)*dy;
  const start=Math.max(0,Math.min(st(b.p),st(b.q))),end=Math.min(L,Math.max(st(b.p),st(b.q)));
  if(!(end-start>eps))return null;
  const point=d=>({x:p.x+dx*d,y:p.y+dy*d});
  return {p:point(start),q:point(end),cm:end-start};
 }
 function collect(zones,frames,offset=0){
  const groups=zones.map((zone,i)=>({zone,code:'Ç'+pad(i+offset),members:[]}));
  const byZone=new Map(groups.map(g=>[g.zone.id,g]));
  const byFrame=new Map(),items=[],pairs=[];
  for(const frame of frames){
   const g=byZone.get(frame.zoneId);
   if(!g)continue;
   const {p,q}=frame,axis=Math.abs(p.x-q.x)<Math.abs(p.y-q.y)?'x':'y';
   const item={frame,no:items.length+1,zone:g.zone,code:g.code,pos:Math.round(p[axis]*10000),notes:[]};
   g.members.push(item);byFrame.set(frame,item);items.push(item);
  }
  for(const g of groups){
   g.members.slice().sort((a,b)=>a.pos-b.pos).forEach((m,i)=>{
    m.key='M'+pad(i);m.ref=m.code+'/'+m.key;m.label='M'+m.no+' · '+m.ref;
   });
  }
  for(let i=0;groups.length>1&&i<items.length;i++){
   const a=items[i];
   for(let j=i+1;j<items.length;j++){
    const b=items[j];
    if(a.zone===b.zone)continue;
    const span=shared(a.frame,b.frame);
    if(!span)continue;
    const message=a.label+' ve '+b.label+' planda '+fmt(span.cm)+' cm aynı hatta. Kot ve birleşimi kontrol edin. İki yerleşim ayrı sayıldı.';
    a.notes.push(message);b.notes.push(message);
    pairs.push({a,b,...span,message});
   }
  }
  return {items,groups,byFrame,pairs};
 }
 function apply(result,review){
  result.frameIssues=[];
  const pending=text=>{result.frameIssues.push(text);(result.jobIssues??=[]).push(text);};
  for(const {zone,code,members} of review.groups){
   const n=members.filter(m=>m.frame.supported!==true).length;
   if(n)pending(code+' · '+zone.name+' · '+members.length+' makastan '+n+' tanesinin mesnetleri teyit bekliyor.');
  }
  for(const pair of review.pairs)pending(pair.message);
  for(const row of result.rows){
   if(row.sources?.[0]?.roofTransfer!=='frame')continue;
   const members=row.sources.map(s=>review.byFrame.get(s.frame)).filter(Boolean);
   if(!members.length)continue;
   const codes=members.map(m=>m.label).join(', ');
   const missing=members.filter(m=>m.frame.supported!==true);
   const notes=[...new Set(members.flatMap(m=>m.notes))];
   row.placement=members.length+' yerleşim · '+codes;
   row.frameNote=[row.placement+'.',missing.length?'Mesnet teyidi gerekenler '+missing.map(m=>'M'+m.no).join(', ')+'.':'',...notes].filter(Boolean).join(' ');
   row.warning=row.frameNote+' '+(row.warning||'');
   row.reason=row.frameNote+' '+(row.reason||'');
  }
  result.frameSummary={total:review.items.length,unconfirmed:review.items.filter(m=>m.frame.supported!==true).length,shared:review.pairs.length};
 }
 // Only simple, single-span takeoffs. Compound roof shop geometry has separate rules.
 function spanMetres(row){
  const src=row.sources||[],frames=src.filter(s=>s.roofTransfer==='frame'&&s.frame?.p&&s.frame?.q);
  if(frames.length&&frames.length===src.length){
   const mean=frames.reduce((sum,s)=>sum+length(s.frame),0)/frames.length;
   if(mean>0&&Number.isFinite(mean))return mean/100;
  }
  const text=(row.stockSize??row.size).match(/mesnet açıklığı (\d+(?:[.,]\d+)?) mm$/);
  return text?Number(text[1].replace(',','.'))/1000:0;
 }
 return {collect,apply,shared,spanMetres,fmt};
})();
