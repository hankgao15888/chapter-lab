(function(root){
 'use strict';
 const local='http://127.0.0.1:18769';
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
 function encodeQuestion({image,text}){
  if(!image?.width||!image.height||typeof image.toDataURL!=='function')throw Error('请先框选并确认题目截图。');
  let canvas=image;
  const scale=Math.min(1,1400/Math.max(image.width,image.height),Math.sqrt(1000000/(image.width*image.height)));
  if(scale<1){
   canvas=root.document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
   const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  }
  const jpeg=canvas.toDataURL('image/jpeg',.9);
  if(jpeg.length>2700000)throw Error('截图太大，请只框选一道题或一个小问。');
  return JSON.stringify({image:jpeg,text:String(text||'').slice(0,3500)});
 }
 async function readResponse(response){
  let value;try{value=await response.json();}catch{throw Error('本机 AI 没有返回完整数据，请重试。');}
  if(!response.ok)throw Error(typeof value?.error==='string'?value.error:'本机 AI 暂时无法解题。');
  return value;
 }
 function readAnswer(value){
  const explanations=Array.isArray(value?.explanations)?value.explanations.filter(row=>typeof row?.part==='string'&&typeof row.english==='string'&&typeof row.reason==='string').slice(0,12):[];
  if(typeof value?.solution!=='string'||(!value.solution.trim()&&!explanations.length)||!Array.isArray(value.knowledge)||!value.knowledge.every(item=>typeof item==='string'))throw Error('没有生成完整解析，请重新框选后重试。');
  const answer={approach:typeof value.approach==='string'?value.approach.slice(0,1600):'',solution:value.solution.slice(0,12000),explanations,explanationNote:typeof value.explanationNote==='string'?value.explanationNote.slice(0,400):'',knowledge:value.knowledge.slice(0,8).map(x=>x.slice(0,600))};
  if(typeof value.solutionNote==='string'&&value.solutionNote.trim())answer.solutionNote=value.solutionNote.slice(0,400);
  return answer;
 }
 async function solve({signal,fetcher,...selection}){
  return readAnswer(await readResponse(await request('/v1/solve',{fetcher,signal,method:'POST',headers:{'Content-Type':'application/json'},body:encodeQuestion(selection)})));
 }
 const taskIdPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 function createTaskClient({key,storage,fetcher,makeId=()=>root.crypto.randomUUID()}){
  let inMemoryId;
  function getId(){
   let id;
   try{id=storage.getItem(key);}catch{}
   return taskIdPattern.test(id||'')?id:inMemoryId;
  }
  async function send(id,method,body){
   const signal=AbortSignal.timeout(method==='POST'?15000:5000);
   let response;
   try{response=await request('/v1/jobs/'+id,{fetcher,method,signal,...(body&&{headers:{'Content-Type':'application/json'},body})});}
   catch(e){if(signal.aborted)throw Error('本机 AI 暂时没有响应，重新打开桌宠可查看任务状态。');throw e;}
   if(response.status===404){
    if(method==='POST')throw Error('请用新版 Windows 启动器运行本机 AI，启用后台解题。');
    await response.body?.cancel();return null;
   }
   const task=await readResponse(response);
   if(task.status==='done')return {status:task.status,answer:readAnswer(task.answer)};
   if(task.status==='failed'&&typeof task.error==='string')return {status:task.status,error:task.error};
   if(task.status==='running'||task.status==='cancelled')return {status:task.status};
   throw Error('本机 AI 返回的任务状态无法识别。');
  }
  return {
   async submit(selection){
    const body=encodeQuestion(selection);
    let id=getId();
    if(!id){
     id=inMemoryId=makeId();
     // Store the lookup key before sending so a reload can recover an accepted task.
     try{storage.setItem(key,id);}catch{}
    }
    const task=await send(id,'POST',body);
    try{storage.setItem(key,id);}catch{}
    return task;
   },
   async read(){const id=getId();return id?send(id,'GET'):null;},
   async cancel(){const id=getId();return id?send(id,'DELETE'):null;}
  };
 }
 let client,task,action='',connection='',timer,revision=0,checking=false;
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
   if(task?.status!=='running'||current?.status!=='running'||connection){
    task=current??(task?.status==='running'?{status:'failed',error:'本机服务中已找不到这项任务。请重新框选题目。'}:null);
    connection='';renderViews();
   }
  }catch(e){if(mark===revision&&connection!==e.message){connection=e.message;renderViews();}}
  finally{checking=false;schedule();}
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
 function paintAnswer(answer,add){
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
  add('small','AI 解析仅供参考，请核对公式、图表和计算结果。');
 }
 function mount({button,panel,pet,bubble,result,cancel,getSelection,follow=false}){
  if(!client){
   const key='chapterlab-pet-task-v1:'+(root.ChapterLabAuth?.currentStudent()?.trim().toLowerCase()||'local');
   const storage={getItem:key=>root.localStorage.getItem(key),setItem:(key,value)=>root.localStorage.setItem(key,value)};
   client=createTaskClient({key,storage});
   root.addEventListener('pageshow',refresh);
   root.addEventListener('focus',refresh);
   root.addEventListener('storage',event=>{if(event.key===key)refresh();});
  }
  let visible=follow,notice='';
  function render(){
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
   else if(running)bubble.textContent='本机 AI 正在后台解题。收起桌宠后，回来可查看进度和结果。';
   else if(task?.status==='done'){
    bubble.textContent=task.answer.solutionNote?'已保留生成的解析':'解题过程整理好了';
    paintAnswer(task.answer,add);
   }else if(task?.status==='cancelled')bubble.textContent='已取消解题任务';
   else bubble.textContent='暂时无法完成解析';
   if(task?.status==='failed'&&!action)add('p',task.error);
   if(connection)add('p',connection);
   if(notice)add('p',notice);
  }
  function reset(){visible=follow;notice='';render();}
  cancel.onclick=()=>{if(task?.status==='running'){notice='';void change('cancel',()=>client.cancel(),message=>{notice=message;});}};
  button.onclick=async()=>{
   const selection=getSelection();if(!selection||action||task?.status==='running')return;
   visible=true;notice='';
   await change('submit',()=>client.submit(selection),message=>{notice=message;});
   if(notice)void refresh();
  };
  views.add(render);render();void refresh();
  return {reset,refresh};
 }
 const api={solve,mount,check,createTaskClient};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabPetTutor=api;
})(globalThis);
