// Run after the static export, from the repository root.
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const W=require('../Droidspeak/speech.js');
const base='https://github.com/Obscuretone/droidspeak';
const allowed=['index.html','lab.html','spec.pdf','workshop.mp3','voices.mp3','moods.mp3','dialogue.mp3'];
assert.deepEqual(fs.readdirSync('public').sort(),allowed.sort());
for(const name of ['index','lab']){
 const page=fs.readFileSync('public/'+name+'.html','utf8');
 assert.ok(page.includes('Droidspeak v'+W.version+' specification'));
 assert.equal(page.split('href="'+base+'"').length-1,2);
 assert.ok(page.includes('class="github-corner" href="'+base+'"'));
 assert.ok(page.includes('href="spec.pdf"'));
 assert.ok(page.includes(W.lexicon.size.toLocaleString('en-US')+' words · '+W.alphabet.length+' syllables · '+W.phrases.size+' short forms'));
 assert.ok(page.includes('<code>'+W.transcribe(W.parse('yes i hear you'))+'</code>'));
 assert.doesNotMatch(page,/Original v0\.3 specification|<!--SPEC-->|<!--CORNER-->|\/\*PROJECT_STYLE\*\/|kit\.zip/);
 assert.doesNotMatch(page,/<(?:img|script|iframe|audio)\b[^>]*\bsrc="https?:/i);
}
assert.equal(fs.readFileSync('public/spec.pdf').compare(fs.readFileSync('Droidspeak/Droidspeak.pdf')),0);
assert.ok(fs.readFileSync('Droidspeak/Droidspeak.md','utf8').includes(W.version));
console.log('PASS both GitHub corners, v'+W.version+' spec, sound example, seven static files and matching PDF');
