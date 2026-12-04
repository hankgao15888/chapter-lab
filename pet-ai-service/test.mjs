import assert from 'node:assert/strict';
import {createHash,pbkdf2Sync,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import worker,{AIDesk,modelByTier,solveQuestion} from './worker.mjs';
import {readdir,readFile} from 'node:fs/promises';

const require=createRequire(import.meta.url);
const {createTaskClient}=require('../docs/pet-tutor.js');
const reviewed=require('../docs/pet-reviewed.js');
const origin='https://hankgao15888.github.io',base='https://cloud-tutor.test';
const sha=text=>createHash('sha256').update(text).digest('hex');
const password='test-password-only',salt=Buffer.alloc(16,42),iterations=310000;
const record=name=>({nameHash:sha('chapterlab-name-v1\0'+name),version:1,salt:salt.toString('base64'),
 hash:pbkdf2Sync(password,salt,iterations,32,'sha256').toString('base64'),iterations});
const alice=record('alice'),bob=record('bob');
const index={version:1,accounts:{[alice.nameHash]:[alice],[bob.nameHash]:[bob]},access:{disabledAccounts:[],revokedCredentials:[]}};
const jpeg='data:image/jpeg;base64,'+Buffer.from([255,216,1,2,3,4,5,6,7,8,255,217]).toString('base64');
const selection={image:{width:120,height:80,toDataURL:()=>jpeg},text:'Calculate x, and explain.'};
const providerAnswer={solution:'3x = 20 − 5 = 15。\nx = 15 ÷ 3 = 5。',approach:'移项，再除以系数。',knowledge:['一元一次方程'],
 explanations:[{part:'(b)',english:'Subtract the same number from both sides to preserve equality.',reason:'等式两侧减去同一个数，等式仍成立。'}]};
let rounds=0,continuationReservations=0;
const longWorking=Array.from({length:1000},(_,i)=>'第 '+i+' 步：检验求得的中间量。').join('\n');
const initialWorking='(a) 3x = 15。\nx = 5。';
const cloudContinued=await solveQuestion({image:jpeg,tier:'deep'},{AI:{async run(_,options){
 rounds++;
 if(rounds===1)return {choices:[{message:{content:'{"solution":'+JSON.stringify(initialWorking).slice(0,-1)+'\\n(b) 尚未写完'},finish_reason:'length'}]};
 assert.match(options.messages[1].content[1].text,/只写尚未完成/);
 return {choices:[{message:{content:JSON.stringify({...providerAnswer,solution:initialWorking+'\n'+longWorking})},finish_reason:'stop'}]};
}}},{reserveContinuation:async()=>{continuationReservations++;return true;}});
assert.equal(cloudContinued.solution,initialWorking+'\n'+longWorking);
assert.equal(continuationReservations,1);
assert.equal(rounds,2);
const kept=await solveQuestion({image:jpeg,tier:'deep'},{AI:{async run(){return {choices:[{message:{content:'{"solution":'+JSON.stringify(initialWorking)},finish_reason:'length'}]};}}},{reserveContinuation:async()=>false});
assert.equal(kept.solution,initialWorking);
assert.match(kept.solutionNote,/剩余额度不足/);
let silentCalls=0;
const recoveredSilent=await solveQuestion({image:jpeg,tier:'deep'},{AI:{async run(_,options){
 silentCalls++;
 assert.equal(options.chat_template_kwargs.enable_thinking,false);
 if(silentCalls===1)return {choices:[{message:{content:null},finish_reason:'length'}]};
 assert.equal(options.max_completion_tokens,2600);
 return {choices:[{message:{content:JSON.stringify(providerAnswer)},finish_reason:'stop'}]};
}}},{reserveContinuation:async moreRoom=>{assert.equal(moreRoom,true);return true;}});
assert.equal(recoveredSilent.solution,providerAnswer.solution);
assert.equal(silentCalls,2);
const entries=new Map();let armed=null,chain=Promise.resolve(),now=Date.now(),modelCalls=0;
const storage={
 async get(key){return structuredClone(entries.get(key));},
 async list({prefix}){return new Map([...entries].filter(([k])=>k.startsWith(prefix)).map(([k,v])=>[k,structuredClone(v)]));},
 async put(key,value){if(typeof key==='string')entries.set(key,structuredClone(value));else for(const [k,v] of Object.entries(key))entries.set(k,structuredClone(v));},
 async delete(key){for(const k of Array.isArray(key)?key:[key])entries.delete(k);},
 async setAlarm(time){armed=time;},
 async getAlarm(){return armed;},
 transaction(fn){const result=chain.then(()=>fn(storage));chain=result.catch(()=>{});return result;}
};
const env={AI_PER_STUDENT:'4',AI_DEEP_PER_STUDENT:'1',AI_DAILY_BUDGET:'1050',AI:{async run(model,request){
 modelCalls++;
 assert(!JSON.stringify(request).includes(password));
 if(model===modelByTier.standard){
  assert.equal(request.messages[1].content[0].image_url.url,jpeg);
  assert.match(request.messages[0].content,/中间运算/);
  assert.equal(request.max_tokens,1300);
  assert.deepEqual(request.guided_json.required,['solution','approach','knowledge','explanations']);
  return {response:providerAnswer};
 }
 assert.equal(model,modelByTier.deep);
 assert.equal(request.messages[1].content[0].image_url.url,jpeg);
 assert.equal(request.chat_template_kwargs.enable_thinking,false);
 assert.equal(request.max_completion_tokens,2000);
 return {choices:[{message:{content:JSON.stringify(providerAnswer)},finish_reason:'stop'}]};
}}};
const desk=new AIDesk({storage},env,{now:()=>now,fetcher:async(url)=>{
 if(url===origin+'/chapter-lab/accounts-index.json')return new Response('',{status:403});
 assert.equal(url,'https://raw.githubusercontent.com/hankgao15888/chapter-lab/main/docs/accounts-index.json');return Response.json(index);
}});
env.AI_DESK={getByName:()=>({fetch:req=>desk.fetch(req)})};
const call=(path,method='GET',{name,token,body,from=origin}={})=>worker.fetch(new Request(base+path,{method,headers:{
 Origin:from,'Content-Type':'application/json',...(token&&{Authorization:'Bearer '+token}),'CF-Connecting-IP':name==='Bob'?'192.0.2.2':'192.0.2.1'
},body:body&&JSON.stringify(body)}),env);
const signin=(name,p=password)=>call('/v1/session','POST',{name,body:{name,password:p}});
assert.equal((await call('/v1/jobs/'+randomUUID())).status,401);
assert.equal((await call('/v1/jobs/'+randomUUID(),'OPTIONS',{from:'https://other.test'})).status,403);
assert.equal((await signin('Alice','incorrect')).status,401);
const aliceSession=await (await signin('ALICE')).json();
const bobSession=await (await signin('Bob')).json();
assert.match(aliceSession.token,/^[a-f0-9]{64}$/);
assert(!JSON.stringify([...entries]).includes(password));
assert(!JSON.stringify([...entries]).includes(aliceSession.token));

const saved=new Map();
const browser={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
const open=()=>createTaskClient({key:'cloud-alice',storage:browser,transport:(path,init)=>call(path,init.method,{
 token:aliceSession.token,body:init.body&&JSON.parse(init.body)
})});
assert.deepEqual(await open().submit(selection),{status:'running'});
const id=saved.get('cloud-alice'),path='/v1/jobs/'+id;
assert.equal((await call(path,'GET',{token:bobSession.token})).status,404);
assert.deepEqual(await open().read(),{status:'running'});
assert(armed!==null);
armed=null;await desk.alarm();
assert.equal(modelCalls,1);
assert(!entries.has('input:'+id));
assert.deepEqual(await open().read(),{status:'done',answer:{...providerAnswer,explanationNote:''}});
assert.deepEqual(await open().submit({...selection,tier:'deep'}),{status:'running'});
armed=null;await desk.alarm();
assert.equal(modelCalls,2);
assert.deepEqual(await open().read(),{status:'done',answer:{...providerAnswer,explanationNote:''}});
await assert.rejects(open().submit({...selection,tier:'deep'}),/难题详解次数/);
assert.deepEqual(await open().submit(selection),{status:'running'});
assert.notEqual(id,saved.get('cloud-alice'));
assert.deepEqual(await open().cancel(),{status:'cancelled'});
armed=null;await desk.alarm();
assert.equal(modelCalls,2);
assert.equal((await call('/v1/jobs/'+randomUUID(),'POST',{token:bobSession.token,body:{image:jpeg}})).status,429);

index.access.disabledAccounts.push(alice.nameHash);now+=61000;
assert.equal((await call(path,'GET',{token:aliceSession.token})).status,401);
now+=3600000;armed=null;await desk.alarm();
assert.equal([...entries].filter(([key])=>key.startsWith('job:')||key.startsWith('input:')).length,0);
const catalog=new URL('../docs/catalog/',import.meta.url);
const publicRecords=new Map();
for(const file of (await readdir(catalog)).filter(file=>/^(physics|mathematics)-/.test(file))){
 for(const q of JSON.parse(await readFile(new URL(file,catalog),'utf8')))if(reviewed.ids().includes(q.id))publicRecords.set(q.id,q);
}
assert.equal(publicRecords.size,reviewed.ids().length);
for(const q of publicRecords.values()){
 assert.equal(typeof reviewed.get(q).solution,'string');
 assert.equal(reviewed.get({...q,localPDF:true}),undefined);
 assert.equal(reviewed.get({...q,id:q.id+'x'}),undefined);
}
console.log('Cloud AI: both vision routes, weighted quota, archived login, account isolation, background bilingual result, cancellation, deletion and reviewed public IDs passed.');
