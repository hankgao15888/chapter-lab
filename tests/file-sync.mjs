import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import worker, {SyncVault} from '../file-sync-service/worker.mjs';
const require=createRequire(import.meta.url),core=require('../docs/file-sync-core.js'),folderAPI=require('../docs/file-sync-folder.js');
const practiceModel=require('../docs/practice-sync.js');
const owner='b'.repeat(64),other='c'.repeat(64);
const code=core.newCode(),keys=await core.keys(code,owner);
assert(core.validCode(code));assert.notEqual(keys.vault,(await core.keys(code,other)).vault);
const pdf=new Blob(['%PDF-1.7 private original']);
const hash=Buffer.from(await crypto.subtle.digest('SHA-256',await pdf.arrayBuffer())).toString('hex');
const id=`${owner}:${hash}`;
const png=new Blob([new Uint8Array([137,80,78,71,13,10,26,10])],{type:'image/png'});
const record={metadata:{id,owner,fingerprint:hash,title:'My private worksheet',filename:'my-paper.pdf',subject:'physics',pageCount:4,size:pdf.size,createdAt:'2026-11-25T10:00:00Z',questions:[{id:'q1',label:'Stitched question',wrongParts:['(b)(ii)','(c)'],text:'Worked example',type:'calculation',chapters:['physics-3.2'],savedAt:'2026-11-25T10:00:00Z',notebookStatus:'wrong',parts:[{page:1,left:.1,right:.9,top:.3,bottom:.6},{page:2,left:.2,right:.8,top:.1,bottom:.3}]}]},blob:pdf,answers:[{questionId:'q1',filename:'answer.png',type:'image/png',blob:png}]};
const packageBlob=await core.pack([record],owner,keys.key);
assert(!(await packageBlob.text()).includes('private original'));
assert(!(await packageBlob.text()).includes('My private worksheet'));
assert.notDeepEqual(await (await core.pack([record],owner,keys.key)).arrayBuffer(),await packageBlob.arrayBuffer(),'Encryption must use a new nonce');
const [ready]=await core.unpack(packageBlob,owner,keys.key);
assert.deepEqual(ready.metadata.questions,record.metadata.questions);
assert.deepEqual(await ready.answers[0].blob.arrayBuffer(),await png.arrayBuffer());
assert.equal(await ready.blob.text(),await pdf.text());
await assert.rejects(core.unpack(packageBlob,other,(await core.keys(code,other)).key),/无法解锁/);
await assert.rejects(core.unpack(packageBlob,owner,(await core.keys(core.newCode(),owner)).key),/无法解锁/);
const tampered=new Uint8Array(await packageBlob.arrayBuffer());tampered[tampered.length-1]^=1;
await assert.rejects(core.unpack(new Blob([tampered]),owner,keys.key),/无法解锁/);
const destination=new Map();
const store={async restore(owner,item){if(destination.has(item.metadata.id))return false;destination.set(item.metadata.id,structuredClone(item));return true;},async snapshot(owner,id){return destination.get(id)||null;}};
assert.deepEqual(await core.merge(store,owner,[ready]),{added:1,same:0,conflicts:0});
assert.deepEqual(await core.merge(store,owner,[ready]),{added:0,same:1,conflicts:0});
destination.get(id).metadata.questions[0].notebookStatus='correct';
const conflicting=await core.merge(store,owner,[ready]);assert.deepEqual(conflicting,{added:1,same:0,conflicts:1});
assert.equal(destination.get(id).metadata.questions[0].notebookStatus,'correct');
assert.equal([...destination.values()].find(item=>item.metadata.id!==id).metadata.questions[0].notebookStatus,'wrong');
assert.deepEqual(await core.merge(store,owner,[ready]),{added:0,same:1,conflicts:0});
const vaults=new Map();
const namespace={getByName(name){
 if(!vaults.has(name)){
  const records=new Map();
  const storage={get:async key=>structuredClone(records.get(key)),put:async(key,value)=>{records.set(key,structuredClone(value));},delete:async key=>{for(const item of [].concat(key))records.delete(item);}};
  vaults.set(name,{records,storage,vault:new SyncVault({storage})});
 }
 return vaults.get(name).vault;
}};
const origin='https://hankgao15888.github.io';
const otherKeys=await core.keys(code,other);
const env={SYNC_ORIGINS:origin,SYNC_VAULTS:keys.vault,PRIVATE_VAULTS:namespace};
const request=(method,options={})=>worker.fetch(new Request('https://example.invalid/v1/files',{
 method,body:options.body,headers:{Origin:options.origin||origin,...(options.token===null?{}:{Authorization:`Bearer ${options.token||keys.token}`}),...options.headers}
}),env);
assert.equal((await request('OPTIONS')).status,204);
assert.equal((await request('GET',{token:null})).status,401);
assert.equal((await request('GET',{token:otherKeys.token})).status,403);
assert.equal(vaults.size,0);
assert.equal((await request('GET',{origin:'https://example.org'})).status,403);
assert.equal((await request('GET')).status,404);
const uploadHeaders={'Content-Type':'application/octet-stream','Content-Length':String(packageBlob.size)};
assert.equal((await request('PUT',{body:packageBlob,headers:uploadHeaders})).status,428);
const uploaded=await request('PUT',{body:packageBlob,headers:{...uploadHeaders,'If-None-Match':'*'}});
assert.equal(uploaded.status,204);
assert.equal((await request('PUT',{body:packageBlob,headers:{...uploadHeaders,'If-None-Match':'*'}})).status,412);
const response=await request('GET');
assert.equal(response.headers.get('Access-Control-Expose-Headers'),'ETag');
assert.equal(response.headers.get('Cache-Control'),'no-store');
assert.equal((await core.unpack(await response.blob(),owner,keys.key))[0].answers[0].filename,'answer.png');
assert.equal((await request('PUT',{body:packageBlob,headers:{...uploadHeaders,'If-Match':response.headers.get('etag')}})).status,204);
assert.equal((await request('PUT',{body:packageBlob,headers:{...uploadHeaders,'If-Match':response.headers.get('etag')}})).status,412);
const vaultState=vaults.get(keys.vault);
const previous=await request('GET');
await previous.arrayBuffer();
const previousETag=previous.headers.get('etag');
const bigAnswer=new Blob([new Uint8Array(1_100_000).fill(187)]);
const largerPackage=await core.pack([{...record,answers:[{...record.answers[0],blob:bigAnswer}]}],owner,keys.key);
const largeHeaders={...uploadHeaders,'Content-Length':String(largerPackage.size),'If-Match':previousETag};
assert.equal((await request('PUT',{body:largerPackage.slice(0,600_000),headers:largeHeaders})).status,400);
assert(vaultState.records.has('staged'));
vaultState.vault=new SyncVault({storage:vaultState.storage});
const afterRestart=await request('GET');
assert.equal(afterRestart.headers.get('etag'),previousETag);
assert.deepEqual(await afterRestart.arrayBuffer(),await packageBlob.arrayBuffer());

