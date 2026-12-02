# Écoute — learn French by ear

A small, dependency-free web app for audio-first language learning, for English speakers learning French. No build step, no backend, no account: everything is stored in the browser.

## How the method works

Each lesson is about 15 minutes of guided audio:

1. **Conversation first.** You hear a short dialogue that you won't fully understand yet.
2. **Anticipation.** The narrator gives an English cue, then pauses. You **say the French out loud**, then hear the correct answer and repeat it.
3. **Backward build-up.** Long phrases are taught from the end, one piece at a time (*pas → comprends pas → ne comprends pas → Je ne comprends pas*), which keeps the pronunciation natural.
4. **Graduated interval recall.** Each new phrase comes back after longer and longer gaps within the lesson, mixed in with other phrases.
5. **Spaced review across days.** When you finish a lesson, its phrases are scheduled for review (1, 2, 4, 7, 15, 30… days). Due phrases show up at the start of later lessons and in the **Review** session.
6. **Conversation again** at the end, and this time you understand it.

During a recall you can tap **✗ Missed it**. The phrase then comes back sooner and is scheduled for an earlier review. If you don't tap anything, the app assumes you got it, so you can use it hands-free with headphones on.

## Features

- 10 lessons and 124 phrases (greetings, café, directions, numbers, time, plans, restaurant, hotel and shopping)
- Mobile-first UI that can be installed as a PWA ("Add to Home Screen") and works offline after the first visit
- Progress, streaks, a phrasebook that shows how well you know each phrase, and the ability to resume mid-lesson
- Pause, replay and skip; on desktop, use space, ← and →
- Text modes: show the French after you answer, always show text, or audio only
- Optional **microphone check** (Web Speech recognition, best in Chrome) that grades your spoken answers automatically
- Export and import a JSON backup so you can move your progress to another device

## Running it

It's a static site. Serve the folder over HTTP. ES modules don't load from `file://`.

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

To deploy, copy the whole folder into your website, for example at `yoursite.com/french/`. All paths are relative. Use HTTPS so the microphone, the offline cache and the audio cache work.

## Voices

**Browser voices (default, free).** These use the device's built-in speech. Quality depends on the device. On iOS and macOS, download an "Enhanced" or "Premium" French voice under *Settings → Accessibility → Spoken Content → Voices*, then choose it in the app's Settings.

**ElevenLabs.** In Settings, set *Voice engine → ElevenLabs* and paste your API key. The key is stored only in your browser's localStorage and is never part of the site. You can:
- click **Load my voices** to pick voices from your account (any voice works with the multilingual models)
- choose *French only* so the English narrator keeps using the free browser voice and you only spend credits on French
- use **Download audio** to pre-generate a whole lesson

Every generated line is cached in the browser (Cache Storage), so each line is paid for once and replays work offline.

### Keeping the key out of the browser (optional)

If you'd rather not put a key in the browser, deploy a tiny proxy, for example a Cloudflare Worker, and enter its URL as *API base URL* in Settings with the key field left empty:

```js
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = { 'Access-Control-Allow-Origin': 'https://yoursite.com', 'Access-Control-Allow-Headers': 'content-type,accept', 'Access-Control-Allow-Methods': 'GET,POST' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!url.pathname.startsWith('/v1/text-to-speech/') && url.pathname !== '/v1/voices') return new Response('no', { status: 403 });
    const res = await fetch('https://api.elevenlabs.io' + url.pathname + url.search, {
      method: req.method,
      headers: { 'xi-api-key': env.ELEVEN_KEY, 'content-type': 'application/json', accept: req.headers.get('accept') || '*/*' },
      body: req.method === 'POST' ? await req.text() : undefined,
    });
    return new Response(res.body, { status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') } });
  },
};
```

## Project layout

```
index.html              app shell (all screens)
css/style.css           styles (dark, mobile-first)
js/app.js               UI, navigation, settings, persistence
js/engine.js            lesson generator: build-up, recall scheduling, review
js/player.js            plays blocks: speech, pauses, countdown, mic check
js/audio.js             Browser TTS, ElevenLabs TTS (+ cache), speech recognition
js/storage.js           localStorage progress, spaced-repetition boxes, streaks, backup
js/courses/en-fr.js     course content: lessons, phrases, dialogues
sw.js                   offline support
```

## Adding lessons or languages

Lessons are plain data in `js/courses/en-fr.js`. Each phrase has `en`, `fr`, an optional `build` list for the backward build-up (short → long), an optional `tip`, an optional situational `prompt`, and an optional `try: true` for phrases the learner should try to build from words they already know. **Don't change existing `id`s**, because progress is stored against them.

For another language, copy the course file, change `target.lang` (e.g. `es-ES`), and import it in `js/app.js`.
