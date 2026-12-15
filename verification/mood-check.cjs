// Test the sound of the exported comparison without trusting the synth's
// pitch parameters. The old register limit flattened Rook's opening note.
'use strict';
const assert=require('node:assert/strict');
const load=require('./mock-controls.cjs');
const W=require('../Droidspeak/speech.js');
const order=['calm','curious','excited','grumpy'];
const player=load('index','#moods'),lab=load('lab','#moods');
assert.equal(player.run('tracks[selected][0]'),'moods');
assert.equal(lab.dom.mode.value,'mood');

// Peak of an 18 ms Hann window at a pitch landmark, in 5 Hz steps.
function pitch(pcm,[s,e],at=.142){
 const mid=Math.round(s+(e-s)*at),n=Math.round(W.RATE*.018);
 const window=pcm.slice(mid-n/2,mid+n/2).map((v,i)=>v*(1-Math.cos(2*Math.PI*i/n)));
 let peak=0,hz=0;
 for(let f=300;f<=4450;f+=5){
   const c=2*Math.cos(2*Math.PI*f/W.RATE);
   let a=0,b=0;
   for(const sample of window){const v=sample+c*a-b;b=a;a=v}
   const power=a*a+b*b-c*a*b;
   if(power>peak){peak=power;hz=f}
 }
 return hz;
}
const interval=(a,b)=>12*Math.log2(a/b);
for(const voice of Object.keys(W.profiles)){
 lab.dom.mVoice.value=voice;
 lab.dom.mVoice.onchange();
 const pcm=lab.run('mix');
 const turns=W.listen(pcm);
 assert.deepEqual(turns.map(t=>t.tone),order);
 for(const t of turns)assert.equal(t.form,'ka ku ti');
 const [calm,curious,excited,grumpy]=turns.map(t=>t.syllableSpans.map(span=>pitch(pcm,span)));
 assert(interval(excited[0],calm[0])>2,voice+' needs a higher excited attack');
 assert(interval(curious[2],calm[2])>2,voice+' lost the curious lift');
 assert(interval(calm[2],grumpy[2])>2,voice+' lost the grumpy fall');
 if(voice==='Rook'){
   // Keep the held whistles in Rook's register even at the mood extremes.
   // Brief swoops between the three landmarks are free to go outside it.
   const hz=turns.flatMap(t=>t.syllableSpans.flatMap(span=>
     [.142,.486,.840].map(at=>pitch(pcm,span,at))));
   assert(Math.min(...hz)>780 && Math.max(...hz)<3100,'Rook left the astromech register');
 }
 const [even,rise,pulses,fade]=turns.map(t=>t.measures[0]);
 assert(Math.abs(even.slope)<2 && rise.slope>7 && pulses.center<-7 && fade.slope< -7);
 console.log('PASS',voice,'four deliveries of ka ku ti, opening Hz',calm[0],curious[0],excited[0],grumpy[0]);
}
