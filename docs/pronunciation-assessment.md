# Pronunciation assessment

On every pair page (e.g. `/lessons/r-vs-l/pairs/right-light`), **step 3 "Say right / Say light"** and **step 4 "Say the sentence"** are scored by the pronunciation assessment server. On this page, each step is its own box. The full result appears in the **Results** panel **right under the step that ran the check**: under "Pronunciation test" for a word, and under "Tongue twister" for the sentence. The result includes a celebration that matches the grade, the server's `feedback` text, a colour for each word, and the IPA details. The step itself shows a one-line summary with the grade label ("Good · See the details below."). The score number is never shown, except in place of the label when the grade is unknown.

This applies on the single-pair page (`SinglePairPractice`).

The **Practice page** (`/practice`, Speaking mode) also scores single words and tongue twisters, in a simplified form: each word's mic button, and "Say the sentence" in the tongue twister box, opens a modal (`WordAssessmentModal`) that runs the same 3-2-1 countdown and recording (3 s for a word, 10 s for the sentence), then shows only the celebration, the headline (the server's `praise`, or the grade label without one), "Say it like" with IPA (words only), the IPA details (the expected sounds coloured by score, plus any added sounds; never what was heard), one tip (none for a perfect result), "Listen to me" and "Try again". One `useWordCheck()` in `SpeakingPairs` is shared by every card, so `/health` is polled once, and only while Speaking mode is open. Closing the modal (×, Esc or the backdrop) stops the countdown, the mic and any request in flight.

The server is a separate project. This app only records audio, sends it, and shows the result.

## Files

| File                                                                                                                  | What it does                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`components/training/SinglePairPractice.tsx`](../components/training/SinglePairPractice.tsx) | The pair page: steps 3 and 4 call `startAssessment()`. Each step renders as its own box (`TestGroup`), and the panel is inserted under the step that matches `assessment.target`. The countdown and mic wait are in `pairPractice/useAnswerCountdown.ts`, playback in `pairPractice/usePairAudio.ts`, text and timings in `pairPractice/copy.ts`. |
| [`components/pronunciation/PronunciationPanel.tsx`](../components/pronunciation/PronunciationPanel.tsx)               | The **Results** panel, shown under step 3 or step 4: server status, current target, live recording meter, "Checking...", notices, the result (see below), "Listen to me" and "Try again".                                                                                                                           |
| [`components/pronunciation/results.tsx`](../components/pronunciation/results.tsx), [`IpaComparison.tsx`](../components/pronunciation/IpaComparison.tsx), [`panelCopy.ts`](../components/pronunciation/panelCopy.ts) | The result pieces (`AssessmentResults`, `PlaybackButton`, `CheckingIndicator`, …), the IPA sound tiles, and the panel's text, class names and helpers. Shared by the panel and the word modal. |
| [`components/pronunciation/WordAssessmentModal.tsx`](../components/pronunciation/WordAssessmentModal.tsx)             | Practice page only: `useWordCheck()` (countdown + recording for one word) and the simplified results modal. Reuses `PlaybackButton`, `CheckingIndicator` and the other result pieces from `results.tsx`, and `panelCopy` from `panelCopy.ts`.                                                                                                  |
| [`components/pronunciation/usePronunciationAssessment.ts`](../components/pronunciation/usePronunciationAssessment.ts) | Ties the recorder to the API: `prepare(target)` → `startRecording()` → `finish(onDone)`. Holds the target, result and notice.                                                                                                                                                                                       |
| [`components/pronunciation/useVoiceRecorder.ts`](../components/pronunciation/useVoiceRecorder.ts)                     | MediaRecorder hook: `prepare()` asks for the mic up front, then `start` / `stop` / `cancel`. 15 s safety auto-stop, blob + playback URL.                                                                                                                                                                            |
| [`components/pronunciation/useServerStatus.ts`](../components/pronunciation/useServerStatus.ts)                       | Polls `GET /health` every 30 s.                                                                                                                                                                                                                                                                                     |
| [`lib/pronunciation/api.ts`](../lib/pronunciation/api.ts)                                                               | Browser client. Calls this app's `/api/pronounce/*` routes. Typed responses and `PronunciationApiError`.                                                                                                                                                                                                            |
| [`lib/pronunciation/proxy.ts`](../lib/pronunciation/proxy.ts) + [`app/api/pronounce/`](../app/api/pronounce/)           | Server-side proxy: `health`, `analyze` and `analyze-word` routes that check for a staff session, then forward to the real server, adding `X-API-Key` to the POSTs. The `analyze-word` route is unused: the server no longer has `/analyze-word`.                                                                                                                                          |
| [`lib/pronunciation/upstream.ts`](../lib/pronunciation/upstream.ts) | Used by `proxy.ts`: reads the server address and key from the environment (`pronunciationServer()`) and makes the request (`callServer()`). The only code that reads them. |
| [`lib/pronunciation/grades.ts`](../lib/pronunciation/grades.ts)                                                         | The grade keys (`gradeKeys`), `gradeKeyOf()` / `gradeLabel()` (null for an unknown grade), `celebrationFor()` and the child-facing colours.                                                                                                                                                                                                                                                      |

