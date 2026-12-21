(function(root){
 'use strict';
 const boards={
  'oxford-aqa-international':['OxfordAQA','International AS / A-level'],
  'cie-international':['Cambridge International (CIE)','Cambridge International AS & A Level'],
  'edexcel-ial':['Pearson Edexcel','International Advanced Level (IAL)']
 };
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 function questionNumber(value){
  const number=/^(?:(?:Q(?:uestion)?\.?\s*|第\s*))?(\d+(?:\s*\([a-z0-9]+\))*[a-z]?)(?:题)?$/i.exec(String(value??'').trim());
  return number?'Q'+number[1]:'';
 }
 function metadata(q){
  if(!q.localPDF){
   const [board,type]=boards[q.board]||['未注明','真题试卷'];
   const variant=q.board==='cie-international'&&/^\d{4}_\d{2}_(\d{2})$/.exec(q.title);
   const paper=q.sourceUnit||'未注明';
   return {board,type,year:q.year||'未注明',paper:variant?paper+' / '+variant[1]:paper,number:questionNumber(q.number)||String(q.number??'未注明'),source:q.title};
  }
  const source=q.filename||q.title||'外部导入';
  const label=source.normalize('NFKC');
  const cambridge=/(?:^|[^a-z0-9])(?:970[01289]|9231)[\s_-]+([msw])(\d{2})[\s_-]+qp[\s_-]+([1-6][1-9])(?=$|[^a-z0-9])/i.exec(label);
  const pearson=/(?:^|[^a-z0-9])(W(?:MA|FM|PH|CH|BI|EC|ME|ST|DM)\d{2})(?:[\s_-]+(\d{2}[A-Z]?))?(?=$|[^a-z0-9])/i.exec(label);
  const oxford=/(?:^|[^a-z0-9])((?:PH|CH|BL|EC)0[1-5])(?=$|[^a-z0-9])/i.exec(label);
  const boardId=cambridge||/\b(?:CIE|CAIE|Cambridge)\b|剑桥/i.test(label)?'cie-international':
   pearson||/Edexcel|Pearson|爱德思/i.test(label)?'edexcel-ial':
    oxford||/Oxford\s*AQA|牛津\s*AQA/i.test(label)?'oxford-aqa-international':'';
  const [board,type]=boards[boardId]||['未注明','外部导入试题'];
  const explicit=/(?:^|[^a-z0-9])((?:Paper|Unit)\s*[0-9]+[A-Z]?)(?=$|[^a-z0-9])/i.exec(label)?.[1];
  const component=cambridge?'Paper '+cambridge[3][0]+' / '+cambridge[3]:
   explicit||(pearson?pearson[1].toUpperCase()+(pearson[2]?'/'+pearson[2].toUpperCase():''):undefined)||(oxford?'Unit '+Number(oxford[1].slice(2)):'未注明');
  const year=/(?:^|[^0-9])((?:19|20)\d{2})(?![0-9])/.exec(label)?.[1]||(cambridge?'20'+cambridge[2]:'未注明');
  return {board,type,paper:component,year,number:questionNumber(q.originalNumber)||questionNumber(q.label)||'未注明',source};
 }
 function printAnswer(answer,index,number,local){
  const title=local?'上传的答案':'官方答案';
  const heading=`第 ${index+1} 道 · ${number==='未注明'?'题号未注明':number} · ${title}`;
  if(answer?.status!=='ready')return `<section class="notebook-pdf-answer"><h2>${esc(heading)}</h2><p>${esc(answer?.note||(local?'这道题还没有上传答案。':'本题官方答案未公开。'))}</p></section>`;
  const {images=[],keyPoints,option,note,filename}=answer;
  const text=`${option?`<p><strong>正确选项 ${esc(option)}</strong></p>`:''}${keyPoints?`<ol>${keyPoints.map(point=>`<li>${esc(point)}</li>`).join('')}</ol>`:''}${note?`<p>${esc(note)}</p>`:''}`;
  if(!images.length)return `<section class="notebook-pdf-answer"><h2>${esc(heading)}</h2>${text}</section>`;
  return images.map((src,page)=>`<figure class="notebook-pdf-answer"><figcaption><h2>${esc(heading)}${images.length>1?` · ${page+1} / ${images.length}`:''}</h2>${filename?`<p>${esc(filename)}</p>`:''}</figcaption>${page===0?text:''}<img src="${esc(src)}" alt="${esc(title)} 第 ${page+1} 页" loading="eager"></figure>`).join('');
 }
 function printContent(subject,entries){
  const local=entries.filter(entry=>entry.question.localPDF).length;
  const cards=entries.map(({question,images,status,answer},index)=>{
   const {board,type,paper,year,number,source}=metadata(question);
   const note=question.localPDF&&question.label&&questionNumber(question.label)!==number?' · '+question.label:'';
   return images.map((src,part)=>`<figure class="notebook-pdf-question">`+
    `<figcaption><strong>${index+1}. ${esc(number==='未注明'?'题号未注明':number)}${esc(note)}${part?'（续）':''}</strong><span>${esc(status==='correct'?'已掌握':'待掌握')}${question.localPDF?' · 外部导入':''}</span>`+
    `<p><b>考试局</b> ${esc(board)}　<b>试卷类型</b> ${esc(type)}<br><b>年份</b> ${esc(year)}　<b>卷号</b> ${esc(paper)}　<b>原题号</b> ${esc(number)}${question.wrongParts?.length?'　<b>错在</b> '+esc(question.wrongParts.join('、')):''}<br><b>${question.localPDF?'文件':'原卷编号'}</b> ${esc(source||'未注明')}${images.length>1?'　·　题图 '+(part+1)+' / '+images.length:''}</p></figcaption>`+
    `<img src="${esc(src)}" alt="${esc(number)} 题图" loading="eager">${part===0&&question.materialNote?`<p class="notebook-pdf-note">${esc(question.materialNote)}</p>`:''}</figure>`).join('')+printAnswer(answer,index,number,question.localPDF);
  }).join('');
  return `<article class="notebook-pdf"><h1 class="print-title">${esc(subject)}错题本</h1><p class="print-meta">共 ${entries.length} 道 · 题库 ${entries.length-local} 道 · 外部导入 ${local} 道</p>${cards}</article>`;
 }
 const api={metadata,printContent};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabNotebookPDF=api;
})(globalThis);
