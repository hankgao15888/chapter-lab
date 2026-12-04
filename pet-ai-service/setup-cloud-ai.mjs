import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';

const cwd=fileURLToPath(new URL('./',import.meta.url));
const terminal=createInterface({input:process.stdin,output:process.stdout});
const site='https://hankgao15888.github.io';
const quick='@cf/meta/llama-3.2-11b-vision-instruct';
function command(program,args,capture=false,env=process.env){
 const result=spawnSync('cmd.exe',['/d','/c',program,...args],{
  cwd,env,encoding:'utf8',stdio:capture?['ignore','pipe','inherit']:'inherit'
 });
 if(result.error||result.status!==0)throw Error('Cloudflare setup command did not complete. Check the message above.');
 return result.stdout;
}
const wrangler=(args,capture=false,extra)=>command('npx.cmd',['--yes','wrangler@4.158.0',...args],capture,{
 ...process.env,WRANGLER_SEND_METRICS:'false',...extra
});
const jsonCLI=args=>JSON.parse(wrangler(args,true));
async function main(){
 console.log('Chapter Lab: Cloudflare Workers AI setup (no Alibaba Cloud key).');
 console.log('Use a Workers Free account to stop at the free quota. Do not upgrade or enable paid billing for this setup.');
 console.log('Meta License: https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/LICENSE');
 console.log('Meta Acceptable Use Policy: https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/USE_POLICY.md');
 const approval=await terminal.question('After reading the above, type AGREE to accept the Meta terms and set up on a Workers Free account: ');
 if(approval.trim()!=='AGREE')return;
 command('npm.cmd',['ci','--ignore-scripts','--no-audit','--no-fund']);
 let info;
 try{info=jsonCLI(['whoami','--json']);}catch{}
 if(!info?.loggedIn){
  wrangler(['login','--use-keyring','--scopes','account:read','workers:write','ai:write','user:read']);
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
  catch{throw Error('Cannot reach the Cloudflare API. Check the network and retry.');}
  const payload=await response.json();
  if(!response.ok||!payload.success)throw Error('Cloudflare API HTTP '+response.status+' (code '+(payload.errors?.[0]?.code||'unknown')+'). Check Workers AI permissions and free quota.');
  return payload.result;
 }
 const subdomain=(await api('/workers/subdomain')).subdomain;
 if(!/^[a-z0-9-]+$/.test(subdomain||''))throw Error('Enable a workers.dev subdomain in your Cloudflare account first.');
 await api('/ai/run/'+quick,{prompt:'agree'});
 const {solveQuestion}=await import('./worker.mjs');
 const image='data:image/jpeg;base64,'+(await readFile(new URL('./test-equation.jpg',import.meta.url))).toString('base64');
 for(const [label,tier] of [['Quick','standard'],['Detailed','deep']]){
  const answer=await solveQuestion({image,tier},{AI:{run:(model,args)=>api('/ai/run/'+model,args)}});
  if(!/x\s*[^=\w\n]{0,8}=\s*[^\w\n]{0,8}5(?!\d)/i.test(answer.solution))throw Error(label+' model did not solve the sample screenshot. Worker deployment was not started.');
  console.log(label+' model passed the sample screenshot.');
 }
 wrangler(['deploy'],false,{CLOUDFLARE_ACCOUNT_ID:account.id});
 const endpoint='https://chapter-lab-cloud-ai.'+subdomain+'.workers.dev';
 for(let i=0;i<12;i++){
  try{
   const res=await fetch(endpoint+'/health',{headers:{Origin:site},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(res.ok){
    const health=await res.json();
    if(health.service==='chapter-lab-cloud-ai'&&health.version===2&&health.ready){
     console.log('\nCloud AI address: '+endpoint+'\nShare only the address, never a token.');
     return;
    }
   }
  }catch{}
  await delay(2000);
 }
 throw Error('Worker was deployed but the health check could not confirm it. Check access to '+endpoint);
}
try{await main();}catch(error){console.error(error.message);process.exitCode=1;}finally{terminal.close();}
