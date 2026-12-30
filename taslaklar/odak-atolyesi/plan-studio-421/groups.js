window.PlanGroups=(()=>{
 const $=k=>document.getElementById(k);
 function start(id){
  const which={'t-frame-post':'add','t-frame-opening':'opening','t-frame-beam':'beam','t-frame-wall':'wall','t-frame-area':'area'}[id];
  if(id==='t-roof-plan')return (document.querySelector('[data-at="roof"]')||$('single-roof')).click();
  if(!isPref())return Studio.toast('Bu araç prefabrik çizimde kullanılır.');
  if(which)return PostDraw.open(which);
  if(id==='t-exterior')return FacadeWood.open();
  if(id==='t-air')return GableVents.open();
 }
 return {start};
})();
(()=>{
 const small=matchMedia('(max-width:759px)');
 const b=document.createElement('button');b.id='compactDetail';b.type='button';b.textContent='Özellikler';
 const close=()=>document.body.classList.remove('mobile-detail');
 b.onclick=()=>document.body.classList.toggle('mobile-detail');
 document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.inspector,#compactDetail'))close()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 function setup(){document.querySelector('#atDock')?.append(b)}
 if(document.readyState==='loading')window.addEventListener('load',setup);else setup();
 small.addEventListener('change',close);
})();
