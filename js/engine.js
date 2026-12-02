// Lesson engine: turns course content into a stream of audio "blocks".
//
// The method:
//   1. Anticipation — you hear an English cue, you say the French in the pause,
//      THEN you hear the right answer and repeat it.
//   2. Backward build-up — long phrases are learned from the end, piece by piece,
//      so the pronunciation stays natural.
//   3. Graduated interval recall — each new phrase is asked again after
//      increasingly long gaps inside the lesson (≈ seconds → minutes), then across
//      days via spaced repetition (see storage.js).
//   4. Core vocabulary in conversation — every lesson starts and ends with a short
//      dialogue built from what you learn.
//
// A block is { kind, itemId?, actions: [...] }. Actions:
//   { t: 'card', label, en, fr, note, hideFr }   update the on-screen card
//   { t: 'say', role: 'N'|'F1'|'F2', text, slow } speak a line
//   { t: 'pause', kind: 'answer'|'repeat', ms }    silence for the learner
//   { t: 'reveal' }                                 show the French text
//   { t: 'grade', itemId }                          enable got-it / missed buttons
// Blocks are plain JSON so a session can be saved and resumed.

import { itemRecord, isDue, isLearned } from './storage.js';

// In-lesson recall gaps, measured in blocks (~10–20 s each).
const RECALL_OFFSETS = [1, 3, 7, 15];
const MISS_OFFSET = 2;

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ------------------------------------------------------------- narration

const N = {
  introduce: [
    (en) => `Here’s how you say “${en}”.`,
    (en) => `Here’s how to say “${en}”.`,
    (en) => `Now, “${en}”.`,
    (en) => `Listen to how you say “${en}”.`,
    (en) => `This is how a French speaker says “${en}”.`,
  ],
  firstIntroduce: (en) => `Here’s how you say “${en}”.`,
  tryFirst: [(en) => `See if you can say “${en}”.`, (en) => `Try to say “${en}”.`, (en) => `How would you say “${en}”?`],
  repeat: ['Listen and repeat.', 'Repeat after the speaker.', 'Say it.', 'Your turn. Repeat.'],
  buildFirst: 'Let’s build it from the end, piece by piece. Repeat each part.',
  build: ['Piece by piece.', 'Repeat each part.', 'From the end.'],
  whole: ['Now the whole phrase.', 'All together.', 'The whole thing.'],
  recall: [
    (en) => `How do you say “${en}”?`,
    (en) => `Say “${en}”.`,
    (en) => `Do you remember how to say “${en}”?`,
    (en) => `And how do you say “${en}”?`,
    (en) => `Try saying “${en}”.`,
  ],
  listenDialogue: 'First, listen to this conversation.',
  dialogueReassure: 'Don’t worry if you didn’t understand it all. By the end of this lesson, you will.',
  dialogueAgain: 'Now listen to the conversation again. This time, you should understand every word.',
};

export const ROLE_OF_VOICE = (v) => (v === 2 ? 'F2' : 'F1');

function teachRole(settings) {
  return settings.teachVoice === 2 ? 'F2' : 'F1';
}

// Pause lengths scale with phrase length and the learner's "thinking time".
function answerMs(fr, settings) {
  return Math.round((2600 + fr.length * 75) * (settings.thinkTime || 1));
}
function repeatMs(fr) {
  return 1300 + fr.length * 65;
}

// ------------------------------------------------------------- blocks

function introBlock(course, lesson) {
  const actions = [
    { t: 'card', label: `Lesson ${lesson.number}`, en: lesson.title, fr: '', note: lesson.summary },
    { t: 'say', role: 'N', text: `${course.title}, lesson ${lesson.number}. ${lesson.title}` },
  ];
  if (lesson.dialogue?.length) {
    actions.push({ t: 'say', role: 'N', text: N.listenDialogue });
    actions.push(...dialogueActions(lesson, 'Conversation'));
    actions.push({ t: 'card', label: 'Conversation', en: '', fr: '', note: '' });
    actions.push({ t: 'say', role: 'N', text: N.dialogueReassure });
  }
  return { kind: 'intro', actions };
}

function dialogueActions(lesson, label) {
  const out = [];
  for (const [v, fr, en] of lesson.dialogue) {
    out.push({ t: 'card', label, en, fr, note: '', dialogue: true });
    out.push({ t: 'say', role: ROLE_OF_VOICE(v), text: fr });
    out.push({ t: 'pause', kind: 'gap', ms: 450 });
  }
  return out;
}

