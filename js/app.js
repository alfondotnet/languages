import { course, itemsById } from './courses/en-fr.js';
import {
  loadSettings, saveSettings, loadProgress, saveProgress, courseState, scheduleItem,
  isLearned, isDue, touchStreak, currentStreak, exportData, importData, resetProgress,
} from './storage.js';
import { Speaker, ElevenLabsTTS, micSupported } from './audio.js';
import { Session, lessonLines } from './engine.js';
import { Player } from './player.js';

course.itemsById = itemsById;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let settings = loadSettings();
let progress = loadProgress();
const cs = () => courseState(progress, course.id);

const speaker = new Speaker(() => settings, (msg) => toast(msg, 5000));

// ================================================================ toast

let toastTimer;
function toast(msg, ms = 2500) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// ================================================================ views

let currentView = 'home';
function show(view) {
  currentView = view;
  for (const v of $$('.view')) v.hidden = v.id !== `view-${view}`;
  for (const b of $$('#tabs button')) b.classList.toggle('active', b.dataset.view === view);
  document.body.classList.toggle('playing', view === 'player' || view === 'summary');
  if (view === 'home') renderHome();
  if (view === 'phrases') renderPhrases();
  if (view === 'settings') renderSettings();
  window.scrollTo(0, 0);
}

$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-view]');
  if (b) show(b.dataset.view);
});

// ================================================================ home

function nextLessonNumber() {
  const done = cs().lessons;
  const first = course.lessons.find((l) => !done[l.number]?.completed);
  return first ? first.number : course.lessons.length;
}

function counts() {
  const items = cs().items;
  const all = Object.keys(itemsById);
  return {
    learned: all.filter((id) => isLearned(items[id])).length,
    due: all.filter((id) => isDue(items[id])).length,
    lessons: course.lessons.filter((l) => cs().lessons[l.number]?.completed).length,
  };
}

function renderHome() {
  const c = counts();
  $('#course-flag').textContent = course.flag;
  $('#streak b').textContent = currentStreak(progress);
  $('#stat-learned').textContent = c.learned;
  $('#stat-lessons').textContent = `${c.lessons}/${course.lessons.length}`;
  $('#stat-minutes').textContent = Math.round((progress.stats.ms || 0) / 60000);

  const saved = cs().session;
  const label = $('#continue-label');
  const title = $('#continue-title');
  const sub = $('#continue-sub');
  const bar = $('#continue-bar');
  if (saved) {
    const s = new Session(course, saved.state);
    label.textContent = 'Resume';
    title.textContent = s.st.mode === 'review' ? 'Review session' : `Lesson ${s.st.lessonNumber}`;
    sub.textContent = s.lesson ? s.lesson.title : `${s.st.reviewIds.length} phrases`;
    bar.style.width = `${Math.round(s.progress() * 100)}%`;
  } else {
    const n = nextLessonNumber();
    const lesson = course.lessons[n - 1];
    const allDone = c.lessons === course.lessons.length;
    label.textContent = allDone ? 'All lessons done — repeat' : n === 1 && !c.lessons ? 'Start here' : 'Next lesson';
    title.textContent = `Lesson ${n}`;
    sub.textContent = lesson.title;
    bar.style.width = '0%';
  }

  const rb = $('#btn-review');
  rb.disabled = c.learned === 0;
  rb.classList.toggle('has-due', c.due > 0);
  $('#review-sub').textContent = c.learned === 0 ? 'Finish a lesson first' : c.due ? `${c.due} due today` : 'Practise anyway';

  const current = saved?.state.mode === 'lesson' ? saved.state.lessonNumber : saved ? null : nextLessonNumber();
  $('#lesson-list').innerHTML = course.lessons
    .map((l) => {
      const rec = cs().lessons[l.number];
      const cls = [rec?.completed ? 'done' : '', l.number === current ? 'current' : ''].join(' ');
      const tag = saved?.state.lessonNumber === l.number ? 'in progress' : rec?.plays ? (rec.plays > 1 ? `×${rec.plays}` : '✓') : `${l.items.length} phrases`;
      return `<li><button class="${cls}" data-lesson="${l.number}">
        <span class="num">${rec?.completed ? '✓' : l.number}</span>
        <span class="meta"><span class="t">${esc(l.title)}</span><span class="s">${esc(l.summary)}</span></span>
        <span class="tag">${tag}</span></button></li>`;
    })
    .join('');
}

