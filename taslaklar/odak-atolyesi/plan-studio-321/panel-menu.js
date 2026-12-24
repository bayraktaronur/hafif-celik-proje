(()=>{
function centerWindowPanel(e){
 const R=pfRunOf(getSeg(e.segId)),r=R?.run,it=r?.items.find(i=>i.seg.id===e.segId);
 if(!it)return Studio.toast('Panel hattı bulunamadı.',true);
 const start=Math.max(r.s0,it.off),end=Math.min(r.L-r.s1,it.off+it.L),mid=(start+end)/2;
 const width=e.en===160?166:PF.PANEL;
 const side=(end-start-width)/2;
 if(e.en>width||side<-.001||side>.001&&side<10)return Studio.toast('Bu bölümde eşit yan parçalar için yeterli yer yok.',true);
 if(G.elemanlar.some(o=>o!==e&&o.segId===e.segId))return Studio.toast('Bu bölümde başka bir açıklık var. Panel sırasını elle düzenleyin.',true);
 const left=[];
 let rest=side;
 while(rest>PF.PANEL+.001){const piece=rest-PF.PANEL<10?PF.YARIM:PF.PANEL;left.push(piece);rest-=piece}
 if(rest>.001)left.push(rest);
 const parts=[...left,width,...left.slice().reverse()];
 const outside=(a,b)=>r.slots.map(p=>Math.min(b,p.b)-Math.max(a,p.a)).filter(w=>w>.001);
 const widths=[...outside(r.s0,start),...parts,...outside(end,r.L-r.s1)];
 if(widths.some(w=>w<9.999))return Studio.toast('Komşu bölümde 10 cm altı kesim oluşuyor.',true);
 const ok=Studio.edit(()=>{
 e.t=((it.rev?it.L-(mid-it.off):mid-it.off)-e.en/2)/it.L;
 Prefab.rebuildLayout(r,widths.map(w=>({w})),{moveOpenings:false,local:true});
 r.owner.pnlCfg.flexible=true;
 });
 if(ok)Studio.toast('Pencere paneli ortalandı · '+parts.map(w=>w.toLocaleString('tr-TR')).join(' + ')+' cm');
}

const menu=document.createElement('div');menu.id='openingActions';menu.hidden=true;document.body.append(menu);
const close=()=>{menu.hidden=true;menu.replaceChildren()};
let down;
window.addEventListener('pointerdown',ev=>{
 if(menu.contains(ev.target))return;
 close();down=ev.target===cv&&ev.button===2&&G.tool==='sec'&&!G.drawing?{x:ev.clientX,y:ev.clientY}:null
},true);
window.addEventListener('pointermove',ev=>{if(down&&Math.hypot(ev.clientX-down.x,ev.clientY-down.y)>4)down=null},true);
window.addEventListener('keydown',ev=>{if(!menu.hidden&&ev.key!=='Tab'){ev.stopPropagation();if(ev.key==='Escape')close()}},true);
window.addEventListener('blur',close);window.addEventListener('resize',close);
cv.addEventListener('wheel',close);
cv.addEventListener('contextmenu',ev=>{
 if(!down||G.drawing||Math.hypot(ev.clientX-down.x,ev.clientY-down.y)>4)return;
 down=null;
 const r=cv.getBoundingClientRect(),h=hitTestAll(ev.clientX-r.left,ev.clientY-r.top);
 const px=ev.clientX-r.left,py=ev.clientY-r.top;
 const opening=G.elemanlar.includes(h?.obj)?h.obj:null;
 const seg=opening?getSeg(opening.segId):hitTestSeg(px,py);
 const pair=isPref()&&seg&&seg.tip!=='veranda'?pfRunOf(seg):null;
 const run=pair?.run,it=pair?.item,pt=toCm(px,py);
 const along=run&&(opening?it.off+(it.rev?it.L*(1-opening.t)-opening.en/2:opening.t*it.L+opening.en/2):(pt.x-run.ax)*run.ux+(pt.y-run.ay)*run.uy);
 const index=run?run.slots.findIndex(p=>along>=p.a-.001&&along<=p.b+.001):-1;
 if(!opening&&index<0)return;
 ev.preventDefault();ev.stopImmediatePropagation();G.panning=false;
 Studio.tab('properties');
 if(opening){G.selSegs=[];G.selPanels=[];G.secili=opening;G.seciliTip='eleman';updateSidebar();draw()}
 else Prefab.select(run.owner.id,index);
 const e=G.secili,door=opening?.tip_==='kapi';
 const moves=()=>{
  if(index<0)return;
  const vertical=Math.abs(run.uy)>Math.abs(run.ux),sign=Math.sign(vertical?run.uy:run.ux);
  for(const side of [-1,1]){
   const dir=sign*side;
   const label=vertical?(side<0?'↑ Yukarı taşı':'↓ Aşağı taşı'):(side<0?'← Sola taşı':'→ Sağa taşı');
   const b=item(label,()=>{close();Prefab.moveNeighbor(run.owner.id,index,dir,opening?.id)});
   b.disabled=!run.slots[index+dir];
   b.title=b.disabled?'Bu yönde komşu panel yok':'Komşu panelle tüm açıklıkları birlikte değiştir';
  }
 };
 const fit=()=>{menu.style.left=Math.max(4,Math.min(ev.clientX,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(4,Math.min(ev.clientY,innerHeight-menu.offsetHeight-8))+'px'};
 const title=text=>{menu.replaceChildren();const t=document.createElement('strong');t.textContent=text;menu.append(t)};
 const item=(label,fn)=>{const b=document.createElement('button');b.textContent=label;menu.append(b);b.onclick=()=>{if(G.secili!==e||(opening&&!G.elemanlar.includes(e)))return close();fn()};return b};
 const properties=()=>{close();document.getElementById('sbSel').scrollIntoView({block:'nearest'})};
 const change=()=>{
 title(door?'Kapı değiştir':'Pencere değiştir');item('← Geri',main);
 const s=getSeg(e.segId),{L}=elemanSinir(e,s),center=e.t*L+e.en/2;
 for(const p of OpeningCatalog.filter(p=>p.tip_===e.tip_)){
 const a=center-p.en/2,b=a+p.en;
 const btn=item(p.ad+' · '+p.en+' × '+p.yuk,()=>{
 close();Studio.edit(()=>Object.assign(e,{en:p.en,yuk:p.yuk,t:a/L,catalogId:p.id,ad:p.ad},door?{kapiTip:p.kapiTip,hand:p.hand,mentese:(p.hand==='sol')===(kapiYan(e)>0)?'a':'b'}:{penTip:p.penTip}));updateSidebar();draw()
 });
 if(a<ucBosluk(s,s.n1)||b>L-ucBosluk(s,s.n2)||G.elemanlar.some(o=>o!==e&&o.segId===e.segId&&o.t*L<b&&o.t*L+o.en>a)){btn.disabled=true;btn.title='Bu konuma sığmıyor'}
 if(e.catalogId===p.id)btn.style.color='#71e0c2';
 }fit()
 };
 const main=()=>{
 menu.hidden=false;if(!opening){title('Panel · '+run.slots[index].w.toLocaleString('tr-TR')+' cm');item('Özellikler',properties);moves();fit();return}title((door?'Kapı':'Pencere')+' · '+e.en+' × '+e.yuk+' cm');
 item('Özellikler',properties);item('Değiştir ›',change);moves();if(!door&&isPref())item('Paneli duvarda ortala',()=>{close();centerWindowPanel(e)});
 if(door&&e.kapiTip!=='surme')item('Açılış yönünü çevir',()=>{close();kapiCevir('yan')});
 item('Sil',()=>{close();seciliSil()}).style.color='#ff9696';fit()
 };main()
},true)
})();
