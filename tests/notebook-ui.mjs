import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),model=require('../docs/notebook-state.js'),practice=require('../docs/practice-sync.js'),assistant=require('../docs/study-assistant.js'),notebookPDF=require('../docs/notebook-pdf.js');
const catalog=JSON.parse(fs.readFileSync(new URL('../data/catalog.json',import.meta.url),'utf8'));
const physics=catalog.questions.filter(q=>q.subject==='physics').slice(0,3);
const chemistry=catalog.questions.find(q=>q.subject==='chemistry');
function app(storage,pdfRows=[],loadAnswer=async()=>({status:'unavailable'})){
 const elements=new Map(),clicks=[],openedPDFs=[];
 let assistantActions;
 function element(selector){
  if(!elements.has(selector)){
   const classes=new Set();
   const el={value:'',checked:false,innerHTML:'',textContent:'',dataset:{},style:{},attributes:{},disabled:false,open:false,
    classList:{toggle(name,enabled){if(enabled===undefined)enabled=!classes.has(name);enabled?classes.add(name):classes.delete(name);},add(...names){names.forEach(name=>classes.add(name));},remove(...names){names.forEach(name=>classes.delete(name));},contains:name=>classes.has(name)},
    replaceChildren(){this.innerHTML='';},setAttribute(name,value){this.attributes[name]=value;},querySelectorAll(){return [];},querySelector:element,scrollIntoView(){},insertAdjacentHTML(_position,html){this.innerHTML+=html;},showModal(){this.open=true;},close(){this.open=false;},addEventListener(){}};
   elements.set(selector,el);
  }
  return elements.get(selector);
 }
 const tabs=['wrong','correct'].map(status=>{const el=element('tab-'+status);el.dataset.notebookStatus=status;return el;});
 const document={body:element('body'),querySelector:element,querySelectorAll(selector){return selector==='[data-notebook-status]'?tabs:[];},addEventListener(type,handler){if(type==='click')clicks.push(handler);}};
 const db={...catalog,questions:[...physics,chemistry],subjectIndex:{}};
 const context=vm.createContext({document,DB:db,console,Map,Set,URL,Blob,
  localStorage:{getItem:key=>storage[key]||null,setItem:(key,value)=>storage[key]=value},
  ChapterLabAssistant:{...assistant,mount(options){assistantActions=options;}},ChapterLabNotebook:model,ChapterLabNotebookPDF:notebookPDF,ChapterLabPracticeSync:practice,ChapterLabAuth:{isAuthenticated:()=>true,currentStudent:()=>'Student Alice',normalizeStudentName:name=>name.toLowerCase(),isOnlyLocalStudent:()=>true},
  ChapterLabPDFLibrary:{create:options=>({renderHistory(){},openRecord(...ids){openedPDFs.push(ids);},entries:()=>pdfRows,async renderNotebookEntries(rows,_,done){for(const row of rows)done(row,{images:['blob:external-example'],answer:row.answer});},questionCard:q=>`<article>${q.label}<button data-pdf-status="correct">我已掌握</button></article>`,handleAction:event=>{const q=pdfRows.find(q=>q.id===event.target.dataset.pdfId);if(q){q.notebookStatus=event.target.dataset.pdfStatus;options.onChange();}}})},
  ChapterLabCatalogLoader:{createCatalog:()=>({isLoaded:()=>true,loadMany:async subjects=>subjects.map(subject=>db.questions.filter(q=>q.subject===subject))})},
  ChapterLabCatalog:{availableYears:()=>[2026]},ChapterLabSelection:{selectPaper:()=>null},
  ChapterLabAnswers:{create:()=>({content:()=>'',state:()=>({}),load:loadAnswer})},
  ChapterLabQuestions:{subscribe(){},state:()=>({}),load:async q=>['blob:'+q.id]},
  setTimeout:()=>0,clearTimeout(){},addEventListener(){}});
 context.window=context;
 let archiveObserver;
 context.IntersectionObserver=class{constructor(callback){archiveObserver=callback;}observe(){}};
 vm.runInContext(fs.readFileSync(new URL('../docs/app.js',import.meta.url),'utf8'),context);
 function click(dataset,selector){const target={dataset,closest:query=>query===selector?target:null};return {target};}
 return {element,assistant:assistantActions,openedPDFs,async settle(){await Promise.resolve();await Promise.resolve();},archive(){vm.runInContext("switchView('papers')",context);},scrollArchive(){archiveObserver([{isIntersecting:true}]);},home(){vm.runInContext("switchView('notebook')",context);},history(){vm.runInContext("switchView('history')",context);},subject(subject){element('#notebookSubjects').onclick(click({notebookSubject:subject},'[data-notebook-subject]'));},tab(status){element('#notebookStatusTabs').onclick(click({notebookStatus:status},'[data-notebook-status]'));},result(id,status){const event=click({questionId:id,notebookResult:status},'[data-notebook-result]');clicks.forEach(handler=>handler(event));}};
}
const archive=app({});
archive.archive();
const archiveCount=()=>[...archive.element('#paperList').innerHTML.matchAll(/class="archive-row"/g)].length;
assert.equal(archiveCount(),25);
archive.scrollArchive();
assert.equal(archiveCount(),50,'Scrolling appends the next results rather than replacing existing papers');
archive.element('#paperMore').onclick();
assert.equal(archiveCount(),75);
archive.element('#paperSearch').value='no-such-paper';
archive.element('#paperSearch').oninput();
assert.equal(archiveCount(),0);
assert.equal(archive.element('#paperMore').hidden,true);
archive.scrollArchive();
assert.equal(archiveCount(),0,'The scroll trigger does not append stale search results');
const storage={'chapterlab-v1':JSON.stringify({practice:{[physics[0].id]:'wrong',[physics[1].id]:'wrong',[physics[2].id]:'correct',[chemistry.id]:'wrong'},overrides:{},papers:[]})};
let ui=app(storage);await ui.settle();ui.home();
assert.equal((ui.element('#notebookSubjects').innerHTML.match(/data-notebook-subject=/g)||[]).length,6);
assert.equal(ui.element('#notebookTotal').textContent,'4');
ui.subject('physics');await ui.settle();
assert.equal(ui.element('#notebookPendingCount').textContent,'2');
assert.equal(ui.element('#notebookMasteredCount').textContent,'1');
assert(ui.element('#notebookList').innerHTML.includes(physics[0].id));
assert(!ui.element('#notebookList').innerHTML.includes(chemistry.id));
ui.result(physics[0].id,'correct');
assert(!ui.element('#notebookList').innerHTML.includes(physics[0].id));
assert.equal(ui.element('#notebookPendingCount').textContent,'1');
ui.tab('correct');
assert.equal(ui.element('#notebookMasteredCount').textContent,'2');
assert(ui.element('#notebookList').innerHTML.includes(physics[0].id));
assert(ui.element('#notebookList').innerHTML.includes('仍需复习'));
assert.equal(ui.element('#notebookPractice').disabled,true);
ui=app(storage);await ui.settle();ui.home();ui.subject('physics');await ui.settle();ui.tab('correct');
assert(ui.element('#notebookList').innerHTML.includes(physics[0].id),'Mastered questions survive refresh');
ui.result(physics[0].id,'wrong');ui.tab('wrong');
assert.equal(ui.element('#notebookPendingCount').textContent,'2');
ui.element('#notebookBack').onclick();ui.subject('chemistry');await ui.settle();
assert.equal(ui.element('#notebookPendingCount').textContent,'1');
assert(ui.element('#notebookList').innerHTML.includes(chemistry.id));
assert(!ui.element('#notebookList').innerHTML.includes(physics[0].id));
ui.element('#notebookBack').onclick();ui.subject('biology');await ui.settle();
assert.equal(ui.element('#notebookPendingCount').textContent,'0');
assert(ui.element('#notebookList').innerHTML.includes('暂时没有待掌握'));
ui.home();assert.equal((ui.element('#notebookSubjects').innerHTML.match(/data-notebook-subject=/g)||[]).length,6);
ui.subject('physics');await ui.settle();ui.history();
assert(ui.element('#practicedQuestionList').innerHTML.includes(physics[0].id),'Tracked questions are directly accessible from My Practice');
assert(!ui.element('#practicedQuestionList').innerHTML.includes(chemistry.id));
console.log('Notebook app events: subject home, isolated lists, mark/revisit, refresh persistence and empty subjects passed.');

