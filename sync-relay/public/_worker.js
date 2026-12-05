const site='https://hankgao15888.github.io';
const paths=new Set(['/v1/session','/v1/sync/key','/v1/files','/v1/files/read','/v1/files/chunk']);
const job=/^\/v1\/jobs\/[a-f0-9-]{36}$/;

export default {
 async fetch(request,env){
  const {pathname}=new URL(request.url);
  const origin=request.headers.get('Origin');
  if(pathname==='/health'&&request.method==='GET'&&(!origin||origin===site)){
   try{return await env.CHAPTER_CLOUD.fetch(request);}catch{return unavailable(origin);}
  }
  if(origin!==site)return new Response(null,{status:403});
  if(!paths.has(pathname)&&!job.test(pathname))return new Response(null,{status:404});
  try{return await env.CHAPTER_CLOUD.fetch(request);}
  catch{return unavailable(origin);}
 }
};
function unavailable(origin){
 return Response.json({error:'备用同步入口暂时不可用。'},{
  status:503,headers:{'Cache-Control':'no-store',...(origin===site&&{'Access-Control-Allow-Origin':site})}
 });
}