const replacements=await Promise.all([request('PUT',{body:largerPackage,headers:largeHeaders}),request('PUT',{body:largerPackage,headers:largeHeaders})]);
assert.equal(replacements.filter(item=>item.status===204).length,1);
assert(replacements.some(item=>item.status===409||item.status===412));
assert(!vaultState.records.has('staged'));
assert.equal([...vaultState.records.keys()].filter(key=>key.startsWith('chunk:')).length,3);
const inProgress=await request('GET');
assert.equal((await request('PUT',{body:largerPackage,headers:{...largeHeaders,'If-Match':inProgress.headers.get('etag')}})).status,409);
await inProgress.body.cancel();
const restored=await request('GET');
const [restoredPdf]=await core.unpack(await restored.blob(),owner,keys.key);
assert.deepEqual(restoredPdf.metadata.questions,record.metadata.questions);
assert.deepEqual(await restoredPdf.answers[0].blob.arrayBuffer(),await bigAnswer.arrayBuffer());
const baseTag=restored.headers.get('etag');
const partBytes=512*1024,partCount=Math.ceil(largerPackage.size/partBytes);
const uploadId='c'.repeat(32);
async function part(index,{token=keys.token,id=uploadId,expected=baseTag}={}){
 const data=Buffer.from(await largerPackage.slice(index*partBytes,(index+1)*partBytes).arrayBuffer()).toString('base64');
 return worker.fetch(new Request('https://example.invalid/v1/files/chunk',{method:'POST',
  headers:{Origin:origin,'Content-Type':'text/plain'},body:JSON.stringify({token,id,expected,index,size:largerPackage.size,data})
 }),env);
}
assert.equal((await request('GET',{headers:{'If-None-Match':baseTag}})).status,304);
assert.equal((await part(0,{token:'0'.repeat(64)})).status,403);
assert.equal((await part(0,{expected:previousETag})).status,412);
assert.equal((await part(0)).status,202);
assert.equal((await part(0)).status,202);
assert.equal((await part(0,{id:'d'.repeat(32)})).status,409);
assert.equal((await request('PUT',{body:largerPackage,headers:{...largeHeaders,'If-Match':baseTag}})).status,409);
const beforeCommit=await request('GET');
assert.equal(beforeCommit.headers.get('etag'),baseTag);
await beforeCommit.arrayBuffer();
vaultState.vault=new SyncVault({storage:vaultState.storage});
for(let index=1;index<partCount-1;index++)assert.equal((await part(index)).status,202);
const committed=await part(partCount-1);
assert.equal(committed.status,204);
assert.equal((await part(partCount-1)).headers.get('etag'),committed.headers.get('etag'));
const committedBackup=await request('GET');
assert.deepEqual(await committedBackup.arrayBuffer(),await largerPackage.arrayBuffer());
env['SYNC_VAULT_'+otherKeys.vault.toUpperCase()]='enabled';
assert.equal((await request('GET',{token:otherKeys.token})).status,404);
const originalVault=await request('GET');
assert.equal(originalVault.status,200,'The existing vault remains accessible when an individual vault is added');
await originalVault.body.cancel();
assert.equal((await request('GET',{token:'0'.repeat(64)})).status,403);
assert.equal(vaults.size,2);
const html=fs.readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
for(const match of fs.readFileSync(new URL('../docs/file-sync.js',import.meta.url),'utf8').matchAll(/\$\('(fileSync\w+)'\)/g))assert(html.includes(`id="${match[1]}"`));
console.log('File sync: complete encrypted round trips, changed snapshots, wrong students/keys, tamper detection, private storage authentication and conditional updates passed.');

