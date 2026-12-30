/* Stable task navigation. Reuses the original controls, forms and listeners. */
(function(){
 'use strict';const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const dialog=$('roofDialog'),bar=q('.roof-tabs'),props=$('roofProperties');
 // RoofStudio replaces the properties contents on each render. Keep task tools
 // in a sibling so their original listeners and elements survive that update.
 const right=document.createElement('aside');right.className='roof-right';
 props.before(right);props.classList.remove('roof-right');right.append(props);
 let active='model',lastViews='',queued=0;
 const groups={edges:['Kenarlar',''],model:['Model','Bölümü seç, geometrisini ve katmanlarını düzenle.'],material:['Malzeme','Kaplama, boya ve yağmur suyu sistemi.'],light:['Işık','Sunum görünümünü ve yüzey belirginliğini ayarla.'],camera:['Kamera','Bakışını seç veya bu proje için kaydet.'],output:['Çıktı','Görsel, pafta ve miktar çıktıları.']};
 const panels={},tabs=document.createElement('div');tabs.className='roof-task-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Çatı ve 3D araçları');
 const host=document.createElement('section');host.id='roofTaskHost';right.prepend(host);
 for(const [id,[name,hint]]of Object.entries(groups)){
  const b=document.createElement('button');b.id='roof-task-'+id;b.type='button';b.textContent=name;b.setAttribute('role','tab');b.setAttribute('aria-controls','roof-panel-'+id);b.onclick=()=>show(id);tabs.append(b);
  const p=document.createElement('section');p.id='roof-panel-'+id;p.className='roof-task-panel';p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);p.innerHTML='<header><small>ÇATI / 3D</small><h3>'+name+'</h3><p>'+hint+'</p></header>';host.append(p);panels[id]=p;
 }
 const row=(id,label)=>{const d=document.createElement('div');d.className='roof-task-section';if(label){const h=document.createElement('h4');h.textContent=label;d.append(h);}panels[id].append(d);return d;};
 const move=(target,ids)=>ids.forEach(id=>{const el=$(id);if(el)target.append(el);});
 const modes=document.createElement('details');modes.id='roofLayerTools';modes.className='roof-task-section';modes.innerHTML='<summary>Görünür katmanlar</summary>';panels.model.append(modes);move(modes,['roofHide','roofCutaway','roofWallDetails','singleCeilingOpen','roofStrips']);
 const layout=document.createElement('label');layout.textContent='Kaplama yerleşimi';modes.append(layout);move(layout,['roofLayoutLayer']);
 const material=row('material','Yüzey ve donanım');move(material,['paint3DOpen','rainOpen']);
 const light=row('light');move(light,['presentationControls','roofTheme','roofContours']);
 const lightBody=document.createElement('div');lightBody.id='roofInlinePresentation';light.append(lightBody);window.PresentationUI?.mount(lightBody);
 const camera=row('camera','Bakış');
 for(const [id,label]of [['roofProjection','İzdüşüm'],['roofViewpoint','Hazır bakış']]){const l=document.createElement('label');l.textContent=label;camera.append(l);move(l,[id]);}
 const rotation=document.createElement('label');rotation.textContent='Yatay dönüş';camera.append(rotation);move(rotation,['roofCamera']);
 for(const id of ['light','camera']){const b=document.createElement('button');b.type='button';b.className='roof-open-3d';b.textContent='3D görünümüne geç';b.onclick=()=>SingleStorey.show('model');panels[id].querySelector('header').append(b);}
 const zoom=document.createElement('div');zoom.className='roof-task-actions';camera.append(zoom);move(zoom,['roofZoomOut','roofZoomIn']);$('roofZoomOut').setAttribute('aria-label','Uzaklaştır');$('roofZoomIn').setAttribute('aria-label','Yakınlaştır');
 const views=row('camera','Kayıtlı bakışlar');views.innerHTML+='<label>Bakış adı<input id="roofViewName" maxlength="60" placeholder="Örneğin: Ön cephe" autocomplete="off"></label><button id="roofViewSave" type="button">Bu bakışı kaydet</button><p id="roofViewStatus" role="status"></p><div id="roofViewList"></div><p class="roof-task-note">Bakışlar bu proje dosyasına kaydedilir. Renkler ve model, projenin güncel halinden gelir.</p>';
 const out=row('output','Dışa aktar');move(out,['roofPNG','roofCSV']);$('roofPNG').textContent='PNG görseli';$('roofCSV').textContent='Çatı metrajı · CSV';
 const outputButton=(id,text,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;b.onclick=fn;out.append(b);};
 outputButton('roofPlanSheet','Kat planı · PDF / PNG',()=>SingleStorey.show('export'));
 outputButton('roofAllBill','Etkin kat metrajı',()=>SingleStorey.show('bill'));
 outputButton('roofBuildingBill','Bina toplamı · Tüm katlar',()=>{SingleStorey.show('plan');$('single-bill').click()});
 const reports=row('output','İncele');for(const el of [...bar.querySelectorAll('[data-roof-view="section"],[data-roof-view="report"]')])reports.append(el);
 const reportReturn=document.createElement('button');reportReturn.type='button';reportReturn.id='roofReturnModel';reportReturn.textContent='3D modele dön';reportReturn.onclick=()=>{SingleStorey.show('model');show('model');};reports.append(reportReturn);
 const note=document.createElement('p');note.className='roof-task-note';note.textContent='3D PNG: 4K çözünürlük, kadraj ve arka plan seçimi. Pafta: kâğıt boyutu, ölçek ve antet.';out.append(note);
 // The compact bar contains navigation, projection and fit.
 const fit=$('roofFit');const projection=$('roofProjection').cloneNode(true);projection.id='modelProjection';
 projection.setAttribute('aria-label','3D görünüm türü');
 projection.onchange=()=>RoofStudio.setCamera({...RoofStudio.getCamera(),projection:projection.value});
 bar.replaceChildren(tabs,projection,fit);bar.classList.add('roof-task-bar');dialog.classList.add('roof-workspace');
 const subtitle=q('.roof-head small');if(subtitle)subtitle.textContent='Bölümler solda · seçtiğin işin ayarları sağda';
 const left=q('.roof-left');
 const create=document.createElement('details');create.className='roof-create-group';create.innerHTML='<summary>Yeni çatı oluştur</summary>';left.append(create);
 move(create,['roofFromPlan']);
 for(const d of [...left.querySelectorAll(':scope > details')])if(d!==create&&d.querySelector('#roofBoundaryType,#roofVerandaRoom'))create.append(d);
 ParapetOptions.drawingControls(create);
 create.open=false;
 create.querySelector('summary').textContent='Hazır çatılar ve veranda';
 const sketch=document.createElement('section');
 sketch.id='roofSketchTools';
 const workflow=$('roofBoundaryMain').closest('.roof-workflow'),settings=workflow.closest('details');
 settings.querySelector('summary').textContent='Çatı tipi, eğim ve saçak';
 const style=document.createElement('style');
 style.textContent=`
 #roofDialog #roofSketchTools{display:grid;gap:6px;padding:10px 0 4px;line-height:1.4}
 #roofDialog #roofSketchTools [hidden],#roofDialog .roof-create-group [hidden]{display:none!important}
 #roofDialog #roofSketchTools button,#roofDialog .re-sketch button{min-height:36px;height:auto;white-space:normal;padding:7px 5px;line-height:1.35}
 #roofDialog .re-sketch{display:grid;gap:7px;grid-template-columns:1fr 1fr}
 #roofDialog #roofSketchTools #roofBoundaryMain,#roofDialog #roofSketchTools #roofBoundaryFinish,#roofDialog .re-sketch .re-main{background:#076957!important;color:#fff!important;border-color:#076957!important}
 #roofDialog #roofSketchTools #roofBoundaryStop{color:#983f24!important}
 #roofDialog #roofSketchTools small,#roofDialog .re-caption{font-size:12px;line-height:1.45;color:#496579;margin:0}
 #roofDialog .roof-conflict{padding:10px 12px;background:#fff2e3;border-left:3px solid #b75516;color:#793815;font-size:13px;line-height:1.45}
 #roofDialog .roof-conflict button{display:block;width:100%;margin-top:5px}
 #roofDialog #roofPanelReview summary{line-height:1.45;padding:4px 0;white-space:normal}
 #roofDialog #roofDecision{font-size:13px!important}
 #roofDialog #roofFitPanels{background:#fff!important;color:#913b0a!important;border-color:#cb905e!important}
 #roofDialog #roofSketchTools .sketch-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}
 #roofDialog #roofSketchTools .sketch-actions:has(#roofBoundaryBack[hidden]){display:none}
 `;
 document.head.append(style);
 const name=document.createElement('strong');name.id='roofSketchName';name.textContent='Sınır çizimi';
 const stop=document.createElement('button');stop.type='button';stop.id='roofBoundaryStop';stop.hidden=true;stop.textContent='Vazgeç · Esc';
 stop.onclick=()=>{RoofWorkflow.cancel();RoofStudio.render();RoofStudio.repaint();show('edges');};
 const h=document.createElement('small');h.id='roofSketchHelp';
 const actions=document.createElement('div');actions.className='sketch-actions';
 actions.append($('roofBoundaryBack'),stop);
 sketch.append(name,$('roofBoundaryMain'),$('roofBoundaryChild'),h,$('roofBoundaryFinish'),actions);
 if($('singleRoofFeedback'))sketch.append($('singleRoofFeedback'));
 const parent=$('roofDrawParent').closest('label');sketch.append(parent);
 const heading=left.querySelector(':scope > h3');
 (heading||$('roofZones')).before(sketch,settings);
 workflow.querySelector('h3').hidden=true;
 // The original boundary command, parent selector and U-connection preview are shared.
 function launchSketch(child){
   show('model');settings.open=false;
   if(child&&[...$('roofDrawParent').options].some(o=>o.value===RoofStudio.getSelected()))$('roofDrawParent').value=RoofStudio.getSelected();
   $(child?'roofBoundaryChild':'roofBoundaryMain').click();
   left.scrollTop=0;
 }

 // Keep pending form values when changing task. Only visibility changes; no render().
 function classify(){
  const form=$('roofForm');if(!form)return;
  for(const el of form.children){
   const isMaterial=!!el.querySelector('#rz_material,[name="osb"],[name="membrane"]')||(/Alt kaplama katmanları/.test(el.querySelector(':scope > summary')?.textContent||''));
   el.dataset.roofTask=el.id==='roofApply'?'shared':isMaterial?'material':'model';
  }
  const mat=$('rz_material')?.closest('details');if(mat)mat.dataset.roofTask='material';
  for(const d of form.querySelectorAll(':scope > details'))if(d.dataset.roofTask==='material')d.open=true;
 }
 function sync(){
  const level=G.building?.levels?.[G.building.active]?.name||'Zemin kat';
  $('roofAllBill').textContent=level+' · Kat metrajı';
  $('roofBuildingBill').hidden=!G.building;
  $('roofCSV').textContent=level+' · Çatı CSV';
  classify();const is3d=document.body.dataset.singleView==='model';
  projection.hidden=!is3d;projection.value=Camera3D.state.projection;
  host.querySelectorAll('.roof-open-3d').forEach(b=>b.hidden=is3d);
  if($('roofViewSave'))$('roofViewSave').disabled=!is3d;
  const list=G.cameraViews||[],key=JSON.stringify(list);
  if(key!==lastViews){lastViews=key;const el=$('roofViewList');el.replaceChildren();if(!list.length){const p=document.createElement('p');p.textContent='Henüz kayıtlı bakış yok.';p.className='roof-task-note';el.append(p);}
   for(const v of list){const r=document.createElement('div');r.className='roof-saved-view';const open=document.createElement('button');open.type='button';open.textContent=v.name;open.onclick=()=>{SingleStorey.show('model');show('camera');requestAnimationFrame(()=>CameraViews.restore(v));};const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',v.name+' bakışını sil');remove.onclick=()=>{Studio.edit(()=>{G.cameraViews=G.cameraViews.filter(x=>x.id!==v.id);});sync();};r.append(open,remove);el.append(r);}
  }
 }
 function show(id){
  if(!groups[id])return;window.PresentationUI?.commit();active=id;dialog.dataset.roofTask=id;
  for(const k of Object.keys(groups)){const b=$('roof-task-'+k),yes=k===id;b.setAttribute('aria-selected',String(yes));b.tabIndex=yes?0:-1;panels[k].hidden=!yes;}
  props.hidden=!['model','material'].includes(id);sync();window.RoofEdgeEditor?.task(id);
  // If the user collapsed the inspector, selecting a task reopens it.
  if(document.body.classList.contains('command-inspector-closed'))$('commandInspectorToggle')?.click();
 }
 tabs.onkeydown=e=>{const keys=Object.keys(groups).filter(k=>!$('roof-task-'+k).hidden),i=keys.indexOf(active);let n;if(e.key==='ArrowRight')n=(i+1)%keys.length;else if(e.key==='ArrowLeft')n=(i+keys.length-1)%keys.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=keys.length-1;else return;e.preventDefault();show(keys[n]);$('roof-task-'+keys[n]).focus();};
 $('roofViewSave').onclick=()=>{try{const name=$('roofViewName').value.trim()||'Bakış '+((G.cameraViews?.length||0)+1),v=CameraViews.capture(name);CameraViews.validate([...(G.cameraViews||[]),v]);Studio.edit(()=>{G.cameraViews=[...(G.cameraViews||[]),v];});$('roofViewName').value='';$('roofViewStatus').textContent='Bakış kaydedildi.';sync();}catch(e){$('roofViewStatus').textContent=e.message;}};
 const schedule=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;sync();});};
 new MutationObserver(schedule).observe(props,{childList:true});
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-single-view']});
 const draw=window.draw;window.draw=function(...a){const result=draw.apply(this,a);schedule();return result;};
 window.RoofWorkspace={launchSketch,show,sync,active:()=>active};show('model');
})();

