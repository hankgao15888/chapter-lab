(function(root){
 'use strict';
 let activeUnlock;
 function create({store,owner,download,onRestored,canReplace,practiceSync,onBank=()=>{}}){
  const $=id=>root.document.getElementById(id),core=root.ChapterLabFileSyncCore;
  const dialog=$('fileSyncDialog'),status=$('fileSyncStatus'),keyInput=$('fileSyncCode');
  const select=$('fileSyncDocument'),importInput=$('fileSyncImport');
  const practiceOnly='practice-only';
  const bankRows=async()=>store.bank?store.bank(account):[];
  async function applyBank(rows){
   if(!rows.length)return {changed:false,needsUpload:(await bankRows()).length>0};
   if(!store.mergeBank)throw Error('当前浏览器无法保存题库图片。');
   const result=await store.mergeBank(account,rows);
   if(result.changed)await onBank(await bankRows());
   return result;
  }
  // The ETag alone is not proof that this browser still has the original files.
  async function inventory(){
   const files=await store.list(account),bank=await bankRows();
   const versions=files.map(f=>[f.id,f.syncRevision||'']).sort();
   const pictures=bank.map(row=>[row.id,row.version]).sort();
   return {files,bank,stamp:await core.stamp([versions,pictures,practiceSnapshot()])};
  }
  let bankCount=0,accountTarget=null;
  const switchButton=$('fileSyncSwitch');
  function accountHint(){
   const short=vault=>vault.slice(0,6)+'…'+vault.slice(-4);
   return accountTarget?'本机 '+short(cryptoKeys.vault)+'，账号 '+short(accountTarget.keys.vault)+'。请在「文件同步」核对后切换。':'';
  }
  const upload=$('fileSyncPush'),pull=$('fileSyncPull'),skip=$('fileSyncSkip');
  const folderAPI=root.ChapterLabSyncFolder;
  const hasFolderPicker=typeof root.showDirectoryPicker==='function'&&Boolean(folderAPI);
  const folderSelect=$('fileSyncFolderPackage');
  let directory=null,folderFiles=[];
  const controls=['fileSyncNew','fileSyncRotate','fileSyncUse','fileSyncReveal','fileSyncCopy','fileSyncExport'];
  let account,settings={},endpoint='',cryptoKeys=null,busy=false,initializing,endpointChecked=false;
  let edits=0,savedEdits=0,timer,autoRequested=false,lastCheck=0,retries=0;
  let skipDownload,linking=false,loginCode,loginNotice='',route,pendingUpload;
  const activity=message=>{$('fileSyncActivity').textContent=message;};
  const practiceSnapshot=()=>{
   const records=practiceSync?.snapshot();
   return records&&root.ChapterLabPracticeSync.size(records)?records:null;
  };

  function writeSettings(next){
   try{root.localStorage.setItem('chapterlab-file-sync-v1:'+account,JSON.stringify(next));}
   catch{throw Error('浏览器无法保存同步设置，请保留密钥并检查站点存储。');}
   settings=next;
  }
  function updateControls(){
   for(const id of controls)$(id).disabled=busy;
   $('fileSyncNow').disabled=busy||linking;
   $('fileSyncSwitchPanel').hidden=!accountTarget;
   $('fileSyncCompare').textContent=accountHint();
   switchButton.disabled=busy||linking||!accountTarget;
   for(const id of ['fileSyncNew','fileSyncUse','fileSyncRotate'])$(id).disabled=busy||linking;
   $('fileSyncExport').disabled=busy||!cryptoKeys||!bankCount&&select.options.length<2;
   importInput.disabled=busy||!cryptoKeys;
   select.disabled=busy;
   keyInput.disabled=busy;
   upload.disabled=busy||linking||!!accountTarget||!endpoint||!cryptoKeys||(!bankCount&&select.options.length<2&&!practiceSnapshot());
   pull.disabled=busy||linking||!endpoint||!cryptoKeys;
   pull.textContent=accountTarget?'先下载旧编号资料':'下载到此设备';
   skip.hidden=!skipDownload;
   $('fileSyncNew').hidden=Boolean(cryptoKeys);
   $('fileSyncVault').textContent=cryptoKeys?.vault||'暂无编号。已有云端资料请用原账号重新登录。';
   $('fileSyncCopyVault').disabled=busy||!cryptoKeys;
   $('fileSyncFolderPick').disabled=busy||!hasFolderPicker;
   $('fileSyncFolderSave').disabled=busy||!directory||!cryptoKeys||!bankCount&&select.options.length<2;
   $('fileSyncFolderRefresh').disabled=busy||!directory||!cryptoKeys;
   $('fileSyncFolderRestore').disabled=busy||!directory||!cryptoKeys;
   folderSelect.disabled=busy||!folderFiles.length;
   $('fileSyncFolderState').textContent=directory?`已选择「${directory.name}」`:
    hasFolderPicker?'选择坚果云已经同步到本地的文件夹。':'当前浏览器不能直接连接电脑文件夹。可下载坚果云里的 .clsync 文件后导入。';
  }
  async function task(message,work){
   if(busy)return;
   busy=true;updateControls();status.textContent=message;
   try{await work();}
   catch(error){
    status.textContent=error.name==='AbortError'?'已取消选择。':error.message||'同步未完成，请稍后重试。';
    if(error.cloudConnection)activity(status.textContent);
   }
   finally{busy=false;updateControls();if(autoRequested){autoRequested=false;queueAuto(250);}}
  }
  async function listFiles(){
   const selected=select.value;
   bankCount=(await bankRows()).length;
   $('fileSyncBankCount').textContent=bankCount?'已保存 '+bankCount+' 道本地题库原图，可在章节题库查看。':'';
   const files=await store.list(account);
   select.replaceChildren();
   const practice=practiceSnapshot();
   const all=root.document.createElement('option');all.textContent=`全部 ${files.length} 份 PDF`+(bankCount?'、'+bankCount+' 道题库原图':'')+(practice?'和练习记录':'');all.value='';select.append(all);
   if(practice){
    const item=root.document.createElement('option');item.value=practiceOnly;
    item.textContent='仅错题本、练习记录和已保存的练习卷';select.append(item);
   }
   for(const file of files){
    const item=root.document.createElement('option');item.value=file.id;
    item.textContent=file.title+(file.id.includes(':sync-')?'（同步副本）':'');select.append(item);
   }
   select.value=Array.from(select.options).some(item=>item.value===selected)?selected:'';
  }
  async function snapshotsFor(selection){
   const documents=selection?[{id:selection}]:await store.list(account);
   const snapshots=[];
   for(const document of documents){
    const snapshot=await store.snapshot(account,document.id);
    if(!snapshot)throw Error('有文件已被删除或无法读取，请关闭窗口后重试。');
    snapshots.push(snapshot);
   }
   return snapshots;
  }
  async function makePack(selection){
   const onlyPractice=selection===practiceOnly;
   const practice=!selection||onlyPractice?practiceSnapshot():null;
   return core.pack(onlyPractice?[]:await snapshotsFor(selection),account,cryptoKeys.key,practice,selection?[]:await bankRows());
  }
  async function restorePack(blob){
   const {snapshots,practice,bank}=await core.unpackBundle(blob,account,cryptoKeys.key);
   const restorePractice=Boolean(practice&&practiceSync);
   let result;
   try{
    result=await core.merge(store,account,snapshots);
    await applyBank(bank);
    if(restorePractice)practiceSync.receive(practice);
   }
   catch(error){await reloadViews().catch(()=>{});throw error;}
   if(result.added||restorePractice||bank.length)changed({defer:true});
   return `已导入 ${result.added} 份 PDF，跳过 ${result.same} 份相同文件。${result.conflicts?`其中 ${result.conflicts} 份不同版本另存为副本。`:''}${restorePractice?'错题本、练习记录和已保存的练习卷也已合并。':''}`;
  }
  async function reloadViews(){await listFiles();await onRestored();}
  function hidePrivate(){
   keyInput.type='password';$('fileSyncReveal').textContent='显示密钥';
   if($('fileSyncPrivate').open)$('fileSyncPrivate').open=false;
  }
  async function setCode(code){
   code=code.trim().toLowerCase();
   if(code===accountTarget?.keys.vault)throw Error('这是账号的存储编号。请直接点「使用账号已关联的存储」。');
   if(code===cryptoKeys?.vault)throw Error('你填的是当前存储编号。开通时请直接点「复制存储编号」，不需要填写密钥。');
   if(settings.code&&settings.code!==code&&!root.confirm('更换密钥将生成不同的存储编号，需要重新开通。已有云端备份仍需原密钥才能读取。本机文件会保留。确定继续吗？'))return false;
   const derived=await core.keys(code,account);
   const changed=settings.code!==code;
   writeSettings(changed?{code}:settings);
   if(changed){accountTarget=null;loginCode=null;loginNotice='';pendingUpload=null;route=null;activity('存储编号已更新，请核对新编号。');}
   hidePrivate();
   cryptoKeys=derived;
   keyInput.value=code;
   await refreshWithSavedPermission();
   return true;
  }
  function initialize(){
   if(!initializing)initializing=(async()=>{
    account=await owner();
    await onBank(await bankRows());
    setFolderFiles([]);
    try{settings=JSON.parse(root.localStorage.getItem('chapterlab-file-sync-v1:'+account)||'{}')||{};}catch{}
    keyInput.value=core.validCode(settings.code||'')?settings.code:'';
    if(keyInput.value)cryptoKeys=await core.keys(keyInput.value,account);
    await listFiles();
    if(hasFolderPicker){
     try{directory=await store.getSyncDirectory?.(account)||null;}catch{}
     await refreshWithSavedPermission();
    }
   })().catch(error=>{initializing=null;throw error;});
   return initializing;
  }
  async function loadEndpoint(){
   if(!endpointChecked)try{
     const config=await cloudTransfer(async signal=>{
      const response=await root.fetch('file-sync-config.json',{cache:'no-store',signal});
      return response.ok?response.json():null;
     },5000);
     if(config){
      if(config.endpoint){
       const url=new URL(config.endpoint);
       const localhost=['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&['localhost','127.0.0.1','[::1]'].includes(root.location.hostname);
       if((url.protocol==='https:'||(localhost&&url.protocol==='http:'))&&!url.username&&!url.password)endpoint=new URL('/v1/files',url.origin).href;
      }
      endpointChecked=true;
     }
   }catch{}
   $('fileSyncCloudState').textContent=endpoint?
    (accountTarget?'已暂停本机自动同步，等待选择存储。':settings.loginLinked?'学员账号已关联，同账号登录后会自动恢复。':'在已开通的设备用密码重新登录完成关联，再在其他设备用同一账号和密码重新登录。')+' 每次备份最多 80 MB。':
    endpointChecked?'云端存储尚未开通。':'暂时无法读取云端配置。';
  }
  $('fileSyncOpen').onclick=()=>{
   if(dialog.open)return;
   dialog.showModal();
   hidePrivate();
   return task('正在读取同步设置…',async()=>{
    await initialize();await loadEndpoint();await listFiles();await refreshWithSavedPermission();
    status.textContent=cryptoKeys?
     (endpoint&&$('fileSyncActivity').textContent)||'可导出同步包，或导入另一台设备的同步包。':
     loginNotice||'首次使用请生成编号。已关联的设备用原学员名和密码登录即可。';
   });
  };
  $('fileSyncNew').onclick=()=>task('正在生成密钥…',async()=>{
   status.textContent=await setCode(core.newCode())?'本机文件已保留。请点「复制存储编号」发给管理员，开通后用学员名和密码重新登录。':'已取消更换密钥。';
  });
  $('fileSyncRotate').onclick=$('fileSyncNew').onclick;
  $('fileSyncUse').onclick=()=>task('正在设置密钥…',async()=>{
   const applied=await setCode(keyInput.value);
   status.textContent=applied?'已保存这台设备的同步密钥。':'已取消更换密钥。';
   if(applied&&endpoint)autoRequested=true;
  });
  $('fileSyncReveal').onclick=()=>{
   const reveal=keyInput.type==='password';keyInput.type=reveal?'text':'password';
   $('fileSyncReveal').textContent=reveal?'隐藏密钥':'显示密钥';
  };
  $('fileSyncCopy').onclick=()=>task('正在复制…',async()=>{
   if(!cryptoKeys)throw Error('请先生成或设置同步密钥。');
   try{await root.navigator.clipboard.writeText(settings.code);status.textContent='已复制私密密钥。请勿发送给管理员或他人。';}
   catch{status.textContent='自动复制失败。请显示密钥后手动复制。';}
  });
  $('fileSyncCopyVault').onclick=()=>task('正在复制存储编号…',async()=>{
   if(!cryptoKeys)throw Error('请先设置同步密钥。');
   hidePrivate();
   try{await root.navigator.clipboard.writeText(cryptoKeys.vault);status.textContent='已复制存储编号。开通云端只需要这个编号。';}
   catch{status.textContent='自动复制失败。请选中「同步存储编号」下的编号手动复制。';}
  });
  $('fileSyncExport').onclick=()=>task('正在加密所选资料…',async()=>{
   const encrypted=await makePack(select.value);
   download(encrypted,`chapter-lab-${new Date().toISOString().slice(0,10)}.clsync`);
   status.textContent='已导出加密同步包。在另一设备使用同一学员名和密钥导入即可。';
  });
  importInput.onchange=()=>{
   const file=importInput.files[0];importInput.value='';
   if(!file||!cryptoKeys)return;
   return task('正在解密并导入同步包…',async()=>{
    status.textContent=await restorePack(file);await reloadViews();
   });
  };
  function setFolderFiles(files){
   const prior=folderSelect.value;
   folderFiles=files;
   folderSelect.replaceChildren();
   const latest=root.document.createElement('option');latest.value='';latest.textContent='最新同步包';folderSelect.append(latest);
   for(const file of folderFiles){
    const option=root.document.createElement('option');
    option.value=file.name;
    const date=new Date(file.createdAt).toLocaleString('zh-CN',{hour12:false});
    option.textContent=`${date} · ${file.name.slice(-19,-7)}`;
    folderSelect.append(option);
   }
   folderSelect.value=files.some(file=>file.name===prior)?prior:'';
  }
  async function refreshWithSavedPermission(){
   setFolderFiles([]);
   if(!directory||!cryptoKeys)return;
   try{
    if(await directory.queryPermission({mode:'read'})==='granted')setFolderFiles(await folderAPI.list(directory,cryptoKeys.vault));
   }catch{}
  }
  async function folderPermission(mode){
   if(!directory)throw Error('请先选择坚果云同步文件夹。');
   const options={mode};
   if(await directory.requestPermission(options)!=='granted')throw Error('未获得文件夹权限，请重新选择坚果云文件夹。');
  }
  $('fileSyncFolderPick').onclick=()=>task('请选择坚果云同步文件夹…',async()=>{
   const selected=await root.showDirectoryPicker({id:'chapter-lab-nutstore',mode:'readwrite'});
   directory=selected;
   let remembered=true;
   try{await store.setSyncDirectory(account,selected);}catch{remembered=false;}
   await refreshWithSavedPermission();
   status.textContent=remembered?'已选择文件夹。写入后，坚果云客户端会负责同步。':'已为本次打开选择文件夹。下次打开可能需要重新选择。';
  });
  $('fileSyncFolderSave').onclick=()=>task('正在加密并保存到坚果云文件夹…',async()=>{
   if(!cryptoKeys)throw Error('请先设置同步密钥。');
   await folderPermission('readwrite');
   const encrypted=await makePack(select.value);
   await folderAPI.write(directory,cryptoKeys.vault,encrypted);
   await refreshWithSavedPermission();
   status.textContent='已写入 Chapter Lab Sync 文件夹。请等坚果云客户端显示同步完成。';
  });
  $('fileSyncFolderRefresh').onclick=()=>task('正在读取坚果云文件夹…',async()=>{
   if(!cryptoKeys)throw Error('请先设置同步密钥。');
   await folderPermission('read');
   setFolderFiles(await folderAPI.list(directory,cryptoKeys.vault));
   status.textContent=folderFiles.length?`找到 ${folderFiles.length} 个同步包。`:'还没有找到同步包。等坚果云同步完成后再试。';
  });
  $('fileSyncFolderRestore').onclick=()=>task('正在读取并解密同步包…',async()=>{
   if(!cryptoKeys)throw Error('请先设置同步密钥。');
   const requested=folderSelect.value;
   await folderPermission('read');
   setFolderFiles(await folderAPI.list(directory,cryptoKeys.vault));
   const file=requested?folderFiles.find(item=>item.name===requested):folderFiles[0];
   if(!file)throw Error(requested?'选中的同步包已不在文件夹中，请重新选择。':'还没有找到可恢复的同步包。请核对密钥并等待坚果云同步完成。');
   const blob=await file.handle.getFile();
   if(blob.size<40)throw Error('同步包还未下载完整，请等坚果云同步完成后重试。');
   status.textContent=await restorePack(blob);await reloadViews();
  });
  async function cloudTransfer(operation,wait,{cancellable=false,connectError='连接云端超时。可继续使用本机资料，稍后再试。'}={}){
   const controller=new root.AbortController();
   let timeout,stopReason,skipped=false,downloading=false;
   function deadline(ms,message){
    root.clearTimeout(timeout);
    timeout=root.setTimeout(()=>{stopReason=message;controller.abort();},ms);
   }
   if(cancellable){
    skipDownload=()=>{
     autoRequested=false;
     root.clearTimeout(timer);
     skipped=true;
     stopReason='已跳过本次云端检查。可继续使用本机资料，稍后点「下载到此设备」。';
     controller.abort();
    };
    updateControls();
   }
   deadline(wait,connectError);
   try{
    const result=await operation(controller.signal,()=>{
     downloading=true;deadline(120000,'云端文件传输超时，请换网络后再试。');
    });
    if(stopReason)throw Error(stopReason);
    return result;
   }catch(error){
    const message=stopReason||(error instanceof TypeError?'暂时连不上云端。可继续使用本机资料，稍后再试。':'');
    if(message)throw Object.assign(Error(message),{cloudConnection:true,tryAnotherRoute:!skipped&&!downloading});
    throw error;
   }finally{
    root.clearTimeout(timeout);
    if(cancellable){skipDownload=null;updateControls();}
   }
  }
  skip.onclick=()=>skipDownload?.();
  function relayRoutes(){
   const cloud=root.ChapterLabCloudAI;
   return cloud?.syncEndpoints?.()||[cloud?.syncEndpoint?.()].filter(Boolean);
  }
  const plain={'Content-Type':'text/plain;charset=UTF-8'};
  function cloudRead(signal,etag,keys){
   if(relayRoutes().includes(route)){
    return root.fetch(new URL('/v1/files/read',route),{
     method:'POST',cache:'no-store',signal,credentials:'omit',redirect:'error',
     headers:plain,body:JSON.stringify({token:keys.token,etag})
    });
   }
   return root.fetch(route||endpoint,{method:'GET',cache:'no-store',signal,redirect:'error',
    headers:{Authorization:'Bearer '+keys.token,...(etag&&{'If-None-Match':etag})}});
  }
  async function useLoginKey(password){
   const cloud=root.ChapterLabCloudAI;
   if(linking||!cloud?.enabled())return;
   linking=true;loginNotice='';loginCode=null;accountTarget=null;updateControls();
   try{
    await initialize();
    activity('正在关联学员账号的同步资料…');
    const request=(method,body)=>cloudTransfer(signal=>cloud.request('/v1/sync/key',{
     method,signal,...(body&&{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    }),18000,{connectError:'连接学员同步服务超时，请稍后重新登录。'});
    let envelope=await cloud.loginSyncEnvelope?.();
    if(envelope===undefined){
     const response=await request('GET');
     const existing=await response.json();
     if(!response.ok&&response.status!==404)throw Error(existing.error||'暂时无法获取学员的同步资料。');
     envelope=response.ok?existing.envelope:null;
    }
    const original=core.validCode(settings.code||'')?settings.code.toLowerCase():'';
    let code;
    if(envelope){
     try{code=await core.openCode(envelope,password,account);}
     catch{throw Error('当前密码无法解锁原同步资料，请在保留原密钥的电脑上重新登录。');}
    }
    if(code&&original&&code!==original){
     // A public vault ID is never accepted as authority to select a vault.
     // Offer a switch only after decrypting this student's login envelope.
     accountTarget={code,keys:await core.keys(code,account)};
     loginNotice=accountHint();
     return;
    }
    if(!code&&original){
     const {token}=await core.keys(original,account);
     const envelope=await core.sealCode(original,password,account);
     const linked=await request('PUT',{envelope,vaultToken:token});
     if(!linked.ok)throw Error((await linked.json()).error||'暂时无法关联原同步资料。');
     code=original;
    }
    if(code)loginCode=code;
    else loginNotice='请先在保留原同步设置的电脑上用学员名和密码重新登录一次。';
   }catch(error){loginNotice=error.message||'暂时无法关联学员的云端资料。';}
   finally{
    linking=false;updateControls();
    if(loginNotice)activity(loginNotice);
    if(busy)autoRequested=true;else queueAuto(0);
   }
  }
  activeUnlock=useLoginKey;
  function cloudError(response,keys=cryptoKeys){
   const messages={401:'请重新设置原设备的同步密钥。',403:'同步请求被拒绝（403，存储编号尾号 '+keys.vault.slice(-4)+'）。请保留原密钥，检查网络或联系管理员核对权限。',409:'另一台设备正在同步，请稍后重试。',412:'云端已有新版本，请稍后重试。',413:'同步包超过云端允许的大小。'};
   return Object.assign(Error(messages[response.status]||'云端同步未完成，请检查网络后重试。'),{
    retryable:[409,412].includes(response.status),tryAnotherRoute:response.status===403||response.status>=500
   });
  }
  async function sendChunk(packet){
   const addresses=[...new Set([route,...relayRoutes(),endpoint].filter(Boolean))];
   const payload=JSON.stringify({token:cryptoKeys.token,...packet});
   for(let attempt=0;attempt<3;attempt++){
    try{
     const address=addresses[attempt%addresses.length];
     const response=await cloudTransfer(signal=>root.fetch(new URL('/v1/files/chunk',address),{
      method:'POST',headers:plain,body:payload,cache:'no-store',credentials:'omit',redirect:'error',signal
     }),25000,{connectError:'上传这段资料超时。已上传的部分可以继续重试。'});
     if(!response.ok)throw cloudError(response);
     route=address;
     return response;
    }catch(error){
     if(attempt===2||!error.tryAnotherRoute)throw error;
     await new Promise(resolve=>root.setTimeout(resolve,800*(attempt+1)));
    }
   }
  }
  async function encodeChunk(blob){
   const bytes=new Uint8Array(await blob.arrayBuffer());
   let binary='';
   for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
   return root.btoa(binary);
  }
  async function uploadCloud(){
   const expected=settings.etag||null;
   if(pendingUpload?.expected!==expected||pendingUpload?.vault!==cryptoKeys.vault){
    const epoch=edits,{stamp,bank}=await inventory(),snapshots=await snapshotsFor('');
    const practice=practiceSnapshot();
    if(!snapshots.length&&!practice&&!bank.length)throw Error('这台设备没有可备份的 PDF 或练习记录。');
    const baseline=await core.signatures(snapshots,account);
    const body=await core.pack(snapshots,account,cryptoKeys.key,practice,bank);
    pendingUpload={epoch,stamp,baseline,body,expected,id:core.newCode().slice(0,32),vault:cryptoKeys.vault,index:0};
   }
   const job=pendingUpload,chunkSize=512*1024,count=Math.ceil(job.body.size/chunkSize);
   let etag;
   while(job.index<count){
    const index=job.index;
    status.textContent=`正在分段上传备份（${index+1}/${count}）…`;activity(status.textContent);
    const data=await encodeChunk(job.body.slice(index*chunkSize,(index+1)*chunkSize));
    const response=await sendChunk({id:job.id,index,size:job.body.size,expected:job.expected,data});
    if(response.status===204){etag=response.headers.get('etag');break;}
    if(response.status!==202||index+1===count)throw Error('云端未确认上传结果，请稍后重试。');
    job.index++;
   }
   if(!etag)throw Error('文件已上传，但未读取到云端版本。下次请先下载再上传。');
   writeSettings({...settings,etag,stamp:job.stamp,baseline:job.baseline,practiceEtag:etag,pending:job.epoch!==edits});
   savedEdits=job.epoch;pendingUpload=null;
   if(settings.pending)autoRequested=true;
   return true;
  }
  async function downloadCloud(force,connectionWait,keys){
   const {empty,etag,blob}=await cloudTransfer(async(signal,allowDownload)=>{
    const current=!force&&settings.baseline&&(!practiceSync||settings.etag===settings.practiceEtag)?settings.etag:null;
    const response=await cloudRead(signal,current,keys);
    if(response.status===304)return {};
    if(response.status===404)return {empty:true};
    if(!response.ok)throw cloudError(response,keys);
    const etag=response.headers.get('etag');
    if(!etag){await response.body?.cancel();throw Error('无法确认云端文件版本，请稍后重试。');}
    if(!force&&etag===settings.etag&&settings.baseline&&(!practiceSync||etag===settings.practiceEtag)){
     await response.body?.cancel();return {};
    }
    allowDownload();
    status.textContent='正在下载云端备份…';activity(status.textContent);
    return {etag,blob:await response.blob()};
   },connectionWait,{cancellable:true});
   return {empty,etag,blob};
  }
  function commitSwitch(target,metadata){
   if(target!==accountTarget)throw Error('登录状态已变化，请重新登录。');
   writeSettings({...metadata,code:target.code,loginLinked:true});
   cryptoKeys=target.keys;keyInput.value=target.code;hidePrivate();
   pendingUpload=null;loginCode=null;loginNotice='';accountTarget=null;
   setFolderFiles([]);updateControls();
   $('fileSyncCloudState').textContent='已切换到账号存储，原编号云端资料未改动。';
  }
  async function readCloud(force=false,target=null){
   let reconcile=false;
   if(!force&&settings.etag){
    const local=await inventory();
    const incomplete=Object.keys(settings.baseline||{}).some(id=>!local.files.some(file=>file.id===id));
    reconcile=incomplete||(!settings.pending&&local.stamp!==settings.stamp);
   }

   // An unlinked browser can still have a valid key. Retry through the
   // configured relay if direct access fails, using identical vault credentials.
   const relays=relayRoutes();
   const routes=[...new Set((target||settings.loginLinked?[...relays,endpoint]:[endpoint,...relays]).filter(Boolean))];
   let download;
   for(const [index,address] of routes.entries()){
    route=address;
    const another=index+1<routes.length;
    try{
     download=await downloadCloud(force||reconcile,another?8000:force?45000:12000,target?.keys||cryptoKeys);
     break;
    }catch(error){
     if(!another||!error.tryAnotherRoute)throw error;
     status.textContent='正在尝试另一个同步入口…';activity(status.textContent);
    }
   }
   const {empty,etag,blob}=download;
   if(target&&!blob&&!empty)throw Error('账号云端版本未能确认，已保留本机设置。');
   if(empty){
    if(target)commitSwitch(target,{});
    else if(settings.etag)writeSettings({...settings,etag:'',practiceEtag:'',baseline:{}});
    return {empty:true,summary:'云端还没有文件。请在原设备打开网站完成备份。'};
   }
   if(!blob)return {summary:'云端资料已是最新。'};
   status.textContent='正在解密并恢复资料…';activity(status.textContent);
   const {snapshots,practice,bank}=await core.unpackBundle(blob,account,target?.keys.key||cryptoKeys.key);
   let result;
   // A different vault has no common edit history. Never use the old
   // baseline to replace local PDFs when joining the account vault.
   try{result=await core.mergeCloud(store,account,snapshots,target?{}:settings.baseline,canReplace);}
   catch(error){await reloadViews().catch(()=>{});throw error;}
   const bankResult=await applyBank(bank);
   const practicePending=practiceSync?.receive(practice)??false;
   const after=await inventory();
   const extra=after.files.some(file=>!result.baseline[file.id]);
   const pending=Boolean(settings.pending||result.needsUpload||extra||bankResult.needsUpload||practicePending);
   const metadata={etag,stamp:after.stamp,baseline:result.baseline,practiceEtag:etag,pending};
   if(target)commitSwitch(target,metadata);
   else writeSettings({...settings,...metadata});
   if(result.added||result.updated)await reloadViews();
   else if(practice||bankResult.changed)await listFiles();
   const summary=`云端同步完成：新增 ${result.added} 份，更新 ${result.updated} 份 PDF。${bank.length?'已合并 '+bank.length+' 道题库原图。':''}${practice?'错题和练习记录也已合并。':''}${result.conflicts?`已保留 ${result.conflicts} 份不同版本。`:''}`;
   return {summary};
  }
  async function syncAutomatically(force=false,target=null){
   if(linking)return;
   if(busy){autoRequested=true;return;}
   lastCheck=Date.now();
   return task('正在检查云端资料…',async()=>{
    try{
     await initialize();
     if(linking)return;
     if(accountTarget&&!target){
      await loadEndpoint();
      status.textContent=accountHint();activity(status.textContent);
      if(force&&!dialog.open){hidePrivate();dialog.showModal();}
      return;
     }
     if(loginCode){
      const code=loginCode;
      loginCode=null;
      if(settings.code&&settings.code.toLowerCase()!==code)throw Error('本机的同步设置已更改，请重新登录核对资料。');
      const derived=await core.keys(code,account);
      writeSettings({...settings,code,loginLinked:true});
      cryptoKeys=derived;keyInput.value=code;
     }
     await loadEndpoint();
     if(linking)return;
     if(!endpointChecked){activity('暂时连不上云端，资料仍在本机。');status.textContent='恢复联网后会重试。';return;}
     if(!endpoint){activity('');status.textContent='可使用坚果云或同步包迁移资料。';return;}
     if(!cryptoKeys){
      status.textContent=loginNotice||'请先在原电脑登录一次以关联同步资料，然后在这台设备重新登录。';
      activity(status.textContent);return;
     }
     status.textContent='正在连接云端检查资料…';activity(status.textContent);
     const remote=await readCloud(force,target);
     if((settings.pending||edits>savedEdits||remote.empty)&&(practiceSnapshot()||(await store.list(account)).length||(await bankRows()).length)){
      activity('正在加密备份到云端…');
      await uploadCloud();
      status.textContent='云端备份完成，可在另一台设备查看。';
     }else status.textContent=remote.summary;
     if(target)status.textContent='已切换到账号存储（尾号 '+cryptoKeys.vault.slice(-4)+'）。'+status.textContent;
     activity(loginNotice?status.textContent+' '+loginNotice:status.textContent);retries=0;
    }catch(error){
     if(error.retryable&&!accountTarget&&retries++<3){activity('等待另一台设备同步完成…');queueAuto(1800);}
     else if(!error.cloudConnection)activity(error.message);
     throw error;
    }
   });
  }
  switchButton.onclick=()=>{
   const target=accountTarget;
   if(!target||busy||linking)return;
   const message='从本机尾号 '+cryptoKeys.vault.slice(-4)+' 切换到账号尾号 '+target.keys.vault.slice(-4)+'？本机学习资料会合并到账号。旧云端资料会保留，以后访问旧备份仍需要原密钥。';
   if(!root.confirm(message))return;
   root.clearTimeout(timer);retries=0;
   return syncAutomatically(true,target);
  };
  function queueAuto(delay=1500){
   root.clearTimeout(timer);timer=root.setTimeout(syncAutomatically,delay);
  }
  function changed({defer=false}={}){
   edits++;
   if(!cryptoKeys||(endpointChecked&&!endpoint)){if(initializing)void listFiles().then(updateControls).catch(()=>{});return;}
   try{if(!settings.pending)writeSettings({...settings,pending:true});}
   catch{settings={...settings,pending:true};}
   retries=0;
   if(!defer){activity(accountHint()||'本机已保存，等待备份…');queueAuto();}
  }
  upload.onclick=()=>task('正在检查云端是否有更新…',async()=>{
   await readCloud();
   status.textContent='正在加密本机资料…';activity(status.textContent);
   await uploadCloud();
   status.textContent='云端上传完成，可在另一台设备查看。';activity(status.textContent);
  });
  pull.onclick=()=>task('正在连接云端，最多等待 45 秒…',async()=>{
   status.textContent=(await readCloud(true)).summary;activity(status.textContent);
  });
  $('fileSyncPrivate').addEventListener('toggle',()=>{if(!$('fileSyncPrivate').open)hidePrivate();});
  dialog.addEventListener('close',hidePrivate);
  let started=false;
  function start(){
   if(started)return;started=true;
   root.addEventListener('online',()=>{retries=0;queueAuto(300);});
   root.addEventListener('pageshow',event=>{if(event.persisted)queueAuto(300);});
   root.addEventListener('focus',()=>check());
   root.setInterval?.(()=>{if(!root.document.hidden&&cryptoKeys&&settings.loginLinked&&!busy)check();},60000);
   root.document.addEventListener('visibilitychange',()=>{
    if(!root.document.hidden&&(settings.pending||Date.now()-lastCheck>30000))queueAuto(300);
   });
   queueAuto(0);
  }
  function check(){if(!busy&&!linking&&Date.now()-lastCheck>10000)queueAuto(250);}
  $('fileSyncNow').onclick=()=>{
   if(linking||busy)return;
   root.clearTimeout(timer);retries=0;
   return syncAutomatically(true);
  };
  return {start,changed,check};
 }
 root.ChapterLabFileSync={create,unlock:password=>activeUnlock?.(password)};
})(globalThis);
