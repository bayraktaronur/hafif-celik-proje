/* Contextual editing of the current Studio document. No copy of the scene,
   no saved selection and no changes to the model for highlighting. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),R=RoofStudio,stage=$('roofStage');
 const dock=document.querySelector('#roofDialog .roof-right'),box=document.createElement('section');
 box.id='modelInspector';box.setAttribute('aria-label','Seçili parçayı düzenle');
 const visual=window.ModelHighlight;
 const cm=v=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const storey=()=>G.building?.levels[G.building.active]?.id;
 const suspended=()=>document.body.classList.contains('ps-measuring')||document.body.classList.contains('at-show')||window.AtelierTour?.clientOpen()||
    $('rainEditToggle')?.getAttribute('aria-pressed')==='true'||!!window.RoofWorkflow?.getDraft();
 let active=null,queued=false,feedback='';
 function resetFeedback(){
   if(feedback&&$('roofNotice').textContent===feedback)R.notice('');
   feedback='';
 }
 function close(){
   resetFeedback();active=null;visual.clear();box.remove();dock.classList.remove('mi-focus');
 }
 function place(){
   const wide=dock.getBoundingClientRect().width>=200&&getComputedStyle(dock).visibility!=='hidden';
   dock.classList.toggle('mi-focus',wide);
   if(box.parentElement!==(wide?dock:stage))(wide?dock:stage).prepend(box);
   if(wide)dock.scrollTop=0;
 }
 function key(e){
   if(!$('roofDialog').open||R.currentMode()!=='3d')return false;
   if(document.body.classList.contains('ps-measuring')||e.target.closest?.('dialog[open]:not(#roofDialog)'))return true;
   if(!active)return false;
   if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase()))resetFeedback();
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return true;}
   return box.contains(e.target)&&!e.ctrlKey&&!e.metaKey;
 }
 function node(parent,tag,text,cls){
   const el=document.createElement(tag);if(cls)el.className=cls;
   if(text!=null)el.textContent=text;parent.append(el);return el;
 }
 const note=t=>node(box,'p',t);
 const sub=t=>node(box,'h4',t);
 function button(id,label,run,cls='',parent=box){
   const b=node(parent,'button',label,cls);b.type='button';b.id='mi-'+id;b.onclick=run;return b;
 }
 function field(id,label,choices,value){
   const h=node(box,'label',label),el=node(h,'select');el.id='mi-'+id;
   for(const [k,title] of choices)el.add(new Option(title,k));
   el.value=String(value);return el;
 }
 function title(s,scope){
   const top=node(box,'div',null,'mi-top');
   node(top,'span','Seçili parça');
   function icon(id,label,path,run){
     const b=button(id,'',run,'mi-action',top);
     b.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
     b.title=label;b.setAttribute('aria-label',label);return b;
   }
   icon('focus','Parçaya odaklan','M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',visual.focus);
   const eye=icon('highlight','Seçim rengini gizle','M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',()=>reflect(visual.toggle()));
   function reflect(off){
     eye.setAttribute('aria-pressed',String(off));eye.title=off?'Seçim rengini göster':'Seçim rengini gizle';
     eye.setAttribute('aria-label',eye.title);
   }
   reflect(visual.muted);
   icon('close','Seçimi kapat','M5 5l14 14M5 19L19 5',close);
   node(box,'h2',s);
   if(scope==='Ortak görünüm'||scope==='Yağmur suyu'||scope==='Çatı bölümü'){
     const {name,panel}=active.part;
     if(panel){
       const dims=node(box,'dl',null,'mi-dims');
       for(const [k,v] of [['Yerleşim eni',panel.b-panel.a],['Kalınlık',panel.k]]){
         node(dims,'dt',k);node(dims,'dd',cm(v)+' cm');
       }
     }else if(name!==s)node(box,'div',name,'mi-label');
   }
 }
 function message(t,bad=false){feedback=t;R.notice(t,bad);}
 function present(action){
   const old=active;
   const dlg=action();
   dlg?.addEventListener('close',()=>{if(active===old)sync()},{once:true});
 }
 function paint(id,label){
   const chosen=G.paint3D?.[id];
   const b=button('paint-'+id,label,()=>present(()=>Paint3D.open(id)),'mi-color');
   const dot=node(b,'i');dot.style.backgroundColor=chosen?.follow?G.paint3D?.roof?.hex||'#c2cbd0':chosen?.hex||Paint3D.defaults[id]||active.tint||'#eee';
   b.prepend(dot);node(b,'span','›');
   if(chosen)note(chosen.follow?'Çatı rengini izliyor':chosen.code+' · '+chosen.name);
 }
 function shared(name,label,fallback){
   const original=document.querySelector('#projectSpecs [data-spec="'+name+'"]');
   if(!original)return;
   const el=field(name,label,Array.from(original.options,o=>[o.value,o.text]),G.opt[name]??fallback);
   el.onchange=()=>{
     if(!active||storey()!==active.floor)return close();
     if((G.opt[name]??fallback)===el.value)return;
     optUygula(name,el.value);R.repaint();sync();
   };
 }
 function gotoForm(task,id){
   close();RoofWorkspace.show(task);
   if(task==='model'&&document.body.classList.contains('ps-simple')&&!document.body.classList.contains('ps-full'))$('psSettings').click();
   requestAnimationFrame(()=>{
     const el=$(id);if(!el)return;
     for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
     el.scrollIntoView({block:'center'});el.focus({preventScroll:true});
   });
 }
 // Capture the selected model object before leaving the view. Resolve it
 // in the current floor only, without changing the user's selection tool.
 function planTarget(){
   const a=active;
   if(!a||!valid())return;
   return ()=>{
     if(a.floor!==storey())return;
     // A newly selected object replaces the old plan target even when
     // it only exists in the 3D view. Merely orbiting preserves selection.
     window.PlanClipboard?.cancel();
     G.selSegs=[];G.selPanels=[];G.panelAnchor=null;G.seciliDimRow=null;
     G.secili=null;G.seciliTip=null;
     const found=a.panelRef&&Prefab.resolve(a.panelRef);
     if(found){
       G.panelAnchor=Prefab.panelRef(found.run,found.panel);
       Prefab.select(found.run.owner.id,found.index);
       return;
     }
     if(a.type==='opening'||a.type==='guard'){
       const e=G.elemanlar.find(o=>o.id===a.id);
       if(e){G.secili=e;G.seciliTip='eleman';}
     }
     updateSidebar();draw();
   };
 }
 function plan(){
   SingleStorey.show('plan');
   if(document.body.classList.contains('command-inspector-closed'))$('commandInspectorToggle')?.click();
   requestAnimationFrame(()=>$('sbSelIc')?.scrollIntoView({block:'nearest'}));
 }
 function guardControl(e,a){
   const g=JobSpec.guardPlacement(e);
   const choice=field('guard','Pencere korkuluğu',[['none','Yok'],...Object.entries(g.choices)],e.guard?g.face:'none');
   if(e.guard)note(cm(e.guard.w)+' × '+cm(e.guard.h)+' cm · '+g.label+(g.uncertain?' · Dış yüz belirlenemedi. Plandaki yönü seçin.':''));
   choice.onchange=()=>{
     if(active!==a||!valid()||!G.elemanlar.includes(e))return close();
     const ok=JobSpec.setGuard(e,choice.value);
     if(ok&&a.type==='guard'&&!e.guard)pick({openingId:e.id,storey:storey()},0,0,{items:[]});
     R.repaint();sync();
     if(!ok)message('Korkuluk değiştirilemedi. Pencereyi kontrol edin.',true);
   };
 }
 function opening(a){
   const e=G.elemanlar.find(o=>o.id===a.id);if(!e||e.service)return close();
   const d=Joinery.info(e),n=Joinery.ordinal(e);
   title((d.door?'Kapı ':'Pencere ')+n,'Seçili açıklık');
   OpeningEdit.mount(box,e,'model');
   if(window.PlanAtelier?.relatedLinks&&document.body.classList.contains('at-light'))
    box.insertAdjacentHTML('beforeend',PlanAtelier.relatedLinks(e.id));
   const p=node(box,'div',null,'mi-preview');
   p.innerHTML=OpeningViews.elevation(e,true);
   const size=node(p,'div');node(size,'small','Plan açıklığı');node(size,'strong',cm(e.en)+' × '+cm(e.yuk)+' cm');
   if(e.joinery&&!d.spec)note('Önceki ürün ölçüsü ve donanımı bu modelde geçerli değil. Yeni seçimi kontrol edin.');
   node(box,'div',d.label,'mi-label');
   if(isPref()){
     if(d.kind==='steel'){
       const model=Wall3D.opening(e).find(s=>s.kind==='steelDoorSTL');
       if(model?.adapted)note(model.jobDetail);
       else if(!model)note('Çelik kapı seçili. Bu duvar ve açıklık için yalnızca şema gösteriliyor. Ölçü ve pano yerleşimini kontrol edin.');
     }
     if(d.spec)note('Model değişince ürün ölçüsü ve donanımı yeniden kontrol edin.');
     button('catalog','Görsel katalogdan değiştir',()=>{
       if(!G.elemanlar.includes(e))return close();
       OpeningViews.gallery(e.tip_,e,id=>{
         if(active!==a||!G.elemanlar.includes(e)||a.floor!==storey())return close();
         if(id===e.catalogId)return;
         const ok=Joinery.changeModel(e,id);
         R.repaint();render();
         if(active===a)message(ok?'Model değişti. Açıklık ve konum korundu.':'Model uygulanamadı. Plandaki açıklığı kontrol edin.',!ok);
       },true);
     },'mi-primary');
     button('spec','Ürün ölçüsü ve donanım',()=>present(()=>Joinery.setSpec(e)));
     if(!d.door)guardControl(e,a);
   }
   button('inspect','3B ürün detayı',()=>OpeningViews.inspect(e));
   button('plan','Planda göster',plan);
   if(isPref()&&(!d.door||d.pvc||d.slide||['al','al-full','double-al'].includes(d.kind))){
     sub('Ortak renk');shared('windowColor','Doğrama rengi','beyaz');
     note('Bu kattaki aynı rengi kullanan tüm doğramalar değişir.');
   }
 }
 function roof(a){
   const z=G.roofs.find(o=>o.id===a.id);
   if(!z||R.getSelected()!==z.id)return close();
   const mats=[...RoofCore.MATERIALS,...G.roofMaterials],m=mats.find(x=>x.id===z.material);
   title(a.part.name||z.name||'Çatı','Çatı bölümü');
   const form=$('rz_type'),name=form?.selectedOptions[0]?.text||z.type;
   node(box,'div',(a.part.name!==z.name?z.name+' · ':'')+name+' · %'+cm(z.pitch)+' eğim','mi-label');
   sub('Renk');
   paint(z.material==='shingle'?'shingle':'roof','Çatı rengini değiştir');
   note(z.material==='shingle'?'Bu kattaki shingle kaplamalar birlikte renk değiştirir.':'Bu kattaki shingle dışındaki örtüler ve çatı rengine bağlı parçalar birlikte değişir.');
   sub('Üst örtü');
   if(z.autoBay){note('Otomatik çıkma örtüsü · '+m.name);return;}
   const select=field('cover','Kaplama tipi',mats.map(x=>[x.id,x.name]),z.material);
   const width=field('width','Net kapatma eni',[],0),scope=note('');
   const apply=button('apply','Kaplamayı uygula',()=>{
     if(active!==a||!G.roofs.includes(z)||R.getSelected()!==z.id||storey()!==a.floor)return close();
     const chosen=choice(),w=chosen.unit==='sheet'?Number(width.value):100;
     if(chosen.id===z.material&&w===z.width)return;
     if(!ProjectSpecs.confirmFinish(chosen.id,w,z)){message('Vazgeçildi. Mevcut kaplama korundu.');return;}
     const ok=R.commit(()=>{
       if(blocked(chosen))throw Error('Önce kaplama katmanlarını kontrol edin.');
       if(chosen.unit==='sheet'&&!chosen.widths.includes(w))throw Error('Kapatma enini kontrol edin.');
       z.material=chosen.id;z.width=w;
       if(chosen.unit==='package')z.packageArea=chosen.packageArea||2.52;
     },{preserveLayout:true});
     ProjectSpecs.render();RoofProjectFinish.sync();render();
     if(active===a)message(ok?'Kaplama ve metraj güncellendi.':'Kaplama değişmedi. Model notlarını kontrol edin.',!ok);
   },'mi-primary');
   const choice=()=>mats.find(x=>x.id===select.value);
   const blocked=m=>isPref()&&z.type==='besik'&&!!RoofCore.purlinSpacing(z,!!G.opt.osb)&&
     !RoofCore.purlinSpacing({...z,material:m.id},!!G.opt.osb);
   function update(){
     const picked=choice(),common=['trapez','sandvic'].includes(picked.id);
     width.parentNode.hidden=picked.unit!=='sheet';
     const widths=picked.widths||[];
     width.replaceChildren(...widths.map(w=>new Option(cm(w)+' cm',w)));
     width.value=String(widths.includes(z.width)?z.width:widths.includes(100)?100:widths[0]);
     const linked=G.roofs.filter(x=>x===z||common&&!x.autoBay&&x.material!=='shingle'),count=linked.length;
     scope.textContent=count>1?'Bu katta '+count+' çatı bölümü birlikte değişir · '+linked.map(x=>x.name||x.id).join(' / ')+'. Diğer shingle örtüler ve otomatik çıkmalar korunur.':'Yalnız bu çatı bölümü değişir.';
     scope.classList.toggle('mi-warn',blocked(picked));
     if(blocked(picked))scope.textContent='Bu örtü için mevcut katmanlarla aşık dizilimi hesaplanamıyor. Önce kaplama katmanlarını kontrol edin. Proje değişmedi.';
     apply.disabled=blocked(picked)||picked.id===z.material;
   }
   select.onchange=update;width.onchange=()=>{apply.disabled=blocked(choice())||select.value===z.material&&+width.value===+z.width;};update();
   button('layers','Kaplama katmanları',()=>gotoForm('material',blocked(choice())?'roofLayerFields':'rz_material'));
   if(form&&!form.disabled){
     button('shape','Çatı biçimi ve eğim',()=>gotoForm('model','rz_type'));
     note('Biçim değişikliği makas ve mesnetleri etkileyebilir.');
   }
 }
 function rain(a){
   const r=RainEdit3D.layout().runs.find(r=>r.key===a.run);
   if(!r)return close();
   const pipe=a.type==='pipe',p=pipe&&r.pipes.find(p=>p.offset===a.offset);
   title(a.part.name,'Yağmur suyu');
   node(box,'div',r.label,'mi-label');
   if(p)note('A ucundan '+cm(a.offset)+' cm');
   if(!G.building&&r.active&&(!pipe||p))button('rain',pipe?'İniş konumunu düzenle':'İnişleri düzenle',()=>{
     gotoForm('model','rainEditRun');
     if($('rainEditToggle').getAttribute('aria-pressed')!=='true')RainEdit3D.toggle();
     $('rainEditRun').value=r.key;$('rainEditRun').onchange();
     if(p){$('rainEditPipe').value=String(p.offset);$('rainEditPipe').onchange();}
   },'mi-primary');
   sub('Ortak renk');paint(a.type,pipe?'İniş rengi':'Dere rengi');
   note(pipe?'Bu kattaki iniş boruları ve kelepçeler birlikte renk değiştirir.':'Bu kattaki dereler ve askılar birlikte renk değiştirir.');
 }
 function surface(a){
   const names={wall:'Duvar',corners:'Köşe',eaves:'Alın ve saçak',gable:'Alın kaplaması',wood:'Dış cephe'};
   title(a.part.name||names[a.type],'Ortak görünüm');
   if(a.panelRef){
     try{
       const {available}=Prefab.inPanel(a.panelRef);
       const row=node(box,'div',null,'pt-quick');
       for(const [tip,label] of [['kapi','Kapı ekle'],['pencere','Pencere ekle']]){
         button('add-'+tip,label,()=>PanelTools.add(a,tip,()=>active===a&&valid(),e=>{
           const hit={openingId:e.id,storey:storey()};
           pick(hit,0,0,{items:[]});R.repaint();
           message((tip==='kapi'?'Kapı':'Pencere')+' pano merkezine eklendi. Makas mesnedini kontrol edin.');
         }),'',row);
       }
       note('Pano merkezinde kullanılabilir en '+cm(available)+' cm.');
     }catch(e){note(e.message)}
     button('plan','Planda göster',plan);
     sub('Ortak renkler');
   }
   if(a.type==='corners')paint('corners','Köşe rengi');
   if(['eaves','gable'].includes(a.type))paint('eaves','Alın ve saçak rengi');
   if(a.type==='wall'||a.type==='gable'){
     paint('exterior','Dış cephe rengi');
     if(a.type==='wall')paint('interior','İç duvar rengi');
     else note('Üçgen alın için Boyacı’da “Üçgen alın duvarını da boya” seçeneğini kontrol edin.');
   }
   if(['wall','wood'].includes(a.type)){
     sub('Cephe kaplaması');
     if(!G.opt.woodFacade)shared('cephe','Dış cephe tipi','yok');
     if(isPref())button('wood','Ahşap desen ve latalar',()=>{close();FacadeWood.open();});
   }
   note('Değişiklikler bu kattaki tüm ilgili yüzeylere uygulanır.');
 }
 function render(){
   if(!active)return;
   if(!valid())return close();
   box.replaceChildren();
   const a=active;
   if(a.type==='detail'){
     title(a.railLevel?'Korkuluk · '+(G.building.levels.find(l=>l.id===a.railLevel)?.name||'Balkon'):a.part.name,'Parça');
     if(a.detail)note(a.detail);
     if(a.part.size)note(a.part.size);
     if(a.railLevel){
       note('Bu katın uygun balkon kenarlarını birlikte etkiler. Yalnızca sunum içindir.');
       button('railSetting','Katı aç · Korkuluk ayarı',()=>BuildingStudio.openRailSetting(a.railLevel));
     }else if(!a.detail&&!a.part.size)note('Bu parçayı farklı açılardan incelemek için modeli döndürebilirsiniz.');
   }else if(a.type==='guard'){
     const e=G.elemanlar.find(o=>o.id===a.id);
     if(!e?.guard||e.service)return close();
     title('Pencere '+Joinery.ordinal(e),'Ferforje koruma');
     guardControl(e,a);
     button('plan','Planda göster',plan);
   }else if(a.type==='opening')opening(a);
   else if(a.type==='roof')roof(a);
   else if(a.type==='pipe'||a.type==='gutter')rain(a);
   else if(a.type==='balcony'){
     title(a.label||'Balkon duvarı','Balkon duvarı');
     if(a.detail)note(a.detail);
     button('balcony','Balkon duvarını düzenle',()=>PanelTools.balcony(a.id),'mi-primary');
   }
   else if(a.type==='frame'){
     title(a.label||'Direk ve kirişler','Taşıyıcı');
     if(a.detail)note(a.detail);
     if(isPref()&&a.code&&BalconyWall.bays().some(b=>b.code===a.code||b.links.includes(a.code)))
       button('balcony','Balkon duvarı',()=>PanelTools.balcony(a.code),'mi-primary');
     if(a.code)button('joint','Bağlantıyı incele',()=>ProjectReview.frameDetail(a.code,G.building?.levels[G.building.active].name||''),'mi-primary');
     button('frames','Direk ve kiriş ayarları',()=>{close();JobSpec.open(2)});
   }else if(a.type==='foundation'){
     title('Zemin betonu','Temel');
     if(G.foundation?.height)note('Yükseklik · '+cm(G.foundation.height)+' cm');
     button('foundation','Beton planını aç',()=>{close();$('single-foundation').click()},'mi-primary');
   }
   else if(a.type==='floor'){
     const i=G.building?.levels.findIndex(l=>l.id===a.id);
     if(!(i>=0))return close();
     title(G.building.levels[i].name,'Başka kat');
     note('Bu parçayı düzenlemek için önce bulunduğu katı etkinleştirin.');
     button('activate','Bu kata geç',()=>{close();BuildingStudio.activate(i);SingleStorey.show('model')},'mi-primary');
   }else surface(a);
   if(!active)return;

   place();
 }
 function valid(){return $('roofDialog').open&&R.currentMode()==='3d'&&active?.floor===storey()&&!suspended();}
 function sync(){
   if(!active||queued)return;
   queued=true;requestAnimationFrame(()=>{queued=false;render();});
 }
 function classify(h){
   if(G.building){
     if(!h.storey)return;
     if(h.kind==='rail')return {type:'detail'};
     if(h.storey!==storey())return {type:'floor',id:h.storey};
   }
   if(h.openingId&&h.material!=='panel'&&!h.reviewSlot){
     const e=G.elemanlar.find(o=>o.id===h.openingId);
     if(e&&!e.service&&['kapi','pencere'].includes(e.tip_))return {type:'opening',id:e.id};
     return;
   }
   if(h.kind==='jobGuard'&&h.guardFor)return {type:'guard',id:h.guardFor};
   if(h.balconyId)return {type:'balcony',id:h.balconyId,label:h.jobLabel,detail:h.jobDetail};
   if(h.kind==='jobFrame')return {type:'frame',label:h.jobLabel,detail:h.jobDetail,code:h.joint?.code};
   if(h.kind==='foundation'||h.kind==='foundationSide')return {type:'foundation'};
   if(h.kind==='rainDownpipe'||h.kind==='pipeClamp'){
     const id=String(h.partId).split(':clamp')[0].split(':').pop();
     return {type:'pipe',run:h.runKey,offset:Number(id)};
   }
   if(h.kind==='rainGutter'||h.kind==='gutterHanger')return {type:'gutter',run:h.runKey};
   if(Paint3D.trimKinds.has(h.kind))return {type:'eaves'};
   if(h.woodSkin||h.kind==='woodTrim')return {type:'wood'};
   if(h.mountedGable||['cladding','gableCornerClosure','canopyCladding'].includes(h.kind))return {type:'gable'};
   if(h.kind==='wallJoint'&&h.jointType==='kose')return {type:'corners'};
   if(h.reviewSlot||h.material==='panel'&&h.openingId||['wall','wallPanel','wallJoint','hCover'].includes(h.kind)||!h.kind&&h.segmentId)return {type:'wall'};
   if((h.roof||h.pickRoof||h.kind==='ridgeCap'||h.kind==='trapezProfile')&&G.roofs.some(z=>z.id===h.zone))return {type:'roof',id:h.zone};
 }
 function pick(hit,x,y,scene){
   close();
   if(suspended())return true;
   if(scene.sheetView||window.PurlinAssembly?.current())return false;
   const a=hit&&(classify(hit)||{type:'detail',detail:hit.jobDetail});
   if(!a)return !!G.building||!hit||!!hit.openingId;
   if(a.type==='roof'&&R.getSelected()!==a.id)R.select(a.id);
   if(RoofWorkspace.active()!=='model'||document.body.classList.contains('command-inspector-closed'))RoofWorkspace.show('model');
   active={...a,floor:storey(),tint:hit.color,railLevel:hit.kind==='rail'?hit.storey:null,part:visual.describe(hit)};
   const p=active.part.panel;
   if(p&&a.type!=='floor'){
     const found=Prefab.resolve({ownerId:p.run,a:p.a,b:p.b});
     if(found)active.panelRef=Prefab.panelRef(found.run,found.panel);
   }
   active.key=visual.choose(hit,scene);
   render();
   return true;
 }

 $('psMeasure')?.addEventListener('click',close,true);
 $('psFocus')?.addEventListener('click',close,true);
 $('roofDialog').addEventListener('click',e=>{
   if(e.target.closest('.roof-task-tabs,#roofHide,#psRoof,#psMeasure,#psFocus,#psWalls,#psAdvanced,#roofCutaway,#roofStrips,#psJoint,#psSideBeams'))close();
   if(e.target.closest('#roofUndo,#roofRedo'))resetFeedback();
   if(e.target.closest('#modelNavigation,#roofFit,#roofUndo,#roofRedo'))visual.dropHover();
 },true);
 addEventListener('resize',()=>{visual.dropHover();if(active)place()});
 new MutationObserver(()=>{if(suspended()||document.body.dataset.singleView!=='model'){visual.dropHover();if(active)close();}}).observe(document.body,{attributes:true,attributeFilter:['class','data-single-view']});
 window.ModelInspector={close,sync,key,suspended,pick,planTarget,get openingId(){return valid()&&active?.type==='opening'?active.id:null},get selectedKey(){return active?.key}};
})();
