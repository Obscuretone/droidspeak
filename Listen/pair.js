// Two independent half-duplex radios. The only link is the sound in the room.
(()=>{
'use strict';
const W=Whistle;
const subjects=['ask go kitchen','ask battery','ask path','ask go window','ask body','ask go dock'];
let active=null;
const leader=()=>$('role').value==='lead';
const status=text=>$('status').textContent=text;
const hint=text=>$('notes').textContent=text;
function warn(text){
 $('warning').hidden=!text;
 $('warning').textContent=text;
}
function refreshControls(){
 const a=leader();
 $('role').disabled=!!active;
 $('questionLabel').hidden=!a;
 $('senseLabel').hidden=a;
 $('connect').textContent=active?'Stop and release mic':a?'Start asking':'Start answering';
 $('connect').classList.toggle('live',!!active);
}
$('role').onchange=()=>{refreshControls();warn('')};
$('voice').value='Rook';
let picked=false;
$('voice').onchange=()=>{picked=true};
$('role').addEventListener('change',()=>{if(!picked)$('voice').value=leader()?'Pip':'Rook'});
// A run keeps decoded text and synthesis settings only. Never retain mic
// frames or let review playback feed back into a live session.
const review=$('reviewAudio');
let report=null,sent=[],replayURL;
function releaseReplay(){
 if(!replayURL)return;
 review.pause();review.removeAttribute('src');review.load();
 URL.revokeObjectURL(replayURL);replayURL=null;
}
function log(s,event){
 const entry={ms:Math.round((s.audio.currentTime-s.zero)*1000),...event};
 s.run.events.push(entry);
 return entry;
}
function prepareTake(){
 releaseReplay();
 const take=sent[Number($('take').value)];
 if(!take||active)return;
 const {words,voice,mood,seed,classic}=take;
 const {pcm,form}=W.synthesise(words,voice,mood,seed,classic);
 $('reviewForm').textContent=voice+' · '+mood+' · '+form+(take.complete?'':' · Interrupted, full take below');
 // Match the gain used at transmission.
 replayURL=URL.createObjectURL(new Blob([W.wav(pcm.map(v=>v*.66))],{type:'audio/wav'}));
 review.src=replayURL;
}
$('take').onchange=prepareTake;
$('saveRun').onclick=()=>{
 if(!report||active)return;
 const link=document.createElement('a');
 link.download='droidspeak-'+report.role+'-'+report.started.replace(/[:.]/g,'-')+'.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
function finishRun(s){
 if(!s.run){$('report').hidden=!report;return}
 report=s.run;
 report.ended=new Date().toISOString();
 const ofType=type=>report.events.filter(e=>e.type===type);
 sent=ofType('sent');
 const heard=ofType('heard');
 const count=(n,word,plural=word+'s')=>n+' '+(n===1?word:plural);
 $('counts').textContent=[sent.length+' sent',heard.length+' heard',
   count(heard.filter(e=>e.mood==='unknown').length,'unclear mood'),count(ofType('retry').length,'retry','retries'),
   ofType('timeout').length+' unanswered',count(ofType('rejected').length,'unmatched sound')].join(' · ');
 $('take').replaceChildren();
 sent.forEach((t,i)=>{
   const opt=document.createElement('option');opt.value=String(i);
   opt.textContent=(i+1)+'. '+t.english+(t.complete?'':' (interrupted)');
   $('take').append(opt);
 });
 $('sentTakes').hidden=!sent.length;
 $('report').hidden=false;
 if(sent.length){$('take').value='0';prepareTake()}
}
function row(direction,name,words,tone){
 const r=document.createElement('article');r.className=direction;
 const h=document.createElement('div');h.className='tag';h.textContent=name+' · '+tone;
 const line=document.createElement('p');line.textContent=W.english(words);
 const gloss=document.createElement('div');gloss.className='gloss';gloss.textContent=words.join(' ').toUpperCase();
 r.append(h,line,gloss);
 const history=$('history');history.prepend(r);while(history.children.length>18)history.lastChild.remove();
}
function inOrder(s,fn,wait){
 clearTimeout(s.timer);s.timer=setTimeout(()=>{if(active===s)fn()},wait);
}
function stop(){
 if(replayURL)review.pause();
 const s=active;active=null;
 if(!s)return;
 clearTimeout(s.timer);
 if(s.source){s.source.onended=null;try{s.source.stop()}catch{}s.source.disconnect()}
 if(s.stream)s.stream.getTracks().forEach(t=>t.stop());
 if(s.input)s.input.disconnect();
 if(s.processor){s.processor.onaudioprocess=null;s.processor.disconnect()}
 if(s.audio){s.audio.onstatechange=null;s.audio.close().catch(()=>{})}
 if(s.wake)s.wake.release().catch(()=>{});
 $('level').style.width='0%';status('Microphone off');refreshControls();
 finishRun(s);
 hint(s.run?'Stopped. Review the run below.':'Microphone off.');
}
window.endPair=stop;
function listenAgain(s){
 s.capture.reset();
 s.muteUntil=s.audio.currentTime+.16;
 s.phase='listening';
 status(leader()?'Waiting for an answer':'Listening for a question');
}
function startTopic(s){
 let q=$('question').value;
 if(q==='rotate')q=subjects[s.index++%subjects.length];
 s.request=q.split(' ');s.retries=0;
 say(s,s.request);
}
function replyDeadline(s){
 if(s.retries++<1){
  log(s,{type:'retry',question:s.request});
  hint('No clear answer yet. Repeating the question.');
  say(s,s.request);
 }else{
  log(s,{type:'timeout',question:s.request});
  hint('No reply. Check the other device, its volume and microphone.');
  status('Listening · next question soon');
  s.phase='pause';inOrder(s,()=>startTopic(s),2700);
 }
}
function say(s,words){
 const voice=$('voice').value;
 const selectedMood=$('mood').value;
 const auto=words[0]==='ask'?'curious':words[0]==='yes'?'excited':
   words[0]==='no'||['low','blocked','tilted'].includes(words[1])?'grumpy':'calm';
 const mood=selectedMood==='auto'?auto:selectedMood;
 const seed=s.take++,classic=$('classic').checked;
 const {pcm,form}=W.synthesise(words,voice,mood,seed,classic);
 const a=s.audio;
 if(a.state!=='running'){stop();warn('Audio was interrupted. Tap Start to reconnect.');return}
 const b=a.createBuffer(1,pcm.length,W.RATE);
 b.getChannelData(0).set(pcm);
 const player=s.source=a.createBufferSource();
 player.buffer=b;
 const gain=a.createGain();gain.gain.value=.66;
 player.connect(gain).connect(a.destination);
 s.phase='speaking';s.capture.reset();
 status(voice+' is speaking');
 const entry=log(s,{type:'sent',words,form,english:W.english(words),voice,mood,seed,classic,complete:false});
 row('said',voice+(classic?' v0.3':'')+' · sent',words,mood);
 player.onended=()=>{
  player.disconnect();gain.disconnect();
  if(active!==s)return;
  entry.complete=true;s.source=null;
  listenAgain(s);
  if(leader())inOrder(s,()=>replyDeadline(s),5100);
 };
 player.start();
}
function isAnswer(q,words){
 if(!q||W.english(words)==='Unrecognized phrase')return false;
 if(q.join(' ')===W.soundCheck.question)return words.join(' ')===W.soundCheck.answer;
 if(q[1]==='go')return words.length===3&&(words[0]==='no'||(words[0]==='yes'&&words[2]===q[2]));
 return words.length===2&&words[0]===q[1];
}
function receive(s,x,hz){
 if(s!==active||s.phase!=='listening')return;
 const groups=W.listen(x,hz);
 const t=groups.length===1?groups[0]:null;
 const words=t?.heard||[];
 const state=$('sense').value;
 const answer=leader()?[]:W.reply(words,{low:state==='low',block:state==='block',tilt:state==='tilt'});
 if(!t||words.includes('?')||!(leader()?isAnswer(s.request,words):answer.length>0)){
  const reason=!t?'no single phrase':words.includes('?')?'unknown word':'unexpected turn';
  log(s,{type:'rejected',reason});
  hint('Heard a sound but couldn’t match it to the expected turn. Try a quieter room or move closer.');
  return;
 }
 clearTimeout(s.timer);
 s.phase='pause';s.heard++;
 $('score').textContent=s.heard+' heard';
 log(s,{type:'heard',words,form:t.form,english:t.line,mood:t.tone});
 row('heard','Heard',words,t.tone);
 hint(t.tone==='unknown'?'Words received. The emphasis was unclear.':'Received the words and mood through the microphone.');
 if(!leader()){
  status('Question received');
  inOrder(s,()=>say(s,answer),420);
 }else if(words.join(' ')==='no battery low'&&s.request[2]!=='dock'){
  s.request=['ask','go','dock'];s.retries=0;
  status('Low battery · suggesting the dock');
  inOrder(s,()=>say(s,s.request),600);
 }else{
  status('Reply received · next question soon');
  inOrder(s,()=>startTopic(s),2200);
 }
}
async function start(){
 if(active){stop();return}
 warn('');
 if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){
  warn('Microphone access needs a secure browser tab. Open this HTTPS page directly in Safari or Chrome.');return
 }
 const s=active={phase:'setup',heard:0,index:0,take:0,muteUntil:0};
 demo.pause();if(replayURL)review.pause();refreshControls();
 $('report').hidden=true;
 status('Connecting microphone…');hint('Allow microphone access in your browser.');
 try{
  const audio=s.audio=new (window.AudioContext||window.webkitAudioContext)();
  const ready=audio.resume();
  ready.catch(()=>{});
  const stream=await navigator.mediaDevices.getUserMedia({audio:{
    echoCancellation:{ideal:false},noiseSuppression:{ideal:false},autoGainControl:{ideal:false},channelCount:{ideal:1}
  },video:false});
  if(active!==s){stream.getTracks().forEach(t=>t.stop());return}
  s.stream=stream;
  await ready;
  if(active!==s)return;
  if(audio.state!=='running')await audio.resume();
  if(active!==s)return;
  s.input=audio.createMediaStreamSource(stream);
  s.capture=new WhistleCapture(audio.sampleRate,(x,hz)=>receive(s,x,hz));
  // The output buffer stays silent so the microphone never feeds back locally.
  s.processor=audio.createScriptProcessor(2048,1,1);
  s.processor.onaudioprocess=e=>{
   e.outputBuffer.getChannelData(0).fill(0);
   if(active!==s)return;
   const x=e.inputBuffer.getChannelData(0);
   const listening=s.phase==='listening'&&audio.currentTime>=s.muteUntil;
   let q=0;if(listening)for(let i=0;i<x.length;i++)q+=x[i]*x[i];
   $('level').style.width=Math.min(100,Math.round(Math.sqrt(q/x.length)*1150))+'%';
   if(listening)s.capture.push(x);
  };
  s.input.connect(s.processor);s.processor.connect(audio.destination);
  // Replace the previous report only once audio has actually connected.
  releaseReplay();report=null;sent=[];
  $('history').replaceChildren();$('score').textContent='0 heard';
  s.zero=audio.currentTime;
  s.run={version:W.version,started:new Date().toISOString(),role:leader()?'ask':'answer',
    sampleRate:audio.sampleRate,voice:$('voice').value,mood:$('mood').value,classic:!!$('classic').checked,
    topic:leader()?$('question').value:undefined,sensor:leader()?undefined:$('sense').value,events:[]};
  stream.getAudioTracks()[0].onended=()=>{if(active===s){stop();warn('Microphone disconnected. Tap Start to retry.')}};
  if(navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{
    if(active===s)s.wake=w;else w.release().catch(()=>{})
  }).catch(()=>{});
  audio.onstatechange=()=>{if(active===s&&audio.state==='interrupted'){stop();warn('Audio was interrupted. Start again when ready.')}};
  if(leader()){
   status('Starting the first question');
   hint('Questions repeat once if the other device misses a turn.');
   inOrder(s,()=>startTopic(s),550);
  }else{
   listenAgain(s);hint('Ready. Start the other device in Ask mode.');
  }
 }catch(err){
   if(active!==s)return;
   stop();
   warn(err.name==='NotAllowedError'?'Microphone access was denied. Allow the microphone in site settings or open this page directly in Safari or Chrome.':err.name==='NotFoundError'?'No microphone was found. Connect one and try again.':'Could not open the microphone. Close other audio apps and try again in your browser.');
 }
}
$('connect').onclick=start;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&replayURL)review.pause();if(document.hidden&&active){stop();warn('Paused while the page was hidden. Tap Start to rejoin.')}});
window.addEventListener('pagehide',stop);
refreshControls();
})();
