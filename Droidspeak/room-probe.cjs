#!/usr/bin/env node
// Run from the release folder: node room-probe.cjs [--details]
// To use an alternate engine set DROID_SPEECH to the path of its speech.js.
// Digital stress probe only. This does not simulate an entire room or microphone.
'use strict';
const path = require('node:path');
const engine = require.resolve(path.resolve(process.env.DROID_SPEECH || 'speech.js'));
const tx = require(engine);
delete require.cache[engine];
const rx = require(engine);
const hz = tx.RATE, delay = Math.round(0.028 * hz);
const voices = Object.keys(tx.profiles);
const moods = ['calm','curious','excited','grumpy'];
const sentences = [
  'ask go kitchen','ask go dock','ask go window',
  'yes go kitchen','yes go dock','yes go window',
  'ask battery','ask body','ask path',
  'battery low','battery good','body level','body tilted','path clear','path blocked',
  'no battery low','no body tilted','no path blocked'
];
const conditions = ['Clean','Noise 30 dB SNR','Noise 20 dB SNR','Echo 28 ms x 0.20'];
const counts = conditions.map(() => ({words:0,mood:0,both:0}));

// Uniform pseudorandom white noise. Reuse the same draw at each SNR for a clip.
// Match realized RMS over all samples, including leading, internal and trailing gaps.
function noiseFor(x,seed) {
  let noiseEnergy = 0, signalEnergy = 0;
  const n = new Float64Array(x.length);
  for(let i=0;i<n.length;i++){
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    n[i] = (seed >>> 0)/2147483648 - 1;
    noiseEnergy += n[i]*n[i];
    signalEnergy += x[i]*x[i];
  }
  const gain = Math.sqrt(signalEnergy/noiseEnergy);
  return db => {
    const scale = gain * 10**(-db/20);
    return x.map((s,i) => s + scale*n[i]);
  };
}

// One dry clip per combination. All conditions use floating-point audio with
// no clipping, peak normalization or quantization. The existing end silence
// accommodates the reflection, so the duration stays constant.
let total = 0;
for(const text of sentences) for(const voice of voices) for(const mood of moods){
  const take = 1001 + total++;
  const {pcm:x} = tx.synthesise(text.split(' '),voice,mood,take);
  const noisy = noiseFor(x,0x9e3779b9 ^ take);
  const echo = x.map((s,i) => s + (i>=delay ? 0.20*x[i-delay] : 0));
  const clips = [x,noisy(30),noisy(20),echo];
  for(let i=0;i<clips.length;i++){
    const phrases = rx.listen(clips[i],hz);
    const single = phrases.length === 1;
    const wordsOK = single && phrases[0].heard.join(' ') === text;
    const moodOK = single && phrases[0].tone === mood;
    counts[i].words += Number(wordsOK);
    counts[i].mood += Number(moodOK);
    counts[i].both += Number(wordsOK && moodOK);
    if(process.argv.includes('--details') && !(wordsOK && moodOK)){
      const got = phrases.map(p => p.heard.join(' ')+' / '+p.tone).join(' | ');
      console.error(conditions[i], take, voice, text, '/', mood, '=>', got || '(no phrases)');
    }
  }
}
console.log(sentences.length+' sentences x '+voices.join('/')+' x '+moods.length+
            ' moods = '+total+' clips per condition at '+hz+' Hz');
const score = n => (n+'/'+total+' ('+(100*n/total).toFixed(1)+'%)').padStart(18);
console.log('Condition'.padEnd(20)+['All words','Mood','Both'].map(k=>k.padStart(18)).join(''));
counts.forEach((c,i) => console.log(conditions[i].padEnd(20)+score(c.words)+score(c.mood)+score(c.both)));
console.log('A missing or extra phrase fails every score. Simulated digital audio only.');
