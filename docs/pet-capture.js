(function(root){
 'use strict';
 function bounds(a,b,width,height){
  const clamp=(value,max)=>Math.max(0,Math.min(max,value));
  const left=Math.floor(clamp(Math.min(a.x,b.x),width)),top=Math.floor(clamp(Math.min(a.y,b.y),height));
  return {left,top,width:Math.ceil(clamp(Math.max(a.x,b.x),width))-left,height:Math.ceil(clamp(Math.max(a.y,b.y),height))-top};
 }
 function start(){
  const doc=root.document,$=id=>doc.getElementById(id);
  const composer=$('petCaptureComposer'),capture=$('petCaptureStart'),preview=$('petCapturePreview'),ask=$('petCaptureAsk'),hint=$('petCaptureHint'),overlay=$('petCaptureOverlay'),box=$('petCaptureBox');
  const panel=$('assistantPanel'),launch=$('assistantLaunch');
  const tools=$('petCaptureZoomTools'),pan=$('petCapturePan'),guide=$('petCaptureGuideText');
  let image=null,drag=null,source=null,modal=null,serial=0,zoomGroup=null,panning=false,mask=null,capturing=false;
  const previewHost=$('petCapturePreviewHost');
  const tutor=root.ChapterLabPetTutor.mount({button:ask,panel:$('petCaptureTutor'),pet:$('petCaptureAnimal'),bubble:$('petCaptureBubble'),result:$('petCaptureResult'),cancel:$('petCaptureStop'),follow:true,getSelection:()=>image?{image,text:''}:null});
  const point=e=>({x:e.clientX,y:e.clientY});
  function setPan(value){
   panning=value;overlay.classList.toggle('is-capture-panning',value);
   if(mask)mask.classList.toggle('is-capture-pan-mask',value);
   pan.textContent=value?'继续框选':'移动页面';
   pan.setAttribute('aria-pressed',String(value));
   guide.textContent=value?'滚动题目到所需位置，再点继续框选':'拖动框选完整题干和图表';
   box.hidden=true;
  }
  function openSelection(dialog=null,group=null){
   if(!overlay.hidden||capturing)return;
   ++serial;image=null;previewHost.hidden=true;ask.hidden=true;drag=null;
   modal=dialog;source=dialog||doc.body;
   if(dialog?.id==='pdfViewerDialog'&&!group)group=$('pdfOriginalView').hidden?$('pdfCropView'):$('pdfOriginalView');
   zoomGroup=group;
   mask=group?.id==='pdfOriginalView'?group:null;
   tools.hidden=!zoomGroup;
   if(dialog){dialog.append(composer,overlay);composer.classList.add('pet-capture-modal');}
   composer.hidden=true;
   panel.style.visibility='hidden';overlay.hidden=false;setPan(false);overlay.focus({preventScroll:true});
  }
  function restoreComposer(){
   panel.style.visibility='';composer.hidden=false;
   if(!modal&&!panel.hidden&&capture.isConnected)capture.focus();
  }
  function stop(){
   ++serial;capturing=false;overlay.hidden=true;drag=null;setPan(false);mask=null;restoreComposer();hint.textContent='已取消框选。';
  }
  capture.onclick=()=>openSelection(modal,zoomGroup);
  pan.onclick=()=>{if(!drag)setPan(!panning);};
  tools.addEventListener('click',event=>{
   const step=event.target.closest('[data-capture-zoom]')?.dataset.captureZoom;
   if(step&&!drag){
    const whole=step==='whole';
    root.ChapterLabZoom.update(zoomGroup,step,{move:whole,bottom:whole?pan.closest('.pet-capture-guide').getBoundingClientRect().top:undefined});
    setPan(!whole);
   }
  });
  doc.addEventListener('click',event=>{
   const button=event.target.closest('[data-pet-zoom-capture]');
   if(!button)return;
   openSelection(button.closest('dialog'),button.closest('[data-question-zoom]'));
  });
  const check=$('petLocalCheck'),connection=$('petLocalConnection');
  const select=$('petAIMode'),cloudNotice=$('petCloudNotice'),setup=check.closest('.pet-local-setup');
  if(root.ChapterLabCloudAI?.enabled()){
   $('petCloudControls').hidden=false;
   const update=(message='')=>{
    const mode=root.ChapterLabPetTutor.mode();
    select.value=mode;setup.hidden=mode!=='local';
    cloudNotice.textContent=message||(mode==='local'?'截图只交给这台电脑的本机 AI。':'只把已确认的题目截图和题目文字发给 Cloudflare 的模型。');
   };
   select.onchange=()=>{try{root.ChapterLabPetTutor.chooseMode(select.value);update();}catch(error){update(error.message);}};
   update();
  }
  check.onclick=async()=>{
   check.disabled=true;connection.textContent='正在连接本机 AI…';
   try{
    const status=await root.ChapterLabPetTutor.check();
    connection.textContent=!status.ready?'已连接。模型正在加载，请稍候再试。':status.background?'本机解题搭档已就绪，支持后台解题。':'已连接旧版。请用新版启动器启用后台解题。';
   }
   catch(error){connection.textContent=error.message;}
   finally{check.disabled=false;}
  };
  for(const id of ['pdfViewerDialog','assistantQuestionDialog','previewDialog']){
   const dialog=$(id),entry=dialog.querySelector('[data-pet-capture-entry]');
   if(entry)entry.onclick=()=>openSelection(dialog,Array.from(dialog.querySelectorAll('[data-question-zoom]')).find(group=>group.querySelector('[data-question-visual]'))||null);
   dialog.addEventListener('close',()=>{if(modal!==dialog)return;stop();image=null;previewHost.hidden=true;ask.hidden=true;panel.querySelector('.assistant-heading').after(composer);doc.body.append(overlay);composer.classList.remove('pet-capture-modal');modal=null;zoomGroup=null;});
  }
  $('petCaptureDismiss').onclick=()=>{++serial;image=null;previewHost.hidden=true;ask.hidden=true;composer.hidden=Boolean(modal);hint.textContent='框选一道题，桌宠会给出解法和知识点。';};
  function draw(rect){Object.assign(box.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});box.hidden=false;}
  overlay.addEventListener('pointerdown',e=>{
   if(panning||e.button!==0||e.target.closest('button')||drag)return;
   drag={id:e.pointerId,start:point(e)};overlay.setPointerCapture(e.pointerId);draw(bounds(drag.start,drag.start,root.innerWidth,root.innerHeight));
  });
  overlay.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)draw(bounds(drag.start,point(e),root.innerWidth,root.innerHeight));});
  overlay.addEventListener('pointercancel',stop);
  overlay.addEventListener('pointerup',async e=>{
   if(drag?.id!==e.pointerId)return;
   const rect=bounds(drag.start,point(e),root.innerWidth,root.innerHeight);drag=null;
   if(rect.width<24||rect.height<24){box.hidden=true;return;}
   const request=++serial,target=source,base=target.getBoundingClientRect();
   capturing=true;overlay.hidden=true;setPan(false);mask=null;
   const x=Math.max(rect.left,Math.ceil(base.left)),y=Math.max(rect.top,Math.ceil(base.top));
   const width=Math.min(rect.left+rect.width,Math.floor(base.right))-x,height=Math.min(rect.top+rect.height,Math.floor(base.bottom))-y;
   try{
    if(width<24||height<24)throw Error('请在题目区域内框选完整题目。');
    const render=root.html2canvas;
    if(!render)throw Error('截图组件未加载，请刷新后重试。');
    const shot=await render(target,{x:x-base.left,y:y-base.top,width,height,scale:Math.min(2,2400/Math.max(width,height)),backgroundColor:'#ffffff',logging:false,useCORS:true,imageTimeout:4000,ignoreElements:el=>Boolean(el.closest('[data-pet-capture-ui], #studyAssistant'))});
    if(request!==serial)return;
    image=shot;preview.width=shot.width;preview.height=shot.height;preview.getContext('2d').drawImage(shot,0,0);
    previewHost.hidden=false;root.ChapterLabZoom.update(previewHost,'fit');
    capturing=false;restoreComposer();ask.hidden=false;hint.textContent='核对截图是否包含完整题干和图表，再点解题。';ask.focus();ask.scrollIntoView({block:'nearest'});
   }catch(error){if(request===serial){capturing=false;restoreComposer();hint.textContent=error.message||'无法截取题目，请重试。';}}
  });
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden){e.preventDefault();e.stopImmediatePropagation();stop();}},true);
  $('petCaptureCancel').onclick=stop;
  launch.addEventListener('click',tutor.refresh);
 }
 const api={start,bounds};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabPetCapture=api;
})(globalThis);
