import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import http from 'node:http';

const cwd=fileURLToPath(new URL('./',import.meta.url));
const terminal=createInterface({input:process.stdin,output:process.stdout});
const site='https://hankgao15888.github.io';
const quick='@cf/meta/llama-3.2-11b-vision-instruct';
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
 console.log('Meta License: https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/LICENSE');
 console.log('Meta Acceptable Use Policy: https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/USE_POLICY.md');
 const approval=await terminal.question('After reading the above, type AGREE to accept the Meta terms and set up on a Workers Free account: ');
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
 async function api(path,body){
  let response;
  try{response=await fetch(base+path,{method:body?'POST':'GET',headers:{
   Authorization:'Bearer '+credentials.token,'Content-Type':'application/json'
  },body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000),redirect:'error'});}
  catch(error){throw Error('Cannot reach the Cloudflare API ('+connectionCode(error)+').');}
  let payload;try{payload=await response.json();}catch{throw Error('Cloudflare API returned HTTP '+response.status+' without JSON. Check your network or proxy.');}
  if(!response.ok||!payload.success)throw Error('Cloudflare API HTTP '+response.status+' (code '+(payload.errors?.[0]?.code||'unknown')+'). Check Workers AI permissions and free quota.');
  return payload.result;
 }
 console.log('[3/5] Checking Workers account and both AI models...');
 const subdomain=(await api('/workers/subdomain')).subdomain;
 if(!/^[a-z0-9-]+$/.test(subdomain||''))throw Error('Enable a workers.dev subdomain in your Cloudflare account first.');
 await api('/ai/run/'+quick,{prompt:'agree'});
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
 console.log('[4/5] Deploying the Worker...');
 wrangler(['deploy'],false,{CLOUDFLARE_ACCOUNT_ID:account.id});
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
