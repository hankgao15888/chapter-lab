import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import katex from '../docs/vendor/katex/katex.min.js';
import {index, partContent, related} from '../docs/p2/index.mjs';
import {notes, chapters} from '../docs/p2/notes.mjs';
import {chart} from '../docs/p2/charts.mjs';

const read = file => readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
const catalog = JSON.parse(read(vm.runInNewContext(read('data.js'),{window:{}}).subjectIndex.mathematics.path));
const app = read('app.js');
const scope = {esc:String};
vm.runInNewContext(app.slice(app.indexOf('function ph03Button('),app.indexOf('const ph03Module=')),scope);
const bank=catalog.filter(q=>q.board==='oxford-aqa-international' && q.paperId.endsWith('-P2'));
assert.equal(bank.length,172);
assert.deepEqual(new Set(index.keys()),new Set(bank.map(q=>q.id)));
assert.equal(chapters.length,10);
assert.equal(related.size,37);
assert.deepEqual(new Set(chapters.map(([code])=>code)),new Set(notes.map(n=>n.section)));
for(const note of notes){
  assert.ok(note.phrase.length>10 && /^[A-Z]/.test(note.phrase),note.id);
  assert.ok(note.method.length>20 && note.pitfall.length>10,note.id);
  assert.ok(related.get(note.id)?.length,note.id);
  for(const value of Object.values(note))assert.ok(value.trim());
  assert.ok(!chart(note.id).includes('NaN'));
}
for(const q of catalog){
  assert.equal(Boolean(scope.ph03Button(q)),index.has(q.id),q.id);
}
const counts = {
  "2026-06": "324326152113114",
  "2026-01": "21524243133513",
  "2025-06": "23442112133424",
  "2025-01": "13341431133224",
  "2024-06": "35125234323133",
  "2024-01": "125456413414",
  "2023-06": "544632422134",
  "2023-01": "343443612123",
  "2022-06": "3233242423514",
  "2022-01": "4333362342314",
  "2021-01": "3343334333233",
  "2020-01": "3522253412421",
  "2019-06": "3423322252313"
};
globalThis.katex=katex;
let parts=0,formulae=0;
for(const q of bank){
  const row=index.get(q.id);
  assert.ok(scope.ph03Button({id:q.paperId,subject:q.subject,board:q.board}));
  assert.equal(scope.ph03Button({...q,subject:'furthermathematics'}),'');
  assert.equal(scope.ph03Button({...q,board:'cie-international'}),'');
  assert.equal(row.parts.length,Number(counts[row.session][row.number-1]),row.label);
  assert.equal(new Set(row.parts.map(p=>p.label)).size,row.parts.length);
  for(const [i,p] of row.parts.entries()){
    parts++;
    assert.ok(p.approach && (p.equations.length || p.english),row.label);
    assert.match(p.label,new RegExp('^Q'+row.number+(row.parts.length===1?'':'\\([a-e]\\)(\\((?:i{1,3}|iv)\\))?')+'$'));
    assert.ok(related.get(p.topic).includes(row));
    const html=partContent(row,i,String);
    assert.ok(html.includes(p.approach) && html.includes('data-topic="'+p.topic+'"'));
    assert.ok(html.includes('data-ph03-open="'+q.id+'" data-part-index="'+i+'"'));
    if(p.equations.length){
      formulae+=p.equations.length;
      assert.match(html,/本问公式/);
    }
    if(p.english)assert.ok(html.includes(p.english));
    assert.doesNotMatch(html,/katex-error|>undefined</);
  }
}
assert.equal(parts,495);
assert.equal(index.get('oxford-aqa-international-mathematics-2024-06-P2-Q5').parts[4].label,'Q5(b)(iv)');
console.log({papers:Object.keys(counts).length,questions:index.size,parts,formulae});
