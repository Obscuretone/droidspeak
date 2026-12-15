'use strict';
const $=id=>document.getElementById(id);
const demo=$('audio');
// Play the entire scene on one media clock. Each caption and the audio
// beneath it come from the same voice, words, mood and take.
const clips=[
 ['voices','One question, three voices','Pip · Rook · Brunt','Voice comparison','Start at low volume. Listen for Pip’s birdsong, Rook’s sliding whistles and Brunt’s gears.'],
 ['workshop','The jammed third leg','Pip and Brunt in the workshop','Conversation','Pip chirps first. Brunt answers, then explains what’s jammed. Pip offers to help.'],
 ['moods','One voice, four moods','Rook asks the same question','Mood comparison','Listen for the smooth glide, the questioning rise, the quick double pulses and the low growl.'],
 ['dialogue','A change of plans','Pip and Rook negotiate a trip','Conversation','The question marker is the sweeping whistle at the start of Pip’s turns.']
];
const audioData=/*CLIPS*/{};
const alphabet64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
for(const {spectrum} of Object.values(audioData)){
 spectrum.data=Uint8Array.from(spectrum.data,c=>alphabet64.indexOf(c));
}
const tracks=clips.map(([path,title,voices,group,help])=>{
 const {duration,lines}=audioData[path];
 return [path,title,voices,group,duration,help,lines];
});
const icon=playing=>'<svg aria-hidden="true" viewBox="0 0 20 20"><path d="'+(playing?'M3 2H8V18H3ZM12 2H17V18H12Z':'M4 1L19 10L4 19Z')+'"/></svg>';
const clock=s=>'0:'+String(Math.floor(s)).padStart(2,'0');
let selected=0,turn=0,af,media=null,scene=null,attempt=0,needsTap=false;
const sources=new Map();
const speaker=line=>line.voice+' · '+line.mood;
function sourceFor(index){
 if(!sources.has(index)){
   const lines=tracks[selected][6];
   if(!scene){
     scene=Whistle.join(lines.map(({words,voice,mood,take})=>
       Whistle.synthesise(words,voice,mood,take)));
   }
   // A solo is a slice of the same recording, without the gap before the
   // next line. Its own clock starts at zero just like the full clip.
   const line=index===null?null:lines[index];
   const first=line?Math.round(line.offset*Whistle.RATE):0;
   const pcm=line?scene.subarray(first,first+line.samples):scene;
   const wav=new Blob([Whistle.wav(pcm)],{type:'audio/wav'});
   sources.set(index,{src:URL.createObjectURL(wav),duration:pcm.length/Whistle.RATE,
     index,start:first/Whistle.RATE});
 }
 return sources.get(index);
}
function selectClip(i){
 attempt++;needsTap=false;demo.controls=false;
 demo.pause();
 demo.removeAttribute('src');
 demo.load();
 for(const {src} of sources.values())URL.revokeObjectURL(src);
 sources.clear();
 turn=0;media=null;scene=null;
 selected=i;const [path,title,voices,group,d,info,lines]=tracks[i];
 $('trackName').textContent=title;$('trackNo').textContent=group;$('listenHelp').textContent=info;
 $('lines').replaceChildren();
 for(const [j,line] of lines.entries()){
  const row=document.createElement('button'),strong=document.createElement('b');
  strong.textContent=speaker(line);
  row.innerHTML=icon(false);
  row.append(strong,'  “'+line.text+'”');
  row.setAttribute('aria-label','Play only '+line.voice+' saying “'+line.text+'”');
  row.onclick=()=>startPlayback(j);
  $('lines').append(row);
 }
 refresh();
}
function refresh(){
 cancelAnimationFrame(af);
 const playing=!(demo.paused||demo.ended);
 const solo=media?.index!=null;
 $('play').innerHTML=icon(playing)+(playing?'Pause':needsTap?'Tap to continue':demo.ended?(solo?'Play full clip':'Replay'):demo.currentTime>0?'Resume':selected?'Play clip':'Play voices');
 for(let [i,b] of [...$('list').children].entries()){
  b.setAttribute('aria-pressed',i===selected);
  b.querySelector('.icon').innerHTML=icon(playing&&!solo&&i===selected);
 }
 tick();
}
// Absolute media time controls every frame, including after a seek, a stall
// or a backgrounded tab. Interpolate between adjacent 10 ms measurements.
function drawSpectrum(s,elapsed,duration,preview,start){
 const canvas=$('wave'),ctx=canvas.getContext('2d');
 const ratio=Math.min(window.devicePixelRatio||1,3);
 const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
 if(!w||!h)return;
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 ctx.clearRect(0,0,w,h);
 const {data,bands,fps}=s,frames=data.length/bands;
 const at=preview?s.preview:Math.min(frames-1,(start+elapsed)*fps);
 const i=Math.floor(at),mix=at-i;
 const sample=(frame,k)=>data[Math.max(0,Math.min(frames-1,frame))*bands+k];
 const bin=(frame,k)=>(sample(frame-1,k)+2*sample(frame,k)+sample(frame+1,k))/252;
 const level=k=>k<0||k>=bands||elapsed>=duration?0:bin(i,k)*(1-mix)+bin(i+1,k)*mix;
 const step=w/bands,mid=h*.43;
 // Taper the quiet harmonics so a noisy motor still has distinct peaks.
 const amplitudes=Array.from({length:bands},(_,k)=>level(k)**1.5);
 const magnitude=k=>amplitudes[k]||0;
 ctx.lineCap='round';
 ctx.lineWidth=Math.min(step*.62,5.5*ratio);
 for(let k=0;k<bands;k++){
   const v=Math.max(magnitude(k),.74*magnitude(k-1),.74*magnitude(k+1),.38*magnitude(k-2),.38*magnitude(k+2));
   const x=(k+.5)*step,dy=.38*h*v;
   ctx.strokeStyle=v>.73?'#ffb48b':v>.36?'#acf5de':v>.06?'#78dec2':'#43746f';
   ctx.beginPath();ctx.moveTo(x,mid-dy);ctx.lineTo(x,mid+dy+.01);ctx.stroke();
 }
 const pos=elapsed/duration;
 ctx.fillStyle='#365c5b';ctx.fillRect(0,h-3*ratio,w,2*ratio);
 ctx.fillStyle='#ffb48b';ctx.fillRect(0,h-3*ratio,w*pos,2*ratio);
}
let shown=null,englishSpans=[],noteSpans=[];
function captionSpans(container,cues,english){
 container.replaceChildren();
 if(english)container.append('“');
 const spans=cues.map(([start,end,text],i)=>{
   if(i)container.append(english?' ':englishSpans.some(part=>part.start===start)?'  ':'-');
   const el=document.createElement('span');
   el.textContent=text;
   container.append(el);
   return {start,end,el};
 });
 if(english)container.append('”');
 return spans;
}
function captionAt(line,time){
 const {parts,notes}=line;
 if(shown!==line){
   shown=line;
   $('identity').textContent=speaker(line);
   $('solo').setAttribute('aria-label','Play only this line by '+line.voice);
   englishSpans=captionSpans($('translation'),parts,true);
   noteSpans=captionSpans($('syllables'),notes,false);
 }
 const sounding=noteSpans.some(({start,end})=>time>=start&&time<end);
 for(const {start,end,el} of [...englishSpans,...noteSpans]){
   el.classList.toggle('sounding',sounding&&time>=start&&time<end);
 }
 return sounding;
}
function tick(){
 const [path,,,,d,,lines]=tracks[selected];
 const {duration=d,start=0,index=null}=media||{};
 // Ignore a previous resource's time while a new one is loading. Never
 // accumulate elapsed time from events, animation frames or turn offsets.
 const ready=media&&demo.readyState>0&&demo.currentSrc===media.src;
 const position=ready&&Number.isFinite(demo.currentTime)?demo.currentTime:0;
 const elapsed=ready&&demo.ended?duration:Math.max(0,Math.min(position,duration));
 const sceneTime=Math.round((start+elapsed)*Whistle.RATE)/Whistle.RATE;
 if(index===null){
   turn=0;
   while(turn+1<lines.length&&lines[turn+1].offset<=sceneTime)turn++;
 }else turn=index;
 const preview=!media;
 const speaking=captionAt(lines[turn],sceneTime);
 const total=Math.round(duration);
 $('time').textContent=clock(elapsed>=duration?total:elapsed)+' / '+clock(total);
 for(const [j,row] of [...$('lines').children].entries())row.classList.toggle('current',turn===j&&speaking);
 drawSpectrum(audioData[path].spectrum,elapsed,duration,preview,start);
 if(!demo.paused&&!demo.ended)af=requestAnimationFrame(tick);
}
function startPlayback(index=null){
 demo.pause();
 media=sourceFor(index);
 demo.src=media.src;demo.load();
 refresh();
 playSource();
}
function playSource(){
 const id=++attempt;
 needsTap=false;
 demo.controls=false;
 $('listenHelp').textContent=tracks[selected][5];
 demo.play().catch(err=>{
   if(id!==attempt||err.name==='AbortError')return;
   if(err.name==='NotAllowedError'){
    needsTap=true;
    refresh();
   }else{
    demo.controls=true;demo.style.width='100%';
    $('listenHelp').textContent='Use the audio controls above or open the full clip. ';
    const a=document.createElement('a');a.href=tracks[selected][0]+'.mp3';a.textContent='Open MP3';$('listenHelp').append(a);
   }
 });
}
function playback(){
 if(!demo.paused){demo.pause();return}
 if(demo.ended||!media)startPlayback();
 else playSource();
}
$('solo').onclick=()=>startPlayback(turn);
tracks.forEach(([src,title,subtitle,group,d],i)=>{
 const b=document.createElement('button');b.className='track';
 b.innerHTML='<span class="icon"></span><span><strong>'+title+'</strong><em>'+subtitle+'</em></span><span class="length">'+clock(Math.round(d))+'</span>';
 b.onclick=()=>{if(i!==selected)selectClip(i);if(media?.index!=null)startPlayback();else playback()};
 $('list').append(b);
});
$('play').onclick=playback;
window.addEventListener('resize',refresh);
for(let event of ['play','pause','ended','seeked','loadedmetadata','timeupdate'])demo.addEventListener(event,refresh);
selectClip(Math.max(0,tracks.findIndex(([name])=>location.hash==='#'+name)));
function mode(pair){
 demo.pause();
 if(!pair&&window.endPair)window.endPair();
 $('listenPanel').hidden=pair;$('pairPanel').hidden=!pair;
 if(!pair)refresh();
 $('listenTab').setAttribute('aria-pressed',!pair);$('pairTab').setAttribute('aria-pressed',pair);
}
$('listenTab').onclick=()=>mode(false);
$('pairTab').onclick=()=>mode(true);
// Open the sound check without requesting the microphone. Start is always explicit.
if(location.hash==='#check'){
 $('question').value=Whistle.soundCheck.question;
 mode(true);
}