// Two independent browser profiles: export on device one and recover using device two.
function device(initial,folder=null,{syncCode,cloud=false,loginSync,practiceSync,savedSettings,unavailableHost,dropChunkResponse,initialBank=[],refusedHost,confirm=()=>true}={}){
 const pictures=new Map(initialBank.map(row=>[row.id,row]));
 const data=new Map(initial.map(item=>[item.metadata.id,structuredClone(item)]));
 const storage=new Map(),controls=new Map(),downloads=[],relayAttempts=[],chunkAttempts=[];
 const timers=new Map(),events=new Map();let sequence=0,rendered=0,offline=false,slowGet,slowGetStarted;
 if(syncCode)storage.set('chapterlab-file-sync-v1:'+owner,JSON.stringify({code:syncCode,...savedSettings}));
 let remembered=null;
 function control(id){
  if(!controls.has(id))controls.set(id,{value:'',options:[],append(option){this.options.push(option);},replaceChildren(){this.options=[];},addEventListener(){},showModal(){this.open=true;}});
  return controls.get(id);
 }
 const context=vm.createContext({ChapterLabFileSyncCore:core,ChapterLabPracticeSync:practiceModel,ChapterLabSyncFolder:folderAPI,ChapterLabCloudAI:loginSync,showDirectoryPicker:folder?async()=>folder:undefined,document:{getElementById:control,createElement:()=>({}),addEventListener:(name,fn)=>events.set(name,fn)},
  setTimeout(fn,ms){const id=++sequence;if(ms===800||ms===1600)queueMicrotask(fn);else timers.set(id,{fn,ms});return id;},clearTimeout(id){timers.delete(id);},addEventListener:(name,fn)=>events.set(name,fn),
  AbortController,URL,btoa,location:{hostname:'example.test'},fetch:async(url,{method,headers,body,signal}={})=>{
   if(offline)throw Error('Offline');
   if(url==='file-sync-config.json')return {ok:true,json:async()=>({endpoint:cloud?'https://example.invalid':''})};
   if(new URL(url).hostname===refusedHost)return new Response(null,{status:403});
   if(new URL(url).pathname==='/v1/files/read'){
    const {hostname}=new URL(url);
    relayAttempts.push(hostname);
    if(hostname===unavailableHost)return new Response(null,{status:503});
    assert.equal(method,'POST');
    assert.deepEqual(Object.keys(headers),['Content-Type']);
    assert.match(headers['Content-Type'],/^text\/plain/);
    const {token,etag}=JSON.parse(body);
    return worker.fetch(new Request('https://example.invalid/v1/files',{headers:{Origin:origin,Authorization:'Bearer '+token,...(etag&&{'If-None-Match':etag})}}),env);
   }
   if(new URL(url).pathname==='/v1/files/chunk'){
    const {id,index}=JSON.parse(body);
    chunkAttempts.push({id,index});
    const response=await worker.fetch(new Request(url,{method,headers:{...headers,Origin:origin},body}),env);
    if(dropChunkResponse===index&&chunkAttempts.filter(part=>part.index===index).length===1)return new Response(null,{status:503});
    return response;
   }
   if(method==='GET'&&slowGet)return new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});slowGetStarted();
   });
   return worker.fetch(new Request(url,{method,headers:{...headers,Origin:origin,...(body?{'Content-Length':String(body.size)}:{})},body}),env);
  },
  localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},confirm});
 vm.runInContext(fs.readFileSync(new URL('../docs/file-sync.js',import.meta.url),'utf8'),context);
 const sync=context.ChapterLabFileSync.create({owner:async()=>owner,practiceSync,store:{
  async list(){return [...data.values()].map(item=>item.metadata);},
  async bank(){return [...pictures.values()];},
  async mergeBank(_owner,rows){
   let changed=false;
   for(const row of rows)if(!pictures.has(row.id)){pictures.set(row.id,row);changed=true;}
   return {changed,needsUpload:pictures.size>rows.length};
  },
  async snapshot(owner,id){return data.get(id);},
  async setSyncDirectory(owner,handle){remembered=handle;},
  async getSyncDirectory(){return remembered;},
  async restore(owner,item,replace){const original=data.get(item.metadata.id);if(original&&(!replace||original.metadata.syncRevision!==replace.revision||!replace.allowed()))return false;data.set(item.metadata.id,structuredClone(item));return true;}
 },download:(blob,name)=>downloads.push({blob,name}),onRestored(){rendered++;}});
 const fire=([id,{fn}])=>{timers.delete(id);return fn();};
 return {control,downloads,data,pictures,sync,unlock:context.ChapterLabFileSync.unlock,rendered:()=>rendered,storage,relayAttempts,chunkAttempts,setOffline(value){offline=value;},setSlowGet(value){
  slowGet=value;return value?new Promise(resolve=>{slowGetStarted=resolve;}):undefined;
 },event(name){events.get(name)?.();},fireTimer(ms){
  const pending=[...timers].find(([,timer])=>timer.ms===ms);
  assert(pending,'Expected timer '+ms);return fire(pending);
 },async flush(){
  let count=0;while(timers.size){assert(count++<8,'Scheduled sync must settle');await fire(timers.entries().next().value);}
 }};
}
const source=device([record]),target=device([]);
await source.control('fileSyncOpen').onclick();
await source.control('fileSyncNew').onclick();
const pairing=source.control('fileSyncCode').value;
assert(core.validCode(pairing));
assert(source.control('fileSyncPush').disabled,'Site without private provider stays local');
await source.control('fileSyncExport').onclick();
assert.match(source.downloads[0].name,/\.clsync$/);
await target.control('fileSyncOpen').onclick();
assert(target.control('fileSyncImport').disabled);
target.control('fileSyncCode').value=pairing;
await target.control('fileSyncUse').onclick();
assert.equal(target.control('fileSyncImport').disabled,false);
target.control('fileSyncImport').files=[source.downloads[0].blob];
await target.control('fileSyncImport').onchange();
assert.match(target.control('fileSyncStatus').textContent,/已导入 1 份/);
assert.deepEqual(target.data.get(id).metadata.questions,record.metadata.questions);
assert.equal(target.data.get(id).answers[0].filename,'answer.png');
console.log('Two browser profiles can move an encrypted file bundle without a cloud endpoint.');

