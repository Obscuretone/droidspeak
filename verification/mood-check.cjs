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

// Goertzel power at one frequency.
function powerAt(samples,hz){
 const c=2*Math.cos(2*Math.PI*hz/W.RATE);
 let a=0,b=0;
 for(let i=0;i<samples.length;i++){const v=samples[i]+c*a-b;b=a;a=v}
 return a*a+b*b-c*a*b;
}

// Peak of an 18 ms Hann window at a pitch landmark, in 5 Hz steps.
function pitch(pcm,[s,e],at=.142){
 const mid=Math.round(s+(e-s)*at),n=Math.round(W.RATE*.018);
 const window=Float64Array.from({length:n},(_,i)=>pcm[mid-n/2+i]*(1-Math.cos(2*Math.PI*i/n)));
 let peak=0,hz=0;
 for(let f=300;f<=4450;f+=5){
   const power=powerAt(window,f);
   if(power>peak){peak=power;hz=f}
 }
 return hz;
}

// Count active 12 ms frames with over 20% of their power outside ±180 Hz
// of the loudest whistle. A few fast bends are expected. The scratchy
// version with a second loud, detuned oscillator measured 26.6% here.
function scatteredFrames(pcm){
 const n=Math.round(.012*W.RATE),hop=Math.round(.003*W.RATE),step=W.RATE/2048;
 const hann=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1)));
 const frame=new Float64Array(n),bins=new Float64Array(1025);
 let active=0,scattered=0;
 for(let start=0;start+n<=pcm.length;start+=hop){
   let sum=0,squares=0;
   for(let i=0;i<n;i++){
     const x=pcm[start+i];
     sum+=x;squares+=x*x;frame[i]=x*hann[i];
   }
   if(squares/n-(sum/n)**2<=.04**2)continue;
   active++;
   let peak=0,total=0,away=0;
   for(let k=0;k<bins.length;k++){
     bins[k]=powerAt(frame,k*step);
     total+=bins[k];
     if(bins[k]>bins[peak])peak=k;
   }
   for(let k=0;k<bins.length;k++)if(Math.abs(k-peak)*step>180)away+=bins[k];
   if(away>.20*total)scattered++;
 }
 assert(active>0,'Rook was silent');
 return scattered/active;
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
   const scattered=scatteredFrames(pcm);
   assert(scattered<.12,`Rook lost whistle clarity in ${(100*scattered).toFixed(1)}% of active frames`);
 }
 const [even,rise,pulses,fade]=turns.map(t=>t.measures[0]);
 assert(Math.abs(even.slope)<2 && rise.slope>7 && pulses.center<-7 && fade.slope< -7);
 console.log('PASS',voice,'four deliveries of ka ku ti, opening Hz',calm[0],curious[0],excited[0],grumpy[0]);
}