## Configuration

Copy `.env.example` to `.env.local` and set:

| Variable                            | Required | Notes                                                                                                                                                                                                                                                                           |
| ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PRONUNCIATION_API_URL` | **Yes** | Server base URL (Tailscale Funnel address), no trailing slash. Without it, the checker shows as offline. |
| `PRONUNCIATION_API_KEY` | **Yes** | Added as `X-API-Key` by the proxy. Without it, the checker shows as offline. A wrong key shows the "Server authentication failed" message. |

Both are server-side only: no `NEXT_PUBLIC_` prefix, never bundled into the browser, never committed. On Vercel, set them under Settings → Environment Variables. Restart `npm run dev` after changing `.env.local`.

### Browser requirements

- The microphone only works on **HTTPS or `localhost`**. If you open the dev server from a phone using a LAN IP (`http://192.168.x.x:3000`), recording will be blocked and the page will show the "secure page" message. Test on phones with an HTTPS tunnel or a deployed preview instead.
- Recording uses `MediaRecorder`: Chrome, Edge, Firefox, and Safari 14.1+ (including iOS).

## How it works

```
tap "Say right"  ─► prepare(): ask for mic ─► mic ready ─► "Get ready" 3-2-1
                                                   │
                         "Speak now" ─► startRecording() (MediaRecorder)
                                                   │  3 s for a word, 10 s for the sentence
                         countdown ends ─► finish(): stop ─► POST /analyze (audio + text)
                                                   │
        ├─ ok: true             ─► panel: results (see "Results panel")
        │                          step: "Good · See the details below." (+ grade sound)
        ├─ ok: false            ─► panel: "too short or too quiet" or "can't score" notice
        └─ HTTP error / offline ─► panel: kid-friendly notice
```

The countdown and answer windows (`prepareSeconds`, `pronunciationAnswerSeconds`, `tongueTwisterAnswerSeconds`) are the card's existing ones. The mic is requested on the tap, not when the countdown ends: iOS Safari is happier with that, and recording starts immediately at "Speak now". The countdown starts only once the mic is ready, so a slow answer to the permission prompt can't shorten the answer window. If that takes longer than `micHintDelayMs` (the prompt is probably open), the page shows "Allow the microphone to start."; if access is refused, it shows the mic notice and no countdown runs. Cancelling while the prompt is open (closing the modal, starting another check) drops the mic stream when it arrives.

