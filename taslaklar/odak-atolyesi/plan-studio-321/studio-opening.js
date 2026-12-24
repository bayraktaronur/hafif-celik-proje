/* Load before any editor resources. Keep the workspace laid out while its
   menus, project recovery and canvas initialize, without exposing legacy UI. */
(function(){
 'use strict';
 const root=document.documentElement;
 let failed='',timer;
 try{
  if(window.tabMemory.getItem('plan.studio.layout.294')==='classic')root.setAttribute('data-start-dark','');
 }catch{}
 function onResourceError(e){
  const t=e.target;
  if(t?.tagName!=='SCRIPT'&&!(t?.tagName==='LINK'&&t.rel==='stylesheet'))return;
  const file=(t.src||t.href||'').split('?')[0].split('/').pop();
  if(file&&!failed)failed=file;
 }
 function notice(message,mode){
  const text=document.getElementById('studioStartText');
  if(!text)return;
  text.textContent=message;
  root.dataset.psStart=mode;
 }
 function finish(){
  clearTimeout(timer);
  window.removeEventListener('error',onResourceError,true);
  const body=document.body;
  const ready=window.Studio&&window.SingleStorey&&window.PlanDesk&&window.PlanAtelier&&
    window.ProjectReview&&body.classList.contains('single-storey')&&
    body.classList.contains('ps-simple')===body.classList.contains('at-light');
  if(failed||!ready){
   const reason=failed?failed+' yüklenemedi.':'Plan ekranı hazırlanamadı.';
   notice(reason+' Program dosyalarının aynı klasörde olduğunu kontrol edin.','error');
   return;
  }
  document.getElementById('studioOpening').remove();
  root.removeAttribute('data-ps-start');
  root.removeAttribute('data-start-dark');
 }
 window.addEventListener('error',onResourceError,true);
 window.addEventListener('load',()=>{
  // Restore the document first. Allow resize/fit and a canvas paint before reveal.
  requestAnimationFrame(()=>requestAnimationFrame(finish));
 },{once:true});
 timer=setTimeout(()=>notice('Dosyaların yüklenmesi bekleniyor.','slow'),15000);
 root.dataset.psStart='loading';
})();
