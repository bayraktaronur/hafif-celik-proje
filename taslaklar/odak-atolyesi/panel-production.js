/* Model units are cm. Explicit shop values are mm. Supply never deletes geometry. */
(function(root){
 'use strict';
 const systems=['Belirlenmedi','Karkaslı','Pres'], kinds=['Karkaslı','Pres','Oyma'], sources=['factory','buyer'];
 const system=()=>G.building?.levels[G.building.active]?.panel || G.opt.panelSystem || systems[0];
 const buyer=(e,opt=G.opt)=>e.tip_==='kapi'&&(e.production?.supply||opt.doorSupply)==='buyer';
 const sill=e=>e.tip_==='kapi'?0:(e.production?.sillMm!=null?e.production.sillMm/10:210-e.yuk);
 function validate(d,fail){
  const opt=d.opt;
  if(opt.panelSystem!==undefined&&!systems.includes(opt.panelSystem))fail('Pano sistemi geçersiz.');
  if(opt.doorSupply!==undefined&&!sources.includes(opt.doorSupply))fail('Kapı tedarik seçimi geçersiz.');
  for(const e of d.e){
   const p=e.production;if(p===undefined)continue;
   if(!p||typeof p!=='object'||Array.isArray(p))fail('Pano ölçüleri geçersiz.');
   if(p.kind!==undefined&&!kinds.includes(p.kind))fail('Açıklıklı pano türü geçersiz.');
   if(p.blind!==undefined&&(typeof p.blind!=='boolean'||e.tip_!=='kapi'))fail('Kör kasa seçimi geçersiz.');
   if((p.widthMm==null)!==(p.heightMm==null))fail('Boşluk eni ve yüksekliğini birlikte girin.');
   if(p.supply!==undefined&&(e.tip_!=='kapi'||!sources.includes(p.supply)))fail('Kapı takımı seçimi geçersiz.');
   if(e.tip_==='kapi'&&p.sillMm!==undefined)fail('Kapıya pencere alt kotu verilemez.');
   for(const [key,min] of [['sillMm',0],['widthMm',e.en*10],['heightMm',e.yuk*10]]){
    const v=p[key];if(v!==undefined&&(!Number.isFinite(v)||v<min-.0001||v>50000))fail('Geçersiz imalat ölçüsü. Boşluk doğramadan küçük olamaz.');
   }
   if((p.sillMm!=null||p.heightMm!=null)&&(sill(e)<0||sill(e)*10+(p.heightMm??e.yuk*10)>opt.h*10+.0001))fail('Açıklık duvar yüksekliğine sığmıyor.');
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
 function describe(r,p,net){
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
  if(e.tip_==='pencere'&&dims.sillMm==null)issues.push('Alt kot varsayılan üst kottan hesaplandı.');
  const label=(type===systems[0]?'Tür seçilmedi':type)+(dims.blind?' · Kör kasalı':'');
  const detail=label+(verified?' · boşluk '+width+' × '+height+' mm':'')+(e.tip_==='pencere'?' · alt kot '+base+' mm':'')+(pieces>1?' · çok parçalı':'');
  const rule={rule:'opening-panel-position-v1',type,blind:!!dims.blind,cutMm:net,widthMm:dims.widthMm??null,heightMm:dims.heightMm??null,sillMm:base,pieces,detail,check:issues.join(' ')};
  return rule;
 }
 function prepare(item){
  const s=item.source,rule=s.openPanelRule;
  if(!rule)return item;
  return {...item,size:item.size+' · '+rule.detail,warning:rule.check||'İmalat ölçüleri proje kaydından alındı.'};
 }
 function explain(row){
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
  const refs=LoadingList.items().filter(x=>x.source.opening);
  const list=G.elemanlar.map((e,i)=>({e,i,panels:refs.filter(x=>x.source.opening.id===e.id)}));
  const panelLabel=q=>q.panels.map(x=>x.source.panelLabel).join(' + ')||'Panoyu kontrol et';
  list.sort((a,b)=>panelLabel(a).localeCompare(panelLabel(b),'tr',{numeric:true}));
  el.innerHTML='<form><header><div><small>AKTİF KAT &nbsp; / &nbsp; İMALAT VE SEVK</small><h2>Pano ve kapı tedariki</h2></div><button type="button" data-cancel>Vazgeç</button></header>'+
    '<div class="pp-scroll"><div class="pp-options">'+field('panelSystem','Pano sistemi',system(),systems.map(x=>[x,x]))+field('doorSupply','Kapı takımları',G.opt.doorSupply||'factory',supplyChoices)+'</div>'+
    '<p>Her pano ayrı sayılır. Alıcıya ait kapılar çizimde kalır. Takımları yükleme ve doğrama siparişine girmez. Aşağıda tek tek istisna seçebilirsiniz.</p>'+
    '<p>Ölçüler mm. İmalat boşluğu için eni ve yüksekliği birlikte girin. Boş alanlarda 3D model doğrama boyutunu ve pencere için 2.100 mm üst kotu kullanır. Bu varsayımlar imalat teyidi sayılmaz.</p>'+
    list.map(({e,i,panels})=>{
     const p=e.production||{},door=e.tip_==='kapi',tag=esc(panelLabel({panels}));
     return '<fieldset data-index="'+i+'"><legend>'+tag+' &nbsp;·&nbsp; '+(door?'Kapı':e.service?'Servis boşluğu':'Pencere')+' '+(e.en*10)+' × '+(e.yuk*10)+' mm</legend><div class="pp-line">'+
      field('kind','Pano imalatı',p.kind||'',[['','Kat seçimi'],...kinds.map(t=>[t,t])])+
      (door?field('supply','Kapı takımı',p.supply||'',[['','Kat seçimi'],...supplyChoices]):measure('sillMm','Alt kot',p.sillMm,Math.round((210-e.yuk)*10)))+
      measure('widthMm','Boşluk eni',p.widthMm,'Teyit yok')+measure('heightMm','Boşluk yüksekliği',p.heightMm,'Teyit yok')+'</div><small>'+esc(panels.map(x=>x.size.split(' · ')[0]).join(' + '))+'</small>'+
      (door?'<label class="pp-blind"><input type="checkbox" name="blind" '+(p.blind?'checked':'')+'> Kör kasalı</label>':'')+'</fieldset>';
    }).join('')+'</div><footer><span role="status"></span><button type="submit">Seçimleri uygula</button></footer></form>';
  el.querySelector('[data-cancel]').onclick=()=>el.close();
  const form=el.querySelector('form'),msg=el.querySelector('[role=status]');
  function preview(){
   const scope=form.elements.doorSupply.value;
   let count=0;
   for(const row of form.querySelectorAll('fieldset')){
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
     if(slots.length===1&&p.widthMm!=null){
      const rule=slots[0].source.openPanelRule;
      if(rule?.cutMm&&p.widthMm>rule.cutMm)throw Error(slots[0].source.panelLabel+' boşluğu pano enini aşıyor.');
     }
     if(Object.keys(p).length)e.production=p;else delete e.production;
    }
    validate(d,s=>{throw Error(s)});
    const ok=Studio.edit(()=>{setSystem(sys);G.opt.doorSupply=scope;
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
 root.PanelProduction={open,system,buyer,validate,cut,kind,describe,prepare,explain,sill,setSystem};
})(window);