function teachBlock(item, ctx, settings) {
  const role = teachRole(settings);
  const actions = [];
  const card = { t: 'card', label: 'New phrase', en: item.en, fr: item.fr, note: '' };
  actions.push(card);
  if (item.try) {
    // Combination of things already known: ask first, then teach.
    actions.push({ t: 'card', ...card, label: 'Try it', hideFr: true });
    actions.push({ t: 'say', role: 'N', text: pick(N.tryFirst)(item.en) });
    actions.push({ t: 'pause', kind: 'answer', ms: answerMs(item.fr, settings) });
    actions.push({ t: 'reveal' });
    actions.push({ t: 'say', role, text: item.fr });
  } else {
    const intro = ctx.taught === 0 ? N.firstIntroduce(item.en) : pick(N.introduce)(item.en);
    actions.push({ t: 'say', role: 'N', text: intro });
    actions.push({ t: 'say', role, text: item.fr });
  }
  if (item.tip) {
    actions.push({ t: 'card', ...card, note: item.tip });
    actions.push({ t: 'say', role: 'N', text: item.tip });
  }
  const pieces = (item.build || []).filter((p) => p !== item.fr);
  if (pieces.length) {
    actions.push({ t: 'say', role: 'N', text: ctx.built === 0 ? N.buildFirst : pick(N.build) });
    for (const p of pieces) {
      actions.push({ t: 'card', ...card, label: 'Build it up', piece: p, note: item.tip || '' });
      actions.push({ t: 'say', role, text: p, slow: true });
      actions.push({ t: 'pause', kind: 'repeat', ms: repeatMs(p) });
    }
    actions.push({ t: 'card', ...card, label: 'Listen & repeat', note: item.tip || '' });
    actions.push({ t: 'say', role: 'N', text: pick(N.whole) });
    ctx.built++;
  } else {
    actions.push({ t: 'card', ...card, label: 'Listen & repeat', note: item.tip || '' });
    actions.push({ t: 'say', role: 'N', text: ctx.taught < 3 ? N.repeat[0] : pick(N.repeat) });
  }
  actions.push({ t: 'say', role, text: item.fr });
  actions.push({ t: 'pause', kind: 'repeat', ms: repeatMs(item.fr) });
  actions.push({ t: 'say', role, text: item.fr });
  actions.push({ t: 'pause', kind: 'repeat', ms: repeatMs(item.fr) });
  ctx.taught++;
  return { kind: 'teach', itemId: item.id, actions };
}

function recallBlock(item, { settings, review = false, extraRepeat = false }) {
  const role = teachRole(settings);
  const usePrompt = item.prompt && Math.random() < 0.5;
  const cue = usePrompt ? item.prompt : pick(N.recall)(item.en);
  const actions = [
    { t: 'card', label: review ? 'Review' : 'Your turn', en: usePrompt ? item.prompt : item.en, fr: item.fr, note: '', hideFr: true },
    { t: 'say', role: 'N', text: cue },
    { t: 'pause', kind: 'answer', ms: answerMs(item.fr, settings), itemId: item.id },
    { t: 'reveal' },
    { t: 'grade', itemId: item.id },
    { t: 'say', role, text: item.fr },
    { t: 'pause', kind: 'repeat', ms: repeatMs(item.fr) },
  ];
  if (extraRepeat) {
    actions.push({ t: 'say', role, text: item.fr });
    actions.push({ t: 'pause', kind: 'repeat', ms: repeatMs(item.fr) });
  }
  return { kind: 'recall', itemId: item.id, actions };
}

// ------------------------------------------------------------- session

