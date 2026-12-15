// Requires a single already-approved Playwright page at /#workshop.
// No browser launch, extra tabs, microphone, seeking or simulated audio.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
module.exports=async function verifyWorkshop(page){
 const out=path.resolve(__dirname,'../output');
 fs.mkdirSync(out,{recursive:true});
 const player=page.locator('#listenPanel .hero'),play=page.locator('#play');
 const click=()=>play.click({timeout:4000});
 const shot=name=>player.screenshot({path:path.join(out,'live-workshop-'+name+'.png'),timeout:3000});
 const waitAt=t=>page.waitForFunction(sec=>{
   const audio=document.getElementById('audio');
   return !audio.paused&&audio.currentTime>=sec;
 },t,{timeout:12000});
 const end=()=>page.waitForFunction(()=>document.getElementById('audio').ended&&
   document.getElementById('play').innerText.trim()==='Replay',null,{timeout:12000});
 await player.waitFor({timeout:6000});
 assert.equal(await page.locator('#trackName').innerText({timeout:3000}),'The jammed third leg');
 // Read the real media clock and rendered labels independently. One 'playing'
 // event can cover all five turns. Pausing and resuming can emit another.
 await page.evaluate(()=>{
   const get=id=>document.getElementById(id),audio=get('audio'),time=get('time');
   const context=new (window.AudioContext||window.webkitAudioContext)();
   const analyser=context.createAnalyser();
   analyser.fftSize=2048;
   analyser.smoothingTimeConstant=0;
   context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
   const levels=new Float32Array(analyser.frequencyBinCount);
   const runs=[];
   let raf,run;
   const resume=()=>context.resume();
   get('play').addEventListener('click',resume,{capture:true});
   const read=()=>({t:audio.currentTime,duration:audio.duration,clock:time.textContent,
     name:get('identity').textContent,text:get('translation').textContent});
   const observe=()=>{
     const clock=time.textContent;
     if(run&&run.clocks.at(-1)!==clock)run.clocks.push(clock);
   };
   const observer=new MutationObserver(observe);
   observer.observe(time,{childList:true,subtree:true,characterData:true});
   function sample(){
     if(run&&!audio.paused&&audio.readyState>=2&&audio.currentTime>0){
       observe(); // Some players keep the initial zero label unchanged.
       analyser.getFloatFrequencyData(levels);
       const peak=Math.max(...levels);
       const hz=levels.indexOf(peak)*context.sampleRate/analyser.fftSize;
       run.frames.push({...read(),hz:peak>-48?Math.round(hz):null});
     }
     raf=requestAnimationFrame(sample);
   }
   function recordEnd(){
     run.end=read();
     run.elapsed=(performance.now()-run.start)/1000;
     observe();
   }
   const start=()=>{
     run={start:performance.now(),clocks:[],frames:[]};
     runs.push(run);
   };
   audio.addEventListener('ended',recordEnd);
   window.workshopProbe={start,read,finish(){
     cancelAnimationFrame(raf);
     observer.disconnect();
     audio.removeEventListener('ended',recordEnd);
     get('play').removeEventListener('click',resume,true);
     return runs;
   }};
   sample();
 });
 let runs;
 try{
   for(let pass=0;pass<2;pass++){
     await page.evaluate(()=>window.workshopProbe.start());
     await click();
     await waitAt(.12);
     const first=await page.evaluate(()=>window.workshopProbe.read());
     assert(first.t<1&&first.name==='Pip · curious','Playback did not start with Pip at zero');
     if(!pass){
       await waitAt(3.48);await shot('brunt');
       await waitAt(5.80);await shot('pip');
     }else{
       await waitAt(4.35);await click();
       await page.waitForFunction(()=>document.getElementById('audio').paused&&
         document.getElementById('play').innerText.trim()==='Resume',null,{timeout:2500});
       const paused=await page.evaluate(()=>window.workshopProbe.read());
       assert.equal(paused.name,'Brunt · calm');
       await shot('paused');
       await page.waitForTimeout(300);
       assert.deepEqual(await page.evaluate(()=>window.workshopProbe.read()),paused,'Paused playback advanced');
       await click();
       await waitAt(paused.t+.1);
     }
     await end();
     const last=await page.evaluate(()=>window.workshopProbe.read());
     if(!pass)await shot('end');
     assert.equal(last.clock,'0:08 / 0:08');
     assert(Math.abs(last.duration-8.072)<.01&&Math.abs(last.t-last.duration)<.02,'Wrong media duration or end position');
   }
 }finally{
   runs=await page.evaluate(()=>window.workshopProbe.finish());
   fs.writeFileSync(path.join(out,'live-workshop.json'),JSON.stringify(runs,null,2));
 }
 // Use independent voiced windows, excluding the edges where output latency
 // or one late animation frame can carry a note across a boundary.
 const expected=[
   [.10,.94,'Pip · curious','Can you hear me?'],
   [1.45,2.91,'Brunt · grumpy','Yes, I hear you.'],
   [3.42,5.28,'Brunt · calm','My third leg is jammed.'],
   [5.79,6.64,'Pip · curious','Do you need help?'],
   [7.15,7.92,'Brunt · excited','Yes, please!']
 ];
 for(const [i,{frames,clocks,elapsed}] of runs.entries()){
   assert.deepEqual(clocks,Array.from({length:9},(_,s)=>'0:0'+s+' / 0:08'),'Clock skipped, reversed or exceeded 8 seconds');
   if(!i)assert(elapsed>=7.8&&elapsed<10,'Unexpected uninterrupted wall time '+elapsed);
   let previous=0;
   for(const {t,duration,clock} of frames){
     assert(Math.abs(duration-8.072)<.01&&t>=previous-.001&&t<=duration+.01,'Discontinuous media at '+t);
     const seconds=Number(clock.split(' / ')[0].split(':')[1]);
     assert(t-seconds>=-.05&&t-seconds<1.18,'Clock '+clock+' out of sync at '+t);
     previous=t;
   }
   console.log('PASS',i?'replay with pause/resume':'continuous scene',elapsed.toFixed(3)+'s',clocks.at(-1));
   for(const [start,end,who,words] of expected){
     const window=frames.filter(f=>f.t>=start&&f.t<end);
     assert(window.every(f=>f.name===who&&f.text==='“'+words+'”'),'Caption mismatch in '+words);
     const pitches=window.map(f=>f.hz).filter(Boolean).sort((a,b)=>a-b);
     const median=pitches[Math.floor(pitches.length/2)];
     console.log(who,words,pitches.length,'audible frames, median peak',median,'Hz');
     assert(pitches.length>=8,'Too few audible frames to verify this line');
     assert(who.startsWith('Pip')?median>1500:median<1100,'Unexpected voice register');
   }
 }
};