// The drawing, model and cut lists use the same roof offsets and frame lines.
// A preview is local to the tool. Only Apply writes a single history entry.
(function(){
 'use strict';
 const R=RoofStudio,C=RoofCore,W=RoofWorkspace, $=id=>document.getElementById(id);
 const stage=$('roofStage'),pane=$('roof-panel-edges'),dialog=$('roofDialog');
 const layer=document.createElement('div');layer.id='re-layer';stage.append(layer);
 const cm=v=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:3,useGrouping:false});
 const round=v=>Math.round(v*1e6)/1e6;
 const delta=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),dot=(p,q)=>p.x*q.x+p.y*q.y;
 const add=(a,v,t)=>({x:a.x+v.x*t,y:a.y+v.y*t});
 const len=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 const lines=()=>G.opt.frameLines||[], zone=()=>G.roofs.find(z=>z.id===R.getSelected())||G.roofs[0];
 const plan=()=>dialog.open&&document.body.dataset.singleView==='roof'&&R.currentMode()==='plan';
 const active=()=>plan()&&W.active()==='edges'&&!RoofWorkflow.getDraft()&&!R.display().showStrips;
 const poly=z=>C.footprint(z).map(p=>C.transform(z,p));
 const key=()=>JSON.stringify([zone(),lines(),G.roofs.map(z=>[z.id,z.name,z.x,z.y,z.w,z.d,z.angle,z.outline])]);
 function reference(s){
  const z=zone(),head=z.endPostSeat&&s.slot<2&&!z.outline;
  const info={title:head?'baş makas aksından':'taban sınırından',face:null};
  const nodes=new Map(G.nodes.map(n=>[n.id,n]));
  const data=[];
  for(const l of G.segs){
   if(l.tip==='veranda'||!l.dis)continue;
   const a=nodes.get(l.n1),b=nodes.get(l.n2);if(!a||!b||Math.abs(dot(delta(a,b),s.n))>.01)continue;
   const u=dot(delta(a,s.a),s.t),v=dot(delta(b,s.a),s.t);
   if(Math.min(u,v)>=s.L||Math.max(u,v)<=0)continue;
   const axis=dot(delta(a,s.a),s.n),face=axis+l.k/2;
   if(Math.abs(face)<=.01||Math.abs(axis)<=.01||(head&&Math.abs(axis+(s.slot===0?z.endPostSeat.start:z.endPostSeat.end))<=.01))data.push({axis,face});
  }
  if(data.length&&data.every(d=>Math.abs(d.face-data[0].face)<.01)){
   info.face=data[0].face;
   if(!head)info.title=Math.abs(data[0].axis)<.01?'duvar aksından':'dış yüzden';
  }
  return info;
 }
 const roles=['Arka','Sağ','Ön','Sol'],arrows=['↑','→','↓','←'];
 let prev='',onPlan=false,sel=-1,section='size',basis='total',index=-1,trial=null,editing=null;
 let drag=null,edges=[],chosen=null,stamp='',fitTimer=0;
 function sides(z){
  if(!z||z.type==='bay'||z.autoBay)return [];
  const root=z.attachment?.base||z, pts=C.basePolygon(root);
  return pts.map((u,i)=>{
   const v=pts[(i+1)%pts.length],p=C.transform(root,u),q=C.transform(root,v),L=len(p,q);
   const n={x:(q.y-p.y)/L,y:(p.x-q.x)/L},horizontal=Math.abs(n.y)>=Math.abs(n.x);
   const dir=horizontal?(n.y>0?2:0):(n.x>0?1:3),reverse=horizontal?p.x>q.x:p.y>q.y;
   const a=reverse?q:p,b=reverse?p:q,t={x:(b.x-a.x)/L,y:(b.y-a.y)/L};
   const slot=z.outline?i:[2,1,3,0][i];
   const value=z.outline?z.edgeEaves?.[i]??z.eaves[0]:root.eaves[slot];
   const locked=!!(z.joinEdges?.[i]||z.childJoin&&slot===1||z.attachment&&slot===3);
   const gable=['besik','tek'].includes(z.type)&&Math.abs(v.x-u.x)<.001;
   return {i,slot,n,t,a,b,L,dir,horizontal,value,locked,name:roles[dir]+' '+(gable?'alın':'saçak')};
  });
 }
 function change(z,s,value){
  if(s.locked)throw Error('Bağlantı kenarı sabittir.');
  const out=structuredClone(z),data=new FormData();
  delete out.eaveRule;
  data.set('edgeInputMode','each');
  for(const e of sides(z))data.set('overhang_'+e.slot,String(s.i===e.i?value:e.value));
  ParapetOptions.applyEdges(out,data);
  if(out.attachment)return C.attachVeranda(out,G.roofs.find(p=>p.id===out.attachment.parentId));
  return out;
 }
 function segment(z,s){
  if(!z.attachment){const loop=poly(z);return [loop[s.i],loop[(s.i+1)%loop.length]];}
  const loop=poly(z),j=loop.findIndex((p,i)=>Math.abs(dot(delta(p,s.a),s.n)-s.value)<.01&&Math.abs(dot(delta(loop[(i+1)%loop.length],s.a),s.n)-s.value)<.01);
  return j<0?[add(s.a,s.n,s.value),add(s.b,s.n,s.value)]:[loop[j],loop[(j+1)%loop.length]];
 }
 // Read existing rows in edge coordinates. End margins are measured to the
 // post axes from the left (or top) end of the wall reference.
 function rowInfo(l,s){
  const p=delta(l,s.a),q=delta({x:l.x2,y:l.y2},s.a);
  const over=zone().endPostSeat?.over&&s.slot<2?zone().endPostSeat.over:0;
  const d=dot(p,s.n),u=dot(p,s.t),v=dot(q,s.t);
  if(Math.abs(d-dot(q,s.n))>.001||d<-.001||d>500.001||Math.min(u,v)<-over-.001||Math.max(u,v)>s.L+over+.001)return null;
  return {offset:round(d),start:round(Math.min(u,v)),end:round(s.L-Math.max(u,v)),reverse:v<u};
 }
 function rows(s){return lines().map((l,i)=>({l,i,info:rowInfo(l,s)})).filter(r=>r.info&&r.l.count>0);}
 function centers(l){return PostLayout.positions(l);}
 const btn=(id,name,extra='')=>'<button type="button" id="re-'+id+'" '+extra+'>'+name+'</button>';
 const input=(id,title,v,unit='cm')=>'<label>'+title+'<span class="re-field"><input id="re-'+id+'" inputmode="decimal" autocomplete="off" value="'+cm(v)+'" aria-label="'+title+'"><span>'+unit+'</span></span></label>';
 const el=id=>$('re-'+id);
 function read(id,lo,hi){
  const f=el(id),str=f.value.trim().replace(',','.'),v=Number(str);
  if(!/^[+-]?(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(str)||!Number.isFinite(v)||v<lo||v>hi){
   f.setAttribute('aria-invalid','true');throw Error(f.getAttribute('aria-label')+' için '+cm(lo)+' ile '+cm(hi)+' arasında bir değer girin.');
  }
  return v;
 }

 // Coordinates are in the project coordinate system. Free beams share frameLines
 // with rows but have zero posts, so no footing or post is implicitly generated.
 const toolNames={post:'Direk',beam:'Kiriş',row:'Direkli kiriş'};
 let picking=0,hover=null;
 const isFree=()=>Object.hasOwn(toolNames,section);
 const kind=l=>l.count===0?'beam':l.count===1?'post':'row';
 const dock=document.createElement('div');dock.id='re-dock';stage.append(dock);
 dock.innerHTML=Object.entries(toolNames).map(([k,name])=>btn('new-'+k,'<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'+
  (k==='post'?'<rect x="6" y="6" width="8" height="8"/><path d="M10 1v18M1 10h18"/>':k==='beam'?'<path d="M2 8h16v4H2zM2 5v10M18 5v10"/>':'<path d="M2 5h16v3H2zM4 8v9h2V8M14 8v9h2V8"/>')+'</svg>'+name)).join('');
 for(const k in toolNames)el('new-'+k).onclick=()=>openFree(k);
 function openFree(k,i=-1){
  drag=null;section=k;index=i;picking=0;hover=null;
  drawForm();dialog.querySelector('.roof-right').scrollTop=0;
  R.repaint();
 }
 function pick(which){
  picking=which;hover=null;editing=null;el('save').disabled=true;
  el('result').textContent=section==='post'?'Planda direğin merkezini seçin.':which===1?'Planda başlangıç noktasını seçin.':'Planda bitiş noktasını seçin.';
  el('note').textContent='Sol ve üst duvar akslarından ölçün. Dışa taşan mesafeyi eksi girin.';
  el('pick').textContent='Nokta seçimi açık';R.repaint();
 }
 function freeForm(){
  const l=lines()[index],hasLine=section!=='post',hasPost=section!=='beam',z=zone();
  const point=(key,label)=>l?input(key,label,PlanOffset.show(key,l[key])):input(key,label,0).replace('value="0"','value=""');
  return '<div class="re-free-top"><b>'+toolNames[section]+(l?' · '+(index+1):' ekle')+'</b>'+btn('pick','Plandan seç')+'</div>'+
   '<div class="re-grid">'+point('x',hasLine?'İlk uç · soldan':'Merkez · soldan')+point('y',hasLine?'İlk uç · üstten':'Merkez · üstten')+
   (hasLine?point('x2','Son uç · soldan')+point('y2','Son uç · üstten'):'')+
   (hasPost?input('side','Direk eni',l?.side/10||10):'')+input('height',(l?.gableOwner||l?.planFrame)?'Direk üst kotu':hasPost?'Direk boyu':'Kiriş alt kotu',(l?PrefabGable.postHeight(l):null)??(z.wallTop??z.h)-(hasLine?15:0))+
   (section==='row'?input('count','Direk sayısı',l?.count??2,'adet')+'<label class="re-check"><input type="checkbox" id="re-beam" '+(!l||l.beam?'checked':'')+'> '+((l?.gableOwner||l?.planFrame)?'Direkler arası kiriş':'Üst kiriş')+'</label>':'')+
   (hasLine?'<div id="re-section" class="re-wide re-grid">'+input('width','Kiriş eni',l?.beam?l.w/10:10)+input('depth','Kiriş yüksekliği',l?.beam?l.h/10:15)+'</div>':'')+'</div>';
 }
 function freeDraft(){
  const prev=lines()[index],post=section==='post',beam=section==='beam'||section==='row'&&el('beam').checked;
  if(el('section'))el('section').hidden=!beam;
  const x=PlanOffset.read('x',read('x',-1e6,1e6)),y=PlanOffset.read('y',read('y',-1e6,1e6)),x2=post?x:PlanOffset.read('x2',read('x2',-1e6,1e6)),y2=post?y:PlanOffset.read('y2',read('y2',-1e6,1e6));
  if(section==='row'&&!prev&&isPref()&&!el('count').dataset.manual)el('count').value=PrefabGable.count(Math.hypot(x2-x,y2-y));
  const count=post?1:section==='beam'?0:read('count',2,200),side=count?read('side',.1,500):10,z=read('height',.1,1e4);
  if(!Number.isInteger(count))throw Error('Direk adedini tam sayı girin.');
  if(!post&&Math.hypot(x2-x,y2-y)<=Math.max(.001,(count-1)*side))throw Error('İki farklı nokta seçin ve direk aralığını kontrol edin.');
  const w=beam?read('width',.1,500):side,h=beam?read('depth',.1,500):side;
  return checked({...prev,x,y,x2,y2,count,z,beam,side:round(side*10),post:prev?.post||'Kutu · et teyidi',
   profile:beam?(prev?.beam?prev.profile:'Kutu · et teyidi'):'—',w:round(w*10),h:round(h*10)});
 }
 function checked(l){
  const original=lines()[index];
  if(original?.planFrame){
   if(!l.beam||l.count<2)delete l.planFrame;
   else {
    l.planFrame=true;
    delete l.postPoints;
    PostLayout.retain(original,l);
    l.z=round(l.z-l.h/10);
    if(l.z<=0)throw Error('Direk üst kotu kiriş yüksekliğinden büyük olmalı.');
   }
  }else if(original?.gableOwner){
   PrefabGable.keepLink(original,l);
   if(l.gableOwner){l.z=round(l.z-l.h/10);if(l.z<=0)throw Error('Direk üst kotu kiriş yüksekliğinden büyük olmalı.');}
  }
  if(original&&!original.beam&&!l.beam&&l.side===original.side){
   l.profile=original.profile;l.w=original.w;l.h=original.h;
  }
  const pts=centers(l);
  if(l.dwgRef&&(l.x!==lines()[index]?.x||l.y!==lines()[index]?.y))delete l.dwgRef;
  const a=l,b={x:l.x2,y:l.y2};

  if(pts.length>1&&overlap(pts[0],pts[1],l.side/10))throw Error('Direkler çakışıyor. Aralığı artırın.');
  for(const [i,other] of lines().entries()){
   if(i===index)continue;
   if(centers(other).some(x=>pts.some(y=>overlap(x,y,(l.side+other.side)/20))))throw Error('Bu konumda başka bir direk var. Mevcut direği seçin.');
   if(l.beam&&other.beam&&Math.abs(l.z-other.z)<.001){
    const q={x:other.x2,y:other.y2};
    if((len(a,other)<.001&&len(b,q)<.001)||(len(a,q)<.001&&len(b,other)<.001))throw Error('Bu hatta aynı kotta bir kiriş var.');
   }
  }
  return l;
 }
 function snap(p,straight=false){
  const at=R.canvasPoint,s=at(p);
  const start=picking===2?{x:PlanOffset.read('x',Number(el('x').value.replace(',','.'))),y:PlanOffset.read('y',Number(el('y').value.replace(',','.')))}:null;
  const targets=lines().flatMap((l,i)=>i===index?[]:centers(l).map(t=>({...t,z:l.z,tag:'Direk aksı'})));
  if(section==='post')for(const l of lines())if(l.beam)targets.push({...l,tag:'Kiriş ucu'},{x:l.x2,y:l.y2,z:l.z,tag:'Kiriş ucu'});
  targets.push(...G.nodes.map(n=>({x:n.x,y:n.y,tag:'Duvar aksı'})),...edges.map(e=>({...e.a,tag:'Çatı tabanı'})),...poly(zone()).map(q=>({...q,tag:'Çatı köşesi'})));
  const lock=start&&straight?(Math.abs(start.x-p.x)<Math.abs(start.y-p.y)?'x':'y'):null;
  let best=11,winner=null;
  for(const t of targets){if(lock&&Math.abs(t[lock]-start[lock])>.001)continue;const d=len(at(t),s);if(d<best){best=d;winner=t;}}
  if(!winner){
   const q={x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10};
   if(lock)q[lock]=start[lock];return q;
  }
  return winner;
 }
 function plot(e){
  const pt=snap(R.world(e),e.shiftKey),suffix=picking===1?'':'2';
  el('x'+suffix).value=cm(PlanOffset.show('x',pt.x));el('y'+suffix).value=cm(PlanOffset.show('y',pt.y));
  if(picking===1&&pt.z!=null&&section!=='row')el('height').value=cm(pt.z);
  if(section!=='post'&&picking===1){pick(2);return;}
  picking=0;hover=null;el('pick').textContent='Plandan seç';preview();el('save').focus({preventScroll:true});
 }
 function guide(ctx,at,w,h){
  const first=picking===2?at({x:PlanOffset.read('x',Number(el('x').value.replace(',','.'))),y:PlanOffset.read('y',Number(el('y').value.replace(',','.')))}):null;
  const m=hover?at(hover):null;
  if(first&&m){ctx.strokeStyle='#a45418';ctx.setLineDash([6,4]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(first.x,first.y);ctx.lineTo(m.x,m.y);ctx.stroke();ctx.setLineDash([]);}
  for(const a of [first,m])if(a){ctx.fillStyle='white';ctx.beginPath();ctx.arc(a.x,a.y,6,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#006958';ctx.lineWidth=2;ctx.stroke();}
  const txt=m?(hover.tag?hover.tag+'  ·  ':'')+PlanOffset.label(hover):el('result').textContent;
  ctx.font='600 12px "Segoe UI",sans-serif';const size=ctx.measureText(txt).width+18,x=m?Math.max(2,Math.min(w-size-3,m.x+13)):(w-size)/2,y=m?Math.max(3,Math.min(h-29,m.y-30)):h-40;
  ctx.fillStyle='#14394a';ctx.fillRect(x,y,size,26);ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.fillText(txt,x+9,y+13);
 }

 const overlap=(p,q,r)=>Math.abs(p.x-q.x)<r-.001&&Math.abs(p.y-q.y)<r-.001;
 function gableForm(z,s){
  const t=PrefabGable.edges(z).find(e=>e.i===s.i);
  if(!t)return '';
  const l=lines().find(l=>l.gableOwner===t.owner);
  const mode=l?(l.gableMode||String(l.count)):!t.active&&!lines().length?'auto':'none';
  return '<label id="re-seat" hidden>Baş makas altı · direk ve kiriş<select id="re-support">'+
   [['none','Otomatik sıra yok'],['auto','Otomatik · '+PrefabGable.count(t.span)+' direk'],['2','2 direk · orta direksiz'],['3','3 direk · ortada bir direk'],...(l&&l.count>3?[[String(l.count),l.count+' direk · özel']]:[])].map(([v,title])=>'<option value="'+v+'" '+(mode===v?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'+
   '<label id="re-side-beams" class="re-check" hidden><input type="checkbox" id="re-returns" '+(l?.sideBeams===false?'':'checked')+'> İki yan kiriş · saçak yönü</label>';
 }
 function gablePreview(next,s,changed,res,note){
  const t=PrefabGable.edges(next).find(e=>e.i===s.i);
  if(!t||!el('seat'))return {};
  el('seat').hidden=!t.active;
  const all=lines(),prior=all.find(l=>l.gableOwner===t.owner);
  const mode=t.active?el('support').value:'none';
  const row=mode==='none'?null:PrefabGable.row(t,mode,prior);
  el('side-beams').hidden=!row;
  if(row){if(el('returns').checked)delete row.sideBeams;else row.sideBeams=false;BalconyWall.retain(prior,row);}
  const list=prior?(row?all.map(l=>l===prior?row:l):all.filter(l=>l!==prior)):row?[...all,row]:all;
  if(!t.active&&!prior)return {};
  if(row){const err=PrefabGable.placementIssue(list);if(err)throw Error(err);}
  if(row){
   for(const other of all){
    if(other===prior)continue;
    if(centers(other).some(a=>centers(row).some(b=>overlap(a,b,(row.side+other.side)/20))))throw Error('Aynı konumda direk var. Mevcut sırayı kullanın.');
    if(other.beam&&rowInfo(other,s)&&Math.abs(rowInfo(other,s).offset-(t.ext-t.lip))<.01)throw Error('Bu aksta kiriş var. Mevcut kirişi düzenleyin.');
   }
  }
  if(t.active){
   const f=PrefabGable.seat(next,t,list);
   res.innerHTML+='<small>Baş makas · dış yüzden '+cm(t.offset)+' cm · Alın V '+cm(t.lip)+' cm</small><small>Uç akslar '+cm(t.span)+' cm · '+f.postSeat.posts.length+' direk</small>';
   const body=PrefabGable.beamBody(row);
   if(body)res.innerHTML+='<small>Ön kiriş · '+beamText(body)+'</small>';
   const warnings=[],sides=PrefabGable.returns(next,list,warnings).filter(r=>r.owner===t.owner);
   if(row&&!sides.length&&!warnings.length)res.innerHTML+='<small>Yan kirişler kapalı</small>';
   if(!row)res.innerHTML+='<small>Yan kiriş eklemek için baş makas altında bir direk sırası seçin.</small>';
   if(sides.length)res.innerHTML+='<small>Yan kiriş · net '+sides.map(r=>cm(r.lengthCm)).join(' + ')+' cm</small>';
   note.textContent=(warnings[0]?warnings[0]+' ':'')+(prior&&!row?'Bağlı sıra kaldırılacak. ':'')+(!f.supported?'Kiriş, uç direk veya kot eksik. ':'')+PrefabGable.notice;
  }else note.textContent='Baş makas duvar aksına dönecek. Bağlı direk ve kiriş sırası kaldırılacak.';
  note.classList.add('re-warn');
  return {list,drop:prior&&!row,changed:changed||JSON.stringify(list)!==JSON.stringify(all)};
 }

 function rowForm(s){
  const available=rows(s),row=available.find(r=>r.i===index),l=row?.l;
  if(!row)index=-1;
  const a=Math.min(s.L/4,5),size=l?l.side/10:10;
  return '<div class="re-grid"><label class="re-wide">Direk sırası<select id="re-line"><option value="-1">+ Yeni sıra</option>'+
   available.map(r=>'<option value="'+r.i+'" '+(r.i===index?'selected':'')+'>Sıra '+(r.i+1)+' · '+r.l.count+' direk · '+cm(r.info.offset)+' cm</option>').join('')+
   '</select></label>'+input('offset','Sınırdan aksa',row?.info.offset??Math.max(0,s.value-10))+input('count','Direk sayısı',l?.count??2,'adet')+
   input('start',s.horizontal?'Soldan aksa':'Üstten aksa',row?.info.start??a)+'<div id="re-tail">'+input('end',s.horizontal?'Sağdan aksa':'Alttan aksa',row?.info.end??a)+'</div>'+
   input('side','Direk eni',size)+input('height',(l?.gableOwner||l?.planFrame)?'Direk üst kotu':'Direk boyu',(l?PrefabGable.postHeight(l):null)??(zone().wallTop||zone().h))+
   '<label class="re-wide re-check"><input type="checkbox" id="re-beam" '+(l?.beam?'checked':'')+'> '+((l?.gableOwner||l?.planFrame)?'Direkler arası kiriş':'Üst kiriş')+'</label>'+
   '<div id="re-section" class="re-wide re-grid">'+input('width','Kiriş eni',l?.beam?l.w/10:10)+input('depth','Kiriş yüksekliği',l?.beam?l.h/10:15)+'</div></div>';
 }
 function draftRow(s){
  const prior=lines()[index],count=read('count',1,200);
  if(!Number.isInteger(count))throw Error('Direk sayısını tam sayı girin.');
  const side=read('side',.1,500),z=read('height',.1,10000),beam=count>1&&el('beam').checked;
  const w=beam?read('width',.1,500):side,h=beam?read('depth',.1,500):side;
  const over=zone().endPostSeat?.over&&s.slot<2?zone().endPostSeat.over:0;
  const d=read('offset',0,500),u=read('start',-over,s.L+over),v=count>1?s.L-read('end',-over,s.L+over):u;
  if(count>1&&v-u<=side*(count-1))throw Error('Direkler çakışıyor. Uç paylarını veya adedi azaltın.');
  const at=t=>add(add(s.a,s.n,d),s.t,t);
  let p=at(u),q=at(v);
  if(prior&&rowInfo(prior,s)?.reverse)[p,q]=[q,p];
  const l={...prior,x:round(p.x),y:round(p.y),x2:round(q.x),y2:round(q.y),count,z,beam,side:round(side*10),
   post:prior?.post||'Kutu · et teyidi',profile:beam?(prior?.beam?prior.profile:'Kutu · et teyidi'):'—',w:round(w*10),h:round(h*10)};
  return checked(l);
 }
 function choose(i,part=section,which=null){
  if(!['size','frame'].includes(part))part='size';
  const s=edges.find(x=>x.i===i);
  if(!s||s.locked)return;
  sel=i;chosen=s;section=part;index=which??rows(s)[0]?.i??-1;
  basis='total';drawForm();R.repaint();
 }
 function beamText(body){
  const values=body.parts.map(t=>cm(t.netMm/10));
  return !values.length?'Bağlantı eksik':(new Set(values).size===1?values.length+' × '+values[0]:values.join(' + '))+' cm net';
 }
 function purlins(z){
  const plan=roof=>C.tailPlan(roof,!!G.opt.osb,R.model());
  const data=plan(z);
  if(!data.some(s=>s.originalGap||s.fixed))return;
  const manual=z.material==='trapez'&&data[0].spacingMm===800&&data.some(s=>s.adjusted);
  const block=document.createElement('details');block.id='re-tailRule';block.open=true;
  const mode=manual&&z.purlinTail==='merge'?'merge':'auto';
  block.innerHTML='<summary>Mahya yakınındaki aşıklar</summary>'+
   (manual?'<label>Son aralık<select id="re-tails"><option value="auto">Otomatik · Son iki aralığı eşitle</option><option value="merge">Kalanı son aralığa kat</option></select></label>':'')+
   '<div id="re-tailPreview" role="status"></div>'+(manual?btn('tailSave','Çatıya uygula'):'');
  pane.insertBefore(block,el('form'));
  const input=el('tails'),out=el('tailPreview'),save=el('tailSave');
  function preview(){
   const stored=!input||input.value===mode;
   const next=stored?data:plan({...z,purlinTail:input.value==='merge'?'merge':undefined});
   const row=s=>{
    const a=s.positions;
    if(s.fixed)return 'Sabit uçlar veya yüz sınırı nedeniyle aralık düzeltilemedi. Aksları kontrol edin.';
    if(a.length<3)return a.length+' sıra';
    const spans=a.slice(-2).map((v,j)=>cm(+((v-a[a.length-3+j]).toFixed(2)))).join(' + ')+' mm';
    const action=s.correction==='balance'?(stored?'Otomatik eşitlendi':'Eşitlenecek')+' · ':'';
    return action+a.length+' sıra · '+spans;
   };
   const risk=next.some(s=>s.fixed),wide=next.some(s=>s.correction==='merge'&&s.remainderMm>800.01);
   const lines=next.map(row),same=lines.length===2&&lines[0]===lines[1];
   out.textContent=(same?'Her yüz · '+lines[0]:lines.map((s,i)=>(i+1)+'. yüz · '+s).join(' / '))+
    (wide?' · 800 mm aşılıyor. Mesnet ve kesiti doğrulayın.':'');
   out.classList.toggle('warn',risk||wide);
   if(save)save.disabled=stored;
  }
  if(input){input.value=mode;input.onchange=preview}
  preview();
  if(!save)return;
  save.onclick=()=>{
   if(zone()?.id!==z.id)return;
   const value=input.value;
   if(value==='merge'&&!confirm('Son açıklık 800 mm’yi aşabilir ve sıra sayısı azalır. Bu yerleşim mühendislik kontrolü gerektirir. Uygulansın mı?'))return;
   const ok=R.commit(()=>{const roof=zone();if(value==='auto')delete roof.purlinTail;else roof.purlinTail='merge'},{preserveLayout:true});
   if(ok){refresh(true);R.notice('Aşık yerleşimi güncellendi. Makas ve bağlantı detaylarını kontrol edin.')}
  };
 }
 function drawForm(){
  clearTimeout(fitTimer);trial=null;editing=null;picking=0;hover=null;pane.dataset.part=section;
  const s=chosen,z=zone();prev=key();stamp=z?.id;
  const decision=$('roofDecision');
  pane.innerHTML='<div class="re-title"><h3>Çatı planı</h3><span>cm</span></div>'+
   '<div class="re-sketch">'+btn('draw-main','Ana çatı çiz',z?'':'class="re-main"')+btn('draw-child','Yavru çatı çiz',$('roofDrawParent').options.length?'class="re-main"':'disabled')+'</div>'+
   '<p class="re-caption">'+(z?'Ek kanadı bağlamak için yavru çatı çizin. Ayrı ana çatıların sınırları üst üste gelemez.':'Önce ana çatının köşelerini işaretleyin. Enter ile kapatın.')+'</p>'+
   (G.sistem==='prefabrik'&&$('standardRoofs')?btn('standards','Özel şablonlar · Veranda ve kademeli çatı'):'')+
   (z?'<select aria-label="Çatı bölümü" id="re-zone"></select>':'');
  el('draw-main').onclick=()=>W.launchSketch(false);
  el('draw-child').onclick=()=>W.launchSketch(true);
  for(const {a,b,area} of RoofWorkflow.clashes()){
    const box=document.createElement('div');box.className='roof-conflict';box.setAttribute('role','alert');
    box.textContent=a.name+' / '+b.name+' · '+cm(area/10000)+' m² üst üste. Fazla bölümü seçip kaldırın.';
    for(const part of [a,b]){
      const choose=document.createElement('button');choose.type='button';
      choose.textContent=part.name+' · '+cm(part.w)+' × '+cm(part.d)+' cm'+(part===z?' · Seçili':'');
      choose.onclick=()=>R.select(part.id);box.append(choose);
    }
    if(z===a||z===b){
      const drop=document.createElement('button');drop.type='button';drop.textContent='Seçili bölümü kaldır';
      const linked=G.roofs.some(p=>[p.production?.parentId,p.attachment?.parentId,p.roleSwap?.parentId].includes(z.id));
      drop.disabled=linked||!!z.compound;
      if(drop.disabled)drop.textContent='Önce bağlı bölümleri kontrol edin';
      drop.onclick=()=>{
        if(zone()?.id===z.id&&confirm(z.name+' kaldırılsın mı? Diğer ana çatı korunacak.'))$('roofRemove').click();
      };
      box.append(drop);
    }
    pane.append(box);
  }
  if(decision){pane.append(decision);RoofWorkflow.refreshDecision();}
  if(el('standards'))el('standards').onclick=()=>$('standardRoofs').click();
  if(z){
   for(const roof of G.roofs)el('zone').add(new Option(roof.name,roof.id,false,roof.id===z.id));
   el('zone').onchange=()=>R.select(el('zone').value);
  }
  if(!s){
   const recess=RoofWorkflow.recessed()&&!G.rooms.some(r=>r.tip==='veranda');
   pane.insertAdjacentHTML('beforeend','<p>'+(z?'Bağlı kenarları Model sekmesinde düzenleyin.':recess?'Girintili plan · Dikdörtgen çatı boş alanı da kaplar. Ana çatı sınırını elle çizin.':'Dikdörtgen planda dış duvarları kullanabilirsiniz.')+'</p>'+(!z&&!recess?btn('build','Plandan çatı oluştur'):'')+btn('model','Model ve çizim araçları'));
   if(el('build'))el('build').onclick=()=>R.fromPlan();
   el('model').onclick=()=>W.show('model');return;
  }
  const labels=edges.slice().sort((a,b)=>[2,0,3,1].indexOf(a.dir)-[2,0,3,1].indexOf(b.dir)||a.i-b.i);
  pane.insertAdjacentHTML('beforeend','<div class="re-sides">'+labels.map(e=>
    btn('side-'+e.i,'<small>'+arrows[e.dir]+' '+e.name+(edges.length>4?' '+(e.i+1):'')+'</small><b>'+(e.locked?'Bağlı':cm(e.value)+' cm')+'</b>','data-dir="'+e.dir+'" aria-pressed="'+(e.i===sel)+'" '+(e.locked?'disabled':''))).join('')+'</div>'+
   '<div class="re-tabs">'+btn('size','Çıkma','aria-pressed="'+(section==='size')+'"')+btn('frame','Direk ve kiriş','aria-pressed="'+(section!=='size')+'"')+'</div>'+
   (section==='frame'?'<select id="re-at" aria-label="Sıra kenarı">'+labels.filter(e=>!e.locked).map(e=>'<option value="'+e.i+'" '+(sel===e.i?'selected':'')+'>'+arrows[e.dir]+' '+e.name+' · '+cm(e.value)+' cm</option>').join('')+'</select>':'')+'<form id="re-form" novalidate>'+(section==='size'?
    '<div class="re-modes">'+btn('total','Toplam','aria-pressed="'+(basis==='total')+'"')+btn('diff','Ekle / çıkar','aria-pressed="'+(basis==='diff')+'"')+'</div>'+
    input('value',s.name+' · '+(basis==='total'?reference(s).title:'değişim'),basis==='total'?s.value:0)+
    '<div class="re-presets">'+[-10,10,50,200].map((v,i)=>btn('quick'+i,(v>0?'+':'')+v+' cm')).join('')+'</div>'+gableForm(z,s):isFree()?freeForm():rowForm(s))+
    '<div id="re-result" role="status"></div><div class="re-actions">'+btn('reset','Vazgeç')+'<button type="submit" id="re-save" class="re-main">Uygula</button></div>'+
    (section!=='size'&&index>=0?btn('remove',isFree()?'Seçileni kaldır':'Sırayı kaldır'):'')+'<p id="re-note"></p></form>'+
    (section==='frame'?btn('posts','Tüm direkleri düzenle ↗'):''));
  if(section==='size')purlins(z);
  for(const e of edges)el('side-'+e.i).onclick=()=>{choose(e.i);focusValue();};
  el('size').onclick=()=>choose(sel,'size');el('frame').onclick=()=>choose(sel,'frame');
  if(section==='size'){
   for(const m of ['total','diff'])el(m).onclick=()=>{
    const v=trial?.value??s.value;basis=m;drawForm();el('value').value=cm(m==='total'?v:v-s.value);preview();focusValue();
   };
   [-10,10,50,200].forEach((v,i)=>el('quick'+i).onclick=()=>{
    const next=round((trial?.value??s.value)+v);
    el('value').value=cm(basis==='total'?next:next-s.value);preview(true);
   });
  }else{
   if(isFree())el('pick').onclick=()=>pick(1);
   else {el('at').onchange=()=>choose(+el('at').value,'frame');el('line').onchange=()=>choose(sel,'frame',+el('line').value);}
   if(el('remove'))el('remove').onclick=()=>{if(confirm('Seçili kayıt ve içindeki tüm parçalar kaldırılsın mı?'))save(true);};
   if(el('posts'))el('posts').onclick=()=>{PostPlan.open();};
  }
  el('form').oninput=e=>{if(e.target.id==='re-count')e.target.dataset.manual='1';if(e.target.id==='re-beam'&&index<0&&el('height')){const top=zone().wallTop??zone().h,d=Number(el('depth').value.replace(',','.'));if(+el('height').value===top-(e.target.checked?0:d))el('height').value=cm(top-(e.target.checked?d:0));}if(picking&&['re-x','re-y','re-x2','re-y2'].includes(e.target.id)){picking=0;hover=null;el('pick').textContent='Plandan seç';}if(!picking)preview(true);};
  el('form').onsubmit=e=>{e.preventDefault();if(!el('save').disabled)save();};
  el('reset').onclick=()=>{choose(sel,isFree()?'size':section);R.fit();};
  if(isFree()&&index<0)pick(1);else preview();
 }

 function preview(fit=false){
  const z=zone(),s=chosen,res=el('result'),note=el('note');
  if(!res||!s)return;
  trial=null;editing=null;res.classList.remove('re-error');note.textContent='';el('save').disabled=true;
  pane.querySelectorAll('[aria-invalid]').forEach(f=>f.removeAttribute('aria-invalid'));
  try{
   if(section==='size'){
    const value=round(basis==='total'?read('value',0,500):s.value+read('value',-s.value,500-s.value));
    const changed=Math.abs(value-s.value)>.00001,next=changed?change(z,s,value):z;
    const shape=poly(next);
    const diff=round(value-s.value);
    res.innerHTML='<span>'+(changed?'Yeni çıkma':'Mevcut çıkma')+'</span><b>'+(changed?cm(s.value)+' → ':'')+cm(value)+' cm</b>'+
      (changed?'<small>Değişim '+(diff>0?'+':'')+cm(diff)+' cm · Önizleme</small>':'');
    const outside=rows(s).some(r=>r.info.offset+r.l.side/20>value+.001);
    const ref=reference(s);
    if(ref.face!=null&&Math.abs(ref.face)>.01)res.innerHTML+='<small>Dış yüzden '+cm(value-ref.face)+' cm</small>';
    const highest=t=>Math.max(...C.zoneFaces(t).flatMap(f=>f.poly.map(p=>C.height(f,p))));
    const dz=changed?round(highest(next)-highest(z)):0;
    note.textContent=(dz?'Tepe kotu '+(dz>0?'+':'')+cm(dz)+' cm değişir. ':'')+(outside?'Direk sırası çatı dışına taşıyor.':value>50?'Bu kenarda otomatik mesnet yok. Çatı bağlantısını ve temeli kontrol edin.':'Çizgiyi sürükleyin veya ölçü girin. Enter ile uygulayın.');
    note.classList.toggle('re-warn',outside);
    trial={value,next,shape,changed,...gablePreview(next,s,changed,res,note)};el('save').disabled=!trial.changed;
   }else{
    if(!isFree()){
    if(index<0&&isPref()&&!el('count').dataset.manual){
     const ends=['start','end'].map(k=>Number(el(k).value.replace(',','.')));
     if(ends.every(Number.isFinite))el('count').value=PrefabGable.count(s.L-ends[0]-ends[1]);
    }
    const one=+el('count').value===1;el('tail').hidden=one;el('beam').disabled=one;
    if(one)el('beam').checked=false;
    el('section').hidden=!el('beam').checked;
    }
    const l=isFree()?freeDraft():draftRow(s),d=isFree()?0:rowInfo(l,s).offset,top=l.z+(l.beam?l.h/10:0),L=len(l,{x:l.x2,y:l.y2});
    const high=zone().wallTop??zone().h;
    const endSupport=p=>lines().some((f,i)=>i!==index&&Math.abs(f.z-l.z)<.01&&centers(f).some(t=>len(t,p)<.01));
    const unattached=l.count===0&&(!endSupport(l)||!endSupport({x:l.x2,y:l.y2}));
    res.innerHTML='<span>'+(l.beam?'Kiriş aks boyu':l.count>1?'Aks aralığı':'Direk boyu')+'</span><b>'+cm(l.beam?L:l.count>1?L/(l.count-1):l.z)+' cm</b><small>Üst kot '+cm(top)+' cm'+(l.count>1&&!lines()[index]?.postPoints?' · Net açıklık '+cm((L/(l.count-1)-l.side/10*L/Math.max(Math.abs(l.x2-l.x),Math.abs(l.y2-l.y))))+' cm':'')+'</small>';
    const outside=isFree()?![l,{x:l.x2,y:l.y2}].every(p=>G.roofs.some(z=>C.triangulate(poly(z)).some(t=>C.contains(t,p)))):d+Math.max(l.side,l.beam?l.w:0)/20>s.value+.001;
    note.textContent=(outside?'Çatı sınırı dışında. ':'')+(unattached?'Kirişin iki ucunda aynı kotta direk bulunamadı. ':'')+(Math.abs(top-high)>.01?'Duvar üst kotu '+cm(high)+' cm. ':'')+PrefabGable.notice;note.classList.toggle('re-warn',outside||unattached);
    if(lines()[index]?.gableOwner)PrefabGable.keepLink(lines()[index],l);
    const body=PrefabGable.beamBody(l);
    if(body)res.innerHTML+='<small>'+(l?.planFrame?'Plan kirişi':'Ön kiriş')+' · '+beamText(body)+'</small>';
    const trialRows=lines().slice(),clashes=[],before=[];
    if(index<0)trialRows.push(l);else trialRows[index]=l;
    const err=PrefabGable.placementIssue(trialRows);if(err)throw Error(err);
    for(const roof of G.roofs){PrefabGable.returns(roof,lines(),before);PrefabGable.returns(roof,trialRows,clashes);}
    const hit=clashes.find(m=>m.includes('yan kirişle çakışıyor')&&!before.includes(m));
    if(hit)throw Error(hit);
    const overlapNote=clashes.find(m=>!before.includes(m));
    if(overlapNote){note.textContent=overlapNote+' '+note.textContent;note.classList.add('re-warn');}
    editing=l;el('save').disabled=JSON.stringify(l)===JSON.stringify(lines()[index]);
   }
  }catch(e){res.textContent=e.message;res.classList.add('re-error');}
  const unsupported=G.roofs.some(t=>t.endPostSeat?RoofWorkflow.endFrames(t).some(h=>h.postSeat&&!h.supported):
    PrefabGable.plans(t===z&&trial?trial.next:t).some(e=>!(t===z&&section==='size'&&e.i===s.i)&&!PrefabGable.seat(t,e,trial?.list||lines()).supported));
  if(unsupported){note.textContent='Baş makasta direk veya kot eksik. Mesneti kontrol edin. '+note.textContent;note.classList.add('re-warn');}
  R.repaint();
  if(fit&&!drag){clearTimeout(fitTimer);fitTimer=setTimeout(()=>{if(active())R.fit();},220);}
 }
 function save(remove=false){
  if(!active()||prev!==key()){refresh(true);return;}
  const id=zone().id,mode=section,i=sel,row=index,update=trial,frame=editing;
  if(!remove&&!update?.changed&&!frame)return;
  const a=[...lines()];
  if(update?.drop&&!confirm('Bu kenara bağlı direk ve kiriş sırası kaldırılsın mı?'))return;
  if(mode!=='size'){
   if(frame&&a[row]?.gableOwner)PrefabGable.keepLink(a[row],frame);
   if(remove)a.splice(row,1);else if(row<0)a.push(frame);else a[row]=frame;
   for(const roof of G.roofs){
    const lost=PrefabGable.plans(roof).some(t=>PrefabGable.seat(roof,t).supported&&!PrefabGable.seat(roof,t,a).supported);
    if(lost&&!confirm(roof.name+' · Baş makasın kiriş, direk veya kot eşleşmesi kaybolacak. Devam edilsin mi?'))return;
    if(!roof.endPostSeat)continue;
    const heads=rows=>RoofWorkflow.endFrames(roof,rows).filter(t=>t.postSeat);
    const old=heads(lines()),next=heads(a);
    if(next.some((t,i)=>old[i].supported&&!t.supported)){
     if(!confirm(roof.name+' · Bu işlem baş makasın mevcut direk desteğini kaldırıyor. Mesnet ve kotlar yeniden kontrol edilmeli. Yine de uygulansın mı?'))return;
    }
   }
  }
  if(!BalconyWall.approveChange(lines(),mode==='size'?update.list||lines():a))return;
  const ok=R.commit(()=>{
   if(mode==='size'){
    G.roofs[G.roofs.findIndex(z=>z.id===id)]=update.next;
    if(update.list)G.opt.frameLines=update.list;
   }else{
    G.opt.frameLines=a;
   }
  },{preserveLayout:true});
  if(ok){
   sel=i;refresh(true);
   if(Object.hasOwn(toolNames,mode)&&!remove)openFree(mode,row<0?lines().length-1:row);
   if(mode==='frame')choose(i,'frame',remove?null:row<0?lines().length-1:row);
   R.fit();R.notice(mode==='size'?chosen.name+' · '+cm(chosen.value)+' cm uygulandı.':remove?'Seçim kaldırıldı.':'Yerleşim kaydedildi. Mesnetleri ve kotları kontrol edin.');
  }else if(el('result')){el('result').textContent=$('roofNotice')?.textContent||'Uygulanamadı. Ölçü ve bağlantıları kontrol edin.';el('result').classList.add('re-error');}
 }
 function refresh(force=false){
  const here=plan();$('roof-task-edges').hidden=!here;
  if(!here){if(onPlan&&W.active()==='edges')W.show('model');onPlan=false;layer.hidden=true;prev='';return;}
  if(!onPlan){onPlan=true;W.show('edges');return;}
  layer.hidden=!active();
  if(!active())return;
  if(!force&&key()===prev)return;
  const z=zone(),other=stamp!==z?.id;
  edges=sides(z);const available=edges.filter(e=>!e.locked);
  chosen=(!other&&available.find(e=>e.i===sel))||available.find(e=>e.dir===2)||available[0]||null;
  sel=chosen?.i??-1;section='size';basis='total';index=-1;
  drawForm();
 }
 function task(id){
  if(id!=='edges'){
   if($('roofDecision'))$('roofZones').before($('roofDecision'));
   drag=null;layer.hidden=true;dock.hidden=true;prev='';picking=0;clearTimeout(fitTimer);trial=null;editing=null;
   if(plan())R.repaint();return;
  }
  if(R.display().showStrips)$('roofStrips').click();
  RoofWorkflow.cancel();refresh(true);dialog.querySelector('.roof-right').scrollTop=0;
  requestAnimationFrame(()=>{if(active())R.fit();});
 }
 function bounds(){
  if(!active())return [];
  return [...(trial?.shape||[]),...[...lines(),editing].filter(Boolean).flatMap(l=>[l,{x:l.x2,y:l.y2}])];
 }
 function focusValue(){const f=el(section==='size'?'value':'offset');if(f){f.focus({preventScroll:true});f.select();}}
 function paint(ctx,at,w,h){
  layer.hidden=!active();dock.hidden=!active()||!chosen;if(!active())return;
  for(const k in toolNames)el('new-'+k).setAttribute('aria-pressed',String(k===section));
  stage.classList.toggle('re-picking',!!picking);
  const z=zone();if(prev!==key()){queueMicrotask(()=>refresh());return;}
  $('roofHint').textContent=section==='size'?'Kenar ölçüsünü seçin veya çizgiyi sürükleyin. Enter ile uygulayın.':'Direk sırasını seçin veya önizlemeyi sürükleyin. Ölçüler direk aksınadır.';
  layer.replaceChildren();if(!z||!chosen)return;
  ctx.save();
  const stroke=(a,b,c,width=1,dash=[])=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.setLineDash(dash);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([]);};
  const green='#006958',ink='#203f54',amber='#ad5406';
  const next=trial?.next||z,newSides=sides(next),selected=newSides[sel];
  const pts=segment(next,selected).map(at);
  if(trial?.changed){
   const [a,b]=segment(z,chosen).map(at);
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(pts[1].x,pts[1].y);ctx.lineTo(pts[0].x,pts[0].y);ctx.closePath();
   ctx.fillStyle=trial.value>chosen.value?'#009f7c2c':'#f991422e';ctx.fill();
   stroke(a,b,amber,2,[6,4]);stroke(a,pts[0],green,1.4);stroke(b,pts[1],green,1.4);
  }
  for(const e of edges)stroke(at(e.a),at(e.b),'#3a5368',1,[5,5]);
  const used=[];
  for(const e of [selected,...newSides.filter(e=>e.i!==sel)]){
   if(e.locked)continue;
   const is=e.i===sel,[a,b]=segment(next,e).map(at),mid=add(a,delta(b,a),.5),v=e.n;
   stroke(a,b,is?green:'#436e7c',is?3:1.2);
   if(picking)continue;
   if(!is&&(len(a,b)<35||edges.length>12))continue;
   const point=add(mid,v,e.horizontal?30:68),x=Math.max(56,Math.min(w-56,point.x)),y=Math.max(24,Math.min(h-24,point.y));
   if(mid.x<-2||mid.x>w+2||mid.y<-2||mid.y>h+2||used.some(p=>Math.abs(p.x-x)<114&&Math.abs(p.y-y)<48))continue;
   used.push({x,y});stroke(mid,{x,y},is?green:'#7293a0',1.25);
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(mid.x,mid.y,is?5:3.5,0,Math.PI*2);ctx.fill();ctx.lineWidth=2;ctx.stroke();
   const btt=document.createElement('button');btt.type='button';btt.style.left=x+'px';btt.style.top=y+'px';
   btt.dataset.side=e.i;btt.dataset.dir=e.dir;btt.setAttribute('aria-pressed',String(is));
   btt.innerHTML='<small>'+e.name+'</small><b>'+cm(e.value)+' cm</b>';
   btt.onclick=ev=>{if(ev.detail===0){choose(e.i);focusValue();}};layer.append(btt);
  }
  function paintRow(l,hot){
   const body=PrefabGable.beamBody(l),scale=len(at({x:0,y:0}),at({x:1,y:0}));
   const c=hot?amber:ink,side=Math.max(7,l.side*.1*scale);
   for(const part of body?.parts||[{p:l,q:{x:l.x2,y:l.y2}}]){
    const start=at(part.p),end=at(part.q);
    stroke(start,end,c,l.beam?Math.max(3,l.w*.1*scale):1,l.beam?[]:[5,4]);
    if(l.beam)stroke(start,end,'#ffffff96',1);
   }
   for(const pt of centers(l)){
    const a=at(pt);ctx.fillStyle='#fff';ctx.fillRect(a.x-side/2,a.y-side/2,side,side);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.strokeRect(a.x-side/2,a.y-side/2,side,side);
   }
  }
  for(const roof of G.roofs){
   const show=roof===z?next:roof;
   for(const r of PrefabGable.returns(show,trial?.list||lines())){
    stroke(at(r.a),at(r.b),green,Math.max(3,len(at({x:0,y:0}),at({x:10,y:0}))));
   }
  }
  (trial?.list||lines()).forEach((l,i)=>{if(!editing||i!==index)paintRow(l,false);});
  if(editing)paintRow(editing,true);
  if(isFree()){if(picking)guide(ctx,at,w,h);ctx.restore();return;}
  const distance=editing?rowInfo(editing,chosen).offset:selected.value;
  const a=at(add(chosen.a,chosen.t,chosen.L*.24)),b=at(add(add(chosen.a,chosen.t,chosen.L*.24),chosen.n,distance));
  if(len(a,b)>40){
   const c=editing?amber:green;
   stroke(a,b,c,1.4);for(const p of [a,b])stroke(add(p,chosen.t,-6),add(p,chosen.t,6),c,1.6);
   const m=add(a,delta(b,a),.5),txt=cm(distance)+' cm';
   ctx.translate(m.x,m.y);if(chosen.horizontal)ctx.rotate(-Math.PI/2);
   ctx.font='600 12px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   if(ctx.measureText(txt).width+12<len(a,b)){const w=ctx.measureText(txt).width+10;ctx.fillStyle='white';ctx.fillRect(-w/2,-9,w,18);ctx.fillStyle=c;ctx.fillText(txt,0,0);}
  }
  ctx.restore();
 }
 function hit(p,a,b){
  const t=delta(b,a),u=Math.max(0,Math.min(1,dot(delta(p,a),t)/(dot(t,t)||1)));
  return len(p,add(a,t,u));
 }
 stage.addEventListener('pointerdown',e=>{
  if(!active()||!chosen||e.button!==0||drag)return;
  if(dock.contains(e.target))return;
  if(picking){e.stopPropagation();e.preventDefault();plot(e);return;}
  const p=R.world(e),tol=len(p,R.world({clientX:e.clientX+8,clientY:e.clientY}));
  const chip=e.target.closest('[data-side]'),z=trial?.next||zone();
  let s=chip?edges[+chip.dataset.side]:null,r=null;
  if(!s){
   const best=sides(z).filter(s=>!s.locked).map(s=>({i:s.i,d:hit(p,...segment(z,s))})).sort((a,b)=>a.d-b.d)[0];
   for(const [l,i] of [...(editing?[[editing,index]]:[]),...lines().map((l,i)=>[l,i])]){
    const d=hit(p,l,{x:l.x2,y:l.y2});
    if(d>Math.max(tol,l.side/20)||d>(best?.d??Infinity)&&l!==editing)continue;
    const match=l.count&&[chosen,...edges].find(x=>!x.locked&&rowInfo(l,x));
    if(!match||isFree()){e.stopPropagation();e.preventDefault();if(l!==editing)openFree(kind(l),i);return;}
    if(match){s=match;r={i,l};break;}
   }
   if(!s&&best?.d<=tol)s=edges[best.i];
  }
  if(!s)return;
  e.stopPropagation();e.preventDefault();
  if(isFree()&&!r){choose(s.i,'size');focusValue();return;}
  if(r){if(r.l!==editing)choose(s.i,'frame',r.i);}
  else if(s.i!==sel||section!=='size'&&!chip)choose(s.i,chip?section:'size');
  const line=section==='frame';
  if(line&&!editing)return;
  clearTimeout(fitTimer);
  drag={p,n:s.n,line,base:line?rowInfo(editing,chosen).offset:trial?.value??chosen.value,id:e.pointerId,moved:false,old:el(line?'offset':'value').value};
  stage.setPointerCapture(e.pointerId);
 },true);
 stage.addEventListener('pointermove',e=>{
  if(active()&&picking&&!e.buttons&&!dock.contains(e.target)){e.stopPropagation();hover=snap(R.world(e),e.shiftKey);R.repaint();return;}
  if(!drag||drag.id!==e.pointerId)return;
  e.stopPropagation();const d=dot(delta(R.world(e),drag.p),drag.n);
  if(Math.abs(d)<.01&&!drag.moved)return;
  drag.moved=true;
  const val=Math.max(0,Math.min(500,Math.round(drag.base+d)));
  el(drag.line?'offset':'value').value=cm(val-(!drag.line&&basis==='diff'?chosen.value:0));preview();
 },true);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const old=drag;drag=null;e.stopPropagation();
  if(name!=='pointerup'){el(old.line?'offset':'value').value=old.old;preview();return;}
  if(old.moved)R.fit();focusValue();
 },true);
 dialog.addEventListener('keydown',e=>{
  if(!active()||e.key!=='Escape'||(!trial?.changed&&!editing&&!drag&&!isFree()))return;
  e.preventDefault();e.stopImmediatePropagation();drag=null;choose(sel,'size');R.fit();
 },true);
 function openReturns(){
  const z=zone(),targets=PrefabGable.plans(z);
  const target=targets.find(t=>t.i===sel&&stamp===z.id)||targets[0];
  if(!target)return;
  SingleStorey.show('roof');
  if(zone()?.id!==z.id)R.select(z.id);
  W.show('edges');refresh(true);
  choose(target.i,'size');
  const input=el('side-beams')?.hidden?el('support'):el('returns');
  if(input){input.focus({preventScroll:true});input.scrollIntoView({block:'nearest'});}
 }
 window.RoofEdgeEditor={active,refresh,task,paint,bounds,openReturns,label:(z,i)=>sides(z)[i]?.name};
 const monitor=new MutationObserver(()=>refresh());
 monitor.observe(document.body,{attributes:true,attributeFilter:['data-single-view']});monitor.observe(dialog,{attributes:true,attributeFilter:['open']});
 refresh();
})();
