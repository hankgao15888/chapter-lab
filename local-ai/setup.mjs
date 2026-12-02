import {createHash} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {mkdir,rename,stat,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {Readable,Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';

const cache=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('./runtime/',import.meta.url));
const base='https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct-GGUF/resolve/main/';
const files=[
 ['llama-b12758-bin-win-cpu-x64.zip','https://github.com/ggml-org/llama.cpp/releases/download/b12758/llama-b12758-bin-win-cpu-x64.zip',25273544,'cc705feb715dd11e2710007710d878e19e16a5a6f6a8d003bf9dda6ded4fe6c8'],
 ['Qwen3VL-2B-Instruct-Q4_K_M.gguf',base+'Qwen3VL-2B-Instruct-Q4_K_M.gguf?download=true',1107409952,'089d75c52f4b7ffc56ba998ffc50aae89fcafc755f9e7208aacca281dca6c2ae'],
 ['mmproj-Qwen3VL-2B-Instruct-Q8_0.gguf',base+'mmproj-Qwen3VL-2B-Instruct-Q8_0.gguf?download=true',445053216,'f9a68fabba69c3b81e153367b2c7521030b0fa8bb0de400c9599c8e6725f9c82']
];
await mkdir(cache,{recursive:true});
const size=path=>stat(path).then(x=>x.size).catch(()=>0);
async function digest(path){const hash=createHash('sha256');for await(const b of createReadStream(path))hash.update(b);return hash.digest('hex');}
async function get([name,url,expected,sha]){
 const path=join(cache,name),part=path+'.part';
 if(await size(path)===expected&&await digest(path)===sha){console.log('Verified '+name);return;}
 console.log('Downloading '+name);
 let failures=0,reported=-1;
 while(failures<8){
  const before=await size(part);
  try{
   let offset=await size(part);
   if(offset>expected){await rm(part);offset=0;}
   if(offset<expected){
    const end=Math.min(expected-1,offset+8*1024*1024-1);
    const response=await fetch(url,{headers:{Range:'bytes='+offset+'-'+end},signal:AbortSignal.timeout(240000)});
    if(![200,206].includes(response.status)||!response.body){await response.body?.cancel();throw Error('HTTP '+response.status);}
    if(response.status===206&&response.headers.get('content-range')!=='bytes '+offset+'-'+end+'/'+expected){await response.body.cancel();throw Error('Unexpected download range');}
    if(response.status===200)offset=0;
    let count=offset;
    const meter=new Transform({transform(chunk,_enc,cb){count+=chunk.length;if(count>expected||response.status===206&&count>end+1){cb(Error('Download exceeded expected size'));return;}cb(null,chunk);}});
    await pipeline(Readable.fromWeb(response.body),meter,createWriteStream(part,{flags:offset?'a':'w'}));
    if(count!==(response.status===206?end+1:expected))throw Error('Incomplete download');
    const percent=Math.floor(count*100/expected/5)*5;
    if(percent>reported){reported=percent;console.log(name+' '+percent+'%');}
    if(count<expected){failures=0;continue;}
   }
   if(await digest(part)!==sha){await rm(part);throw Error('SHA-256 verification failed');}
   await rename(part,path);
   console.log('Verified '+name);return;
  }catch(error){
   if(await size(part)>before){failures=0;continue;}
   if(++failures===8)throw Error(name+': '+error.message);
   await new Promise(r=>setTimeout(r,700*failures));
  }
 }
}
const outcomes=await Promise.allSettled(files.map(get));
for(const item of outcomes)if(item.status==='rejected'){console.error(item.reason.message);process.exitCode=1;}
