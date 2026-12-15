// Feed the production player's media clock from the decoded MP3s. Render its
// canvas draw calls verbatim with a software canvas for offline visual checks.
const load=require('./mock-controls.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {dom,run,seekScene}=load('index');
const bg=fs.readFileSync('public/index.html','utf8').match(/\.hero\{background:(#[0-9a-f]+)/)[1];
const width=573,height=75;
const canvas=createCanvas(width*2,height*2),ctx=canvas.getContext('2d');
run('window.devicePixelRatio=2');
Object.assign(dom.wave,{clientWidth:width,clientHeight:height,width:canvas.width,height:canvas.height,getContext:()=>ctx});
function frame(t,paused=false){
 seekScene(t,paused);
 ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();
 return canvas;
}
function shape(t,paused=false){
 frame(t,paused);
 return Buffer.from(ctx.getImageData(0,0,canvas.width,canvas.height-12).data);
}
for(let j=0;j<4;j++){
 dom.audio.currentTime=0;dom.audio.paused=true;
 run('selectClip('+j+')');
 const [name,,,,duration,,,]=run('tracks[selected]');
 const {bands,data,fps}=run('audioData[tracks[selected][0]].spectrum');
 const raw=execFileSync('ffmpeg',['-v','error','-i','public/'+name+'.mp3','-ar','24000','-ac','1','-f','f32le','pipe:1']);
 const master=fs.readFileSync('Droidspeak/'+name+'.wav');
 const x=Float32Array.from({length:(master.length-44)/2},(_,i)=>master.readInt16LE(44+i*2)/32768);
 assert(Math.abs(x.length-raw.length/4)<48);
 assert.equal(x.length/24000,duration);
 let quiet=0,voiced=0;
 for(let i=0;i<data.length/bands-1;i++){
   const at=Math.round(i*24000/fps),block=data.subarray(i*bands,(i+1)*bands);
   let peak=0;
   for(let n=Math.max(0,at-384);n<Math.min(x.length,at+384);n++)peak=Math.max(peak,Math.abs(x[n]));
   if(peak<.0001){assert.equal(Math.max(...block),0);quiet++}
   if(Math.abs(x[at])>.22){assert(Math.max(...block)>8);voiced++}
 }
 assert(quiet>0&&voiced>0);
 const active=shape(.145);
 assert.deepEqual(active,shape(.145,true),'pause changes spectrum');
 assert.notDeepEqual(active,shape(.265),'two notes look identical');
 const silence=shape(duration-.037);
 assert.notDeepEqual(active,silence,'spectrum never quiets');
 assert.deepEqual(active,shape(.145),'seeking changes spectrum');
 console.log('PASS',name,quiet,'silent windows,',voiced,'strong transients, exact duration, pause and seek');
}
run('selectClip(1)');
for(const t of [.17,1.18,1.43,3.45,3.75,4.1,5.9]){
 const img=frame(t);
 fs.writeFileSync('tmp/visual-'+t+'.png',img.toBuffer('image/png'));
 console.log(t,dom.identity.textContent,dom.translation.textContent);
}
if(process.argv.includes('--video')){
 const fd=fs.openSync('tmp/visualizer.rgba','w');
 for(let frameNo=0;frameNo<Math.ceil(run('tracks[1][4]')*30);frameNo++){
   frame(frameNo/30);
   fs.writeSync(fd,ctx.getImageData(0,0,canvas.width,canvas.height).data);
 }
 fs.closeSync(fd);
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1146x150','-framerate','30','-i','tmp/visualizer.rgba','-i','public/workshop.mp3','-c:v','libx264','-threads','2','-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest','output/workshop-spectrum.mp4']);
 fs.unlinkSync('tmp/visualizer.rgba');
}
