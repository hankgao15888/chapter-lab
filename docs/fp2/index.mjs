import {chapters, notes} from './notes.mjs?v=1';
import {subparts} from './parts.mjs?v=1';
import {chart} from './charts.mjs?v=1';
import {createRevision} from '../revision-notes.mjs?v=1';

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
  prefix:'oxford-aqa-international-furthermathematics-', code:'FP2', course:'9665',
  example:'极坐标、eigenvalues、特征值', noteLabel:'考纲重点'
});
