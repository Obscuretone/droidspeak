// Play the exported player through its media events. Verify the actual WAV
// assigned to the media element before each note, independently of captions.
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
async function main(){
 const {dom,run,blobs}=load('index','#workshop');
 const {audio,play,identity,lines}=dom;
 assert.equal(identity.textContent,'Pip · curious');
 assert.equal(audio.src,undefined);
 const sound=async()=>Buffer.from(await blobs.get(audio.src).arrayBuffer());
 for(const [i,[name,roles]] of Object.entries(cast).entries()){
  dom.list.children[i].onclick();
  assert.equal(run('tracks[selected][0]'),name);
  const master=fs.readFileSync('Droidspeak/'+name+'.wav');
  let offset=44;
  const wavs=[];
  for(const [j,who] of roles.entries()){
   assert.equal(audio.paused,false);
   assert.equal(run('turn'),j);
   assert.equal(identity.textContent.split(' · ')[0],who);
   assert.equal(dom.solo['aria-label'],'Play only this line by '+who);
   const src=audio.src;
   const wav=await sound(),samples=wav.subarray(44);
   wavs.push(wav);
   assert.equal(samples.compare(master.subarray(offset,offset+samples.length)),0);
   offset+=samples.length;
   const turns=W.listen(Float32Array.from({length:samples.length/2},(_,i)=>samples.readInt16LE(i*2)/32768));
   assert.equal(turns.length,1);
   assert.equal(identity.textContent,who+' · '+turns[0].tone);
   assert.equal(dom.translation.textContent,'“'+turns[0].line+'”');
   assert.equal(lines.children[j].textContent,identity.textContent+'  '+dom.translation.textContent);
   audio.currentTime=.165;run('tick()');
   play.onclick();assert.equal(audio.paused,true);
   play.onclick();assert.equal(audio.paused,false);
   assert.equal(audio.src,src);assert.equal(audio.currentTime,.165);
   // A stale end event or a delayed animation should never advance the cast.
   audio.emit('ended');
   audio.currentTime=samples.length/48000;run('tick()');
   assert.equal(run('turn'),j);
   assert.equal(identity.textContent.split(' · ')[0],who);
   audio.finish();
  }
  assert.equal(offset,master.length);
  assert(audio.ended);
  play.onclick();assert.equal(run('turn'),0);
  for(let j=roles.length-1;j>=0;j--){
   lines.children[j].onclick();
   assert.equal(identity.textContent.split(' · ')[0],roles[j]);
   assert.equal((await sound()).compare(wavs[j]),0);
   dom.solo.onclick();
   assert.equal((await sound()).compare(wavs[j]),0);
   audio.finish();
   assert.equal(run('turn'),j);
   assert(audio.paused&&audio.ended);
   assert(play.innerHTML.endsWith('Play full clip'));
  }
  assert.equal(blobs.size,roles.length);
  console.log('PASS',name,roles.join(' → '),'matched every WAV sample against the original master, decoded words and delivery, pause, resume, replay, solo, delayed end.');
  if(name==='workshop'){
   const all=Buffer.concat([master.subarray(0,44),...wavs.map(w=>w.subarray(44))]);
   fs.writeFileSync('output/workshop-speakers.wav',all);
   fs.writeFileSync('output/workshop-brunt.wav',wavs[2]);
   fs.writeFileSync('output/workshop-pip.wav',wavs[3]);
  }
 }
 dom.list.children[1].onclick();audio.finish();audio.finish();
 assert.equal(identity.textContent,'Brunt · calm');
 audio.currentTime=4.635-run('tracks[1][6][2].offset');play.onclick();
 assert.equal(identity.textContent,'Brunt · calm');
 for(const el of [dom.translation,dom.syllables])assert(!el.children.some(c=>c.classList?.contains('sounding')));
 assert(!lines.children[2].classList.contains('current'));
 assert.equal((await sound()).compare(fs.readFileSync('output/workshop-brunt.wav')),0);
 play.onclick();audio.finish();
 assert.equal(identity.textContent,'Pip · curious');
 assert.equal((await sound()).compare(fs.readFileSync('output/workshop-pip.wav')),0);
 dom.pairTab.onclick();assert(audio.paused);
 audio.finish();assert.equal(run('turn'),3);
 dom.listenTab.onclick();assert(audio.paused);
 for(const j of [3,0,2,1,0,1])dom.list.children[j].onclick();
 assert.equal(blobs.size,1);
 assert.equal(identity.textContent,'Pip · curious');
 const original=audio.play;
 audio.play=()=>Promise.reject({name:'NotAllowedError'});
 audio.finish();await Promise.resolve();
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
 console.log('PASS screenshot at 4.635 s, silent highlights cleared, Pip handoff, mode changes, rapid switching, rejected play recovery and stale errors.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