function virtualDirectory(name){
 const children=new Map();
 const missing=()=>Object.assign(Error('Not found'),{name:'NotFoundError'});
 return {name,kind:'directory',children,async queryPermission(){return 'granted';},async requestPermission(){return 'granted';},
  async *entries(){yield* children;},
  async getDirectoryHandle(child,{create=false}={}){
   if(!children.has(child)&&!create)throw missing();
   if(!children.has(child))children.set(child,virtualDirectory(child));
   return children.get(child);
  },
  async getFileHandle(child,{create=false}={}){
   if(!children.has(child)&&!create)throw missing();
   if(!children.has(child)){
    let contents=new Blob([]);
    children.set(child,{kind:'file',async getFile(){return contents;},async createWritable(){
     let pending;
     return {async write(blob){pending=blob;},async close(){contents=pending;},async abort(){pending=null;}};
    }});
   }
   return children.get(child);
  },async removeEntry(child){children.delete(child);}
 };
}
const synced=virtualDirectory('我的坚果云'),one=device([record],synced),two=device([],synced);
await one.control('fileSyncOpen').onclick();
await one.control('fileSyncFolderPick').onclick();
assert.match(one.control('fileSyncFolderState').textContent,/我的坚果云/);
one.control('fileSyncCode').value=code;
await one.control('fileSyncUse').onclick();
await one.control('fileSyncFolderSave').onclick();
assert.match(one.control('fileSyncStatus').textContent,/已写入/);
await one.control('fileSyncFolderSave').onclick();
assert.equal((await folderAPI.list(synced,keys.vault)).length,2,'Each save produces a distinct encrypted snapshot');
assert.equal((await folderAPI.list(synced,(await core.keys(code,other)).vault)).length,0);
assert.equal(synced.children.size,1,'Only the Chapter Lab subfolder is written');
one.control('fileSyncDialog').open=false;
await one.control('fileSyncOpen').onclick();
assert.match(one.control('fileSyncFolderState').textContent,/我的坚果云/);
await two.control('fileSyncOpen').onclick();
two.control('fileSyncCode').value=code;
await two.control('fileSyncUse').onclick();
await two.control('fileSyncFolderPick').onclick();
assert.equal(two.control('fileSyncFolderPackage').options.length,3);
await two.control('fileSyncFolderRestore').onclick();
assert.match(two.control('fileSyncStatus').textContent,/已导入 1 份/);
assert.equal(two.data.get(id).answers[0].filename,'answer.png');
assert.deepEqual(two.data.get(id).metadata.questions,record.metadata.questions);
await two.control('fileSyncFolderRestore').onclick();
assert.match(two.control('fileSyncStatus').textContent,/跳过 1 份/);
assert.match(target.control('fileSyncFolderState').textContent,/下载/);
console.log('Nutstore folder workflow: independent browser profiles save and restore encrypted screenshots and answers; remembered folder and mobile fallback passed.');

vaults.clear();
const main=device([record],null,{cloud:true,syncCode:code}),fresh=device([],null,{cloud:true});
main.sync.start();await main.flush();
assert.match(main.control('fileSyncActivity').textContent,/云端备份完成/,'Opening the source automatically creates the first Cloudflare backup');
fresh.sync.start();await fresh.flush();
assert.equal(fresh.data.size,0,'A new device needs the original key');
await fresh.control('fileSyncOpen').onclick();
fresh.control('fileSyncCode').value=code;
await fresh.control('fileSyncUse').onclick();await fresh.flush();
assert.deepEqual(fresh.data.get(id).metadata.questions,record.metadata.questions);
assert.equal(fresh.data.get(id).answers[0].filename,'answer.png');
assert.equal(fresh.rendered(),1,'The questions and practice view refresh automatically');

main.data.get(id).metadata.questions[0].notebookStatus='correct';
main.sync.changed();await main.flush();
fresh.event('online');await fresh.flush();
assert.equal(fresh.data.get(id).metadata.questions[0].notebookStatus,'correct');
assert.equal(fresh.data.size,1,'A clean device updates the existing PDF without duplicating it');

