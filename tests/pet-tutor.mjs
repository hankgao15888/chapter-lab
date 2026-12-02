import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {solve}=createRequire(import.meta.url)('../docs/pet-tutor.js');
const image={},controller=new AbortController();
let destroyed=0,progress=0;
const model={async create(options){
 assert.equal(options.signal,controller.signal);
 assert(options.expectedInputs.some(item=>item.type==='image'));
 options.monitor({addEventListener(name,callback){assert.equal(name,'downloadprogress');callback({loaded:.5});}});
 return {async prompt(messages,options){
  assert.equal(messages[0].content[1].value,image);
  assert(messages[0].content[0].value.endsWith('Find the gradient.'));
  assert.deepEqual(options.responseConstraint.required,['solution','knowledge']);
  return JSON.stringify({solution:'Use rise over run.',knowledge:['Gradient']});
 },destroy(){destroyed++;}};
}};
assert.deepEqual(await solve({model,image,text:'Find the gradient.',signal:controller.signal,onProgress:n=>progress=n}),{solution:'Use rise over run.',knowledge:['Gradient']});
assert.equal(progress,50);assert.equal(destroyed,1);
await assert.rejects(solve({model:null}),/本地 AI/);
await assert.rejects(solve({model:{async create(){return {async prompt(){return '{}';},destroy(){destroyed++;}};}}}),/完整解析/);
assert.equal(destroyed,2);
console.log('Pet tutor: image input, restricted response format, model progress, unsupported browsers and session cleanup passed.');
