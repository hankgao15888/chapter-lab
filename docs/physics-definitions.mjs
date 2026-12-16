import {physicsP1} from './physics-definitions/p1.mjs?v=2';
import {physicsP2} from './physics-definitions/p2.mjs?v=1';
import {physicsP3} from './physics-definitions/p3.mjs?v=1';

const papers = [physicsP1, physicsP2, physicsP3];

function normalize(value) {
  return value.toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim();
}

export function mountPhysicsDefinitions(host) {
  const doc = host.ownerDocument;
  const element = (tag, className, text) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const panels = papers.map(paper => {
    const panel = element('details', 'definitions-paper');
    panel.name = 'physics-paper';
    panel.append(element('summary', 'definitions-paper-title', `${paper.label} · ${paper.title}`));
    panel.addEventListener('toggle', () => {
      if (panel.open && panel.childElementCount === 1) {
        panel.append(createPaperContent(paper, element));
      }
    });
    return panel;
  });
  host.replaceChildren(...panels);
}

function createPaperContent(paper, element) {
  const content = element('div', 'definitions-paper-content');
  const course = element('p', 'eyebrow', paper.course);
  const toolbar = element('div', 'definitions-toolbar');
  const searchLabel = element('label', 'definitions-search', '搜索定义');
  const search = element('input');
  search.type = 'search';
  search.placeholder = '术语、关键词或题号';
  searchLabel.append(search);
  toolbar.append(searchLabel);

  const count = element('p', 'definitions-count');
  count.setAttribute('role', 'status');
  const results = element('div');
  content.append(course, toolbar, count, results);

  function render() {
    const query = normalize(search.value).split(' ').filter(Boolean);
    const sections = [];
    let shown = 0;

    for (const group of paper.groups) {
      const cards = element('ul', 'definitions-grid');
      for (const entry of group.entries) {
        const searchable = normalize([
          entry.term, entry.english, entry.answer, entry.note,
          ...entry.references.map(({label}) => label),
        ].join(' '));
        if (!query.every(word => searchable.includes(word))) continue;

        const card = element('li', 'definition-card');
        const term = element('h4', '', entry.term);
        const english = element('p', 'definition-english', entry.english);
        english.lang = 'en';
        const answer = element('p', 'definition-answer', entry.answer);
        answer.lang = 'en';
        card.append(term, english, answer);
        if (entry.note) card.append(element('p', 'definition-note', entry.note));

        const references = element('div', 'definition-references');
        for (const {label, url} of entry.references) {
          const link = element('a', '', label);
          link.href = url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          references.append(link);
          const ref = paper.id === 'ph03' && /^(\d{4}) 年 (\d+) 月 Q(\d+)/.exec(label);
          if (ref) {
            const button = element('button', 'p3-action', '知识点解析');
            button.type = 'button';
            button.dataset.ph03Explain = `oxford-aqa-international-physics-${ref[1]}-${ref[2].padStart(2,'0')}-PH03-Q${ref[3]}`;
            button.setAttribute('aria-label', label + ' 知识点解析');
            button.dataset.partIndex=String(Number(label.match(/Q\d+\.(\d+)/)?.[1]||1)-1);
            references.append(button);
          }
        }
        card.append(references);
        cards.append(card);
        shown++;
      }
      if (cards.childElementCount) {
        const section = element('section', 'definitions-group');
        section.append(element('h3', '', group.title), cards);
        sections.push(section);
      }
    }

    count.textContent = `${shown} 个考点`;
    results.replaceChildren(...(shown ? sections : [
      element('p', 'empty-state', '没有找到匹配的考点。试试其他术语或题号。'),
    ]));
  }

  search.addEventListener('input', render);
  render();
  return content;
}