$('#btn-continue').addEventListener('click', () => {
  const saved = cs().session;
  if (saved) return resumeSession(saved);
  startLesson(nextLessonNumber());
});

$('#btn-review').addEventListener('click', () => {
  if (cs().session && !confirm('You have a session in progress. Start a review instead?')) return;
  startSession(Session.create(course, cs(), { mode: 'review' }));
});

$('#lesson-list').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-lesson]');
  if (!b) return;
  const n = +b.dataset.lesson;
  const saved = cs().session;
  if (saved?.state.mode === 'lesson' && saved.state.lessonNumber === n) return resumeSession(saved);
  if (saved && !confirm('You have a session in progress. Start this lesson instead?')) return;
  startLesson(n);
});

// ================================================================ session / player

let session = null;
let block = null;
let grade = { itemId: null, state: null }; // state: null (assumed ok) | 'ok' | 'miss'

const ui = {
  card(a) {
    const card = $('#card');
    const mode = settings.textMode;
    card.classList.toggle('audio-only', mode === 'audio');
    card.classList.toggle('dialogue', !!a.dialogue);
    $('#card-label').textContent = a.label || '';
    $('#card-en').textContent = a.en || '';
    const fr = $('#card-fr');
    fr.textContent = a.fr || '';
    fr.classList.toggle('gone', !a.fr);
    fr.classList.toggle('hidden', !!a.hideFr && mode !== 'full');
    $('#card-piece').textContent = a.piece || '';
    $('#card-note').textContent = mode === 'audio' ? '' : a.note || '';
  },
  reveal() {
    $('#card-fr').classList.remove('hidden');
  },
  grade(itemId) {
    if (grade.itemId !== itemId) grade = { itemId, state: null };
    $('#grade').hidden = false;
    renderGrade();
  },
  speaking(role) {
    const el = $('#speaking');
    el.classList.toggle('on', !!role);
    el.classList.toggle('fr', !!role && role !== 'N');
  },
  countdown(ms, kind) {
    const cue = $('#cue');
    cue.className = `cue on ${kind}`;
    $('#cue-text').textContent = kind === 'answer' ? 'Say it in French… (tap to skip)' : 'Repeat';
    const ring = $('#ring-fg');
    ring.style.transition = 'none';
    ring.style.strokeDashoffset = '0';
    ring.getBoundingClientRect();
    ring.style.transition = `stroke-dashoffset ${ms}ms linear`;
    ring.style.strokeDashoffset = '119.4';
  },
  stopCountdown() {
    $('#cue').classList.remove('on');
  },
  mic(state, text) {
    const el = $('#mic-result');
    el.className = `mic-result ${state || ''}`;
    el.textContent =
      state === 'listening' ? '🎙️ Listening…'
      : state === 'ok' ? `✓ Heard: “${text}”`
      : state === 'miss' ? `✗ Heard: “${text}”`
      : state === 'none' ? '🎙️ Didn’t catch that'
      : '';
  },
};

const player = new Player({
  speaker,
  getSettings: () => settings,
  course,
  ui,
  onBlockDone: (b, ms) => advance(ms),
  onGrade: (itemId, ok) => setGrade(itemId, ok ? 'ok' : 'miss', true),
});

function renderGrade() {
  $('#btn-ok').classList.toggle('sel', grade.state === 'ok');
  $('#btn-miss').classList.toggle('sel', grade.state === 'miss');
}

function setGrade(itemId, state, fromMic = false) {
  if (!session || grade.itemId !== itemId) return;
  if (grade.state === state) return;
  if (fromMic && grade.state) return; // the learner's own tap wins
  if (state === 'miss') session.grade(itemId, false);
  else {
    if (grade.state === 'miss') session.ungrade(itemId);
    session.grade(itemId, true);
  }
  grade.state = state;
  renderGrade();
  persistSession();
}

$('#btn-ok').addEventListener('click', () => setGrade(grade.itemId, 'ok'));
$('#btn-miss').addEventListener('click', () => setGrade(grade.itemId, 'miss'));