const local={id:'local-pdf-id',questionId:'q1',documentId:'file',label:'Imported force exercise',wrongParts:['(a)(ii)','(c)'],text:'local force question',number:'Q1',title:'My PDF',localPDF:true,subject:'physics',chapters:[physics[0].chapters[0]],notebookStatus:'wrong',autoSelectable:false};
const localUI=app({},[local]);await localUI.settle();localUI.home();assert.equal(localUI.element('#notebookTotal').textContent,'1');
localUI.subject('physics');await localUI.settle();assert.equal(localUI.element('#notebookPendingCount').textContent,'1');assert(localUI.element('#notebookList').innerHTML.includes(local.label));
assert.match(localUI.element('#notebookList').innerHTML,/data-mark-parts="local-pdf-id"/);
assert(localUI.element('#notebookList').innerHTML.includes('(a)(ii)'));
assert.equal(localUI.element('#notebookPractice').disabled,true,'Local questions without marks must not enter smart paper selection');
localUI.element('#notebookList').onclick({target:{dataset:{pdfId:local.id,pdfStatus:'correct'}}});localUI.tab('correct');assert(localUI.element('#notebookList').innerHTML.includes(local.label));assert.equal(localUI.element('#notebookMasteredCount').textContent,'1');
localUI.element('#notebookList').onclick({target:{dataset:{pdfId:local.id,pdfStatus:null}}});assert(!localUI.element('#notebookList').innerHTML.includes(local.label));
console.log('Imported PDF notebook subjects, saved cards, mastered status and removal passed.');

