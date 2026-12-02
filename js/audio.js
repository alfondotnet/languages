// Speech output. Two interchangeable engines:
//   - BrowserTTS: the Web Speech API (free, works offline, quality varies by device)
//   - ElevenLabsTTS: natural voices via the ElevenLabs API, cached in Cache Storage
//     so each line is only paid for once.
//
// Voice roles: 'N' = English narrator, 'F1' = French voice 1, 'F2' = French voice 2.

const LANG = { N: 'en-US', F1: 'fr-FR', F2: 'fr-FR' };

// ---------------------------------------------------------------- Browser

export class BrowserTTS {
  constructor() {
    this.supported = 'speechSynthesis' in window;
    this.voices = [];
    this._resolve = null;
    if (this.supported) {
      const load = () => (this.voices = speechSynthesis.getVoices());
      load();
      speechSynthesis.addEventListener?.('voiceschanged', load);
    }
  }

  voicesFor(langPrefix) {
    return this.voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(langPrefix));
  }

  pick(role, settings) {
    const wanted = settings[`browserVoice${role}`];
    const prefix = LANG[role].slice(0, 2);
    const list = this.voicesFor(prefix);
    if (wanted) {
      const v = list.find((x) => x.name === wanted);
      if (v) return v;
    }
    const exact = list.filter((v) => v.lang.replace('_', '-') === LANG[role]);
    const pool = exact.length ? exact : list;
    // Prefer higher-quality voices when the platform exposes them.
    const good = pool.find((v) => /premium|enhanced|natural|neural|google/i.test(v.name));
    if (role === 'F2' && pool.length > 1 && !settings.browserVoiceF2) {
      // Try to make voice 2 different from voice 1.
      const v1 = this.pick('F1', settings);
      return pool.find((v) => v !== v1) || pool[0];
    }
    return good || pool[0] || null;
  }

  speak(text, role, { rate = 1, settings }) {
    if (!this.supported) return Promise.resolve();
    this.cancel();
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      const voice = this.pick(role, settings);
      u.lang = voice?.lang || LANG[role];
      if (voice) u.voice = voice;
      u.rate = rate;
      // If both French roles end up on the same voice, shift the pitch so the
      // two speakers in a dialogue still sound different.
      if (role === 'F2' && voice && voice === this.pick('F1', settings)) u.pitch = 1.25;
      if (role === 'F1' && voice && voice === this.pick('F2', settings)) u.pitch = 0.85;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this._resolve = null;
        resolve();
      };
      // Some browsers occasionally never fire `end`; don't hang forever.
      const timer = setTimeout(finish, 4000 + (text.length * 140) / rate);
      u.onend = finish;
      u.onerror = finish;
      this._utterance = u; // keep a reference (Chrome GC bug drops events otherwise)
      this._resolve = finish;
      speechSynthesis.speak(u);
    });
  }

  cancel() {
    if (!this.supported) return;
    const r = this._resolve;
    this._resolve = null;
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    r?.();
  }
}

// ---------------------------------------------------------------- ElevenLabs

const CACHE_NAME = 'ecoute-tts-v1';
const memoryCache = new Map();

