export {SyncVault} from './vault.mjs';

const maxBytes=80*1024*1024;
const maxChunkBody=704*1024;
const chunkPath='/v1/files/chunk';
const tokenPattern=/^[a-f0-9]{64}$/;
const hex=value=>Array.from(new Uint8Array(value),byte=>byte.toString(16).padStart(2,'0')).join('');
function hasOrigin(request,env){
 const origin=request.headers.get('Origin');
 return origin&&env.SYNC_ORIGINS?.split(',').map(item=>item.trim()).includes(origin);
}
async function packet(request){
 if(!/^text\/plain(?:;|$)/i.test(request.headers.get('Content-Type')||'')||!request.body||Number(request.headers.get('Content-Length'))>maxChunkBody)return null;
 const reader=request.body.getReader(),decoder=new TextDecoder();
 let text='',length=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   length+=value.byteLength;
   if(length>maxChunkBody){await reader.cancel();return null;}
   text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
 }catch{return null;}
 finally{reader.releaseLock();}
}
export default{
 async fetch(request,env){
  const url=new URL(request.url);
  const origin=request.headers.get('Origin');
  const chunked=url.pathname===chunkPath;
  const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  const allowed=hasOrigin(request,env);
  if(allowed){
   headers['Access-Control-Allow-Origin']=origin;
   headers['Access-Control-Allow-Methods']='GET, PUT, POST, OPTIONS';
   headers['Access-Control-Allow-Headers']='Authorization, Content-Type, If-Match, If-None-Match';
   headers['Access-Control-Expose-Headers']='ETag';
  }
  const respond=(status,message=null,extra={})=>new Response(message,{status,headers:{...headers,...extra}});
  if(url.pathname!=='/v1/files'&&!chunked)return respond(404);
  if((origin||chunked)&&!allowed)return respond(403);
  if(request.method==='OPTIONS')return respond(allowed?204:403);
  if(!env.PRIVATE_VAULTS)return respond(503);
  if(chunked&&request.method!=='POST')return respond(405);
  const part=chunked?await packet(request):null;
  if(chunked&&!part)return respond(400);
  const token=chunked?part.token:request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(typeof token!=='string'||!tokenPattern.test(token))return respond(401);
  const vault=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)));
  const individuallyEnabled=env['SYNC_VAULT_'+vault.toUpperCase()]==='enabled';
  if(!individuallyEnabled&&!env.SYNC_VAULTS?.split(',').some(item=>item.trim()===vault))return respond(403);
  if(!chunked&&request.method!=='GET'&&request.method!=='PUT')return respond(405);
  if(request.method==='PUT'){
   const length=Number(request.headers.get('Content-Length'));
   if(!request.body||!Number.isSafeInteger(length)||length<40)return respond(400);
   if(length>maxBytes)return respond(413);
   if(request.headers.get('Content-Type')!=='application/octet-stream')return respond(415);
   const match=request.headers.get('If-Match'),fresh=request.headers.get('If-None-Match');
   if((!match&&fresh!=='*')||(match&&(fresh||!/^"[a-f0-9]+"$/i.test(match))))return respond(428);
  }
  try{
   if(chunked)delete part.token;
   const input=chunked?new Request(request.url,{method:'POST',body:JSON.stringify(part)}):request;
   const result=await env.PRIVATE_VAULTS.getByName(vault).fetch(input);
   for(const key of ['Content-Type','Content-Length','ETag']){
    const value=result.headers.get(key);
    if(value)headers[key]=value;
   }
   return respond(result.status,result.body);
  }catch{return respond(503);}
 }
};
