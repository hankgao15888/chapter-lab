(function(root){
 'use strict';
 const local='http://127.0.0.1:18769';
 const cloudModes=['standard','deep','long'];
 const modeButtons={standard:'开始题目快解',deep:'开始难题详解',long:'开始整题详解'};
 async function request(path,{fetcher=root.fetch,signal,...init}={}){
  try{return await fetcher(local+path,{...init,signal,credentials:'omit',redirect:'error',cache:'no-store',targetAddressSpace:'loopback'});}
  catch(error){if(signal?.aborted)throw error;throw Error('连不上本机 AI。请启动 Chapter Lab 本地 AI，并允许网站访问本机网络。');}
 }
 async function check(){
  const response=await request('/health',{signal:AbortSignal.timeout(4500)});
  const status=response.ok?await response.json():null;
  if(status?.service!=='chapter-lab-local-ai'||![1,2,3,4].includes(status.version))throw Error('本机 AI 助手版本不匹配，请使用新版启动器。');
  return {ready:Boolean(status.ready),background:status.version===4};
 }
 function encodeQuestion({image,text,tier}){
  if(!image?.width||!image.height||typeof image.toDataURL!=='function')throw Error('请先框选并确认题目截图。');
  let canvas=image;
  const cloud=cloudModes.includes(tier);
  const scale=Math.min(1,(cloud?2400:1400)/Math.max(image.width,image.height),Math.sqrt((cloud?1800000:1000000)/(image.width*image.height)));
  if(scale<1){
   canvas=root.document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
   const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  }
  let jpeg=canvas.toDataURL('image/jpeg',.9);
  if(jpeg.length>2700000)jpeg=canvas.toDataURL('image/jpeg',.78);
  if(jpeg.length>2700000)throw Error('截图文件过大，请重新框选，去掉题目四周无关的内容。');
  return JSON.stringify({image:jpeg,text:String(text||'').slice(0,3500),...(cloud&&{tier})});
 }
 async function readResponse(response){
  let value;try{value=await response.json();}catch{throw Error('本机 AI 没有返回完整数据，请重试。');}
  if(!response.ok)throw Error(typeof value?.error==='string'?value.error:'本机 AI 暂时无法解题。');
  return value;
 }
 function readAnswer(value){
  const explanations=Array.isArray(value?.explanations)?value.explanations.filter(row=>typeof row?.part==='string'&&typeof row.english==='string'&&typeof row.reason==='string'):[];
  if(typeof value?.solution!=='string'||(!value.solution.trim()&&!explanations.length)||!Array.isArray(value.knowledge)||!value.knowledge.every(item=>typeof item==='string'))throw Error('没有生成完整解析，请重新框选后重试。');
  const answer={approach:typeof value.approach==='string'?value.approach:'',solution:value.solution,explanations,explanationNote:typeof value.explanationNote==='string'?value.explanationNote.slice(0,400):'',knowledge:value.knowledge};
  if(typeof value.solutionNote==='string'&&value.solutionNote.trim())answer.solutionNote=value.solutionNote.slice(0,400);
  return answer;
 }
 async function solve({signal,fetcher,...selection}){
  return readAnswer(await readResponse(await request('/v1/solve',{fetcher,signal,method:'POST',headers:{'Content-Type':'application/json'},body:encodeQuestion(selection)})));
 }
 const taskIdPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 const oldLengthError=error=>/解析超过长度上限|解析超出本地模型的输出长度/.test(error);
 function createTaskClient({key,storage,fetcher,transport,makeId=()=>root.crypto.randomUUID()}){
  let inMemoryId;
  function getId(){
   let id;
   try{id=storage.getItem(key);}catch{}
   return taskIdPattern.test(id||'')?id:inMemoryId;
  }
  async function send(id,method,body,onRejected){
   const signal=AbortSignal.timeout(method==='POST'?15000:5000);
   let response;
   const path='/v1/jobs/'+id,init={method,signal,...(body&&{headers:{'Content-Type':'application/json'},body})};
   try{response=transport?await transport(path,init):await request(path,{...init,fetcher});}
   catch(e){if(signal.aborted)throw Error('AI 暂时没有响应，重新打开桌宠可查看任务状态。');throw e;}
   if(!response.ok)onRejected?.();
   if(response.status===404){
    if(method==='POST')throw Error(transport?'云端没有找到这项任务，请重新提交。':'请用新版 Windows 启动器运行本机 AI，启用后台解题。');
    await response.body?.cancel();return null;
   }
   const task=await readResponse(response);
   if(task.status==='done')return {status:task.status,answer:readAnswer(task.answer)};
   if(task.status==='failed'&&typeof task.error==='string')return {status:task.status,error:task.error,...(oldLengthError(task.error)&&{oldLengthResult:true})};
   if(task.status==='running'||task.status==='cancelled')return {status:task.status,...(typeof task.progress==='string'&&{progress:task.progress})};
   throw Error('本机 AI 返回的任务状态无法识别。');
  }
  return {
   async submit(selection){
    const body=encodeQuestion(selection);
    const previous=getId();
    let id=transport?null:previous;
    if(!id){
     id=inMemoryId=makeId();
     // Store the lookup key before sending so a reload can recover an accepted task.
     try{storage.setItem(key,id);}catch{}
    }
    const task=await send(id,'POST',body,transport?()=>{
     inMemoryId=previous;
     try{if(previous)storage.setItem(key,previous);else storage.removeItem?.(key);}catch{}
    }:undefined);
    try{storage.setItem(key,id);}catch{}
    return task;
   },
   async read(){const id=getId();return id?send(id,'GET'):null;},
   async cancel(){const id=getId();return id?send(id,'DELETE'):null;}
  };
 }
 let client,clients,mode='local',modeKey,task,action='',connection='',timer,revision=0,checking=false;
 const taskClient=mode=>clients[mode==='local'?'local':'cloud'];
 function chooseMode(next){
  if(next===mode)return;
  if((next!=='local'&&!cloudModes.includes(next))||!taskClient(next)||action||task?.status==='running')throw Error('请在当前任务完成或取消后切换。');
  const nextClient=taskClient(next);
  mode=next;
  if(client!==nextClient){client=nextClient;++revision;task=null;connection='';}
  try{root.localStorage.setItem(modeKey,mode);}catch{}
  renderViews();void refresh();
 }
 const views=new Set();
 const renderViews=()=>views.forEach(render=>render());
 function schedule(){
  clearTimeout(timer);
  if(!action&&task?.status==='running')timer=setTimeout(refresh,2500);
 }
 async function refresh(){
  if(action||checking)return;
  checking=true;
  const mark=revision;
  try{
   const current=await client.read();
   if(mark!==revision)return;
   if(task?.status!=='running'||current?.status!=='running'||task?.progress!==current?.progress||connection){
    task=current??(task?.status==='running'?{status:'failed',error:'任务已过期或服务已重新启动，请重新框选题目。'}:null);
    connection='';renderViews();
   }
  }catch(e){if(mark===revision&&connection!==e.message){connection=e.message;renderViews();}}
  finally{checking=false;if(mark!==revision&&!action)void refresh();else schedule();}
 }
 async function change(nextAction,operation,onError){
  if(action)return;
  ++revision;action=nextAction;connection='';renderViews();
  try{task=await operation();}
  catch(e){onError(e.message);}
  finally{action='';renderViews();schedule();}
 }
 function answerText(element,value){
  if(root.ChapterLabPetMath)root.ChapterLabPetMath.render(element,value);
  else element.textContent=value;
  return element;
 }
 function paintAnswer(answer,add,{reviewed=false}={}){
  const mathParagraph=value=>answerText(add('p',''),value);
  if(answer.solution){add('h4',answer.solutionNote?'已生成的解析':'具体解题过程');mathParagraph(answer.solution);}
  if(answer.solutionNote)add('p',answer.solutionNote);
  if(answer.approach&&answer.approach!==answer.solution){add('h4','解题思路');mathParagraph(answer.approach);}
  for(const row of answer.explanations){
   add('h4',row.part?'解释题 · '+row.part:'解释题');
   add('strong','英文作答');mathParagraph(row.english).lang='en';
   add('strong','中文原因');mathParagraph(row.reason).lang='zh-CN';
  }
  if(answer.explanationNote)add('p',answer.explanationNote);
  if(answer.knowledge.length){add('h4','用到的知识点');const list=add('ul','');for(const item of answer.knowledge){const li=root.document.createElement('li');list.append(answerText(li,item));}}
  else if(!answer.solutionNote)add('p','题目信息不足时，请重新框选完整题干。');
  if(!reviewed)add('small','AI 解析仅供参考，请核对公式、图表和计算结果。');
 }
 function showReviewed(container,value){
  container.replaceChildren();
  const title=root.document.createElement('strong');title.textContent='已核对解析 · 不消耗 AI 额度';container.append(title);
  paintAnswer(value,(tag,text)=>{const node=root.document.createElement(tag);node.textContent=text;container.append(node);return node;},{reviewed:true});
 }
 function mount({button,panel,pet,bubble,result,cancel,getSelection,follow=false}){
  if(!client){
   const key='chapterlab-pet-task-v1:'+(root.ChapterLabAuth?.currentStudent()?.trim().toLowerCase()||'local');
   const storage={getItem:key=>root.localStorage.getItem(key),setItem:(key,value)=>root.localStorage.setItem(key,value),removeItem:key=>root.localStorage.removeItem(key)};
   modeKey=key+':mode';
   clients={local:createTaskClient({key,storage})};
   if(root.ChapterLabCloudAI?.enabled()){
    clients.cloud=createTaskClient({key:key+':cloud',storage,transport:root.ChapterLabCloudAI.request});
    try{const stored=storage.getItem(modeKey);mode=stored==='local'||cloudModes.includes(stored)?stored:'standard';}catch{mode='standard';}
   }
   client=taskClient(mode);
   root.addEventListener('pageshow',refresh);
   root.addEventListener('focus',refresh);
   root.addEventListener('storage',event=>{if(event.key===key||event.key===key+':cloud')refresh();});
  }
  let visible=follow,notice='';
  const modeNotice=!follow&&clients.cloud?root.document.createElement('p'):null;
  if(modeNotice){
   modeNotice.className='pdf-local-note';
   modeNotice.textContent='这道题的截图和题目文字会交给 Cloudflare 的模型处理。';
   button.before(modeNotice);
  }
  function render(){
   if(modeNotice)modeNotice.hidden=mode==='local';
   if(clients.cloud)button.textContent=modeButtons[mode]||(follow?'开始解题':'让桌宠解题');
   const running=task?.status==='running',thinking=running||action==='submit';
   button.disabled=Boolean(action||running);
   panel.hidden=!visible||!Boolean(task||action||notice||connection);
   if(panel.hidden)return;
   panel.classList.toggle('is-thinking',thinking);
   cancel.hidden=!running;cancel.disabled=Boolean(action);
   const custom=root.document.getElementById('assistantPetPicture');
   pet.replaceChildren();
   if(custom&&!custom.hidden&&custom.src){const img=root.document.createElement('img');img.src=custom.src;img.alt='';pet.append(img);}
   else{const frog=root.document.getElementById('assistantDefaultPet')?.cloneNode(true);if(frog){frog.removeAttribute('id');frog.hidden=false;pet.append(frog);}else pet.textContent='🐸';}
   result.replaceChildren();
   const add=(tag,value)=>{const el=root.document.createElement(tag);el.textContent=value;result.append(el);return el;};
   if(action==='submit')bubble.textContent='正在提交题目…';
   else if(action==='cancel')bubble.textContent='正在取消任务…';
   else if(running)bubble.textContent=task.progress||(mode!=='local'?'云端 AI':'本机 AI')+' 正在后台解题。收起桌宠后，回来可查看进度和结果。';
   else if(task?.status==='done'){
    bubble.textContent=task.answer.solutionNote?'已保留生成的解析':'解题过程整理好了';
    paintAnswer(task.answer,add);
   }else if(task?.status==='cancelled')bubble.textContent='已取消解题任务';
   else bubble.textContent='暂时无法完成解析';
   if(task?.status==='failed'&&!action)add('p',task.oldLengthResult?'这是此前提交的结果。请重新框选并开始解题，新任务会使用自动续写。':task.error);
   if(connection)add('p',connection);
   if(notice)add('p',notice);
  }
  function reset(){visible=follow;notice='';render();}
  cancel.onclick=()=>{if(task?.status==='running'){notice='';void change('cancel',()=>client.cancel(),message=>{notice=message;});}};
  button.onclick=async()=>{
   const selection=getSelection();if(!selection||action||task?.status==='running')return;
   visible=true;notice='';
   await change('submit',()=>client.submit({...selection,tier:mode}),message=>{notice=message;});
   if(notice)void refresh();
  };
  views.add(render);render();void refresh();
  return {reset,refresh};
 }
 const api={solve,mount,check,createTaskClient,chooseMode,showReviewed,mode:()=>mode};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabPetTutor=api;
})(globalThis);
