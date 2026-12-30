/* Identity and geometry for insulation assembled inside prefabricated wall panels.
   Lengths in the plan are cm. Cut sizes and core thickness are mm. Core quantity in m³ is for manufacturing only. */
window.WallFill=(()=>{
 'use strict';
 const rnd=n=>Math.round(n*1e6)/1e6;
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:6,useGrouping:false});
 const depth=k=>({6:40,10:80,15:130})[k]||0;
 const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
 const safe=v=>/^[\p{L}\p{N}][\p{L}\p{N} .,%()+/_-]{0,39}$/u.test(v);
 const normalize=v=>{
  const label=clean(v);
  return ['EPS','Taş yünü','Cam yünü','XPS','Poliüretan'].find(x=>x.toLocaleLowerCase('tr')===label.toLocaleLowerCase('tr'))||label;
 };
 const valid=n=>Number.isFinite(n)&&n>=0&&n<=999999999;
 // An old order could contradict the proposal. Only the conflicting sides need a fresh choice.
 function conflicts(o=G.opt){
  return o.jobSpec?.wool?['outer','inner'].filter(k=>o.customerSpec?.[k]&&normalize(o.customerSpec[k])!=='Taş yünü'):[];
 }
 function values(o=G.opt){
  const s=o.customerSpec||{},old=o.jobSpec?.wool?'Taş yünü':'';
  const result={...s,outer:normalize(s.outer||old),inner:normalize(s.inner||old)};
  for(const k of conflicts(o))result[k]='';
  return result;
 }
 const key=(name,density)=>name==='EPS'?'foam':'wall-m3:'+name+(name==='Taş yünü'&&density?'@'+density:'');
 const title=(name,density)=>name+(name==='Taş yünü'&&density?' · '+density+' kg/m³':'');
 const enable=(n)=>!!n&&safe(n);
 function label(k){
  const s=settings();
  return enable(s[k])?title(s[k],s.density):'';
 }
 function validate(d,fail){
  const rates=d.opt?.factory?.rates||{};
  for(const [k,v] of Object.entries(rates))if(PanelPrice.isKey(k)&&!valid(v))fail('Pano birim fiyatı geçersiz.');
 }
 function side(p){return p.dis?'outer':'inner'}
 const panelId=(r,p)=>'panel:'+r.owner.id+':'+p.a+':'+p.b;
 // A rough opening may span two panels. Intersect and union the rectangles in each cut.
 function netArea(a,b,H,openings){
  const cuts=openings.filter(c=>c.b>a&&c.a<b),xs=[a,b,...cuts.flatMap(c=>[c.a,c.b]).filter(x=>x>a&&x<b)].sort((x,y)=>x-y);
  let area=(b-a)*H;
  for(let i=1;i<xs.length;i++){
   let last=0;
   for(const c of cuts.filter(c=>c.a<xs[i]&&c.b>xs[i-1]).sort((x,y)=>x.z-y.z)){
    const end=Math.min(c.top,H);area-=(xs[i]-xs[i-1])*Math.max(0,end-Math.max(last,c.z));last=Math.max(end,last);
   }
  }
  return Math.max(0,area)/10000;
 }
 function panels(analysis=pfAnaliz()){
  const heights=window.AutoBay?.levels(G)?.seg,records=[];
  for(const r of analysis.runs){
   const H=heights?.get(r.owner.id)??Number(G.opt.h);
   const openings=r.items.flatMap(it=>G.elemanlar.filter(e=>e.segId===it.seg.id).map(e=>{
    const a=it.rev?it.off+it.L-e.t*it.L-e.en:it.off+e.t*it.L,z=PanelProduction.sill(e);
    return PanelProduction.cut({e,a,b:a+e.en,z,top:z+e.yuk});
   }));
   for(const p of r.slots){
    const cut=LoadingCore.panelCutMm(p,r,heights?.has(r.owner.id)),mid=(p.a+p.b)/2;
    const site=LoadingCore.siteStockMm(p,r.checkOpenings?.panels?.get(p),heights?.has(r.owner.id),r);
    const w=cut?cut/10:p.w,a=mid-w/2,b=mid+w/2;
    const segIds=r.items.filter(it=>it.off<p.b&&it.off+it.L>p.a).map(it=>it.seg.id);
    const split=p.el?.production?.splitWindow&&PanelProduction.describe(r,p,cut,heights?.has(r.owner.id))?.splitWindow;
    records.push({id:panelId(r,p),side:side(p),k:p.k,core:depth(p.k),height:G.opt.h*10,
     type:p.el?PanelProduction.kind(p.el):PanelProduction.system(),area:split?cut*(split.lower+split.upper)/1e6:netArea(a,b,H,openings),
     cut:!p.acik&&cut>0&&cut<=1250?cut:null,pending:!cut,...(site?{siteStockMm:site}:{}),...(site&&cut===400?{pairKey:LoadingCore.pairKey(p,r)}:{}),
     point:{x:r.ax+r.ux*mid,y:r.ay+r.uy*mid},segIds});
   }
  }
  for(const seg of BalconyWall.segments()){
   const l=BalconyWall.layout(seg);if(!l||l.height>G.opt.h||!(l.net>0)||![6,10].includes(seg.k))continue;
   l.pieces.forEach((p,i)=>records.push({id:'balcony:'+seg.id+':'+i,side:'outer',k:seg.k,core:depth(seg.k),height:G.opt.h*10,
    type:PanelProduction.system(),area:(p.cut??p.width*10)*l.height/100000,cut:p.cut,short:Math.round(l.height*10*1e4)/1e4,
    pending:p.cut==null,point:p.center,segIds:seg.bay?[]:[seg.id]}));
  }
  return records;
 }
 function identify(p,s){
  const name=s[p.side];
  if(!enable(name))return null;
  const density=name==='Taş yünü'?s.density:null;
  const display=title(name,density);
  return {...p,name,display,...(density?{density}:{}),rateKey:key(name,density),suffix:' · '+p.type+' · '+display};
 }
 const settings=()=>({...values(),density:G.opt.jobSpec?.density});
 function prepare(items,analysis){
  const s=settings();if(!s.inner&&!s.outer)return;
  const map=new Map(panels(analysis).map(p=>[p.id,p]));
  for(const row of items){
   const src=row.source,p=map.get(src.id);if(!p||row.group!=='Panel')continue;
   const f=identify(p,s);if(!f)continue;
   src.fill=f;src.jobShell=true;src.referenceId='';
   const opening=src.opening&&G.elemanlar.find(e=>e.id===src.opening.id);
   row.name+=PanelPrice.variant(opening)+f.suffix;
  }
 }
 // The same stock packer is used by the form and by the shipment calculator.
 function groups(records,s){
  const packed=new Map(),result=new Map();
  for(const p of records){
   const f=s?identify(p,s):p;if(!f)continue;
   const id=JSON.stringify([f.rateKey,f.core,f.k]);
   if(!result.has(id))result.set(id,{id,rateKey:f.rateKey,display:f.display,core:f.core,k:f.k,parts:[],area:0,used:0,pending:false});
   const a=result.get(id);
   a.area+=f.area;a.parts.push(f);a.pending||=f.pending||!f.core;
   if(f.siteStockMm||f.cut){
    const bucket=JSON.stringify([id,f.type,f.height]);
    if(!packed.has(bucket))packed.set(bucket,{a,items:[],h:f.height});
    packed.get(bucket).items.push({id:f.id,stockRule:{cutMm:f.cut,heightMm:f.height,thicknessMm:f.k*10,shortMm:f.short,siteStockMm:f.siteStockMm,pairKey:f.pairKey}});
   }else a.used+=f.area;
  }
  for(const {a,items,h} of packed.values()){
   const bins=LoadingCore.solidPacking(items);
   a.used+=bins.length*1.25*h/1000;
  }
  for(const a of result.values()){
   a.net=rnd(a.area*a.core/1000);a.need=rnd(a.used*a.core/1000);
   a.area=rnd(a.area);a.used=rnd(a.used);
  }
  return [...result.values()];
 }
 function append(result,issues){
  const parts=[];
  for(const row of result.rows){
   if(row.group!=='Panel')continue;
   for(const src of row.sources)if(src.fill)parts.push(src.fill);
   if(!row.sources[0]?.fill)continue;
   row.reason=(row.reason||'')+' Yalıtım panonun içinde sevk edilir.';
   if(row.stale||row.qty!=null&&row.qty!==(row.packing?.length??row.calculated))
    issues.push(row.name+' · Elle düzenlenen sevk miktarı farklı. Yalıtım standart üretim miktarından hesaplandı.');
  }
  const s=settings();
  if(conflicts().length)issues.push('Eski imalatta taş yünü, teklifte farklı bir yalıtım var. Teknik özelliklerde seçimi doğrulayın.');
  if(result.rows.some(r=>r.group==='Panel'&&r.sources.some(src=>!src.fill)))issues.push('Teknik özelliklerde pano yalıtımını seçin. Eksik panoların bedeli hesaplanmadı.');
  if([s.outer,s.inner].some(n=>n&&!enable(n)))issues.push('Duvar yalıtımı adını Teknik özellikler ekranında doğrulayın.');
  for(const a of groups(parts)){
   if(!a.core||a.pending)issues.push(a.display+' · Yalıtım için kesim eni ve iç kalınlığı doğrulayın.');
   if(!a.need)continue;
   const note='Net '+fmt(a.area)+' m² / '+fmt(a.net)+' m³. Üretim '+fmt(a.need)+' m³. Stok pano kesim artığı dahil. Panel içinde sevk edilir.'+(a.pending?' Kesim teyidi gerekli.':'');
   const sources=a.parts.map(p=>({id:'insulation:'+p.id,point:p.point,segIds:p.segIds,area:rnd(p.area),material:p.display}));
   result.rows.push({group:'Duvar yalıtımı',name:'Duvar yalıtımı · '+a.display,size:a.k*10+' mm pano · '+a.core+' mm yalıtım',
    key:'wall:'+a.id,unit:'m³',calculated:a.need,qty:0,spare:0,job:true,inPanel:true,fillRate:a.rateKey,
    netVolume:a.net,netArea:a.area,warning:note,reason:note,status:'Pano içinde',sources,basis:LoadingCore.fingerprint(JSON.stringify(sources))});
  }
 }
 function bill(add){
  const s=settings();if(!s.inner&&!s.outer)return;
  const parts=panels();
  for(const zone of ['outer','inner']){
   const filtered=parts.filter(p=>p.side===zone);
   for(const a of groups(filtered,s)){
    const where=zone==='outer'?'Dış duvar':'İç duvar';
    add('Net duvar yalıtımı',where+' · '+a.display,a.core+' mm · '+fmt(a.area)+' m²'+(a.pending?' · kesimi kontrol edin':''),'m³',a.net);
   }
  }
  for(const a of groups(parts,s))add('Fabrika ihtiyacı',a.display+' · '+a.core+' mm','Stok panoları ve açıklıklı panolar dahil','m³',a.need);
 }
 function surface(p){
  const name=values()[side(p)];
  return enable(name)?{jobDetail:'Duvar yalıtımı · '+name,layer:name==='Taş yünü'?'wallWool':name==='EPS'?'eps':'wallInsulation',color:name==='Taş yünü'?'#c4b979':name==='EPS'?'#d8d4bd':'#b5cacf'}:null;
 }


 const summary=()=>['Dış','İç'].map((text,i)=>text+' · '+(label(i?'inner':'outer')||'Seçilmedi')).join('   /   ');
 function bind(root){
  if(!isPref())return;
  const field=k=>root.querySelector('[data-field="'+k+'"]'),review=conflicts();
  const density=field('density');
  function refresh(){
   density.closest('label').hidden=!['outer','inner'].some(k=>normalize(field(k).value)==='Taş yünü');
  }
  for(const key of ['outer','inner','outerPick','innerPick'])field(key).addEventListener('change',refresh);
  refresh();
  const message=review.length?'Eski imalatta taş yünü seçili. Teklifte '+review.map(k=>(k==='outer'?'dış':'iç')+' duvar için '+G.opt.customerSpec[k]).join(', ')+' yazıyor. İlgili duvarı yeniden seçin.':'';
  if(message){
   const info=document.createElement('p');info.style.color='#903907';info.textContent=message;
   density.closest('fieldset').append(info);
  }
  root._wallChanges=()=>{
   refresh();
   if(review.some(k=>!field(k).value.trim()))throw Error(message);
   const saved=G.opt.jobSpec?.density??null;
   const value=density.value.trim();
   const n=density.closest('label').hidden?saved:value===''?null:Number(value.replace(',','.'));
   if(n!==null&&!(n>=1&&n<=1000))throw Error('Taş yünü yoğunluğunu kontrol edin.');
   return {density:n,dirty:n!==saved||G.opt.jobSpec?.wool};
  };
 }
 function apply(edit,s){
  if(!edit)return;
  for(const k of ['inner','outer'])if(s[k]){
   if(!safe(s[k]))throw Error('Yalıtım adı harf veya sayıyla başlamalı. Adı ve özel karakterleri kontrol edin.');
   s[k]=normalize(s[k]);
  }
  if(G.opt.jobSpec)delete G.opt.jobSpec.wool;
  if(edit.density!=null)(G.opt.jobSpec??={}).density=edit.density;
  else if(G.opt.jobSpec)delete G.opt.jobSpec.density;
 }
 return {prepare,append,panels,groups,netArea,bill,values,validate,surface,bind,apply,summary,settings,label,conflicts};
})();

