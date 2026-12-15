#!/usr/bin/env node
// Droidspeak 0.3 reference tests. Node 18+; no packages, browser or network.
// From the release directory: node verify.cjs
// Maintainers only: node verify.cjs --write rebuilds the WAVs and manifest.
// DROID_SPEECH may point to an alternate speech.js when testing in a scratch folder.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const name = process.env.DROID_SPEECH || 'speech.js';
const moduleFile = require.resolve(path.resolve(name));
const tx = require(moduleFile);
delete require.cache[moduleFile];
const rx = require(moduleFile); // No sender state in the receiver.
const vectors = path.resolve('vectors');
const version = '0.3', rate = 24000;
const voices = Object.keys(tx.profiles);
const moods = ['calm', 'curious', 'excited', 'grumpy'];
const words = 'ask yes no go kitchen dock window battery low good body level tilted path clear blocked'.split(' ');
const phrases = [
  'ask go kitchen','ask go dock','ask go window',
  'yes go kitchen','yes go dock','yes go window',
  'ask battery','ask body','ask path',
  'battery low','battery good','body level','body tilted','path clear','path blocked',
  'no battery low','no body tilted','no path blocked'
];
assert.equal(tx.RATE, rate);
assert.deepEqual(Object.keys(tx.roots).sort(), words.slice().sort());
assert.deepEqual(Object.keys(tx.moods).sort(), moods.slice().sort());
assert.deepEqual(voices,['Pip','Rook','Brunt']);
assert.ok(process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === '--write'),
  'Usage: node verify.cjs [--write]');

// Expected words and moods come from this script, never from listening to the WAV.
function cue(text, tone, voice, take) {
  return {words:text.split(' '), tone, voice, take};
}
const plans = {
  'lexicon.wav': words.map((w,i) => cue(w, moods[i%4], voices[i%voices.length], i)),
  'dialogue.wav': [
    cue('ask go kitchen', 'curious', 'Pip', 0),
    cue('no battery low', 'grumpy', 'Rook', 1),
    cue('ask go dock', 'curious', 'Pip', 2),
    cue('yes go dock', 'excited', 'Rook', 3)
  ],
  'everyday.wav': [
    cue('hello friend', 'excited', 'Pip', 8),
    cue('i need help', 'grumpy', 'Brunt', 9),
    cue('ask you need help', 'curious', 'Rook', 10),
    cue('my left wheel stuck', 'calm', 'Brunt', 11)
  ],
  'status.wav': [
    cue('ask body', 'curious', 'Pip', 4),
    cue('body tilted', 'calm', voices.at(-1), 5),
    cue('ask path', 'excited', 'Pip', 6),
    cue('path blocked', 'grumpy', voices.at(-1), 7)
  ]
};
const sha256 = data => createHash('sha256').update(data).digest('hex');
function renderVectors(turns) {
  return tx.join(turns.map(t => tx.synthesiseFull(t.words.slice(), t.voice, t.tone, t.take, true)));
}

