import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import katex from '../docs/vendor/katex/katex.min.js';
import {notes, chapters} from '../docs/physics-definitions/ph03-notes.mjs';
import {index, related} from '../docs/physics-definitions/ph03.mjs';
import {physicsP3} from '../docs/physics-definitions/p3.mjs';
import {chart} from '../docs/physics-definitions/ph03-charts.mjs';
import {partContent} from '../docs/physics-definitions/ph03.mjs';
import {singleFormulae} from '../docs/physics-definitions/ph03-single.mjs';

const read = name => readFileSync(new URL('../docs/'+name,import.meta.url),'utf8');
const catalog = JSON.parse(read(vm.runInNewContext(read('data.js'),{window:{}}).subjectIndex.physics.path));
const bank = catalog.filter(q => q.board==='oxford-aqa-international' && q.subject==='physics' && q.paperId.endsWith('-PH03'));
assert.equal(bank.length,344);
assert.equal(new Set(bank.map(q=>q.paperId)).size,14);
assert.deepEqual(new Set(index.keys()),new Set(bank.map(q=>q.id)));
assert.equal(notes.length,39);
assert.equal(related.size,notes.length);
assert.equal(chapters.length,5);
for(const n of notes){
  assert.ok(chapters.some(([section])=>n.section.startsWith(section+'.')));
  for(const [key,value] of Object.entries(n))if(key!=='pages')assert.ok(value.trim());
  assert.ok(related.get(n.id).length>0,n.id);
  assert.ok(!chart(n.id).includes('NaN'));
  assert.match(katex.renderToString(n.formula,{throwOnError:true}),/katex/);
}
const app = read('app.js');
const scope = {esc:s=>s};
vm.runInNewContext(app.slice(app.indexOf('function ph03Button('),app.indexOf('const ph03Module=')),scope);
for(const q of catalog){
  assert.equal(Boolean(scope.ph03Button(q)),index.has(q.id),q.id);
  if(!index.has(q.id))continue;
  const row=index.get(q.id);
  assert.ok(row.hint.length>10 && /[。？！]$/.test(row.hint) && row.ids.length,row.label);
  assert.equal(row.number,String(q.number));
  assert.equal(row.paper,q.paperId);
  assert.ok(scope.ph03Button({id:q.paperId,board:q.board,subject:q.subject}).includes(q.paperId));
  assert.equal(scope.ph03Button({...q,subject:'chemistry'}),'');
  assert.equal(scope.ph03Button({...q,board:'edexcel-ial'}),'');
  for(const id of row.ids)assert.ok(related.get(id).includes(row));
}
assert.equal(catalog.filter(q=>scope.ph03Context(q)).length,8);
for(const group of physicsP3.groups)for(const entry of group.entries)for(const {label} of entry.references){
  const [,year,month,q]=/^(\d{4}) 年 (\d+) 月 Q(\d+)/.exec(label);
  assert.ok(index.has('oxford-aqa-international-physics-'+year+'-'+month.padStart(2,'0')+'-PH03-Q'+q),label);
}
// Expected counts read separately from the printed Section A numbering.
const expected = {
  '2026-06':'4453446','2026-01':'44455432','2025-06':'3345444','2025-01':'4456244',
  '2024-06':'5343552','2024-01':'476435','2023-06':'3644444','2023-01':'4446445',
  '2022-06':'555555','2022-01':'635654','2021-01':'557556','2020-01':'35554',
  '2019-06':'44653','2019-01':'54562',
};
globalThis.katex=katex;
let count=0, formulaCount=0, englishCount=0, singles=0;
for(const row of index.values()){
  const ref=row.label;
  assert.equal(row.parts.length,Number(expected[row.session][row.number-1] || 0),ref);
  const single=singleFormulae[row.session][row.number];
  if(single){
    singles++;
    assert.equal(row.parts.length,0,ref);
    assert.match(partContent(row,0,String),/本题公式/);
  }
  for(const [i,p] of row.parts.entries()){
    count++;
    assert.equal(p.label,'Q'+row.number+'.'+(i+1));
    assert.ok(row.ids.includes(p.topic) && related.get(p.topic).includes(row),ref);
    assert.ok(p.approach.length>7 && (p.english || p.equations.length),ref);
    const html=partContent(row,i,String);
    assert.ok(html.includes(p.approach) && html.includes('data-topic="'+p.topic+'"'),ref);
    if(p.equations.length){
      formulaCount++;
      assert.match(html,/本问公式/);
    }
    if(p.english){
      englishCount++;
      assert.match(p.english,/[a-z]{3}/i);
      assert.match(html,/英文作答示例/);
    }
  }
}
assert.equal(count,391);
assert.equal(singles,242);
console.log({count,formulaCount,englishCount,singles});
