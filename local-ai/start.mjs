import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {access} from 'node:fs/promises';
import {createServer} from 'node:net';
import {availableParallelism} from 'node:os';
import {join,resolve} from 'node:path';
import {setTimeout} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {createBridge,llamaSolver,PORT} from './bridge.mjs';

const folder=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('./runtime/',import.meta.url));
const binary=join(folder,'llama','llama-server.exe'),model=join(folder,'Qwen3VL-2B-Instruct-Q4_K_M.gguf'),vision=join(folder,'mmproj-Qwen3VL-2B-Instruct-Q8_0.gguf');
await Promise.all([binary,model,vision].map(path=>access(path)));
const socket=createServer();
await new Promise((ok,fail)=>{socket.once('error',fail);socket.listen(0,'127.0.0.1',ok);});
const port=socket.address().port;
await new Promise(ok=>socket.close(ok));
const key=randomBytes(32).toString('hex');
let ready=false;
const bridge=createBridge({solve:llamaSolver({port,key}),ready:()=>ready});
await new Promise((ok,fail)=>{bridge.once('error',fail);bridge.listen(PORT,'127.0.0.1',ok);});
const args=['-m',model,'--mmproj',vision,'--no-mmproj-offload','--host','127.0.0.1','--port',String(port),'--api-key',key,'--no-webui','--log-disable','--alias','chapter-lab-qwen','--ctx-size','4096','--parallel','1','--threads',String(Math.max(1,Math.min(6,availableParallelism()-1))),'--dry-multiplier','0.65','--dry-allowed-length','5','--dry-penalty-last-n','768','-ngl','0'];
let child,done=false;
function stop(code=0){
 if(done)return;done=true;
 if(child&&!child.killed)child.kill();
 bridge.close();
 bridge.closeAllConnections();
 process.exitCode=code;
}
process.on('SIGINT',()=>stop());
process.on('SIGTERM',()=>stop());
try{
 child=spawn(binary,args,{cwd:join(folder,'llama'),windowsHide:true,stdio:'ignore'});
 child.on('error',e=>{console.error('Local model could not start: '+e.code);stop(1);});
 child.on('exit',code=>{if(!done){console.error('Local model stopped: '+code);stop(1);}});
 console.log('Loading local AI (Qwen3-VL 2B). Keep this window open.');
 for(let i=0;i<120&&!done;i++){
  try{
   const response=await fetch('http://127.0.0.1:'+port+'/v1/models',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(2500)});
   if(response.ok&&(await response.json()).data?.some(entry=>entry.id==='chapter-lab-qwen')){
    console.log('READY: open https://hankgao15888.github.io/chapter-lab/?v=1.30.7 and click the study pet.');
    ready=true;break;
   }
  }catch{}
  if(!done)await setTimeout(1000);
 }
 if(!done&&!ready){console.error('Local model did not become ready within two minutes.');stop(1);}
}catch(e){console.error(e.message);stop(1);}