// Read exactly the canonical 44-byte header emitted by the reference writer.
// Only PCM and sample rate reach the two listeners.
function receive(data) {
  assert.ok(data.length >= 44 && data.length % 2 === 0);
  assert.equal(data.toString('ascii',0,4), 'RIFF');
  assert.equal(data.toString('ascii',8,16), 'WAVEfmt ');
  assert.equal(data.toString('ascii',36,40), 'data');
  assert.equal(data.readUInt32LE(4), data.length - 8);
  assert.equal(data.readUInt32LE(16), 16);
  assert.equal(data.readUInt16LE(20), 1, 'linear PCM');
  assert.equal(data.readUInt16LE(22), 1, 'mono');
  const hz = data.readUInt32LE(24);
  assert.equal(hz, rate);
  assert.equal(data.readUInt32LE(28), 2*hz);
  assert.equal(data.readUInt16LE(32), 2);
  assert.equal(data.readUInt16LE(34), 16);
  assert.equal(data.readUInt32LE(40), data.length - 44);
  const pcm = new Float32Array((data.length - 44)/2);
  for(let i=0;i<pcm.length;i++) pcm[i] = data.readInt16LE(44 + 2*i)/32768;
  return rx.listen(pcm,hz);
}
function check(data, turns, context) {
  const actual = receive(data).map(t => [t.heard.join(' '), t.tone]);
  const expected = turns.map(t => [t.words.join(' '), t.tone]);
  assert.deepEqual(actual,expected,context);
}
function pack(pcm) { return Buffer.from(tx.wav(pcm)); }
function writeVectors() {
  const files = [];
  for(const [file,turns] of Object.entries(plans)){
    const data = pack(renderVectors(turns));
    check(data, turns, 'Could not verify candidate '+file);
    files.push({file,data,turns});
  }
  const manifest = {version, hz:rate, encoding:'PCM_S16LE', channels:1,
    files:files.map(({file,data,turns}) => ({
      file, sha256:sha256(data), samples:(data.length-44)/2, turns
    }))
  };
  fs.mkdirSync(vectors,{recursive:true});
  for(const {file,data} of files) fs.writeFileSync(path.join(vectors,file), data);
  fs.writeFileSync(path.join(vectors,'index.json'),JSON.stringify(manifest,null,2)+'\n');
}
function checkVectors() {
  const m = JSON.parse(fs.readFileSync(path.join(vectors,'index.json'),'utf8'));
  assert.deepEqual([m.version,m.hz,m.channels,m.encoding],[version,rate,1,'PCM_S16LE']);
  assert.deepEqual(m.files.map(e=>e.file).sort(),Object.keys(plans).sort());
  for(const item of m.files){
    const data = fs.readFileSync(path.join(vectors, item.file));
    assert.equal(sha256(data),item.sha256,'SHA-256 mismatch for '+item.file);
    assert.equal(sha256(pack(renderVectors(item.turns))),item.sha256,'Classic voice drift in '+item.file);
    assert.equal((data.length - 44)/2, item.samples);
    assert.deepEqual(item.turns, plans[item.file]);
    check(data, item.turns, item.file);
    console.log('PASS', item.file, item.turns.length, 'turns, SHA-256 verified');
  }
}
function checkSynthesis() {
  let n=0;
  for(const line of [...words,...phrases]){
    for(const voice of voices) for(const tone of moods){
      const turn = cue(line,tone,voice,101 + n++);
      const x = tx.synthesise(turn.words,turn.voice,turn.tone,turn.take).pcm;
      check(pack(x),[turn],JSON.stringify(turn));
    }
  }
  const count = voices.length * moods.length;
  console.log('PASS', words.length*count, 'isolated words and', phrases.length*count, 'phrases across', voices.length, 'voices and', moods.length, 'moods');
  for(const [file,base] of Object.entries(plans).slice(1)){
    // Alternate the quieter speaker. Vary tone independently of the semantics.
    for(let i=0;i<4;i++){
      const turns = base.map((t,k) => cue(t.words.join(' '),moods[(i+k)%4],t.voice,501+i*4+k));
      const clips = turns.map((t,k) => {
        const {pcm} = tx.synthesise(t.words.slice(),t.voice,t.tone,t.take);
        return {pcm:(i+k)%2 ? pcm.map(x=>x*0.25) : pcm};
      });
      check(pack(tx.join(clips)),turns,file+' unequal levels '+i);
    }
  }
  console.log('PASS 12 four-turn exchanges at 4:1 gain ratio');
}
function checkBoundaries() {
  const probe = pack(Float32Array.of(-1,-0.25,0,0.25,1));
  assert.deepEqual(Array.from({length:5},(_,i)=>probe.readInt16LE(44+i*2)),[-32767,-8192,0,8192,32767]);
  assert.deepEqual(receive(pack(new Float32Array(rate))),[],'silence');
  const flat = Float32Array.from({length:rate/2},(_,i) => 0.32*Math.sin(2*Math.PI*800*i/rate));
  assert.ok(receive(pack(flat)).every(t=>t.heard.every(w=>w==='?')),'flat tone cannot be a known word');
  for(const bad of [[], ['ask'], ['ask','?'], ['ask','go'], ['ask','go','low'], ['ask','body','dock']]){
    assert.deepEqual(rx.reply(bad,{}),[],'invalid request elicited a response: '+bad);
  }
  assert.deepEqual(rx.reply(['ask','you','need','help'],{}),[]);
  assert.deepEqual(rx.reply(['ask','go','kitchen'],{low:true,tilt:true,block:true}),['no','body','tilted']);
  assert.deepEqual(rx.reply(['ask','go','dock'],{low:true,block:true}),['no','path','blocked']);
  assert.deepEqual(rx.reply(['ask','go','dock'],{low:true}),['yes','go','dock']);
  assert.equal(rx.transcribe(['i','need','help']), 'mu-li-tu');
  assert.deepEqual(rx.reply(['ask','you','hear','me'],{}),['yes','i','hear','you']);
  assert.deepEqual(rx.reply(['ask','you','hear'],{}),[]);
  assert.deepEqual(rx.reply(['ask','you','hear','me','please'],{}),[]);
  assert.deepEqual(rx.reply(['ask','you','hear','?'],{}),[]);
  for (let word of ['i','friend']){
    const x = tx.synthesise([word],'Rook','calm',1).pcm;
    const first=rx.listen(x)[0].syllables[0];
    assert.equal(first,rx.transcribe([word]).split('-')[0]);
    assert.deepEqual(rx.decode(x.slice(0,Math.round(rate*.29))),['?'],'Truncated word');
  }
  // Present conflicting stresses inside one phrase. Keep the two word contours.
  const parts=['battery','low'].map((w,i)=>{
    const {pcm,spans} = tx.synthesise([w], 'Rook', i?'grumpy':'curious', 605+i);
    return pcm.slice(...spans[0]);
  });
  const gap = Math.round(rate*.09), x = new Float32Array(parts[0].length + parts[1].length + 3*gap);
  x.set(parts[0],gap);
  x.set(parts[1],2*gap + parts[0].length);
  check(pack(x), [cue('battery low','unknown','Rook',0)],'conflicting stress');
  console.log('PASS signed PCM, silence, flat tone, malformed requests and conflicting stress');
}
if(process.argv[2]==='--write')writeVectors();
checkVectors();
checkSynthesis();
checkBoundaries();
console.log('All digital checks passed. Physical speakers and microphones were not tested.');
