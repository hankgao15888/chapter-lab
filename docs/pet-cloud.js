(function(root){
 'use strict';
 const recordKey='chapterlab-cloud-ai-session-v1';
 let waiting,revision=0,notice='',syncEnvelope;
 function configured(value,pattern){
  try{
   const url=new URL(value);
   if(url.protocol==='https:'&&url.origin===value&&pattern.test(url.hostname))return value;
  }catch{}
  return null;
 }
 function endpoints(){
  const main=configured(root.ChapterLabCloudAIEndpoint,/^chapter-lab-cloud-ai\.[a-z0-9-]+\.workers\.dev$/);
  const fallback=configured(root.ChapterLabCloudAIFallbackEndpoint,/^chapter-lab-sync-relay(?:-[a-z0-9]+)?\.pages\.dev$/);
  const agent=root.navigator?.userAgent||'';
  const appleTouch=/iPad|iPhone/i.test(agent)||(/Macintosh/i.test(agent)&&root.navigator.maxTouchPoints>1);
  return (appleTouch?[fallback,main]:[main,fallback]).filter(Boolean);
 }
 function session(){
  try{
   const saved=JSON.parse(root.sessionStorage.getItem(recordKey)||'null');
   if(endpoints().includes(saved?.base)&&/^[a-f0-9]{64}$/.test(saved?.token||''))return saved;
  }catch{}
  return null;
 }
 const endpoint=()=>session()?.base||endpoints()[0]||'';
 const syncEndpoints=()=>[...new Set([endpoint(),...endpoints()].filter(Boolean))].map(base=>base+'/v1/files');
 function clear(){++revision;waiting=null;notice='';syncEnvelope=undefined;try{root.sessionStorage.removeItem(recordKey);}catch{}}
 function login(name,password){
  clear();
  const candidates=endpoints();if(!candidates.length)return;
  const mark=revision;
  waiting=(async()=>{
   for(const base of candidates){
    if(mark!==revision)return;
    const controller=new root.AbortController();
    const deadline=root.setTimeout(()=>controller.abort(),11000);
    try{
     const response=await root.fetch(base+'/v1/session',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({name,password}),
      credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal});
     if([502,503,504].includes(response.status)){await response.body?.cancel();continue;}
     const data=await response.json();
     if(mark!==revision)return;
     if(!response.ok||!/^[a-f0-9]{64}$/.test(data?.token||'')){notice=data?.error||'云端登录未完成，请重新登录。';return;}
     root.sessionStorage.setItem(recordKey,JSON.stringify({base,token:data.token}));
     syncEnvelope=data.syncEnvelope;
     return;
    }catch{}finally{root.clearTimeout(deadline);}
   }
   if(mark===revision)notice='暂时连不上配置的云端入口，请检查网络后重新登录。';
  })();
 }
 async function request(path,init){
  if(!endpoint())throw Error('云端服务尚未开通。');
  await waiting;
  const saved=session();
  if(!saved)throw Error(notice||'请重新登录 Chapter Lab 以启用云端服务。');
  const {base,token}=saved;
  try{return await root.fetch(base+path,{...init,headers:{...init.headers,Authorization:'Bearer '+token},credentials:'omit',redirect:'error',cache:'no-store'});}
  catch(error){if(init.signal?.aborted)throw error;throw Error('无法连接云端 AI，请检查网络后重试。');}
 }
 const noticeElement=root.document?.getElementById('cloudAIAuthNotice');
 if(noticeElement)noticeElement.hidden=!endpoint();
 root.ChapterLabCloudAI={enabled:()=>Boolean(endpoint()),login,clear,request,syncEndpoint:()=>syncEndpoints()[0]||'',syncEndpoints,
  async loginSyncEnvelope(){await waiting;return syncEnvelope;}};
})(globalThis);
