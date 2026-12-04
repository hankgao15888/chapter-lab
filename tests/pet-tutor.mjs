import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {createBridge,explanationParts,llamaSolver,SITE_ORIGIN} from '../local-ai/bridge.mjs';
const {solve}=createRequire(import.meta.url)('../docs/pet-tutor.js');
const jpeg='data:image/jpeg;base64,'+Buffer.from([255,216,1,2,3,4,5,6,7,8,255,217]).toString('base64');
let forwarded=0,ready=false,holdAt,omitEnglish=false,started,modelStopped,expansions=0;
const modelPort=27311;
const reason='b) 解释为什么斜率恒定。\n(1) 取直线上两点。\n(2) 说明：直线上的纵坐标与横坐标变化量之比恒定。';
const solution={approach:'先找两点，再计算斜率。',solution:'(a) 斜率 = 12 ÷ 4 = 3。\n'+reason,explanations:[{part:'(b)',english:'The gradient is constant because the graph is a straight line.',reason}],explanationNote:'',knowledge:['直线斜率']};
const outline='(a) 先选择图上的两个点。\n使用斜率公式 m = Δy / Δx。\n再代入图上的数据。';
const lengthFirst='(a) 斜率 = 12 ÷ 4 = 3。';
const lengthNext='(b) 方程为 2x = 10。\nx = 5。';
const extraWorking='c) 计算速度\n物体从静止开始以每二次方秒三米的加速度做匀加速运动。\n使用初速度为零时的匀加速公式计算四秒后的末速度。\n将加速度三和时间四代入可得到每秒十二米的末速度。';
const event=(content,finish_reason=null)=>'data: '+JSON.stringify({choices:[{delta:{content},finish_reason}]})+'\n\n';
assert.deepEqual(explanationParts('解释\n合力为零，所以速度不变。'),[
 {part:'',text:'解释\n合力为零，所以速度不变。'}
]);
assert.deepEqual(explanationParts('解释：(b) 直线的斜率恒定。'),[
 {part:'(b)',text:'解释：(b) 直线的斜率恒定。'}
]);
assert.deepEqual(explanationParts('**(a) 解释**\n1. 合力为零。\n(b) 计算速度\n12 m/s\n### （c）（ii）Describe the motion'),[
 {part:'(a)',text:'**(a) 解释**\n1. 合力为零。'},
 {part:'(c)(ii)',text:'### （c）（ii）Describe the motion'}
]);
const run=llamaSolver({port:modelPort,key:'model-only-test-key',fetcher:async(url,init)=>{
 forwarded++;
 assert.equal(url,'http://127.0.0.1:'+modelPort+'/v1/chat/completions');
 assert.equal(init.redirect,'error');
 assert.equal(init.headers.Authorization,'Bearer model-only-test-key');
 const request=JSON.parse(init.body);
 assert.equal(request.model,'chapter-lab-qwen');
 assert(!('tools' in request));
 const stage=request.response_format?'solution':'english';
 if(holdAt===stage){
  started?.();
  await new Promise((_,reject)=>init.signal.addEventListener('abort',()=>{modelStopped?.();reject(init.signal.reason);},{once:true}));
 }
 if(!request.response_format){
  assert.equal(request.stream,false);
  assert.equal(request.messages[1].content,reason);
  assert.match(request.messages[0].content,/complete answer.*in English/);
  return Response.json({choices:[{finish_reason:'stop',message:{content:omitEnglish?'英文未生成':solution.explanations[0].english}}]});
 }
 assert.equal(request.stream,true);
 assert.equal(request.messages[1].content[1].image_url.url,jpeg);
 assert.match(request.messages[1].content[0].text,/Find the gradient/);
 const instructions=request.messages[0].content;
 assert.match(instructions,/单位换算.*带单位代入.*中间结果/);
 assert.deepEqual(request.response_format.json_schema.schema.required,['solution','knowledge','approach']);
 if(holdAt==='length'){
  const continued=request.messages[1].content[0].text.startsWith('接着前文');
  if(continued)assert.match(request.messages[1].content[0].text,/12 ÷ 4 = 3/);
  const raw=continued?JSON.stringify({solution:lengthFirst+'\n'+lengthNext,knowledge:['一元一次方程'],approach:''}):'{"solution":"'+lengthFirst+'\\n(b) 尚未写完';
  return new Response(event(raw)+event('',continued?'stop':'length')+'data: [DONE]\n\n');
 }
 if(holdAt==='partial'){
  const fragment='{"solution":"(a) 斜率 = 12 ÷ 4 = 3。\\n(b) 未完成';
  return new Response(new ReadableStream({start(controller){
   controller.enqueue(new TextEncoder().encode(event(fragment)));
   init.signal.addEventListener('abort',()=>controller.error(init.signal.reason),{once:true});
  }}));
 }
 if(holdAt==='repeating'){
  const fragment=JSON.stringify({solution:solution.solution+'\n知识：\n- 直线的斜率\n- 坐标变化量\n- 直线的斜率\n'}).slice(0,-2);
  return new Response(new ReadableStream({start(controller){
   controller.enqueue(new TextEncoder().encode(event(fragment)));
  }}));
 }
 if(holdAt==='step-loop'){
  const repeated=extraWorking.slice(extraWorking.indexOf('\n'));
  const fragment=JSON.stringify({solution:solution.solution+'\n'+extraWorking+repeated+'\n'}).slice(0,-2);
  return new Response(new ReadableStream({start(controller){
   controller.enqueue(new TextEncoder().encode(event(fragment)));
  }}));
 }
 const expanding=request.messages[1].content[0].text.startsWith('上一轮只写了思路');
 if(expanding)expansions++;
 const working=holdAt==='outline-only'||(holdAt==='outline'&&!expanding)?outline:solution.solution;
 const content=JSON.stringify({solution:working,knowledge:solution.knowledge,approach:solution.approach});
 const stream=new TextEncoder().encode(event(content.slice(0,18))+event(content.slice(18))+event('','stop')+'data: [DONE]\n\n');
 return new Response(new ReadableStream({start(controller){
  for(let offset=0;offset<stream.length;offset+=9)controller.enqueue(stream.slice(offset,offset+9));
  controller.close();
 }}));
}});
const bridge=createBridge({solve:run,ready:()=>ready,port:0,timeoutMs:500});
bridge.listen(0,'127.0.0.1');
await once(bridge,'listening');
const local='http://127.0.0.1:'+bridge.address().port;
const headers={Origin:SITE_ORIGIN,'Content-Type':'application/json'};
const request=(data={image:jpeg,text:'Find the gradient.'},extra={})=>fetch(local+'/v1/solve',{method:'POST',headers,body:JSON.stringify(data),...extra});
try{
 const check=await fetch(local+'/health',{headers:{Origin:SITE_ORIGIN}});
 assert.equal(check.headers.get('Access-Control-Allow-Origin'),SITE_ORIGIN);
 assert.deepEqual(await check.json(),{service:"chapter-lab-local-ai",ready:false,version:4});
 assert.equal((await request()).status,503);
 ready=true;
 const preflight=await fetch(local+'/v1/solve',{method:'OPTIONS',headers:{Origin:SITE_ORIGIN,'Access-Control-Request-Method':'POST'}});
 assert.equal(preflight.status,204);
 assert.equal(preflight.headers.get('Access-Control-Allow-Headers'),'Content-Type');
 const rejected=await request(undefined,{headers:{Origin:'https://unrelated.example','Content-Type':'application/json'}});
 assert.equal(rejected.status,403);
 assert.equal(rejected.headers.get('Access-Control-Allow-Origin'),null);
 assert.equal((await request(undefined,{headers:{'Content-Type':'application/json'}})).status,403);
 assert.equal((await request({image:'https://unrelated.example/image.jpg'})).status,400);
 assert.equal(forwarded,0);
 const image={width:160,height:100,toDataURL(format){assert.equal(format,'image/jpeg');return jpeg;}};
 const result=await solve({image,text:'Find the gradient.',fetcher:(url,init)=>{
  assert.equal(url,'http://127.0.0.1:18769/v1/solve');
  assert.equal(init.targetAddressSpace,'loopback');
  assert.equal(init.credentials,'omit');
  return fetch(local+'/v1/solve',{...init,headers:{...init.headers,Origin:SITE_ORIGIN}});
 }});
 assert.deepEqual(result,solution);
 const legacy=await solve({image,fetcher:async()=>Response.json({solution:solution.solution,knowledge:solution.knowledge})});
 assert.equal(legacy.approach,'');
 assert.deepEqual(legacy.explanations,[]);
 const explainOnly=await solve({image,fetcher:async()=>Response.json({...solution,solution:''})});
 assert.equal(explainOnly.explanations[0].english,solution.explanations[0].english);
 assert.equal(legacy.solution,solution.solution);
 await assert.rejects(solve({image,text:'Find the gradient.',fetcher:async()=>{throw TypeError('offline');}}),/连不上本机 AI/);
 assert.equal(forwarded,2);
 omitEnglish=true;
 const partial=await (await request()).json();
 assert.equal(partial.solution,solution.solution);
 assert.deepEqual(partial.explanations,[]);
 assert.match(partial.explanationNote,/英文作答未生成完整/);
 omitEnglish=false;

 holdAt='english';
 const englishTimedOut=await request();
 assert.equal(englishTimedOut.status,200);
 const completed=await englishTimedOut.json();
 assert.equal(completed.solution,solution.solution);
 assert.deepEqual(completed.knowledge,solution.knowledge);
 assert.match(completed.explanationNote,/英文作答时超时/);
 holdAt='solution';
 const solutionTimedOut=await request();
 assert.equal(solutionTimedOut.status,504);
 assert.match((await solutionTimedOut.json()).error,/限时内未完成解法/);
 holdAt='partial';
 const recovered=await request();
 assert.equal(recovered.status,200);
 const recoveredAnswer=await recovered.json();
 assert.equal(recoveredAnswer.solution,'(a) 斜率 = 12 ÷ 4 = 3。');
 assert.match(recoveredAnswer.solutionNote,/只生成了部分解析/);
 holdAt='repeating';
 const repeated=await request();
 assert.equal(repeated.status,200);
 assert.deepEqual(await repeated.json(),{...solution,approach:'',knowledge:['直线的斜率','坐标变化量']});
 holdAt='step-loop';
 const stoppedLoop=await request();
 assert.equal(stoppedLoop.status,200);
 const stoppedAnswer=await stoppedLoop.json();
 assert.equal(stoppedAnswer.solution,solution.solution+'\n'+extraWorking);
 assert.match(stoppedAnswer.solutionNote,/重复说明/);
 assert.deepEqual(stoppedAnswer.explanations,solution.explanations);
 holdAt='outline';
 assert.deepEqual(await (await request()).json(),solution);
 assert.equal(expansions,1);
 holdAt='outline-only';
 const stillOutline=await (await request()).json();
 assert.equal(stillOutline.solution,outline);
 assert.match(stillOutline.solutionNote,/具体过程尚未完成/);
 assert.deepEqual(stillOutline.explanations,[]);
 assert.equal(expansions,2);
 holdAt='length';
 const continued=await (await request()).json();
 assert.equal(continued.solution,lengthFirst+'\n'+lengthNext);
 assert.deepEqual(continued.knowledge,['一元一次方程']);
 assert.equal(continued.solutionNote,undefined);
 holdAt=undefined;
 assert.equal((await request()).status,200);

 const modelStarted=new Promise(r=>started=r);
 const cancelled=new Promise(r=>modelStopped=r);
 const controller=new AbortController();holdAt='solution';
 const running=request(undefined,{signal:controller.signal}).catch(e=>e);
 await modelStarted;
 assert.equal((await request()).status,429);
 controller.abort();
 await cancelled;await running;
}finally{
 bridge.close();bridge.closeAllConnections();
}
console.log('Pet local AI: loopback, site restriction, CORS, worked-solution retry, bilingual output, timeout recovery and cancellation passed.');
