/* Model units are cm. Explicit shop values are mm. Supply never deletes geometry. */
(function(root){
 'use strict';
 const systems=['Belirlenmedi','Karkaslı','Pres'], kinds=['Karkaslı','Pres','Oyma'], sources=['factory','buyer'];
 const system=()=>G.building?.levels[G.building.active]?.panel || G.opt.panelSystem || systems[0];
 const buyer=(e,opt=G.opt)=>e.tip_==='kapi'&&(e.production?.supply||opt.doorSupply)==='buyer';
 // Common height is opt-in. Blank preserves the previous head datum, even in imported projects.
 const regular=e=>e.tip_==='pencere'&&!e.service&&e.penTip!=='vasistas'&&
  !(e.catalogId&&root.OpeningCatalog?.some(c=>c.id===e.catalogId&&c.opening==='tilt'));
 const datum=(e,opt)=>e.production?.sillMm??(regular(e)?opt.windowSillMm:null);
 const sill=(e,opt=G.opt)=>e.tip_==='kapi'?0:(datum(e,opt)??(210-e.yuk)*10)/10;
 // Measured 100 cm window family only. Never infer a physical size from a nominal opening.
 function windowFit(e){
  if(e.production?.splitWindow)return null;
  if(!regular(e)||!e.joinery||!root.Joinery)return null;
  const m=Joinery.info(e);
  if(!m.spec?.w||m.H!==1000||m.h!==985||![[1200,1185],[1600,1585]].some(([a,b])=>m.W===a&&m.w===b))return null;
  return {widthMm:m.w+20,heightMm:m.h+20};
 }
 function setCommon(d,mm){
  const plans=[{plan:d,name:d.building?.levels[d.building.active]?.name||'Aktif kat'},
   ...(d.building?.levels.filter((l,i)=>i!==d.building.active)||[])];
  for(const {plan,name} of plans){
   if(mm==null)delete plan.opt.windowSillMm;else plan.opt.windowSillMm=mm;
   validate(plan,msg=>{throw Error(name+' · '+msg)});
  }
 }

 function validate(d,fail){
  const opt=d.opt;
  if(opt.windowSillMm!==undefined&&(!Number.isFinite(opt.windowSillMm)||opt.windowSillMm<0||opt.windowSillMm>=opt.h*10))fail('Ortak alt kot duvar yüksekliği içinde olmalı.');
  if(opt.panelSystem!==undefined&&!systems.includes(opt.panelSystem))fail('Pano sistemi geçersiz.');
  if(opt.doorSupply!==undefined&&!sources.includes(opt.doorSupply))fail('Kapı tedarik seçimi geçersiz.');
  for(const e of d.e){
   if(regular(e)&&opt.windowSillMm!=null&&e.production?.sillMm==null&&opt.windowSillMm+(e.production?.heightMm??e.yuk*10)>opt.h*10+.0001)
    fail(e.en+'/'+e.yuk+' pencere duvarı aşıyor. Ortak kotu düşürün veya bu pencereye özel kot girin.');
   const p=e.production;if(p===undefined)continue;
   if(!p||typeof p!=='object'||Array.isArray(p))fail('Pano ölçüleri geçersiz.');
   if(p.splitWindow!==undefined&&typeof p.splitWindow!=='boolean')fail('Pencere sevk seçimi geçersiz.');
   if(p.kind!==undefined&&!kinds.includes(p.kind))fail('Açıklıklı pano türü geçersiz.');
   if(p.blind!==undefined&&(typeof p.blind!=='boolean'||e.tip_!=='kapi'))fail('Kör kasa seçimi geçersiz.');
   if((p.widthMm==null)!==(p.heightMm==null))fail('Boşluk eni ve yüksekliğini birlikte girin.');
   if(p.supply!==undefined&&(e.tip_!=='kapi'||!sources.includes(p.supply)))fail('Kapı takımı seçimi geçersiz.');
   if(e.tip_==='kapi'&&p.sillMm!==undefined)fail('Kapıya pencere alt kotu verilemez.');
   for(const [key,min] of [['sillMm',0],['widthMm',e.en*10],['heightMm',e.yuk*10]]){
    const v=p[key];if(v!==undefined&&(!Number.isFinite(v)||v<min-.0001||v>50000))fail('Geçersiz imalat ölçüsü. Boşluk doğramadan küçük olamaz.');
   }
   if((p.sillMm!=null||p.heightMm!=null)&&(sill(e,opt)<0||sill(e,opt)*10+(p.heightMm??e.yuk*10)>opt.h*10+.0001))fail('Açıklık duvar yüksekliğine sığmıyor.');
  }
 }
 // Preserve the joinery's nominal size and location. Only the wall receives the larger rough cut.
 function cut(o){
  const p=o.e.production;if(!p)return o;
  const half=((p.widthMm??o.e.en*10)/10-o.e.en)/2;
  return {...o,a:o.a-half,b:o.b+half,top:o.z+(p.heightMm??o.e.yuk*10)/10};
 }
 function kind(e){
  return e.production?.kind||system();
 }
 // Separate frame shipment is explicit. A product-to-module difference is not a saw cut.
 const splitFamily=e=>regular(e)&&e.en===120&&e.yuk===100;
 const splitHost=(e,r,p,net)=>splitFamily(e)&&net===1250&&p.k===10&&
  !!r.items.find(i=>i.seg.id===e.segId)?.seg.dis&&!r.checkOpenings?.panels?.get(p)&&
  r.slots.filter(q=>q.el?.id===e.id).length===1;
 function splitPlan(e,p,low,wall){
  const frame=e.yuk*10,upper=Math.round((wall-low-frame)*1000)/1000;
  if(!splitFamily(e)||low<=0||upper<=0)return {error:'Alt ve üst pano için pozitif boy gerekir. Alt kotu ve pencere tipini kontrol edin.'};
  if(p.kind==='Karkaslı'||p.kind==='Oyma')return {error:'Karkaslı ve oyma pano tek parça sevk edilir. Pano imalatı seçimini kontrol edin.'};
  if(p.widthMm!=null||p.heightMm!=null)return {error:'Özel kesim ölçüleri var. Ayrı sevk için boşluk enini ve yüksekliğini temizleyin veya ayrı sevki kapatın.'};
  const diff=e.joinery?.h!=null?frame-e.joinery.h:null;
  if((diff!=null&&diff<0)||e.joinery?.w>e.en*10)return {error:'Doğrama kasa açıklığını aşıyor.'};
  const label='Alt '+low+' + kasa açıklığı '+frame+' + üst '+upper+' = '+wall+' mm'+
   (diff==null?'':' · PVC yüksekliği '+e.joinery.h+' mm, toplam fark '+diff+' mm');
  return {lower:low,frame,upper,label};
 }
 function describe(r,p,net,bay=false){
  const e=p.el;if(!e||!p.acik)return null;
  const pieces=r.slots.filter(x=>x.el?.id===e.id).length;
  const entry=r.items.find(i=>i.seg.id===e.segId);
  const start=entry.off+(entry.rev?entry.L-e.t*entry.L-e.en:e.t*entry.L);
  const center=start+e.en/2;
  const dims=e.production||{},width=dims.widthMm??e.en*10,height=dims.heightMm??e.yuk*10,base=Math.round(sill(e)*1e4)/1000;
  const limit=net?net/20:0,shift=Math.abs(center-(p.a+p.b)/2);
  const room=pieces===1&&net&&shift+width/20<=limit+.001;
  const verified=dims.widthMm!=null&&dims.heightMm!=null;
  const type=kind(e);
  const issues=[];
  if(!net)issues.push('Pano kesim eni tanımsız.');
  if(pieces>1)issues.push('Açıklık '+pieces+' pano üzerinde. Her yerleşim parçası ayrı sayıldı. Birleşik imalatı kontrol edin.');
  else if(!room)issues.push('Boşluğun pano kenarlarını kontrol edin.');
  if(type===systems[0])issues.push('İmalat türü seçilmedi.');
  if(!verified)issues.push('Kesim boşluğu teyit edilmedi.');
  if(e.tip_==='pencere'&&datum(e,G.opt)==null)issues.push('Alt kot varsayılan üst kottan hesaplandı.');
  const label=(type===systems[0]?'Tür seçilmedi':type)+(dims.blind?' · Kör kasalı':'');
  const detail=label+(verified?' · boşluk '+width+' × '+height+' mm':'')+(e.tip_==='pencere'?' · alt kot '+base+' mm':'')+(pieces>1?' · çok parçalı':'');
  const rule={rule:'opening-panel-position-v1',type,blind:!!dims.blind,cutMm:net,widthMm:dims.widthMm??null,heightMm:dims.heightMm??null,sillMm:base,pieces,detail,check:issues.join(' ')};
  if(dims.splitWindow){
   const plan=splitPlan(e,{...dims,kind:type},base,G.opt.h*10);
   if(!bay&&room&&splitHost(e,r,p,net)&&!plan.error){
    rule.splitWindow=plan;
    rule.check='Kasa iç ölçüsünü montajdan önce doğrulayın. Otomatik kesim yok.'+
     (datum(e,G.opt)==null?' Varsayılan alt kot kullanıldı.':'');
   }else{
    rule.rule='opening-panel-review';
    rule.check=plan.error||'Ayrı sevk için açıklık tek bir 100 × 1250 mm dış panoya oturmalı. Yerleşimi kontrol edin.';
    rule.detail+=' · Ayrı sevk kontrolü';
   }
  }
  return rule;
 }
 // Keep calculated instructions out of historical shipment and price keys.
 function cutSummary(row){
  const p=row.sources?.[0]?.openPanelRule;
  if(row.sources?.[0]?.windowPart)return [...new Set(row.sources.map(s=>s.openPanelRule.splitWindow.label))].join(' | ');
  if(p?.heightMm==null||row.sources[0].opening?.id==null||!root.PanelProduction)return '';
  const e=G.elemanlar.find(o=>o.id===row.sources[0].opening.id);
  if(!e||e.tip_!=='pencere'||e.service||datum(e,G.opt)==null)return '';
  const top=Math.round((G.opt.h*10-p.sillMm-p.heightMm)*1000)/1000;
  return 'Alt pano '+p.sillMm+' mm · boşluk '+p.widthMm+' × '+p.heightMm+' mm · üst pano '+top+' mm';
 }
 function prepare(item){
  const s=item.source,rule=s.openPanelRule;
  if(!rule)return item;
  return {...item,size:item.size+' · '+rule.detail,warning:rule.check||'İmalat ölçüleri proje kaydından alındı.'};
 }
 function dispatch(item){
  const s=item.source,rule=s.openPanelRule,plan=rule?.splitWindow;
  if(!plan)return [prepare(item)];
  return ['lower','upper','frame'].map(part=>{
   const frame=part==='frame',height=plan[part],id=s.id+':'+part;
   const source={...s,id,panelHost:s.id,windowPart:part,stockRule:null,referenceId:''};
   if(frame){
    delete source.fill;delete source.jobShell;delete source.cutBasis;
   }else if(s.fill)source.fill={...s.fill,id,height,area:rule.cutMm*height/1e6};
   const name=frame?'Pencere kasası':(part==='lower'?'Pencere altı':'Pencere üstü')+(s.fill?.suffix||'');
   const size=frame?'100 mm duvar · 120/100':'100 × '+rule.cutMm+' × '+height+' mm';
   return {group:frame?'Metal':'Panel',name,size,source,warning:rule.check};
  });
 }
 function explain(row){
  if(row.sources[0]?.windowPart){
   row.warning=[...new Set(row.sources.map(s=>s.openPanelRule.check))].join(' ');
   return 'Her açıklığa bir alt pano, bir üst pano ve bir metal kasa. PVC takımı ayrıca sayılır. '+row.warning;
  }
  const checks=[...new Set(row.sources.map(s=>s.openPanelRule.check).filter(Boolean))].join(' ');
  row.warning=checks||'İmalat ölçüleri proje kaydından alındı.';
  return 'Her pano yerleşimi bir adet. Dolu stoktan ve doğrama takımından ayrı sayılır. '+row.warning;
 }
 function setSystem(value){
  G.opt.panelSystem=value;
  if(G.building)G.building.levels[G.building.active].panel=value;
 }
 const options=(values,current)=>values.map(([v,t])=>'<option value="'+v+'"'+(current===v?' selected':'')+'>'+t+'</option>').join('');
 const field=(name,title,val,opts)=>'<label>'+title+'<select name="'+name+'">'+options(opts,val)+'</select></label>';
 const measure=(key,label,value,placeholder)=>'<label>'+label+'<input type="number" step="0.1" min="0" max="50000" name="'+key+'" placeholder="'+placeholder+'" value="'+(value??'')+'"></label>';
 const supplyChoices=[['factory','Biz gönderiyoruz'],['buyer','Alıcıya ait']];
 const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function open(id){
  if(!isPref())return;
  let el=document.getElementById('ppConfig');
  if(!el){el=document.createElement('dialog');el.id='ppConfig';document.body.append(el)}
  const refs=LoadingList.items().filter(x=>x.source.opening&&(!x.source.windowPart||x.source.windowPart==='lower'));
  const list=G.elemanlar.map((e,i)=>({e,i,panels:refs.filter(x=>x.source.opening.id===e.id)}));
  const eligible=(e,panels)=>{
   if(!splitFamily(e)||panels.length!==1)return false;
   const s=panels[0].source,g=getSeg(e.segId);
   return g?.dis&&g.k===10&&s.openPanelRule?.cutMm===1250&&!s.openingReview&&!s.bayHeightMm;
  };
  const panelLabel=q=>q.panels.map(x=>x.source.panelLabel).join(' + ')||'Panoyu kontrol et';
  list.sort((a,b)=>Number(regular(b.e))-Number(regular(a.e))||panelLabel(a).localeCompare(panelLabel(b),'tr',{numeric:true}));
  el.innerHTML='<form><header><div><small>AKTİF KAT &nbsp; / &nbsp; İMALAT VE SEVK</small><h2>Pano ve kapı tedariki</h2></div><button type="button" data-cancel>Vazgeç</button></header>'+
    '<div class="pp-scroll"><div class="pp-options">'+field('panelSystem','Pano sistemi',system(),systems.map(x=>[x,x]))+field('doorSupply','Kapı takımları',G.opt.doorSupply||'factory',supplyChoices)+'</div>'+
    '<p>Her pano ayrı sayılır. Alıcıya ait kapılar çizimde kalır. Takımları yükleme ve doğrama siparişine girmez. Aşağıda tek tek istisna seçebilirsiniz.</p>'+
    '<section class="pp-datum">'+measure('windowSillMm','Ortak pencere alt kotu · mm',G.opt.windowSillMm,'Varsayılan')+
    '<div><strong>Tüm katlar · normal pencereler</strong><p>Bitmiş zeminden pano boşluğuna kadar ölçülür. Özel kot girilenler ve vasistaslar kendi kotunu korur. Ortak alan boşsa üst kot 2.100 mm alınır.</p></div></section>'+
    '<p>Ölçüler mm. Özel kotu silince pencere ortak kota döner. Kesim için boşluk eni ve yüksekliğini birlikte girin.</p>'+
    list.map(({e,i,panels})=>{
     const p=e.production||{},door=e.tip_==='kapi',fit=windowFit({...e,production:null}),tag=esc(panelLabel({panels}));
     return '<fieldset data-index="'+i+'"><legend>'+tag+' &nbsp;·&nbsp; '+(door?'Kapı':e.service?'Servis boşluğu':'Pencere')+' '+(e.en*10)+' × '+(e.yuk*10)+' mm'+(fit?' · Ürün '+e.joinery.w+' × '+e.joinery.h+' mm':'')+'</legend><div class="pp-line">'+
      field('kind','Pano imalatı',p.kind||'',[['','Kat seçimi'],...kinds.map(t=>[t,t])])+
      (door?field('supply','Kapı takımı',p.supply||'',[['','Kat seçimi'],...supplyChoices]):measure('sillMm',regular(e)?'Özel alt kot':'Alt kot',p.sillMm,Math.round((210-e.yuk)*10)))+
      measure('widthMm','Boşluk eni',p.widthMm,'Teyit yok')+measure('heightMm','Boşluk yüksekliği',p.heightMm,'Teyit yok')+'</div><small>'+esc(panels.map(x=>x.source.windowPart?'100 × '+x.source.openPanelRule.cutMm+' mm · duvar kalınlığı ve pano eni':x.size.split(' · ')[0]).join(' + '))+'</small>'+
      (regular(e)?'<div class="pp-dims"><output></output>'+(fit&&!p.widthMm?'<button type="button" data-fit>Boşluk '+fit.widthMm+' × '+fit.heightMm+' mm</button>':'')+'</div>':'')+
      (p.splitWindow||eligible(e,panels)?'<label class="pp-blind"><input type="checkbox" name="splitWindow" '+(p.splitWindow?'checked':'')+'> Alt ve üst panoyu ayrı sevk et · 1 metal kasa</label>':'')+
      (door?'<label class="pp-blind"><input type="checkbox" name="blind" '+(p.blind?'checked':'')+'> Kör kasalı</label>':'')+'</fieldset>';
    }).join('')+'</div><footer><span role="status"></span><button type="submit">Seçimleri uygula</button></footer></form>';
  el.querySelector('[data-cancel]').onclick=()=>el.close();
  const form=el.querySelector('form'),msg=el.querySelector('[role=status]');
  const common=form.elements.windowSillMm;
  const value=input=>input.value===''?null:input.valueAsNumber;
  for(const b of form.querySelectorAll('[data-fit]'))b.onclick=()=>{
   const row=b.closest('fieldset'),fit=windowFit({...G.elemanlar[+row.dataset.index],production:null});
   for(const k of ['widthMm','heightMm'])row.querySelector('[name="'+k+'"]').value=fit[k];
   preview();
  };
  function preview(){
   const scope=form.elements.doorSupply.value;
   let count=0;
   for(const row of form.querySelectorAll('fieldset')){
    const line=row.querySelector('output');
    if(line){
     const e=G.elemanlar[+row.dataset.index],input=row.querySelector('[name=sillMm]');
     const personal=value(input),project=value(common),fallback=project??Math.round((210-e.yuk)*10);
     input.placeholder=fallback;
     const low=personal??fallback,high=value(row.querySelector('[name=heightMm]'));
     const rem=G.opt.h*10-low-(high??e.yuk*10);
     line.textContent=(personal!=null?'Özel':project!=null?'Ortak':'Varsayılan')+' · alt '+low.toLocaleString('tr-TR')+' mm · '+(rem<0?'Taşma ':high!=null?'üst pano ':'tahmini üst ')+Math.abs(rem).toLocaleString('tr-TR')+' mm';
     const split=row.querySelector('[name=splitWindow]')?.checked,fit=row.querySelector('[data-fit]');
     if(fit)fit.hidden=!!split;
     for(const key of ['widthMm','heightMm']){
      const field=row.querySelector('[name='+key+']');
      field.disabled=!!split&&!row.querySelector('[name=widthMm]').value&&!row.querySelector('[name=heightMm]').value;
      if(field.disabled)field.placeholder='Ayrı sevk';
      else field.placeholder='Teyit yok';
     }
     let error='';
     if(split){
      const plan=splitPlan(e,{kind:row.querySelector('[name=kind]').value||form.elements.panelSystem.value,widthMm:value(row.querySelector('[name=widthMm]')),heightMm:high},low,G.opt.h*10);
      error=plan.error;
      line.textContent=error||plan.label+' · Kasa iç ölçüsünü doğrulayın. Otomatik kesim yok.';
     }
     line.classList.toggle('pp-over',!!error||rem<0);
    }
    const f=row.querySelector('[name=supply]'),out=f&&(f.value||scope)==='buyer';
    row.classList.toggle('pp-buyer',!!out);if(out)count++;
   }
   msg.textContent=count+' kapı takımı alıcıya ait';
  }
  form.oninput=preview;preview();
  form.onsubmit=ev=>{
   ev.preventDefault();
   try{
    const d=Studio.state(),scope=form.elements.doorSupply.value,sys=form.elements.panelSystem.value;
    d.opt.panelSystem=sys;d.opt.doorSupply=scope;
    for(const row of form.querySelectorAll('fieldset')){
     const i=+row.dataset.index,e=d.e[i],p={};
     if(e.id!==G.elemanlar[i]?.id)throw Error('Açıklık değişti. Pencereyi tekrar açın.');
     for(const f of row.querySelectorAll('select,input')){
      if(f.type==='checkbox'){if(f.checked)p[f.name]=true;continue}
      if(f.value!=='')p[f.name]=f.type==='number'?Number(f.value):f.value;
     }
     if((p.widthMm==null)!==(p.heightMm==null))throw Error(panelLabel(list.find(q=>q.i===i))+' için boşluk eni ve yüksekliğini birlikte girin.');
     const slots=list.find(q=>q.i===i).panels;
     if(p.splitWindow){
      const plan=splitPlan(e,{...p,kind:p.kind||sys},p.sillMm??value(common)??(210-e.yuk)*10,d.opt.h*10);
      if(plan.error||!eligible(e,slots))throw Error(panelLabel({panels:slots})+' · '+(plan.error||'Ayrı sevk için tek bir 100 × 1250 mm dış pano gerekli.'));
     }
     if(slots.length===1&&p.widthMm!=null){
      const rule=slots[0].source.openPanelRule;
      if(rule?.cutMm&&p.widthMm>rule.cutMm)throw Error(slots[0].source.panelLabel+' boşluğu pano enini aşıyor.');
     }
     if(Object.keys(p).length)e.production=p;else delete e.production;
    }
    const next=value(common),changed=next!==(G.opt.windowSillMm??null);
    if(changed)setCommon(d,next);else validate(d,s=>{throw Error(s)});
    const ok=Studio.edit(()=>{setSystem(sys);G.opt.doorSupply=scope;
     if(changed){
      if(next==null)delete G.opt.windowSillMm;else G.opt.windowSillMm=next;
      if(G.building)for(const [i,l] of G.building.levels.entries())if(i!==G.building.active){
       l.plan.opt=d.building.levels[i].plan.opt;
      }
     }
     for(const [i,e] of G.elemanlar.entries()){
      if(d.e[i].production)e.production=d.e[i].production;else delete e.production;
     }
    });
    if(ok){el.close();optPanelGuncelle();Studio.flush()}
    else msg.textContent='Değişiklik uygulanamadı.';
   }catch(e){msg.textContent=e.message}
  };
  el.showModal();const index=G.elemanlar.findIndex(e=>e.id===id);
  if(index>=0)el.querySelector('[data-index="'+index+'"]').scrollIntoView({block:'center'});
 }
 root.PanelProduction={open,cutSummary,windowFit,regular,system,buyer,validate,cut,kind,describe,prepare,dispatch,explain,sill,setSystem};
})(window);
