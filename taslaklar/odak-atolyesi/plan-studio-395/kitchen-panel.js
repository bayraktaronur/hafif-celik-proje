/* Shared property inspector for a worktop and its appliances. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),K=KitchenLayout;
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2});
 const icons={
  add:'M4 12h16M12 4v16',
  sink:'M3 5h18v15H3z M6 9h12v8H6z M12 3v8m-2 3h4',
  sinkDouble:'M2 5h20v15H2z M12 8v12 M5 9h4v7H5z M15 9h4v7h-4z',
  fridge:'M5 2h14v20H5z M5 10h14M8 6v2m0 5v3',
  dishwasher:'M4 3h16v18H4zM4 9h16M7 6h1m3 0h5M8 12h8',
  oven:'M3 3h18v18H3zM7 6h1m3 0h1m3 0h1M6 10h12v8H6z',
  coffeeMachine:'M5 4h14v16H5zM5 9h14M9 13v4h6v-4z',
  hob:'M3 3h18v18H3zM6 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  counter:'M2 5h20v4H2zM4 9v11h16V9M12 9v11m-4-8h1m6 0h1',
  up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',
  left:'M20 12H4m6-6-6 6 6 6',right:'M4 12h16m-6-6 6 6-6 6',
  reverse:'M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4',
  focus:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5M9 9h6v6H9z'
 };
 const svg=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+(icons[k]||icons.counter)+'"/></svg>';
 const escape=s=>String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
 let tab='layout',last='',fixed=true;
 const key=()=>G.seciliTip+'-'+G.secili?.id;
 const check=(k,label,on)=>'<label class="kpCheck"><input type="checkbox" id="'+k+'" '+(on?'checked':'')+'>'+label+'</label>';
 function choose(o,type='fixture',section='layout'){
  setTool('sec');G.secili=o;G.seciliTip=type;G.selSegs=[];tab=section;last=key();
  Studio.tab('properties');updateSidebar();draw();
  const scroll=document.querySelector('.inspector-scroll');if(scroll)scroll.scrollTop=0;
 }
 function zoom(c){
  const pts=[...c.points],m=K.model(c);if(m.f)pts.push(...CounterCut.footprint(m.f));
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
  const w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const k=Math.min(cv.clientWidth/(w+170),cv.clientHeight/(h+145));
  if(k>0){G.zoom=k/G.scale;G.pan={x:cv.clientWidth/2-(x+w/2)*k,y:cv.clientHeight/2-(y+h/2)*k};draw()}
 }
 function controls(host,div,f,pair){
  const lock=host.querySelector('#furnitureLock');
  const append=(node,section=div)=>{if(node)section.append(node)};
  const buttons=[...host.querySelectorAll('button[onclick*="Fixtures."]')];
  const actions=document.createElement('div');actions.className='kpActions';
  for(const btn of buttons){
   const cmd=btn.getAttribute('onclick').match(/Fixtures\.(\w+)/)?.[1];
   if(cmd==='resize')continue;
   if(pair&&['rotate','mirror','move'].includes(cmd))continue;
   if(f.locked&&cmd!=='copy'&&cmd!=='remove')btn.disabled=true;
   if(cmd==='remove')btn.classList.add('kpDanger');
   append(btn,actions);
  }
  if(lock)append(lock,actions);
  const edit=host.querySelector('#fixtureEditW');
  if(edit){
   const box=document.createElement('div');box.className='kpFields';
   for(const k of ['fixtureEditW','fixtureEditD'])append(host.querySelector('#'+k)?.closest('label'),box);
   div.append(box);append(buttons.find(b=>b.getAttribute('onclick').includes('resize')),div);
  }
  div.append(actions);
  if(!pair&&(!CounterFit.appliance(f)||!K.locate(f))){
   const old=host.querySelector('#fixtureAlignToggle')?.parentElement;
   if(old)for(const label of [old,old.nextElementSibling,old.nextElementSibling?.nextElementSibling])append(label);
  }
 }
 // This local disclosure must never invoke the building production workspace.
 function productionHint(id){
  const button=document.createElement('button'),note=document.createElement('div');
  button.type='button';button.textContent='İmalat';button.id=id;
  note.id=id+'Note';note.className='kpProductionHint';note.setAttribute('role','status');
  button.setAttribute('aria-controls',note.id);
  const show=open=>{
   button.setAttribute('aria-expanded',String(open));
   note.hidden=!open;note.textContent=open?'Henüz aktif değil':'';
  };
  button.onclick=()=>show(note.hidden);
  show(false);
  return {button,note,hide:()=>show(false)};
 }
 const menu=$('kitchenMenu');
 if(menu){
  const hint=productionHint('kitchenProduction');
  hint.button.className='sib';
  menu.querySelector('[data-close]').before(hint.button,hint.note);
  menu.addEventListener('close',hint.hide);
 }
 function build(){
  const host=$('sbSelIc'),s=G.secili,isFixture=G.seciliTip==='fixture';
  if(!s||!host||(!isFixture&&G.seciliTip!=='counter'))return;
  const m=K.locate(s);
  if(!m&&!['fridge','kitchenIsland','dishwasher','hob','sink','sinkDouble','coffeeMachine','oven'].includes(s.kind))return;
  if(last!==key()){last=key();tab='layout';fixed=true}
  const main=document.createElement('div');main.id='kitchenPane';
  const c=m?.c,f=m?.f,pair=f&&f.id===s.id;
  const shape=m?.flat?'Düz':m?.p.side==='u'?'U':'L';
  const title=isFixture?K.name(s):'Mutfak tezgâhı';
  const subtitle=isFixture?fmt(s.w)+' × '+fmt(s.d)+' cm · '+fmt(s.angle)+'°':shape+' · '+c.runs.map(r=>fmt(r.length)).join(' × ')+' cm';
  main.innerHTML='<header><span class="kpIcon">'+svg(isFixture?s.kind:'counter')+'</span><div><strong>'+escape(title)+'</strong><small>'+subtitle+'</small></div>'+
   (m?'<button type="button" id="kpFocus" aria-label="Mutfağa odaklan" title="Mutfağa odaklan">'+svg('focus')+'</button>':'')+'</header>';
  const body=document.createElement('div'),details=document.createElement('div');
  const notes=document.createElement('div');notes.id='kpNote';notes.setAttribute('role','status');notes.setAttribute('aria-live','polite');
  function error(text){const note=$('kpNote')||notes;note.textContent=text;note.hidden=!text}
  const hint=productionHint('kpProduction');
  if(m){
   const nav=document.createElement('nav');nav.setAttribute('aria-label','Mutfak düzeni');
   nav.innerHTML='<button data-tab="layout">Yerleşim</button><button data-tab="detail">'+(isFixture?'Ürün':'Ölçüler')+'</button>';
   main.append(nav);
   const show=()=>{
    body.hidden=tab!=='layout';details.hidden=!body.hidden;
    hint.hide();
    for(const b of nav.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab);
   };
   for(const b of nav.children)b.onclick=()=>{tab=b.dataset.tab;error('');show()};show();
   main.querySelector('#kpFocus').onclick=()=>KitchenCabinetUI.active(c)?KitchenCabinetUI.focus():zoom(c);
   nav.append(hint.button);
   main.append(hint.note,notes,KitchenCabinetUI.controls(c,m.i),body,details);
   const before=m.horizontal?'left':'up',after=m.horizontal?'right':'down';
   const ends=m.horizontal?['Sol uç','Sağ uç']:['Üst uç','Alt uç'];
   const endsLabel=m.horizontal?'Soldan sağa':'Yukarıdan aşağıya';
   const movable=m.flat&&!m.multiple;
   const run=m.flat?m.items:G.fixtures.filter(g=>CounterFit.appliance(g)&&CounterFit.inside(g,c));
   const sequence=run.filter(g=>g.kind!=='oven'||!CounterFit.partner(g));if(f)m.side<0?sequence.unshift(f):sequence.push(f);
   const action=(options)=>{
    try{
     const change=K.propose(m,{fixed,...options});
     if(!fixed&&change.next.fixtures.some(g=>K.pin(g)&&G.fixtures.some(a=>a.id===g.id&&Math.hypot(g.x-a.x,g.y-a.y)>.01))&&
       !confirm('Evye yeri değişecek. Gider konumunu da kontrol edin. Devam edilsin mi?')){updateSidebar();return}
     if(!K.commit(change))error('Yerleşim uygulanamadı. Ürün ve tesisat konumlarını kontrol edin.');
    }catch(ex){updateSidebar();error(ex.message)}
   };
   let html='<button type="button" class="kpCatalog">'+svg('add')+'Mutfak tefrişleri</button>';
   if(f&&!m.multiple){
    if(m.flat)html+='<div class="kpTitle">Buzdolabı konumu</div><div class="kpPair">'+[-1,1].map((n,i)=>'<button type="button" data-end="'+n+'" aria-pressed="'+(m.side===n)+'" '+(f.locked||!m.linked?'disabled':'')+'>'+svg(i?after:before)+ends[i]+'</button>').join('')+'</div>'+
     '<small>'+(f.locked?'Ürün bölümünden yer kilidini açın.':m.linked?'Ucu değiştirince ürün sırası tersine döner.':'Uç değiştirmek için tezgâha bağlayın.')+'</small>';
    html+='<div class="kpInline">'+check('kpLink','Tezgâha bağlı',m.linked)+'<label class="kpWidth">En<select id="kpWidth" aria-label="Buzdolabı eni" '+(f.locked?'disabled':'')+'>'+
     [...new Set([60,70,75,80,90,f.w])].sort((a,b)=>a-b).map(n=>'<option value="'+n+'" '+(f.w===n?'selected':'')+'>'+fmt(n)+' cm</option>').join('')+'</select></label></div>';
    if(!m.linked)html+='<small>Ara boşluk '+fmt(m.gap)+' cm · Buzdolabını duvar boyunca sürükleyin.</small>';
    if(!m.flat)html+='<small>Uç değiştirmek için Tezgâh ölçüleri bölümünden Düz seçin.</small>';
   }
   if(m.multiple)html+='<small>İki uçta da buzdolabı var. Yerleşimi değiştirmek için önce birini taşıyın.</small>';
   if(sequence.length){
    html+='<div class="kpLine"><b>'+(m.flat?'Ürün sırası':'Mutfak ürünleri')+'</b><small>'+(m.flat?endsLabel:shape+' tezgâh')+'</small></div>';
    for(const [i,g] of sequence.entries()){
     const j=run.indexOf(g),device=g===f;
     const title=g.kind==='oven'?'Fırın · tezgâh altı':K.name(g);
     html+='<div class="kpRow" data-active="'+(g.id===s.id)+'"><button class="kpPick" type="button" data-pick="'+i+'" title="Ürün özelliklerini aç">'+svg(g.kind)+'<span>'+escape(title)+'</span></button>';
     if(movable&&!device&&run.length>1){
      for(const dir of [-1,1]){
       const other=run[j+dir],disable=!other||g.locked||other.locked||CounterFit.partner(g)?.locked||CounterFit.partner(other)?.locked||fixed&&(K.pin(g)||K.pin(other));
       const hint=other?K.name(g)+' ile '+K.name(other)+' yer değiştir':'Sıra sınırı';
       html+='<button class="kpStep" type="button" data-j="'+j+'" data-dir="'+dir+'" aria-label="'+escape(hint)+'" title="'+escape(disable&&other?'Önce konum kilidini kaldırın.':hint)+'" '+(disable?'disabled':'')+'>'+svg(dir===-1?before:after)+'</button>';
      }
     }else html+='<small>'+fmt(g.w)+' cm</small>';
     html+='</div>';
     if(g.kind==='hob'){
      const oven=CounterFit.partner(g);
      html+='<button class="kpOven" type="button" data-hob="'+i+'" aria-label="'+(oven?'Ocak altındaki fırını düzenle':'Ocak altına fırın ekle')+'">'+
       svg(oven?'oven':'add')+'<span>'+(oven?'Ankastre fırın':'Altına fırın ekle')+'</span><small>'+(oven?'Ocak altı':'60 × 60 cm')+'</small></button>';
     }
    }
    if(movable&&run.some(K.pin)){
     html+=check('kpSink','Sıralarken evyeyi sabitle',fixed);
     if(fixed&&run.length===2)html+='<small>İki ürünün yerini değiştirmek için önce bu işareti kaldırın.</small>';
    }
    if(movable&&!f&&run.length>1)html+='<button type="button" id="kpReverse">'+svg('reverse')+'Sırayı ters çevir</button>';
   }
   html+='<button type="button" class="kpMeasure" id="kpMeasure">'+svg('counter')+'<span>Tezgâh ölçüleri</span><b>'+(m.flat?fmt(m.L)+' × '+fmt(m.D)+' cm':shape+' · '+c.runs.length+' kol')+'</b></button>';
   if(isFixture)html+='<button id="kpProduct" type="button">'+escape(title)+' özellikleri</button>';
   body.innerHTML=html;
   for(const b of body.querySelectorAll('[data-end]'))b.onclick=()=>{if(+b.dataset.end!==m.side)action({side:+b.dataset.end})};
   for(const b of body.querySelectorAll('[data-j]'))b.onclick=()=>action({swap:[+b.dataset.j,+b.dataset.j+Number(b.dataset.dir)]});
   for(const b of body.querySelectorAll('[data-pick]'))b.onclick=()=>choose(sequence[+b.dataset.pick],'fixture','detail');
   const bind=(id,fn,event='onclick')=>{const el=body.querySelector('#'+id);if(el)el[event]=fn};
   for(const b of body.querySelectorAll('[data-hob]'))b.onclick=()=>{
    const hob=sequence[+b.dataset.hob];
    try{choose(CounterFit.partner(hob)||K.addOven(hob),'fixture','detail')}catch(ex){error(ex.message)}
   };
   bind('kpLink',e=>action({connected:e.target.checked}),'onchange');
   bind('kpWidth',e=>action({width:+e.target.value}),'onchange');
   bind('kpSink',e=>{fixed=e.target.checked;updateSidebar()},'onchange');
   bind('kpReverse',()=>action({reverse:true}));
   bind('kpMeasure',()=>choose(c,'counter','detail'));
   bind('kpProduct',()=>{tab='detail';show()});
  }else main.append(hint.button,hint.note,notes,details);
  if(isFixture){
   if(pair){
    const caption=document.createElement('small');
    caption.textContent='Konum ve en için Yerleşim bölümünü kullanın. Buzdolabını planda duvar boyunca sürükleyebilirsiniz.';
    details.append(caption);
   }
   if(!m){
    const catalog=document.createElement('button');catalog.type='button';catalog.className='kpCatalog';
    catalog.innerHTML=svg('add')+'Mutfak tefrişleri';details.append(catalog);
    if(s.kind==='hob'&&G.fixtures.some(g=>g.kind==='kitchenIsland'&&CounterFit.inside(s,{points:CounterCut.footprint(g)}))){
     const button=document.createElement('button'),under=CounterFit.partner(s);button.type='button';button.className='kpOven';
     button.innerHTML=under?svg('oven')+'Ankastre fırın · Ocak altı':svg('add')+'Altına fırın ekle · 60 × 60 cm';
     button.onclick=()=>{
      try{choose(under||K.addOven(s),'fixture','detail')}catch(ex){error(ex.message)}
     };
     details.append(button);
    }
    if(s.kind==='kitchenIsland'){
     const ovens=G.fixtures.filter(g=>g.kind==='oven'&&CounterFit.inside(g,{points:CounterCut.footprint(s)}));
     for(const [i,g] of ovens.entries()){
      const select=document.createElement('button');select.type='button';select.className='kpOven';
      select.innerHTML=svg('oven')+'Ada altı fırın '+(i+1)+' · '+fmt(g.w)+' cm';
      select.onclick=()=>choose(g,'fixture','detail');details.append(select);
     }
    }
   }
   if(CounterFit.under(s)){
    const caption=document.createElement('small');
    caption.textContent=!K.front(s)?'Fırın köşede kalıyor. Taşı ile önü açık bir yere alın.':CounterFit.partner(s)?'Ocak altında. Ocağı taşıdığınızda fırın da taşınır.':'Tezgâh altında. Üstten görünmez, konumunu Taşı ile değiştirebilirsiniz.';
    details.append(caption);
   }
   if(['sink','sinkDouble','dishwasher'].includes(s.kind)){
    const port=document.createElement('button');port.id='kpDrain';port.className='kpOven';port.type='button';
    port.textContent='Gideri düzenle';port.onclick=()=>BathStudio.open(s);
    main.querySelector('header').after(port);
   }
   controls(host,details,s,pair);
  }else{
   const form=host.querySelector('#counterEdit');
   if(form){
    const help=host.querySelector('#ceHelp'),del=host.querySelector('#ceDelete');
    details.append(form);if(help)details.append(help);if(del){del.classList.add('kpDanger');details.append(del)}
    for(const field of form.querySelectorAll('input,select'))field.removeAttribute('style');
    if(m.flat&&m.linked){
     const original=form.onsubmit;
     form.onsubmit=e=>{
      if($('ceSide').value!=='none'||Math.abs(+$('ceD').value-m.D)>.001)return original(e);
      e.preventDefault();
      try{const res=K.propose(m,{length:+$('ceL').value});if(!K.commit(res))error('Ölçüleri kontrol edin.')}
      catch(ex){$('ceError').textContent=ex.message}
     };
    }
   }
  }
  for(const btn of main.querySelectorAll('.kpCatalog'))btn.onclick=()=>PlanLibraryUI.kitchen();
  host.replaceChildren(main);notes.hidden=true;
 }
 const old=window.updateSidebar;
 window.updateSidebar=function(){old();build()};
 function drawMove(ctx,q){
  const points=q.next.counters.find(c=>c.id===q.fridge.kitchenLink.counter).points;
  ctx.save();ctx.beginPath();
  points.forEach((p,i)=>{const a=toCv(p.x,p.y);i?ctx.lineTo(a.x,a.y):ctx.moveTo(a.x,a.y)});
  ctx.closePath();ctx.fillStyle='#14806824';ctx.strokeStyle='#08715d';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.restore();
 }
 window.KitchenPanel={choose,zoom,drawMove};
})();
