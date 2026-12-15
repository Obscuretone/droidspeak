// Verify actual MP3 onsets against the exported player. No live browser or microphone.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {execFileSync,spawn}=require('node:child_process');
const {once}=require('node:events');
const load=require('./mock-controls.cjs');
const W=require('../Droidspeak/speech.js');
const scenes=require('../Droidspeak/scenes.cjs');
const {dom,run,seekScene:show}=load('index','#workshop');
assert.equal(run('tracks[selected][0]'),'workshop');
const textOf=node=>node.textContent;
const active=node=>node.children.filter(c=>c.classList?.contains('sounding')).map(textOf);
let turns=0,units=0,notes=0;
for(let j=0;j<4;j++){
 dom.audio.currentTime=0;run('selectClip('+j+')');
 const [name,,,,d,,captions]=run('tracks[selected]');
 const raw=execFileSync('ffmpeg',['-v','error','-i','public/'+name+'.mp3','-ar','24000','-ac','1','-f','f32le','pipe:1']);
 const x=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
 const compressed=W.listen(x);
 const plan=scenes[name];
 assert.equal(captions.length,compressed.length);
 // Validate the cast and take by comparing the actual sound with the render plan.
 const expected=W.join(plan.map(([text,v,m,t])=>W.synthesise(W.parse(text),v,m,t)));
 const decoded=W.listen(expected);
 assert.deepEqual(compressed.map(t=>[t.line,t.tone,t.form]),decoded.map(t=>[t.line,t.tone,t.form]));
 let aa=0,bb=0,ab=0;
 for(let i=0;i<Math.min(expected.length,x.length);i++){
   aa+=expected[i]**2;bb+=x[i]**2;ab+=x[i]*expected[i];
 }
 const corr=ab/Math.sqrt(aa*bb);
 assert(corr>.98,name+' differs from declared cast or timing, correlation '+corr);
 for(const [i,t] of decoded.entries()){
   const {voice,mood,text:english,parts:groups,notes:syllables,offset}=captions[i];
   const start=syllables[0][0],who=voice+' · '+mood;
   assert.equal(start,t.spans[0][0]/W.RATE);
   assert(Math.abs(start-compressed[i].spans[0][0]/W.RATE)<.008);
   assert.equal(who,plan[i][1]+' · '+t.tone);
   assert.equal(english,t.line);
   assert.equal(groups.length,t.units.length);
   assert.equal(syllables.length,t.syllables.length);
   if(i)show(offset-.001);
   if(i)assert.equal(dom.translation.textContent,'“'+decoded[i-1].line+'”');
   show(start-.001);
   assert.equal(dom.identity.textContent,who);
   assert.equal(dom.translation.textContent,'“'+t.line+'”');
   assert.equal(active(dom.translation).length,0);
   assert.equal(active(dom.syllables).length,0);
   turns++;
   for(const [k,[a,b]] of t.spans.entries()){
     for(const sec of [a/W.RATE,(b-1)/W.RATE]){
       show(sec);
       assert.equal(dom.identity.textContent,who);
       assert.equal(dom.translation.textContent,'“'+t.line+'”');
       assert.equal(dom.syllables.textContent.trim().replaceAll('  ',' '),t.form);
       assert.deepEqual(active(dom.translation),[groups[k][2]]);
       assert(dom.lines.children[i].classList.contains('current'));
     }
     show(b/W.RATE);
     assert.equal(active(dom.translation).length,0);
     units++;
   }
   for(const [k,[a,b]] of t.syllableSpans.entries()){
     for(const sec of [a/W.RATE,(a+b)/2/W.RATE,(b-1)/W.RATE]){
       show(sec,sec===a/W.RATE);
       assert.deepEqual(active(dom.syllables),[t.syllables[k]]);
     }
     show(b/W.RATE);
     assert.equal(active(dom.syllables).length,0);
     assert.equal(active(dom.translation).length,0);
     notes++;
   }
 }
 show(d);
 assert.equal(active(dom.translation).length,0);
 assert.equal(active(dom.syllables).length,0);
 console.log('PASS',name,decoded.length,'lines, MP3 correlation to declared cast and takes',corr.toFixed(5));
}
console.log('PASS',turns,'lines,',units,'English groups and',notes,'syllables at their audio boundaries including paused and out-of-order seeks');
run('selectClip(1)');
for(const sec of [3.165,3.36,3.75,4.38,4.635,4.68,5.75]){
 show(sec,true);
 console.log(sec,dom.identity.textContent,dom.translation.textContent,active(dom.translation),active(dom.syllables));
}
// Compact timing proof. The top is the player's own software canvas. Beneath it
// draw its actual DOM text and active spans for each frame with a system font.
async function movie(){
 const {createCanvas}=require('@napi-rs/canvas');
 const canvas=createCanvas(1146,150),graph=canvas.getContext('2d');
 const view=createCanvas(1240,408),ctx=view.getContext('2d');
 run('window.devicePixelRatio=2');
 Object.assign(dom.wave,{clientWidth:573,clientHeight:75,width:1146,height:150,getContext:()=>graph});
 const child=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1240x408','-framerate','30','-i','pipe:0','-i','output/workshop-speakers.wav','-c:v','libx264','-threads','2','-crf','17','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest','output/workshop-speakers.mp4'],{stdio:['pipe','inherit','inherit']});
 const closed=once(child,'close');
 function label(node,y,font,fg,note){
   let x=46;ctx.font=font;
   for(const child of node.children){
     const value=typeof child==='string'?child:child.textContent;
     const lit=child.classList?.contains('sounding'),w=ctx.measureText(value).width;
     if(lit){
       ctx.fillStyle='#ffbc99';
       if(note){ctx.beginPath();ctx.roundRect(x-3,y-31,w+6,40,6);ctx.fill()}
       else ctx.fillRect(x,y+7,w,4);
     }
     ctx.fillStyle=lit?(note?'#112f31':'#ffbc99'):fg;ctx.fillText(value,x,y);x+=w;
   }
 }
 const duration=run('tracks[1][4]');
 for(let f=0;f<Math.ceil(duration*30);f++){
   show(f/30);
   ctx.fillStyle='#112f31';ctx.fillRect(0,0,1240,408);
   ctx.drawImage(canvas,47,16);
   ctx.font='bold 30px Arial';ctx.fillStyle='#9cddcc';ctx.fillText(dom.identity.textContent,46,222);
   ctx.font='bold 26px Menlo';ctx.fillStyle='#c7dfd9';ctx.textAlign='right';
   ctx.fillText(dom.time.textContent,1194,222);ctx.textAlign='left';
   label(dom.translation,287,'bold 46px Arial','#eef6f3',false);
   label(dom.syllables,359,'bold 34px Menlo','#a8c9c5',true);
   if([139,142,175,190].includes(f))fs.writeFileSync('output/speaker-'+f+'.png',view.toBuffer('image/png'));
   if(f===Math.ceil(duration*30)-1)fs.writeFileSync('output/workshop-clock.png',view.toBuffer('image/png'));
   if(!child.stdin.write(Buffer.from(ctx.getImageData(0,0,1240,408).data)))await once(child.stdin,'drain');
 }
 child.stdin.end();
 assert.equal((await closed)[0],0);
}
if(process.argv.includes('--video'))movie().catch(e=>{console.error(e);process.exitCode=1});
