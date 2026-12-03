import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';

const require=createRequire(import.meta.url);
const {splitMath,render}=require('../docs/pet-math.js');
const katex=require('../docs/vendor/katex/katex.min.js');
runInNewContext(await readFile(new URL('../docs/vendor/katex/mhchem.min.js',import.meta.url),'utf8'),{katex});
const samples=[
 ['用 $\\frac{3}{4}$ 计算。','\\frac{3}{4}','mfrac'],
 [String.raw`By \(\sqrt[3]{8} = 2\).`,String.raw`\sqrt[3]{8} = 2`,'mroot'],
 [String.raw`\[ \int_0^1 x^2\,dx = \tfrac13 \]`,String.raw`\int_0^1 x^2\,dx = \tfrac13`,'msubsup'],
 [String.raw`$$\begin{pmatrix}1&2\\3&4\end{pmatrix}$$`,String.raw`\begin{pmatrix}1&2\\3&4\end{pmatrix}`,'mtable'],
 ['磁通量 B_max 发生变化。','B_{max}','msub'],
 ['将 x^10 代入。','x^{10}','msup'],
 [String.raw`求得 \frac{1}{\sqrt{3}}。`,String.raw`\frac{1}{\sqrt{3}}`,'mfrac'],
 [String.raw`反应为 \ce{2H2 + O2 -> 2H2O}。`,String.raw`\ce{2H2 + O2 -> 2H2O}`,'msub']
];

const document={createTextNode:textContent=>({textContent}),createElement:()=>({})};
const element=()=>({ownerDocument:document,replaceChildren(...children){this.children=children;}});
const engine={render(tex,node,options){node.html=katex.renderToString(tex,options);}};
for(const [text,tex,tag] of samples){
 const parts=splitMath(text);
 assert.equal(parts.map(part=>part.text).join(''),text);
 assert.equal(parts.find(part=>part.tex)?.tex,tex);
 const output=element();
 render(output,text,engine);
 assert(output.children.some(child=>child.html?.includes(`<${tag}`)),text);
}

const currency='Price rises from $5 to $10. By $Q = 2x$, quantity doubles.';
assert.deepEqual(splitMath(currency).map(part=>part.tex||part.text),['Price rises from $5 to $10. By ','Q = 2x',', quantity doubles.']);
const unicode='θ = 30°, μ = 0.15, A⁻, H₂O and 12 m/s²';
assert.deepEqual(splitMath(unicode),[{text:unicode}]);
const invalid=String.raw`$\unknowncommand{x}$`;
const output=element();
render(output,invalid,engine);
assert.deepEqual(output.children,[{textContent:invalid}]);
const markup=String.raw`<img src=x onerror=alert(1)> $\href{https://example.test}{x}$`;
render(output,markup,engine);
assert.equal(output.children[0].textContent,'<img src=x onerror=alert(1)> ');
assert.doesNotMatch(output.children[1].html,/\bhref=/);

console.log('Pet math renders fractions, limits, indices, matrices and chemical formulae with plain-text and currency fallbacks.');
