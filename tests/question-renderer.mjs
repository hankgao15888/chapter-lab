import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import geometry from '../docs/question-geometry.js';

const source=fs.readFileSync(new URL('../docs/question-renderer.js',import.meta.url),'utf8');
const rendered=[];
let requests=0,failPage=true,white=true;
const pdf={
 async getPage(n){
  return {
   getViewport:()=>({width:595,height:842}),cleanup(){},
   render({canvasContext}){
    rendered.push(n);
    canvasContext.page=n;
    return {promise:n===28&&failPage?Promise.reject(Error('canvas unavailable')):Promise.resolve()};
   }
  };
 },async destroy(){}
};
const env={
 URL,AbortController,TextDecoder,setTimeout,clearTimeout,console:{warn(){}},
 navigator:{maxTouchPoints:5},ChapterLabGeometry:geometry,
 pdfjs:{GlobalWorkerOptions:{},getDocument(opts){
  assert.equal(opts.isOffscreenCanvasSupported,false);
  return {promise:Promise.resolve(pdf)};
 }},
 async fetch(){
  if(++requests===1)throw Error('interrupted');
  return new Response('%PDF-1.7');
 },
 Image:class {set src(value){this.naturalWidth=600;this.onload();}},
 document:{baseURI:'https://example.org/',createElement(){
  return {
   getContext(){return this;},drawImage(){},
   getImageData(){const v=white?255:0;white=false;return {data:[v,v,v,255]};},
   toBlob(cb){cb(new Blob(['test']));},toDataURL(){return 'data:image/jpeg;base64,AA==';}
  };
 }}
};
vm.runInNewContext(source.replace("import(new URL('vendor/pdfjs/pdf.min.mjs',document.baseURI).href)",'Promise.resolve(pdfjs)'),env);
const viewer=env.ChapterLabQuestions;
const q={id:'Q14',images:[],qp:'https://example.org/q.pdf',parts:[26,27,28,29].map(page=>({page,box:[35,45,544,787]}))};
const steps=[];
viewer.subscribe((id,state)=>{
 if(state.status==='loading'&&state.preview.length){
  assert.equal(q.images.length,0,'partial questions cannot be exported');
  steps.push(state.preview.length);
 }
});
const first=viewer.load(q);
assert.equal(first,viewer.load(q));
await assert.rejects(first,/canvas unavailable/);
assert.equal(requests,2);
assert.deepEqual(steps,[1,2]);
assert.equal(viewer.state(q.id).status,'error');
assert.match(viewer.state(q.id).error,/28/);
assert.equal(viewer.state(q.id).preview.length,2);
assert.match(viewer.state(q.id).preview[0],/^data:image\/jpeg/);
assert.equal(q.images.length,0);
failPage=false;
assert.equal((await viewer.load(q)).length,4);
assert.deepEqual(rendered,[26,26,27,28,28,28,29]);
assert.equal(viewer.state(q.id).status,'ready');
await viewer.load(q,{compact:true});
assert.ok(q.images.length===4&&q.images.every(s=>s.startsWith('data:image/jpeg')));
q.images=['blob:local'];
assert.equal(viewer.canReload(q),false);
await viewer.load(q,{compact:true});
assert.deepEqual(q.images,['blob:local']);
console.log('Tablet question rendering, blank-page fallback, download retry, partial progress and local image protection passed.');
