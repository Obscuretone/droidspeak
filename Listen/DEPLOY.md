# Droidspeak listening room

## Run the two-device test

Open the same HTTPS page on two devices in the same room. The Listen tab plays four samples without accessing the microphone. Select **Two devices** to speak and listen live.

1. Put the devices about half a metre apart. Use the speakers, start at modest volume, turn off Bluetooth headsets and keep both tabs visible.
2. On the phone select **Answer**, choose a voice and tap **Start answering**. Grant microphone access. Leave the simulated state set to **Low battery** for the first run.
3. On the laptop select **Ask**, choose another voice and tap **Start asking**. Grant microphone access.
4. Expect a trip proposal, a low battery refusal, a revised proposal to go to the dock, and acceptance. In **Rotate topics** mode, the conversation continues through battery, path, destination and body status. Change the mood or simulated state during a conversation. The controls apply to subsequent turns.
5. Compare the sent lines on one screen with the heard lines on the other. Each page shows its last 18 turns. Tap **Stop and release mic** on both. Switching tabs or hiding the page also stops the live listener.

For the original v0.3 room test, select **Use original v0.3 voices** on both devices. Repeat with it off for the updated voices. Keep the distance, devices, volume, roles and simulated state fixed between takes. Label both histories with the selected version. The [voice comparison](https://droidspeak.obscuretone.com/lab.html#versions) also plays the two versions side by side.

## Sound check and visualizer · v0.4

For a quick check, open [Can you hear me?](https://droidspeak.obscuretone.com/#check) on both devices, start Answer on the first and Ask on the second. The page never starts the microphone automatically. Both devices must use the same language version. The original voice switch changes timbre and leaves the current language in place.

The bars show the current spectrum from low to high frequencies. The thin line tracks elapsed time. `Listen/build.cjs` renders the scene, verifies each take against the corresponding section of the downloadable MP3 and measures 64 bands every 10 ms with `Listen/spectrum.cjs`. The entire clip plays as one continuous WAV. The elapsed time, progress, speaker, captions and bars follow its media clock. The idle preview uses a frame from the first note. Rebuild the HTML when changing any MP3. The visualizer uses no microphone or additional audio routing.

To verify the rendered bars, run `node verification/spectrum-check.cjs --video` from the project root with FFmpeg and `@napi-rs/canvas` available to Node. It exercises the exported drawing code and writes a synchronized canvas recording to `output/workshop-spectrum.mp4`. The test uses a simulated media clock and does not open a browser.

## Captions and reviewing a run

[The jammed third leg](https://droidspeak.obscuretone.com/#workshop) opens without starting playback. Pip asks whether Brunt can hear. Brunt answers and then explains the jam in a second line. Pip offers help and Brunt accepts. **Play line** plays only the line on screen. **Read along or play a single line** lets you pick a different turn. **Play full clip** returns to the start after a single line finishes.

Each turn in `Droidspeak/scenes.cjs` supplies both its speaker label and the voice used to generate the audio. **Play line** plays a slice of the same recording. The slice has its own elapsed time and duration, starting at zero. Its position in the scene is used only to locate caption cues and spectrum measurements. A blocked play request leaves the same recording loaded for **Tap to continue**. English and syllable highlights clear between notes. `Listen/cues.cjs` checks the English divisions against the decoded reading. Update these divisions if a phrase or contraction changes.

Run `make test` from the project root. It checks that a full play uses one source, compares each WAV against the master and exercises the player at 60 frames per second with a simulated media clock. The workshop contains 193,727 samples at 24 kHz. It must finish at **0:08 / 0:08** and replay from zero. To produce an offline timing preview, run `node verification/caption-check.cjs --video` with `@napi-rs/canvas` available. This writes `output/workshop-speakers.mp4`. For an actual playback check, pass an existing Playwright page at `/#workshop` to the function exported by `verification/live-workshop.cjs`. It observes the browser’s decoded audio and visible labels and saves screenshots under `output/`.

For a two-device trial, stop both microphones. Each device shows **Last run**. Select a sent line and press the audio control to hear it again. This generates the whole take from the original settings, even when the line was interrupted. It cannot replay what the microphone heard. Select **Save log** on each device before starting a new run or closing the page.

- The local JSON includes the starting settings, role, audio sample rate, time in milliseconds from connection, words, spelling, mood and meaning. Sent entries include the synthesis settings and whether playback finished. The last 18 turns stay on screen. The log covers the full run.
- A retry records the automatic second attempt. Unanswered means both reply deadlines expired. Unmatched sounds are captured segments that failed validation. A valid line can still have an unclear mood.
- Neither device can know whether the other heard it correctly from its own log alone. Match sent entries on one side to heard entries on the other. Look at words and mood separately. The local clocks start at different times. The JSON never includes microphone samples or generated audio, and nothing is uploaded.

## Deployment on a VPS

The **public** directory is the complete static website. Serve its contents at the root of an HTTPS hostname or inside a directory whose URL ends with a slash. Only this directory belongs in the site’s document root. The server should handle byte-range requests and return audio/mpeg for MP3 files. No runtime, shared database, WebSocket service, external API or secret is needed.

A minimal Caddy example for a dedicated subdomain follows. Replace the example hostname and path and use existing access controls if this should stay private. The static files themselves have no login.

```
droidspeak.example.com {
    root * /srv/droidspeak/public
    header Permissions-Policy "microphone=(self), camera=()"
    file_server
}
```

Safari and Chrome require HTTPS to use the microphone on a remote host. Use a top-level tab. An embedded browser or an iframe may block access. If another policy disables inline scripts, allow the exact inline code with hashes or externalize the scripts before deploying.

The server delivers the HTML, files and sample recordings. Both the microphone and the generated live speech stay local. There are no uploads, background recording or remote commands. A real microphone can still hear others in the room. Echo, background speech and device audio processing affect the results.

## Source and checks

The sibling **Droidspeak** folder holds the acoustic engine, vocabulary and reference tests. **Listen** contains the listening room source. With Node.js 18+, FFmpeg with libmp3lame and Python 3, run these commands from the project root.

```sh
(cd Droidspeak && node build.cjs)
node Listen/build.cjs --audio
python3 Listen/export.py
HOST=127.0.0.1 node Listen/serve.cjs
```

The local preview listens on port 3000. The static version in **public** includes the offline lab and the current specification.

The streaming tests in `node Listen/tests/capture.cjs` need no dependencies. For the browser tests, make Playwright and a local Chromium executable at /usr/bin/chromium available. With the local server running, run each script in **Listen/tests** named **listen.cjs**, **mic-denied.cjs** and **pair.cjs** in a separate terminal. The pair test bridges PCM between two browser contexts with simulated microphones. The actual website contains no such bridge. Its only link between devices is acoustic.
