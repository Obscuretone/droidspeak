// Exercise the exported player's controls and the actual media it creates.
// In full-clip tests, only advance the audio element. The test never tells
// the player which line to show or how long the media should be.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const load=require('./mock-controls.cjs');
const W=require('../Droidspeak/speech.js');
const cast={
 voices:['Pip','Rook','Brunt'],
 workshop:['Pip','Brunt','Brunt','Pip','Brunt'],
 moods:['Rook','Rook','Rook','Rook'],
 dialogue:['Pip','Rook','Pip','Rook']
};
const clock=n=>'0:'+String(n).padStart(2,'0');
const seconds=wav=>(wav.length-44)/(2*W.RATE);
async function main(){
 const {dom,run,blobs}=load('index','#workshop');
 const {audio,play,identity,lines,time}=dom;
 assert.equal(identity.textContent,'Pip · curious');
 assert.equal(audio.src,undefined);
 const sound=async()=>Buffer.from(await blobs.get(audio.src).arrayBuffer());
 const advance=t=>{audio.currentTime=t;audio.emit('timeupdate')};
 const atEnd=duration=>{
   const total=clock(Math.round(duration));
   assert.equal(time.textContent,total+' / '+total);
 };
 for(const [i,[name,roles]] of Object.entries(cast).entries()){
   dom.list.children[i].onclick();
   assert.equal(run('tracks[selected][0]'),name);
   const src=audio.src,master=fs.readFileSync('Droidspeak/'+name+'.wav');
   const wav=await sound(),duration=seconds(wav),total=Math.round(duration);
   assert.equal(wav.compare(master),0,'One complete WAV must match the master');
   const decoded=W.listen(Float32Array.from({length:(wav.length-44)/2},(_,i)=>wav.readInt16LE(44+2*i)/32768));
   assert.equal(decoded.length,roles.length);
   assert.equal(audio.paused,false);
   const clocks=new Set();
   for(let frame=0;frame/60<duration;frame++){
     const t=frame/60;
     advance(t);
     assert.equal(audio.src,src,'The source changed between lines');
     assert.equal(time.textContent,clock(Math.floor(t))+' / '+clock(total));
     clocks.add(time.textContent);
     const j=decoded.findIndex(turn=>t>=turn.spans[0][0]/W.RATE&&t<turn.spans.at(-1)[1]/W.RATE);
     if(j<0)continue;
     const who=roles[j]+' · '+decoded[j].tone;
     assert.equal(identity.textContent,who);
     assert.equal(dom.solo['aria-label'],'Play only this line by '+roles[j]);
     assert.equal(dom.translation.textContent,'“'+decoded[j].line+'”');
     assert.equal(lines.children[j].textContent,who+'  '+dom.translation.textContent);
   }
   assert.equal(blobs.size,1);
   for(const t of [duration,duration+.001,11,11.5,15]){
     advance(t);atEnd(duration);
   }
   audio.finish();
   atEnd(duration);
   assert(play.innerHTML.endsWith('Replay'));
   play.onclick();assert.equal(time.textContent,'0:00 / '+clock(total));
   assert.equal(audio.currentTime,0);
   assert.equal(audio.src,src);
   assert.equal(identity.textContent.split(' · ')[0],roles[0]);
   assert(!audio.paused);
   console.log('PASS',name,duration.toFixed(6)+' s, one continuous source, all speakers, 60 fps, end, overshoot and replay.');
   if(name==='workshop'){
     assert.equal(wav.length,387498);
     assert.deepEqual([...clocks],Array.from({length:9},(_,n)=>clock(n)+' / 0:08'));
     console.log([...clocks].join(' → '));
     fs.writeFileSync('output/workshop-speakers.wav',wav);
     advance(4.635);play.onclick();
     assert(audio.paused);
     assert.equal(time.textContent,'0:04 / 0:08');
     assert.equal(identity.textContent,'Brunt · calm');
     for(const el of [dom.translation,dom.syllables])assert(!el.children.some(c=>c.classList?.contains('sounding')));
     assert(!lines.children[2].classList.contains('current'));
     play.onclick();assert(!audio.paused);
     assert.equal(audio.currentTime,4.635);
     assert.equal(audio.src,src);
     advance(5.90);assert.equal(identity.textContent,'Pip · curious');
     // A seek or stale end event cannot change sources or double count time.
     advance(4.15);audio.emit('ended');
     assert.equal(identity.textContent,'Brunt · calm');
     assert.equal(time.textContent,'0:04 / 0:08');
     assert.equal(audio.src,src);
     dom.pairTab.onclick();assert(audio.paused);
     dom.listenTab.onclick();assert(audio.paused);
   }
   for(let j=roles.length-1;j>=0;j--){
     lines.children[j].onclick();
     const solo=await sound(),span=seconds(solo);
     assert.equal(identity.textContent.split(' · ')[0],roles[j]);
     assert.equal(time.textContent,'0:00 / '+clock(Math.round(span)));
     const part=run('tracks[selected][6][turn]');
     const start=44+2*Math.round(part.offset*W.RATE);
     assert.equal(solo.subarray(44).compare(master.subarray(start,start+part.samples*2)),0);
     const [turn]=W.listen(Float32Array.from({length:(solo.length-44)/2},(_,i)=>solo.readInt16LE(44+2*i)/32768));
     assert.equal(turn.line,decoded[j].line);
     advance(.165);play.onclick();assert(audio.paused);
     play.onclick();assert.equal(audio.currentTime,.165);
     dom.solo.onclick();assert.equal((await sound()).compare(solo),0);
     assert.equal(audio.currentTime,0);
     advance(11);atEnd(span);audio.finish();atEnd(span);
     assert.equal(identity.textContent.split(' · ')[0],roles[j]);
     assert(play.innerHTML.endsWith('Play full clip'));
     if(name==='workshop'&&(j===2||j===3))fs.writeFileSync('output/workshop-'+roles[j].toLowerCase()+'.wav',solo);
   }
   play.onclick();
   assert.equal(audio.src,src);
   assert.equal(time.textContent,'0:00 / '+clock(total));
   assert.equal(blobs.size,roles.length+1);
 }
 for(const j of [3,0,2,1,0,1])dom.list.children[j].onclick();
 assert.equal(blobs.size,1);
 const good=audio.src;
 audio.currentSrc='blob:previous-clip';advance(11.25);assert.equal(time.textContent,'0:00 / 0:08');
 audio.currentSrc=good;audio.readyState=0;advance(11.25);assert.equal(time.textContent,'0:00 / 0:08');
 audio.readyState=4;
 for(const t of [-1,NaN,Infinity,0]){advance(t);assert.equal(time.textContent,'0:00 / 0:08')}
 assert.equal(identity.textContent,'Pip · curious');
 const original=audio.play;
 audio.play=()=>Promise.reject({name:'NotAllowedError'});
 lines.children[1].onclick();await Promise.resolve();
 assert(play.innerHTML.endsWith('Tap to continue'));
 assert.equal(identity.textContent,'Brunt · grumpy');
 const blocked=audio.src;
 audio.play=original;play.onclick();assert(!audio.paused);
 assert.equal(audio.src,blocked);
 let reject;
 audio.play=()=>new Promise((resolve,r)=>{reject=r});
 dom.solo.onclick();audio.play=original;dom.solo.onclick();
 reject({name:'NotAllowedError'});await Promise.resolve();
 assert(!run('needsTap'));
 assert(play.innerHTML.endsWith('Pause'));
 console.log('PASS independent line clocks and samples, pause/resume, switching, stale events, rejected playback and retry.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
