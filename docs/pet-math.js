(function(root){
 'use strict';
 const marked=/(?<!\\)(?:\$\$(?<display>[\s\S]+?)\$\$|\\\[(?<bracket>[\s\S]+?)\\\]|\\\((?<paren>[\s\S]+?)\\\)|\\begin\{(?<environment>align\*?|aligned|gather\*?|equation\*?|[pbBvV]?matrix|cases)\}[\s\S]+?\\end\{\k<environment>\})|(?<![A-Za-z0-9\\$])\$(?!\$)(?<dollar>[^$\r\n]+?)(?<!\\)\$(?![A-Za-z0-9$])/g;
 const group=String.raw`\{(?:[^{}\r\n]|\{[^{}\r\n]*\})*\}`;
 const parentheses=String.raw`\((?:[^()\r\n]|\([^()\r\n]*\))*\)`;
 const argument=String.raw`(?:${group}|${parentheses})`;
 const greek='alpha|beta|gamma|Gamma|delta|Delta|epsilon|varepsilon|zeta|eta|theta|vartheta|Theta|iota|kappa|lambda|Lambda|mu|nu|xi|Xi|pi|varpi|Pi|rho|varrho|sigma|varsigma|Sigma|tau|upsilon|Upsilon|phi|varphi|Phi|chi|psi|Psi|omega|Omega';
 const fraction=String.raw`(?<fraction>[dt]?frac)(?![A-Za-z_])(?:[ \t]*(?:\((?<top>[^(),\r\n]+),(?<bottom>[^(),\r\n]+)\)|(?<numerator>${argument})[ \t]*(?<denominator>${argument})|(?<compact>\d[ \t]*\d)(?!\d)))?`;
 const radical=String.raw`(?<radical>sqrt|squt|squrt)(?![A-Za-z_])(?:[ \t]*(?<degree>\[[^\]\r\n]+\]))?(?:[ \t]*(?<radicand>${argument}|\d+(?:\.\d+)?)|[ \t]+(?<variable>[A-Za-z](?![A-Za-z0-9])))?`;
 const notation=String.raw`(?:(?<slashes>\\+)|(?<![A-Za-z0-9_\\]))(?:${fraction}|${radical}|(?<greek>${greek})(?![A-Za-z0-9]))`;
 const literal=String.raw`\\(?:text|textrm|textnormal|mathrm|operatorname|ce)${group}`;
 const repair=new RegExp(String.raw`${literal}|${notation}`,'g');
 const scripts=String.raw`(?:[_^](?:${group}|[+-]?\d+|[A-Za-z]+))`;
 const indexed=String.raw`(?<![A-Za-z0-9\\])(?:[A-Za-z]{1,5}|\d+)${scripts}+`;
 const bare=new RegExp(String.raw`(?:${notation}|\\(?:(?:binom)${group}${group}|(?:ce|mathrm|vec|overrightarrow)${group}|(?:times|cdot|div|pm|mp|leq?|geq?|neq|approx|infty|sum|int|partial|nabla|rightarrow|sin|cos|tan|ln|log)\b))${scripts}*|${indexed}`,'g');

 function normalizeNotation(text){
  const hasRows=text.includes('\\begin{');
  return text.replace(repair,(raw,...captures)=>{
   const {slashes,fraction,top,bottom,numerator,denominator,compact,radical,degree,radicand,variable,greek}=captures.at(-1);
   const rowBreak=hasRows&&slashes?.length>=2?'\\\\':'';
   const braces=value=>'{'+normalizeNotation(value.trim())+'}';
   const unwrap=value=>value.slice(1,-1);
   if(greek)return rowBreak+'\\'+greek;
   if(fraction){
    if(numerator)return rowBreak+'\\'+fraction+braces(unwrap(numerator))+braces(unwrap(denominator));
    if(top!==undefined)return rowBreak+'\\'+fraction+braces(top)+braces(bottom);
    if(compact)return rowBreak+'\\'+fraction+(slashes==='\\'?compact:braces(compact[0])+braces(compact.at(-1)));
    return slashes?rowBreak+'\\'+fraction:'⁄';
   }
   if(radical){
    if(!radicand&&!variable)return slashes&&radical==='sqrt'?rowBreak+'\\sqrt'+(degree||''):'\\surd';
    const value=variable??(/^[{(]/.test(radicand)?unwrap(radicand):radicand);
    return rowBreak+'\\sqrt'+(degree||'')+braces(value);
   }
   return raw;
  });
 }

 function splitMath(text){
  const parts=[];
  function plain(value){
   let offset=0;
   for(const atom of value.matchAll(bare)){
    if(atom.index>offset)parts.push({text:value.slice(offset,atom.index)});
    const tex=normalizeNotation(atom[0].startsWith('\\ce{')?atom[0]:atom[0].replace(/(?<!\\)([_^])([+-]?\d+|[A-Za-z]+)/g,'$1{$2}'));
    parts.push({text:atom[0],tex,display:false});
    offset=atom.index+atom[0].length;
   }
   if(offset<value.length)parts.push({text:value.slice(offset)});
  }
  let offset=0;
  for(const match of text.matchAll(marked)){
   const {display,bracket,paren,environment,dollar}=match.groups;
   const tex=(environment?match[0]:display??bracket??paren??dollar).trim();
   if(!tex)continue;
   plain(text.slice(offset,match.index));
   parts.push({text:match[0],tex:normalizeNotation(tex),display:Boolean(display||bracket||environment)});
   offset=match.index+match[0].length;
  }
  plain(text.slice(offset));
  return parts;
 }

 function render(element,text,engine=root.katex){
  element.textContent=text;
  if(!engine||typeof engine.render!=='function')return;
  const parts=splitMath(text);
  if(!parts.some(part=>part.tex))return;
  const doc=element.ownerDocument||root.document;
  const nodes=parts.map(part=>{
   if(!part.tex||part.tex.length>1800)return doc.createTextNode(part.text);
   const math=doc.createElement('span');
   math.className=part.display?'pet-math-display':'pet-math-inline';
   try{
    engine.render(part.tex,math,{displayMode:part.display,output:'htmlAndMathml',throwOnError:true,strict:'ignore',trust:false,maxExpand:128,maxSize:12});
    return math;
   }catch{return doc.createTextNode(part.text);}
  });
  element.replaceChildren(...nodes);
 }
 const api={splitMath,render};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChapterLabPetMath=api;
})(globalThis);
