# Droidspeak 0.4 · experimental

Open **Droidspeak.html** locally in a modern browser with the volume turned down. It contains the full dictionary and audio engine. It works offline and never sends recordings anywhere.

1. **Play all** compares Pip, Rook and Brunt asking to go to the dock. Switch to **Compare moods** to hear one droid ask the same question four ways.
2. Under **Make a phrase**, type English glosses such as `my third leg jammed`. Select a voice and mood, play the result and save a WAV. Open **Search the dictionary** for 5,342 words and six short forms.
3. **Two droids in conversation** uses the words recovered from the sound to choose a response. Try the low battery, obstacle and body tilt switches. Readings are simulated. There is no control connection to a robot.
4. Under **Decode a recording**, open a saved WAV or one of the examples. The receiver recovers words and mood. It has no way to verify the identity of the speaker.

## Short forms

[Compare phrasing](https://droidspeak.obscuretone.com/lab.html#flow) plays Brunt’s full and short versions of “Yes, I hear you.” Both use the industrial voice, the same mood and take 2. Try either button, or choose **Play all**. The WAV button saves both versions. The composer, conversation controls, dictionary and listening room use the same pronunciation rules. Short forms are searchable by both meaning and sound.

The lab and workshop use six contractions. Each occupies one unused three-syllable spelling. A short form stands for the whole group, and its individual notes have no separate meaning. The opening question marker and “yes” stay audible.

| Words | Short form |
|---|---|
| you hear me | mi-lo-pi |
| I hear you | lo-la-pa |
| my third leg | la-lu-ti |
| you need help | lu-mo-tu |
| I need help | mu-li-tu |
| I love you | mo-lu-so |

This is an experimental language. Releases can change spellings. Both devices should run the same build. Keep a snapshot of a published release before making changes.

- `transcribe(words)` and `synthesise(words, voice, mood, take, classic)` use the same rule. Read from the left and match an exact three-word phrase where possible. The classic flag changes the voice only. Use `synthesiseFull` for the full-word comparison and the original reference fixtures.
- `listen` reads the acoustic spelling in `form`. The `units` and `spans` arrays index whole spoken units for replay. The `heard` array expands the words for translation and responses. `ki lo-la-pa` has two playable units and four English words. Use `replayBounds` on a synthesized span to include enough silence to measure the background.
- Each spelling must be unique across words and short forms. The initial syllable must signal its length. Before publishing, check spelling, synthesized sound, decoded units, expanded words and mood together. Unknown or incomplete questions must not elicit answers.
- Try [Can you hear me?](https://droidspeak.obscuretone.com/#check) to exchange `ka mi-lo-pi` and `ki lo-la-pa` through the speakers and microphones. This question is optional. The regular six-topic rotation still starts with the kitchen.

## The workshop scene

Play **workshop.wav** for a scripted exchange with two very different voices. The following table gives natural English readings of the recovered words. The droids do not speak the syllable labels aloud.

| Speaker | Delivery | Words | Reading |
|---|---|---|---|
| Pip | Curious | ASK YOU HEAR ME | Can you hear me? |
| Brunt | Grumpy | YES I HEAR YOU | Yes, I hear you. |
| Brunt | Calm | MY THIRD LEG JAMMED | My third leg is jammed. |
| Pip | Curious | ASK YOU NEED HELP | Do you need help? |
| Brunt | Excited | YES PLEASE | Yes, please! |

## Contents

- **Droidspeak.pdf** and **Droidspeak.md** contain the specification, pitch and mood rules, vocabulary benchmark and measured results.
- **lexicon.tsv** maps each English gloss to one original spelling, representative part of speech and topic. It opens in a spreadsheet as tab-separated UTF-8 text.
- **voices.wav** and **moods.wav** are the two listening comparisons. **vectors/** holds four additional audio tests with an answer key.
- **speech.js** implements the synthesizer, acoustic receiver, translator for stock sentences and response logic for seven questions. Other text is a word-by-word transcription.
- **benchmark.py** reproduces the entry count with a separate checkout of the source dictionary described in section 11. This optional check uses Python 3.

## Development

With Node.js 18 or later, run these commands in this directory. No dependencies are required.

```sh
node verify.cjs
node check-lexicon.cjs
node room-probe.cjs --details
```

After editing the engine, dictionary or HTML template, run `node build.cjs` to regenerate the offline lab and the four listening clips. The build checks each WAV by decoding its 16-bit PCM. Keep the published vectors unchanged for interoperability testing.

The draft was evaluated digitally. An installed speaker, microphone, motor noise and acoustic room conditions still need physical testing. The voices are original synthesized sounds. The project has no official franchise affiliation.

## Voice update

The default voices now use three separate synthesizers. Pip combines two whistles and a rising trill. Rook alternates short notes and smooth bends over a lower oscillator. Brunt encodes pitch in the rate at which gear teeth strike a steel housing. A low motor, piston strokes and a short blast of air accompany each gear change. [Hear Brunt in four moods](https://droidspeak.obscuretone.com/lab.html#brunt). The WAVs under `vectors/` preserve the original v0.3 test recordings.

Choose **Compare versions** for the same phrase, voice and mood twice. **Original** comes first, then **New**. The two-device player has a **Use original v0.3 voices** checkbox on each device. In JavaScript, pass `true` as the fifth argument of `synthesise` for the original renderer. Normal calls select the new renderer. The eighth argument of `exchange` works the same way.

From the project root, regenerate all four clips including `dialogue.wav` and the static site with Node, FFmpeg with libmp3lame, and Python. The WAVs in `vectors/` stay unchanged.

```sh
(cd Droidspeak && node build.cjs && node verify.cjs && node check-lexicon.cjs && node room-probe.cjs --details)
node Listen/build.cjs --audio
python3 -B Listen/export.py
node Listen/tests/capture.cjs
mkdir -p output
node verification/speaker-check.cjs
node verification/caption-check.cjs
node verification/paired-audio.cjs
```

Open `Droidspeak/Droidspeak.html` for the standalone lab. Only the seven files in `public/` belong in the site root. See [the listening room guide](../Listen/DEPLOY.md) for the two-device test.
