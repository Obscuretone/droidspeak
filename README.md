# Droidspeak

Pip chirps a question. Brunt answers with the sound of gears changing speed. You can [hear the exchange](https://droidspeak.obscuretone.com/#workshop), play each line on its own, or [make your own phrase](https://droidspeak.obscuretone.com/lab.html).

Droidspeak is an experimental language for machines that talk through speakers and microphones. The receiver gets a waveform and its sample rate. It measures changes in pitch to recover the words and changes in loudness to recover the mood. Both devices do the work locally. No message relay is involved.

[Read the v0.4 specification](Droidspeak/Droidspeak.md) · [Download the PDF](https://droidspeak.obscuretone.com/spec.pdf) · [Browse the dictionary](Droidspeak/lexicon.tsv)

## What does a whistle mean?

| Speaker | Sound | English |
| --- | --- | --- |
| Pip, curious | `ka mi-lo-pi` | Can you hear me? |
| Brunt, grumpy | `ki lo-la-pa` | Yes, I hear you. |
| Brunt, calm | `la-lu-ti ma-ru-li` | My third leg is jammed. |
| Pip, curious | `ka lu-mo-tu` | Do you need help? |
| Brunt, excited | `ki ra-li` | Yes, please! |

The first whistle in a word tells the listener how many syllables to expect. A single syllable can mean “yes” (`ki`). Three syllables can stand for an entire phrase, such as “I hear you” (`lo-la-pa`). [Compare the full and short versions](https://droidspeak.obscuretone.com/lab.html#flow).

The vocabulary has 5,342 entries and six short forms built from 28 syllables. Pip, Rook and Brunt can each deliver the same words in four moods. The player knows who spoke a scripted line. A microphone recording carries no verified speaker identity.

[Hear Rook ask the same question four ways](https://droidspeak.obscuretone.com/#moods) or [compare the moods in another voice](https://droidspeak.obscuretone.com/lab.html#moods). Each delivery moves whole whistles up or down in pitch. The intervals inside them still spell the same words.

## Try two devices

1. Open the [sound check](https://droidspeak.obscuretone.com/#check) on a phone and a laptop. Start with low speaker volume, about half a metre apart.
2. Choose **Answer** on the phone and **Ask** on the laptop. Pick different voices. Start the answering device first and grant microphone access on each device.
3. Compare **Sent** on one screen with **Heard** on the other. Press **Stop** to release the microphones. You can save each device’s event log locally. The logs contain no microphone audio.

The supplied conversations are scripted. The live responder handles a few questions and simulated conditions. It cannot hold a general conversation or control motors. Digital round trips and simulated microphones work. Physical accuracy in a room still needs measurement.

## Generate and decode a line

Run this from the repository root with Node.js 18 or newer.

```js
const W = require('./Droidspeak/speech.js');
const words = W.parse('yes i hear you');
const { pcm, form } = W.synthesise(words, 'Brunt', 'grumpy', 2);
const [heard] = W.listen(pcm, W.RATE);
console.log(form, heard.line, heard.tone);
// ki lo-la-pa  Yes, I hear you.  grumpy
```

## Build and test

Use Node.js 18+, Python 3 and FFmpeg with libmp3lame. The site has no package install step. Run `make build` from the repository root, or run these commands directly.

```sh
(cd Droidspeak && node build.cjs)
node Listen/build.cjs --audio
python3 -B Listen/export.py
```

Open `Droidspeak/Droidspeak.html` for the standalone voice lab. To serve both pages locally, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public`. For two physical devices, serve only `public/` over HTTPS. See the [listening room guide](Listen/DEPLOY.md) for microphone setup and troubleshooting.

- `make test` builds the site, checks the original WAV fixtures and tests the player’s audio, labels and captions.
- `make test-all` also exercises all 5,342 entries, streaming capture and ten simulated device pairings.
- `make spec` rebuilds the PDF from Markdown with Python and ReportLab 4.x. The PDF is included so a regular site build can run without ReportLab.

The [engine notes](Droidspeak/README.md) cover synthesis, phrase contraction and the v0.3 comparison voices. The [GitHub corner](https://github.com/tholman/github-corners) is by Tim Holman. Its MIT notice is in the [SVG](Droidspeak/source/github-corner.svg).