main.setOffline(true);
main.data.get(id).answers[0].filename='new-answer.png';
main.sync.changed();await main.flush();
assert.equal(JSON.parse([...main.storage.values()][0]).pending,true,'Failed backup keeps unsynced edits queued');
fresh.data.get(id).metadata.questions[0].notebookStatus='wrong';
fresh.sync.changed();await fresh.flush();
main.setOffline(false);main.event('online');await main.flush();
assert.equal(main.data.get(id).answers[0].filename,'new-answer.png');
assert.equal(main.data.size,2,'Concurrent edits retain both versions');
const recovered=device([],null,{cloud:true,syncCode:code});
recovered.sync.start();await recovered.flush();
assert.equal(recovered.data.size,2,'A returning device restores both versions without opening the sync dialog');
assert.equal(recovered.data.get(id).answers[0].filename,'new-answer.png');
console.log('Automatic cloud sync: initial backup, one-time key setup, startup restore, revision updates, offline retry, and conflict preservation passed.');

const tablet=device([],null,{cloud:true,syncCode:code});
const waitingForGet=tablet.setSlowGet(true);
tablet.sync.start();
const checking=tablet.fireTimer(0);
await Promise.race([waitingForGet,checking.then(()=>{throw Error('The stalled request never started.');})]);
await tablet.control('fileSyncOpen').onclick();
assert.equal(tablet.control('fileSyncDialog').open,true);
assert.equal(tablet.control('fileSyncSkip').hidden,false);
assert.equal(tablet.control('fileSyncUse').disabled,true);
tablet.control('fileSyncSkip').onclick();
await checking;
assert.match(tablet.control('fileSyncStatus').textContent,/已跳过本次云端检查/);
assert.equal(tablet.control('fileSyncUse').disabled,false);
assert.equal(tablet.control('fileSyncImport').disabled,false);
assert.equal(tablet.control('fileSyncSkip').hidden,true);
tablet.event('online');
const waitingForAutomatic=tablet.setSlowGet(true);
const automaticRetry=tablet.fireTimer(300);
await Promise.race([waitingForAutomatic,automaticRetry.then(()=>{throw Error('The stalled automatic retry never started.');})]);
tablet.fireTimer(12000);
await automaticRetry;
assert.match(tablet.control('fileSyncStatus').textContent,/连接云端超时/);
const retry=tablet.control('fileSyncPull').onclick();
tablet.fireTimer(45000);
await retry;
assert.match(tablet.control('fileSyncStatus').textContent,/连接云端超时/);
assert.equal(tablet.data.size,0);
tablet.setSlowGet(false);
await tablet.control('fileSyncPull').onclick();
assert.equal(tablet.data.get(id).answers[0].filename,'new-answer.png');
assert.match(tablet.control('fileSyncActivity').textContent,/云端同步完成/);
console.log('Tablet sync: configuration without AbortSignal.timeout, skipping a stalled automatic check, connection timeout and manual restore passed.');

function practiceFor(student='alice',seed={}){
 const disk=new Map(Object.entries(seed));
 const model=practiceModel.open({getItem:key=>disk.get(key),setItem:(key,value)=>disk.set(key,value)},student);
 let saved=model.initial();
 return {snapshot:model.snapshot,receive(remote){const result=model.receive(remote);if(result.saved)saved=result.saved;return result.needsUpload;},get state(){return saved;},edit(produce){produce(saved);saved=model.commit(saved);},disk};
}
const q1='oxford-aqa-international-physics-2026-q1',q2='cie-international-mathematics-2025-q2';
const paper={id:'paper-1',title:'复习卷',minutes:60,subject:'physics',date:'2026-11-27T09:00:00Z',ids:[q1]};
const legacy={practice:{[q1]:'wrong'},notebook:{[q1]:{subject:'physics'}},papers:[paper],overrides:{[q1]:['physics-3.2']}};
const shared=practiceFor('alice',{'chapterlab-v1':JSON.stringify(legacy)});
assert(!practiceModel.size(shared.snapshot()),'Legacy browser-wide data is not claimed automatically on shared browsers');
const sharedStorage={getItem:key=>shared.disk.get(key),setItem:(key,value)=>shared.disk.set(key,value)};
const aliceClaim=practiceModel.open(sharedStorage,'alice');
assert(aliceClaim.pendingLegacy());assert.deepEqual(aliceClaim.claim(),legacy);
const bobClaim=practiceModel.open(sharedStorage,'bob',{mayClaim:true});
assert(!bobClaim.pendingLegacy());assert(!practiceModel.size(bobClaim.snapshot()),'Claimed records cannot leak to another student');

// Upgrade a vault that already contains a v1 PDF-only snapshot, including the old remembered ETag.
vaults.clear();
const old=device([record],null,{cloud:true,syncCode:code});old.sync.start();await old.flush();
const oldSettings=JSON.parse([...old.storage.values()][0]);delete oldSettings.practiceEtag;
const alice=practiceFor('alice');alice.edit(state=>Object.assign(state,structuredClone(legacy)));
const upgraded=device([record],null,{cloud:true,syncCode:code,savedSettings:oldSettings,practiceSync:alice});
upgraded.sync.start();await upgraded.flush();
assert.match(upgraded.control('fileSyncActivity').textContent,/备份完成/);
const remote=practiceFor('alice');const next=device([],null,{cloud:true,syncCode:code,practiceSync:remote});
next.sync.start();await next.flush();
assert.deepEqual(remote.state,legacy);
assert.equal(next.data.get(id).answers[0].filename,'answer.png');

