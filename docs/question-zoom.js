(function(root){
 'use strict';
 const levels=[5,10,15,25,35,50,75,100,125,150,175,200,250,300];
 function controls({capture=false,pan=false}={}){
  return '<div class="question-zoom-tools" role="group" aria-label="题目缩放" data-pet-capture-ui>'+
   '<button type="button" class="quiet" data-zoom-step="out" aria-label="缩小题目">−</button>'+
   '<button type="button" class="quiet" data-zoom-step="in" aria-label="放大题目">＋</button>'+
   '<button type="button" class="quiet" data-zoom-step="whole">适合整题</button>'+
   '<button type="button" class="quiet" data-zoom-step="fit" aria-label="恢复适合宽度">适合宽度</button>'+
   '<output data-zoom-value aria-live="polite">100%</output>'+
   (capture?'<button type="button" class="quiet" data-pet-zoom-capture>AI 框选</button>':'')+
   (pan?'<button type="button" class="quiet" data-zoom-pan aria-pressed="false">移动页面</button>':'')+'</div>';
 }
 function controlIn(group,selector){return Array.from(group.querySelectorAll(selector)).find(node=>node.closest('[data-question-zoom]')===group);}
 function fitWhole(group,viewport,surface,{move=false,bottom}={}){
  if(!surface?.getBoundingClientRect().width)return null;
  if(move)group.scrollIntoView({block:'start',inline:'nearest'});
  const size=percent=>{
   group.style.setProperty('--cl-zoom',percent+'%');
   return surface.getBoundingClientRect().height;
  };
  const fullHeight=size(100);
  const rect=viewport.getBoundingClientRect(),dialog=group.closest('dialog');
  const edge=Math.min(root.visualViewport?.height||root.innerHeight,dialog?.getBoundingClientRect().bottom??Infinity,bottom??Infinity);
  const available=Math.max(1,Math.floor(Math.min(viewport.clientHeight,edge-Math.max(0,rect.top)-9)));
  if(fullHeight<=available)return 100;
  // Measure the whole stack, including spacing between separate question images.
  let low=0.1,high=100;
  while(high-low>.1){
   const middle=(low+high)/2;
   if(size(middle)<=available)low=middle;else high=middle;
  }
  return Math.max(.1,Math.floor(low*10)/10);
 }
 function update(group,step,options={}){
  if(!group)return;
  const viewport=controlIn(group,'[data-zoom-viewport]');
  if(!viewport)return;
  const saved=Number(group.dataset.zoomLevel),value=saved>0?saved:100;
  // Keep the part being read in view while the sheet grows.
  const x=viewport.scrollLeft,y=viewport.scrollTop;
  const next=step==='whole'?fitWhole(group,viewport,controlIn(group,'[data-zoom-surface]'),options):
   step==='fit'?100:step==='in'?(levels.find(level=>level>value)??value):(levels.findLast(level=>level<value)??value);
  if(!next)return;
  group.dataset.zoomFit=step==='whole'?'whole':'';
  const anchorX=x?viewport.clientWidth/2:0,anchorY=y?viewport.clientHeight/2:0;
  group.dataset.zoomLevel=next;group.style.setProperty('--cl-zoom',next+'%');
  const output=controlIn(group,'[data-zoom-value]');
  if(output)output.textContent=next+'%';
  const out=controlIn(group,'[data-zoom-step="out"]'),inside=controlIn(group,'[data-zoom-step="in"]');
  if(out)out.disabled=next<=levels[0];
  if(inside)inside.disabled=next>=levels.at(-1);
  const reset=step==='fit'||step==='whole';
  if(reset||next!==value){
   viewport.scrollLeft=reset?0:Math.max(0,(x+anchorX)*next/value-anchorX);
   viewport.scrollTop=reset?0:Math.max(0,(y+anchorY)*next/value-anchorY);
  }
 }
 function refit(group){
  if(group?.dataset.zoomFit==='whole')update(group,'whole');
 }
 function pan(group,enabled){
  if(!group)return;
  group.classList.toggle('is-zoom-panning',enabled);
  const button=controlIn(group,'[data-zoom-pan]');
  if(button){
   button.setAttribute('aria-pressed',String(enabled));
   button.textContent=enabled?'继续框选':'移动页面';
  }
 }
 function start(){
  root.document.addEventListener('click',event=>{
   const button=event.target.closest('[data-zoom-step],[data-zoom-pan]');
   if(!button)return;
   const group=button.closest('[data-question-zoom]');
   if(!group)return;
   if(button.dataset.zoomStep)update(group,button.dataset.zoomStep,{move:button.dataset.zoomStep==='whole'});
   else pan(group,button.getAttribute('aria-pressed')!=='true');
  });
  for(const tools of root.document.querySelectorAll('[data-zoom-tools]')){
   tools.outerHTML=controls({pan:tools.hasAttribute('data-pan-tools')});
  }
  root.document.addEventListener('load',event=>{
   if(event.target.tagName==='IMG')refit(event.target.closest('[data-question-zoom]'));
  },true);
  let scheduled;
  const resize=()=>{
   if(scheduled)return;
   scheduled=root.requestAnimationFrame(()=>{
    scheduled=null;
    for(const group of root.document.querySelectorAll('[data-zoom-fit="whole"]')){
     const rect=group.getBoundingClientRect();
     if(rect.height&&rect.bottom>0&&rect.top<root.innerHeight)refit(group);
    }
   });
  };
  root.addEventListener('resize',resize);
  root.visualViewport?.addEventListener('resize',resize);
 }
 const api={controls,update,refit,pan,start};
 if(typeof module==='object'&&module.exports)module.exports=api;else{root.ChapterLabZoom=api;start();}
})(globalThis);