const lookupUI=app(storage,[{...local,notebookStatus:'wrong'}]);
await lookupUI.settle();
const localResult=await lookupUI.assistant.getNotebook({subject:'physics',status:'wrong',term:'Imported force'});
assert.equal(localResult.rows.length,1);
await lookupUI.assistant.openNotebookQuestion(localResult.rows[0].question,()=>true);
assert.deepEqual(lookupUI.openedPDFs,[[local.documentId,local.questionId]]);
const mastered=await lookupUI.assistant.getNotebook({subject:'physics',status:'correct',term:''});
assert(mastered.rows.some(row=>row.question.id===physics[2].id));
assert(mastered.rows.every(row=>row.meta.includes('已掌握')));

let brokenAnswer=true;
const exportUI=app(storage,[{...local,filename:'9702_s23_qp_12.pdf',originalNumber:8,notebookStatus:'wrong',answer:{status:'ready',filename:'我的答案.pdf',images:['blob:answer-page-1','blob:answer-page-2']}}],async q=>{
 if(q.id===physics[0].id){
  if(brokenAnswer)throw Error('Temporary answer error');
  return {status:'ready',images:['blob:official-answer'],option:'D'};
 }
 if(q.id===physics[2].id)return {status:'ready',keyPoints:['速度 & 动能']};
 return {status:'unavailable',note:'官方答案未公开'};
});
exportUI.home();exportUI.subject('physics');await exportUI.settle();
exportUI.tab('correct');exportUI.element('#notebookSearch').value='no results';exportUI.element('#notebookSearch').oninput();
assert.equal(exportUI.element('#notebookExportPDF').disabled,false,'Export uses the entire subject, including other tabs and search results');
exportUI.element('#notebookExportPDF').onclick();
for(let i=0;i<10;i++)await exportUI.settle();
assert.equal(exportUI.element('#notebookPdfPrint').disabled,true);
assert.equal(exportUI.element('#notebookPdfRetry').hidden,false);
assert.match(exportUI.element('#notebookPdfProgress').textContent,/1 道题的答案暂未加载/);
brokenAnswer=false;
exportUI.element('#notebookPdfRetry').onclick();
for(let i=0;i<10;i++)await exportUI.settle();
const printHTML=exportUI.element('#printArea').innerHTML;
assert.match(printHTML,/题库 3 道 · 外部导入 1 道/);
assert.match(printHTML,/考试局.*Cambridge International \(CIE\)/s);
assert.match(printHTML,/Paper 1 \/ 12/);
assert.match(printHTML,/>2023|> 2023/);
assert.match(printHTML,/Q8/);
assert(printHTML.includes('错在</b> (a)(ii)、(c)'));
assert.match(printHTML,/blob:external-example.*第 4 道 · Q8 · 上传的答案 · 1 \/ 2.*我的答案.pdf.*blob:answer-page-1.*blob:answer-page-2/s);
assert.match(printHTML,/官方答案.*正确选项 D.*blob:official-answer/s);
assert.match(printHTML,/速度 &amp; 动能/);
assert.match(printHTML,/官方答案未公开/);
assert.match(exportUI.element('#notebookPdfProgress').textContent,/1 道已标注暂无答案/);
assert(!printHTML.includes(chemistry.id));
assert.equal(exportUI.element('#notebookPdfPrint').disabled,false);
assert.equal(notebookPDF.metadata({localPDF:true,title:'课后练习',label:'截题'}).year,'未注明');
console.log('Subject notebook PDF contains all statuses, the actual question images and imported paper metadata.');
lookupUI.assistant.showNotebook('physics','correct');
assert(lookupUI.element('#notebookList').innerHTML.includes(physics[2].id));
const paper=catalog.papers.find(p=>p.id===chemistry.paperId);
await lookupUI.assistant.openIndexed({paper,number:chemistry.number},()=>true);
assert.equal(lookupUI.element('#assistantQuestionDialog').open,true);
assert(lookupUI.element('#assistantQuestionContent').innerHTML.includes(`data-question-visual="${chemistry.id}"`));
lookupUI.element('#assistantQuestionDialog').close();
await lookupUI.assistant.openIndexed({paper,number:chemistry.number},()=>false);
assert.equal(lookupUI.element('#assistantQuestionDialog').open,false,'Stale searches cannot open a question');
console.log('Assistant opens indexed practice directly, finds pending local screenshots and jumps to mastered notebook entries.');
