/* Identity, geometry and commercial data for insulation assembled inside prefabricated wall panels.
   Lengths in the plan are cm. Cut sizes and core thickness are mm. Cost and inventory are per m³. */
window.WallFill=(()=>{
 'use strict';
 const rnd=n=>Math.round(n*1e6)/1e6;
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:6,useGrouping:false});
 const money=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
 const depth=k=>({6:40,10:80,15:130})[k]||0;
 const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
 const safe=v=>/^[\p{L}\p{N}][\p{L}\p{N} .,%()+/_-]{0,39}$/u.test(v);
 const normalize=v=>{
  const label=clean(v);
  return ['EPS','Taş yünü','Cam yünü','XPS','Poliüretan'].find(x=>x.toLocaleLowerCase('tr')===label.toLocaleLowerCase('tr'))||label;
 };
 const valid=n=>Number.isFinite(n)&&n>=0&&n<=999999999;
 const ownKey=k=>k==='foam'||k.startsWith('wall-m3:');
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
  const o=d.opt,b=o.wallStock;
  if(b!==undefined&&(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length>300||
   Object.entries(b).some(([k,v])=>!ownKey(k)||k.length>85||!valid(v))))fail('Duvar yalıtımı stok kaydı geçersiz.');
  for(const [k,v] of Object.entries(o.factory?.rates||{}))if(k.startsWith('wall-m3:')&&!valid(v))fail('Duvar yalıtımı fiyatı geçersiz.');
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
    const cut=LoadingCore.stockWidth(p.w,Modular.cutMm(p.w))?.cutMm,mid=(p.a+p.b)/2;
    const w=cut?cut/10:p.w,a=mid-w/2,b=mid+w/2;
    const segIds=r.items.filter(it=>it.off<p.b&&it.off+it.L>p.a).map(it=>it.seg.id);
    records.push({id:panelId(r,p),side:side(p),k:p.k,core:depth(p.k),height:G.opt.h*10,
     type:p.el?PanelProduction.kind(p.el):PanelProduction.system(),area:netArea(a,b,H,openings),
     cut:!p.acik&&cut>0&&cut<=1250?cut:null,pending:!cut,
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
  return {...p,name,display,rateKey:key(name,density),suffix:' · '+p.type+' · '+display};
 }
 const settings=()=>({...values(),density:G.opt.jobSpec?.density});
 function prepare(items,analysis){
  const s=settings();if(!s.inner&&!s.outer)return;
  const map=new Map(panels(analysis).map(p=>[p.id,p]));
  for(const row of items){
   const src=row.source,p=map.get(src.id);if(!p||row.group!=='Panel')continue;
   const f=identify(p,s);if(!f)continue;
   src.fill=f;src.jobShell=true;src.referenceId='';
   row.name+=f.suffix;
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
   if(f.cut){
    const bucket=JSON.stringify([id,f.type,f.height]);
    if(!packed.has(bucket))packed.set(bucket,{a,items:[],h:f.height});
    packed.get(bucket).items.push({id:f.id,stockRule:{cutMm:f.cut,heightMm:f.height,shortMm:f.short}});
   }else a.used+=f.area;
  }
  for(const {a,items,h} of packed.values()){
   const bins=items.some(x=>x.stockRule.shortMm)?BalconyWall.pack(items,LoadingCore.packPanels):
    LoadingCore.packPanels(items.map(x=>({id:x.id,cutMm:x.stockRule.cutMm})));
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
  if(result.rows.some(r=>r.group==='Panel'&&r.sources.some(src=>!src.fill)))issues.push('Yalıtımı seçilmemiş panolar var. Teknik özellikleri kontrol edin. Bu panoların yalıtım ihtiyacı ve bedeli eksik.');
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


 const allOptions=()=>G.building?G.building.levels.map((l,i)=>i===G.building.active?G.opt:l.plan.opt):[G.opt];
 const readRate=(o,k)=>o.factory?.rates?.[k];
 function setRate(o,k,v){
  if(v==null){if(o.factory?.rates)delete o.factory.rates[k];return}
  const f=o.factory??={};f.rates??={};f.labels??={};f.params??={};f.rates[k]=v;
 }
 function share(before,cfg){
  const old=before?.rates||{},after=cfg.rates||{};
  for(const k of new Set([...Object.keys(old),...Object.keys(after)]))if(ownKey(k)&&old[k]!==after[k]){
   if(after[k]!=null&&!valid(after[k]))throw Error('Yalıtım birim fiyatını kontrol edin.');
   for(const o of allOptions())if(o!==G.opt)setRate(o,k,after[k]);
  }
 }
 // Stock is a single project allowance on the ground floor. Preview never posts a warehouse movement.
 function combine(list){
  const map=new Map();
  for(const a of list){
   const r=map.get(a.rateKey)||{rateKey:a.rateKey,display:a.display,net:0,need:0,pending:false};
   r.net=rnd(r.net+a.net);r.need=rnd(r.need+a.need);r.pending||=a.pending;
   map.set(a.rateKey,r);
  }
  return [...map.values()];
 }
 const summary=()=>['Dış','İç'].map((text,i)=>text+' · '+(label(i?'inner':'outer')||'Seçilmedi')).join('   /   ');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const markup='<fieldset class="wi"><legend>Duvar yalıtımı <small>Tüm katların toplamı</small></legend><div class="wi-cards"></div><p class="wi-note"></p><p>Fabrika ihtiyacı kesim artığını içerir. Şantiyeye yalnızca hazır panolar gider. Stok ve fiyatlar bu projeye aittir, müşteri sunumuna girmez.</p></fieldset>';
 const styles=['#customerEditor .wi legend small{font-weight:400;font-size:12px;float:right;color:#526978}',
 '#customerEditor .wi-cards{clear:both;display:grid;gap:8px}',
 '#customerEditor .wi-card{background:#f2f7f6;border:1px solid #ccded9;border-radius:9px;padding:11px 13px;display:grid;gap:8px}',
 '#customerEditor .wi-head,#customerEditor .wi-foot{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:space-between;font-size:13px;color:#365763}',
 '#customerEditor .wi-head b{color:#075c50;font-size:15px}#customerEditor .wi-foot b{color:#07493f}',
 '#customerEditor .wi-card .wi-foot b.wi-alert{color:#984509!important}#customerEditor .wi-card input{padding:7px 9px}',
 '#customerEditor .wi-note:empty{display:none}#customerEditor .wi-note{color:#8c470d}'].join('\n');
 function bind(root){
  if(!isPref())return;
  const host=root.querySelector('.wi-cards'),note=root.querySelector('.wi-note');
  const opts=allOptions(),stock=opts[0].wallStock||{},inputs=new Map();
  const field=k=>root.querySelector('[data-field="'+k+'"]');
  const floors=G.building?.levels||[],other=[];
  for(const [i,l] of floors.entries())if(i!==G.building.active)BuildingStudio.inPlan(l.plan,()=>other.push(...groups(panels(),settings())));
  const base=panels(),review=conflicts();
  const visible=new Set();
  const conflictMessage=review.length?'Eski imalatta taş yünü seçili. Teklifte '+review.map(k=>(k==='outer'?'dış':'iç')+' duvar için '+G.opt.customerSpec[k]).join(', ')+' yazıyor. İlgili duvarı yeniden seçin.':'';
  if(review.length){
   const info=document.createElement('p');info.className='wi-note';info.textContent=conflictMessage;host.before(info);
  }
  const read=v=>v===''?null:/^\d+(?:[.,]\d{1,6})?$/.test(v)&&valid(Number(v.replace(',','.')))?Number(v.replace(',','.')):NaN;
  const show=n=>valid(n)?fmt(n):'';
  function rebuild(){
   const s={outer:normalize(field('outer').value),inner:normalize(field('inner').value),density:read(field('density').value)};
   field('density').closest('label').hidden=![s.outer,s.inner].includes('Taş yünü');
   const list=combine([...other,...groups(base,s)]);
   for(const v of [s.outer,s.inner])if(enable(v)&&!list.some(a=>a.rateKey===key(v,s.density)))
    list.push({display:title(v,s.density),rateKey:key(v,s.density),need:0,net:0});
   const pending=[...root.querySelectorAll('[data-field]')].some(n=>/^(h|model\d+|width\d+|height\d+)$/.test(n.dataset.field)&&
    (n.tagName==='SELECT'?!n.selectedOptions[0]?.defaultSelected&&n.selectedIndex!==0:n.defaultValue!==n.value))||+field('h').value!==G.opt.h;
   note.textContent=pending?'Ölçü değişti. Uygula ile tüm miktarlar yeniden hesaplanacak.':list.some(a=>a.pending)?'Ön hesap · Özel kesim enini doğrulayın.':'';
   visible.clear();
   host.replaceChildren();
   if(!list.length)host.innerHTML='<p>İç veya dış duvar yalıtımını seçtiğinizde miktar ve fiyat burada görünür.</p>';
   for(const row of list){
    const k=row.rateKey;visible.add(k);
    if(!inputs.has(k)){
     const prices=[...new Set(opts.map(o=>readRate(o,k)).filter(valid))];
     const partial=prices.length===1&&opts.some(o=>!valid(readRate(o,k)));
     inputs.set(k,{k,rate:prices.length>1?'':show(prices[0]),available:show(stock[k]),partial,conflict:prices.length>1,changed:new Set(partial?['rate']:[])});
    }
    const v=inputs.get(k),card=document.createElement('div');card.className='wi-card';
    card.innerHTML='<div class="wi-head"><b>'+esc(row.display)+'</b><span>'+(pending?'Ölçüler değişiyor':row.need?'Net '+fmt(row.net)+' m³  ·  Fabrika '+fmt(row.need)+' m³':'Henüz pano yok')+'</span></div>'+
     '<div class="ct-grid">'+[['rate','Birim fiyat · TL/m³'],['available','Ayrılan stok · m³']].map(([id,text])=>
      '<label>'+text+'<input inputmode="decimal" autocomplete="off" maxlength="19" data-wi="'+id+'" aria-label="'+esc(row.display+' '+text)+'" placeholder="'+(id==='rate'&&v.conflict?'Kat fiyatları farklı':'Girilmedi')+'" value="'+esc(v[id])+'"></label>').join('')+'</div><div class="wi-foot"></div>';
    function render(){
     const price=read(v.rate),qty=read(v.available),diff=rnd(qty-row.need);
     const cost=price===null?v.conflict?'Kat fiyatları farklı':'Fiyat girilmedi':!valid(price)?'Fiyatı kontrol edin':v.partial?'Uygula ile eksik kat fiyatları tamamlanır':pending?'Uygula ile hesaplanır':money(price*row.need);
     const rest=qty===null?'Stok girilmedi':!valid(qty)?'Stok miktarını kontrol edin':pending?'':(diff<0?'Eksik ':'Kalan ')+fmt(Math.abs(diff))+' m³';
     card.querySelector('.wi-foot').innerHTML='<span>Malzeme · <b>'+cost+'</b></span><b class="'+(qty!=null&&diff<0?'wi-alert':'')+'">'+rest+'</b>';
    }
    for(const input of card.querySelectorAll('input'))input.oninput=()=>{const id=input.dataset.wi;v[id]=input.value.trim();v.changed.add(id);render()};
    render();host.append(card);
   }
  }
  for(const k of ['innerPick','outerPick','inner','outer','density','h','panelSystem'])field(k)?.addEventListener('change',rebuild);
  for(const n of root.querySelectorAll('[data-field]'))if(/^(width|height|model)\d+$/.test(n.dataset.field))n.addEventListener('input',rebuild);
  root._wallChanges=()=>{
   rebuild();
   const changes=[];
   if(review.some(k=>!field(k).value.trim()))throw Error(conflictMessage);
   for(const k of visible){
    const v=inputs.get(k);
    if(v.conflict&&!v.changed.has('rate'))throw Error('Kat fiyatları farklı. '+(v.k==='foam'?'EPS':v.k.slice(8))+' için ortak birim fiyat girin.');
    for(const prop of v.changed){
     const amount=read(v[prop]);if(amount!==null&&!valid(amount))throw Error('Yalıtım fiyatı ve stok için sıfır veya pozitif sayı girin.');
     changes.push({k:v.k,prop,amount});
    }
   }
   const density=field('density').closest('label').hidden?(G.opt.jobSpec?.density??null):read(field('density').value);
   if(density!==null&&!(density>=1&&density<=1000))throw Error('Taş yünü yoğunluğunu kontrol edin.');
   return {changes,density,dirty:changes.length||density!==(G.opt.jobSpec?.density??null)||G.opt.jobSpec?.wool};
  };
  rebuild();
 }
 function apply(edit,s){
  if(!edit)return;
  for(const k of ['inner','outer'])if(s[k]){
   if(!safe(s[k]))throw Error('Yalıtım adı harf veya sayıyla başlamalı. Adı ve özel karakterleri kontrol edin.');
   s[k]=normalize(s[k]);
  }
  const opts=allOptions();
  for(const {k,prop,amount} of edit.changes){
   if(prop==='rate')for(const o of opts)setRate(o,k,amount);
   else if(amount!=null)(opts[0].wallStock??={})[k]=amount;
   else if(opts[0].wallStock)delete opts[0].wallStock[k];
  }
  if(G.opt.jobSpec)delete G.opt.jobSpec.wool;
  if(edit.density!=null)(G.opt.jobSpec??={}).density=edit.density;
  else if(G.opt.jobSpec)delete G.opt.jobSpec.density;
 }
 return {prepare,append,panels,groups,combine,netArea,bill,values,validate,surface,markup,styles,bind,apply,share,summary,settings,label,conflicts};
})();