- **No client-side conversion.** The blob from MediaRecorder is uploaded as-is, and the server decodes it with ffmpeg (16 kHz mono). The mime type is the first one `MediaRecorder.isTypeSupported()` accepts from `audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, `audio/ogg;codecs=opus`, `audio/ogg`. The file name matches it: `recording.webm` / `.mp4` / `.ogg`.
- **One attempt at a time.** From the tap until the result arrives, every "Say ..." button and the panel's "Try again" are disabled (`isBusy`), and the panel shows "Checking...". The first request after the server starts can take several seconds.
- **Try again** in the panel re-runs the same word or sentence through the same countdown. Starting a new attempt cancels any request still in flight (`AbortController`), and so does leaving the page.
- **Sounds:** `playResultSound()` plays one sound per grade, matching its animation: `perfect` the perfect sound, `good` soft bell notes, `tryAgain` upward hops. An unknown grade plays the plain correct sound.
- **"Listen to me"** in the panel plays back the last recording.

## Server API

The browser never calls the server directly. It calls `/api/pronounce/health` and `/api/pronounce/analyze` on this app, and those forward to the server's `/health` and `/analyze` (reached through a Tailscale Funnel address), adding `X-API-Key` to the POST. The app also still has an `/api/pronounce/analyze-word` route, but nothing calls it and the server no longer has `/analyze-word` (it returns 404). Status codes and bodies are passed through unchanged, except that the proxy answers **503** when the server can't be reached, which the client treats as offline. `GET /health` needs no key, so a healthy status badge doesn't mean the key is valid.

### `GET /health`

```json
{ "ok": true }
```

This drives the status badge: _Connecting..._ → _Checker is ready_ / _Checker is offline_. It is polled every 30 s and re-checked right away when `/analyze` fails to connect.

### `POST /analyze` (multipart/form-data)

| Field        | Value                                                           |
| ------------ | --------------------------------------------------------------- |
| `audio`      | The recording (server max 10 MB; the client caps at 4 MB because Vercel functions reject bodies over 4.5 MB) |
| `text`       | The word or sentence the learner was asked to say               |
| `soundFocus` | The sound being practiced, such as `R vs L` (`pair.soundFocus`) |
| `pronunciations` | Optional. JSON object of word to IPA, such as `{"live":"/lɪv/"}`, from `getPronunciations()` in `lib/pronunciations.ts`. Words left out use the server's dictionary. Omitted when there is nothing to send |

Do not set `Content-Type` yourself. The browser adds the multipart boundary.

**Success** (as sent by the server's `server.py`)

```json
{
  "ok": true,
  "score": 67,
  "grade": { "key": "good", "label": "Good", "labelJa": "いいね！" },
  "allWordsCorrect": false,
  "expected": { "phonemes": ["ɹ", "ɑ", "k"], "soundsLike": "r-ah-k" },
  "heard": { "phonemes": ["ɹ", "ɔ", "k"], "soundsLike": "r-aw-k" },
  "words": [
    {
      "word": "Rock",
      "score": 67,
      "phonemes": ["ɹ", "ɑ", "k"],
      "soundsLike": "r-ah-k",
      "status": "practice",
      "phonemeScores": [
        { "phoneme": "ɹ", "score": 98 },
        { "phoneme": "ɑ", "score": 6, "heard": "ɔ" },
        { "phoneme": "k", "score": 97 }
      ],
      "extras": []
    }
  ],
  "issues": [
    {
      "word": "Rock",
      "message": "you said \"aw\" (as in saw) instead of \"ah\" (as in father)",
      "tip": "Open your mouth wide and drop your jaw."
    }
  ],
  "praise": {
    "word": null,
    "message": "Great job! You're almost there.",
    "messageJa": "よく できたね！あと すこしだよ。"
  },
  "focus": [
    {
      "sound": "ah",
      "words": ["Rock"],
      "wordIndexes": [0],
      "count": 1,
      "message": "Let's practice the \"ah\" sound in \"Rock\".",
      "messageJa": "「Rock」の 「ah」の おとを れんしゅう しよう。",
      "tip": "Open your mouth wide and drop your jaw: ah.",
      "tipJa": "くちを 大きく あけて、アー。"
    }
  ],
  "moreCount": 0,
  "feedback": "Good reading! Let's make the \"ah\" in \"Rock\" stronger. Practice makes perfect!",
  "method": "gop"
}
```

**Child-facing fields.** The child view uses these, never `issues` or any number:

- `praise`: the headline in the Practice page modal (`messageJa` in Japanese mode). Not shown in the Results panel.
- `grade`: decided by the server, never recomputed in the app. `key` is `"perfect"` (no wrong, added, missing or skipped sound, whatever the score), `"good"` (at least one mistake, score ≥ 65) or `"tryAgain"` (at least one mistake, score < 65). `label` / `labelJa` are shown as the grade text. Don't use `allWordsCorrect` to decide "perfect".
- `focus`: at most one sound to practise, with `message` and `tip` (and `...Ja` versions, both ≤ 80 chars). Empty when `grade.key` is `"perfect"`, exactly one item otherwise.
- `feedback`: a short text the server builds from ready-made sentences (no AI coach), sent with every scored result. English only: the current server sends no `feedbackJa`. Praise only (no tip) when `grade.key` is `"perfect"`. Shown in the Results panel only.
- `moreCount`: practice items left out of `focus`. **Not shown**, so children only see what to work on now.
- `words[].status`: from the word's sound-by-sound alignment. `"great"` = every sound right, nothing extra. `"practice"` = at least one sound wrong, missing or extra. `"skipped"` = the word wasn't said at all. `"ok"` is only sent by older servers. Every word in `focus[].wordIndexes` is `"practice"` or `"skipped"`, but there can be more amber words than `focus` shows (it holds at most 1), so don't assume amber means "in focus".

All four are optional: an older server that doesn't send them gets the grade headline, the per-issue list and white word chips. With `phonemeScores`, word chips are coloured from `score` (see Results panel).

Nullable fields:

- `issues[].tip`: `null` means no tip line is shown.
- `praise.word`, `focus[].sound`: `null` when there's no single word or sound to name.
- `feedback`: the current server always sends text with a scored result. The type still allows `null`, and the "ATLAS Assessment" box is hidden when there is no text.

**IPA.** The server sends **no `ipa` field**. `phonemes` are IPA symbols, and the UI builds the IPA by joining them (`formatIpa(ipa, phonemes)` in `panelCopy.ts`). The types also accept an optional `ipa`, in case the server adds it later:

- `ipa` (on `expected`, `heard`, or a word): used instead of the joined `phonemes` when present. Any surrounding slashes are stripped, so it never shows as `//laɪt//`.
- `words[].phonemeScores`: `[{ "phoneme": "θ", "score": 15 }, ...]`, same order and length as `phonemes`; `score` is 0-100 (how close the sound was to the target). Optional: older servers, or a word the server couldn't score, leave it out. Some entries also carry `heard`; the UI ignores it and never shows what a sound was heard as.
- `words[].extras`: `[{ "sound": "u", "before": 3 }]`, a vowel the child added after the word's last sound (e.g. "right" said as "right-u"). Only added after a word ending in a consonant, never at the start or middle. `sound` is one of 17 English vowels in IPA (`ɑ æ ɔ aʊ aɪ ɛ ɚ ɝ eɪ ɪ i oʊ ɔɪ ʊ u ʌ ə`), never a consonant; the server picks the best fit and doesn't fold `u` into `ʊ`. `before` counts sounds across the whole text (not within the word), so the UI ignores it. Each extra is drawn after the word's last sound tile as a gray dashed `+u` chip (`AddedSoundTile`), printed as received, with an "Added sound" legend entry using a symbol from the page. Optional; empty or missing shows nothing extra, and skipped words show none. The matching issue message uses kid-friendly spelling ("an extra \"oo\" sound") and the tip is in `focus[]`.

