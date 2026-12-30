// Physical straight ridge only. The user decides whether to depart from 200 mm.
// No adjustment is applied to other materials, separate ridges or changed endpoints.
window.RidgeLap=(()=>{
 'use strict';
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:3});
 function key(run){
  const ends=[run.p,run.q].map(pt=>pt.map(x=>Math.round(x*1000))).sort();
  return JSON.stringify([run.zoneIds,ends,Math.round(run.lengthMm*1000)]);
 }
 function validate(entries){
  if(entries===undefined)return;
  if(!Array.isArray(entries)||entries.length>1000||
     entries.some(e=>!e||typeof e.key!=='string'||!e.key.length||e.key.length>4096||
       !Number.isInteger(e.mm)||e.mm<70||e.mm>=200)||
     new Set(entries.map(e=>e.key)).size!==entries.length)throw Error('Düz mahya bindirme kaydı geçersiz.');
 }
 // Round down the maximum possible overlap, so fractional mm cannot create a gap.
 function option(run){
  const qty=run.standardQty??run.qty;
  const pieces=qty-1,joints=pieces-1;
  if(joints<1)return null;
  const available=pieces*2800-run.lengthMm;
  const max=Math.floor((available+1e-7)/joints);
  if(max<=50||max>=200)return null;
  return {pieces,joints,max,gap:200*joints-available};
 }
 function allowed(mm,o){return !!o&&Number.isInteger(mm)&&mm>=70&&mm<=o.max}
 function apply(stock,entries=[]){
  if(!stock||stock.stockMm!==2800||stock.lapMm!==200||!entries.length)return stock;
  const choices=new Map(entries.map(e=>[e.key,e.mm]));
  const runs=stock.runs.map(run=>{
   const opt=option(run),mm=choices.get(key(run));
   if(!allowed(mm,opt))return run;
   return {...run,standardQty:run.qty,qty:opt.pieces,lapMm:mm};
  });
  if(!runs.some(r=>r.standardQty))return stock;
  return {...stock,rule:'ridge2800-by-line-v1',runs,qty:runs.reduce((n,r)=>n+r.qty,0)};
 }
 function describe(run,index){
  const o=option(run),label='Hat '+(index+1)+' · '+fmt(run.lengthMm)+' mm';
  if(run.standardQty)return label+' · '+run.qty+' adet · '+o.joints+' ek × '+run.lapMm+' mm özel bindirme';
  return label+' · '+run.qty+' adet'+(o?' · '+o.pieces+' adet için '+fmt(o.gap)+' mm eksik. Eşit bindirme en çok '+o.max+' mm.'+(o.max<70?' 70 mm altında, standart adet korunur.':' Onay bekler.'):'');
 }
 // Keep the ordinary quantity and the optional what-if visible side by side.
 function render(host,rows,cfg,zones,commit){
  host.replaceChildren();host.hidden=true;
  const row=rows.find(r=>r.sources?.[0]?.roofTransfer==='ridge-stock');
  const stock=row?.sources[0].ridgeStock;
  const stale=new Set((cfg?.ridgeLaps||[]).map(e=>e.key));
  const manual=row&&cfg?.adjustments?.some(a=>a.key===row.key);
  const names=new Map(zones.map(z=>[z.id,z.name||z.id]));
  const add=(parent,tag,text,cls)=>{
   const el=document.createElement(tag);el.textContent=text;
   if(cls)el.className=cls;
   parent.append(el);return el;
  };
  const button=(p,t,fn)=>{
   const b=add(p,'button',t);b.type='button';
   b.onclick=()=>{try{fn()}catch(err){add(p,'span',err.message,'rl-error').role='alert'}};
   return b;
  };
  function update(keys,mm){
   commit(c=>{
    c.ridgeLaps=(c.ridgeLaps||[]).filter(e=>!keys.has(e.key));
    if(mm)c.ridgeLaps.push({key:[...keys][0],mm});
    if(!c.ridgeLaps.length)delete c.ridgeLaps;
   },true);
  }
  for(const [i,r] of (stock?.runs||[]).entries()){
   const o=option(r);
   if(!o)continue;
   const active=!!r.standardQty,locked=o.max<70,id=key(r);
   if(active)stale.delete(id);
   const box=add(host,'div','','rl-line');
   box.dataset.state=active?'active':locked?'locked':'available';
   const left=add(box,'div','','rl-copy');
   const zone=r.zoneIds.map(z=>names.get(z)||z).join(' / ');
   add(left,'strong','Düz mahya · '+zone+' · Hat '+(i+1)+' · '+fmt(r.lengthMm)+' mm');
   add(left,'span',(r.standardQty??r.qty)+' adet standart  ·  '+o.pieces+' adet kullanılırsa 200 mm bindirmeyle '+fmt(o.gap)+' mm açık kalır.');
   if(locked){
    add(left,'b','Ek başına en çok '+o.max+' mm kalır. 70 mm altında adet düşürülemez.');
    continue;
   }
   if(manual){
    add(left,'b','Bu satırda elle girilen sevk adedi var. Bindirme seçmek için satırdaki düzeltmeyi kaldırın.');
    continue;
   }
   if(active){
    add(left,'b','Özel bindirme · '+o.pieces+' × 2.800 mm · '+o.joints+' ek × '+r.lapMm+' mm · '+fmt(o.pieces*2800-o.joints*r.lapMm-r.lengthMm)+' mm fazla boy');
   }else{
    add(left,'b',o.joints+' ekte bindirmeyi '+o.max+' mm’ye indirerek hattı kapatabilirsiniz. Ustayla kontrol edin.');
   }
   const form=add(box,'div','','rl-form');
   const label=add(form,'label','Bindirme / ek (mm)');
   const input=add(label,'input','');
   input.type='number';input.step='1';input.min='70';input.max=String(o.max);input.value=String(r.lapMm??o.max);
   input.setAttribute('aria-label','Hat '+(i+1)+' · Ek başına bindirme (mm)');
   const result=add(form,'small','');
   result.setAttribute('aria-live','polite');
   const save=button(form,active?'Değişikliği onayla':o.pieces+' parçayı onayla',()=>{
    if(allowed(input.valueAsNumber,o))update(new Set([id]),input.valueAsNumber);
   });
   save.className='rl-apply';
   if(active)button(form,'200 mm’ye dön',()=>update(new Set([id])));
   function refresh(){
    const mm=input.valueAsNumber,ok=allowed(mm,o),extra=o.pieces*2800-mm*o.joints-r.lengthMm;
    save.disabled=!ok||mm===r.lapMm;
    result.className=ok?'':'rl-error';
    result.textContent=(o.max===70?'70':'70–'+o.max)+' mm · '+(!Number.isInteger(mm)?'Tam mm girin':mm<70?'Alt sınır 70 mm':extra< -1e-7?fmt(-extra)+' mm açık':Math.abs(extra)<1e-7?'Tam kapanır':fmt(extra)+' mm fazla');
   }
   input.oninput=refresh;refresh();
  }
  if(stale.size){
   const warn=add(host,'div','','rl-line');
   add(warn,'b','Ölçüsü veya konumu değişen '+stale.size+' mahya ayarı kullanılmadı. Güncel hesabı kontrol edin.');
   button(warn,'Eski ayarı kaldır',()=>update(stale));
  }
  host.hidden=!host.childElementCount;
 }
 return {validate,key,option,allowed,apply,describe,render};
})();

