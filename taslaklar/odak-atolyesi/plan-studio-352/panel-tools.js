/* Local 3D commands. The only persistent data is the plan opening or the
   per-span configuration on its owning frame / veranda. */
window.PanelTools=(()=>{
 'use strict';
 const cm=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:3});
 const level=()=>G.building?.levels[G.building.active]?.id;
 const B=BalconyWall;
 function sheet(name,title,html){
   const d=document.createElement('dialog');d.className='pt-sheet';d.id=name;
   d.innerHTML='<header><h2>'+title+'</h2><button type="button" aria-label="Kapat" data-close>×</button></header>'+html;
   document.body.append(d);
   const find=s=>d.querySelector(s);
   // The host's global dialog theme uses important white button overrides.
   for(const b of d.querySelectorAll('.pt-main,#pt-delete')){
     const main=b.classList.contains('pt-main');
     b.style.setProperty('color',main?'#fff':'#9a361d','important');
     b.style.setProperty('background-color',main?'var(--pt-confirm,#076b59)':'var(--pt-remove,#fff)','important');
     b.style.setProperty('border-color',main?'#076b59':'#ecd3cb','important');
   }
   find('[data-close]').onclick=()=>d.close();
   d.addEventListener('keydown',e=>e.stopPropagation());
   d.addEventListener('close',()=>d.remove(),{once:true});
   const field=id=>find('#pt-'+id);
   const report=(msg,error=false)=>{const p=find('[role=status]');p.textContent=msg;p.classList.toggle('pt-error',error)};
   return {d,find,field,report};
 }
 function add(a,tip,valid,done){
   const door=tip==='kapi';
   const seed={tip_:tip,hand:'sol',kapiYon:'ic',en:door?90:120,yuk:door?205:120};
   function gallery(){OpeningViews.gallery(tip,seed,configure)}
   function configure(id){
     if(!valid())return;
     const product=OpeningCatalog.find(c=>c.id===id);
     if(!product)return;
     const {d,find,field,report}=sheet('pt-opening',door?'Kapı ekle':'Pencere ekle',
       '<form><div class="pt-summary"><div></div><div><small></small><strong></strong></div></div>'+
       '<div class="pt-pair"><label>En (cm)<input id="pt-en" type="number" step="any" min="1" required></label>'+
       '<label>Yükseklik (cm)<input id="pt-yuk" type="number" step="any" min="1" required></label></div>'+
       (door?'<div class="pt-pair"><label>Açılış<select id="pt-dir"><option value="ic">İçe</option><option value="dis">Dışa</option></select></label>'+
       '<label>Menteşe<select id="pt-hand"><option value="sol">Sol</option><option value="sag">Sağ</option></select></label></div>':'')+
       '<p role="status"></p><footer><button type="button" id="pt-back">Modeli değiştir</button><button class="pt-main" id="pt-place">Panoya ekle</button></footer></form>');
     find('small').textContent=a.part.name+' · '+a.part.size;
     field('en').value=product.en;field('yuk').value=product.yuk;
     if(door&&product.kapiTip==='surme')field('dir').closest('.pt-pair').hidden=true;
     const input=()=>{
       const hand=field('hand')?.value||'sol';
       return {tip_:tip,en:field('en').valueAsNumber,yuk:field('yuk').valueAsNumber,
        catalogId:id.replace(/-(sol|sag)$/,'-'+hand),hand,kapiYon:field('dir')?.value||'ic'};
     };
     function refresh(){
       field('place').disabled=true;
       try{
         const v=input(),model=OpeningCatalog.find(c=>c.id===v.catalogId);
         find('strong').textContent=model.ad;
         const info=Prefab.insertPanel(a.panelRef,v);
         find('.pt-summary>div').innerHTML=OpeningViews.elevation({...model,...v},true);
         report(info.layout?'Pencere aynı merkezde kalır. Bu duvarda komşu panolar 166 cm pencere panosuna göre yeniden bölünür. Makas mesnedini kontrol edin.':'Pano ortasına yerleşir. Her iki yanda '+cm((a.panelRef.b-a.panelRef.a-v.en)/2)+' cm kalır.');
         field('place').textContent=info.layout?'Panoları düzenle ve ekle':'Panoya ekle';
         field('place').disabled=false;
       }catch(e){report(e.message,true)}
     }
     field('back').onclick=()=>{d.close();gallery()};
     find('form').oninput=refresh;
     find('form').onsubmit=e=>{
       e.preventDefault();
       if(!valid()){d.close();return;}
       try{
         const result=Prefab.insertPanel(a.panelRef,input(),true);
         d.close();done(result);
       }catch(err){report(err.message,true)}
     };
     refresh();d.showModal();
   }
   gallery();
 }
 function balcony(prefer,plan=false){
   const owner=level(),entries=B.bays(),manual=entries.filter(o=>o.free),assigned=new Set();
   const close=(a,b)=>PostLayout.len(a,b)<.01;
   const bays=entries.filter(o=>!o.free).map(o=>{
     if(o.cfg)return o;
     const q=manual.find(m=>!assigned.has(m)&&((close(o.a,m.a)&&close(o.b,m.b))||(close(o.a,m.b)&&close(o.b,m.a))));
     if(!q)return o;
     assigned.add(q);
     return {...q,alias:o.code,label:o.label,group:o.row};
   });
   bays.push(...manual.filter(m=>!assigned.has(m)));
   const group=o=>o.group||o.row;
   const choices=[...bays,...G.segs.filter(s=>s.tip==='veranda').map((s,i)=>({
     id:s.id,seg:s,label:'Veranda '+(i+1),code:'V'+(i+1),cfg:s.balcony,
     a:getNode(s.n1),b:getNode(s.n2),links:[],limit:G.opt.h
   }))];
   const {d,find,field,report}=sheet('pt-balcony','Balkon duvarı',
     '<form><div class="pt-map"><svg viewBox="0 0 350 142" aria-label="Plan yönünde açıklıklar"></svg><small>Plan görünüşü · Mavi hat seçili</small></div>'+
     '<label>Açıklık<select id="pt-bay"></select></label>'+
     '<div class="pt-pair"><label>Yükseklik (cm)<input type="number" required min="0.1" step="any" id="pt-height"></label><button type="button" id="pt-125">125 cm yap</button><button type="button" id="pt-height-all" title="Bu kattaki tüm balkon duvarlarına yalnızca yüksekliği uygula">Tümüne uygula</button></div>'+
     '<div class="pt-pair" id="pt-gaps"><label>A ucunda boşluk (cm)<input type="number" step="any" min="0" id="pt-from" required></label>'+
     '<label>B ucunda boşluk (cm)<input type="number" step="any" min="0" id="pt-to" required></label></div>'+
     '<label class="pt-row"><input type="checkbox" id="pt-first"> Özel parçayı başa al</label>'+
     '<p role="status"></p><small id="pt-tip">Giriş için boşluk bırakın. Serbest uç profili, flanş ve alt çerçeve detayını ayrıca kontrol edin.</small>'+
     '<footer><button type="button" id="pt-delete">Duvarı kaldır</button><button class="pt-main" id="pt-build">Duvarı ekle</button></footer></form>');
   if(!choices.length){
     find('form').innerHTML='<p>Önce Plan → Tümü → Veranda ile duvarın geçeceği çizgiyi çizin. Baş makaslı çıkmalarda Çatı planı üzerinden direk ve kirişleri yerleştirin.</p>';
     d.showModal();return;
   }
   const pick=field('bay'),current=()=>choices[pick.selectedIndex];
   for(const b of choices)pick.add(new Option(b.label+' · '+b.code+(b.cfg?' · '+cm(b.cfg.heightCm)+' cm':' · Açık'),b.id));
   const wanted=choices.find(b=>b.code===prefer||b.id===prefer||b.alias!=null&&b.alias===prefer)||choices.find(b=>b.links.includes(prefer));
   if(wanted)pick.value=wanted.id;
   const val=id=>field(id).valueAsNumber;
   const config=()=>({heightCm:val('height'),from:val('from'),to:val('to'),remainderFirst:field('first').checked});
   function diagram(b,l){
     const svg=find('svg'),ns=svg.namespaceURI;
     svg.replaceChildren();
     const same=b.seg?choices.filter(q=>q.seg):choices.filter(q=>group(q)===group(b));
     const lines=b.seg?G.segs.map(s=>({a:getNode(s.n1),b:getNode(s.n2)})):[];
     const pts=[...same,...lines].flatMap(o=>[o.a,o.b]),xx=pts.map(p=>p.x),yy=pts.map(p=>p.y);
     const x0=Math.min(...xx),y0=Math.min(...yy),w=Math.max(...xx)-x0,h=Math.max(...yy)-y0;
     const scale=Math.min(288/(w||1),94/(h||1));
     const pt=p=>[175+scale*(p.x-x0-w/2),71+scale*(p.y-y0-h/2)];
     const add=(type,attrs)=>{const e=document.createElementNS(ns,type);for(const k in attrs)e.setAttribute(k,attrs[k]);svg.append(e);return e};
     function line(a,z,color,width){
       const [x1,y1]=pt(a),[x2,y2]=pt(z);
       return add('line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,'stroke-linecap':'round'});
     }
     lines.forEach(o=>line(o.a,o.b,'#b4c6cf',2));
     for(const q of same){
       line(q.a,q.b,q.cfg?'#148369':'#a7bdc7',5);
       if(q!==b){
         const hit=line(q.a,q.b,'transparent',15);hit.style.cursor='pointer';
         hit.onclick=()=>{pick.value=q.id;change()};
       }
     }
     line(b.a,b.b,'#92c6ff',5);
     if(l)line(l.point(l.start),l.point(l.start+l.net),'#086fde',7);
     for(const [i,p] of [b.a,b.b].entries()){
       const [x,y]=pt(p);
       add('circle',{cx:x,cy:y,r:9,fill:'#074d9d',stroke:'white','stroke-width':1.5});
       add('text',{x,y:y+4,'text-anchor':'middle','font-size':11,fill:'white','font-weight':700}).textContent=i?'B':'A';
     }
   }
   function check(){
     const b=current(),c=config();
     if(owner!==level())throw Error('Etkin kat değişti. Açıklığı yeniden seçin.');
     if(b.seg){
       if(!G.segs.includes(b.seg)||!(c.heightCm>=.1&&c.heightCm<=Number(G.opt.h)))throw Error('Yükseklik kat sınırında olmalı.');
       const l=B.layout({...b.seg,balcony:c});
       if(!(l?.net>0))throw Error('Net açıklığı kontrol edin.');
       return l;
     }
     return B.checkBay(b,c);
   }
   function refresh(){
     try{
       const l=check();
       diagram(current(),l);
       const b=current(),allFull=!b.seg&&(!b.free||b.group)&&bays.filter(o=>group(o)===group(b)).every(o=>{const c=o===b?config():o.cfg;return c&&!c.from&&!c.to});
       report(cm(l.net)+' cm net · '+l.pieces.length+' pano · '+l.pieces.map(p=>cm(p.width)).join(' + ')+' cm'+(l.pieces.some(p=>p.cut==null)?' · Özel kesim teyidi gerekli.':'')+
        (b.seg?' · Alt çerçeve aksı '+cm(Math.hypot(b.b.x-b.a.x,b.b.y-b.a.y))+' cm. Kesim boyunu teyit edin.':'')+
        (allFull?' · Tüm açıklıklar kapanıyor. Girişi kontrol edin.':''),allFull);
       field('build').disabled=false;
     }catch(e){diagram(current());report(e.message,true);field('build').disabled=true;}
   }
   function change(){
     const b=current(),c=b.cfg;
     field('height').value=c?.heightCm??125;
     field('from').value=c?.from||0;field('to').value=c?.to||0;
     field('gaps').hidden=!!b.seg;
     field('first').checked=!!c?.remainderFirst;
     field('delete').hidden=!c;
     field('height-all').hidden=!c;
     field('build').textContent=c?'Duvarı güncelle':'Duvarı ekle';
     field('tip').hidden=!!b.seg;
     refresh();
   }
   function save(remove){
     try{
       const b=current(),cfg=remove?null:config();
       if(owner!==level()||(plan?$('roofDialog').open:(!$('roofDialog').open||RoofStudio.currentMode()!=='3d')))return d.close();
       if(!remove)check();
       if(b.seg){
         if(!G.segs.includes(b.seg)||!Studio.edit(()=>{
            if(cfg)b.seg.balcony={heightCm:cfg.heightCm,remainderFirst:cfg.remainderFirst};
            else delete b.seg.balcony;
         },{preserveLayout:true}))throw Error('Veranda hattını yeniden seçin.');
       }else B.setBay(b.id,cfg);
       d.close();if(plan){Studio.toast(remove?'Duvar kaldırıldı.':'Balkon duvarı '+cm(cfg.heightCm)+' cm.');return;}ModelInspector.close();RoofStudio.repaint();
       RoofStudio.notice(b.label+(remove?' · Duvar kaldırıldı.':' · Balkon duvarı '+cm(cfg.heightCm)+' cm. Giriş boşluğunu kontrol edin.'));
     }catch(e){report(e.message,true)}
   }
   function $(id){return document.getElementById(id)}
   pick.onchange=change;
   field('125').onclick=()=>{field('height').value=125;refresh()};
   field('height-all').onclick=()=>{
     try{
       if(owner!==level()||(plan?$('roofDialog').open:(!$('roofDialog').open||RoofStudio.currentMode()!=='3d')))return d.close();
       const message=B.applyHeight(val('height'),current().id);
       d.close();
       if(plan){Studio.toast(message);return}
       ModelInspector.close();RoofStudio.repaint();RoofStudio.notice(message);
     }catch(e){report(e.message,true)}
   };
   field('delete').onclick=()=>save(true);
   find('form').oninput=ev=>{if(ev.target!==pick)refresh()};
   find('form').onsubmit=e=>{e.preventDefault();save(false)};
   change();d.showModal();pick.focus({preventScroll:true});
 }
 return {add,balcony};
})();
