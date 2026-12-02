// Everything lives in the browser: settings + progress in localStorage,
// generated ElevenLabs audio in the Cache Storage API (see audio.js).

const SETTINGS_KEY = 'ecoute.settings.v1';
const PROGRESS_KEY = 'ecoute.progress.v1';

export const DEFAULT_SETTINGS = {
  // Voices
  engine: 'browser', // 'browser' | 'elevenlabs'
  browserVoiceN: '', // narrator (English) voice name
  browserVoiceF1: '', // French voice 1 (male)
  browserVoiceF2: '', // French voice 2 (female)
  teachVoice: 1, // which French voice teaches (1 or 2)
  elKey: '',
  elBaseUrl: 'https://api.elevenlabs.io',
  elModel: 'eleven_multilingual_v2',
  elVoiceN: '21m00Tcm4TlvDq8ikWAM',
  elVoiceF1: 'ErXwobaYiN019PkySvjV',
  elVoiceF2: 'EXAVITQu4vr4xnSDxMaL',
  elScope: 'target', // 'target' (French only, narrator stays browser) | 'all'
  // Learning
  rateN: 1.0,
  rateF: 0.95,
  thinkTime: 1.0, // multiplier on the answer pause
  textMode: 'reveal', // 'full' | 'reveal' | 'audio'
  micCheck: false,
};

export function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

function emptyProgress() {
  return {
    version: 1,
    courses: {},
    streak: { last: null, count: 0, best: 0 },
    stats: { ms: 0 },
  };
}

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    return p && p.version === 1 ? { ...emptyProgress(), ...p } : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch (e) {
    console.warn('Could not save progress', e);
  }
}

export function courseState(p, courseId) {
  if (!p.courses[courseId]) p.courses[courseId] = { items: {}, lessons: {}, session: null };
  return p.courses[courseId];
}

// --- Spaced repetition (Leitner-style boxes on top of in-lesson graduated recall) ---

const DAY = 24 * 60 * 60 * 1000;
export const BOX_DAYS = [0, 1, 2, 4, 7, 15, 30, 60, 120];

export function itemRecord(cs, id) {
  if (!cs.items[id]) cs.items[id] = { box: 0, due: 0, seen: 0, ok: 0, miss: 0 };
  return cs.items[id];
}

export function scheduleItem(rec, correct, now = Date.now()) {
  if (correct) rec.box = Math.min(rec.box + 1, BOX_DAYS.length - 1);
  else rec.box = 1;
  rec.due = startOfDay(now) + BOX_DAYS[rec.box] * DAY;
  rec.last = now;
}

export function isLearned(rec) {
  return rec && rec.box > 0;
}

export function isDue(rec, now = Date.now()) {
  return isLearned(rec) && rec.due <= now;
}

function startOfDay(t) {
  const d = new Date(t);
  d.setHours(4, 0, 0, 0); // a "day" rolls over at 4am, so late-night study counts
  if (d.getTime() > t) d.setDate(d.getDate() - 1);
  return d.getTime();
}

// --- Streak ---

export function dayKey(t = Date.now()) {
  const d = new Date(startOfDay(t));
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function touchStreak(p) {
  const today = dayKey();
  if (p.streak.last === today) return;
  const yesterday = dayKey(Date.now() - DAY);
  p.streak.count = p.streak.last === yesterday ? p.streak.count + 1 : 1;
  p.streak.best = Math.max(p.streak.best || 0, p.streak.count);
  p.streak.last = today;
}

export function currentStreak(p) {
  const s = p.streak;
  return s.last === dayKey() || s.last === dayKey(Date.now() - DAY) ? s.count : 0;
}

// --- Backup ---

export function exportData() {
  return JSON.stringify(
    { app: 'ecoute', exported: new Date().toISOString(), progress: loadProgress(), settings: { ...loadSettings(), elKey: '' } },
    null,
    2
  );
}

export function importData(text) {
  const data = JSON.parse(text);
  if (data.app !== 'ecoute' || !data.progress || data.progress.version !== 1) throw new Error('Not an Écoute backup file');
  saveProgress(data.progress);
  if (data.settings) {
    const current = loadSettings();
    saveSettings({ ...current, ...data.settings, elKey: current.elKey });
  }
}

export function resetProgress() {
  localStorage.removeItem(PROGRESS_KEY);
}