function persistSession() {
  if (!session) return;
  cs().session = { state: session.st, block };
  saveProgress(progress);
}

function startLesson(n) {
  startSession(Session.create(course, cs(), { mode: 'lesson', lessonNumber: n }));
}

function resumeSession(saved) {
  const s = new Session(course, saved.state);
  startSession(s, saved.block);
}

function startSession(s, resumeBlock = null) {
  speaker.unlock(); // we're inside a tap: allow audio on iOS
  session = s;
  $('#player-title').textContent = s.st.mode === 'review' ? 'Review' : `Lesson ${s.st.lessonNumber} · ${s.lesson.title}`;
  show('player');
  setPlayingUI(true);
  wakeLock(true);
  mediaSession(s);
  playBlock(resumeBlock || s.next(settings));
}

function playBlock(b) {
  block = b;
  grade = { itemId: null, state: null };
  $('#grade').hidden = true;
  ui.mic(null);
  ui.speaking(null);
  ui.stopCountdown();
  $('#player-progress').style.width = `${Math.round(session.progress() * 100)}%`;
  persistSession();
  player.load(b);
  player.play(0);
  setPlayingUI(true);
}

function advance(ms = 0) {
  session.st.ms += ms;
  progress.stats.ms = (progress.stats.ms || 0) + ms;
  touchStreak(progress);
  const next = session.next(settings);
  if (next) playBlock(next);
  else finish();
}

function finish() {
  const summary = session.commit(cs(), scheduleItem);
  const mode = session.st.mode;
  const n = session.st.lessonNumber;
  cs().session = null;
  saveProgress(progress);
  session = null;
  block = null;
  wakeLock(false);

  $('#sum-title').textContent = mode === 'lesson' ? `Lesson ${n} complete` : 'Review complete';
  $('#sum-new').textContent = mode === 'lesson' ? summary.newCount : summary.reviewCount;
  $('#sum-new').nextElementSibling.textContent = mode === 'lesson' ? 'new phrases' : 'reviewed';
  $('#sum-acc').textContent = `${summary.accuracy}%`;
  $('#sum-min').textContent = summary.minutes;
  $('#sum-msg').textContent =
    summary.accuracy >= 80
      ? 'Excellent. Your phrases are scheduled for review — come back tomorrow.'
      : 'That one was tough. Consider repeating this lesson tomorrow before moving on — it works.';
  const nextBtn = $('#btn-sum-next');
  const hasNext = mode === 'lesson' && n < course.lessons.length;
  nextBtn.hidden = !hasNext;
  nextBtn.onclick = () => startLesson(n + 1);
  show('summary');
}

$('#btn-sum-home').addEventListener('click', () => show('home'));

function setPlayingUI(playing) {
  const b = $('#btn-play');
  b.textContent = playing ? '❚❚' : '▶';
  b.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}

function togglePlay() {
  if (!block) return;
  if (player.playing) {
    player.pause();
    ui.speaking(null);
    setPlayingUI(false);
    wakeLock(false);
  } else {
    speaker.unlock();
    player.resume();
    setPlayingUI(true);
    wakeLock(true);
  }
}

$('#btn-play').addEventListener('click', togglePlay);
$('#btn-replay').addEventListener('click', () => {
  if (!block) return;
  player.replay();
  setPlayingUI(true);
});
$('#btn-skip').addEventListener('click', () => {
  if (!block) return;
  player.stop();
  advance(0);
});
$('#cue').addEventListener('click', () => player.skipPause());
$('#card').addEventListener('click', () => {
  if (!player.playing && block) togglePlay();
  else ui.reveal();
});

$('#btn-exit').addEventListener('click', () => {
  player.stop();
  persistSession();
  session = null;
  block = null;
  wakeLock(false);
  show('home');
});

$('#btn-text').addEventListener('click', () => {
  const order = ['reveal', 'full', 'audio'];
  settings.textMode = order[(order.indexOf(settings.textMode) + 1) % order.length];
  saveSettings(settings);
  const names = { reveal: 'French shown after you answer', full: 'All text shown', audio: 'Audio only' };
  toast(names[settings.textMode]);
  if (block) {
    // Re-apply the latest card with the new mode.
    const last = block.actions.slice(0, player.index + 1).filter((a) => a.t === 'card').pop();
    if (last) ui.card(last);
  }
});

