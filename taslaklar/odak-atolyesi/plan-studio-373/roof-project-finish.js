/* Shared project finish controls. Uses existing options, paint record and history. */
(function(){
 'use strict';const $=id=>document.getElementById(id);
 const palette=[['','Kaplamanın standart rengi',''],['RAL 3009','Kırmızı · RAL 3009','#6d342d'],['RAL 7016','Antrasit · RAL 7016','#383e42'],['RAL 9002','Gri beyaz · RAL 9002','#e7e6d6'],['RAL 9016','Beyaz · RAL 9016','#f1f0ea'],['GALVANIZ','Galvaniz','#a8afb3']];
 function colorLabel(){const c=G.paint3D?.roof;return c?[c.code,c.name].filter(Boolean).join(' · '):'';}
 function description(){
  const materials=RoofCore.MATERIALS.concat(G.roofMaterials||[]);
  return [...new Set((G.roofs||[]).map(z=>{
   const name=materials.find(m=>m.id===z.material)?.name||z.material;
   const label=z.material==='shingle'?RoofCore.shinglePaint(G.paint3D).name:colorLabel();
   return label?name+' · '+label:name;
  }))].join(' / ');
 }
 function apply({material,width,color}){
  if(!['trapez','sandvic'].includes(material))throw Error('Desteklenen proje kaplamasını seçin.');
  const m=RoofCore.MATERIALS.find(m=>m.id===material),w=Number(width),saved=G.paint3D?.roof,entry=palette.find(p=>p[0]===color)||(saved?.code===color?[saved.code,saved.name,saved.hex]:null);
  if(!m.widths.includes(w)||!entry)throw Error('Geçerli kaplama eni ve renk seçin.');
  if(G.opt.kaplama===material&&+G.opt.trapezEn===w&&G.roofs.every(z=>z.autoBay||z.material==='shingle'||(z.material===material&&z.width===w))&&(G.paint3D?.roof?.code||'')===color)return true;
  const ok=Studio.edit(()=>{G.opt.kaplama=material;G.opt.trapezEn=w;ProjectSpecs.propagate('kaplama');
   G.paint3D={...(G.paint3D||{})};if(entry[0])G.paint3D.roof={code:entry[0],name:entry[1].split(' · ')[0],hex:entry[2]};else delete G.paint3D.roof;
   RoofCore.validate(G.roofs,G.roofMaterials);RoofCore.calculate(G.roofs,G.roofMaterials,!!G.opt.osb);
  },{preserveLayout:true});if(ok){ProjectSpecs.render();sync();}return ok;
 }
 const box=document.createElement('section');box.id='roofProjectFinish';box.style.cssText='padding:20px;border-bottom:1px solid #344750';
 box.innerHTML='<h3 style="margin-top:0">Çatı kaplaması ve rengi</h3><p><span id="finishScope"></span> Tür ve en ortak uygulanır. Renk tercihi de bu kattadır.</p><label style="display:grid;gap:6px">Kaplama<select id="finishMaterial"><option value="trapez">27/200 Trapez sac</option><option value="sandvic">Sandviç panel</option></select></label><label style="display:grid;gap:6px;margin-top:12px">Net kapatma eni<select id="finishWidth"></select></label><label style="display:grid;gap:6px;margin-top:12px">Çatı rengi<select id="finishColor"></select></label><button id="finishApply" type="button" style="width:100%;margin-top:16px">Kaplamayı uygula</button><p id="finishStatus" role="status" style="line-height:1.5">2B, 3B, metraj ve çıktılar aynı proje bilgisini kullanır. Renk, boy ve adedi değiştirmez.</p>';
 $('roof-panel-model').querySelector('header').after(box);
 for(const el of box.querySelectorAll('select,button'))el.style.cssText+=';min-height:44px;padding:8px;border:1px solid #66858e;border-radius:6px;background:#1e303b;color:#e6f0f2;font:inherit;max-width:100%';
 // Two locations share one project choice and the same palette as Boyacı.
 const selectors=['model','material'].map(mode=>{
  const wrap=document.createElement('section'),heading=document.createElement('strong'),grid=document.createElement('div');
  wrap.className='shingle-colors';wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Shingle rengi');
  if(mode==='material')wrap.style.margin='12px 18px';
  heading.setAttribute('aria-live','polite');wrap.append(heading,grid);
  for(const color of RoofCore.SHINGLE_COLORS){
   const btn=document.createElement('button');
   btn.type='button';btn.dataset.shingle=color.hex;btn.title=color.name+' · '+color.hex;
   btn.style.setProperty('--swatch',color.hex);btn.textContent=color.name;
   btn.onclick=()=>{
    if(RoofCore.shinglePaint(G.paint3D).hex===color.hex)return;
    Studio.edit(()=>{G.paint3D={...(G.paint3D||{}),shingle:{...color}};},{preserveLayout:true});
    RoofStudio.repaint();sync();
   };
   grid.append(btn);
  }
  if(mode==='model')$('finishApply').after(wrap);else $('roof-panel-material').querySelector('header').after(wrap);
  return {wrap,heading,grid};
 });
 function widths(value){const m=RoofCore.MATERIALS.find(m=>m.id===$('finishMaterial').value);$('finishWidth').replaceChildren(...m.widths.map(w=>new Option(w+' cm',w)));$('finishWidth').value=String(m.widths.includes(+value)?+value:m.widths.at(-1));}
 function sync(){
  delete box.dataset.pending;
  const selected=RoofCore.shinglePaint(G.paint3D);
  const present=G.roofs?.some(z=>z.material==='shingle');
  for(const {wrap,heading,grid} of selectors){
   wrap.hidden=!present;
   if(!present)continue;
   heading.textContent='Shingle rengi · '+selected.name;
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.shingle===selected.hex));
  }
  // Imported and mixed roofs can differ from the default for new roofs.
  const field=$('finishMaterial'),width=$('finishWidth'),zones=(G.roofs||[]).filter(z=>!z.autoBay&&z.material!=='shingle');
  $('finishScope').textContent=ProjectSpecs.roofScope();
  const first=zones[0],material=first?.material||G.opt.kaplama,cm=first?.width??G.opt.trapezEn;
  const mixed=zones.some(z=>z.material!==material||z.width!==cm);
  field.querySelector('[data-existing]')?.remove();
  $('finishColor').disabled=mixed||!['trapez','sandvic'].includes(material);
  field.disabled=!zones.length;
  if(!zones.length){width.disabled=true;$('finishApply').disabled=true;$('finishColor').disabled=true;$('finishStatus').textContent='Bu katta düzenlenebilir ortak örtü yok.';}
  else if(mixed||!['trapez','sandvic'].includes(material)){
    const current=new Option(mixed?'Farklı kaplama veya enler':description().split(' · ')[0],'existing');
    current.dataset.existing='';current.disabled=true;field.add(current);field.value='existing';
    width.replaceChildren(new Option(mixed||!cm?'—':cm+' cm',cm));width.disabled=true;
    $('finishApply').disabled=true;
    $('finishStatus').textContent='Mevcut kaplama korunuyor. Rengi Boyacı üzerinden değiştirebilirsiniz. Ana çatı ve verandalar için yeni bir kaplama seçin.';
  }else{if(width.disabled)$('finishStatus').textContent='2B, 3B, metraj ve çıktılar aynı proje bilgisini kullanır.';field.value=material;width.disabled=false;widths(cm);$('finishApply').disabled=false;}
  $('finishColor').replaceChildren(...palette.map(p=>new Option(p[1],p[0])));const color=G.paint3D?.roof;if(color&&!palette.some(p=>p[0]===color.code))$('finishColor').add(new Option(colorLabel(),color.code));$('finishColor').value=color?.code||'';}
 function updateFinish(){
   const material=$('finishMaterial').value;
   if(material==='existing')return;
   const width=+$('finishWidth').value,color=$('finishColor').value;
   let ok=false;
   if(!ProjectSpecs.confirmFinish(material,width)){sync();$('finishStatus').textContent='Vazgeçildi. Mevcut kaplama korundu.';return;}
  try{ok=apply({material,width,color});}
   catch(e){sync();$('finishStatus').textContent=e.message;return;}
   sync();
   $('finishStatus').textContent=ok?'Seçim etkin kattaki ortak kaplamalara uygulandı. 3B görünüm ve metraj güncellendi.':'Değişiklik uygulanamadı. Önceki seçim korundu.';
 }
 $('finishMaterial').onchange=()=>{const cm=+$('finishWidth').value;$('finishWidth').disabled=false;widths(cm||100);pendingFinish();};
 function pendingFinish(){
   box.dataset.pending='1';
   $('finishApply').disabled=false;$('finishColor').disabled=false;
   $('finishStatus').textContent='Henüz uygulanmadı. Kapsamı kontrol edip Kaplamayı uygula düğmesine basın.';
 }
 $('finishWidth').onchange=$('finishColor').onchange=pendingFinish;
 $('finishApply').onclick=updateFinish;
 new MutationObserver(sync).observe($('roofProperties'),{childList:true});
 window.RoofProjectFinish={apply,colorLabel,description,sync};sync();
})();
