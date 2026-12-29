(()=>{
 'use strict';
 const B=BuildingStudio,C=BuildingCore,$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const f=n=>n==null?'—':Number(n).toLocaleString('tr-TR',{maximumFractionDigits:3});
 const button=(id,t,c='')=>'<button type="button" class="'+c+'" data-action="'+id+'">'+esc(t)+'</button>';
 const check=(id,t,v)=>'<label><input id="'+id+'" type="checkbox" '+(v?'checked':'')+'> '+esc(t)+'</label>';
 const field=(id,t,v,wide=false,kind='number')=>'<label class="'+(wide?'wide':'')+'">'+t+'<input type="'+kind+'" '+(kind==='number'?'step="any"':'')+' id="'+id+'" value="'+esc(v)+'"></label>';
 const options=(list,v)=>list.map(([k,t])=>'<option value="'+esc(k)+'" '+(String(k)===String(v)?'selected':'')+'>'+esc(t)+'</option>').join('');
 const select=(id,t,list,v)=>'<label class="wide">'+t+'<select id="'+id+'">'+options(list,v)+'</select></label>';
 const tabs=['Katlar','Ara kat şasesi','Kesit','Malzeme ve imalat','Kontrol'];
 if(window.BuildingStairs)tabs.push('Merdiven');
 const node=(tag,id,parent,html)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;parent.append(e);return e};
 const launch=node('div','buildingLaunch',document.querySelector('.workspace-bar'),'<button class="bldButton" type="button" id="bOpen">Katlar ＋</button><select hidden id="bActive" aria-label="Aktif kat"></select>');
 document.querySelector('.single-views').before(launch);
 const dialog=node('dialog','buildingDialog',document.body,'<header><div><small>PLAN STUDIO / PREFABRİK</small><h2>Kat yönetimi</h2></div><div class="bt">'+button('3d','3D görünüm')+button('close','Kapat ×')+'</div></header><nav></nav><main></main><footer><span id="bmsg" role="status"></span><div class="bt" id="bTools"></div></footer>');
 const main=dialog.querySelector('main');
 const modes=[['all','Tüm bina'],...(window.BuildingAssembly?.modes||[]),['split','Katları ayır'],['frames','Şaseler'],['level','Aktif kat']];
 const tools=node('div','building3D',$('roofDialog').querySelector('.roof-head')||$('roofDialog'),'<select id="bMode" aria-label="3D görünümü" title="Yalnızca 3D görünümü. Çıktı kapsamı ayrıca seçilir.">'+options(modes.map(([id,label])=>[id,'Görünüm · '+label]),'all')+'</select>'+button('manage','Katlar'));
 tools.hidden=true;tools.querySelector('button').classList.add('bldButton');
 const facade=node('button','bFacade',tools,'Cephe');
 facade.className='bldButton';facade.hidden=true;facade.type='button';
 facade.title='Tüm binayı kayıtlı cephe açısından göster';
 facade.onclick=()=>{
  const ext=G.building?.exterior;if(!ext)return;
  $('bMode').value=B.view.mode='all';B.view.selected=null;window.BuildingAssembly?.show('all');
  RoofStudio.setCamera({yaw:ext.yaw,pitch:ext.pitch,projection:'perspective',zoom:1,panX:0,panY:0});
 };
 const intro=document.querySelector('.single-level strong');
 const choices=['Belirlenmedi','Karkaslı','Pres'].map(s=>[s,s]);
 let tab=0,span=0,part=0,page=0,report=null,last='';
 const status=t=>$('bmsg').textContent=t;
 function sync(){
  const b=G.building,i=b?.active||0,l=b?.levels[i];
  const key=JSON.stringify([i,b?.levels.map(l=>[l.name,l.plan?.opt?.h,l.plan?.foundation?.height]),b?.spans.map(a=>[a.deck,a.height]),G.foundation?.height]);
  if(last!==key){
   last=key;$('bActive').hidden=!b;tools.hidden=!b;document.body.classList.toggle('multiUpper',!!i);
   if(b)$('bActive').innerHTML=options(b.levels.map((l,j)=>[j,l.name]),i);
   $('bOpen').textContent=b?'Katlar':'Katlar ＋';
   $('single-plan').textContent=l?.name||'Zemin kat';
   $('single-bill').textContent=b?'Bina metrajı':'Metraj';
   $('single-export').textContent=b?'Kat çıktısı':'Çıktı';
   $('single-plan').closest('.workspace-bar').setAttribute('aria-label',b?'Çok katlı proje':'Proje görünümleri');
   if(!b){B.view.mode='all';B.view.selected=null}
  }
  facade.hidden=!b?.exterior;
  $('bMode').value=B.view.mode;window.BuildingAssembly?.show(B.view.mode);
  const z=(i?b.levels[0].plan.foundation?.height:G.foundation?.height)||0;
  const level=i?b.spans.slice(0,i).reduce((v,a,j)=>v+(+b.levels[j].plan.opt.h)+a.height+a.deck,z):z;
  const text=esc(l?.name||'Zemin kat')+' <small>'+(level?'+'+f(level/100):'±0,00')+' m</small>';
  if(intro.innerHTML!==text)intro.innerHTML=text;
 }
 const old=window.draw;window.draw=function(...args){const v=old.apply(this,args);sync();return v};
 const previous=window.snapPoint;window.snapPoint=function(x,y){return B.snap(previous(x,y),x,y)};
 const run=fn=>{try{fn()}catch(e){if(dialog.open)status(e.message);else Studio.toast(e.message,true);console.error(e)}};
 function show(t=0){
  tab=G.building?t:0;span=Math.max(0,(G.building?.active||1)-1);part=page=0;
  if(!dialog.open)dialog.showModal();paint();
 }
 $('bOpen').onclick=()=>show();tools.querySelector('button').onclick=()=>show();
 $('bActive').onchange=e=>run(()=>{B.activate(+e.target.value);sync()});
 $('bMode').onchange=e=>{B.view.mode=e.target.value;B.view.selected=null;if(window.BuildingAssembly)BuildingAssembly.camera(B.view.mode);else RoofStudio.repaint()};
 $('single-bill').addEventListener('click',e=>{if(G.building){e.stopImmediatePropagation();page=0;show(3)}},true);
 const num=id=>{const el=$(id);if(!el||el.value.trim()===''||!Number.isFinite(+el.value))throw Error('Ölçü alanlarını doldurun.');return +el.value};
 const val=id=>$(id).value.trim();
 function paint(keep=false){
  const pos=keep?main.scrollTop:0,b=B.current(),i=b.active,l=b.levels[i],multi=b.spans.length>0;
  if(!multi)tab=0;
  span=Math.max(0,Math.min(b.spans.length-1,span));report=null;
  dialog.querySelector('nav').innerHTML=tabs.slice(0,multi?tabs.length:1).map((t,j)=>button('tab'+j,t,j===tab?'on':'')).join('')+'<span>'+esc(l.name)+'</span>';
  $('bTools').innerHTML=multi?button('bill','Aktif kat metrajı')+button('xlsx','Bina metrajı · XLSX','go'):button('close','Plana dön');
  status(multi?'İmalat öncesi ölçü, bağlantı ve taşıyıcı kontrolleri gerekir.':'Tek katlı kayıtlar mevcut biçimde açılır.');
  if(tab===0)levels(b,l,i);else if(tab===1)slab(b);else if(tab===2)section(b);else if(tab===5)stairTab(b);else {
   report=B.report(b);if(tab===3)list();else review(b);
  }
  main.scrollTop=pos;
 }
 function levels(b,l,i){
  const z=C.heights(b),multi=b.levels.length>1,top=b.levels.at(-1);
  main.innerHTML='<div class="grid"><div><div class="box"><h3>Kat seçimi</h3>'+b.levels.map((q,j)=>'<button type="button" class="level '+(i===j?'on':'')+'" data-action="edit'+j+'"><span>'+esc(q.name)+'<small>'+q.plan.s.filter(s=>s.tip!=='veranda').length+' duvar hattı · '+q.plan.s.filter(s=>s.tip==='veranda').length+' veranda sınırı · '+q.plan.e.length+' açıklık</small></span><span>+'+f(z[j].base/100)+' m</span></button>').reverse().join('')+'<p>Kotlar zemin betonu üstünden ölçülür.</p></div>'+
   (multi?'<div class="box"><h3>Etkin kat</h3><div class="fields">'+field('bName','Kat adı',l.name,true,'text')+select('bPanel','Pano sistemi',choices,l.panel)+(i?check('bRail','Balkon korkuluğunu şematik göster',l.rail)+'<small class="wide">Plan → Direk ve balkon → Veranda sınırı. Bu kattaki tüm açık yatay ve düşey kenarlara otomatik eklenir. Balkon duvarı olan kenarlar hariçtir. Korkuluk yalnızca sunum içindir.</small>':'')+'</div><div class="bt">'+button('saveName','Kaydet')+button('plan','Katta çiz','go')+'</div></div>':'')+
   (i?'<div class="box"><h3>Çizim altlığı</h3>'+check('bGhost','Alt katı soluk göster',B.view.ghost)+'<br>'+check('bSnap','Başlangıcı alt aksa yakala',B.view.snap)+'</div>':'')+'</div><div>'+
   (b.levels.length<3?'<div class="box"><h3>Üste kat ekle</h3><p>Kaynak kat · '+esc(top.name)+' · '+f(top.plan.opt.h)+' cm. Yeni kat kendi yüksekliği, açıklıkları ve çatısıyla düzenlenir.</p><div class="fields">'+(!multi?select('bGround','Zemin pano sistemi',choices,l.panel):'')+select('bKind','Başlangıç planı',[['shell','Dış duvarlar'],['openings','Dış duvarlar ve açıklıkları'],['all','Tüm planın bağımsız kopyası'],['empty','Boş kat']],'shell')+select('bType','Yeni kat pano sistemi',choices,'Belirlenmedi')+(top.plan.roofs.length?select('bRoof','Mevcut çatı',[['keep','Alt katta bırak'],['move','Yeni kata taşı']],'keep'):'')+'</div><div class="call">Şase 20 cm ve taban 2 cm başlangıç değerleridir. Ara kat ekranında kesite göre düzenleyin.</div>'+button('add','＋ '+b.levels.length+'. katı oluştur','go')+'</div>':'')+
   (multi?'<div class="box"><h3>Montajlar</h3>'+b.spans.map((a,j)=>'<button class="level" data-action="span'+j+'"><span>'+esc(b.levels[j].name)+' → '+esc(b.levels[j+1].name)+'</span><span>'+f(a.height+a.deck)+' cm ›</span></button>').join('')+'<div class="bt">'+button('split','3D’de katları ayır')+button('remove','En üst katı kaldır','warn')+'</div></div>':'')+
   '<div class="box"><h3>Çatı ve sundurma</h3><p>Çatı aracı aktif katı düzenler. Zemin betonu yalnız zeminde bulunur. Katlar aynı aksları kullanır. Manuel sevk ekleri yeni kata kopyalanmaz.</p></div></div></div>';
 }
 const rectFields=(p,r)=>field(p+'x','Sol akstan · cm',PlanOffset.show('x',r.x))+field(p+'y','Üst akstan · cm',PlanOffset.show('y',r.y))+field(p+'w','En · cm',r.w)+field(p+'h','Derinlik · cm',r.h);
 const readRect=p=>Object.fromEntries(['x','y','w','h'].map(k=>[k,PlanOffset.read(k,num(p+k))]));
 const outsideFields={x:'Sol akstan',y:'Üst akstan',width:'Kol eni',landing:'Sahanlık derinliği',balcony:'Balkon boyu',count:'Basamak adedi',tread:'Basamak gidişi',guard:'Korkuluk boyu',start:'İlk kot',apron:'Başlangıç payı'};
 function outsidePanel(a,box,rise){
  const s=a.exteriorStair||{x:box?.x||0,y:(box?.y||0)+(box?.h||0),angle:0,width:120,landing:125.5,balcony:0,count:16,tread:25,guard:110,start:0,apron:0};
  return '<details class="outsidePanel" '+(a.exteriorStair?'open':'')+'><summary>Düz dış merdiven ve sahanlık</summary>'+
   '<p><b>4 direk ve sahanlık çevre karkası · '+OutsideStair.section+'</b><br>Et kalınlığı ve birleşim detayı teyit bekliyor.</p><p>Ölçüler cm. Başlangıç noktası sahanlığın cephe ve balkonla birleştiği köşedir. Balkon boyu sıfırsa ek şase oluşmaz.</p><div class="fields">'+
   select('out-angle','Balkon yönü',[[0,'Sağa'],[90,'Aşağı'],[180,'Sola'],[270,'Yukarı']],s.angle)+
   Object.entries(outsideFields).map(([k,t])=>field('out-'+k,t,['x','y'].includes(k)?PlanOffset.show(k,s[k]):s[k])).join('')+'</div><div class="bt">'+button('saveOutside','Dış merdiveni uygula','go')+
   (a.exteriorStair?button('removeOutside','Kaldır'):'')+'</div><p>Kat farkı '+f(rise)+' cm · Ön yerleşim. Ölçüleri imalattan önce doğrulayın.</p></details>';
 }
 function stairTab(b){
  const a=b.spans[span],z=C.heights(b),rise=z[span].next-z[span].base;
  const m=C.layout(a,b.levels[span+1].plan),r=m.box;
  const cols=['#ff9953','#61bfff','#f6d06e'];
  const outline=(q,color)=>'<rect x="'+q.x+'" y="'+q.y+'" width="'+q.w+'" height="'+q.h+'" fill="'+color+'" stroke="#587887" stroke-width="1.8"/>';
  const pts=a.exteriorStair?OutsideStair.corners({active:0,spans:[a]}):[];
  const ext={...(m.extent||r)};
  for(const p of pts){
   const x=Math.min(ext.x,p.x),y=Math.min(ext.y,p.y);
   Object.assign(ext,{x,y,w:Math.max(ext.x+ext.w,p.x)-x,h:Math.max(ext.y+ext.h,p.y)-y});
  }
  const map=r?'<svg style="max-height:410px" viewBox="'+[ext.x-10,ext.y-10,ext.w+20,ext.h+45].join(' ')+'">'+
   m.parts.flatMap(p=>p.cells.map(c=>outline(c,'#203b4a'))).join('')+
   (a.exteriorStair?OutsideStair.diagram(a.exteriorStair):'')+
   m.holes.map((h,j)=>{
    const base=outline(h,'#101f28');
    if(!h.kit||BuildingStairs.fit(h,rise))return base;
    const u=BuildingStairs.system(h.kit),[x,y]=u.place(h);
    return '<g data-action="rail'+j+'" style="cursor:pointer">'+base+'<g transform="translate('+x+','+y+')">'+u.outlines(false).map(t=>
     '<polygon points="'+t.p.join(' ')+'" fill="'+(t.t?'#789499':t.n<5?cols[0]:cols[1])+'" stroke="#192d39" stroke-width="2"/>'
    ).join('')+'<circle cx="91.125" cy="103.25" r="9" fill="'+cols[2]+'"/></g></g>';
   }).join('')+'</svg>':'';
  main.innerHTML='<div class="grid"><div class="box"><h3>Merdivenler</h3>'+
   select('bSpan','Kat çifti',b.spans.map((p,i)=>[i,b.levels[i].name+' → '+b.levels[i+1].name]),span)+
   outsidePanel(a,r,rise)+'<h3>İç merdiven</h3>'+
   '<p>Kat farkı '+f(rise)+' cm. Şemayı boşluğa göre düzenleyin. Hazır merdiven yalnızca uygun kot ve ölçülerde kullanılabilir.</p>'+
   (a.holes.map((h,j)=>{
    const issue=BuildingStairs.fit(h,rise);
    if(h.stair){
     const v=h.direction?h.direction==='y':h.h>=h.w,r=h.risers||2*Math.ceil(rise/36);
     return '<h3>'+esc(h.name)+' · U merdiven şeması</h3><p>Kat farkı '+f(rise)+' cm · '+r+' rıht × '+f(rise/r)+' cm. İmalat ve sevk dışı.</p>'+
      button('stDir'+j,v?'Dikey ↕':'Yatay ↔')+' '+button('stSide'+j,h.turnSide==='right'?'İkinci koldan başla':'İlk koldan başla')+
      '<p>Başlangıç '+(v?(h.turnSide==='right'?'sağ altta':'sol altta'):(h.turnSide==='right'?'sağ altta':'sağ üstte'))+'</p>'+button('stLess'+j,'− 2 rıht')+' '+button('stMore'+j,'+ 2 rıht')+' '+button('stOff'+j,'Şemayı kaldır');
    }
    return '<h3 style="margin:16px 0 6px">'+esc(h.name)+' · '+f(h.w)+' × '+f(h.h)+' cm</h3>'+
     (!h.kit?button('stOn'+j,'Şematik U merdiven'):'')+(issue?'<p>'+esc(issue)+'</p>':'<p>'+(h.kit?'Alt kol '+(h.kit.s?'sağda':'solda')+' · '+BuildingStairs.system(h.kit).saveKit().lines.filter(q=>q.enabled).length+' etkin hat':'Ölçü sığıyor. Duvar yüzlerini ve baş yüksekliğini kontrol edin.')+'</p>'+button('rail'+j,h.kit?'Korkuluğu düzenle':'Merdiven yerleştir','go'))+
     (h.kit?' '+button('unlink'+j,'Yalnız merdiveni kaldır'):'')+'<div style="height:9px;border-bottom:1px solid #334e59"></div>';
   }).join('')||'<p>İç merdiven için döşeme boşluğu gereklidir. Dış merdiven boşluk açmaz.</p>')+
   button('tab1','Şase ve boşluklar')+'</div><div class="box"><h3>Şase üzerinde konum</h3>'+map+
   (a.exteriorStair?'<p>Dış merdiven · '+a.exteriorStair.count+' basamak · '+f(a.exteriorStair.width)+' cm en · '+f(a.exteriorStair.tread*a.exteriorStair.count)+' cm gidiş</p>':'')+
   '<p><b style="color:#ff9953">Alt kol</b> · Sekiz dönüş basamağı · <b style="color:#61bfff">Üst kol</b> · <b style="color:#f6d06e">Ortak dikme</b></p>'+
   '<p>Bu örnek tip yalnız 302 cm kat farkı içindir. Sol başlangıç sağ duvar yüzüne, sağ başlangıç sol duvar yüzüne hizalanır. Büyük boşlukların kalan kenarları ayrıca çözülmelidir.</p>'+
   '<p>İmalat taslağı. Üst boşluk, baş yüksekliği, rıhtlar, profiller ve ankrajlar teyit edilmeden sevke girmez.</p>'+button('tab3','Malzeme ve imalat')+'</div></div>';
 }
 function openRail(b,n,change){
  const h=b.spans[span].holes[n],z=C.heights(b)[span],issue=BuildingStairs.fit(h,z.next-z.base);
  if(issue)throw Error(issue);
  const shell=document.createElement('dialog'),frame=document.createElement('iframe');
  shell.id='stairDialog';shell.style.cssText='padding:0;width:98vw;height:96dvh;max-height:96dvh;max-width:98vw;border:0;border-radius:12px;background:white';
  frame.title='Çelik merdiven ve korkuluk';frame.style.cssText='width:100%;height:100%;border:0;display:block';
  const kit=h.kit||BuildingStairs.empty();
  function receive(e){
   if(!shell.open||e.source!==frame.contentWindow)return;
   if(e.data?.action==='stair-close')shell.close();
   if(e.data?.action!=='stair-save')return;
   run(()=>{
    const clean=BuildingStairs.system(e.data.kit).saveKit();
    change((t,a)=>{
     const q=a.holes[n];
     if(JSON.stringify(q)!==JSON.stringify(h))throw Error('Boşluk değişti. Tekrar açın.');
     q.kit=clean;delete q.stair;
     a.confirmed=false;
    });
    shell.close();status('Merdiven projeye uygulandı. Dosyaya aktarmak için proje kaydını alın.');
   });
  }
  shell.onclose=()=>{window.removeEventListener('message',receive);shell.remove()};
  frame.onload=()=>frame.contentWindow.postMessage({action:'stair-init',kit},'*');
  window.addEventListener('message',receive);
  frame.srcdoc=window.linkedStudio.stair;shell.append(frame);document.body.append(shell);shell.showModal();
 }


 function slab(b){
  const a=b.spans[span],m=C.layout(a,b.levels[span+1].plan),r=m.box||{x:0,y:0,w:0,h:0};
  const warnings=C.supports(b,span,m),p=m.parts[part]||m.parts[0];part=Math.max(0,m.parts.indexOf(p));
  const rect=(r,color,stroke)=>'<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="1.5"/>';
  const svg='<svg viewBox="'+[(m.extent||r).x-15,(m.extent||r).y-15,(m.extent||r).w+30,(m.extent||r).h+30].join(' ')+'" style="max-height:330px" aria-label="Şase yerleşimi">'+rect(r,'#1a2935','#638399')+m.parts.map((s,k)=>'<g data-part="'+k+'">'+s.cells.map(t=>rect(t,s.invalid?'#a13b37':s===p?'#78d5b6':s.step?'#295778':'#28404f','#91b3c6')).join('')+'<text x="'+(s.cells[0].x+s.cells[0].w/2)+'" y="'+(s.cells[0].y+s.cells[0].h/2)+'" font-size="'+Math.min(s.cells[0].w*.44,r.w/41)+'" fill="'+(s===p?'#14332b':'#deeff5')+'" text-anchor="middle">'+s.id+'</text></g>').join('')+m.holes.map(h=>rect(h,'#643e2b','#fcb866')).join('')+warnings.map(q=>'<path stroke="#ffb552" stroke-width="4" fill="none" stroke-dasharray="10 6" d="M'+q.points.map(t=>t.x+' '+t.y).join('L')+'"/>').join('')+'</svg>';
  main.innerHTML='<div class="grid"><div class="box"><h3>Montaj ve kesit</h3><div class="fields">'+
    select('bSpan','Kat çifti',b.spans.map((a,j)=>[j,b.levels[j].name+' → '+b.levels[j+1].name]),span)+select('bDir','Şase doğrultusu',[['y','Düşey'],['x','Yatay']],a.dir)+field('bH','Şase · cm',a.height)+select('bBoard','Şase üstü zemin',[[ 'betopan','Betopan · 16 mm'],['fibercement','Fibercement · 16 mm']],a.deckMaterial||'betopan')+(a.deck!==1.6?'<small class="wide">Kayıtlı taban '+f(a.deck*10)+' mm. Montajı uygula ile 16 mm yapılır. Kat kotunu ve merdiveni kontrol edin.</small>':'')+field('bPitch','Tam modül · cm',a.pitch)+field('bStock','Stok eni · cm',a.stock)+check('bWool','Ara kat taş yünü',a.insulation>0)+'<label id="bWoolSize" '+(a.insulation>0?'':'hidden')+'>Kalınlık · cm<input type="number" min="0.1" step="any" id="bIns" value="'+(a.insulation||'')+'">Birim fiyat · TL/m²<input id="bWoolRate" type="number" min="0" step="any" placeholder="Fiyat bekliyor" value="'+(a.woolRate??'')+'"></label><small class="wide">İsteğe bağlı. Açık balkon hariç '+f(m.internalArea||0)+' m². Seçimi Montajı uygula ile kaydedin.</small>'+field('bWidths','Özel enler · cm, boşlukla ayır',a.widths.join(' '),true,'text')+'</div>'+
    check('bManual','Özel döşeme sınırı',!!a.box)+'<p>Otomatik sınır üst katın dış dikdörtgenidir. Balkon ve girintileri kontrol edin.</p><div class="fields">'+rectFields('br',r)+'</div>'+check('bConfirm','Sınır, kesit ve mesnetler teyit edildi',a.confirmed)+'<div class="bt" style="margin-top:12px">'+(window.BuildingAssembly?(!a.box&&!a.holes.length&&!a.cuts.length&&!a.widths.length&&!a.confirmed?button('outline','Üst kat izini al'):'')+button('distribute','Boşluklara göre enleri öner'):'')+button('cfg','Montajı uygula','go')+'</div></div>'+
    '<div><div class="box"><div class="brow"><span class="meter">'+m.parts.length+' şase · '+f(m.area)+' m²</span>'+button('frame3d','Şaseleri 3D gör')+'</div>'+svg+'<p>Yeşil seçim · Turuncu boşluk · Kesikli çizgi üst duvar kontrolü</p>'+m.issues.map(v=>'<div class="call">'+esc(v)+'</div>').join('')+
    (p?'<div class="fields">'+select('bPart','Parça · yerleşim',m.parts.map((q,k)=>[k,q.id+' · '+q.name+' · '+f(q.w)+' × '+f(q.h)+' cm']),part)+field('bw','İmalat eni · mm',p.shopWidthMm??'')+field('bh','İmalat boyu · mm',p.shopLengthMm??'')+field('bDetail','İmalat notu / kademe detayı',p.cut?.note||'',true,'text')+'</div><div class="bt">'+button('cut','Kesim ölçüsünü kaydet')+button('clear','Ölçüyü sil')+'<small>'+(p.shopWidthMm?'İmalat eni '+f(p.shopWidthMm/10)+' cm':p.stock?'Stok adayı '+f(p.stock)+' mm':'Özel kesit')+(p.shopLengthMm?' · İmalat boyu '+f(p.shopLengthMm/10)+' cm':' · Boy teyit bekliyor')+'</small></div><p>Yerleşim içinde X, Y, en, boy · cm</p><p>'+p.profile.map(c=>c.map(f).join(' / ')).join(' · ')+'</p>':'')+'</div>'+
    '<div class="box"><h3>Merdiven ve girintiler</h3><p>Sol üst köşeden sağa X, aşağı Y. Döşeme sınırına göre cm.</p>'+a.holes.map((o,k)=>'<div class="brow"><span>'+esc(o.name)+' · '+f(o.x)+' / '+f(o.y)+' · '+f(o.w)+' × '+f(o.h)+'</span>'+(window.BuildingStairs?button('tab5','Merdiven'):'')+button('del'+k,'Kaldır')+'</div>').join('')+'<div class="fields">'+field('bHole','Boşluk adı','Merdiven',true,'text')+rectFields('bo',{x:PlanOffset.from('x'),y:PlanOffset.from('y'),w:'',h:''})+check('bStair','Şematik merdiven göster',false)+'</div>'+button('hole','＋ Boşluk aç')+'</div></div></div>';
 }
 function section(b){
  const boxes=b.levels.map(l=>C.bounds(l.plan)).filter(Boolean),zs=C.heights(b),plans=B.frames(b);
  boxes.push(...plans.map(m=>m.extent).filter(Boolean));
  const x=Math.min(0,...boxes.map(r=>r.x)),end=Math.max(100,...boxes.map(r=>r.x+r.w)),min=Math.min(0,...boxes.map(r=>r.y)),max=Math.max(1,...boxes.map(r=>r.y+r.h));
  main.innerHTML='<div class="box"><div class="brow"><h3>Duvar ve döşeme kesiti · <span id="bY"></span></h3>'+button('split','3D’de ayır')+'</div><input style="width:100%" aria-label="Kesit yeri" type="range" step=".25" id="bSlice" min="'+min+'" max="'+max+'" value="'+((min+max)/2)+'"><div id="bSection"></div><p>Duvar aksları ve şase zarfı · Kotlar beton üstünden. Çatı, doğrama açıklıkları ve bağlantı detayı bu kesitte yer almaz.</p></div>';
  const drawCut=()=>{
   const y=num('bSlice'),k=Math.min(760/(end-x),390/zs.at(-1).top),X=n=>40+(n-x)*k,Z=n=>428-n*k;
   $('bY').textContent='Üstten '+f(y-min)+' cm';
   const rect=(x,w,z,h,c)=>'<rect x="'+X(x)+'" width="'+Math.max(1,w*k)+'" y="'+Z(z+h)+'" height="'+Math.max(1,h*k)+'" fill="'+c+'"/>';
   let out='';
   b.levels.forEach((l,i)=>{
    const z=zs[i],a=b.spans[i],p=l.plan;
    out+='<path stroke="#597284" stroke-dasharray="6 6" d="M20 '+Z(z.base)+'H810"/><text x="815" y="'+(Z(z.base)+4)+'" fill="#c2eade" font-size="15">'+esc(l.name.slice(0,12))+' · '+f(z.base)+' cm</text>';
    for(const s of p.s.filter(s=>s.tip!=='veranda')){
     const [u,v]=[s.n1,s.n2].map(id=>p.n.find(n=>n.id===id));
     if(y<Math.min(u.y,v.y)-s.k/2||y>Math.max(u.y,v.y)+s.k/2)continue;
     const h=Math.abs(u.y-v.y)<.01,tx=h?Math.min(u.x,v.x):u.x+Math.max(0,Math.min(1,(y-u.y)/(v.y-u.y)))*(v.x-u.x)-s.k/2;
     out+=rect(tx,h?Math.abs(u.x-v.x):s.k,z.base,z.top-z.base,h?'#335364':'#aed2e5');
    }
    if(a)for(const q of plans[i].parts)for(const r of q.cells)if(y>=r.y&&y<r.y+r.h)out+=rect(r.x,r.w,z.top,a.height,'#64c6ac')+(a.insulation&&y>=plans[i].box.y&&y<plans[i].box.y+plans[i].box.h?rect(Math.max(r.x,plans[i].box.x),Math.min(r.x+r.w,plans[i].box.x+plans[i].box.w)-Math.max(r.x,plans[i].box.x),z.top+(a.height-a.insulation)/2,a.insulation,'#b2af55'):'')+(a.deck?rect(r.x,r.w,z.top+a.height,a.deck,'#edb673'):'');
   });
   $('bSection').innerHTML='<svg viewBox="0 0 1045 459">'+out+'</svg>';
  };$('bSlice').oninput=drawCut;drawCut();
 }
 function list(){
  const pages=B.book(report),q=pages[page],rows=q.table.slice(4);
  main.innerHTML='<div class="brow"><div class="bt">'+pages.map((p,j)=>button('pg'+j,p.title,page===j?'on':'')).join('')+'</div><input id="bSearch" placeholder="Malzeme veya kat ara" aria-label="Satır ara"></div><p>“—” ölçüsü veya sevki kesinleşmeyen alanı gösterir. Yedek sevke dahildir. Stok paketleri kat bazında hesaplanır. Kısmi maliyet yalnız hesaplanabilen satırları içerir.</p><div class="scroll"><table><thead><tr>'+q.table[3].map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody></tbody></table></div>';
  const filter=()=>{const s=val('bSearch').toLocaleLowerCase('tr');
   main.querySelector('tbody').innerHTML=rows.filter(r=>r.join(' ').toLocaleLowerCase('tr').includes(s)).map(r=>'<tr>'+r.map((v,j)=>'<td class="'+(page<2&&j===7&&v===''?'pending':'')+'">'+(typeof v==='number'?f(v):esc(v||'—'))+'</td>').join('')+'</tr>').join('')};
  $('bSearch').oninput=filter;filter();status(report.issues.length+' kontrol · Sevk öncesi teyit gerekli.');
 }
 function review(b){
  const refs=report.connections;
  main.innerHTML='<div class="grid"><div class="box"><h3>Katlar arası direk</h3><p>Yalnız aynı aksta, aynı türde direkler gösterilir. Tek parça olduğu teyit edilenleri birleştirin.</p>'+(refs.length?'<div class="fields">'+select('bRef','Başlangıç ve bitiş',refs.map((q,k)=>[k,b.levels[q.a].name+' → '+b.levels[q.b].name+' · '+q.tag]),0)+field('bMm','Tek parça net boy · mm','',true)+'</div>'+button('link','Tek parça say'):'<p>Eşleşen direk yok.</p>')+b.posts.map((r,k)=>'<div class="call">'+esc(r.key)+' · '+f(r.mm)+' mm '+button('unlink'+k,'Ayır')+'</div>').join('')+'</div><div class="box"><h3>'+report.issues.length+' inceleme</h3><div class="scroll"><table><tbody>'+report.issues.map(t=>'<tr><td>'+esc(t.where)+'</td><td>'+esc(t.msg)+'</td><td>'+esc(t.id)+'</td></tr>').join('')+'</tbody></table></div></div></div>';
 }
 function excel(){
  const d=report||B.report(),data=LoadingXlsx.create([],{},B.book(d));
  const url=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');
  a.href=url;a.download=Studio.state().projectName+' - Bina kontrolü.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function act(key){
  const n=Number(key.match(/[0-9]+$/)?.[0]),b=B.current(),i=b.active;
  const change=fn=>{B.transaction(t=>fn(t,t.spans[span]));paint(true)};
  if(key==='saveOutside'||key==='removeOutside'){
   change((t,a)=>{
    if(key==='removeOutside')a.exteriorStair=null;
    else{
     const s=Object.fromEntries(['angle',...Object.keys(outsideFields)].map(k=>[k,PlanOffset.read(k,num('out-'+k))]));
     if(!OutsideStair.valid(s)||s.start>=C.heights(t)[span].next-C.heights(t)[span].base)throw Error('Dış merdiven ölçülerini kontrol edin.');
     a.exteriorStair=s;
     const m=C.layout(a,t.levels[span+1].plan);
     if(s.balcony&&!m.parts.some(p=>p.balcony))throw Error('Şase doğrultusu ve sahanlık konumu cepheyle uyuşmuyor.');
    }
    a.confirmed=false;delete a.approval;
   });Studio.fit();return;
  }
  if(key==='close'||key==='plan'){dialog.close();if(key==='plan')SingleStorey.show('plan');return}
  if(key.startsWith('tab')){tab=n;page=part=0;paint();return}
  if(key.startsWith('pg')){page=n;list();return}
  if(key.startsWith('edit')){B.activate(n);paint();return}
  if(key.startsWith('span')){span=n;part=0;tab=1;paint();return}
  if(['3d','split','frame3d'].includes(key)){
   dialog.close();B.view.mode=key==='split'?'split':key==='frame3d'?'frames':'all';B.view.selected=key==='frame3d'?span+'-Ş'+String(part+1).padStart(2,'0'):null;
   sync();SingleStorey.show('model');RoofStudio.fit();if(window.BuildingAssembly?.accepts(B.view.mode))BuildingAssembly.camera(B.view.mode);return;
  }
  if(key==='bill'){dialog.close();SingleStorey.show('bill');return}
  if(key==='xlsx')return excel();
  if(key==='remove'){
   if(!confirm(b.levels.at(-1).name+' ve altındaki şase kaldırılacak. Bu kattaki çatı da kaldırılır. Devam edilsin mi?'))return;
   change(t=>C.removeTop(t));return;
  }
  if(key==='add'){change(t=>{if($('bGround'))t.levels[0].panel=val('bGround');C.add(t,{kind:val('bKind'),panel:val('bType'),roof:$('bRoof')?val('bRoof'):'keep'})});return}
  if(key==='saveName'){change(t=>Object.assign(t.levels[i],{name:val('bName'),panel:val('bPanel'),rail:!!$('bRail')?.checked}));return}
  if(key==='outline'){
   change((t,a)=>{t.spans[span]=BuildingAssembly.footprint(t.levels[span+1].plan,a)});
   status('Kapalı alan ve duvar izi alındı. Balkon, merdiven ve girintileri kontrol edin. Plan değişirse sınırı güncelleyin.');return;
  }
  if(key==='distribute'){
   const b=B.current(),a=b.spans[span],box=$('bManual').checked?readRect('br'):C.bounds(b.levels[span+1].plan);
   $('bWidths').value=BuildingAssembly.widths({...a,dir:val('bDir'),box,stock:num('bStock')}).join(' ');
   $('bPitch').value=num('bStock');$('bConfirm').checked=false;
   status('Öneri hazır. Özel ölçüleri kontrol edin. Kaydetmek için Montajı uygula düğmesine basın.');return;
  }
  if(key==='cfg'){change((t,a)=>{
   delete a.approval;Object.assign(a,{dir:val('bDir'),pitch:num('bPitch'),stock:num('bStock'),deck:1.6,deckMaterial:val('bBoard'),height:num('bH'),insulation:$('bWool').checked?num('bIns'):0,box:$('bManual').checked?readRect('br'):null,
    widths:val('bWidths')?val('bWidths').split(/\s+/).map(x=>Number(x.replace(',','.'))):[],confirmed:$('bConfirm').checked});
   if(a.insulation>0&&val('bWoolRate'))a.woolRate=num('bWoolRate');else delete a.woolRate;
   if($('bWool').checked&&(!(a.insulation>0)||a.insulation>a.height))throw Error('Taş yünü kalınlığı sıfırdan büyük olmalı ve şase yüksekliğini geçmemeli.');
   if(a.exteriorStair?.balcony&&!C.layout(a,t.levels[span+1].plan).balcony)throw Error('Balkon şasesi için yönü ve sahanlığın cephe üzerindeki konumunu kontrol edin.');
   if(a.height<1||a.pitch<30||a.widths.some(x=>!(x>0)))throw Error('Geçersiz kesit veya yerleşim.');
  });return}
  if(key==='hole'){change((t,a)=>{const h={...readRect('bo'),stair:$('bStair').checked,name:val('bHole')||'Boşluk'},box=a.box||C.bounds(t.levels[span+1].plan);
   if(!box||h.x<0||h.y<0||h.x+h.w>box.w||h.y+h.h>box.h)throw Error('Boşluk döşeme içinde kalmalı.');
   a.holes.push(h);a.confirmed=false});return}
  if(/^st(Dir|Side|Less|More|On|Off)\d+$/.test(key)){
   change((t,a)=>{
    const h=a.holes[n];if(!h||h.kit)return;
    const v=h.direction?h.direction==='y':h.h>=h.w;
    if(key.startsWith('stOn'))h.stair=true;
    if(key.startsWith('stOff'))h.stair=false;
    if(key.startsWith('stDir'))h.direction=v?'x':'y';
    if(key.startsWith('stSide'))h.turnSide=h.turnSide==='right'?'left':'right';
    if(/^st(Less|More)/.test(key)){
     const z=C.heights(t),count=h.risers||2*Math.ceil((z[span+1].base-z[span].base)/36);
     h.risers=Math.max(10,Math.min(32,count+(key.startsWith('stMore')?2:-2)));
    }
    a.confirmed=false
   });return
  }
  if(key.startsWith('rail')){openRail(b,n,change);return}
  if(key.startsWith('unlink')){change((t,a)=>{delete a.holes[n].kit;a.confirmed=false});return}
  if(key.startsWith('del')){change((t,a)=>{a.holes.splice(n,1);a.confirmed=false});return}
  if(key==='cut'||key==='clear'){change((t,a)=>{
   const m=C.layout(a,t.levels[span+1].plan),p=m.parts[part];a.cuts=a.cuts.filter(o=>o.key!==p.key&&m.parts.some(q=>q.key===o.key));
   if(key==='cut'){
    if(p.invalid||num('bw')>p.w*10||num('bh')>p.h*10||p.step&&!val('bDetail'))throw Error('Ölçü sınırlarını ve kademeli parça notunu kontrol edin.');
    a.cuts.push({key:p.key,w:num('bw'),h:num('bh'),note:val('bDetail')});
   }
  });return}
  if(key==='link'){
   const q=report.connections[num('bRef')];if(!q)return;
   change(t=>{if(t.posts.some(k=>q.key===k.key&&q.a<=k.b&&q.b>=k.a))throw Error('Bu direk daha önce bağlanmış.');
    t.posts.push({key:q.key,a:q.a,b:q.b,mm:num('bMm'),approval:C.signature(t,q.a,q.b)})});return
  }
  if(key.startsWith('unlink'))change(t=>t.posts.splice(n,1));
 }
 dialog.addEventListener('click',e=>run(()=>{
  const el=e.target.closest('[data-action],[data-part]');if(!el)return;
  if(el.dataset.part!=null){part=+el.dataset.part;paint(true)}else act(el.dataset.action);
 }));
 dialog.addEventListener('change',e=>run(()=>{
   if(e.target.id==='bWool'){$('bWoolSize').hidden=!e.target.checked;if(e.target.checked)$('bIns').focus()}
  if(e.target.id==='bSpan'){span=+e.target.value;part=0;paint()}
  if(e.target.id==='bPart'){part=+e.target.value;paint(true)}
  if(e.target.id==='bGhost'||e.target.id==='bSnap'){B.view.ghost=$('bGhost').checked;B.view.snap=$('bSnap').checked;draw()}
 }));
 B.openRailSetting=(levelId)=>{
   show(0);
   const i=G.building?.levels?.findIndex(l=>l.id===levelId);
   if(i>0&&G.building.active!==i)dialog.querySelector('[data-action="edit'+i+'"]')?.click();
   const rail=$('bRail');
   if(rail){rail.scrollIntoView({block:'center'});rail.focus();status('Balkon korkuluğu · Bu katın uygun kenarları. Yalnızca sunum için.');}
   else status('Korkuluk için önce üst katı seçin. Üst kat yoksa kat ekleyin. Bu ayar yalnızca sunum içindir.');
  };
  B.open=show;B.excel=excel;sync();window.addEventListener('load',sync);
})();
