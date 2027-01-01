/* Per-floor offer fields supplement the plan. Never persist derived dimensions, counts or HTML. */
window.CustomerSpecs=(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=v=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2,useGrouping:false});
 const cm=v=>num(v)+' cm',size=(x,y)=>num(x)+' × '+cm(y),uniq=a=>Array.from(new Set(a));
 const fill=['EPS','Taş yünü','Cam yünü','XPS','Poliüretan'],wool=['Mineral Plus cam yünü','Cam yünü','Taş yünü'];
 const limits={outer:40,inner:40,insulation:60,brand:52,scope:240};
 const trim=v=>String(v||'').replace(/\s+/g,' ').trim();
 function validate(d,fail){
  const s=d.opt?.customerSpec;
  if(s===undefined)return;
  if(!s||typeof s!=='object'||Array.isArray(s)||Object.entries(s).some(([k,v])=>!Object.hasOwn(limits,k)||typeof v!=='string'||v.length>limits[k]))
   fail('Sunum için girilen teknik özellikleri kontrol edin.');
 }
 const types={bay:'Çokgen çıkma çatısı',besik:'Beşik çatı',kirma:'Kırma çatı',tek:'Tek eğimli çatı',duz:'Düz çatı',sundurma:'Sundurma'};
 const facade={yok:'Standart',tasonit:'Taşonit',yalipan:'Yalıpan'};
 const colors={beyaz:'Beyaz',antrasit:'Antrasit',altinmese:'Altın meşe'};
 const material=z=>({trapez:'27/200 trapez sac',sandvic:'Sandviç panel',shingle:'Shingle'}[z.material]||
  [...RoofCore.MATERIALS,...(G.roofMaterials||[])].find(m=>m.id===z.material)?.name||'');
 const tone=z=>z.material==='shingle'?RoofCore.shinglePaint(G.paint3D):G.paint3D?.roof;
 function openings(){
  const groups=new Map();
  for(const e of G.elemanlar){
   if(e.service||!['kapi','pencere'].includes(e.tip_))continue;
   const m=Joinery.info(e),sill=PanelProduction.sill(e),outer=!!getSeg(e.segId)?.dis;
   const k=[m.door,outer,m.kind.replace(/-(sol|sag)$/,''),e.en,e.yuk,sill,e.penTip,!!e.guard,PanelProduction.buyer(e),e.production?.kind].join('|');
   if(!groups.has(k))groups.set(k,{m,outer,sill,items:[],key:k});
   groups.get(k).items.push(e);
  }
  return [...groups.values()];
 }
 function description(e){
  const c=Joinery.info(e);
  if(c.door)return c.label.split(' · ')[0];
  if(c.slide)return 'Sürme';
  let cells;try{cells=FiratpenCore.design(e,c.cat).cells}catch{return 'Doğrama ölçüsünü kontrol edin'}
  return [['fixed','sabit'],['tilt-turn','açılır'],['tilt','vasistas']].map(([k,t])=>{
   const n=cells.filter(cell=>cell.opening===k).length;return n?n+' '+t:'';
  }).filter(Boolean).join(' + ');
 }
 function wallSizes(outer){
  return uniq(G.segs.filter(s=>s.tip!=='veranda'&&!!s.dis===outer).map(s=>+s.k)).sort((a,b)=>a-b).map(cm).join(' / ');
 }
 const floorName=()=>G.building?.levels[G.building.active]?.name||'Zemin kat';
 function collect(){
  const o=G.opt,t=isPref()?WallFill.values(o):o.customerSpec||{},pref=isPref(),f=G.foundation,roofs=G.roofs;
  const groups=[],pending=[];
  function requireField(group,key,field,title){pending.push({group,key,field,title})}
  function group(title){const rows=[];groups.push({title,rows});return (label,value,required=false,key='')=>{
   if(!value&&required){
    const [field,text]=label.startsWith('Renk')?['paint','Çatı rengi']:{
     'Pano sistemi':['panelSystem',label],'İç duvar yalıtımı':['innerPick',label],
     'Dış duvar yalıtımı':['outerPick',label],'Çatı şiltesi':['insulationPick','Şilte ürünü']
    }[label];
    requireField(title,key||label,field,text);
   }
   if(value||required)rows.push([label,value||'Seçim bekliyor',...(key?[key]:[])]);
  }}
  const wall=group('Yapı ve duvarlar');
  wall('Yapı sistemi',pref?'Prefabrik':'Hafif çelik');
  wall('Duvar yüksekliği',cm(o.h));
  if(pref)wall('Pano sistemi',PanelProduction.system()==='Belirlenmedi'?'':PanelProduction.system()+' pano',true);
  for(const [title,outer] of [['Dış duvar',true],['İç duvar',false]]){
   const widths=wallSizes(outer);if(!widths)continue;
   wall(title,widths);wall(title+' yalıtımı',pref?WallFill.label(outer?'outer':'inner'):t[outer?'outer':'inner'],true);
  }
  if(pref){
   wall('Tavan',o.ceilingMode==='board'?'Alçıpan · 120 × 250 cm':'Alçıpan · 60 × 120 cm, mini H');
   wall('Cephe',o.woodFacade?'Ahşap desenli Betopan':facade[o.cephe]);
   if(o.hCover&&!o.woodFacade)wall('H kapak lata','Betopan 6 × 2 cm · H ve pencere çevresi');
   if((o.hCover||o.woodFacade)&&AutoBay.windowCount(G))wall('Cumba pencereleri','Sövesiz');
  }
  if(f)wall('Su basmanı',cm(f.height)+' beton');
  const span=G.building?.spans?.[G.building.active];
  if(span){
   wall('Ara kat şasesi',cm(span.height));
   wall('Ara kat levhası',BuildingCore.deckName(span)+' · '+cm(span.deck));
   if(span.insulation)wall('Ara kat taş yünü',cm(span.insulation));
  }
  const roof=group('Çatı ve yalıtım'),peaks=[];
  if(!roofs.length)roof('Çatı','Bu katta çatı çizilmedi.');
  for(const z of roofs){
   const peak=RoofLevelMath.peak(z,RoofCore);
   if(!Number.isFinite(peak))throw Error('Çatı yüksekliği hesaplanamadı. Çatı sınırını kontrol edin.');
   const paint=tone(z);
   const suffix=roofs.length>1?' '+(peaks.length+1):'';
   roof('Çatı'+suffix,(types[z.type]||'Çatı')+' · %'+num(z.pitch)+' eğim');
   roof('Örtü'+suffix,material(z),true);
   roof('Renk'+suffix,paint?[paint.name,paint.code].filter(Boolean).join(' · '):'',true);
   roof((z.type==='besik'||z.type==='kirma'?'Kat tabanı – mahya':'Kat tabanı – tepe')+suffix,cm(peak));
   if(z.compound?.version===2&&z.compound.part===1&&window.CompoundGable?.valid(G)){
     const t=z.compound.t;
     roof('Karga burnu','Yatay '+cm(t.tail)+' · Düşüm '+cm(t.drop));
     roof('Saçak altı · aks / uç',cm(t.level)+' / '+cm(t.edge));
     roof('Ön kiriş altı',cm(CompoundGable.bearing(t,z)-t.beam)+' · Döşemeden');
    }
    peaks.push(peak);
  }
  if(roofs.length){
   const high=Math.max(...peaks);
   if(high>o.h)roof('Duvar üstü – tepe',cm(high-o.h));
   if(f)roof('Beton altı – tepe',cm(high+f.height));
   if(pref)roof('Çatı şiltesi',o.roofBlanketLayers?(t.insulation?cm(o.roofBlanketLayers*10)+' '+t.insulation:''):'Yok',true);
  }
  const windows=group('Pencereler'),list=openings();
  const win=list.filter(g=>!g.m.door),doors=list.filter(g=>g.m.door);
  const count=groups=>groups.reduce((n,g)=>n+g.items.length,0);
  windows('Toplam',count(win)+' adet');
  if(win.length){
   windows('Marka ve seri',t.brand||uniq(win.map(g=>g.m.family)).join(' / '));
   windows('Doğrama',colors[o.windowColor]&&colors[o.windowColor]+' PVC');
   const glass=FiratpenCore.choice;
   windows('Cam',glass.glassMm+' mm çift cam ('+glass.glassBuild+')');
   for(const {items,sill,m,key} of win){
    const e=items[0];
    if(description(e).includes('kontrol edin'))requireField('Pencereler',key,'model'+list.findIndex(g=>g.key===key),'Pencere ölçüsü · '+size(e.en,e.yuk));
    windows(items.length+' adet · '+size(e.en,e.yuk),[description(e),!t.brand&&uniq(win.map(g=>g.m.family)).length>1?m.family:'','Alt kot '+cm(sill),e.guard?'Korkuluklu':'',e.production?.kind].filter(Boolean).join(' · '),false,key);
   }
  }
  const door=group('Kapılar');
  if(!doors.length)door('Toplam','0 adet');
  for(const {items,outer,m,key} of doors){
   const e=items[0],product=description(e);
   door((outer?'Dış':'İç')+' · '+items.length+' adet',size(e.en,e.yuk)+' · '+(!m.cat&&['ic','dis','cift'].includes(m.kind)?'Seçim bekliyor':product)+(PanelProduction.buyer(e)?' · Alıcı temin eder':'')+(e.production?.kind?' · '+e.production.kind:''),false,key);
   if(!m.cat&&['ic','dis','cift'].includes(m.kind))requireField('Kapılar',key,'model'+list.findIndex(g=>g.key===key),product+' modeli · '+size(e.en,e.yuk));
  }
  const entry=[],posts=PlanExport.clientPosts().posts,heights=uniq(BalconyWall.segments().map(s=>s.balcony?.heightCm).filter(Boolean));
  if(posts.length)entry.push(['Direkler',uniq(posts.map(p=>p.x+','+p.y)).length+' adet']);
  if(heights.length)entry.push(['Balkon duvarı',heights.map(cm).join(' / ')]);
  const landings=f?.landings||[],choices=landings.some(l=>l.follow?.kind==='gap')?FoundationAccess.options(f):[];
  for(const [i,l] of landings.entries()){
   const label=landings.length>1?' '+(i+1):'';
   entry.push(['Sahanlık'+label,size(l.width,l.depth)]);
   const n=l.shape?EntryShape.geometry(f,l).N:l.risers;
   if(n)entry.push(['Giriş'+label,n+' rıht × '+cm((f.height-(l.outside||0))/n)]);
   const gap=choices.find(v=>v.follow?.kind==='gap'&&FoundationAccess.equal(v.follow,l.follow));
   if(gap)entry.push(['Geçiş'+label,cm(gap.net)+' direk yüzleri arası · '+cm(gap.clear)+' taban plakaları arası']);
  }
  if(entry.length)groups.push({title:'Direkler ve giriş',rows:entry});
  if(t.scope)groups.push({title:'Teklif kapsamı',rows:[['Açıklama',t.scope]]});
  return {groups,pending,missing:uniq(pending.map(p=>p.title)),peaks,entry,hasEntry:landings.length>0,base:f?.height,level:floorName()};
 }

 // In the existing print dialog, edits are staged together until "Uygula".
 function form(){
  const o=G.opt,s=isPref()?WallFill.values(o):o.customerSpec||{},pref=isPref(),roofs=G.roofs.filter(z=>!z.autoBay&&z.material!=='shingle');
  const escLabel=(label,body)=>'<label>'+esc(label)+body+'</label>';
  const select=(key,title,choices,v)=>escLabel(title,'<select data-field="'+key+'">'+choices.map(option=>{
   const [k,n]=Array.isArray(option)?option:[option,option];
   return '<option value="'+esc(k)+'"'+(String(v)===String(k)?' selected':'')+'>'+esc(n)+'</option>';
  }).join('')+'</select>');
  function suggest(key,title,items,hint){
   const list='ct-'+key;
   if(items.length){
    const custom=!!s[key]&&!items.includes(s[key]);
    const picker=select(key+'Pick',title,[['','Seçim yapın'],...items,['other','Diğer…']],custom?'other':s[key]||'');
    return '<div class="ct-suggest">'+picker+'<input aria-label="'+esc(title)+' · özel ürün" data-field="'+key+'" value="'+esc(s[key])+'" maxlength="'+limits[key]+'" placeholder="Ürün adını yazın" '+(custom?'':'hidden')+'></div>';
   }
   return escLabel(title,'<input data-field="'+key+'" value="'+esc(s[key])+'" placeholder="'+esc(hint||'Seç veya yaz')+'" list="'+list+'" autocomplete="off" maxlength="'+limits[key]+'"><datalist id="'+list+'">'+items.map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist>');
  }
  const section=(title,grid,note='')=>'<fieldset><legend>'+esc(title)+'</legend><div class="ct-grid">'+grid+'</div>'+(note?'<p>'+esc(note)+'</p>':'')+'</fieldset>';
  const thickness=[['Dış',wallSizes(true)],['İç',wallSizes(false)]].filter(a=>a[1]).map(a=>a.join(' ')).join(' · ');
  const heights=uniq([250,280,300,+o.h]).sort((a,b)=>a-b).map(v=>[v,cm(v)]);
   const widthChoices=[6,10,15].map(n=>[n,n+' cm']);
   const input=(k,title,v,min,max)=>escLabel(title,'<input type="number" data-field="'+k+'" min="'+min+'" max="'+max+'" step="any" value="'+esc(v)+'" required>');
   const address=(k,title,v,max)=>escLabel(title,'<input data-sheet="'+k+'" maxlength="'+max+'" value="'+esc(v)+'">');
   const sheet=G.sheetInfo||{},deck=G.clientDeck;
   const nameBox=address('customer','Müşteri',sheet.customer,240)+address('projectNo','Proje no',deck?.code??sheet.projectNo,240)+address('location','Konum',deck?.place??sheet.location,240);
   const changedType=pref?'Prefabrik':'Hafif çelik';
   let html=section('Proje bilgileri',nameBox,'Yapı sistemi · '+changedType+'. Müşteri ve proje bilgileri tüm katlarda ortaktır.');
   const fixed=G.segs.filter(s=>s.tip!=='veranda'&&s.kSabit).length;
   const widths=pref?select('dis','Dış duvar kalınlığı',widthChoices,o.dis)+select('ic','İç duvar kalınlığı',widthChoices,o.ic):'';
   html+=section('Yapı ve duvarlar',select('h','Duvar yüksekliği',heights,o.h)+
    (pref?select('panelSystem','Pano sistemi',['Belirlenmedi','Pres','Karkaslı'],PanelProduction.system()):'')+widths+
    suggest('outer',pref?'Dış duvar yalıtımı':'Dış duvar yalıtımı · teklif',fill)+suggest('inner',pref?'İç duvar yalıtımı':'İç duvar yalıtımı · teklif',fill)+
    (pref?escLabel('Taş yünü yoğunluğu · kg/m³','<input data-field="density" inputmode="decimal" placeholder="İsteğe bağlı" value="'+esc(o.jobSpec?.density)+'">'):''),
    (thickness?'Çizimde '+thickness+'. ':'')+(pref?(fixed?fixed+' sabit duvar parçasının kalınlığı korunur. ':'')+'Balkon panoları dış duvar seçimini izler.':'Duvar yalıtımı teklif içindir.'));
   if(pref){
    const cfg=PrefabOmega60.settings(o);
    html+=section('Tavan ve cephe',
     select('ceilingMode','Tavan kaplaması',[['standard','60 × 120 cm · mini H'],['board','120 × 250 cm · alçıpan']],o.ceilingMode)+
     select('omegaType','Tavan omega aralığı',[['normal','Standart · 125,50 cm'],['reverse','Ters tavan · 60 cm'],['special','Özel iş · 60 cm'],['face50','İç yüzden 50 cm · 50 cm aralık'],...(cfg.type==='custom'?[['custom','Arşiv · '+cm(cfg.step)]]:[])],cfg.type)+
     select('alciDuvar','Duvar alçıpanı',[['yok','Yalnız ıslak hacimler'],['hepsi','Tüm odalar'],['secili','Seçili odalar ve ıslak hacimler']],o.alciDuvar)+
     (o.woodFacade?'':select('cephe','Dış cephe',Object.entries(facade),o.cephe)+select('hCover','H kapak lata',[[false,'Yok'],[true,'Betopan · 6 × 2 cm']],!!o.hCover)),
     (o.woodFacade?'Ahşap desenli Betopan ayarları korunur. ':'')+'Veranda altında yeşil alçıpan kullanılır.'+(o.woodFacade?'':' H kapak seçilirse düz cephede pencerenin üst ve altına lata gelir. Yer varsa yanlar da kaplanır. Cumba pencerelerine söve eklenmez.'));
   if(pref&&!o.woodFacade)html+='<p class="ct-strip-info" data-cover-report role="note"></p>';
   }
   const covers=uniq(roofs.map(z=>z.material)),paint=G.paint3D?.roof;
   const palette=Paint3D.roofColors.map(c=>[c.code,c.name+' · '+c.code]);
   if(paint&&!palette.some(([v])=>v===paint.code))palette.unshift([paint.code,paint.name+' · '+paint.code]);
   const hasMetal=roofs.length||!G.roofs.length;
   const widthsOnRoof=uniq(roofs.filter(z=>z.material==='trapez').map(z=>z.width));
   const geometry=G.roofs.length?'':select('cati','Yeni çatı tipi',[['besik','Beşik'],['kirma','Kırma'],['tek','Tek eğim'],['yok','Çatı hesabı kapalı']],o.cati)+
    input('egim','Eğim · %',o.egim,0,200)+input('gableOverhangMm','Alın taşması · mm',o.gableOverhangMm??220,1,5000)+input('sacak','Yan saçak · cm',o.sacak,0,500);
   html+=section('Çatı ve yalıtım',geometry+(hasMetal?
    select('kaplama',G.roofs.length?'Çatı örtüsü':'Yeni çatı örtüsü',[['','Plandakileri koru'],['trapez','27/200 trapez sac'],['sandvic','Sandviç panel']],!roofs.length?o.kaplama:covers.length===1?covers[0]:'')+
    select('paint','Çatı rengi',[['',paint?'Kayıtlı rengi koru':'Seçim yapın'],...palette],paint?.code||'')+
    select('trapezEn','Trapez net kapatma eni',[['','Plandakileri koru'],[80,'80 cm'],[100,'100 cm']],widthsOnRoof.length>1?'':widthsOnRoof[0]??o.trapezEn):'')+
    (pref?select('roofBlanketLayers','Şilte kalınlığı',[[0,'Yok'],[1,'10 cm'],[2,'20 cm · 2 × 10 cm']],o.roofBlanketLayers)+suggest('insulation','Şilte ürünü · teklif',wool):''),
    (G.roofs.length?'Biçim ve eğim çatı bölümüne aittir. Mahya yüksekliği otomatik hesaplanır. ':'Yeni ana çatı çizilirken kullanılır. ')+(pref?'Şilte sevki, bu katın brüt alanı ve şilte katman sayısı üzerinden hesaplanır. Ürün adı yalnızca teklif içindir. ':'')+(G.roofs.length!==roofs.length?'Özel örtüler korunur.':''));
   if(G.roofs.length)html+='<div class="ct-roofs">'+G.roofs.map(z=>'<div><span>'+esc(z.name||types[z.type]||'Çatı')+'</span><b>'+esc(types[z.type]||z.type)+' · %'+num(z.pitch)+'</b></div>').join('')+'</div>';
   const paletteFor=k=>k==='shingle'?RoofCore.SHINGLE_COLORS:DyoColors.filter(e=>e.group===(k==='interior'?'interior':'exterior'));
   const paintChoice=([k,title])=>{
    const selected=G.paint3D?.[k];
    const opts=[['',selected?selected.name+' · '+selected.code:'Standart'],...(selected?[['reset','Standart renge dön']]:[]),
     ...paletteFor(k).filter(v=>v.code!==selected?.code).map(v=>[v.code,v.name+' · '+v.code])];
    return select('finish_'+k,title,opts,'');
   };
   html+=section('Renkler',[['exterior','Dış duvar'],['interior','İç duvar'],['corners','Köşe direkleri'],...(G.roofs.some(z=>z.material==='shingle')?[['shingle','Shingle rengi']]:[])].map(paintChoice).join('')+
    [['eaves','Alın ve saçak'],['gutter','Dere'],['pipe','İniş borusu']].map(([k,title])=>{
      const v=G.paint3D?.[k];
      return select('finish_'+k,title,[['',v?.follow?'Çatıyla aynı':v?v.name+' · '+v.code:'Standart'],['follow','Çatı rengini izle'],['reset','Standart renge dön'],...palette],'');
    }).join(''),'Çatı rengini izleyen parçalar, bağlı oldukları çatı bölümünün rengini alır.');

  const list=openings();
  html+=section('Doğramalar',(pref?select('doorSupply','Kapı takımlarını kim sağlıyor?',[['factory','Biz gönderiyoruz'],['buyer','Alıcı']],o.doorSupply||'factory'):'')+select('windowColor','PVC ve doğrama rengi',Object.entries(colors),o.windowColor)+
    suggest('brand','Teklif markası ve serisi',[],uniq(list.filter(g=>!g.m.door).map(g=>g.m.family)).join(' / ')),
    'Markayı boş bırakırsanız katalogdaki seri kullanılır. Yazdığınız marka yalnızca teklifte görünür.');
  if(list.length){
   html+='<fieldset><legend>Pencere ve kapı grupları</legend><p>Aynı tip ve ölçüdeki ürünler birlikte değişir. Tek ürün için kat planında seçin.</p>';
   list.forEach(({items,m,outer},i)=>{
    const e=items[0],label=(m.door?outer?'Dış kapı':'İç kapı':'Pencere')+' · '+items.length+' adet';
    const models=m.door?OpeningCatalog.filter(v=>v.tip_==='kapi'&&!v.id.endsWith('-sag')&&v.kapiTip===e.kapiTip).map(v=>[v.id,v.ad.replace(/^Sol /,'')]):
     [['p2','1 sabit + 1 açılır'],['p3','2 sabit + 1 açılır'],['p-sliding','Sürme'],['p-cift-80100','Çift açılır'],['p6','Tek açılır'],['p5','Sabit'],['v','Vasistas'],['v1','Sabit + vasistas']];
    const input=(key,text,v)=>escLabel(text,'<input inputmode="decimal" data-field="'+key+i+'" value="'+num4(v)+'">');
    html+='<div class="ct-line">'+select('model'+i,label,[['',description(e)],...models.filter(([id])=>id!==e.catalogId&&description({...e,...OpeningCatalog.find(c=>c.id===id),catalogId:id})!==description(e))],'')+
     input('width','En · cm',e.en)+input('height','Boy · cm',e.yuk)+'</div>';
   });
   html+='</fieldset>';
  }
  html+='<fieldset><legend>Teklif kapsamı</legend>'+escLabel('Müşteriye gösterilecek not · isteğe bağlı','<textarea data-field="scope" maxlength="240" rows="2" placeholder="Örneğin beton işleri ve mutfak donatılarının kapsamı">'+esc(s.scope)+'</textarea>')+'</fieldset>';
  return html;
 }
 const num4=v=>Number(v).toLocaleString('tr-TR',{maximumFractionDigits:4,useGrouping:false});
 function syncHeader(sheet){
  if(Object.keys(sheet).length){
   const put=plan=>{
    plan.sheetInfo={...plan.sheetInfo,...sheet};
    if(plan.clientDeck){
     if('projectNo' in sheet)plan.clientDeck.code=sheet.projectNo;
     if('location' in sheet)plan.clientDeck.place=sheet.location;
    }
   };
   put(G);for(const level of G.building?.levels||[])if(level.plan)put(level.plan);
  }
 }
 function commit(root){
  const fields=[...root.querySelectorAll('[data-field]')],values=Object.fromEntries(fields.map(n=>[n.dataset.field,trim(n.value)]));
  const list=openings(),o=G.opt;
  const edit=root._wallChanges?.(),spec={...o.customerSpec};
  for(const key of Object.keys(limits))if(key in values){
   if(values[key])spec[key]=values[key];else delete spec[key];
  }
  const number=v=>/^\d+(?:[.,]\d{1,4})?$/.test(v)?Number(v.replace(',','.')):NaN;
  const edits=list.map(({items},i)=>{
   const id=values['model'+i],w=number(values['width'+i]),h=number(values['height'+i]);
   const resized=items[0].en!==w||items[0].yuk!==h;
   if(!id&&!resized)return null;
   if(!(w>0&&h>0))throw Error('Kapı ve pencere ölçülerini cm olarak girin.');
   if(items.some(e=>Joinery.info(e).spec?.w))throw Error('Özel kasa ölçüsü kayıtlı. İlgili ürünü planda tek başına düzenleyin.');
   return {items,id,w,h,resized};
  }).filter(Boolean);
   const updates={},widths={},finishes={},sheet={};
   const changed=k=>root._initial[k]!==values[k]&&values[k]!==undefined;
   for(const el of root.querySelectorAll('[data-sheet]'))if(el.value!==el.defaultValue)sheet[el.dataset.sheet]=el.value.trim();
   for(const k of ['dis','ic'])if(changed(k))widths[k]=+values[k];
   for(const k of ['h','windowColor','ceilingMode','roofBlanketLayers','panelSystem','alciDuvar','cephe','hCover','doorSupply','cati','egim','sacak','gableOverhangMm','kaplama','trapezEn']){
    if(!changed(k)||values[k]==='')continue;
    updates[k]=['h','roofBlanketLayers','egim','sacak','gableOverhangMm','trapezEn'].includes(k)?+values[k]:k==='hCover'?values[k]==='true':values[k];
   }
   if(changed('omegaType')){
    updates.omega60Type=values.omegaType;
    updates.omega60Step=PrefabOmega60.settings({omega60Type:values.omegaType,omega60Step:o.omega60Step}).step;
    if((o.omega60Starts||[]).some(v=>v.step!==updates.omega60Step))throw Error('Özel başlangıç aksları bu aralığa uymuyor. Önce Tavan planında ilk aksları düzenleyin.');
   }
   if('egim' in updates&&updates.egim<1)throw Error('Yeni çatı eğimini %1 ile %200 arasında girin.');
   if((updates.kaplama||o.kaplama)!=='trapez'&&!changed('trapezEn'))delete updates.trapezEn;
   for(const k of ['roof','interior','exterior','corners','shingle','eaves','gutter','pipe']){
    const field=k==='roof'?'paint':'finish_'+k,value=values[field];
    if(!value||!changed(field))continue;
    if(value==='reset'){finishes[k]=null;continue}
    const edge=['eaves','gutter','pipe'].includes(k);
    const palette=k==='roof'||edge?Paint3D.roofColors:k==='shingle'?RoofCore.SHINGLE_COLORS:DyoColors.filter(e=>e.group===(k==='interior'?'interior':'exterior'));
    const savedPaint=edge&&value===G.paint3D?.roof?.code?G.paint3D.roof:null;
    const color=savedPaint||(edge&&value==='follow'?(G.paint3D?.[k]||G.paint3D?.roof||Paint3D.roofColors[0]):palette.find(v=>v.code===value));
    if(!color)throw Error('Renk seçimini kontrol edin.');
    finishes[k]={name:color.name,code:color.code,hex:color.hex,...(edge?{follow:value==='follow',gable:k==='eaves'&&!!G.paint3D?.[k]?.gable}:{})};
   }
   if(updates.kaplama||updates.trapezEn){
    const m=updates.kaplama||o.kaplama;
    if(!ProjectSpecs.confirmFinish(m,m==='trapez'?(updates.trapezEn||o.trapezEn):100))throw Error('Değişiklikten vazgeçildi.');
   }
   if(!edit?.dirty&&![sheet,finishes,widths,updates].some(x=>Object.keys(x).length)&&!edits.length&&JSON.stringify(spec)===JSON.stringify(o.customerSpec||{}))return false;

  let reason='';
  const ok=Studio.edit(()=>{
   try{
    WallFill.apply(edit,spec);
    if(Object.keys(spec).length)o.customerSpec=spec;else delete o.customerSpec;
    Object.assign(o,updates);
    if(updates.panelSystem)PanelProduction.setSystem(o.panelSystem);
    if(updates.h){
     $('katYuk').value=o.h;
     ProjectSpecs.propagate('h');
     if(G.building)for(const idx of [G.building.active-1,G.building.active])if(G.building.spans[idx])G.building.spans[idx].confirmed=false;
    }
     if(Object.keys(widths).length)applyTechnicalWidths(widths);
     syncHeader(sheet);
     if(Object.keys(widths).length&&G.building)for(const i of [G.building.active-1,G.building.active])if(G.building.spans[i])G.building.spans[i].confirmed=false;
     for(const [key,color] of Object.entries(finishes)){
      if(color)(G.paint3D??={})[key]=color;
      else if(G.paint3D)delete G.paint3D[key];
     }
     if(updates.kaplama||updates.trapezEn){
      ProjectSpecs.propagate('kaplama');
      RoofCore.validate(G.roofs,G.roofMaterials);
      if(G.roofs.length)RoofCore.calculate(G.roofs,G.roofMaterials);
     }

    for(const {items,id,w,h,resized} of edits)for(const e of items){
     const saved=Joinery.info(e).spec;
     if(resized){
      const next=OpeningEdit.prepare(e,w,h),layout=Prefab.resizeLayout(e,next);
      Object.assign(e,next);layout?.();
     }
     if(id){
      const sameFamily=({p2:['p2','p4','p-120100'],p3:['p3','p1'],p6:['p6','p7'],'p-sliding':['p-sliding','p-sliding-160']})[id]||[id];
      const chosen=OpeningCatalog.find(v=>sameFamily.includes(v.id)&&v.en===w&&v.yuk===h);
      Joinery.applyModel(e,chosen?.id||id);
     }
     if(e.tip_==='pencere')FiratpenCore.design(e,Joinery.info(e).cat);
     if(saved)e.joinery={...saved,basis:Joinery.signature(e)};
    }
    if(updates.h){
     if(G.elemanlar.some(e=>e.yuk+PanelProduction.sill(e)>o.h+.001))throw Error('Pencere veya kapı üst kotu duvar yüksekliğini aşıyor.');
     if(G.opt.postWalls?.some(v=>v.heightCm>o.h))throw Error('Balkon duvarı kat yüksekliğini aşıyor.');
    }
    PlanProject.validate(Studio.state());
   }catch(error){reason=error.message;throw error}
  },{preserveLayout:!edits.some(e=>e.resized)});
  if(!ok)throw Error(reason||$('toast')?.textContent||'Değişiklik uygulanamadı. Planı kontrol edin.');
  if(Object.keys(widths).length)buildDK();
   if(['cati','egim','sacak','gableOverhangMm'].some(k=>k in updates))loadDefaults();
   ProjectSpecs.render();window.RoofProjectFinish?.sync();Studio.flush();RoofStudio.render();refresh();return true;
 }

 function summary(el){
  const a=collect(),missing=uniq(a.missing),n=G.building?.levels?.length||1;
  el.innerHTML='<b>'+esc(floorName())+' · '+cm(G.opt.h)+'</b><p>'+esc(missing.length?'Seçim bekliyor · '+missing.join(', '):'Projeden güncel')+'</p>'+(n>1?'<small>Her kat için ayrı teknik sayfa</small>':'');
 }
 // The same identifiers drive the header, PDF rows and the editor's field links.
 function needs(spec,initial=false){
  const map=new Map(spec.pending.map(p=>[p.field,p.title]));
  if(initial&&G.segs.every(s=>s.tip==='veranda')&&!G.roofs.length){
   const spec=isPref()?WallFill.values(G.opt):G.opt.customerSpec||{};
   if(!spec.outer)map.set('outerPick','Dış duvar yalıtımı');
   if(!spec.inner)map.set('innerPick','İç duvar yalıtımı');
   if(G.opt.cati!=='yok'){
    if(!G.paint3D?.roof)map.set('paint','Çatı rengi');
    if(isPref()&&G.opt.roofBlanketLayers&&!spec.insulation)map.set('insulationPick','Şilte ürünü');
   }
  }
  return map;
 }
 let timer=0,last='';
 function refresh(){
  const button=$('technicalStart');if(!button)return;
  const floor=floorName();
  try{
   const list=needs(collect(),true),n=list.size;
   const label=floor+' · Teknik özellikler'+(n?' · '+n+' eksik seçim · '+[...list.values()].join(', '):'');
   button.title=label;button.setAttribute('aria-label',label);
   const badge=button.querySelector('b');badge.hidden=!n;badge.textContent=n?String(n):'';
  }catch{
   button.title=floor+' · Teknik özellikleri kontrol edin';
   button.setAttribute('aria-label',button.title);
   const badge=button.querySelector('b');badge.hidden=false;badge.textContent='!';
  }
 }
 function schedule(){
  if(timer)return;
  timer=setTimeout(()=>{
   timer=0;
   // Do not calculate roof peaks on every pointer move.
   const key=JSON.stringify([G.building?.active,floorName(),G.sistem,G.opt?.customerSpec,G.opt?.jobSpec?.wool,
    G.opt?.roofBlanketLayers,G.opt?.cati,PanelProduction.system(),G.paint3D?.roof,G.paint3D?.shingle,
    G.segs?.some(s=>s.tip!=='veranda'&&s.dis),G.segs?.some(s=>s.tip!=='veranda'&&!s.dis),
    G.roofs?.map(z=>[z.id,z.material]),G.elemanlar?.map(e=>[e.id,e.tip_,e.catalogId,e.en,e.yuk,e.kapiTip,e.penTip,e.service,PanelProduction.sill(e)])]);
   if(key!==last){last=key;refresh()}
  },120);
 }
 function loadDefaults(){
  const o=G.opt;
  for(const [id,v] of [['roofBoundaryType',o.cati==='yok'?'besik':o.cati],['roofDrawPitch',RoofCore.projectPitch(G)],['roofDrawSide',Math.round(o.sacak*10000)/1000],['roofDrawGable',o.gableOverhangMm??220]]){
   const el=$(id);if(!el||String(v)===el.value)continue;
   el.value=String(v);
   if(id==='roofBoundaryType')el.dispatchEvent(new Event('change'));
  }
  schedule();
 }
 function launch(){
  if($('customerEditor'))return;
  if(window.AtelierTour?.clientOpen()){AtelierTour.action('customerSpecs');return}
  if(window.AtelierTour?.positionOpen())AtelierTour.stop();
  if($('roofDialog')?.open&&$('roofDialog').querySelector('[data-pending="1"]')){
   Studio.toast('Önce çatı bölümündeki değişikliği uygulayın veya kapatın.');return;
  }
  editor(changed=>{
   if(!changed)return;
   window.PlanAtelier?.reloadRows();
   Studio.toast('Teknik özellikler güncellendi. Dosya için Projeyi kaydet’i kullanın.');
  },{plan:true});
 }
 function decorate(el,options){
  const sections=[...el.querySelectorAll('fieldset')],nav=el.querySelector('.ct-nav'),body=el.querySelector('.ct-body');
  const first=key=>el.querySelector('[data-field="'+key+'"]');
  const button=(label,fn,parent)=>{
   const node=document.createElement('button');node.type='button';node.textContent=label;node.onclick=fn;parent.append(node);return node;
  };
  const goto=(target,focus=false)=>{
   if(!target)return;
   const y=target.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop;
   body.scrollTop=Math.max(0,y-(focus?42:4));if(focus)target.focus({preventScroll:true});
  };
  el._initial=Object.fromEntries([...el.querySelectorAll('[data-field]')].map(e=>[e.dataset.field,trim(e.value)]));
  const data=collect(),need=needs(data,true);
  const shortcuts=sections.map((section,i)=>{
   const title=section.querySelector('legend').textContent;
   const b=button(title==='Pencere ve kapı grupları'?'Kapı ve pencereler':title,()=>goto(section),nav);
   const count=document.createElement('b');b.append(count);section.id='ctGroup'+i;
   b.setAttribute('aria-controls',section.id);return b;
  });
  function mark(){
   const edge=body.getBoundingClientRect().top+32;
   const i=body.scrollHeight>body.clientHeight&&body.scrollTop+body.clientHeight>=body.scrollHeight-1?sections.length-1:Math.max(0,sections.findLastIndex(g=>g.getBoundingClientRect().top<=edge));
   shortcuts.forEach((b,k)=>b.setAttribute('aria-current',String(i===k)));
  }
  body.addEventListener('scroll',mark);
  const jump=el.querySelector('.ct-pending-link');
  let missing=[];
  function update(){
   const width=first('trapezEn');
   if(width)width.disabled=first('kaplama').value!=='trapez';
   missing=[];
   const add=(key,title)=>{
    const field=first(key);if(field&&!field.disabled)missing.push([field,title]);
   };
   for(const [key,title] of need)if(key.startsWith('model')&&!first(key)?.value)add(key,title);
   const blank=G.segs.every(s=>s.tip==='veranda')&&!G.roofs.length;
   if(first('panelSystem')?.value==='Belirlenmedi')add('panelSystem','Pano sistemi');
   for(const k of ['outer','inner'])if((blank||wallSizes(k==='outer'))&&!first(k)?.value.trim())add(first(k+'Pick').value==='other'?k:k+'Pick',k==='outer'?'Dış duvar yalıtımı':'İç duvar yalıtımı');
   if(G.roofs.length||blank&&first('cati')?.value!=='yok'){
    if(!first('paint')?.value&&!G.paint3D?.roof)add('paint','Çatı rengi');
    if(+first('roofBlanketLayers')?.value&&!first('insulation')?.value.trim())add(first('insulationPick').value==='other'?'insulation':'insulationPick','Şilte ürünü');
   }
   for(const e of el.querySelectorAll('.ct-required'))e.classList.remove('ct-required');
   for(const [e] of missing)e.classList.add('ct-required');
   jump.hidden=!missing.length;
   jump.textContent=missing.length+' eksik seçim';
   jump.title=missing.map(m=>m[1]).join(', ');
   sections.forEach((section,i)=>{
    const n=missing.filter(([e])=>section.contains(e)).length;
    shortcuts[i].lastChild.textContent=n||'';shortcuts[i].lastChild.hidden=!n;
   });
   for(const select of el.querySelectorAll('[data-field^="finish_"],[data-field="paint"]')){
    const k=select.dataset.field==='paint'?'roof':select.dataset.field.slice(7);
    const v=select.value;
    const color=!v?G.paint3D?.[k]:v==='reset'||v==='follow'?null:[...Paint3D.roofColors,...RoofCore.SHINGLE_COLORS,...DyoColors].find(c=>c.code===v)??(G.paint3D?.roof?.code===v?G.paint3D.roof:null);
    select.style.borderLeft=color?'12px solid '+color.hex:'';
   }
  }
  let cursor=0;
  jump.onclick=()=>{if(missing.length)goto(missing[cursor++%missing.length][0],true)};
  el.addEventListener('change',update);
  el.addEventListener('input',e=>{if(e.target.tagName==='INPUT'&&e.target.closest('.ct-suggest'))update()});
  const targets=options.plan&&window.PlanAtelier;
  const host=el.querySelector('.ct-steps');
  const dirty=()=>[...el.querySelectorAll('[data-field]')].some(e=>trim(e.value)!==el._initial[e.dataset.field])||
   [...el.querySelectorAll('[data-sheet]')].some(e=>e.value!==e.defaultValue);
  function move(next){
   if(dirty()){
    if(!el.querySelector('form').reportValidity())return;
    if(!window.confirm('Değişiklikler bu kata uygulanacak. Uygulayıp devam edilsin mi?'))return;
    el._next=next;el.querySelector('form').requestSubmit()}
   else{el.close();requestAnimationFrame(next)}
  }
  if(targets){
   const tools=[['Katlar','levels'],['Çatı planı','roof'],['Su basmanı','foundation']];
   if(isPref())tools.push(['Tavan planı','ceiling'],['Pano ve kapı tedariki','pano'],['İmalat seçenekleri','job']);
   for(const [label,id] of tools)button(label,()=>move(()=>PlanAtelier.technicalTool(id)),host);
   if(isPref()&&window.FacadeWood)button('Ahşap cephe',()=>move(()=>FacadeWood.open()),host);
   if(G.building?.levels.length>1){
    const pick=document.createElement('select');pick.setAttribute('aria-label','Düzenlenecek kat');
    G.building.levels.forEach((l,i)=>pick.add(new Option(l.name,i,false,i===G.building.active)));
    pick.onchange=()=>{const i=+pick.value;pick.value=String(G.building.active);move(()=>{BuildingStudio.activate(i);launch()})};
    el.querySelector('.ct-level').replaceChildren(pick);
   }
  }else{
   host.parentElement.remove();
   // Show the presentation draft. Commit only fields edited here.
   for(const e of el.querySelectorAll('[data-sheet]'))if(e.dataset.sheet!=='customer'&&$('csList')){
    e.value=e.defaultValue=$('csList').closest('form').elements[e.dataset.sheet==='location'?'place':'code'].value;
   }
  }
  update();mark();
  if(options.field)goto(first(options.field),true);
  else if(options.firstMissing&&missing.length)goto(missing[0][0],true);
 }

 function editor(done,options={}){
  const el=document.createElement('dialog');el.id='customerEditor';el.setAttribute('aria-labelledby','ctHeading');
  el.innerHTML='<style>'+editStyle+'</style><form><header><div class="ct-headline"><h2 id="ctHeading">Teknik özellikler</h2><p>'+esc($('projectName').value)+'</p></div><div class="ct-level">'+esc(floorName())+'</div><button type="button" class="ct-pending-link" hidden></button><button type="button" data-cancel aria-label="Kapat">×</button></header>'+
    '<div class="ct-layout"><aside class="ct-side"><nav class="ct-nav" aria-label="Teknik özellik grupları"></nav><details class="ct-more"><summary>Diğer ayarlar</summary><p>Geçişte formdaki değişiklikler uygulanır.</p><div class="ct-steps"></div></details></aside><div class="ct-body">'+form()+'</div></div>'+
    '<footer><div role="status">Uygula, etkin katı ve ilgili hesapları günceller. Teklif bilgileri sunumda kullanılır.</div><button type="button" data-cancel>Vazgeç</button><button class="ct-save" type="submit">Uygula</button></footer></form>';
  document.body.append(el);
  el.onclose=()=>el.remove();
  el.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>el.close());
  el.querySelectorAll('.ct-suggest').forEach(box=>{
   const picker=box.querySelector('select'),text=box.querySelector('input');
   let extra=picker.value==='other'?text.value:'';
   picker.onchange=()=>{
    if(!text.hidden)extra=text.value;
    text.hidden=picker.value!=='other';text.value=text.hidden?picker.value:extra;
    if(!text.hidden)text.focus();
   };
  });
  WallFill.bind(el);
  const coverReport=el.querySelector('[data-cover-report]'),coverChoice=el.querySelector('[data-field=hCover]');
  if(coverReport&&coverChoice){
   const showCoverCount=()=>{
    coverReport.hidden=coverChoice.value!=='true';
    if(coverReport.hidden){coverReport.textContent='';return}
    const layout=ProjectSpecs.coverLayout(undefined,true),count=layout.parts.filter(c=>c.windowRef).length;
    coverReport.textContent='Mevcut ölçülerle '+(layout.parts.length-count)+' düşey H kapak, '+count+' pencere latası.'+(layout.issues.length?' '+layout.issues.join(' '):'');
    const excluded=AutoBay.windowCount(G);
    if(excluded)coverReport.textContent+=' '+excluded+' cumba penceresi sövesiz.';
    coverReport.style.color=layout.issues.length?'#9b361c':'';
   };
   coverChoice.addEventListener('change',showCoverCount);showCoverCount();
  }
  const layer=el.querySelector('[data-field="roofBlanketLayers"]');
  if(layer){layer.onchange=()=>el.querySelectorAll('[data-field="insulation"],[data-field="insulationPick"]').forEach(n=>n.disabled=layer.value==='0');layer.onchange()}
  el.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const next=el._next;el._next=null;
    try{const headerEdits=[...el.querySelectorAll('[data-sheet]')].filter(e=>e.value!==e.defaultValue).map(e=>e.dataset.sheet);
    const changed=commit(el);el.close();done?.(changed,headerEdits);if(next)requestAnimationFrame(next)}
   catch(err){const status=el.querySelector('[role=status]');status.textContent=err.message;status.style.color='#9b361c'}
  };
  el.showModal();decorate(el,options);
 }
 const editStyle=`
 #customerEditor{padding:0;border:none;border-radius:14px;margin:auto;width:min(680px,96vw);max-height:94vh;background:white;color:#183746;font:14px "Segoe UI",Arial,sans-serif;box-shadow:0 18px 65px #0b303844}
 #customerEditor::backdrop{background:#102c38aa}
 #customerEditor form{display:flex;flex-direction:column;max-height:92vh}
 #customerEditor header,#customerEditor footer{padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:10px}
 #customerEditor header{border-bottom:1px solid #dae5e7}
 #customerEditor h2{margin:0;font-size:22px;font-weight:650}
 #customerEditor .ct-body{overflow-y:auto;padding:0 24px}
 #customerEditor fieldset{min-width:0;padding:0 0 18px;border:none;margin:18px 0 0}
 #customerEditor fieldset+fieldset{border-top:1px solid #d7e1e4;margin-top:0}
 #customerEditor legend{float:left;width:100%;font-size:16px;font-weight:650;color:#0d695d;margin:0 0 9px;padding:15px 0 0}
 #customerEditor fieldset:first-child legend{padding-top:0}
 #customerEditor .ct-grid,#customerEditor .ct-line{clear:both;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 16px}
 #customerEditor .ct-line{grid-template-columns:2fr 1fr 1fr;gap:10px;padding-top:9px}
 #customerEditor label{clear:both;display:grid;gap:6px;min-width:0;font:600 13px "Segoe UI",Arial,sans-serif;color:#2a4857}
 #customerEditor input,#customerEditor textarea,#customerEditor select{background:#fff;border:1px solid #bacdd5;border-radius:6px;color:#152f3f;font:14px "Segoe UI",Arial,sans-serif;width:100%;min-width:0;padding:9px;box-sizing:border-box}
 #customerEditor textarea{resize:vertical;min-height:58px}
 #customerEditor .ct-suggest{min-width:0}#customerEditor [hidden]{display:none!important}#customerEditor .ct-suggest input{margin-top:6px}
 #customerEditor input:disabled{background:#ecf2f2;color:#71888b}
 #customerEditor p,#customerEditor [role=status]{clear:both;font-size:13px;color:#48606c;line-height:1.42;margin:6px 0 0}
 #customerEditor footer{border-top:1px solid #dae5e7}#customerEditor [role=status]{flex:1;margin:0}
 #customerEditor button{border:1px solid #cedddf;background:#fff;color:#163844;border-radius:7px;font-weight:600;padding:11px 17px;cursor:pointer}
 #customerEditor header button{font-size:22px;border:0;padding:4px 12px}#customerEditor button.ct-save{background:#0a6958!important;border-color:#0a6958!important;color:white!important}
 #customerEditor :focus-visible{outline:2px solid #098774;outline-offset:1px}
 @media(max-width:510px){#customerEditor header,#customerEditor footer{padding:10px 12px;flex-wrap:wrap}#customerEditor [role=status]{flex-basis:100%}#customerEditor .ct-body{padding:0 12px}#customerEditor .ct-grid{grid-template-columns:minmax(0,1fr)}#customerEditor .ct-line{grid-template-columns:repeat(2,minmax(0,1fr))}#customerEditor .ct-line label:first-child{grid-column:1/-1}}
 #customerEditor{width:min(940px,96vw);border-radius:12px}
 #customerEditor header h2{font-size:20px;color:#143943}
 #customerEditor .ct-level{margin:0 auto 0 4px;font-size:14px;color:#456371}
 #customerEditor .ct-level select{padding:7px 10px;font-weight:600;color:#0b6957}
 #customerEditor button.ct-pending-link{padding:8px 12px;background:#fff5de;color:#86500b;border:1px solid #efd69e;font-size:13px}
 #customerEditor .ct-layout{display:flex;min-height:0}
 #customerEditor .ct-side{background:#f2f6f6;border-right:1px solid #dce7e7;padding:15px 10px;flex:0 0 202px;overflow:auto}
 #customerEditor .ct-nav button,#customerEditor .ct-steps button{font:500 14px "Segoe UI",sans-serif;display:flex;align-items:center;justify-content:space-between;gap:4px;border:0;background:none;border-radius:6px;padding:10px;width:100%;text-align:left}
 #customerEditor .ct-nav button[aria-current=true]{background:#daeee8;color:#075d50;font-weight:650}
 #customerEditor .ct-nav button:hover,#customerEditor .ct-steps button:hover{background:#e3eeef}
 #customerEditor .ct-nav b{font-size:12px;color:#8e4b00;background:#ffedc7;padding:1px 6px;border-radius:10px}
 #customerEditor .ct-more{margin:16px 0 0;border-top:1px solid #cedfe2;padding-top:12px}
 #customerEditor .ct-more summary{font-weight:600;color:#345365;cursor:pointer;padding:6px 10px}
 #customerEditor .ct-more p{margin:4px 10px 8px;font-size:12px}
 #customerEditor .ct-body{flex:1;min-width:0;padding-bottom:10px}
 body.at-light #customerEditor form .ct-body .ct-required{border-color:#d3a256!important;background-color:#fffbf1!important}
 body.at-light #customerEditor form header button.ct-pending-link{color:#814602!important;background:#fff3d9!important;border-color:#ecc98b!important}
 body.at-light #customerEditor form .ct-side{background:#f6f9f9!important}
 body.at-light #customerEditor form .ct-nav button[aria-current=true]{color:#075e51!important;background:#daeee8!important}
 body.at-light #customerEditor form footer .ct-save{background:#096854!important;color:white!important;border-color:#096854!important}
 body.at-light #customerEditor form .ct-body fieldset legend{color:#0b6556!important}
 #customerEditor .ct-roofs{margin:-4px 0 16px}
 #customerEditor .ct-roofs div{display:flex;justify-content:space-between;padding:4px 0;font-size:13px;color:#4a6370}
 #customerEditor .ct-body fieldset:first-child .ct-grid{grid-template-columns:1.3fr 1fr 1.2fr}
 #customerEditor input:read-only{background:#f2f6f6}
 #customerEditor select:disabled{background:#eef3f3}
 #customerEditor .ct-headline{min-width:0}
 #customerEditor .ct-headline p{max-width:350px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
 @media(max-width:800px){
  #customerEditor .ct-layout{flex-direction:column}
  #customerEditor .ct-side{flex:0 0 auto;padding:4px 10px;display:flex;overflow-x:auto;max-height:116px}
  #customerEditor .ct-nav,#customerEditor .ct-steps{display:flex;gap:5px;white-space:nowrap}
  #customerEditor .ct-more{margin:0;padding:0;border:0;white-space:nowrap}
  #customerEditor .ct-more summary{padding:9px}
  #customerEditor .ct-headline p{max-width:43vw;font-size:12px;margin:2px 0 0}
  #customerEditor .ct-body fieldset:first-child .ct-grid{grid-template-columns:minmax(0,1fr)}
  #customerEditor header{flex-wrap:wrap;gap:5px}
  #customerEditor header h2{font-size:16px}
  #customerEditor .ct-level{order:4;flex-basis:100%;font-size:13px}
  #customerEditor .ct-headline{margin-right:auto;max-width:45vw}
  #customerEditor button.ct-pending-link{padding:6px;font-size:12px}
  #customerEditor header button[data-cancel]{padding:3px}
 }

 `;
 // These outlines use the same world coordinates as the 3D entry and the plan.
 function features(){
  const f=G.foundation;
  const polys=(f?.landings||[]).flatMap(l=>EntryShape.parts(f,l)).sort((a,b)=>a.height-b.height);
  const rails=FoundationAccess.walls();
  return {polys,rails};
 }
 function underlay(c,project){
  if(G.foundation?.landings?.length){
   c.save();
   c.beginPath();FoundationData.boundary(G.foundation).map(project).forEach(({x,y},i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
   c.strokeStyle='#708890';c.lineWidth=.9;c.stroke();c.restore();
  }
 }
 function paint(c,project,scale){
  const {polys,rails}=features();
  c.save();
  for(const {poly,kind} of polys){
   c.beginPath();poly.map(project).forEach(({x,y},i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
   c.fillStyle=kind==='foundationLanding'?'#d2e4e4':'#edf2f3';c.strokeStyle='#52777b';c.lineWidth=.95;c.fill();c.stroke();
  }
  for(const [a,b] of rails){
   const p=project(a),q=project(b);
   c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.strokeStyle='#90663d';c.lineWidth=Math.max(scale*3,1.5);c.stroke();
  }
  c.restore();
 }
 function detail(){
  const {polys,rails}=features(),posts=PlanExport.clientPosts().posts;
  if(!polys.length&&!rails.length&&!PlanAreas.current().verandaArea)return '';
  const boundary=G.foundation?FoundationData.boundary(G.foundation):[];
  const points=[...boundary,...polys.flatMap(p=>p.poly),...rails.flat(),...posts,...G.nodes];
  if(!points.length)return '';
  const range=k=>{const a=points.map(p=>p[k]);return [Math.min(...a),Math.max(...a)]};
  const [x,X]=range('x'),[y,Y]=range('y'),pad=Math.max(X-x,Y-y)*.06+10;
  const poly=(a,fill)=>'<polygon points="'+a.map(p=>p.x+','+p.y).join(' ')+'" fill="'+fill+'" stroke="#64898e" stroke-width="2"/>';
  const line=(a,b,w,col)=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke-width="'+w+'" stroke="'+col+'"/>';
  let svg='<svg viewBox="'+[x-pad,y-pad,X-x+2*pad,Y-y+2*pad].join(' ')+'" preserveAspectRatio="xMidYMid meet">';
  if(boundary.length)svg+=poly(boundary,'#e9f1f0');
  for(const p of polys)svg+=poly(p.poly,p.kind==='foundationLanding'?'#89bdb6':'#bad3d4');
  for(const s of G.segs){
   if(s.tip==='veranda')continue;
   const a=getNode(s.n1),b=getNode(s.n2);
   const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
   svg+=line(a,b,s.k,'#485f6c');
   for(const e of G.elemanlar.filter(e=>e.segId===s.id))svg+=line(at(e.t),at(e.t+e.en/_segLen(s)),s.k+.4,e.tip_==='kapi'?'#fff':'#a1c9e5');
  }
  for(const [a,b] of rails)svg+=line(a,b,7,'#946842');
  for(const p of posts)svg+='<rect x="'+(p.x-p.size/2)+'" y="'+(p.y-p.size/2)+'" width="'+p.size+'" height="'+p.size+'" fill="#046b60" stroke="#fff" stroke-width="1"/>';
  return svg+'</svg>';
 }

 // Two columns per sheet. Keep each section together where possible and repeat long headings.
 function columns(groups){
  const out=[[]];let used=0;
  const limit=207,next=()=>{out.push([]);used=0};
  for(const {title,rows} of groups){
   if(!rows.length)continue;
   const heights=rows.map(([k,v])=>4.1+5.2*Math.max(Math.ceil(k.length/23),Math.ceil(v.length/43)));
   const full=heights.reduce((s,v)=>s+v,16);
   if(used&&used+Math.min(full,limit)>limit)next();
   let part=null;
   rows.forEach((row,i)=>{
    if(used+heights[i]+(part?0:16)>limit){next();part=null}
    if(!part){part={title:title+(i?' · devam':''),rows:[]};out.at(-1).push(part);used+=16}
    part.rows.push(row);used+=heights[i];
   });
  }
  return out;
 }
 function blocks(col){
  return col.map(({title,rows})=>'<section class="tech-section"><h2>'+esc(title)+'</h2>'+rows.map(([k,v])=>'<div class="tech-row"><b>'+esc(k)+'</b><span'+(v==='Seçim bekliyor'?' class="ct-pending"':'')+'>'+esc(v)+'</span></div>').join('')+'</section>').join('');
 }
 function appendix(plans,add){
  for(const plan of plans){
   const data=plan.spec,cols=columns(data.groups);
   for(let i=0;i<cols.length;i+=2){
    const label='Teknik özellikler'+(plans.length>1?' · '+data.level:'')+(cols.length>2?' · '+(1+i/2)+'/'+Math.ceil(cols.length/2):'');
    add(label,'Teklif eki','<div class="tech-cols">'+cols.slice(i,i+2).map(c=>'<div>'+blocks(c)+'</div>').join('')+'</div>'+
     '<div class="tech-note">Kapı ve pencere ölçüleri plandaki açıklığın en ve yüksekliğidir. Donatıların ve beton işlerinin teslim kapsamını yazılı teklif belirler.</div>',
     '',PlanAreas.markup(plan.areas,plans.length>1?'Bu kat':''),'tech');
   }
  }
 }
 function entrance(plans,add,photo){
  for(const plan of plans){
   if(!plan.detail)continue;
   const rows=[...(plan.areas.verandaArea?PlanAreas.rows(plan.areas).slice(1,2):[]),...plan.spec.entry.slice(0,6)];
   const title=(plan.spec.hasEntry?(plan.areas.verandaArea?'Veranda ve giriş':'Giriş'):(plan.areas.verandaArea?'Veranda':'Balkon duvarları'))+(plans.length>1?' · '+plan.spec.level:'');
   const intro='<div class="entry-body"><div class="entry-plan">'+plan.detail+'</div><div class="entry-copy">'+photo+blocks([{title:'Ölçüler',rows}])+'</div></div>';
   add(title,'Giriş detayı',intro,'','Yerleşim şeması · Ölçüler cm','entry');
  }
 }
 function roofSummary(plans){
  const b=BuildingStudio.current(),levels=BuildingCore.heights(b);
  const peaks=plans.flatMap((p,i)=>p.spec.peaks.map(h=>h+levels[i].base));
  if(!peaks.length)return '';
  const top=Math.max(...peaks),f=plans[0].spec.base;
  const rows=[['Zemin kat tabanından çatı tepesine',cm(top)]];
  if(f)rows.push(['Beton altından çatı tepesine',cm(top+f)]);
  if(plans.length===1&&G.roofs[0]?.compound?.version===2&&window.CompoundGable?.valid(G)){
   const z=G.roofs[0],t=z.compound.t;
   rows.unshift(['Döşemeden ön kiriş altına',cm(CompoundGable.bearing(t,z)-t.beam)],['Saçak altı · ön aks / uç',cm(t.level)+' / '+cm(t.edge)]);
  }else if(plans.length===1&&top>G.opt.h)rows.unshift(['Duvar üstünden çatı tepesine',cm(top-G.opt.h)]);
  return '<div class="roof-metrics">'+rows.map(([k,v])=>'<div>'+esc(k)+'<strong>'+esc(v)+'</strong></div>').join('')+'</div>';
 }
 const styles=`
 .tech-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9mm;padding:8mm 8mm 0;height:215mm;box-sizing:border-box}
 .tech-section{margin-bottom:5mm;color:#173541;overflow-wrap:anywhere;break-inside:avoid}
 .tech-section h2{background:#163f49;color:white;font:600 4mm/1.2 "Segoe UI",Arial,sans-serif;margin:0;padding:2.6mm 4mm;letter-spacing:.06mm}
 .tech-row{font:4mm/1.27 "Segoe UI",Arial,sans-serif;display:grid;grid-template-columns:34% 1fr;gap:3mm;padding:1.75mm 3.8mm;border-bottom:.24mm solid #cbdade}
 .tech-row b{font-weight:600;color:#294852}
 .ct-pending{color:#944209}
 .tech-note{position:absolute;bottom:5mm;left:11mm;right:8mm;color:#405c6a;font:3.45mm/1.35 "Segoe UI",Arial,sans-serif}
 .tech .note .ps-areas{display:flex;align-items:center;gap:6mm;text-align:right}.tech .ps-areas dd{font-size:4.4mm}
 .tech header .chapter{width:auto}.tech header h1,.entry header h1{overflow-wrap:anywhere;min-width:0;font-size:5.6mm}
 .entry-body{display:grid;grid-template-columns:1.2fr 1fr;height:100%;gap:7mm;padding:8mm}
 .entry-plan{min-height:0;background:#fbfbf9}.entry-plan svg{width:100%;height:100%;display:block}
 .entry-copy{display:flex;flex-direction:column;gap:5mm;min-height:0}.entry-img{flex:1;min-height:0}.entry-copy .tech-section{margin:0}
 .entry-copy .tech-row{font-size:3.8mm}
 .facades main{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}.facades figure{padding:5mm 5mm 12mm}
 .facades figure:nth-child(even){border-left:.22mm solid #b5c5ca}.facades figure:nth-child(n+3){border-top:.22mm solid #b5c5ca}
 .roof-metrics{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-evenly;padding:4mm 0;color:#19414b;background:white;border-top:.3mm solid #b5c7cb;font-size:3.75mm}
 .roof-metrics strong{display:block;font-weight:600;font-size:5.9mm;color:#076959}
 .roof .all{bottom:26mm}.roof .all .picture{object-fit:contain}
 @media screen{nav{flex-wrap:wrap;gap:8px}nav button{padding:8px 12px}}
 @media print{body.tech-only .page:not(.tech){display:none}body.tech-only .tech.first-tech{break-before:auto}}
 `;
 function pad(v,sign,front){
  const key=v?'x':'y',points=PlanExport.clientPosts().posts;
  if(G.foundation?.landings?.length)points.push(...features().polys.flatMap(row=>row.poly));
  return points.reduce((m,p)=>Math.max(m,p[key]*sign+(p.size||0)/2-front),0);
 }
 // Two entry points, one editor and one transaction on the active floor.
 const pane=$('commandSettings');
 if(pane){
  const launch=document.createElement('button');
  launch.id='projectTechnical';launch.type='button';launch.textContent='Teknik özellikler';
  launch.style.cssText='width:calc(100% - 24px);margin:12px;padding:12px 16px;background:#0b6957;color:white;border:none;border-radius:7px;font-weight:600;cursor:pointer';
  launch.onclick=()=>window.CustomerSpecs.launch();
  pane.prepend(launch);
 }
 return {syncHeader,launch,loadDefaults,schedule,refresh,needs,underlay,pad,collect,validate,summary,editor,appendix,paint,detail,entrance,roofSummary,styles,columns};
})();
