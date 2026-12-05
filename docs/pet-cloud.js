(function(root){
 'use strict';
 const recordKey='chapterlab-cloud-ai-session-v1';
 let waiting,revision=0,notice='',syncEnvelope;
 function endpoint(){
  try{
   const url=new URL(root.ChapterLabCloudAIEndpoint);
   if(url.protocol==='https:'&&url.origin===root.ChapterLabCloudAIEndpoint&&/^chapter-lab-cloud-ai\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname))return url.origin;
  }catch{}
  return '';
 }
 function clear(){++revision;waiting=null;notice='';syncEnvelope=undefined;try{root.sessionStorage.removeItem(recordKey);}catch{}}
 function login(name,password){
  clear();
  const base=endpoint();if(!base)return;
  const mark=revision;
  waiting=(async()=>{
   const controller=new root.AbortController();
   const deadline=root.setTimeout(()=>controller.abort(),11000);
   try{
    const response=await root.fetch(base+'/v1/session',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({name,password}),
     credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal});
    const data=await response.json();
    if(mark!==revision)return;
    if(!response.ok||!/^[a-f0-9]{64}$/.test(data?.token||'')){notice=data?.error||'云端 AI 登录未完成，请重新登录。';return;}
    root.sessionStorage.setItem(recordKey,JSON.stringify({base,token:data.token}));
    syncEnvelope=data.syncEnvelope;
   }catch{if(mark===revision)notice='无法连接云端。请检查网络后重新登录。';}
   finally{root.clearTimeout(deadline);}
  })();
 }
 async function request(path,init){
  const base=endpoint();if(!base)throw Error('云端 AI 尚未开通。');
  await waiting;
  let token;
  try{const data=JSON.parse(root.sessionStorage.getItem(recordKey)||'null');if(data?.base===base)token=data.token;}catch{}
  if(!token)throw Error(notice||'请重新登录 Chapter Lab 以启用云端 AI。');
  try{return await root.fetch(base+path,{...init,headers:{...init.headers,Authorization:'Bearer '+token},credentials:'omit',redirect:'error',cache:'no-store'});}
  catch(error){if(init.signal?.aborted)throw error;throw Error('无法连接云端 AI，请检查网络后重试。');}
 }
 const noticeElement=root.document?.getElementById('cloudAIAuthNotice');
 if(noticeElement)noticeElement.hidden=!endpoint();
 root.ChapterLabCloudAI={enabled:()=>Boolean(endpoint()),login,clear,request,syncEndpoint:()=>endpoint()?endpoint()+'/v1/files':'',
  async loginSyncEnvelope(){await waiting;return syncEnvelope;}};
})(globalThis);