export class ElevenLabsTTS {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this._resolve = null;
    this._urls = new Map();
  }

  voiceId(role, settings) {
    return settings[`elVoice${role}`];
  }

  cacheKey(text, role, settings) {
    const v = this.voiceId(role, settings);
    return `https://ecoute.local/tts/${settings.elModel}/${v}/${encodeURIComponent(text)}`;
  }

  async getBlob(text, role, settings) {
    const key = this.cacheKey(text, role, settings);
    if (memoryCache.has(key)) return memoryCache.get(key);
    let cache = null;
    try {
      cache = 'caches' in window ? await caches.open(CACHE_NAME) : null;
    } catch {
      cache = null;
    }
    const hit = cache && (await cache.match(key));
    if (hit) {
      const blob = await hit.blob();
      memoryCache.set(key, blob);
      return blob;
    }
    const blob = await this.fetchSpeech(text, role, settings);
    memoryCache.set(key, blob);
    if (cache) await cache.put(key, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
    return blob;
  }

  async isCached(text, role, settings) {
    const key = this.cacheKey(text, role, settings);
    if (memoryCache.has(key)) return true;
    if (!('caches' in window)) return false;
    const cache = await caches.open(CACHE_NAME);
    return !!(await cache.match(key));
  }

  async fetchSpeech(text, role, settings) {
    const base = (settings.elBaseUrl || 'https://api.elevenlabs.io').replace(/\/$/, '');
    const body = {
      text,
      model_id: settings.elModel,
      voice_settings: { stability: 0.55, similarity_boost: 0.75 },
    };
    // Newer models accept an explicit language, which helps with very short words.
    if (/v2_5|v3/.test(settings.elModel)) body.language_code = LANG[role].slice(0, 2);
    const headers = { 'Content-Type': 'application/json', Accept: 'audio/mpeg' };
    if (settings.elKey) headers['xi-api-key'] = settings.elKey;
    const res = await fetch(
      `${base}/v1/text-to-speech/${encodeURIComponent(this.voiceId(role, settings))}?output_format=mp3_44100_128`,
      { method: 'POST', headers, body: JSON.stringify(body) }
    );
    if (!res.ok) {
      let msg = `${res.status}`;
      try {
        const j = await res.json();
        msg += ` ${j.detail?.message || j.detail?.status || JSON.stringify(j.detail || j)}`;
      } catch {}
      throw new Error(`ElevenLabs error ${msg}`);
    }
    return res.blob();
  }

  async speak(text, role, { rate = 1, settings }) {
    this.cancel();
    const gen = this._gen;
    const blob = await this.getBlob(text, role, settings);
    if (gen !== this._gen) return; // cancelled while downloading
    let url = this._urls.get(blob);
    if (!url) {
      url = URL.createObjectURL(blob);
      this._urls.set(blob, url);
    }
    return new Promise((resolve, reject) => {
      const a = this.audio;
      const finish = () => {
        a.onended = a.onerror = null;
        this._resolve = null;
        resolve();
      };
      this._resolve = finish;
      a.onended = finish;
      a.onerror = () => {
        a.onended = a.onerror = null;
        this._resolve = null;
        reject(new Error('Audio playback failed'));
      };
      a.src = url;
      a.playbackRate = rate;
      a.preservesPitch = true;
      a.play().catch((e) => {
        a.onended = a.onerror = null;
        this._resolve = null;
        reject(e);
      });
    });
  }

  cancel() {
    this._gen = (this._gen || 0) + 1;
    const r = this._resolve;
    this._resolve = null;
    if (!this.audio.paused) this.audio.pause();
    r?.();
  }

  // iOS only lets an <audio> element play after a user gesture: prime it once.
  unlock() {
    const a = this.audio;
    a.src =
      'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
    a.play().catch(() => {});
  }

  static async listVoices(settings) {
    const base = (settings.elBaseUrl || 'https://api.elevenlabs.io').replace(/\/$/, '');
    const headers = settings.elKey ? { 'xi-api-key': settings.elKey } : {};
    const res = await fetch(`${base}/v1/voices`, { headers });
    if (!res.ok) throw new Error(`ElevenLabs error ${res.status}`);
    const j = await res.json();
    return (j.voices || []).map((v) => ({
      id: v.voice_id,
      name: v.name,
      desc: [v.labels?.gender, v.labels?.accent, v.labels?.age].filter(Boolean).join(', '),
    }));
  }

  static async clearCache() {
    memoryCache.clear();
    if ('caches' in window) await caches.delete(CACHE_NAME);
  }
}

// ---------------------------------------------------------------- Speaker

// Routes each line to the right engine, falling back to the browser voice if
// ElevenLabs fails (no key, offline, quota…).
export class Speaker {
  constructor(getSettings, onWarning) {
    this.getSettings = getSettings;
    this.onWarning = onWarning;
    this.browser = new BrowserTTS();
    this.eleven = new ElevenLabsTTS();
    this._warned = false;
  }

  usesEleven(role, s = this.getSettings()) {
    return s.engine === 'elevenlabs' && (s.elScope === 'all' || role !== 'N');
  }

  async speak(text, role, rate = 1) {
    const settings = this.getSettings();
    if (this.usesEleven(role, settings)) {
      try {
        return await this.eleven.speak(text, role, { rate, settings });
      } catch (e) {
        if (e.name === 'AbortError') return;
        if (!this._warned) {
          this._warned = true;
          this.onWarning?.(`${e.message}. Using the browser voice instead.`);
        }
      }
    }
    return this.browser.speak(text, role, { rate, settings });
  }

  cancel() {
    this.browser.cancel();
    this.eleven.cancel();
  }

  unlock() {
    this.eleven.unlock();
    if (this.browser.supported) {
      // Speaking an empty utterance inside a tap unlocks speech on iOS Safari.
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  }

  // Download (and cache) every line of a lesson ahead of time.
  async pregenerate(lines, onProgress) {
    const settings = this.getSettings();
    const todo = lines.filter(({ role }) => this.usesEleven(role, settings));
    let done = 0;
    for (const { text, role } of todo) {
      await this.eleven.getBlob(text, role, settings);
      onProgress?.(++done, todo.length);
    }
    return todo.length;
  }
}

// ---------------------------------------------------------------- Mic check

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const micSupported = !!Recognition;

// Listen once; resolves to a list of transcript alternatives ([] if nothing heard).
export function listenOnce(lang, timeoutMs) {
  if (!Recognition) return { promise: Promise.resolve([]), abort() {} };
  const rec = new Recognition();
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  let finish;
  const promise = new Promise((resolve) => {
    let result = [];
    let settled = false;
    finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        rec.abort();
      } catch {}
      resolve(result);
    };
    rec.onresult = (e) => {
      const r = e.results[0];
      result = Array.from(r).map((alt) => alt.transcript);
      finish();
    };
    rec.onerror = finish;
    rec.onend = finish;
    const timer = setTimeout(finish, timeoutMs);
    try {
      rec.start();
    } catch {
      finish();
    }
  });
  return { promise, abort: () => finish?.() };
}

// Fuzzy match a spoken answer against the expected French (0..1).
export function similarity(heard, expected) {
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[’']/g, ' ')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const a = norm(heard);
  const b = norm(expected);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}
