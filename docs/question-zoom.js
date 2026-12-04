(function(root){
 'use strict';
 const levels=[50,75,100,125,150,175,200,250,300];
 function controls({capture=false,pan=false}={}){
  return '<div class="question-zoom-tools" role="group" aria-label="题目缩放" data-pet-capture-ui>'+
   '<button type="button" class="quiet" data-zoom-step="out" aria-label="缩小题目">−</button>'+
   '<button type="button" class="quiet" data-zoom-step="in" aria-label="放大题目">＋</button>'+
   '<button type="button" class="quiet" data-zoom-step="fit" aria-label="恢复适合宽度">适合宽度</button>'+
   '<output data-zoom-value aria-live="polite">100%</output>'+
   (capture?'<button type="button" class="quiet" data-pet-zoom-capture>AI 框选</button>':'')+
   (pan?'<button type="button" class="quiet" data-zoom-pan aria-pressed="false">移动页面</button>':'')+'</div>';
 }
 function controlIn(group,selector){return Array.from(group.querySelectorAll(selector)).find(node=>node.closest('[data-question-zoom]')===group);}
 function update(group,step){
  if(!group)return;
  const viewport=controlIn(group,'[data-zoom-viewport]');
  const saved=Number(group.dataset.zoomLevel),value=levels.includes(saved)?saved:100,index=levels.indexOf(value);
  const next=step==='fit'?100:levels[Math.max(0,Math.min(levels.length-1,index+(step==='in'?1:-1)))];
  if(!viewport||!next)return;
  // Keep the part being read in view while the sheet grows.
  const x=viewport.scrollLeft,y=viewport.scrollTop;
  const anchorX=x?viewport.clientWidth/2:0,anchorY=y?viewport.clientHeight/2:0;
  group.dataset.zoomLevel=next;group.style.setProperty('--cl-zoom',next+'%');
  const output=controlIn(group,'[data-zoom-value]');
  if(output)output.textContent=next+'%';
  controlIn(group,'[data-zoom-step="out"]').disabled=next===levels[0];
  controlIn(group,'[data-zoom-step="in"]').disabled=next===levels.at(-1);
  if(step==='fit'||next!==value){
   viewport.scrollLeft=step==='fit'?0:Math.max(0,(x+anchorX)*next/value-anchorX);
   viewport.scrollTop=step==='fit'?0:Math.max(0,(y+anchorY)*next/value-anchorY);
  }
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
   if(button.dataset.zoomStep)update(group,button.dataset.zoomStep);
   else pan(group,button.getAttribute('aria-pressed')!=='true');
  });
  for(const tools of root.document.querySelectorAll('[data-zoom-tools]')){
   tools.outerHTML=controls({pan:tools.hasAttribute('data-pan-tools')});
  }
 }
 const api={controls,update,pan,start};
 if(typeof module==='object'&&module.exports)module.exports=api;else{root.ChapterLabZoom=api;start();}
})(globalThis);