document.addEventListener('keydown', (e) => {
  if (currentView !== 'player' || e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'ArrowRight') $('#btn-skip').click();
  else if (e.key === 'ArrowLeft') $('#btn-replay').click();
  else if (e.key === 'Enter') player.skipPause();
});

// Keep the screen awake during a lesson.
let lock = null;
async function wakeLock(on) {
  try {
    if (on && !lock && 'wakeLock' in navigator) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => (lock = null));
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && player.playing) wakeLock(true);
});

function mediaSession(s) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: s.lesson ? `Lesson ${s.lesson.number}: ${s.lesson.title}` : 'Review',
    artist: `Écoute · ${course.title}`,
    artwork: [{ src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }],
  });
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch {} };
  h('play', () => { if (!player.playing) togglePlay(); });
  h('pause', () => { if (player.playing) togglePlay(); });
  h('nexttrack', () => $('#btn-skip').click());
  h('previoustrack', () => $('#btn-replay').click());
}

// Save progress if the tab is closed mid-lesson.
window.addEventListener('pagehide', () => persistSession());

// ================================================================ phrasebook

function renderPhrases() {
  const q = $('#phrase-search').value.trim().toLowerCase();
  const items = cs().items;
  const html = course.lessons
    .map((l) => {
      const list = l.items.filter((i) => !q || i.en.toLowerCase().includes(q) || i.fr.toLowerCase().includes(q));
      if (!list.length) return '';
      const unlocked = cs().lessons[l.number]?.completed || l.items.some((i) => items[i.id]);
      return `<div class="phrase-group"><h3>Lesson ${l.number} · ${esc(l.title)}</h3>${list
        .map((i) => {
          const box = Math.min(items[i.id]?.box || 0, 5);
          const dots = Array.from({ length: 5 }, (_, k) => `<i class="${k < box ? 'on' : ''}"></i>`).join('');
          return `<button class="phrase ${unlocked ? '' : 'locked'}" data-fr="${esc(i.fr)}">
            <span class="play">▶</span>
            <span class="meta"><span class="fr">${esc(i.fr)}</span><span class="en">${esc(i.en)}</span></span>
            <span class="dots" title="Memory strength">${dots}</span></button>`;
        })
        .join('')}</div>`;
    })
    .join('');
  $('#phrase-list').innerHTML = html || '<p class="empty">No matches.</p>';
}

$('#phrase-search').addEventListener('input', renderPhrases);
$('#phrase-list').addEventListener('click', (e) => {
  const b = e.target.closest('.phrase');
  if (!b) return;
  speaker.unlock();
  speaker.speak(b.dataset.fr, settings.teachVoice === 2 ? 'F2' : 'F1', settings.rateF);
});

// ================================================================ settings

const form = $('#settings-form');

