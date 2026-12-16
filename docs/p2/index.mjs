import {chapters, notes} from './notes.mjs?v=1';
import {subparts} from './parts.mjs?v=1';
import {chart} from './charts.mjs?v=1';
import {createRevision} from '../revision-notes.mjs?v=2';

const questions = {};
for (const [session, paper] of Object.entries(subparts)) {
  questions[session] = {};
  for (const [number, parts] of Object.entries(paper)) {
    const overview = parts.map(([, approach,,, suffix]) => suffix + ' ' + approach).join('　');
    questions[session][number] = [[], overview.trim()];
  }
}

export const {index, related, mountNotes, partContent, explain} = createRevision({
  chapters, notes, questions, chart, subparts,
  prefix:'oxford-aqa-international-mathematics-', code:'P2', displayCode:'MA03 · P2', course:'9660 · MA03',
  example:'反函数、分部积分、vectors', noteLabel:'考纲重点'
});
