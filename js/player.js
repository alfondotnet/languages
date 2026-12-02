// Plays blocks produced by the engine: speaks lines, runs pauses, drives the UI,
// and supports pause / resume / replay / skip at any point.

import { listenOnce, similarity, micSupported } from './audio.js';

export class Player {
  constructor({ speaker, getSettings, course, ui, onBlockDone, onGrade }) {
    this.speaker = speaker;
    this.getSettings = getSettings;
    this.course = course;
    this.ui = ui; // { card(a), reveal(), grade(itemId), countdown(ms, kind), stopCountdown(), mic(state, text) }
    this.onBlockDone = onBlockDone;
    this.onGrade = onGrade;
    this.block = null;
    this.index = 0;
    this.token = 0;
    this.playing = false;
    this._wait = null;
    this._mic = null;
    this._blockStart = 0;
  }

  load(block) {
    this.stop();
    this.block = block;
    this.index = 0;
  }

  async play(from = this.index) {
    if (!this.block) return;
    const token = ++this.token;
    this.playing = true;
    this.index = from;
    this._blockStart = performance.now();
    this._restoreUI(from);
    while (this.index < this.block.actions.length) {
      const a = this.block.actions[this.index];
      await this._exec(a, token);
      if (token !== this.token) return; // paused / skipped meanwhile
      this.index++;
    }
    if (token !== this.token) return;
    this.playing = false;
    const ms = performance.now() - this._blockStart;
    this.onBlockDone?.(this.block, ms);
  }

  pause() {
    if (!this.playing) return;
    this.stop();
    // Resume restarts the current action from its beginning.
  }

  resume() {
    if (this.playing || !this.block) return;
    this.play(this.index);
  }

  replay() {
    this.stop();
    this.play(0);
  }

  stop() {
    this.token++;
    this.playing = false;
    this.speaker.cancel();
    this._wait?.();
    this._mic?.abort();
    this.ui.stopCountdown();
  }

  // Skip the rest of the current pause (e.g. "I've answered, show me").
  skipPause() {
    this._wait?.();
  }

  _restoreUI(upto) {
    // Re-apply the visual state the block had before `upto`.
    for (let i = 0; i < upto; i++) {
      const a = this.block.actions[i];
      if (a.t === 'card') this.ui.card(a);
      else if (a.t === 'reveal') this.ui.reveal();
      else if (a.t === 'grade') this.ui.grade(a.itemId);
    }
  }

  async _exec(a, token) {
    const s = this.getSettings();
    switch (a.t) {
      case 'card':
        this.ui.card(a);
        return;
      case 'reveal':
        this.ui.reveal();
        return;
      case 'grade':
        this.ui.grade(a.itemId);
        return;
      case 'say': {
        this.ui.speaking(a.role);
        const rate = a.role === 'N' ? s.rateN : s.rateF * (a.slow ? 0.85 : 1);
        await this.speaker.speak(a.text, a.role, rate);
        if (token === this.token) this.ui.speaking(null);
        return;
      }
      case 'pause': {
        if (a.kind === 'answer' && s.micCheck && micSupported && a.itemId) {
          return this._listen(a, token);
        }
        if (a.kind !== 'gap') this.ui.countdown(a.ms, a.kind);
        await this._sleep(a.ms);
        this.ui.stopCountdown();
        return;
      }
    }
  }

  _sleep(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(done, ms);
      const self = this;
      function done() {
        clearTimeout(t);
        if (self._wait === done) self._wait = null;
        resolve();
      }
      this._wait = done;
    });
  }

  // Answer pause with speech recognition: grade automatically.
  async _listen(a, token) {
    const item = this.course.itemsById[a.itemId];
    const ms = a.ms + 2500; // a little extra: recognition needs a moment to start
    this.ui.countdown(ms, 'answer');
    this.ui.mic('listening');
    const mic = listenOnce(this.course.target.lang, ms);
    this._mic = mic;
    const sleeper = this._sleep(ms);
    const heard = await Promise.race([mic.promise, sleeper.then(() => null)]);
    mic.abort();
    this._wait?.();
    this._mic = null;
    this.ui.stopCountdown();
    if (token !== this.token) {
      this.ui.mic(null);
      return;
    }
    const alts = heard || (await mic.promise);
    if (!alts.length) {
      this.ui.mic('none', '');
      return;
    }
    const best = alts.reduce(
      (acc, t) => {
        const sc = similarity(t, item.fr);
        return sc > acc.sc ? { t, sc } : acc;
      },
      { t: alts[0], sc: -1 }
    );
    const ok = best.sc >= 0.7;
    this.ui.mic(ok ? 'ok' : 'miss', best.t);
    this.onGrade?.(a.itemId, ok, 'mic');
  }
}
