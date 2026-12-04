import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {setTimeout} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';
import {createBridge,SITE_ORIGIN} from '../local-ai/bridge.mjs';

const {createTaskClient}=createRequire(import.meta.url)('../docs/pet-tutor.js');
const jpeg='data:image/jpeg;base64,'+Buffer.from([255,216,1,2,3,4,5,6,7,8,255,217]).toString('base64');
const selection={image:{width:160,height:100,toDataURL:()=>jpeg},text:'Solve 3x + 5 = 20.'};
const answer={approach:'先移项，再除以系数。',solution:'3x = 20 − 5 = 15。\nx = 15 ÷ 3 = 5。',knowledge:['解一元一次方程'],explanations:[],explanationNote:''};

let release,stopped;
const bridge=createBridge({port:0,timeoutMs:20,solve:async(input,signal)=>{
 assert.deepEqual(input,{image:jpeg,text:selection.text});
 return new Promise((resolve,reject)=>{
  release=()=>resolve(answer);
  signal.addEventListener('abort',()=>{stopped=true;reject(signal.reason);},{once:true});
 });
}});
bridge.listen(0,'127.0.0.1');
await once(bridge,'listening');
const local='http://127.0.0.1:'+bridge.address().port;
const stored=new Map();
const storage={getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)};
const fetcher=(url,init)=>fetch(local+new URL(url).pathname,{...init,headers:{...init?.headers,Origin:SITE_ORIGIN}});
const openPage=key=>createTaskClient({key,storage,fetcher});
const tutorScript=await readFile(new URL('../docs/pet-tutor.js',import.meta.url),'utf8');
const timers=new Set();
function openTutorView(){
 const element=()=>({hidden:true,children:[],classList:{toggle(){}},replaceChildren(){this.children=[];},append(child){this.children.push(child);}});
 const root={
  AbortSignal,fetch:fetcher,localStorage:storage,crypto:{randomUUID},ChapterLabAuth:{currentStudent:()=> 'student-c'},
  document:{getElementById:()=>null,createElement:element},addEventListener(){},
  setTimeout(fn,delay){const timer=globalThis.setTimeout(fn,delay);timers.add(timer);return timer;},clearTimeout:globalThis.clearTimeout
 };
 runInNewContext(tutorScript,root);
 const addView=follow=>{
  const controls={button:element(),panel:element(),pet:element(),bubble:element(),result:element(),cancel:element()};
  return {...controls,...root.ChapterLabPetTutor.mount({...controls,getSelection:()=>selection,follow})};
 };
 return {pet:addView(true),pdf:addView(false)};
}
async function waitFor(check){
 for(let attempt=0;attempt<30;attempt++){
  if(check())return;
  await setTimeout(10);
 }
 assert.fail('The reloaded desk pet did not display the background task');
}

try{
 const initial=openPage('student-a');
 assert.equal(await initial.read(),null);
 assert.deepEqual(await initial.submit(selection),{status:'running'});
 await setTimeout(40);
 const reloaded=openPage('student-a');
 assert.deepEqual(await reloaded.read(),{status:'running'});
 assert.equal(stopped,undefined);

 const other=openPage('student-b');
 await assert.rejects(other.submit(selection),/正在解另一道题/);
 assert.equal(await other.read(),null);
 const taskPath='/v1/jobs/'+stored.get('student-a');
 for(const method of ['GET','DELETE']){
  const unauthorized=await fetch(local+taskPath,{method,headers:{Origin:'https://unrelated.example'}});
  assert.equal(unauthorized.status,403);
 }
 assert.equal((await fetcher(local+'/v1/jobs/'+randomUUID())).status,404);
 const preflight=await fetch(local+taskPath,{method:'OPTIONS',headers:{Origin:SITE_ORIGIN,'Access-Control-Request-Method':'DELETE'}});
 assert.equal(preflight.status,204);
 assert.match(preflight.headers.get('Access-Control-Allow-Methods'),/DELETE/);

 release();
 assert.deepEqual(await reloaded.read(),{status:'done',answer});
 assert.deepEqual(await openPage('student-a').read(),{status:'done',answer});
 assert.equal(await other.read(),null);

 assert.deepEqual(await reloaded.submit(selection),{status:'running'});
 const controller=openPage('student-a');
 assert.deepEqual(await controller.cancel(),{status:'cancelled'});
 assert.equal(stopped,true);
 assert.deepEqual(await initial.read(),{status:'cancelled'});
 assert.deepEqual(await controller.cancel(),{status:'cancelled'});
 assert.deepEqual(await other.submit(selection),{status:'running'});
 release();
 assert.deepEqual(await other.read(),{status:'done',answer});

 stopped=false;
 const firstWindow=openTutorView();
 await firstWindow.pdf.button.onclick();
 assert.equal(firstWindow.pdf.panel.hidden,false);
 assert.match(firstWindow.pet.bubble.textContent,/正在后台解题/);
 firstWindow.pdf.reset();
 assert.equal(firstWindow.pdf.panel.hidden,true);
 assert.equal(stopped,false);
 const reopened=openTutorView();
 await waitFor(()=>reopened.pet.panel.hidden===false);
 assert.match(reopened.pet.bubble.textContent,/正在后台解题/);
 assert.equal(reopened.pet.cancel.hidden,false);
 release();
 await reopened.pet.refresh();
 assert.equal(reopened.pet.cancel.hidden,true);
 assert(reopened.pet.result.children.some(child=>child.textContent===answer.solution));
 const sections=reopened.pet.result.children.map(child=>child.textContent);
 assert.deepEqual(sections.slice(0,4),['具体解题过程',answer.solution,'解题思路',answer.approach]);
}finally{
 for(const timer of timers)clearTimeout(timer);
 bridge.close();bridge.closeAllConnections();
}
console.log('Pet background tasks survive closing the PDF view, reload and the legacy time limit, restore results, isolate students and cancel only on request.');