export class Session {
  // mode: 'lesson' | 'review'
  static create(course, progressCourse, { mode, lessonNumber }) {
    const st = {
      mode,
      lessonNumber: lessonNumber || null,
      phase: 'intro',
      slot: 0,
      emitted: 0,
      teach: [],
      pending: [], // { id, due, review }
      results: {}, // id -> { ok, miss, recalls }
      newIds: [],
      reviewIds: [],
      lastId: null,
      ctx: { taught: 0, built: 0 },
      ms: 0,
      startedAt: Date.now(),
    };
    const all = course.lessons.flatMap((l) => l.items);
    if (mode === 'lesson') {
      const lesson = course.lessons[lessonNumber - 1];
      st.newIds = lesson.items.map((i) => i.id);
      st.teach = [...st.newIds];
      // Warm up with phrases from earlier lessons that are due (or the last lesson's).
      const earlier = all.filter((i) => i.lesson < lessonNumber);
      let review = earlier
        .filter((i) => isDue(progressCourse.items[i.id]))
        .sort((a, b) => progressCourse.items[a.id].due - progressCourse.items[b.id].due)
        .slice(0, 8)
        .map((i) => i.id);
      if (review.length < 4) {
        const prev = shuffle(earlier.filter((i) => i.lesson === lessonNumber - 1 && !review.includes(i.id)));
        review = review.concat(prev.slice(0, 4 - review.length).map((i) => i.id));
      }
      st.reviewIds = review;
      // A few right at the start, the rest spread through the lesson.
      review.forEach((id, k) => st.pending.push({ id, due: k < 3 ? k : 6 + (k - 3) * 9, review: true }));
    } else {
      const learned = all.filter((i) => isLearned(progressCourse.items[i.id]));
      let ids = learned.filter((i) => isDue(progressCourse.items[i.id])).map((i) => i.id);
      if (ids.length === 0) {
        // Nothing due: practise the weakest / least-recently-seen phrases.
        ids = [...learned]
          .sort((a, b) => {
            const ra = progressCourse.items[a.id];
            const rb = progressCourse.items[b.id];
            return ra.box - rb.box || (ra.last || 0) - (rb.last || 0);
          })
          .map((i) => i.id);
      }
      ids = shuffle(ids.slice(0, 25));
      st.reviewIds = ids;
      ids.forEach((id, k) => st.pending.push({ id, due: k, review: true }));
    }
    return new Session(course, st);
  }

  constructor(course, state) {
    this.course = course;
    this.st = state;
    this.items = Object.fromEntries(course.lessons.flatMap((l) => l.items.map((i) => [i.id, i])));
  }

  get lesson() {
    return this.st.lessonNumber ? this.course.lessons[this.st.lessonNumber - 1] : null;
  }

  estimateTotal() {
    const st = this.st;
    if (st.mode === 'review') return st.reviewIds.length + 2;
    return 3 + st.newIds.length * (1 + RECALL_OFFSETS.length) + st.reviewIds.length;
  }

  progress() {
    if (this.st.phase === 'done') return 1;
    return Math.min(0.99, this.st.emitted / this.estimateTotal());
  }

  result(id) {
    if (!this.st.results[id]) this.st.results[id] = { ok: 0, miss: 0, recalls: 0 };
    return this.st.results[id];
  }

  next(settings) {
    const block = this._next(settings);
    if (block) this.st.emitted++;
    return block;
  }

  _next(settings) {
    const st = this.st;
    if (st.phase === 'intro') {
      st.phase = 'main';
      if (st.mode === 'lesson') return introBlock(this.course, this.lesson);
      return {
        kind: 'intro',
        actions: [
          { t: 'card', label: 'Review', en: `${st.reviewIds.length} phrases`, fr: '', note: 'Say each answer out loud before you hear it.' },
          { t: 'say', role: 'N', text: `Review time. Let’s go over ${st.reviewIds.length} phrases you’ve learned. Answer out loud before you hear the French.` },
        ],
      };
    }

    if (st.phase === 'main') {
      const block = this._mainStep(settings);
      if (block) return block;
      st.phase = st.mode === 'lesson' && this.lesson.dialogue?.length ? 'dialogue' : 'outro';
    }

    if (st.phase === 'dialogue') {
      st.phase = 'outro';
      return {
        kind: 'dialogue',
        actions: [
          { t: 'card', label: 'Conversation', en: '', fr: '', note: '' },
          { t: 'say', role: 'N', text: N.dialogueAgain },
          ...dialogueActions(this.lesson, 'Conversation'),
        ],
      };
    }

    if (st.phase === 'outro') {
      st.phase = 'done';
      const text =
        st.mode === 'lesson'
          ? `That’s the end of lesson ${st.lessonNumber}. Well done. Come back tomorrow, and the phrases will still be there.`
          : 'That’s the end of this review. Très bien!';
      return {
        kind: 'outro',
        actions: [
          { t: 'card', label: 'Done', en: st.mode === 'lesson' ? 'Lesson complete' : 'Review complete', fr: 'Très bien !', note: '' },
          { t: 'say', role: 'N', text },
        ],
      };
    }
    return null;
  }

