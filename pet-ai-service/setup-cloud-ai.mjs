import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {readFile,mkdtemp,rm,rmdir} from 'node:fs/promises';
import {join} from 'node:path';
import http from 'node:http';

const cwd=fileURLToPath(new URL('./',import.meta.url));
const terminal=createInterface({input:process.stdin,output:process.stdout});
const site='https://hankgao15888.github.io';
const setupEnv={...process.env,WRANGLER_SEND_METRICS:'false'};
// A loopback port 9 placeholder is not a functional proxy. Leave real proxy settings intact.
for(const [key,value] of Object.entries(setupEnv)){
 if(!/^(https?_proxy|all_proxy)$/i.test(key)||!value)continue;
 try{const proxy=new URL(value);if(['127.0.0.1','localhost','[::1]'].includes(proxy.hostname)&&proxy.port==='9')delete setupEnv[key];}catch{}
}
for(const key of Object.keys(setupEnv))if(/^npm_config_offline$/i.test(key))delete setupEnv[key];
setupEnv.npm_config_offline='false';
if(typeof http.setGlobalProxyFromEnv==='function')http.setGlobalProxyFromEnv(setupEnv);
function command(program,args,capture=false,env=setupEnv){
 const result=spawnSync('cmd.exe',['/d','/c',program,...args],{
  cwd,env,encoding:'utf8',stdio:capture?['ignore','pipe','inherit']:'inherit'
 });
 if(result.error||result.status!==0)throw Error('Cloudflare setup command did not complete. Check the message above.');
 return result.stdout;
}
const wrangler=(args,capture=false,extra)=>command('npx.cmd',['--yes','wrangler@4.158.0',...args],capture,{
 ...setupEnv,...extra
});
const jsonCLI=args=>JSON.parse(wrangler(args,true));
function connectionCode(error){
 const code=error?.cause?.code||error?.name;
 return typeof code==='string'&&/^[a-z0-9_]+$/i.test(code)?code:'unknown';
}
async function checkNetwork(){
 const endpoints=[
  ['npm registry','https://registry.npmjs.org/wrangler'],
  ['Cloudflare API','https://api.cloudflare.com/client/v4/'],
  ['Cloudflare authorization page','https://dash.cloudflare.com/oauth2/device']
 ];
 await Promise.all(endpoints.map(async([label,url])=>{
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'manual'});
   const note=res.headers.get('cf-mitigated')==='challenge'?' (browser verification required)':'';
   console.log(label+': HTTP '+res.status+note);await res.body?.cancel();
  }catch(error){console.log(label+': connection failed ('+connectionCode(error)+').');}
 }));
 console.log('The API root may return HTTP 404: that still confirms a connection. If the authorization page fails in your browser, open the device link on a phone with a different network.');
}
async function main(){
 if(process.argv.includes('--check-network')){await checkNetwork();return;}
 console.log('Chapter Lab: Cloudflare Workers AI setup (no Alibaba Cloud key).');
 console.log('Use a Workers Free account to stop at the free quota. Do not upgrade or enable paid billing for this setup.');
 const approval=await terminal.question('Type AGREE to test both models and deploy on a Workers Free account: ');
 if(approval.trim()!=='AGREE')return;
 console.log('[1/5] Installing dependencies...');
 command('npm.cmd',['ci','--ignore-scripts','--no-audit','--no-fund']);
 console.log('[2/5] Cloudflare login...');
 let info;
 try{info=jsonCLI(['whoami','--json']);}catch{}
 if(!info?.loggedIn){
  console.log('Open the device URL printed below. You can approve on a phone using mobile data while this window stays open. Do not send the device code to anyone.');
  wrangler(['login','--device','--browser=false','--use-keyring','--scopes','account:read','workers:write','ai:write','user:read']);
  info=jsonCLI(['whoami','--json']);
 }
 const accounts=info.accounts.filter(a=>/^[a-f0-9]{32}$/.test(a.id));
 if(!accounts.length)throw Error('No eligible Cloudflare account found.');
 let account=accounts[0];
 if(accounts.length>1){
  accounts.forEach((a,i)=>console.log(i+1+'. '+a.name));
  account=accounts[Number(await terminal.question('Choose the number for your Workers Free account: '))-1];
  if(!account)throw Error('No Cloudflare account selected.');
 }
 const credentials=jsonCLI(['auth','token','--json']);
 if(!['oauth','api_token'].includes(credentials.type)||!credentials.token)throw Error('Cloudflare OAuth or Workers AI token is required.');
 const base='https://api.cloudflare.com/client/v4/accounts/'+account.id;
 async function api(path,body,method=body?'POST':'GET'){
  let response;
  const multipart=body instanceof FormData;
  try{response=await fetch(base+path,{headers:{
   Authorization:'Bearer '+credentials.token,...(!multipart&&{'Content-Type':'application/json'})
  },method,body:multipart?body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000),redirect:'error'});}
  catch(error){throw Error('Cannot reach the Cloudflare API ('+connectionCode(error)+').');}
  let payload;try{payload=await response.json();}catch{throw Error('Cloudflare API returned HTTP '+response.status+' without JSON. Check your network or proxy.');}
  if(!response.ok||!payload.success){
   const code=payload.errors?.[0]?.code;
   const operation=path.startsWith('/ai/run/')?'model request':path.includes('subdomain')?'workers.dev lookup':'Worker request';
   throw Object.assign(Error('Cloudflare '+operation+': HTTP '+response.status+' (code '+(code||'unknown')+').'),{status:response.status,code});
  }
  return payload.result;
 }
 async function uploadViaApi(){
  const config=JSON.parse(await readFile(new URL('./wrangler.jsonc',import.meta.url),'utf8'));
  if(config.name!=='chapter-lab-cloud-ai'||config.main!=='worker.mjs')throw Error('Unexpected Worker configuration.');
  const folder=await mkdtemp(join(cwd,'.cloud-ai-build-'));
  const worker='/workers/scripts/'+config.name;
  try{
   wrangler(['deploy','--dry-run','--outdir',folder]);
   const existing=await api(worker+'/settings').then(()=>true,error=>{if(error.status===404)return false;throw error;});
   const metadata={
    compatibility_date:config.compatibility_date,main_module:config.main,
    observability:{enabled:false},
    bindings:[
     {name:'AI',type:'ai'},
     {name:'AI_DESK',type:'durable_object_namespace',class_name:'AIDesk'},
     ...(config.services||[]).map(({binding,service})=>({name:binding,type:'service',service,environment:'production'})),
     ...Object.entries(config.vars).map(([name,text])=>({name,text,type:'plain_text'}))
    ],
    ...(!existing&&{migrations:{new_tag:'v1',new_sqlite_classes:['AIDesk']}})
   };
   const form=new FormData();
   form.set('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}),'metadata.json');
   const bundle=await readFile(join(folder,config.main)).catch(error=>{
    if(error.code!=='ENOENT')throw error;
    return readFile(join(folder,'worker.js'));
   });
   form.set(config.main,new Blob([bundle],{type:'application/javascript+module'}),config.main);
   await api(worker,form,'PUT');
   const route=await api(worker+'/subdomain',{enabled:true,previews_enabled:false});
   if(!route.enabled)throw Error('The Worker was uploaded, but its public HTTPS route could not be enabled.');
  }finally{
   // The directory is generated beneath cwd by mkdtemp; only remove the two expected bundle files.
   for(const file of [config.main,config.main+'.map','worker.js','worker.js.map','README.md'])await rm(join(folder,file),{force:true});
   await rmdir(folder).catch(()=>{});
  }
 }
 console.log('[3/5] Checking Workers account and AI models...');
 let subdomain;
 try{subdomain=(await api('/workers/subdomain')).subdomain;}
 catch(error){
  if(error.status!==403||error.code!==10000)throw error;
  // Some OAuth sessions can access individual Workers but cannot query account-level subdomains.
  // Reuse the already-configured address only if the sync Worker is active in this same account.
  const route=await api('/workers/scripts/chapter-lab-private-file-sync/subdomain').catch(()=>null);
  const config=JSON.parse(await readFile(new URL('../docs/file-sync-config.json',import.meta.url),'utf8'));
  const match=/^https:\/\/chapter-lab-private-file-sync\.([a-z0-9-]+)\.workers\.dev\/?$/.exec(config.endpoint);
  if(!route?.enabled||!match)throw error;
  subdomain=match[1];
  console.log('The account subdomain lookup was denied. Found the existing sync Worker in this account; reusing its workers.dev domain.');
 }
 if(!/^[a-z0-9-]+$/.test(subdomain||''))throw Error('Enable a workers.dev subdomain in your Cloudflare account first.');
 if(!process.argv.includes('--models-already-tested')){
  const {solveQuestion}=await import('./worker.mjs');
  const image='data:image/jpeg;base64,'+(await readFile(new URL('./test-equation.jpg',import.meta.url))).toString('base64');
  for(const [label,tier] of [['Quick','standard'],['Detailed','deep']]){
  let upstreamError;
  let answer;
  try{answer=await solveQuestion({image,tier},{AI:{async run(model,args){try{return await api('/ai/run/'+model,args);}catch(error){upstreamError=error;throw error;}}}});}
  catch(error){throw Error(label+' model: '+(upstreamError?.message||error.message));}
  if(!/x\s*[^=\w\n]{0,8}=\s*[^\w\n]{0,8}5(?!\d)/i.test(answer.solution))throw Error(label+' model did not solve the sample screenshot. Worker deployment was not started.');
   console.log(label+' model passed the sample screenshot.');
  }
 }
 console.log('[4/5] Deploying the Worker...');
 if(process.argv.includes('--upload-api'))await uploadViaApi();
 else try{wrangler(['deploy'],false,{CLOUDFLARE_ACCOUNT_ID:account.id});}
 catch{
  console.log('Wrangler deployment unavailable. Trying Cloudflare’s Worker upload API.');
  await uploadViaApi();
 }
 const endpoint='https://chapter-lab-cloud-ai.'+subdomain+'.workers.dev';
 console.log('[5/5] Checking the deployed address...');
 let last='no response';
 for(let i=0;i<12;i++){
  try{
   const res=await fetch(endpoint+'/health',{headers:{Origin:site},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(res.ok){
    const health=await res.json();
    if(health.service==='chapter-lab-cloud-ai'&&health.version===2&&health.ready){
     console.log('\nCloud AI address: '+endpoint+'\nShare only the address, never a token.');
     return;
    }
    last='unexpected health response';
   }else{last='HTTP '+res.status;await res.body?.cancel();}
  }catch(error){last=connectionCode(error);}
  await delay(2000);
 }
 throw Error('Worker was deployed but the health check could not confirm it ('+last+'). Check access to '+endpoint);
}
try{await main();}catch(error){console.error(error.message);process.exitCode=1;}finally{terminal.close();}
