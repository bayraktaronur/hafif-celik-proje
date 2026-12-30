/* Inspect the live project. No quantities or approval flags are written to the drawing. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),D=DeskGeometry,fmt=PSMeasure.fmt;
 const dialog=document.createElement('dialog');dialog.id='psReviewDialog';dialog.className='ps-box';
 dialog.innerHTML='<header><b>Üretim</b><button id="psRows">Malzeme listesi</button><button id="psIssues">İmalat kontrolü</button><button id="psCoords">Noktalar</button><button id="psReturn">Çizime dön ×</button></header>'+
  '<div class="ps-summary"></div><div class="ps-content"><aside id="psGroups"></aside><main><div class="ps-filter"><input id="psSearch" placeholder="Listede ara" aria-label="Listede ara"><span id="psCount"></span><button id="psCSV">CSV indir</button></div><div id="psList"></div></main><aside id="psExplanation"></aside></div>'+
  '<footer><span>Ön kontrol · Kesim onayı vermez</span><button id="psBill">Ayrıntılı metraj</button><button id="psExport">Çıktı seçenekleri</button></footer>';
 document.body.append(dialog);
 const put=(root,tag,text,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;root.append(el);return el;};
 const btn=(root,text,fn)=>{const el=put(root,'button',text);el.onclick=fn;return el;};
 const value=x=>Number.isFinite(x)?fmt(x):'—';
 function collect(){
  const project=Studio.state(),multi=project.building?.levels?.length>1;
  const levels=multi?BuildingStudio.current().levels.map(l=>({where:l.name,d:l.plan})):[{where:'Aktif kat',d:project}];
  const issues=[],coords=[],rows=[];
  const grouped=new Map();
  const warn=(where,msg,id='',kind='Teyit',row=null)=>{
   const key=JSON.stringify([where,msg,id,kind]);
   if(!grouped.has(key)){
    const entry={where,msg,id,group:kind,rows:[]};
    grouped.set(key,entry);issues.push(entry);
   }
   if(row)grouped.get(key).rows.push(row);
  };
  for(const {where,d} of levels){
   if(d.roofs?.length)warn(where,'Çatı · '+PrefabGable.notice,'','Statik kontrol');
   for(const v of window.AtelierMap?.stale(d)||[]){
    const why=v.key.startsWith('Ürün bağlantısı')?'Ölçü çıktıdan çıkarıldı. Yeni bir ürün seçerek ölçün.':v.key==='Pano veya yüz değişti'?'Sabit ölçüyü kontrol edin.':v.gap==null?'Kaynak bulunamadı.':'Kaynakla fark '+fmt(v.gap)+' cm.';
    warn(where,'Sabit ölçü '+fmt(v.length)+' cm · '+v.side+' ucu · '+v.key+' · '+why+(v.key.startsWith('Ürün bağlantısı')?'':' Yeniden ölçün.'),v.id,'Ölçü');
   }
   for(const p of d.n)coords.push({where,group:where,id:p.id,x:p.x,y:p.y,left:PlanOffset.show('x',p.x,d.n),top:PlanOffset.show('y',p.y,d.n)});
   for(const i of D.check(d.n,d.s))warn(where,i.msg,i.id,'Geometri');
   for(const i of PlanProject.analyze(d))warn(where,i.message,i.id,i.level==='error'?'Geometri':'Plan');
   if(d.roofs?.some(r=>r.compound)){
    const t=d.roofs.find(r=>r.compound)?.compound.t;
    const ext=CompoundGable.verandaExtension(t);
    if(ext)warn(where,'Veranda üst profilinin yatay uzantısı '+value(ext.tail)+' cm. İmalat paftasından teyit edin.',ext.centre?'Orta veranda':'Sağ alın','Ölçü');
    else if(!t||t.layout!==3)warn(where,'Veranda üst profili uç noktaları doğrulanamadı. Makas yerleşimini kontrol edin.','Veranda','Geometri');
    if(!multi&&!CompoundGable.valid(G))warn(where,'Çatı ve duvar sınırları uyuşmuyor. Çatıyı tekrar inceleyin.','','Geometri');
   }
   if(!d.roofs?.length&&!multi)warn(where,'Çatı henüz çizilmemiş.','','Plan');
   if(d.e?.some(e=>e.tip_==='pencere'||e.tip_==='kapi'))warn(where,'Kapı ve pencere donanımının 3D kesitlerini sipariş ve kesim ölçüsü olarak kullanmayın. Katalog ve imalat reçetesini kontrol edin.','Doğrama','Temsili');
  }
  try{
   if(multi){
    const report=BuildingStudio.report();
    for(const i of report.issues){
     const duplicate=report.rows.some(r=>r.where===i.where&&r.qty==null&&r.size===i.id&&
      (r.name+' · '+r.msg===i.msg||(' · '+r.name+' · '+r.msg).endsWith(' · '+i.msg)));
     if(!duplicate)warn(i.where,i.msg,i.id,'Katlar');
    }
    for(const r of report.rows)rows.push({...r,calculated:r.net,reason:r.msg});
    warn('Ara kat','Ayrılmış görünümdeki boşluklar ve temsili travers dağılımı imalat ölçüsü değildir. Şase ve bağlantı paftalarını kontrol edin.','','Temsili');
   }else{
    const data=LoadingList.calculate();rows.push(...data.rows);
    if(data.orphan?.length)warn('Yükleme','Eşleşmeyen kayıt sayısı '+data.orphan.length+'. Yükleme listesini inceleyin.','','Metraj');
   }
   for(const r of rows){
    if(r.stale||r.qty==null)warn(r.where||r.group,[r.stale?'Düzenlemeyi yeniden kontrol edin.':'',r.qty==null?'Sevk toplamı kesinleşmedi.':'',r.status||r.msg||''].filter(Boolean).join(' '),r.name,'Metraj',r);
    else if(!multi&&r.sources?.some(s=>s.openPanelRule?.check))warn(r.where||r.group,r.warning,r.name+' · '+r.size,'Teyit',r);
    else if(r.warning&&/teyit|bekliyor|doğrula|belirsiz|kontrol edil|eksik|çakış/i.test(r.warning))warn(r.where||r.group,r.warning,r.name,'Teyit',r);
   }
  }catch(e){warn('Metraj','Liste tamamlanamadı. '+e.message,'','Geometri');}
  const priority=['Geometri','Ölçü','Plan','Temsili','Metraj','Katlar','Teyit'];
  issues.sort((a,b)=>priority.indexOf(a.group)-priority.indexOf(b.group));
  return {issues,coords,rows,multi,levels};
 }
 let data,tab,group,shown,marker;
 function clearMark(){marker?.remove();marker=null;$('psBack')?.remove();}
 function locate(points){
  dialog.close();$('single-plan').click();Studio.fit();clearMark();
  marker=document.createElementNS('http://www.w3.org/2000/svg','svg');
  marker.id='psSources';document.body.append(marker);
  const back=btn(document.body,'← Listeye dön',()=>{clearMark();if(data.multi)open(tab);else dialog.showModal();});back.id='psBack';
  const nodes=G.nodes;
  function draw(){
   if(!marker)return;
   if(PSMeasure.current()!=='plan'||nodes!==G.nodes){clearMark();return;}
   const r=$('cv').getBoundingClientRect();
   Object.assign(marker.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   const html=points.map((p,i)=>{const a=toCv(p.x,p.y);return '<circle cx="'+a.x+'" cy="'+a.y+'" r="7" stroke="#fff" stroke-width="2" fill="#ab3816" fill-opacity=".83"/><text x="'+(a.x+7)+'" y="'+(a.y-7)+'">'+(i+1)+'</text>';}).join('');
   if(marker.dataset.signature!==html){marker.innerHTML=html;marker.dataset.signature=html;}
   requestAnimationFrame(draw);
  }
  draw();
 }
 document.addEventListener('pointerdown',e=>{if(marker&&!e.target.closest('#psBack'))clearMark();},true);
 window.addEventListener('keydown',e=>{
  if(dialog.open){if(e.key==='Enter'&&e.target.matches('tr'))e.target.click();if(e.key==='Escape'){e.preventDefault();dialog.close();}e.stopImmediatePropagation();}
  if(marker)clearMark();
 },true);
 function explain(r){
  const a=$('psExplanation');a.replaceChildren();a.scrollTop=0;
  if(!r){put(a,'p','Seçili grupta kayıt yok.');return;}
  put(a,'h3',r.where||r.group);put(a,'h2',r.name||r.id||r.group);
  if(tab==='issues'){
   put(a,'p',r.msg,'ps-warn');
   if(r.rows.length)put(a,'p',r.rows.length+' malzeme satırı');
   for(const item of r.rows)btn(a,item.size||'Hesabı gör',()=>selectTab('rows',item));
   if(r.id==='Sağ alın'&&!data.multi)btn(a,'Sağ cepheyi aç',()=>{dialog.close();PlanDesk.camera(1);});
   if(r.group==='Geometri'&&r.id&&!data.multi){
    const w=G.segs.find(w=>w.id===r.id);
    if(w){const pts=[getNode(w.n1),getNode(w.n2)].filter(D.xy);if(pts.length)btn(a,'Duvar uçlarını göster',()=>locate(pts));}
   }
   const node=data.coords.find(n=>n.id===r.id&&n.where===r.where);
   if(node)btn(a,'Noktayı göster',()=>selectTab('coords',node));
   return;
  }
  if(tab==='coords'){
   put(a,'p','Soldan '+value(r.left)+' cm  ·  Üstten '+value(r.top)+' cm');
   put(a,'p','Kat planındaki duvar aks noktası. Sol ve üst akstan ölçülür.');
   const d=data.levels.find(l=>l.where===r.where)?.d;
   for(const s of d?.s||[])if([s.n1,s.n2].includes(r.id)){
    const end=d.n.find(n=>n.id===(s.n1===r.id?s.n2:s.n1));
    put(a,'p',s.id+' → '+end?.id+'   ·   '+value(D.between(r,end)?.plan)+' cm');
   }
   if(D.xy(r))btn(a,'Planda göster',()=>{
    const i=data.levels.findIndex(l=>l.where===r.where);
    dialog.close();if(data.multi&&BuildingStudio.current().active!==i)BuildingStudio.activate(i);
    locate([r]);
   });
   return;
  }
  put(a,'p',r.size);
  for(const [name,n] of [['Hesaplanan',r.calculated],['Yedek',r.spare],['Toplam',r.qty]]){
   const line=put(a,'div',name,'ps-pair');put(line,'b',value(n)+' '+r.unit);
  }
  if(r.status)put(a,'p',r.status);
  if(r.reason&&r.reason!==r.warning)put(a,'p',r.reason);
  if(r.stale||r.warning)put(a,'p',(r.stale?'Kayıt güncel olmayabilir. ':'')+(r.warning||''),'ps-warn');
  const sources=r.sources||[],marks=sources.filter(s=>D.xy(s.point));
  if(marks.length)btn(a,'Planda göster · '+marks.length+' nokta',()=>locate(marks.map(s=>s.point)));
  if(sources.some(s=>s.roofTransfer==='betopan')){
   const s=sources.find(s=>s.roofTransfer==='betopan');
   put(a,'p','Toplam yüzey '+value(s.area)+' m² · '+(s.pieces?.length??'—')+' parça');
   if(PlanDesk.project())btn(a,'Sağ alın ölçülerine dön',()=>{dialog.close();PlanDesk.camera(1);});
  }
  if(r.cutting){const det=put(a,'details','');put(det,'summary','Kesim dağılımı');put(det,'p',r.cutting);}
  if(marks.length||r.ids?.length){
   const det=put(a,'details','');put(det,'summary','Hesaba giren yerler');
   marks.forEach((s,i)=>put(det,'p',(i+1)+' · '+value(s.point.x)+' / '+value(s.point.y)+' cm  '+(s.hRule?.label||s.panelLabel||'')+' '+(s.segIds||[]).join(', ')));
   for(const id of r.ids||[])put(det,'p',id);
  }
 }
 const headers={rows:['Kat / grup','Malzeme','Ölçü','Hesap','Yedek','Toplam','Birim'],issues:['Grup','Yer','Kalem','Kontrol edilecek konu'],coords:['Kat','Aks noktası','Soldan (cm)','Üstten (cm)']};
 const cells=r=>tab==='rows'?[r.where||r.group,r.name,r.size,r.calculated,r.spare,r.qty,r.unit]:tab==='issues'?[r.group,r.where,r.id,r.msg]:[r.where,r.id,r.left,r.top];
 function list(target){
  const query=$('psSearch').value.trim().toLocaleLowerCase('tr');
  shown=data[tab].filter(r=>(!group||group===r.group)&&(!query||cells(r).join(' ').toLocaleLowerCase('tr').includes(query)));
  $('psCount').textContent=shown.length+' satır';
  const host=$('psList');host.replaceChildren();const table=put(host,'table','','ps-table-'+tab),head=put(table,'thead',''),tr=put(head,'tr','');
  headers[tab].forEach(x=>put(tr,'th',x));const tb=put(table,'tbody','');
  for(const r of shown){
   const row=put(tb,'tr','');row.tabIndex=0;
   for(const x of cells(r))put(row,'td',typeof x==='number'?fmt(x):x??'—');
   row.onclick=()=>{tb.querySelector('.on')?.classList.remove('on');row.classList.add('on');explain(r);};

   if(target===r||!target&&shown[0]===r){row.className='on';explain(r);if(target)requestAnimationFrame(()=>row.scrollIntoView({block:'center'}));}
  }
  if(!shown.length)explain(null);
 }
 function selectTab(t,target){
  tab=t;group=target?.group||'';$('psSearch').value='';
  for(const [id,k] of [['psRows','rows'],['psIssues','issues'],['psCoords','coords']])$(id).setAttribute('aria-pressed',String(tab===k));
  const host=$('psGroups');host.replaceChildren();put(host,'h3',tab==='coords'?'Katlar':'Gruplar');
  for(const g of ['',...new Set(data[t].map(r=>r.group).filter(Boolean))]){
   const el=btn(host,g||'Tümü',()=>{group=g;host.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===el)));list();});
   el.setAttribute('aria-pressed',String(g===group));
  }
  list(target);
 }
 function open(t){
  clearMark();PSMeasure.close();data=collect();
  dialog.querySelector('.ps-summary').textContent=(data.issues.some(i=>i.group==='Statik kontrol')?'Çatı · '+PrefabGable.notice+'   ·   ':'')+(data.multi?data.levels.length+' kat':'Aktif kat')+'   ·   '+data.coords.length+' aks noktası   ·   '+data.rows.length+' malzeme satırı   ·   '+data.issues.length+' kontrol kaydı'+(PSMeasure.current()==='foundation'?'   ·   Beton taslağı uygulanmadan listeye geçmez.':'');
  dialog.showModal();
  selectTab(t==='board'?'rows':t,t==='board'?data.rows.find(r=>r.name.includes('Betopan')):null);
 }
 $('psReturn').onclick=()=>dialog.close();
 $('psRows').onclick=()=>selectTab('rows');$('psIssues').onclick=()=>selectTab('issues');$('psCoords').onclick=()=>selectTab('coords');
 $('psSearch').oninput=()=>list();
 $('psBill').onclick=()=>{dialog.close();$('single-bill').click();};
 $('psExport').onclick=()=>{dialog.close();$('single-export').click();};
 $('psCSV').onclick=()=>{
  const safe=x=>'"'+(typeof x==='number'?String(x).replace('.',','):String(x??'').replace(/^\s*[=+@-]/,"'$&")).replaceAll('"','""')+'"';
  const csv=[headers[tab],...shown.map(cells)].map(row=>row.map(safe).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download='plan-studio-'+tab+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 window.DeskReview={open,collect};
})();