  _mainStep(settings) {
    const st = this.st;
    st.pending.sort((a, b) => a.due - b.due);
    const takePending = (p) => {
      st.pending.splice(st.pending.indexOf(p), 1);
      st.slot = Math.max(st.slot, p.due) + 1;
      st.lastId = p.id;
      const r = this.result(p.id);
      r.recalls++;
      const item = this.items[p.id];
      return recallBlock(item, { settings, review: p.review, extraRepeat: r.miss > 0 || (!p.review && r.recalls === 1) });
    };

    // Recalls that are due, never asking the same phrase twice in a row.
    const due = st.pending.filter((p) => p.due <= st.slot);
    const dueOther = due.find((p) => p.id !== st.lastId);
    if (dueOther) return takePending(dueOther);
    if (st.teach.length) {
      const id = st.teach.shift();
      const item = this.items[id];
      for (const off of RECALL_OFFSETS) st.pending.push({ id, due: st.slot + off, review: false });
      st.slot++;
      st.lastId = id;
      return teachBlock(item, st.ctx, settings);
    }
    if (st.pending.length) {
      // Nothing left to teach: work through the remaining recalls in order.
      return takePending(st.pending.find((p) => p.id !== st.lastId) || st.pending[0]);
    }
    return null;
  }

  // Learner feedback for a recall. ok=false schedules an extra recall soon.
  grade(id, ok) {
    const r = this.result(id);
    if (ok) {
      r.ok++;
      return;
    }
    r.miss++;
    if (!this.st.pending.some((p) => p.id === id && p.due <= this.st.slot + MISS_OFFSET)) {
      const review = this.st.reviewIds.includes(id) && !this.st.newIds.includes(id);
      this.st.pending.push({ id, due: this.st.slot + MISS_OFFSET, review });
    }
  }

  // Undo an explicit "missed" (user tapped by accident).
  ungrade(id) {
    const r = this.result(id);
    if (r.miss > 0) r.miss--;
  }

  // Apply the session's results to long-term progress.
  commit(progressCourse, scheduleItem) {
    const st = this.st;
    const now = Date.now();
    const summary = { newCount: st.newIds.length, reviewCount: st.reviewIds.length, recalls: 0, misses: 0 };
    for (const [id, r] of Object.entries(st.results)) {
      summary.recalls += r.recalls;
      summary.misses += r.miss;
    }
    for (const id of new Set([...st.newIds, ...st.reviewIds])) {
      const rec = itemRecord(progressCourse, id);
      const r = st.results[id] || { ok: 0, miss: 0, recalls: 0 };
      rec.seen++;
      rec.ok += r.recalls - r.miss > 0 ? 1 : 0;
      rec.miss += r.miss > 0 ? 1 : 0;
      if (st.newIds.includes(id) && rec.box === 0) {
        // Brand-new phrase: tomorrow if it was shaky, otherwise in two days.
        rec.box = r.miss > 1 ? 0 : 1;
        scheduleItem(rec, true, now);
      } else {
        scheduleItem(rec, r.miss === 0, now);
      }
    }
    if (st.mode === 'lesson') {
      const l = (progressCourse.lessons[st.lessonNumber] ||= { completed: 0, plays: 0 });
      l.completed = l.completed || now;
      l.lastPlayed = now;
      l.plays++;
    }
    summary.accuracy = summary.recalls ? Math.round(((summary.recalls - summary.misses) / summary.recalls) * 100) : 100;
    summary.minutes = Math.max(1, Math.round(st.ms / 60000));
    return summary;
  }
}

// Every line a lesson could possibly speak — used to pre-download ElevenLabs audio.
export function lessonLines(course, lesson, settings) {
  const role = teachRole(settings);
  const lines = [];
  const add = (role, text) => lines.push({ role, text });
  add('N', `${course.title}, lesson ${lesson.number}. ${lesson.title}`);
  add('N', N.listenDialogue);
  add('N', N.dialogueReassure);
  add('N', N.dialogueAgain);
  add('N', N.buildFirst);
  N.build.forEach((t) => add('N', t));
  N.whole.forEach((t) => add('N', t));
  N.repeat.forEach((t) => add('N', t));
  add('N', `That’s the end of lesson ${lesson.number}. Well done. Come back tomorrow, and the phrases will still be there.`);
  for (const [v, fr] of lesson.dialogue || []) add(ROLE_OF_VOICE(v), fr);
  for (const item of lesson.items) {
    add(role, item.fr);
    (item.build || []).forEach((p) => add(role, p));
    if (item.tip) add('N', item.tip);
    if (item.prompt) add('N', item.prompt);
    N.introduce.forEach((f) => add('N', f(item.en)));
    N.tryFirst.forEach((f) => add('N', f(item.en)));
    N.recall.forEach((f) => add('N', f(item.en)));
  }
  const seen = new Set();
  return lines.filter((l) => {
    const k = `${l.role}|${l.text}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