upgraded.setOffline(true);
alice.edit(state=>{state.practice[q1]='correct';state.papers=[];});upgraded.sync.changed();await upgraded.flush();
remote.edit(state=>{state.notebook[q1].wrongParts=['Q1.2','Q1.4'];state.practice[q2]='wrong';state.notebook[q2]={subject:'mathematics'};});next.sync.changed();await next.flush();
upgraded.setOffline(false);upgraded.event('online');await upgraded.flush();
next.event('online');await next.flush();
assert.equal(remote.state.practice[q1],'correct');assert.equal(remote.state.notebook[q1].subject,'physics');
assert.equal(remote.state.practice[q2],'wrong');assert.equal(remote.state.papers.length,0,'A saved paper deletion is not resurrected by an older device');
assert.deepEqual(remote.state,alice.state);
assert.deepEqual(alice.state.notebook[q1].wrongParts,['Q1.2','Q1.4']);
assert.deepEqual(next.data.get(id).metadata.questions[0].wrongParts,['(b)(ii)','(c)']);
alice.edit(state=>{delete state.notebook[q1].wrongParts;});upgraded.sync.changed();await upgraded.flush();
next.event('online');await next.flush();
assert.deepEqual(remote.state.notebook[q1],{subject:'physics'});

vaults.clear();
const noPdf=device([],null,{cloud:true,syncCode:code,practiceSync:alice});noPdf.sync.start();await noPdf.flush();
const practiceOnly=practiceFor();const practiceDevice=device([],null,{cloud:true,syncCode:code,practiceSync:practiceOnly});
practiceDevice.sync.start();await practiceDevice.flush();
assert.deepEqual(practiceOnly.state,alice.state,'Practice history synchronizes even without a PDF');
assert.equal(practiceDevice.data.size,0);
console.log('Practice sync: safe legacy migration, v1 upgrade, PDFs plus notebook and paper restore, offline merge, deletion, and practice-only vaults passed.');

const offlinePractice=practiceFor();
offlinePractice.edit(state=>Object.assign(state,structuredClone(legacy)));
const offlineSource=device([record],null,{syncCode:code,practiceSync:offlinePractice});
await offlineSource.control('fileSyncOpen').onclick();
assert.match(offlineSource.control('fileSyncDocument').options[0].textContent,/和练习记录/);
await offlineSource.control('fileSyncExport').onclick();
const tabletPractice=practiceFor();
tabletPractice.edit(state=>{state.practice[q2]='correct';});
const offlineTablet=device([],null,{cloud:true,syncCode:code,practiceSync:tabletPractice});
offlineTablet.setOffline(true);
await offlineTablet.control('fileSyncOpen').onclick();
offlineTablet.control('fileSyncImport').files=[offlineSource.downloads[0].blob];
await offlineTablet.control('fileSyncImport').onchange();
assert.match(offlineTablet.control('fileSyncStatus').textContent,/错题本、练习记录和已保存的练习卷也已合并/);
assert.equal(offlineTablet.data.get(id).answers[0].filename,'answer.png');
assert.deepEqual(offlineTablet.data.get(id).metadata.questions,record.metadata.questions);
assert.deepEqual(tabletPractice.state,{...legacy,practice:{...legacy.practice,[q2]:'correct'}});

const recordsOnly=device([],null,{syncCode:code,practiceSync:offlinePractice});
await recordsOnly.control('fileSyncOpen').onclick();
assert.equal(recordsOnly.control('fileSyncExport').disabled,false);
recordsOnly.control('fileSyncDocument').value='practice-only';
await recordsOnly.control('fileSyncExport').onclick();
const historyBundle=await core.unpackBundle(recordsOnly.downloads[0].blob,owner,keys.key);
assert.equal(historyBundle.snapshots.length,0);
assert.deepEqual(historyBundle.practice,offlinePractice.snapshot());
console.log('Offline tablet recovery: complete encrypted bundle, existing practice merge, and export without PDFs passed.');

