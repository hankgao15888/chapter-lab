// Each course has its own question index, formula cache and back stack.
export function createRevision({chapters, notes, questions, chart, subparts, singleFormulae={},
  prefix, code, course, example, noteLabel, displayCode=code}) {
  const topics = new Map(notes.map(note => [note.id, note]));
  const related = new Map(notes.map(note => [note.id, []]));
  const index = new Map();
  const papers = new Map();
  for (const [session, entries] of Object.entries(questions)) {
    const paper = prefix + session + '-' + code;
    const rows = [];
    papers.set(paper, rows);
    for (const [number, [ids, hint]] of Object.entries(entries)) {
      const id = paper + '-Q' + number;
      const parts = (subparts[session][number] || []).map(([topic, approach, equations, english, suffix], i) => ({
        topic, approach, equations: equations ? equations.split(';') : [], english, label: 'Q'+number+(suffix ?? '.'+(i+1)),
      }));
      const row = {id, paper, session, number, parts, ids:[...new Set([...ids,...parts.map(p=>p.topic)])], hint, label: session.replace('-', '.') + ' · Q' + number};
      rows.push(row);
      index.set(id, row);
      for (const topic of row.ids) related.get(topic).push(row);
    }
  }

  function links(note, current) {
    const rows = related.get(note.id).flatMap(row => {
      const matches = row.parts.filter(p=>p.topic===note.id);
      return matches.length ? matches.map(part=>({row, part})) : [{row}];
    });
    const button = ({row, part}) => {
      const label = part ? row.session.replace('-','.')+' · '+part.label : row.label;
      const pos = part ? row.parts.indexOf(part) : 0;
      return `<button type="button" data-ph03-open="${row.id}" data-part-index="${pos}" data-part-label="${part?.label || ''}" ${row.id === current ? 'disabled aria-current="true"' : ''}>${label}${row.id === current ? ' · 本题' : ''}</button>`;
    };
    const top = rows.slice(0, 5);
    return `<footer class="p3-practice"><strong>对应真题 · ${rows.length}</strong>
      <div class="p3-links">${top.map(button).join('')}</div>
      ${rows.length > top.length ? `<details><summary>更多真题（${rows.length - top.length}）</summary><div class="p3-links">${rows.slice(top.length).map(button).join('')}</div></details>` : ''}
    </footer>`;
  }

  const formulae = new Map();
  function card(n, esc, current) {
    if (!formulae.has(n.id) && globalThis.katex) {
      // Wrap between whole equations, including on a narrow phone screen.
      formulae.set(n.id, n.formula.split(/;|,\\q{1,2}uad\s*/).map(eq =>
        globalThis.katex.renderToString(eq, {displayMode:true, trust:false})
      ).join(''));
    }
    return `<article class="p3-note" data-topic="${n.id}">
      <div class="p3-meta"><span>${code === 'PH03' ? 'PH03 · ' : ''}${n.section}</span><span>${n.pages ? '手写笔记 第 '+esc(n.pages)+' 页' : noteLabel}</span></div>
      <h4>${esc(n.title)} <small lang="en">${esc(n.english)}</small></h4>
      <p>${esc(n.rule)}</p>
      <div class="p3-formula" tabindex="0">${formulae.get(n.id) || esc(n.formula)}</div>
      ${chart(n.id)}
      <p><b>真题思路</b>${esc(n.method)}</p>
      <p class="p3-caution"><b>易错点</b>${esc(n.pitfall)}</p>
      <p><b>英文作答</b><span lang="en">${esc(n.phrase)}</span></p>
      ${links(n,current)}
    </article>`;
  }

  function mountNotes(host, esc) {
    host.innerHTML = `<div class="p3-intro"><span>OxfordAQA · ${course} / ${code}</span><span>${notes.length} 个考点 · ${papers.size} 套卷 · ${index.size} 道真题</span></div>
      <div class="p3-tabs" role="group" aria-label="选择章节"><button type="button" data-chapter="">全部章节</button>${chapters.map(([id,title])=>`<button type="button" data-chapter="${id}">${id} ${title}</button>`).join('')}</div>
      <div class="p3-tools"><input type="search" placeholder="搜索中英文考点，如 ${example}" aria-label="搜索 P3 笔记"><select aria-label="跳转至考点"></select></div>
      <div class="p3-results"></div>`;
    const results = host.querySelector('.p3-results');
    const select = host.querySelector('select');
    const input = host.querySelector('input');
    const tabs = host.querySelectorAll('[data-chapter]');
    let section = chapters[0][0];
    function render() {
      for (const button of tabs) button.setAttribute('aria-pressed', String(section === button.dataset.chapter));
      const terms = input.value.toLowerCase().trim().split(/\s+/);
      const found = notes.filter(n => {
        if (section && n.section!==section && !n.section.startsWith(section + '.')) return false;
        const words = Object.values(n).join(' ').toLowerCase();
        return terms.every(term => words.includes(term));
      });
      select.innerHTML = `<option value="">跳转至考点（${found.length}）</option>` + found.map(n=>`<option value="${n.id}">${n.section} · ${esc(n.title)}</option>`).join('');
      results.innerHTML = chapters.map(([id,title])=>{
        const group = found.filter(n=>n.section===id || n.section.startsWith(id + '.'));
        return group.length ? `<h3>${id}　${title}</h3>` + group.map(n=>card(n,esc)).join('') : '';
      }).join('') || '<p role="status">没有匹配的考点，请换个关键词。</p>';
    }
    for (const button of tabs) button.onclick = () => {
      section = button.dataset.chapter;
      input.value = '';
      render();
    };
    input.oninput = () => { section = ''; render(); };
    select.onchange = () => {
      if (select.value) results.querySelector('[data-topic="' + select.value + '"]').scrollIntoView({block:'start'});
      select.value = '';
    };
    render();
  }

  function partContent(item, selected, esc) {
    const part = item.parts[selected];
    const equations=part?.equations || singleFormulae[item.session]?.[item.number]?.split(';') || [];
    const formula = equations.map(eq=>globalThis.katex
      ? globalThis.katex.renderToString(eq,{displayMode:true,trust:false})
      : esc(eq)).join('');
    if (!part) return `<div class="p3-hint"><b>Q${item.number}　解题切入点</b><p>${esc(item.hint)}</p>
      ${formula ? `<strong>本题公式</strong><div class="p3-formula" tabindex="0">${formula}</div>` : ''}</div>
      ${item.ids.map(id=>card(topics.get(id),esc,item.id)).join('')}`;
    const note=topics.get(part.topic);
    return `<section class="p3-hint" aria-label="${part.label} 解析">
      <b>${part.label}　${part.english ? '作答思路' : '解题步骤'}</b>
      <p>${esc(part.approach)}</p>
      ${formula ? `<strong>本问公式</strong><div class="p3-formula" tabindex="0">${formula}</div>` : ''}
      ${part.english ? `<strong>英文作答示例</strong><p lang="en">${esc(part.english)}</p>` : ''}
    </section>
    <h3 class="p3-subheading">本问知识点笔记</h3>${card(note,esc,item.id)}`;
  }

  function explain(target, api) {
    const {dialog, esc, getQuestion, practice, load} = api;
    const body = dialog.querySelector('.p3-body');
    const row = index.get(target) || papers.get(target)?.[0];
    if (!row) throw Error('无法匹配 '+code+' 真题');
    const history = [];
    function show(item, withQuestion = false, initial = 0) {
      const q = getQuestion(item.id);
      const group = papers.get(item.paper);
      const options = group.map(r=>`<option value="${r.id}" ${item === r ? 'selected':''}>Q${r.number} · ${esc(topics.get(r.ids[0]).title)}</option>`);
      body.innerHTML = `<div class="p3-picker">
        ${history.length ? '<button type="button" class="quiet" data-p3-back>← 返回上题</button>' : ''}
        <strong>OxfordAQA · ${displayCode} · ${item.session}</strong>
        <select aria-label="切换本卷题号">${options.join('')}</select>
        </div>
        <details class="p3-question"><summary>查看原题与官方解答 · Q${item.number}</summary><div></div></details>
        ${item.parts.length > 1 ? `<div class="p3-tabs p3-parts" role="group" aria-label="按小题查看笔记">
          ${item.parts.map((p,i)=>`<button type="button" data-part="${i}">${p.label}</button>`).join('')}
          <button type="button" data-part="-1">整题概览</button></div>` : ''}
        <div class="p3-focus"></div>`;
      const original = body.querySelector('.p3-question');
      original.ontoggle = () => {
        if (!original.open || !original.isConnected || original.lastElementChild.childElementCount) return;
        original.lastElementChild.innerHTML = practice(q);
        load(q).catch(()=>{});
      };
      original.open = withQuestion;
      let selected;
      function next(id, open, part = 0) {
        history.push({item, scroll:dialog.scrollTop, open:original.open,selected});
        show(index.get(id), open, part);
        dialog.scrollTop = 0;
        body.querySelector('select').focus({preventScroll:true});
      }
      body.querySelector('select').onchange = e=>next(e.target.value,false);
      const tabs=body.querySelectorAll('[data-part]');
      function choose(part) {
        selected=item.parts[part] || part===-1 ? part : 0;
        for(const b of tabs)b.setAttribute('aria-pressed',String(Number(b.dataset.part)===selected));
        body.querySelector('.p3-focus').innerHTML=partContent(item,selected,esc);
        for(const b of body.querySelectorAll('[data-ph03-open]'))b.onclick=()=>next(b.dataset.ph03Open,true,Number(b.dataset.partIndex));
      }
      for(const b of tabs)b.onclick=()=>choose(Number(b.dataset.part));
      choose(initial);
      const back = body.querySelector('[data-p3-back]');
      if (back) back.onclick = () => {
        const last = history.pop();
        show(last.item, last.open, last.selected);
        dialog.scrollTop = last.scroll;
      };
    }
    show(row,false,api.partIndex);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.onclose = () => body.replaceChildren();
  }
  return {index, related, mountNotes, partContent, explain};
}
