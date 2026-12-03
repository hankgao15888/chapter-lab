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
  if(status?.service!=='chapter-lab-local-ai'||![1,2,3].includes(status.version))throw Error('本机 AI 助手版本不匹配，请使用新版启动器。');
  return {ready:Boolean(status.ready),tutor:status.version===3};
 }
 async function solve({image,text,signal,fetcher}){
  if(!image?.width||!image.height||typeof image.toDataURL!=='function')throw Error('请先框选并确认题目截图。');
  let canvas=image;
  const scale=Math.min(1,1400/Math.max(image.width,image.height),Math.sqrt(1000000/(image.width*image.height)));
  if(scale<1){
   canvas=root.document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
   const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  }
  const jpeg=canvas.toDataURL('image/jpeg',.9);
  if(jpeg.length>2700000)throw Error('截图太大，请只框选一道题或一个小问。');
  const output=await request('/v1/solve',{fetcher,signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:jpeg,text:String(text||'').slice(0,3500)})});
  let value;try{value=await output.json();}catch{throw Error('本机 AI 没有返回完整解析，请重试。');}
  if(!output.ok)throw Error(typeof value?.error==='string'?value.error:'本机 AI 暂时无法解题。');
  const explanations=Array.isArray(value?.explanations)?value.explanations.filter(row=>typeof row?.part==='string'&&typeof row.english==='string'&&typeof row.reason==='string').slice(0,12):[];
  if(typeof value?.solution!=='string'||(!value.solution.trim()&&!explanations.length)||!Array.isArray(value.knowledge)||!value.knowledge.every(item=>typeof item==='string'))throw Error('没有生成完整解析，请重新框选后重试。');
  const answer={approach:typeof value.approach==='string'?value.approach.slice(0,1600):'',solution:value.solution.slice(0,12000),explanations,explanationNote:typeof value.explanationNote==='string'?value.explanationNote.slice(0,400):'',knowledge:value.knowledge.slice(0,8).map(x=>x.slice(0,600))};
  if(typeof value.solutionNote==='string'&&value.solutionNote.trim())answer.solutionNote=value.solutionNote.slice(0,400);
  return answer;
 }
 function mount({button,panel,pet,bubble,result,cancel,getSelection}){
  let active;
  function reset(){active?.abort();active=null;panel.hidden=true;panel.classList.remove('is-thinking');button.disabled=false;result.replaceChildren();}
  cancel.onclick=reset;
  button.onclick=async()=>{
   const selection=getSelection();if(!selection||active)return;
   const controller=new AbortController();active=controller;
   const custom=root.document.getElementById('assistantPetPicture');
   pet.replaceChildren();
   if(custom&&!custom.hidden&&custom.src){const img=root.document.createElement('img');img.src=custom.src;img.alt='';pet.append(img);}
   else{const frog=root.document.getElementById('assistantDefaultPet')?.cloneNode(true);if(frog){frog.removeAttribute('id');frog.hidden=false;pet.append(frog);}else pet.textContent='🐸';}
   panel.hidden=false;panel.classList.add('is-thinking');button.disabled=true;
   result.replaceChildren();bubble.textContent='本机 AI 正在读图和解题…';
   try{
    const answer=await solve({...selection,signal:controller.signal});
    if(active!==controller)return;
    bubble.textContent=answer.solutionNote?'已保留完成的解题步骤':'解题思路整理好了';
    const add=(tag,value)=>{const el=root.document.createElement(tag);el.textContent=value;result.append(el);return el;};
    if(answer.approach){add('h4','先看思路');add('p',answer.approach);}
    if(answer.solution){add('h4',answer.solutionNote?'已有解题步骤':'完整解法与解析');add('p',answer.solution);}
    if(answer.solutionNote)add('p',answer.solutionNote);
    for(const row of answer.explanations){
     add('h4',row.part?'解释题 · '+row.part:'解释题');
     add('strong','英文作答');add('p',row.english).lang='en';
     add('strong','中文原因');add('p',row.reason).lang='zh-CN';
    }
    if(answer.explanationNote)add('p',answer.explanationNote);
    if(answer.knowledge.length){add('h4','用到的知识点');const list=add('ul','');for(const item of answer.knowledge){const li=root.document.createElement('li');li.textContent=item;list.append(li);}}
    else if(!answer.solutionNote)add('p','题目信息不足时，请重新框选完整题干。');
    add('small','AI 解析仅供参考，请核对公式、图表和计算结果。');
   }catch(error){
    if(active!==controller)return;
    bubble.textContent='暂时无法完成解析';
    result.textContent=error.message||'本地 AI 暂不可用，请稍后重试。';
   }finally{if(active===controller){active=null;panel.classList.remove('is-thinking');button.disabled=false;}}
  };
  return {reset};
 }
 const api={solve,mount,check};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabPetTutor=api;
})(globalThis);
