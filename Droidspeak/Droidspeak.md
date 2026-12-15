# Droidspeak 0.4

**How does a droid ask a question?** Its first whistle drops five semitones, then climbs eight above the starting pitch. Pip chirps it. Brunt plays it through a train of gears. Both use the same 28 syllables, 5,342 words and six short forms. A listener can read four moods from the loudness of each whistle.

[Listen to the voices](https://droidspeak.obscuretone.com/) or [read the source](https://github.com/Obscuretone/droidspeak).

## The first conversation

Pip wants to visit the kitchen. Rook needs a charge. Play [A change of plans](https://droidspeak.obscuretone.com/dialogue.mp3) to hear the exchange. Listen for the upward leap at the end of the first whistle. That is `ka`, the question marker. Pip uses it twice.

| Voice | Spelling | Delivery | English |
|---|---|---|---|
| Pip | `ka ku ta` | Curious | Shall we go to the kitchen? |
| Rook | `ko tu pa` | Grumpy | No. My battery is low. |
| Pip | `ka ku ti` | Curious | Shall we go to the dock? |
| Rook | `ki ku ti` | Excited | Yes, let’s go to the dock. |

### What the listener gets

A listener receives mono audio and a sample rate. It finds the whistles and measures the pitch and loudness of each one.

- **Pitch carries the syllable.** Measure the middle and final notes relative to the first. A new starting pitch is allowed on every syllable.
- **Emphasis carries the mood.** Measure how loud the beginning, middle and end are relative to each other. A curious speaker grows louder.
- **The voice belongs to the speaker.** Register, pace, texture and ornamentation give a droid its character. Its name and chassis size are never transmitted.

### A listening experiment

Open the [voice lab](https://droidspeak.obscuretone.com/lab.html) and press **Play all**. All three droids ask `ka ku ti` with curiosity. Next select **Compare moods**, choose Brunt and listen again. Notice how Brunt can sound grumpy or excited while asking exactly the same question.

Try the kitchen exchange in **Two droids in conversation**. Switch off **Low battery** and leave the other boxes unchecked. This time Rook accepts the trip to the kitchen. The readings are simulated and a spoken agreement never operates a motor.

## How words fit together

Every syllable is a short whistle with three pitch landmarks. Its two-letter spelling is a label you can type. A droid never has to pronounce the letters. Hyphens join syllables within a spoken unit. Spaces separate units. A unit stands for one word or a short form of three words.

### Read the first syllable

| First syllable | Total length | Available forms | Dictionary words |
|---|---:|---:|---:|
| `ka` through `su` | 1 | 16 | 16 |
| `ra ri ro ru` | 2 | 112 | 112 |
| `ma mi mo mu la li lo lu` | 3 | 6,272 | 5,214 |
| Total | | 6,400 | 5,342 |

The range in the first row follows the order in the syllable table. The second and third positions may each contain any of the 28 syllables. Only the first position determines length. The receiver can find word boundaries without a special pause between words.

### Work through a message

```text
ra    ka    ro    ka    ro    ko
[ra-ka]     [ro-ka]     [ro-ko]
 I           NEED        HELP
```

The first `ra` asks for one more syllable. Attach `ka` to get `ra-ka`, meaning “I”. In this position `ka` has no separate question meaning. Read the next two pairs the same way. The result is “I need help”. This full spelling still works. The 0.4 sender usually plays the shorter `mu-li-tu` for the same three words.

### Dictionary contract

`lexicon.tsv` is the authoritative UTF-8 word list for 0.4. Each row gives an English gloss, a unique spelling, a typical part of speech and a topic. A gloss is a short label for the meaning. English words with several senses have one entry here. Context and topic help with interpretation.

Of the 1,058 spellings left after assigning dictionary words, six now carry short forms. **1,052 spellings remain unassigned.** The decoder marks unfamiliar or incomplete units with `?`. Both endpoints should run the same experimental version because the signal carries no version header.

## The 28 syllables

Each row starts at zero semitones. Both offsets are measured from that first note. A plus sign means higher, a minus sign means lower. The first sixteen rows can each stand alone as one word.

| Sound | Middle | End | Meaning on its own |
|---|---:|---:|---|
| `ka` | -5 | +8 | Ask a question |
| `ki` | +7 | +12 | Yes, accept |
| `ko` | -4 | -10 | No, decline |
| `ku` | +9 | +2 | Go |
| `ta` | +5 | -5 | Kitchen |
| `ti` | -9 | -3 | Dock |
| `to` | +10 | +10 | Window |
| `tu` | -8 | +5 | Battery |
| `pa` | +1 | -12 | Low |
| `pi` | +3 | +10 | Good |
| `po` | +6 | +4 | Body |
| `pu` | 0 | +5 | Level |
| `sa` | +9 | -5 | Tilted |
| `si` | -4 | +2 | Path |
| `so` | +3 | -1 | Clear |
| `su` | -9 | -9 | Blocked |

### Syllables used inside longer words

These twelve require a continuation when they start a word. The two halves of this table each give a sound and its two pitch offsets.

| Sound | Middle | End | Sound | Middle | End |
|---|---:|---:|---|---:|---:|
| `ra` | -2 | -5 | `mo` | -12 | -6 |
| `ri` | -12 | +1 | `mu` | -12 | -12 |
| `ro` | -2 | +12 | `la` | +12 | -1 |
| `ru` | +12 | +6 | `li` | +2 | -8 |
| `ma` | -5 | -2 | `lo` | -8 | +1 |
| `mi` | -6 | -6 | `lu` | +8 | +7 |

## Everyday grammar

Speak one clause per turn. These draft conventions help a person interpret the words that the software recovers. The lab can translate specific phrases into English and choose replies to seven questions.

### Building a clause

1. Put an optional time word first, followed by the subject. Put a possessor, number or description before the thing described. `MY LEFT WHEEL` names one part.
2. Follow the subject with an action and optional object, or with a state. Use the base form of a verb for every subject. A state needs no connecting verb.
3. Put `NOT` directly before the action or state it negates. Start a yes-or-no question with `ASK`. Put `YES` or `NO` before an answer when useful.
4. Use a greeting by itself or with the person addressed. Use context for tense and number unless a time word or quantity matters.

| Spelling | Gloss | Reading |
|---|---|---|
| `ru-lo la-ro-ta` | HELLO FRIEND | Hello, friend. |
| `ra-ka ro-to ra-ki` | I SEE YOU | I see you. |
| `ra-ka ri-ka ro-tu ra-ki` | I NOT HEAR YOU | I can’t hear you. |
| `ka lu-mo-tu` | ASK YOU NEED HELP | Do you need help? |
| `ra-tu ru-ka ru-si ma-ma-su` | MY LEFT WHEEL STUCK | My left wheel is stuck. |
| `la-lu-ti ma-ru-li` | MY THIRD LEG JAMMED | My third leg is jammed. |

### Saying one thing and feeling another

Try `I HAPPY` in a grumpy voice. The words assert happiness. The delivery suggests frustration. A translator should show both and leave the irony to the listener. The protocol does not infer intent from the emotional label.

The composer accepts up to eight English glosses. It lowercases the input, treats periods, commas and question or exclamation marks as separators, and flags unknown terms. Type `my third leg jammed` for “My third leg is jammed.” The composer follows the word order you give it.

## Six short forms

For [“Yes, I hear you”](https://droidspeak.obscuretone.com/lab.html#flow), the full spelling `ki ra-ka ro-tu ra-ki` uses `ra` to start both pronouns. The short version keeps `ki` for “yes” and folds the remaining words into `lo-la-pa`. In Brunt’s grumpy second take, that cuts seven whistles to four and reduces the clip from 2.73 to 1.73 seconds.

| Exact words | Short form | Base durations (ms) |
|---|---|---|
| YOU HEAR ME | `mi-lo-pi` | 170, 200, 250 |
| I HEAR YOU | `lo-la-pa` | 190, 160, 270 |
| MY THIRD LEG | `la-lu-ti` | 240, 170, 200 |
| YOU NEED HELP | `lu-mo-tu` | 190, 170, 240 |
| I NEED HELP | `mu-li-tu` | 190, 170, 240 |
| I LOVE YOU | `mo-lu-so` | 180, 250, 210 |

Read the glosses from left to right. When the next three match a row, emit one short form and consume all three. Otherwise emit one dictionary word and advance by one. The decoder looks up the whole spelling before it expands a short form. A syllable inside a short form has no independent translation.

### The jammed third leg

Play the [workshop scene](https://droidspeak.obscuretone.com/#workshop). Brunt answers Pip, then explains the jam. Both lines belong to Brunt. Use **Play line** to hear just the current turn.

| Speaker | Mood | Spelling | English |
|---|---|---|---|
| Pip | Curious | `ka mi-lo-pi` | Can you hear me? |
| Brunt | Grumpy | `ki lo-la-pa` | Yes, I hear you. |
| Brunt | Calm | `la-lu-ti ma-ru-li` | My third leg is jammed. |
| Pip | Curious | `ka lu-mo-tu` | Do you need help? |
| Brunt | Excited | `ki ra-li` | Yes, please! |

The player takes each name and voice from the same scene entry. It marks the current English group and the syllable you hear. The workshop follows a script. Only the opening sound check also works as an automatic exchange between two devices.

## How two droids take turns

The travel and status vocabulary covers 18 sentences, including six questions. A seventh question checks whether the other droid can hear. The listener needs a complete, recognized question before it can reply.

| Pattern | Count | Purpose |
|---|---:|---|
| `ASK GO place` | 3 | Propose a trip together |
| `YES GO place` | 3 | Accept and echo the destination |
| `ASK topic` | 3 | Ask for a sensor report |
| `topic state` | 6 | Give a reading |
| `NO topic fault` | 3 | Decline and explain |
| `ASK YOU HEAR ME` | 1 | Check the sound path |
| `YES I HEAR YOU` | 1 | Acknowledge the sound check |

The places are `KITCHEN`, `DOCK` and `WINDOW`. Each topic has exactly two states. A refusal gives the topic and its fault, such as `NO BODY TILTED`.

| Topic | Favourable state | Fault | Demo input |
|---|---|---|---|
| BATTERY | GOOD | LOW | `low` |
| BODY | LEVEL | TILTED | `tilt` |
| PATH | CLEAR | BLOCKED | `block` |

### The reply rule

Answer a sound check with `YES I HEAR YOU`. For a status question, report only the requested topic. For a trip, consult the simulated inputs in order and stop at the first applicable rule.

1. If tilted, return `NO BODY TILTED`.
2. If obstructed, return `NO PATH BLOCKED`.
3. If the battery is low and the destination is not the dock, return `NO BATTERY LOW`.
4. Otherwise return `YES GO` and repeat the proposed place.

After `NO BATTERY LOW` the caller may propose the dock once. The lab stops after at most four turns. In two-device mode, the caller keeps asking questions. Each turn is decoded from sound before the next one is chosen. Mood never changes the decision.

### On a real machine

Audio can be replayed, imitated or misheard. It carries no authentication or error correction. Keep movement under a separate controller with fresh sensor data. Missing demo flags default to false. A real controller must treat missing readings as unknown.

## Sending a whistle

The reference interchange format is mono, 24,000 samples per second, linear signed 16-bit little-endian PCM in a WAV file. Each file carries one or more turns. There is no hidden text, timing track or speaker identifier.

### Setting the three notes

Let `F` be the starting pitch in hertz. Let `a` and `b` be the middle and end offsets in the syllable table. Use the following frequencies.

```text
first   = F
middle  = F × 2^(a / 12)
end     = F × 2^(b / 12)
```

For `ka`, a 1,200 Hz first note gives approximately 899 Hz and 1,905 Hz. At 600 Hz the same shape gives 449 Hz and 952 Hz. Both ask a question. Pick a starting point that keeps the full contour inside the useful range of the speaker and listener.

### Timing for compatible voices

| Feature | Reference sender |
|---|---|
| First, middle and final targets | 14.2%, 48.6% and 84.0% of the whistle |
| Whistle duration | 160 to 770 ms, adjusted for voice, mood and position |
| Within a dictionary word | 64 ms |
| Within a short form | 52 ms after the first syllable, then 73 ms |
| Between units | 66 to 97 ms in most cases |
| After YES or NO before another unit | 81 ms for industrial Brunt, otherwise 117 ms |
| Leading and trailing silence | 55 ms and 90 ms per turn |
| Extra gap when joining turns | 245 ms, for 390 ms total in a joined WAV |

Hold the contour near its targets for roughly 4.5% of the duration on either side. Use the intervening time for glides, trills, tiny breaks or a catch in the voice. Leave enough energy in each target region to measure emphasis.

Different synthesizers may use different oscillators and timing. A compatible performance must preserve the syllable sequence, phrase boundaries and intended mood when passed through the reference listener.

## Listening for words

The reference decoder is a batch algorithm in `speech.js`. Alternate implementations may use different signal processing. The WAV test files give expected outputs for full spellings. Also test all six short forms.

### Locate each whistle

Divide the recording into non-overlapping 4 ms frames. Measure root mean square amplitude (RMS) with zero padding on the last frame. Let `P` be the peak frame RMS, `N` the seventh percentile and `L` the local maximum within 51 frames either way. Ignore recordings with `P` below 0.00001 of full scale.

```text
floor = max(0.018 × P, min(0.42 × P, 1.62 × N))
active if frame RMS > max(floor, 0.205 × L)
```

End a segment after eight consecutive inactive frames. Its bounds run from the first active frame through the last active frame. Discard spans under 120 ms. Mark spans above 840 ms uncertain. A silence **longer than 210 ms** between detected segments starts a new turn.

### Identify its contour

At each target time, sample pitch at relative offsets of -4.5%, -2.2%, 0%, +2.2% and +4.5% of the span. Use the upper median of at least three valid estimates. The reference uses 14 ms normalized autocorrelation, searches roughly 270 to 4,800 Hz and refines the lag with a parabola. It prefers the first peak above 0.59 and rejects a best peak below 0.49.

```text
a = 12 × log2(middle / first)
b = 12 × log2(end / first)
```

Rank the 28 table rows by Euclidean distance from `(a,b)`. Accept the nearest only at distance **below 2.45** and with a lead **greater than 0.60** over the runner-up. Missing pitches and ties produce `?`.

Group the resulting syllables by initial sound. An unknown initial consumes one position. Any lost syllable can disrupt later boundaries. Reset at each new turn and withhold automatic replies to uncertain text.

## Listening for mood

Droidspeak uses the same three regions of each whistle for a second purpose. The relative loudness of those regions communicates feeling. Pitch and the dictionary play no part in the mood calculation.

### Measure the emphasis

For each detected whistle, take three RMS measurements. Express each value in decibels as `20 × log10(max(RMS, 0.00000001))`. Round sample bounds to the nearest integer and exclude the upper endpoint.

| Symbol | Region | Portion of the detected whistle |
|---|---|---|
| A | Early | 7.5% to 22.0% |
| B | Middle | 40.5% to 56.5% |
| C | Late | 74.0% to 88.5% |

```text
S = C - A             change from start to finish
M = B - (A + C) / 2   emphasis in the middle
```

### Decide the mood

Apply the tests in order. Each inequality is strict. Values in the gaps give `unknown`. All thresholds are in dB.

| Mood | Delivery | Test |
|---|---|---|
| Excited | Two pulses | `M < -3.1` and `abs(S) < 3.2` |
| Curious | Swell toward the end | `S > 3.6` and `M > -1.8` |
| Grumpy | Start strong and fade | `S < -3.6` and `M > -1.8` |
| Calm | Even emphasis | `abs(S) < 2.7` and `-1.7 < M < 4.2` |

Every syllable in a turn must agree. A conflict or an uncertain syllable vote makes the whole mood `unknown`. Keep any words that were understood. A pitch error alone need not invalidate the mood.

In `voices.wav`, the first syllable gains about 8.7 dB for Pip, 8.2 dB for Rook and 9.2 dB for Brunt. The decoder reads all three as curious. Strong automatic gain control can flatten this cue.

[Listen to Rook ask the same question four ways](https://droidspeak.obscuretone.com/#moods). Calm glides between notes. Curious starts low and climbs. Excited jumps between registers in quick double pulses. Grumpy drops into a growl. The voice shifts each whistle as a whole, preserving the pitch intervals that spell the words.

## Giving a droid a voice

Play [the three voices](https://droidspeak.obscuretone.com/voices.mp3). Each droid asks `ka ku ti` with curious emphasis. Pip takes about 0.98 seconds, Rook 1.17 and Brunt 1.52. These figures include each take’s leading and trailing silence.

| Voice | Register | Duration factor | Sound |
|---|---:|---:|---|
| Pip | 2,450 Hz | 0.71 | Two birdlike whistles and a rising trill |
| Rook | 1,930 Hz | 0.95 | Smooth bends and quick trills over a lower tone |
| Brunt | 485 Hz | 1.37 | Gear teeth, piston strokes and bursts of air |

The register sets a pitch centre. The synthesizer adjusts the first note so the contour fits the voice. It scales the base duration by the voice factor, then adjusts for mood, position and take. Brunt carries pitch in the rate at which gear teeth strike the housing. The low motor runs at a different rate.

### Comparing versions

Choose [Compare versions](https://droidspeak.obscuretone.com/lab.html#versions) in the lab to play the original voice and the current one with the same words and mood. The original registers were 2,080 Hz for Pip, 1,650 Hz for Rook and 710 Hz for Brunt. Their duration factors were 0.77, 0.94 and 1.19 respectively.

The **Use original v0.3 voices** option changes the sound but keeps the 0.4 spelling rules. A receiver running 0.3 may report an unknown word when it hears a short form. Use both the original voice and full spellings to reproduce the 0.3 test recordings.

### Sound references

The design takes inspiration from the chirps, abrupt changes of register and long curved whistles associated with R2-D2. Two public excerpts informed the timing and pitch choices. They come from [The Sound Archive](https://www.thesoundarchive.com/starwars/R2D2-yeah.wav) and [WavSource](https://www.wavsource.com/movies/star_wars.htm). They may overlap.

In the first excerpt, 24 ms analysis windows spaced 10 ms apart gave a median dominant frequency near 1.92 kHz in active passages. The middle 80% fell around 1.14 to 2.44 kHz. This is a tuning clue from one short excerpt, with no claim to studio provenance.

All distributed voices are synthesized from scratch. Droidspeak is an independent project. Its meanings and mood assignments are original.

## Why 5,342 words

The vocabulary target comes from the size of a specific Klingon dictionary. The comparison concerns the number of entries. Droidspeak has its own sounds, word assignments, grammar and subject matter.

### The benchmark

Use the [boQwI’ database manifest, edition 2026.07.24b](https://github.com/De7vID/qawHaq/blob/92ad2f186f82994846df86ab8529b1f551bd9420/manifest.json) and its [pinned dictionary data](https://github.com/De7vID/klingon-assistant-data/tree/0f6018ece74a3f5a4b61ddcd4c7a28b010bb7fd0). In the 25 alphabetical source files, count dictionary records once each, retaining separate senses that share a spelling. Omit sentence records and bound affixes.

| Counting rule | Result |
|---|---:|
| All records in the alphabetical files | 5,782 |
| Sentence records excluded | 410 |
| Bound affix records excluded | 30 |
| Remaining lexical entries | 5,342 |
| Of these, entries containing whitespace | 917 |
| Single-word entries before merging spellings | 4,425 |
| Distinct single-word spellings after normalization | 3,901 |

The last count removes terminal periods, question marks and exclamation marks, preserves letter case and merges identical spellings. The release includes `benchmark.py` to reproduce these figures from the source checkout.

### What the match means

Droidspeak assigns **5,342 distinct acoustic spellings** to 5,342 English glosses. It has many terms for physical parts, navigation, sound, social interaction and everyday life. The short words favour common questions, help and movement.

This is an entry-count match to a dated snapshot. Counting only unique single words would give a smaller target. Neither count measures fluency, coverage of grammar or the size of a living language. No Klingon vocabulary or sample sentences are included in the Droidspeak dictionary.

## Building a compatible listener

The reference package works offline. Run `node build.cjs` in the `Droidspeak` folder with Node.js 18 or newer. Open `Droidspeak.html` in a browser or use Node directly. The engine needs no external packages. Keep `speech.js` and `lexicon.tsv` together.

### Say something and read it back

```js
const W = require('./speech.js')
const words = W.parse('my third leg jammed')
const clip = W.synthesise(words, 'Brunt', 'grumpy', 1)
const [turn] = W.listen(clip.pcm, W.RATE)
console.log(turn.form, turn.heard, turn.tone)
require('node:fs').writeFileSync('leg.wav',
  Buffer.from(W.wav(clip.pcm)))
```

The fourth argument selects a repeatable take. Expect `la-lu-ti ma-ru-li`, four words (`my third leg jammed`) and `grumpy`. Use `synthesiseFull` for the uncontracted form. Passing `true` as the fifth argument of either function selects the original voice.

`turn.units` and `turn.spans` index spoken groups. Here they pair “my third leg” and “jammed” with two sample ranges. `turn.syllables` and `turn.syllableSpans` give six individual notes and ranges. Each range includes its start and excludes its end. `turn.heard` expands the words for reply logic.

### Interoperability checks

| File under vectors/ | Expected content |
|---|---|
| `lexicon.wav` | The 16 short words in table order |
| `dialogue.wav` | The four turns in section 01 |
| `status.wav` | Body and path questions, with two faults |
| `everyday.wav` | Four turns containing longer words |
| `index.json` | Ordered answers, performance settings and SHA-256 hashes |

Feed each original 0.3 WAV to the listener without its answer key. Compare the recovered turn boundaries, ordered glosses and mood of each turn with the manifest. Voice recognition is outside the test. A compatible listener must recover all 28 turns in these files.

Run `node verify.cjs` to check those files, 192 isolated performances, 216 short sentences and twelve four-turn exchanges with alternating speaker levels. It also checks silence, a flat tone, incomplete words, malformed requests and conflicting stress.

## Bench results and the room test

These results use version 0.4 and digitally generated audio. A real droid adds speaker coloration, microphone processing, motor noise and reflections.

### Whole dictionary

`node check-lexicon.cjs` renders one take of every assigned word, rotating the voice and mood. It recovered the correct word and mood in **5,342 of 5,342** trials. This covers each entry once. It does not exhaust every pronunciation.

### What happens with noise

`node room-probe.cjs --details` tests 18 short sentences in three voices and four moods. Each condition uses the same 216 performances. A split or missing sentence fails all scores.

| Digital input | All words correct | Mood correct | Both correct |
|---|---:|---:|---:|
| Clean | 216 | 216 | 216 |
| White noise, 30 dB SNR | 216 | 216 | 216 |
| White noise, 20 dB SNR | 216 | 216 | 216 |
| Single reflection, 28 ms delay | 216 | 216 | 216 |

Noise level is based on RMS over the full clip, including pauses. The reflection is a delayed copy at 20% amplitude, tested separately. The earlier 0.3 run recovered 216 word sequences and 214 moods in that condition. A single delayed copy cannot reproduce room acoustics.

### Other digital checks

Short forms passed 600 clean trials and 240 simulated noisy captures. The streaming listener passed 648 test cases at 44.1 and 48 kHz. Ten simulated device pairs completed 16 turns each, including three pairs using the sound check.

### First physical test

1. Play the four reference WAVs through the installed speaker. Record with a second device at 0.5, 1 and 3 metres, keeping the entire turn and pauses.
2. Repeat with the droid facing away, with its fans running and with normal room conversation. Keep each recording and the expected transcript.
3. Count exact words, mood, missed turns and false answers separately. Add silence, television and unrelated whistles as negative controls.

Run the decoder with the drive system disconnected. Record failures before changing the thresholds. The present release has no measured speaker-to-microphone accuracy.

## The two-device sound check

Open the [sound check](https://droidspeak.obscuretone.com/#check) on two devices about half a metre apart in a quiet room. Use their speakers at a modest volume. Keep both tabs visible. Each device processes its own microphone signal. The messages travel through the air as whistles.

1. On the first device, select **Answer**, choose Brunt and leave the mood on **Automatic**. Press **Start answering** and allow microphone access.
2. On the second, select **Ask**, choose Pip and select **Can you hear me?** Press **Start asking** and allow microphone access.
3. Listen for `ka mi-lo-pi` and the reply `ki lo-la-pa`. The automatic reply sounds excited. The scripted workshop uses the same words with a grumpy delivery.
4. To try the travel dialogue, select **Rotate topics** on the asking device and **Low battery** on the answering one. Watch the caller propose the dock after a refusal.
5. Press **Stop and release mic** on both devices. Choose **Save log** on each before starting another run. Hiding the page also ends the session.

### What happens between turns

The microphone listener applies a 145 Hz high-pass filter and tests 10 ms blocks for periodic sound. It waits for 22 quiet blocks, retains up to 80 ms of context on each side of a candidate turn, then passes the clip to the decoder. One turn must contain an expected sequence of words. A clear answer can still have an unknown mood.

Each device pauses reception while sending and for another 160 ms after playback. The caller waits up to 5.1 seconds for a reply, repeats a missed question once and records a timeout if the second attempt also fails.

### Comparing the two logs

Match each sent line with the other device’s received words and mood. Count rejected sounds, retries and unanswered questions separately. Timestamps are relative to each device’s own start. The on-screen history shows the most recent 18 entries. Each JSON log covers the whole run.

**Replay a sent line** recreates the full take from the sender’s settings, even if playback stopped partway through. The site saves no microphone audio. Use a separate recording if you need to inspect the sound that reached the receiver.
