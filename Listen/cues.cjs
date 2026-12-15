// Time the English reading by acoustic unit, and the spelling by individual note.
// A contraction like lo-la-pa is one unit. Its notes do not translate separately.
'use strict';
const assert=require('node:assert/strict');
const W=require('../Droidspeak/speech.js');
const readings={
 'ask go dock':['Shall we','go','to the dock?'],
 'ask go kitchen':['Shall we','go','to the kitchen?'],
 'no battery low':['No.','My battery','is low.'],
 'yes go dock':['Yes,','let’s go','to the dock.'],
 'ask you hear me':['Can','you hear me?'],
 'yes i hear you':['Yes,','I hear you.'],
 'my third leg jammed':['My third leg','is jammed.'],
 'ask you need help':['Do','you need help?'],
 'yes please':['Yes,','please!']
};
module.exports=function cues(pcm,scene){
 const lines=W.listen(pcm);
 assert.equal(lines.length,scene.length,'Unexpected number of spoken turns');
 const seconds=sample=>sample/W.RATE;
 return lines.map((t,i)=>{
   const [expected,voice,mood,take]=scene[i];
   const text=t.heard.join(' '),chunks=readings[text];
   assert.deepEqual([text,t.tone,t.form],[expected,mood,W.transcribe(W.parse(expected))]);
   assert(chunks&&chunks.length===t.units.length,'Missing English timing for '+text);
   assert.equal(chunks.join(' '),t.line,'Caption differs from decoded English');
   const parts=t.spans.map(([start,end],j)=>[seconds(start),seconds(end),chunks[j]]);
   const notes=t.syllableSpans.map(([start,end],j)=>[seconds(start),seconds(end),t.syllables[j]]);
   assert.equal(notes.map(n=>n[2]).join('-'),t.form.replaceAll(' ','-'));
   return {voice,mood,take,words:t.heard,text:t.line,parts,notes};
 });
};
