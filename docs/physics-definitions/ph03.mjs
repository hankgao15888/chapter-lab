import {chapters, notes} from './ph03-notes.mjs?v=2';
import {questions} from './ph03-questions.mjs?v=1';
import {chart} from './ph03-charts.mjs?v=1';
import {subparts} from './ph03-parts.mjs?v=1';
import {singleFormulae} from './ph03-single.mjs?v=1';

import {createRevision} from '../revision-notes.mjs?v=1';

export const {index, related, mountNotes, partContent, explain} = createRevision({
  chapters, notes, questions, chart, subparts, singleFormulae,
  prefix:'oxford-aqa-international-physics-', code:'PH03', course:'9630',
  example:'电势、SHM', noteLabel:'真题补充笔记'
});