let associatedEnvelope;
const loginSync={enabled:()=>true,syncEndpoint:()=> 'https://relay.invalid/v1/files',loginSyncEnvelope:async()=>associatedEnvelope||null,async request(path,{method,body}){
 assert.equal(path,'/v1/sync/key');
 assert.equal(method,'PUT','The fresh login response already includes the encrypted sync key');
 const payload=JSON.parse(body);
 assert.equal(payload.vaultToken,keys.token);
 assert(!body.includes(code));
 associatedEnvelope=payload.envelope;
 return Response.json({linked:true});
}};
vaults.clear();
const password='student-password-example';
const linkedDesktop=device([record],null,{cloud:true,syncCode:code,loginSync,practiceSync:offlinePractice});
await linkedDesktop.unlock(password);await linkedDesktop.flush();
assert(associatedEnvelope);
assert.match(linkedDesktop.control('fileSyncActivity').textContent,/备份完成/);
const pairedPractice=practiceFor(),linkedTablet=device([],null,{cloud:true,loginSync,practiceSync:pairedPractice});
await linkedTablet.unlock(password);await linkedTablet.flush();
assert.equal(linkedTablet.data.get(id).answers[0].filename,'answer.png');
assert.deepEqual(pairedPractice.state,legacy);
assert.equal(JSON.parse([...linkedTablet.storage.values()][0]).loginLinked,true);
assert.match(linkedTablet.control('fileSyncCloudState').textContent,/学员账号已关联/);
const wrongPassword=device([],null,{cloud:true,loginSync});
await wrongPassword.unlock('wrong');await wrongPassword.flush();
assert.equal(wrongPassword.data.size,0);
assert.equal(wrongPassword.storage.size,0);
assert.match(wrongPassword.control('fileSyncActivity').textContent,/无法解锁/);
const fallbackTablet=device([],null,{cloud:true,unavailableHost:'unreachable.test',loginSync:{
 ...loginSync,syncEndpoints:()=>['https://unreachable.test/v1/files','https://relay.invalid/v1/files']
}});
await fallbackTablet.unlock(password);await fallbackTablet.flush();
assert.deepEqual(fallbackTablet.relayAttempts,['unreachable.test','relay.invalid']);
assert.equal(fallbackTablet.data.get(id).answers[0].filename,'answer.png');
console.log('Student login sync: original vault association and full restore with only a valid login password passed.');

vaults.clear();
const uploadingTablet=device([{...record,answers:[{...record.answers[0],blob:bigAnswer}]}],null,{cloud:true,syncCode:code,dropChunkResponse:1});
uploadingTablet.sync.start();await uploadingTablet.flush();
assert.deepEqual(uploadingTablet.chunkAttempts.map(part=>part.index),[0,1,1,2]);
assert.equal(new Set(uploadingTablet.chunkAttempts.map(part=>part.id)).size,1);
assert.match(uploadingTablet.control('fileSyncActivity').textContent,/云端备份完成/);
const receivingDevice=device([],null,{cloud:true,syncCode:code});
receivingDevice.sync.start();await receivingDevice.flush();
assert.deepEqual(await receivingDevice.data.get(id).answers[0].blob.arrayBuffer(),await bigAnswer.arrayBuffer());
console.log('Chunked tablet backup: an interrupted response retries only its segment and preserves the previous backup until commit.');

vaults.clear();
const photo={id:'oxford-aqa-international-furthermathematics-2025-06-FP2-Q14',text:'Private picture',updated:123,version:core.newCode(),files:[png,png]};
const onlyBank=await core.pack([],owner,keys.key,null,[photo]);
assert(!(await onlyBank.text()).includes(photo.text));
const unpackedBank=await core.unpackBundle(onlyBank,owner,keys.key);
assert.equal(unpackedBank.bank[0].files.length,2);
await assert.rejects(core.unpackBundle(onlyBank,other,keys.key),/当前账号/);
await assert.rejects(core.pack([],owner,keys.key,null,[{...photo,files:[new Blob(['x'],{type:'text/html'})]}]),/格式/);
const firstBrowser=device([record],null,{cloud:true,loginSync,initialBank:[photo],practiceSync:offlinePractice});
await firstBrowser.unlock(password);await firstBrowser.flush();
const another=structuredClone(record);
another.blob=new Blob(['%PDF-1.7 only on phone']);
another.metadata.fingerprint=Buffer.from(await crypto.subtle.digest('SHA-256',await another.blob.arrayBuffer())).toString('hex');
another.metadata.id=owner+':'+another.metadata.fingerprint;
another.metadata.size=another.blob.size;
const phonePractice=practiceFor();
const secondBrowser=device([another],null,{cloud:true,loginSync,practiceSync:phonePractice});
await secondBrowser.unlock(password);await secondBrowser.flush();
assert.equal(secondBrowser.data.size,2);
assert.deepEqual(phonePractice.state,legacy);
assert.deepEqual(await secondBrowser.pictures.get(photo.id).files[1].arrayBuffer(),await png.arrayBuffer());
await firstBrowser.control('fileSyncNow').onclick();await firstBrowser.flush();
assert.equal(firstBrowser.data.size,2,'Existing local PDFs on a different browser upload without editing');
const cached=JSON.parse([...secondBrowser.storage.values()][0]);
const cleared=device([],null,{cloud:true,syncCode:code,savedSettings:cached,loginSync,practiceSync:practiceFor()});
cleared.sync.start();await cleared.flush();
assert.equal(cleared.data.size,2,'The local version tag must not suppress recovery of missing files');
assert.equal(cleared.pictures.size,1);
assert.deepEqual(cleared.data.get(id).metadata.questions,record.metadata.questions);
assert.deepEqual(await cleared.data.get(id).answers[0].blob.arrayBuffer(),await png.arrayBuffer());
console.log('Cross-browser account: original images, PDFs on both devices, saved questions, answers and stale-browser recovery passed.');

