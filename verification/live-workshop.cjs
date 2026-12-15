// Requires a single already-approved Playwright page at /#workshop.
// This helper never launches a browser, creates a tab, or uses a microphone.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
module.exports=async function verifyWorkshop(page){
 const out=path.resolve(__dirname,'../output');
 const player=page.locator('#listenPanel .hero');
 await player.waitFor();
 assert.equal(await page.locator('#trackName').innerText(),'The jammed third leg');
 // Inspect the live media element's decoded signal. Never feed it test audio,
 // set currentTime, call player code or use the label to predict the pitch.
 await page.evaluate(()=>{
   const audio=document.querySelector('#audio');
   const context=new (window.AudioContext||window.webkitAudioContext)();
   const analyser=context.createAnalyser();
   analyser.fftSize=2048;
   analyser.smoothingTimeConstant=0;
   context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
   const levels=new Float32Array(analyser.frequencyBinCount);
   const turns=[];
   const read=id=>document.getElementById(id).innerText;
   let frame;
   document.querySelector('#play').addEventListener('click',()=>context.resume(),{once:true,capture:true});
   audio.addEventListener('playing',()=>{
     turns.push({start:performance.now(),name:read('identity'),text:read('translation'),frames:[]});
   });
   function sample(){
     const row=turns.at(-1);
     if(row&&!audio.paused&&audio.readyState>=2){
       analyser.getFloatFrequencyData(levels);
       const peak=Math.max(...levels);
       const hz=levels.indexOf(peak)*context.sampleRate/analyser.fftSize;
       if(peak>-48)row.frames.push([audio.currentTime,read('identity'),read('translation'),Math.round(hz)]);
     }
     frame=requestAnimationFrame(sample);
   }
   sample();
   window.workshopProbe={turns,finish(){cancelAnimationFrame(frame);return turns}};
 });
 await page.locator('#play').click();
 try{
   for(const [i,name] of [[2,'brunt'],[3,'pip']]){
     await page.waitForFunction(index=>window.workshopProbe.turns[index]?.frames.length>=4,i,{timeout:11000});
     await player.screenshot({path:path.join(out,'live-workshop-'+name+'.png'),timeout:3000});
   }
   await page.waitForFunction(()=>window.workshopProbe.turns.length===5&&document.getElementById('audio').ended,null,{timeout:6000});
 }finally{
   const turns=await page.evaluate(()=>window.workshopProbe.finish());
   fs.writeFileSync(path.join(__dirname,'live-workshop.json'),JSON.stringify(turns,null,2));
 }
 const turns=await page.evaluate(()=>window.workshopProbe.turns);
 const expected=[
   ['Pip · curious','Can you hear me?'],
   ['Brunt · grumpy','Yes, I hear you.'],
   ['Brunt · calm','My third leg is jammed.'],
   ['Pip · curious','Do you need help?'],
   ['Brunt · excited','Yes, please!']
 ];
 assert.equal(turns.length,expected.length);
 for(const [i,{name,text,frames}] of turns.entries()){
   const [who,words]=expected[i];
   const pitches=frames.map(f=>f[3]).sort((a,b)=>a-b);
   const median=pitches[Math.floor(pitches.length/2)];
   console.log(i+1,name,text,frames.length,'audible frames, median peak',median,'Hz');
   assert.equal(name,who);assert.equal(text,'“'+words+'”');
   assert(frames.length>=8,'Too few audible frames to verify this line');
   assert(frames.every(([,speaker,caption])=>speaker===name&&caption===text),'Caption changed during sound');
   assert(who.startsWith('Pip')?median>1500:median<1100,'Unexpected voice register');
 }
};
