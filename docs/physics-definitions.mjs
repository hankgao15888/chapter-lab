import {physicsP1} from './physics-definitions/p1.mjs?v=1';

const papers = [physicsP1];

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

  const toolbar = element('div', 'definitions-toolbar');
  const paperLabel = element('label', '', '试卷');
  const paperSelect = element('select');
  for (const paper of papers) {
    const option = element('option', '', paper.label);
    option.value = paper.id;
    paperSelect.append(option);
  }
  paperLabel.append(paperSelect);

  const searchLabel = element('label', 'definitions-search', '搜索定义');
  const search = element('input');
  search.type = 'search';
  search.placeholder = '术语、关键词或题号';
  searchLabel.append(search);
  toolbar.append(paperLabel, searchLabel);

  const heading = element('div', 'definitions-paper-heading');
  const course = element('p', 'eyebrow');
  const title = element('h3');
  heading.append(course, title);

  const count = element('p', 'definitions-count');
  count.setAttribute('role', 'status');
  const results = element('div');
  host.replaceChildren(toolbar, heading, count, results);

  function render() {
    const paper = papers.find(({id}) => id === paperSelect.value) ?? papers[0];
    course.textContent = paper.course;
    title.textContent = `${paper.label} · ${paper.title}`;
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
        const term = element('h5', '', entry.term);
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
        }
        card.append(references);
        cards.append(card);
        shown++;
      }
      if (cards.childElementCount) {
        const section = element('section', 'definitions-group');
        section.append(element('h4', '', group.title), cards);
        sections.push(section);
      }
    }

    count.textContent = `${shown} 个考点`;
    results.replaceChildren(...(shown ? sections : [
      element('p', 'empty-state', '没有找到匹配的考点。试试其他术语或题号。'),
    ]));
  }

  paperSelect.addEventListener('change', () => {
    search.value = '';
    render();
  });
  search.addEventListener('input', render);
  render();
}
