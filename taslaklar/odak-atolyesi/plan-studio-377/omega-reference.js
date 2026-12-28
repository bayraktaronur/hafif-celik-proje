/* Read only model-space dimensions under a single wall omega heading.
   CAD X,Y -> local X,-Y, in cm. Only translation is fitted, never scaling,
   mirroring, rotating, stretching an end or substituting a stock length. */
window.OmegaReference=(()=>{
 'use strict';
 const tol=.02;
 function read(text,unit=1){
  if(![1,.1].includes(unit)||typeof text!=='string'||text.length>42000000||text.includes('\0'))throw Error('Metin DXF dosyası seçin (en çok 40 MB).');
  const rows=[],titles=[],panels=[],number=(e,key)=>e[key]?Number(e[key])*unit:NaN;
  let model=false,e={},at=0;
  function emit(){
   if(e[0]==='SECTION'){model=e[2]==='ENTITIES';return}
   if(e[0]==='ENDSEC'){model=false;return}
   if(!model||+e[67]===1||e[410]&&e[410].toLowerCase()!=='model')return;
   if(e[0]==='LWPOLYLINE'&&(Number(e[70])&1)&&e.x?.length===4&&e.y?.length===4&&!e.arc){
    const X=Math.min(...e.x),U=Math.max(...e.x),Y=Math.min(...e.y),V=Math.max(...e.y);
    if([X,Y,U,V].every(Number.isFinite)&&e.x.every((x,i)=>Math.abs(x-e.x[(i+1)%4])<tol||Math.abs(e.y[i]-e.y[(i+1)%4])<tol))panels.push([X,Y,U,V]);
   }else if(e[0]==='TEXT'||e[0]==='MTEXT'){
    const label=(e[1]||'').replace(/\\U\+([a-f0-9]{4})/ig,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\[a-z][^;]*;/ig,'').toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ş/g,'s').replace(/[^a-z]/g,'');
    if(label==='duvaromegasiyerlesimplani')titles.push([number(e,10),-number(e,20)]);
   }else if(e[0]==='DIMENSION'&&[0,1].includes(Number(e[70])&7)){
    const x=number(e,13),y=-number(e,23),u=number(e,14),v=-number(e,24);
    if(![x,y,u,v].every(Number.isFinite)||Math.min(Math.abs(x-u),Math.abs(y-v))>tol||Math.max(Math.abs(x-u),Math.abs(y-v))<1)return;
    rows.push([x,y,u,v]);if(rows.length>30000)throw Error('Yalnız omega paftasını DXF olarak kaydedin.');
   }
  }
  function line(){const end=text.indexOf('\n',at),s=text.slice(at,end<0?text.length:end).trim();at=end<0?text.length:end+1;return s}
  while(at<text.length){
   const key=line(),v=line();
   if(key==='0'){emit();e={0:v}}
   else if(e[0]==='LWPOLYLINE'&&(key==='10'||key==='20'||key==='42')){
    if(key==='42'){if(+v)e.arc=true}
    else if(key==='10')(e.x??=[]).push(Number(v)*unit);
    else (e.y??=[]).push(-Number(v)*unit);
   }else if(/^(1|2|10|20|13|23|14|24|67|70|410)$/.test(key))e[key]=v;
  }
  emit();
  if(titles.length!==1||!titles[0].every(Number.isFinite))throw Error('Model alanında tek bir “Duvar Omegası Yerleşim Planı” başlığı gerekli.');
  return {rows,panels,title:titles[0]};
 }
 function compare(cad,plan,core){
  const rooms=plan.rooms;
  if(plan.voids?.length)throw Error('Merdiven boşluğu olan katta uçları elle inceleyin.');
  if(!rooms.length||!rooms.every(r=>Math.abs(r.angle-rooms[0].angle)<.001&&[0,90].includes(r.angle))||rooms.some(r=>r.uncertain))throw Error('Karşılaştırmak için tek bir yatay veya dikey yön ve net mahal sınırları gerekli.');
  const horizontal=rooms[0].angle===0;
  const project=(x,y,u,v)=>horizontal?{axis:y,a:Math.min(x,u),b:Math.max(x,u)}:{axis:x,a:Math.min(y,v),b:Math.max(y,v)};
  const line=p=>project(p.a.x,p.a.y,p.b.x,p.b.y);
  const [x,y]=cad.title,parts=plan.parts.map(line);
  if(parts.length<3||parts.length>800)throw Error('Karşılaştırma için 3–800 hat gerekli.');
  const min=Math.min(...rooms.map(r=>r.lo)),max=Math.max(...rooms.map(r=>r.hi));
  const start=Math.min(...parts.map(p=>p.a)),end=Math.max(...parts.map(p=>p.b));
  const reach=Math.max(2000,2*Math.max(max-min,end-start));
  const refs=cad.rows.filter(([X,Y,U,V])=>Math.abs(X-x)<reach&&Math.abs(U-x)<reach&&Y<y&&V<y&&Y>y-reach&&V>y-reach&&Math.abs(horizontal?Y-V:X-U)<tol).map(l=>project(...l));
  if(!refs.length||refs.length*parts.length>600000)throw Error('Omega paftası ve birimini kontrol edin.');
  // Locate the building by its physical panel centrelines in both directions.
  // Omega positions must not vote for their own coordinate system.
  const walls=[...new Map(rooms.flatMap(r=>r.edges).map(e=>[e.id,e])).values()];
  const panels=cad.panels.filter(([X,Y,U,V])=>Math.abs(X-x)<reach&&Math.abs(U-x)<reach&&Y<y&&V<y&&Y>y-reach&&V>y-reach);
  if(!panels.length||panels.length*walls.length>500000)throw Error('Omega paftasında dikdörtgen pano sınırlarını kontrol edin.');
  function register(dim){
   const votes=new Map(),vert=dim==='x',other=vert?'y':'x';
   for(const [X,Y,U,V] of panels){
    const k=vert?U-X:V-Y,span=vert?V-Y:U-X,axis=vert?(U+X)/2:(V+Y)/2;
    if(span<20||span>200||k<5||k>16)continue;
    for(const e of walls){
     if(Math.abs(e.a[dim]-e.b[dim])>tol||Math.abs(e.k-k)>tol)continue;
     const diff=axis-e.a[dim],key=Math.round(diff*10);
     let v=votes.get(key);if(!v)votes.set(key,v={diff,score:0,axes:new Set()});
     if(Math.abs(diff-v.diff)<=tol){v.score+=span;v.axes.add(e.a[dim])}
    }
   }
   const [best,runner]=[...votes.values()].filter(v=>v.axes.size>=2).sort((a,b)=>b.score-a.score);
   if(!best||runner&&runner.score>=best.score*.95)throw Error('İki yönde bağımsız pano aksı doğrulanamadı. Öneri yapılmadı.');
   return best.diff;
  }
  const dx=register('x'),dy=register('y');
  const best={du:horizontal?dy:dx,dt:horizontal?dx:dy};
  const ref=refs.map(l=>({axis:l.axis-best.du,a:l.a-best.dt,b:l.b-best.dt}))
    .filter(l=>l.axis>=min-tol&&l.axis<=max+tol&&l.b>=start-tol&&l.a<=end+tol);
  const same=(p,q)=>Math.abs(p.axis-q.axis)<=tol&&Math.abs(p.a-q.a)<=tol&&Math.abs(p.b-q.b)<=tol;
  function count(lines,list){
   const used=new Set();
   for(const p of lines){
    const i=list.findIndex((q,i)=>!used.has(i)&&same(p,q));
    if(i>=0)used.add(i);
   }
   return used.size;
  }
  const matches=count(parts,ref);
  function inside(q,room){
   const x=horizontal?(q.a+q.b)/2:q.axis,y=horizontal?q.axis:(q.a+q.b)/2;
   let hit=false;
   for(const {a,b} of room.edges)if((a.y>y)!==(b.y>y)&&x<a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))hit=!hit;
   return hit;
  }
  const result=[],assigned=new Set(),proposals=[];
  for(const r of rooms){
   const lines=plan.parts.filter(p=>p.roomId===r.id).map(line);
   const subset=ref.filter(q=>q.axis>r.lo&&q.axis<r.hi&&inside(q,r)&&lines.some(p=>Math.min(q.b,p.b)-Math.max(q.a,p.a)>.5*Math.max(q.b-q.a,p.b-p.a)));
   const hits=count(lines,subset),entry={id:r.id,name:r.name,hits,total:lines.length,refs:subset.length};
   result.push(entry);
   for(const p of subset){
    if(assigned.has(p))throw Error('Bir ölçü birden fazla mahalle eşleşiyor. İlk aks önerilmedi.');
    assigned.add(p);
   }
   if(hits===lines.length&&hits===subset.length||subset.length<2||subset.length!==lines.length)continue;
   const step=plan.cfg.step;
   const gap=Math.round((Math.min(...subset.map(q=>q.axis))-r.lo)*1000)/1000;
   if(gap<=0||gap>step+tol||new Set(subset.map(q=>q.axis)).size<2)continue;
   const spec={roomId:r.id,edge:'min',offset:Math.min(gap,step),step,angle:r.angle};
   if(r.ends?.some(e=>e.outer))continue; // An end treatment is independent of grid alignment.
   const trial=core.layout(r.edges,r.angle,{...plan.cfg,first:spec});
   if(trial.error||trial.parts.length!==lines.length||trial.parts.some(p=>p.edgeRisk||p.over||p.split)||count(trial.parts.map(line),subset)!==lines.length)continue;
   // Same per-room span multiset. The CAD is allowed to move axes only.
   const lengths=items=>items.map(p=>Math.round((p.b-p.a)*1000)).sort((a,b)=>a-b).join(',');
   if(lengths(lines)!==lengths(trial.parts.map(line)))continue;
   proposals.push(spec);entry.proposed=spec.offset;
  }
  if(assigned.size!==ref.length||ref.length!==parts.length)throw Error('Pafta ölçüleri tüm hatlara tek tek bağlanamadı. Otomatik aks önerilmedi.');
  return {dx,dy,matches,total:parts.length,result,proposals,ref,horizontal};
 }
 return {read,compare};
})();