**Couldn't be scored** (HTTP 200)

Too short or too quiet:

```json
{
  "ok": false,
  "error": "too_short_or_quiet",
  "message": "Didn't catch that - the recording was too short or too quiet."
}
```

A word the server can't score:

```json
{
  "ok": false,
  "error": "cannot_score",
  "message": "This text has a word we can't score yet."
}
```

The app doesn't look at `error`: in English it shows the server's `message`. In Japanese it shows its own too-quiet text for both, so `cannot_score` also reads as "too short or too quiet".

**HTTP errors** return `{ "detail": "..." }` (`{ "error": "..." }` when the app's root `proxy.ts` refuses the request before it reaches the route). `analyzePronunciation()` throws `PronunciationApiError` with `status` and `detail`:

| Status | Meaning                                                                             | Shown to the learner                        |
| ------ | ----------------------------------------------------------------------------------- | ------------------------------------------- |
| 0      | Network error, or 503 (server unreachable, or staff sign-in not configured)         | "We couldn't reach the checker..."          |
| 400    | Empty `text`, or text over 25 words or 300 characters; invalid `pronunciations`; invalid `userId` (the app never sends one); missing audio | "There was nothing to check..." |
| 401    | Bad or missing API key (`{"detail": "invalid or missing X-API-Key"}`), or not signed in (from this app). Not retried. | "Server authentication failed (API key)..." in both cases |
| 403    | Signed in, but without staff access (from this app) | Generic "Something went wrong" |
| 413    | File larger than 4 MB (client) or 10 MB (server)                                    | "That recording is too long..."             |
| 415    | Audio couldn't be decoded                                                           | "We couldn't play that recording..."        |
| 500    | Server address or key not set in this app, or an internal server error              | Generic "Something went wrong"              |
| 502    | Response wasn't JSON, e.g. an HTML error page (client-side)                         | Generic "Something went wrong"              |

## Results panel

Top to bottom (`AssessmentResults` in `results.tsx`):

1. **Header:** "RESULTS", plus "N attempts" (scored attempts for this word or sentence during this visit). Before the first result, the header shows the server status instead.
2. **Target:** `Target: "…"`. When the result has a celebration (`celebrationFor()`), `Celebration.tsx` replaces this line with the target in a black box. `perfect` (`isPerfectResult()`: `grade.key === "perfect"`) gets confetti, a star and "You did it!" / 「やったー！」. `good` gets falling cherry petals and `tryAgain` a bouncing word. An unknown grade (e.g. an old `{ letter, verdict }` grade) gets none. With reduced motion only the still star, word and verdict show. There is no other headline: `praise`, the grade label and the numeric `score` are **not shown**.
3. **ATLAS Assessment:** the only text feedback. Shows `feedback`. In Japanese the app would use `feedbackJa`, but the current server doesn't send it, so Japanese mode shows the English `feedback`. Hidden when there is no feedback text.
4. **Word by word:** a chip per word, coloured on the same scale as its sound tiles (`wordColors()`): white when `status` is `"skipped"`, otherwise `scoreToColor(words[].score)` when the word has `phonemeScores`. Older servers without `phonemeScores` keep the `status` colour (`wordStatusColor()`). The status is read out to screen readers ("said perfectly", "needs practice", "skipped"). Tapping a chip shows "Say it like" (`soundsLike`, plus IPA from `phonemes`).
5. **Details (IPA)** (`IpaDetails`): folded by default. One box per word with a tile per expected sound (`words[].phonemes`), showing only the phoneme (no number). Each tile is coloured from `phonemeScores[i].score` by `scoreToColor()` in `lib/pronunciation/grades.ts`: hue = 50 + score × 0.6 (rounded), from yellow (0) to a soft green (100, hue 110); text `hsl(hue, 75%, var(--score-text-lightness))` (65%, or 28% on light themes, set in `lib/themes.ts`), border `hsl(hue, 60%, 45%)`, background the border colour at 18%. Skipped words (`status: "skipped"`, whose scores are all near 0) get white tiles like their white word chip. Words without `phonemeScores` keep neutral tiles. A yellow-to-green gradient bar labelled "Needs work" / "Clear" is the legend (shown only when some word has scores). Hidden if no word has phonemes.

The practice-page modal (`WordAssessmentModal.tsx`) shows the same `Celebration`, then the headline (`ResultHeadline`: `praise`, otherwise the grade label, or the score when the grade is unknown), the single `focus` tip (`FocusTip`, none for a perfect result), and the same folded IPA.

## Grades and colours

The server sends one of three grades and no colour. The app picks every colour in `lib/pronunciation/grades.ts`, keyed by `grade.key` only (`gradeColor()`), keeping the look of the old A/B and C/D verdicts:

| `grade.key` | `label` / `labelJa`       | Colour in the app       | Celebration    |
| ----------- | ------------------------- | ----------------------- | -------------- |
| `perfect`   | Perfect! / かんぺき！     | green `#16a34a`         | confetti, star |
| `good`      | Good / いいね！           | green `#65a30d`         | cherry petals  |
| `tryAgain`  | Try again / もう いちど！ | amber `--practice-color` (`#fbbf24`, or `#b45309` on light themes) | bouncing word  |

A grade without a known `key` (an older server's `{ letter, verdict }`) is handled safely: no celebration, the plain correct sound, and the score ("Score: 72") instead of a label, in the theme's text colour.

Rules:

- **No red in the child view.** The bands' colours above are kept for reference, but children only see:
  - `wordStatusColors` for words: great = green, practice = soft amber (`--practice-color`: `#fbbf24`, or `#b45309` on light themes), skipped and ok = the theme's text colour (white on the default theme). A missing or unknown status also gets the text colour. For word chips, `great` and `practice` colours are only used for older servers without `phonemeScores`; otherwise the chip follows its score.
  - `scoreToColor()` (yellow to green) for word chips and the expected sounds in the IPA details, and a gray dashed chip for added sounds.
  - The same amber for the `focus` sound boxes and the `tryAgain` label (`gradeColors`).
- A step that didn't pass shows a neutral summary, not ❌.
- The celebrations in `Celebration.tsx` are the one exception (confetti in pink, white, red and gold; a gold star; pink petals).
- Everything else uses the app's black and white theme (`white`, `white/NN`, `black`).
- Grade letters are never shown.

## Copy and language

The panel's text is in `panelCopy` (`en` / `ja`) in `panelCopy.ts`. The one-line step summaries (`aiResult`, `aiChecking`, `aiFailed`, `micUnavailable`) are in `trainerCopy` in `components/training/pairPractice/copy.ts`. Both follow the language toggle like the rest of the app. The grade text is the server's `label`, or `labelJa` in Japanese mode. `praise` and `focus` come in both languages from the server (`...Ja` fields); Japanese mode falls back to the English text if a `...Ja` field is empty. Other server text (`issues[].message`, `issues[].tip`, `feedback`, and the `message` when a clip couldn't be scored) is English only, so Japanese mode shows the English `feedback`. For a clip that couldn't be scored, Japanese mode shows the local too-quiet text.

## Changing things

- **What is scored:** step 3 sends `pair.wordA` / `pair.wordB`, and step 4 sends the tongue twister text (`pair.tongueTwister`, or the generated fallback in `getTongueTwister()`).
- **Answer window length:** `pronunciationAnswerSeconds` / `tongueTwisterAnswerSeconds` in `components/training/pairPractice/copy.ts`.
- **Layout:** the return at the end of `SinglePairPractice`: the pair header box, the four step boxes (`TestGroup`), and `resultsKind` deciding whether `resultsPanel` goes under step 3 or step 4. Each playback speed toggle is the top row of the step box it affects (`TestGroup header`): words in step 1 ("Check the sounds"), the sentence in step 4 ("Tongue twister").
- **Focus while speaking:** from the start of the countdown (once the mic is ready) until recording ends (`focusKind` in `SinglePairPractice`):
  - the text to read (the "Say this" card or the highlighted sentence box) scrolls to the middle of the screen. This runs from an effect on `focusKind`, so it happens after that element renders, on the first tap and on Try again;
  - every other box (header, other steps, Results panel) fades to 30% and can't be tapped (`focusDimClassName`), so a stray tap can't play audio into the recording;
  - **word:** a large "Say this" card shows the target word in step 3;
  - **tongue twister:** the sentence box gets a white border, a "Read this" label, and larger text.

  Everything goes back to normal when checking starts, so "Checking..." and the results are fully visible.

- **Waiting for the result:** while the server checks, `CheckingIndicator` shows the target with a gold ball hopping along it (`HoppingWord.tsx`): letter by letter for a word, word by word for a sentence. It falls back to pulsing dots when there is no target, and the ball rests still with reduced motion.
- **Mic level meter:** while recording, `LevelMeter` (`components/pronunciation/LevelMeter.tsx`) shows under the step's "Speak now" bar. It uses the recording's own mic stream, so it also works on touch devices. The Results panel only says "Listening…", with no timer.
- **Safety cap on recording length:** `maxRecordingSeconds` in `useVoiceRecorder.ts` (default 15 s). The answer windows are shorter, so this only matters if something goes wrong.
- **Server URL and key:** set `PRONUNCIATION_API_URL` / `PRONUNCIATION_API_KEY` in `.env.local` and in Vercel. Neither has a fallback in code.
- **New response fields:** add them to the types in `lib/pronunciation/api.ts` first.

## Manual test checklist

- [ ] Status badge shows _ready_ when the server is up and _offline_ when the URL is wrong.
- [ ] Denying mic permission shows the friendly "allow the microphone" notice, and the page still works after allowing it.
- [ ] With the site's mic permission reset, tap "Say right" and wait a few seconds before allowing: no countdown runs while the prompt is open, "Allow the microphone to start." appears, and after allowing, the full 3-2-1 and answer window run. Same in the Practice page modal.
- [ ] With the prompt open, close the modal (or start another check), then allow: no countdown starts and the browser's mic indicator turns off.
- [ ] "Say right" → countdown → panel shows "Listening..." with a moving level meter → "Checking..." → results, with no score number.
- [ ] "Say the sentence" records for the full 10 s window and scores every word.
- [ ] Step 3/4 shows "<grade label> · See the details below." (no number, ⭕️ when passed, no ❌ otherwise) and plays its grade sound (`playResultSound()`).
- [ ] No grade letter or red (other than the confetti) appears anywhere in the results panel or the practice-page modal, and no score number except the fallback for an unknown grade.
- [ ] A `perfect` grade plays the confetti celebration and its sound once, and no other grade does, whatever `allWordsCorrect` says.
- [ ] `good` plays cherry petals with soft bell notes, `tryAgain` a bouncing word with upward hops. Neither sounds like a "wrong" buzzer.
- [ ] In the Practice page modal, the praise is the headline, in Japanese when the app is in Japanese. The Results panel doesn't show it.
- [ ] "Listen to me" plays the last recording (also on iOS Safari).
- [ ] A silent clip shows the too-short/too-quiet notice.
- [ ] While recording or checking, all "Say ..." buttons and "Try again" are disabled.
- [ ] Tapping a word shows _Say it like_ with IPA. There's no _We heard_ column with the current server.
- [ ] "Details (IPA)" is folded by default. Opened, it shows one box per word with a tile per expected sound, coloured from yellow ("Needs work") to green ("Clear") by its score, with no number. A skipped word's tiles are white (the theme's text colour). An added vowel is a gray dashed `+` chip at the end of the word, with an "Added sound" legend entry. What was heard is never shown: saying "id" for "it" shows a yellower `t`, not a `d`.
- [ ] The "ATLAS Assessment" box shows the server's `feedback` (in English, also in Japanese mode), and is hidden if there is no text.
- [ ] IPA shows single slashes (`/laɪt/`, not `//laɪt//`).
- [ ] The practice-page modal shows at most one tip (sound box, message, tip) and never mentions `moreCount`. It's hidden for a `perfect` grade.
- [ ] Word chips use the same yellow-to-green score scale as the sound tiles (`scoreToColor()`); skipped words are white (the theme's text colour). Status colours (green = great, amber = practice, white = ok) are only for older servers without `phonemeScores`. `npm test` checks the two colour functions, not the chips: `wordStatusColor()` with the "Green grass grows near a clear glass" example (white, white, amber, green, green, green, green), and `scoreToColor()` from 0 to 100.
- [ ] "N attempts" goes up with each scored try of the same word, and is tracked separately per word or sentence.
- [ ] "Try again" re-runs the same word or sentence, and scrolls the word card or sentence to the middle of the screen.
- [ ] Tapping "Say right" shows a big "Say this: right" card centred on screen, and fades the other boxes. "Say the sentence" does the same with the sentence box highlighted. The fade ends when checking starts.
- [ ] When a result loads, the page scrolls so the top of the Results panel sits just below the header. With "reduce motion" on, it jumps instead of animating.
- [ ] Each step is its own box. After "Say right/light", results appear under Pronunciation test. After "Say the sentence", they move under Tongue twister.
- [ ] The home page shows one card per sound category, and doesn't poll `/health`.
- [ ] Layout works at phone width (~360 px) with no horizontal scroll.
