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
 [String.raw`反应为 \ce{2H2 + O2 -> 2H2O}。`,String.raw`\ce{2H2 + O2 -> 2H2O}`,'msub'],
 ['代入 frac{3}{4}。',String.raw`\frac{3}{4}`,'mfrac'],
 ['得到 $frac{3}{4} + squt{9}$。',String.raw`\frac{3}{4} + \sqrt{9}`,'msqrt'],
 ['算出 squt(9)。',String.raw`\sqrt{9}`,'msqrt'],
 [String.raw`得出 \sqrt x。`,String.raw`\sqrt{x}`,'msqrt'],
 [String.raw`得出 $\frac ab$。`,String.raw`\frac ab`,'mfrac'],
 [String.raw`算出 \squt{9}。`,String.raw`\sqrt{9}`,'msqrt'],
 [String.raw`代入 \\frac{1}{2}。`,String.raw`\frac{1}{2}`,'mfrac'],
 ['比值是 frac(1, 2)。',String.raw`\frac{1}{2}`,'mfrac'],
 ['得出 squt{frac{9}{16}}。',String.raw`\sqrt{\frac{9}{16}}`,'msqrt'],
 ['已知 theta = 30°。',String.raw`\theta`,'mi>θ'],
 ['在 $alpha + beta = Gamma$ 中。',String.raw`\alpha + \beta = \Gamma`,'mi'],
 ['已知 theta_0 = 0。',String.raw`\theta_{0}`,'msub'],
 [String.raw`\begin{aligned}x&=1\\\theta&=0\end{aligned}`,String.raw`\begin{aligned}x&=1\\\theta&=0\end{aligned}`,'mtable']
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
const prose='Find the fraction of ammonia in the solution.';
assert.deepEqual(splitMath(prose),[{text:prose}]);
assert.equal(splitMath(String.raw`$x + \text{theta}$`)[0].tex,String.raw`x + \text{theta}`);
const invalid=String.raw`$\unknowncommand{x}$`;
const output=element();
render(output,'$alpha + beta = Gamma$',engine);
assert.match(output.children[0].html,/<mi[^>]*>α<\/mi>.*<mi[^>]*>β<\/mi>.*<mi[^>]*>Γ<\/mi>/);
render(output,invalid,engine);
assert.deepEqual(output.children,[{textContent:invalid}]);
const markup=String.raw`<img src=x onerror=alert(1)> $\href{https://example.test}{x}$`;
render(output,markup,engine);
assert.equal(output.children[0].textContent,'<img src=x onerror=alert(1)> ');
assert.doesNotMatch(output.children[1].html,/\bhref=/);

console.log('Pet math repairs missing escapes and root typos, renders Greek letters and preserves valid notation, prose and currency.');
