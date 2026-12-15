import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import katex from '../docs/vendor/katex/katex.min.js';
import {notes, chapters} from '../docs/physics-definitions/ph03-notes.mjs';
import {index, related} from '../docs/physics-definitions/ph03.mjs';
import {physicsP3} from '../docs/physics-definitions/p3.mjs';
import {chart} from '../docs/physics-definitions/ph03-charts.mjs';

const read = name => readFileSync(new URL('../docs/'+name,import.meta.url),'utf8');
const catalog = JSON.parse(read('catalog/physics-046c8fbd5b8a.json'));
const bank = catalog.filter(q => q.board==='oxford-aqa-international' && q.subject==='physics' && q.paperId.endsWith('-PH03'));
assert.equal(bank.length,344);
assert.equal(new Set(bank.map(q=>q.paperId)).size,14);
assert.deepEqual(new Set(index.keys()),new Set(bank.map(q=>q.id)));
assert.equal(notes.length,35);
assert.equal(related.size,notes.length);
assert.equal(chapters.length,5);
for(const n of notes){
  assert.ok(chapters.some(([section])=>n.section.startsWith(section+'.')));
  for(const value of Object.values(n))assert.ok(value.trim());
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
console.log('PH03: 35 revision notes linked both ways to 344 questions in 14 sessions.');
