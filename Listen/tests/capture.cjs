'use strict';
const assert=require('node:assert/strict');
const W=require('../../Droidspeak/speech.js');
const C=require('../capture.js');
assert.equal(globalThis.WhistleCapture, C);
const phrases=['ask go dock','no battery low','ask body','path clear','yes go kitchen','ask you hear me','my third leg jammed','go','yes'];
let seed=414;
function noise(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 2*seed/4294967296-1; }
function resample(pcm,hz,gain,snr=0,hum=0){
  const n=Math.round(pcm.length*hz/W.RATE);
  const lead=Math.floor(.53*hz+noise()*.36*hz), tail=Math.floor(hz*.51);
  const out=new Float32Array(lead+n+tail);
  let energy=0;
  for(let i=0;i<n;i++){
    const p=i*W.RATE/hz,j=Math.floor(p),f=p-j;
    const x=((pcm[j]||0)*(1-f)+(pcm[j+1]||0)*f)*gain;
    energy+=x*x;
    out[lead+i]=x;
  }
  const ns=snr?Math.sqrt(3*energy/n)*10**(-snr/20):0;
  if(ns||hum)for(let i=0;i<out.length;i++)out[i]+=ns*noise()+hum*Math.sin(i*2*Math.PI*60/hz);
  return out;
}
function feed(c,x,size=2048) {
  for(let j=0;j<x.length;j+=size)c.push(x.subarray(j,j+size));
}
function run(hz,gain,snr=0,hum=0){
 let n=0,detected=0,okWords=0,okMood=0,misses=0;
 const got=[];
 const c=new C(hz,(pcm,rate)=>got.push(W.listen(pcm,rate)));
 for(let line of phrases)for(let voice of Object.keys(W.profiles))for(let mood of ['calm','curious','excited','grumpy']){
    const pcm=W.synthesise(line.split(' '),voice,mood,++n).pcm;
    const x=resample(pcm,hz,gain,snr,hum);
    got.length=0;
    feed(c,x,[1024,128,4096,776][n%4]);
    const exact=got.length===1,turn=got[0]?.length===1?got[0][0]:null;
    const w=exact&&turn?.heard?.join(' ')===line, m=exact&&turn?.tone===mood;
    if(exact)detected++;
    if(w)okWords++;
    if(m)okMood++;
    if(!(m&&w)&&++misses<=3)console.log('miss',n,voice,mood,line,got.map(arr=>arr.map(t=>[t.heard.join(' '),t.tone])));
 }
 console.log({hz,gain,snr,hum,n,detected,okWords,okMood});
}
function conversation(hz){
 const turns=W.exchange(['ask','go','kitchen'],{low:true});
 let heard=[];
 const c=new C(hz,(x,fs)=>heard.push(W.listen(x,fs).map(t=>t.heard.join(' ')).join('/')));
 for(let i=0;i<11;i++)feed(c,resample(W.join(turns),hz,10**(-.4*(i%5)),25),1281);
 console.log('conv',hz,heard.length,heard.filter((w,i)=>w!==turns[i%4].heard.join(' ')).slice(0,10));
 assert.equal(heard.length,44);
}
function background(hz) {
 let hits=0;
 const c=new C(hz,()=>hits++);
 const quiet=new Float32Array(hz);
 for(const sample of ['silence','noise','hum','sine','bursts','sweep']){
   const x=new Float32Array(hz*33);
   hits=0;
   let phi=0;
   for(let i=0;i<x.length;i++){
     const t=i/hz;
     phi+=2*Math.PI*(1e3+140*Math.sin(10*t))/hz;
     switch(sample){
       case 'noise': x[i]=.01*noise();break;
       case 'silence': x[i]=0;break;
       case 'hum': x[i]=.02*Math.sin(t*60*Math.PI*2)+.0001*noise();break;
       case 'sine': x[i]=.05*Math.sin(t*1850*Math.PI*2);break;
       case 'bursts': x[i]=(t%1)<.04?.12*Math.sin(phi):.001*noise();break;
       case 'sweep':x[i]=.02*Math.sin(phi);break;
     }
   }
   feed(c,x);feed(c,quiet);
   console.log('background',hz,sample,hits);
   assert.equal(hits,0);
 }
}
for(const hz of [44100,48000]){
 background(hz);conversation(hz);
 run(hz,.55);run(hz,.018,25);run(hz,.003,20);
}