// A finished panel is one priced product. The core volume is an internal quantity only.
window.PanelPrice=(()=>{
 'use strict';
 const prefix='panel-v1:';
 const keyOf=r=>prefix+JSON.stringify([r.name,r.size.replace(/ · yerleşim [\d,.]+ cm/giu,''),r.unit]);
 const isKey=k=>k.startsWith(prefix);
 const legacy=k=>k==='foam'||k.startsWith('wall-m3:')||k.includes(' · yalıtım hariç')||k.includes(' · dolgu hariç');
 function exportable(cfg){
  const current=obj=>Object.fromEntries(Object.entries(obj||{}).filter(([k])=>!legacy(k)));
  return {format:'factory-1',rates:current(cfg.rates),labels:current(cfg.labels),params:cfg.params,source:cfg.source};
 }
 function share(before,cfg){
  const old=before?.rates||{},next=cfg.rates||{};
  for(const k of new Set([...Object.keys(old),...Object.keys(next)])){
   if(!isKey(k)||old[k]===next[k]&&before?.labels?.[k]?.[2]===cfg.labels?.[k]?.[2])continue;
   for(const [i,l] of (G.building?.levels||[]).entries()){
    if(i===G.building.active)continue;
    const o=l.plan.opt;
    if(next[k]==null&&old[k]==null)continue;
    const f=o.factory??={rates:{},labels:{},params:{}};
    f.rates??={};f.labels??={};
    if(next[k]==null)delete f.rates[k];else f.rates[k]=next[k];
    if(cfg.labels?.[k])f.labels[k]=[...cfg.labels[k]];else delete f.labels[k];
   }
  }
 }
 function variant(e){
  if(!e||e.service)return '';
  if(e.tip_==='kapi'){
   const v=Joinery.info(e);
   return ' · '+({american:'Amerikan',melamine:'Melamin',steel:'Çelik',sheet:'Sac',panic:'Panik barlı',double:'Çift kanat sac'}[v.kind]||(v.pvc?'PVC':v.kind));
  }
  return e.penTip==='vasistas'||/vasistas/i.test(Joinery.info(e).cat?.ad||'')?' · Vasistas':'';
 }
 const norm=v=>String(v||'').toLocaleLowerCase('tr-TR').replace(/[×*]/g,'x').replace(/\s/g,'');
 function candidates(r,ref){
  const src=r.sources[0],a=src.openPanelRule,fill=src.fill;
  if(src.windowPart)return [];
  const dim=norm(r.size).match(/^(\d+x\d+x\d+)mm/);
  if(!dim||!fill||a?.pieces>1||!src.stockRule&&!a||r.name.includes('Servis'))return [];
  return (ref?.items||[]).filter(x=>{
   if(x.panelKey&&x.panelKey!==keyOf(r))return false;
   if(!(Number.isFinite(x.rate)&&x.rate>0&&x.qty>0&&Number.isFinite(x.amount)&&Math.abs(x.rate*x.qty-x.amount)<.02))return false;
   if(x.measure!=='adet'||norm(x.size).replace(/mm$/,'')!==dim[1])return false;
   const name=norm(x.name).replaceAll('i̇','i');
   const density=name.match(/(\d+(?:[.,]\d+)?)kg\/?m[³3]/);
   if(density&&Number(density[1].replace(',','.'))!==Number(fill.density))return false;
   if(!/pano|panel/.test(name))return false;
   for(const [token,value] of [['eps','EPS'],['strafor','EPS'],['polıüretan','Poliüretan'],['poliüretan','Poliüretan'],['poliuretan','Poliüretan'],['taşyünü','Taş yünü'],['camyünü','Cam yünü'],['xps','XPS']])
    if(name.includes(token)&&fill.name!==value)return false;
   for(const [token,value] of [['karkaslı','Karkaslı'],['oyma','Oyma'],['pres','Pres']])
    if(name.includes(token)&&fill.type!==value)return false;
   if(!a)return /dolu(pano|panel)/.test(name)&&!/kapılı|pencere|vasistas/.test(name);
   if(a.blind!==name.includes('körkasa'))return false;
   if(r.name.startsWith('Kapılı panel')){
    if(!name.includes('kapılı'))return false;
    const style=['Amerikan','Melamin','Çelik','PVC','Sac'].find(t=>r.name.includes(' · '+t+' · '));
    if(!style||!name.includes(norm(style)))return false;
    const w=name.match(/(\d+)'?(?:lik|lık|lük|luk)/);
    if(w&&+w[1]!==src.opening.en)return false;
    const size=name.match(/(\d+)[\/x](\d+)/);
    if(size&&(+size[1]*10!==(a.widthMm??src.opening.en*10)||+size[2]*10!==(a.heightMm??src.opening.yuk*10)))return false;
    return true;
   }
   if(!/pencere|vasistas/.test(name)||name.includes('vasistas')!==r.name.includes('Vasistas'))return false;
   const size=name.match(/(\d+)[\/x](\d+)/);
   return !!size&&+size[1]===src.opening.en&&+size[2]===src.opening.yuk;
  });
 }
 function link(ref,item,key){
  for(const x of ref.items)if(x.panelKey===key)delete x.panelKey;
  item.panelKey=key;
 }
 return {keyOf,isKey,exportable,share,variant,candidates,link};
})();
