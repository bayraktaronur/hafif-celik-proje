/* Register before tool shortcuts. A group request is separate from rendering
   the group of a tool that has already been activated by the editor. */
let handlePlanGroupKey;
window.addEventListener('keydown',event=>handlePlanGroupKey?.(event),true);
window.planGroupController = function({groups,tabs,current,render}) {
 const byId=id=>document.getElementById(id);
 const tab=id=>byId('command-tab-'+id);
 const name=id=>groups.find(g=>g.id===id)?.name;
 const toolGroup={duvar:'build',kapi:'build',pencere:'build',veranda:'frame',fixture:'furnish','fixture-move':'furnish',counter:'furnish',text:'annotate',dimension:'annotate','wall-split':'edit','area-select':'edit','plan-paste':'edit'};
 const keys=new Map(groups.flatMap(g=>g.tools.filter(t=>t[3]).map(([id,label,,key])=>[key.toLowerCase(),{id,label,group:g.id}])));
 keys.set('l',keys.get('d'));
 const dialog=document.createElement('dialog');
 dialog.id='groupTransition';
 dialog.setAttribute('aria-labelledby','groupQuestion');
 dialog.setAttribute('aria-describedby','groupExplanation');
 dialog.innerHTML='<div class="gt-heading"></div><h2 id="groupQuestion">Yarım kalan çizim var</h2><p id="groupExplanation"></p><div class="gt-actions"><button type="button" id="groupDiscard">Vazgeç ve geç</button><button type="button" id="groupContinue" class="primary" autofocus>Devam et</button></div>';
 document.body.append(dialog);
 let next=null;
 function pending(){
  if(cizimAraci()&&(G.numBuf||(G.drawing&&planAnchorPending)))return G.tool==='duvar'?'Duvar':'Veranda sınırı';
  if(window.PostDraw?.pending)return PostDraw.mode==='beam'?'Kiriş':'Balkon duvarı';
  if(window.PlanDimensions?.pending||window.PSMeasure?.pending)return 'Ölçü';
  if(window.TextNotes?.pending)return 'Metin veya şekil';
  if(window.Fixtures?.pending)return 'Donatı yerleşimi';
  if(window.SingleWallMove?.active())return 'Duvar taşıma';
  if(window.ReferenceImages?.pending)return 'Referans ayarı';
  if(G.tool==='plan-paste')return 'Yapıştırma';
  if(G.tool==='area-select'&&window.PlanClipboard?.selecting)return 'Alan seçimi';
  return '';
 }
 function reset(){
  // Only transient command state. Do not restore an earlier project snapshot,
  // mutate the plan, clear selections or consume a step in Undo.
  window.PostDraw?.close();
  window.PSMeasure?.close();
  window.PlanDimensions?.cancel();
  window.WallSplit?.cancel();
  window.PlanLibraryUI?.close();
  window.PlanPanelEdit?.cancel();
  window.PlanClipboard?.endGesture();
  window.Kitchen?.cancel();
  window.ReferenceImages?.cancel();
  if(window.SingleWallMove?.active())SingleWallMove.cancel();
  G.numBuf='';G.lockAxis=G._ekKaydir=G.snapPt=G.snapNodeId=G.snapType=null;
  G.drawChain=false;G.drawStart=G.drawPreviewPt=null;
  lastPlanTool=null;planAnchorPending=false;
  if(G.tool!=='sec'||G.drawing)setTool('sec');
  else draw();
 }
 function request(id,run,focus=false,label=''){
  if(next||!name(id))return;
  if(id===current()&&(!run||!pending())){if(focus)tab(id).focus();run?.();return;}
  const change=()=>{
   reset();
   render(id);
   if(focus)tab(id).focus();
   run?.();
  };
  const draft=pending();
  if(!draft)return change();
  next=change;
  dialog.querySelector('.gt-heading').textContent=name(current())+' → '+(id===current()?label||'Yeni komut':name(id));
  byId('groupExplanation').textContent=draft+' işlemi henüz bitmedi. Devam ederseniz kaldığınız noktaya dönersiniz. Vazgeçerseniz yalnızca tamamlanmamış işlem silinir. Çizdiğiniz parçalar korunur.';
  dialog.showModal();
  byId('groupContinue').focus();
 }
 function resolve(discard){
  if(!next)return;
  const action=next;next=null;dialog.close();
  if(discard)action();
  else {document.activeElement?.blur();byId('cv').focus({preventScroll:true});draw();}
 }
 byId('groupContinue').onclick=()=>resolve(false);
 byId('groupDiscard').onclick=()=>resolve(true);
 dialog.oncancel=e=>{e.preventDefault();resolve(false);};
 const stop=e=>{e.stopImmediatePropagation();e.preventDefault();};
 // A tab must not reach the previous command's document click handler.
 window.addEventListener('click',e=>{
  const t=e.target.closest?.('.command-tabs [role=tab]');
  if(e.target.closest?.('#commandFind')){stop(e);window.CommandUI.openSearch();return;}
  const tool=e.target.closest?.('.command-panel button');
  if(tool&&!tool.disabled){
   const id=tool.closest('.command-panel').id.slice('command-panel-'.length);
   if(id!==current()||pending()){
    stop(e);
    request(id,()=>tool.click(),false,tool.innerText.trim().split('\n')[0]);
    return;
   }
  }
  if(!t||!tabs.contains(t))return;
  stop(e);request(t.id.slice('command-tab-'.length),null,true);
 },true);
 function onKey(e){
  if(dialog.open){
   e.stopImmediatePropagation();
   if(e.key==='Escape'){e.preventDefault();resolve(false);}
   else if(e.key==='Tab'){
    e.preventDefault();
    byId(document.activeElement===byId('groupContinue')?'groupDiscard':'groupContinue').focus();
   }else if(![' ','Enter'].includes(e.key)||e.repeat)e.preventDefault();
   return;
  }
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||document.body.dataset.singleView!=='plan'||!tabs.getClientRects().length||
     e.target.closest?.('input,textarea,select,[contenteditable=true],#planLibrary')||document.querySelector('dialog[open],.mbg.open'))return;
  const k=e.key;
  if(tabs.contains(e.target)&&['ArrowLeft','ArrowRight','Home','End',' ','Enter'].includes(k)){
   stop(e);
   const i=groups.findIndex(g=>g.id===current());
   const n=k==='Home'?0:k==='End'?groups.length-1:k==='ArrowLeft'?(i+groups.length-1)%groups.length:k==='ArrowRight'?(i+1)%groups.length:groups.findIndex(g=>tab(g.id)===e.target);
   if(n>=0)request(groups[n].id,null,true);
   return;
  }
  const cmd=keys.get(k.toLowerCase());
  if(cmd&&(cmd.group!==current()||pending())&&!G.dragging){
   stop(e);
   if(!e.repeat)request(cmd.group,()=>byId(cmd.id).click(),false,cmd.label);
  }
 }
 handlePlanGroupKey=onKey;
 return {request,toolGroup};
};
