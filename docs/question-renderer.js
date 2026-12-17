/* MIT License · Chapter Lab contributors. Load and render source PDFs in the visitor's browser. */
(function(root){
 'use strict';
 const documents=new Map(),pending=new Map(),images=new Map(),loadStates=new Map();
 const listeners=new Set(),queue=[],generated=new WeakSet();
 function canReload(q){return !q.images.length||generated.has(q.images);}
 const touch=(root.navigator?.maxTouchPoints||0)>0;
 function deadline(promise,ms,cancel){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{
   timer=setTimeout(()=>{reject(new Error('PDF_TIMEOUT'));cancel?.();},ms);
  })]).finally(()=>clearTimeout(timer));
 }
 let running=0,libraryPromise;
 function notify(q,status,error='',preview=[]){
  const state={status,error,preview};
  loadStates.set(q.id,state);
  for(const listener of listeners)listener(q.id,state);
 }
 function schedule(work){
  return new Promise((resolve,reject)=>{queue.push({work,resolve,reject});drain();});
 }
 function drain(){
  while(running<(touch?1:2)&&queue.length){
   const task=queue.shift();running++;
   Promise.resolve().then(task.work).then(task.resolve,task.reject).finally(()=>{running--;drain();});
  }
 }
 function library(){
  if(!libraryPromise){
   libraryPromise=import(new URL('vendor/pdfjs/pdf.min.mjs',document.baseURI).href).then(pdfjs=>{
    pdfjs.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
    return pdfjs;
   }).catch(error=>{libraryPromise=null;throw error;});
  }
  return libraryPromise;
 }
 async function download(url){
  for(let attempt=0;attempt<2;attempt++){
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),attempt?45000:20000);
   try{
    const response=await fetch(url,{mode:'cors',credentials:'omit',signal:controller.signal,cache:attempt?'reload':'default'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw new Error('Not a PDF');
    return bytes;
   }catch(error){
    if(attempt||/^HTTP 4/.test(error.message))throw new Error('PDF_DOWNLOAD');
   }finally{clearTimeout(timeout);}
  }
 }
 async function acquire(url){
  if(new URL(url).protocol!=='https:')throw new Error('Invalid source PDF address');
  let entry=documents.get(url);
  if(!entry){
   entry={uses:0,lastUsed:Date.now(),promise:null};
   entry.promise=deadline(library(),35000).then(async pdfjs=>{
    const bytes=await download(url);
    const task=pdfjs.getDocument({data:bytes,cMapUrl:new URL('vendor/pdfjs/cmaps/',document.baseURI).href,cMapPacked:true,standardFontDataUrl:new URL('vendor/pdfjs/standard_fonts/',document.baseURI).href,wasmUrl:new URL('vendor/pdfjs/wasm/',document.baseURI).href,isEvalSupported:false,...(touch?{isOffscreenCanvasSupported:false,isImageDecoderSupported:false}:{})});
    return deadline(task.promise,30000,()=>task.destroy().catch(()=>{}));
   }).catch(error=>{if(documents.get(url)===entry)documents.delete(url);throw error;});
   documents.set(url,entry);
  }
  entry.uses++;entry.lastUsed=Date.now();
  try{return {entry,pdf:await entry.promise};}
  catch(error){entry.uses--;throw error;}
 }
 function release(entry){
  entry.uses--;entry.lastUsed=Date.now();
  if(entry.failed&&!entry.uses)entry.promise.then(pdf=>pdf.destroy()).catch(()=>{});
  const unused=[...documents.entries()].filter(([,item])=>!item.uses).sort((a,b)=>a[1].lastUsed-b[1].lastUsed);
  while(documents.size>(touch?2:6)&&unused.length){
   const [url,item]=unused.shift();documents.delete(url);
   item.promise.then(pdf=>pdf.destroy()).catch(()=>{});
  }
 }
 // A successful canvas export is not enough. Check that this browser can
 // actually decode the image and that it contains visible marks.
 async function checkedImage(canvas,compact){
  let src;
  if(compact)src=canvas.toDataURL('image/jpeg',.94);
  else{
   const blob=await deadline(new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92)),8000);
   if(!blob?.size)throw new Error('PDF_IMAGE');
   src=URL.createObjectURL(blob);
  }
  const img=new Image(),sample=document.createElement('canvas');
  try{
   await deadline(new Promise((resolve,reject)=>{
    img.onload=resolve;img.onerror=()=>reject(new Error('PDF_IMAGE'));img.src=src;
   }),8000);
   if(!img.naturalWidth)throw new Error('PDF_IMAGE');
   sample.width=Math.min(canvas.width,256);sample.height=Math.min(canvas.height,320);
   const ctx=sample.getContext('2d',{willReadFrequently:true});
   if(!ctx)throw new Error('PDF_CANVAS');
   ctx.drawImage(img,0,0,sample.width,sample.height);
   const pixels=ctx.getImageData(0,0,sample.width,sample.height).data;
   for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3] && Math.min(pixels[i],pixels[i+1],pixels[i+2])<250)return src;
   }
   throw new Error('PDF_BLANK');
  }catch(error){
   if(!compact)URL.revokeObjectURL(src);
   throw error;
  }finally{img.onload=img.onerror=null;sample.width=sample.height=1;}
 }
 async function draw(page,part,compact){
  const scale=compact?1.25:1.75;
  const base=page.getViewport({scale:1});
  const geometry=root.ChapterLabGeometry.cropGeometry(part.exact?part.box:root.ChapterLabGeometry.expandPageStart(part.box),base.width,base.height,scale);
  const canvas=document.createElement('canvas');
  canvas.width=geometry.width;canvas.height=geometry.height;
  try{
   const canvasContext=canvas.getContext('2d',{alpha:false});
   if(!canvasContext)throw new Error('PDF_CANVAS');
   const task=page.render({canvasContext,viewport:page.getViewport({scale}),transform:geometry.transform,background:'rgb(255,255,255)'});
   await deadline(task.promise,25000,()=>task.cancel());
   return await checkedImage(canvas,compact);
  }finally{canvas.width=canvas.height=1;}
 }
 async function renderPart(pdf,part,sourceUrl,compact){
  const key=sourceUrl+'#'+part.page+':'+part.box.join(',')+':'+!!part.exact;
  if(!compact&&images.has(key))return images.get(key);
  const page=await deadline(pdf.getPage(part.page),20000);
  try{
   let src;
   try{src=await draw(page,part,compact);}
   catch(error){
    if(compact||error.message==='PDF_TIMEOUT')throw error;
    page.cleanup();
    src=await draw(page,part,true);
   }
   images.set(key,src);
   return src;
  }finally{page.cleanup();}
 }
 async function render(q,compact){
  notify(q,'loading');
  const sources=new Map();
  try{
   const rendered=[];
   for(const part of q.parts){
    const url=part.qp||q.renderQp||q.qp;
    if(!sources.has(url))sources.set(url,await acquire(url));
    // P2 and FP2 matrices on the first line can extend above the question number.
    const first=part===q.parts[0] && !part.exact && /^oxford-aqa-international-(?:mathematics-\d{4}-\d\d-P2|furthermathematics-\d{4}-\d\d-FP2)$/.test(q.paperId);
    const box=part.box;
    const crop=first && box[1]>45 && box[1]<140 ? {...part,box:[box[0],45,box[2],box[3]]} : part;
    const {entry,pdf}=sources.get(url);
    try{rendered.push(await renderPart(pdf,crop,url,compact));}
    catch(error){
     if(documents.get(url)===entry)documents.delete(url);
     entry.failed=true;
     throw error;
    }
    // Only complete sets enter q.images, which also controls printing.
    if(rendered.length<q.parts.length)notify(q,'loading','',rendered.slice());
   }
   if(!q.images.length){q.images=rendered;generated.add(rendered);}
   notify(q,'ready');return q.images;
  }finally{for(const {entry} of sources.values())release(entry);}
 }
 function load(q,{compact=false}={}){
  if(pending.has(q.id))return pending.get(q.id);
  if(compact&&canReload(q))q.images=[];
  if(q.images.length){notify(q,'ready');return Promise.resolve(q.images);}
  notify(q,'loading');
  const request=schedule(()=>render(q,compact)).catch(error=>{
   console.warn('Question source PDF could not be rendered',q.id,error);
   const preview=loadStates.get(q.id)?.preview||[];
   const page=q.parts[preview.length]?.page;
   const reason=error.message==='PDF_DOWNLOAD'?'未能下载原卷，请检查网络后重试。':
    error.message==='PDF_TIMEOUT'?'载入超时，请重试。':'未能显示题图，请重试或查看原卷。';
   notify(q,'error',(page?'原卷第 '+page+' 页 · ':'')+reason,preview);
   throw error;
  }).finally(()=>pending.delete(q.id));
  pending.set(q.id,request);return request;
 }
 root.ChapterLabQuestions={load,canReload,state:id=>loadStates.get(id)||{status:'idle',error:''},subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}};
})(typeof globalThis!=='undefined'?globalThis:this);