function voiceOptions(prefix, selected) {
  const voices = speaker.browser.voicesFor(prefix);
  const opts = [`<option value="">Automatic</option>`].concat(
    voices.map((v) => `<option value="${esc(v.name)}" ${v.name === selected ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)
  );
  if (!voices.length) opts.push('<option disabled>No voices found for this language</option>');
  return opts.join('');
}

const DEFAULT_EL_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', desc: 'default narrator' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni', desc: 'default French voice 1' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', desc: 'default French voice 2' },
];

function elVoiceList() {
  try {
    const v = JSON.parse(localStorage.getItem('ecoute.elVoices') || 'null');
    if (Array.isArray(v) && v.length) return v;
  } catch {}
  return DEFAULT_EL_VOICES;
}

function elOptions(selected) {
  const list = elVoiceList();
  const opts = list.map(
    (v) => `<option value="${esc(v.id)}" ${v.id === selected ? 'selected' : ''}>${esc(v.name)}${v.desc ? ` — ${esc(v.desc)}` : ''}</option>`
  );
  if (selected && !list.some((v) => v.id === selected)) opts.unshift(`<option value="${esc(selected)}" selected>${esc(selected)}</option>`);
  opts.push('<option value="__custom">Other voice ID…</option>');
  return opts.join('');
}

function renderSettings() {
  for (const sel of $$('select[data-voices]', form)) sel.innerHTML = voiceOptions(sel.dataset.voices, settings[sel.name]);
  for (const sel of $$('select[data-el-voices]', form)) sel.innerHTML = elOptions(settings[sel.name]);
  for (const el of form.elements) {
    if (!el.name || !(el.name in settings)) continue;
    if (el.type === 'checkbox') el.checked = !!settings[el.name];
    else el.value = settings[el.name];
  }
  for (const v of $$('.val', form)) v.textContent = `${Number(settings[v.dataset.for]).toFixed(2).replace(/\.?0+$/, '')}×`;
  for (const d of $$('[data-engine]', form)) d.hidden = d.dataset.engine !== settings.engine;
  const mic = form.elements.micCheck;
  mic.disabled = !micSupported;
  $('#mic-support').textContent = micSupported ? '(experimental — works best in Chrome)' : '(not supported in this browser)';
  $('#pregen-lesson').innerHTML = course.lessons.map((l) => `<option value="${l.number}">Lesson ${l.number}: ${esc(l.title)}</option>`).join('');
}

form.addEventListener('change', (e) => {
  const el = e.target;
  if (!el.name || !(el.name in settings)) return;
  let value;
  if (el.type === 'checkbox') value = el.checked;
  else if (el.type === 'range') value = parseFloat(el.value);
  else if (el.name === 'teachVoice') value = parseInt(el.value, 10);
  else value = el.value.trim();
  if (value === '__custom') {
    const id = prompt('ElevenLabs voice ID:');
    if (!id) return renderSettings();
    value = id.trim();
  }
  settings[el.name] = value;
  saveSettings(settings);
  renderSettings();
});
form.addEventListener('input', (e) => {
  const el = e.target;
  if (el.type === 'range') {
    const v = $(`.val[data-for="${el.name}"]`, form);
    if (v) v.textContent = `${Number(el.value).toFixed(2).replace(/\.?0+$/, '')}×`;
  }
});

if (speaker.browser.supported) {
  speechSynthesis.addEventListener?.('voiceschanged', () => currentView === 'settings' && renderSettings());
}

$('#btn-test-voice').addEventListener('click', async () => {
  speaker.unlock();
  await speaker.speak('Hello! I’m your narrator.', 'N', settings.rateN);
  await speaker.speak('Bonjour ! Je suis la voix numéro un.', 'F1', settings.rateF);
  await speaker.speak('Et moi, je suis la voix numéro deux.', 'F2', settings.rateF);
});

$('#btn-el-voices').addEventListener('click', async () => {
  try {
    const voices = await ElevenLabsTTS.listVoices(settings);
    localStorage.setItem('ecoute.elVoices', JSON.stringify(voices));
    renderSettings();
    toast(`Loaded ${voices.length} voices`);
  } catch (e) {
    toast(`Couldn’t load voices: ${e.message}`, 4000);
  }
});

$('#btn-el-clear').addEventListener('click', async () => {
  if (!confirm('Delete all cached ElevenLabs audio from this browser?')) return;
  await ElevenLabsTTS.clearCache();
  toast('Audio cache cleared');
});

$('#btn-pregen').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const lesson = course.lessons[+$('#pregen-lesson').value - 1];
  const status = $('#pregen-status');
  btn.disabled = true;
  try {
    const lines = lessonLines(course, lesson, settings);
    const n = await speaker.pregenerate(lines, (d, t) => (status.textContent = `${d}/${t}`));
    status.textContent = `✓ ${n} lines ready`;
  } catch (err) {
    status.textContent = `Failed: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});

$('#btn-export').addEventListener('click', () => {
  const blob = new Blob([exportData()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ecoute-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$('#file-import').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    importData(await file.text());
    progress = loadProgress();
    settings = loadSettings();
    toast('Backup restored');
    renderSettings();
  } catch (err) {
    toast(`Import failed: ${err.message}`, 4000);
  }
  e.target.value = '';
});

$('#btn-reset').addEventListener('click', () => {
  if (!confirm('Erase all your progress in this browser? This cannot be undone.')) return;
  resetProgress();
  progress = loadProgress();
  toast('Progress reset');
  show('home');
});

// ================================================================ boot

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

show('home');
