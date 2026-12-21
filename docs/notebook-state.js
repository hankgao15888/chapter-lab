(function(root){
 'use strict';
 const subjects=['physics','mathematics','furthermathematics','chemistry','biology','economics'];
 // One entry per printed subquestion, independently of the number of image crops.
 function parseParts(input){
  const result=[];
  for(let token of input.normalize('NFKC').trim().split(/[\s,、;，；]+/u)){
   if(!token)continue;
   if(/^[a-z]$|^[ivx]{2,5}$/i.test(token))token='('+token.toLowerCase()+')';
   else if(/^[a-z]\([ivx\d]+\)$/i.test(token))token='('+token[0].toLowerCase()+')'+token.slice(1).toLowerCase();
   else if(/^\([a-z\d]+\)(?:\([a-z\d]+\))*$/i.test(token))token=token.toLowerCase();
   if(token.length>24||!/[a-z0-9一-龥]/i.test(token)||!/^[a-z0-9一-龥().:_-]+$/i.test(token))throw Error('每个小问号最多 24 个字，请用逗号分隔，例如 (a)(ii)、(b)。');
   if(!result.includes(token))result.push(token);
   if(result.length>40)throw Error('一道题最多标注 40 个小问。');
  }
  return result;
 }
 function validParts(parts){
  return Array.isArray(parts)&&parts.length<=40&&parts.every(s=>typeof s==='string'&&s.length<=24&&/^[a-z0-9一-龥().:_-]+$/i.test(s));
 }
 function entry(subject,parts){
  return validParts(parts)&&parts.length?{subject,wrongParts:[...new Set(parts)]}:{subject};
 }
 function subjectFromId(id){return subjects.find(subject=>String(id).includes('-'+subject+'-'))||null;}
 function migrate(saved,getSubject=subjectFromId){
  const entries={};
  for(const [id,status] of Object.entries(saved.practice||{})){
   if(!['wrong','correct'].includes(status))continue;
   const existing=saved.notebook?.[id];
   const subject=getSubject(id)||existing?.subject;
   // Older versions kept only practice status, including mastered questions.
   if(subjects.includes(subject)&&(existing||status==='wrong'||!saved.notebook))entries[id]=entry(subject,existing?.wrongParts);
  }
  return entries;
 }
 function update(saved,id,result,subject){
  if(!subjects.includes(subject)||!['wrong','correct','clear'].includes(result))return;
  if(result==='clear'){delete saved.practice[id];delete saved.notebook[id];return;}
  saved.practice[id]=result;
  if(result==='wrong'||saved.notebook[id])saved.notebook[id]=entry(subject,saved.notebook[id]?.wrongParts);
 }
 function summary(saved){
  const result=Object.fromEntries(subjects.map(subject=>[subject,{wrong:0,correct:0,total:0}]));
  for(const [id,entry] of Object.entries(saved.notebook||{})){
   const status=saved.practice[id];
   if(!result[entry.subject]||!['wrong','correct'].includes(status))continue;
   result[entry.subject][status]++;result[entry.subject].total++;
  }
  return result;
 }
 function includes(saved,id,status){return Boolean(saved.notebook?.[id]&&saved.practice[id]===status);}
 function restore(saved,backup,getSubject=subjectFromId){
  for(const [id,status] of Object.entries(backup.practice||{})){
   const subject=getSubject(id);
   if(!subjects.includes(subject)||!['wrong','correct'].includes(status))continue;
   if(status==='wrong'||backup.notebook?.[id]||!backup.notebook)saved.notebook[id]=entry(subject,backup.notebook?.[id]?.wrongParts??saved.notebook[id]?.wrongParts);
   else delete saved.notebook[id];
  }
 }
 const api={parseParts,validParts,subjects,subjectFromId,migrate,update,summary,includes,restore};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabNotebook=api;
})(globalThis);