const blockedDirect=device([],null,{cloud:true,syncCode:code,loginSync,refusedHost:'example.invalid'});
blockedDirect.sync.start();await blockedDirect.flush();
assert.deepEqual(blockedDirect.relayAttempts,['relay.invalid']);
assert.equal(blockedDirect.data.size,2,'A 403 from the direct route should not prevent reading an authorized vault via the relay');
const blockedRelay=device([],null,{cloud:true,loginSync,refusedHost:'relay.invalid'});
await blockedRelay.unlock(password);await blockedRelay.flush();
assert.equal(blockedRelay.data.size,2,'Retry a blocked relay via the original endpoint');
const unapproved=core.newCode(),denied=device([],null,{cloud:true,syncCode:unapproved,loginSync});
denied.sync.start();await denied.flush();
const deniedStatus=denied.control('fileSyncActivity').textContent;
assert.match(deniedStatus,/403/);
assert(deniedStatus.includes((await core.keys(unapproved,owner)).vault.slice(-4)));
assert(!deniedStatus.includes(unapproved)&&!deniedStatus.includes('未开通'));
assert.equal(denied.data.size,0);
console.log('Blocked sync routes fall back without changing the vault, and unauthorized keys remain denied.');

const setup=device([record]);
await setup.control('fileSyncOpen').onclick();
await setup.control('fileSyncNew').onclick();
const firstId=setup.control('fileSyncVault').textContent;
assert.match(firstId,/^[a-f0-9]{64}$/);
assert.notEqual(firstId,setup.control('fileSyncCode').value);
setup.control('fileSyncCode').value=firstId;
await setup.control('fileSyncUse').onclick();
assert.match(setup.control('fileSyncStatus').textContent,/填的是当前存储编号/);
assert.equal(setup.control('fileSyncVault').textContent,firstId);
setup.control('fileSyncPrivate').open=true;
setup.control('fileSyncReveal').onclick();
await setup.control('fileSyncRotate').onclick();
assert.equal(setup.control('fileSyncCode').type,'password');
assert.notEqual(firstId,setup.control('fileSyncVault').textContent);
assert.equal(setup.control('fileSyncPrivate').open,false);
assert.equal(setup.data.size,1);
assert.equal(html.indexOf('id="fileSyncVault"')<html.indexOf('id="fileSyncCode"'),true);
console.log('Public vault number is distinct from the private key; rotation retains local PDFs and hides secrets.');

vaults.clear();
const primary=device([record],null,{cloud:true,loginSync,initialBank:[photo],practiceSync:offlinePractice});
await primary.unlock(password);await primary.flush();
let confirmed=false;
const oldCode=core.newCode(),oldVault=(await core.keys(oldCode,owner)).vault;
const oldPractice=practiceFor();
const withOldStorage=device([another],null,{cloud:true,syncCode:oldCode,loginSync,practiceSync:oldPractice,
 savedSettings:{etag:'"abc"',pending:true,baseline:{fake:'test'}},confirm:()=>confirmed});
await withOldStorage.unlock(password);await withOldStorage.flush();
const ui=withOldStorage.control;
assert.equal(ui('fileSyncSwitchPanel').hidden,false);
assert(ui('fileSyncCompare').textContent.includes(keys.vault.slice(-4)));
assert(ui('fileSyncCompare').textContent.includes(oldVault.slice(-4)));
assert(!ui('fileSyncCompare').textContent.includes(code));
assert.equal(ui('fileSyncPush').disabled,true);
assert.equal(withOldStorage.relayAttempts.length,0,'Do not upload/download from either vault until confirmed');
await ui('fileSyncNow').onclick();
assert.equal(ui('fileSyncDialog').open,true);
await ui('fileSyncSwitch').onclick();
assert.equal(ui('fileSyncVault').textContent,oldVault,'Cancel retains old settings');
assert.equal(withOldStorage.data.size,1);
confirmed=true;
withOldStorage.setOffline(true);
await ui('fileSyncSwitch').onclick();
assert.equal(ui('fileSyncVault').textContent,oldVault,'Offline switching retains old settings');
assert.equal(JSON.parse([...withOldStorage.storage.values()][0]).etag,'"abc"');
withOldStorage.setOffline(false);
await ui('fileSyncSwitch').onclick();await withOldStorage.flush();
assert.equal(ui('fileSyncVault').textContent,keys.vault);
assert.equal(ui('fileSyncSwitchPanel').hidden,true);
assert.equal(withOldStorage.data.size,2);
assert.equal(withOldStorage.data.get(id).answers[0].filename,'answer.png');
assert.equal(withOldStorage.pictures.size,1);
assert.deepEqual(oldPractice.state,legacy);
assert.match(ui('fileSyncStatus').textContent,/已切换到账号存储/);
assert.equal(JSON.parse([...withOldStorage.storage.values()][0]).loginLinked,true);
await primary.control('fileSyncNow').onclick();await primary.flush();
assert.equal(primary.data.size,2,'Local files from the switched browser reached the primary vault');
const inaccessible=device([another],null,{cloud:true,syncCode:oldCode,loginSync:{...loginSync,loginSyncEnvelope:async()=>core.sealCode(unapproved,password,owner)}});
await inaccessible.unlock(password);await inaccessible.flush();
await inaccessible.control('fileSyncSwitch').onclick();
assert.equal(inaccessible.control('fileSyncVault').textContent,oldVault);
assert.equal(inaccessible.control('fileSyncSwitchPanel').hidden,false);
assert.equal(inaccessible.data.size,1);
console.log('Same-account vault switch: confirmation, offline and denied rollback, preserved local files, merged remote files and reverse sync passed.');
