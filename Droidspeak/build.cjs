// Rebuild the self-contained lab and examples with Node.js 18 or newer.
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const W=require('./speech.js');
const read=f=>fs.readFileSync(f,'utf8');
const html=read('source/lab.html.in')
  .replaceAll('/*VERSION*/',W.version)
  .replace('/*ENGINE*/',()=>read('speech.js'))
  .replace('/*LEXICON*/',()=>read('lexicon.tsv'));
fs.writeFileSync('Droidspeak.html',require('./source/project.cjs')(html,'Droidspeak.pdf'));
// Render a fresh dialogue for the site while keeping the four original
// reference vector WAVs byte-identical to the handoff.
const scenes=require('./scenes.cjs');
for (const [name,lines] of Object.entries(scenes)){
  const x=W.join(lines.map(([text,v,m,t])=>W.synthesise(W.parse(text),v,m,t)));
  const bytes=Buffer.from(W.wav(x));
  const samples=Float32Array.from({length:x.length},(_,i)=>bytes.readInt16LE(44+i*2)/32768);
  const decoded=W.listen(samples).map(t=>[t.heard.join(' '),t.tone,t.form]);
  assert.deepEqual(decoded,lines.map(([text,v,m])=>[text,m,W.transcribe(W.parse(text))]));
  fs.writeFileSync(name+'.wav',bytes);
  console.log('Decoded',name,decoded);
}
