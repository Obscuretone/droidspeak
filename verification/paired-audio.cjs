// Exercise the contents of the shipped site, after check-live.py verifies the hashes.
// No live microphone, network or browser. Each receiver gets only mono PCM.
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const pub = path.join(__dirname,'../public');
const html = fs.readFileSync(path.join(pub,'index.html'),'utf8');
const lexicon = html.match(/id="lexicon">([\s\S]*?)<\/script>/)[1];
const [speech,capture,player,pair] = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m=>m[1]);
for(const code of [speech,capture,player,pair]) new vm.Script(code);
const core = vm.createContext({document:{getElementById:()=>({textContent:lexicon})}});
const W = vm.runInContext(speech+'\nWhistle',core);
const reference = {
  voices:Array(3).fill('ask go dock / curious'),
  workshop:['ask you hear me / curious','yes i hear you / grumpy','my third leg jammed / calm','ask you need help / curious','yes please / excited'],
  moods:['calm','curious','excited','grumpy'].map(m=>'ask go dock / '+m),
  dialogue:['ask go kitchen / curious','no battery low / grumpy','ask go dock / curious','yes go dock / excited']
};
for (const [track,expected] of Object.entries(reference)){
  const buf=execFileSync('ffmpeg',['-v','error','-i',path.join(pub,track+'.mp3'),'-ar','24000','-ac','1','-f','f32le','pipe:1'],{maxBuffer:4000000});
  const decoded=Array.from(W.listen(new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)), t=>t.heard.join(' ')+' / '+t.tone);
  assert.deepEqual(decoded,expected);
  console.log('PASS',track+'.mp3',decoded.length,'lines and moods');
}
// A virtual clock and an isolated copy of the actual pair controller per device.
let now=0, queue=[];
function later(fn,ms) { const t={fn,at:now+ms}; queue.push(t);return t }
function cancel(t){ if(t)t.cancelled=true }
function element(){return {pause(){this.paused=true},load(){},removeAttribute(k){delete this[k]},get lastChild(){return {remove:()=>this.children.pop()}},style:{},classList:{toggle(){}},children:[],append(...xs){this.children.push(...xs)},prepend(x){this.children.unshift(x)},replaceChildren(){this.children=[]},addEventListener(){}}}
function makeDevice(role,voice,rate) {
  const dom = {}, $=key=>dom[key]??=element();
  for(const [id,value] of Object.entries({lexicon:'',role,mood:'auto',sense:'low',question:'rotate'})) $(id).value=value;
  $('lexicon').textContent=lexicon;
  const track={active:true,stop(){this.active=false}};
  const node={connect(next){return next},disconnect(){}};
  const blobs=new Map(),self={$,track,blobs,sent:[]};
  let nextURL=0;
  const URL={createObjectURL(blob){const key='blob:check-'+nextURL++;blobs.set(key,blob);return key},revokeObjectURL(key){blobs.delete(key)}};
  const handlers={};
  class Context{
    constructor(){this.sampleRate=rate;this.state='running'}
    get currentTime(){return now/1000}
    async resume(){} async close(){this.state='closed'}
    createMediaStreamSource(){return node}
    createScriptProcessor(){return self.processor={...node}}
    createGain(){return {...node,gain:{}}}
    createBuffer(_,n,fs){assert.equal(fs,24000);const x=new Float32Array(n);return {getChannelData:()=>x}}
    createBufferSource(){
      return {...node,stop(){},start(){
        const x=this.buffer.getChannelData(0);self.sent.push(x);
        // Resample the output without sending any intended tokens or moods.
        const receiver=self.peer, hz=receiver.rate;
        const n=Math.ceil(x.length*hz/24000);
        for(let j=0;j<n+hz*.34;j+=2048){
          later(()=>{
            const samples=new Float32Array(2048);
            for(let i=0;i<2048;i++){
              const p=(j+i)*24000/hz,k=Math.floor(p),f=p-k;
              samples[i]=.1*((x[k]||0)*(1-f)+(x[k+1]||0)*f);
            }
            if(!self.silent)receiver.processor.onaudioprocess?.({inputBuffer:{getChannelData:()=>samples},outputBuffer:{getChannelData:()=>new Float32Array(2048)}});
          },(j+2048)*1000/hz);
        }
        later(()=>this.onended?.(),x.length*1000/24000);
      }}
    }
  }
  self.rate=rate;
  const ctx=vm.createContext({$,Blob,URL,demo:{pause(){}},setTimeout:later,clearTimeout:cancel,
    window:{isSecureContext:true,AudioContext:Context,addEventListener(k,fn){handlers[k]=fn}},
    navigator:{mediaDevices:{async getUserMedia(){return {getTracks:()=>[track],getAudioTracks:()=>[track]}}}},
    document:{createElement(tag){const e=element();if(tag==='a')e.click=()=>{self.download=blobs.get(e.href)};return e},getElementById:$,addEventListener(k,fn){handlers[k]=fn}}});
  for(const c of [speech,capture,pair]) vm.runInContext(c,ctx);
  $('voice').value=voice;
  self.hide=()=>{ctx.document.hidden=true;handlers.visibilitychange()};
  return self;
}
async function inspect(d){
 assert.equal(d.track.active,false);
 assert.equal(d.processor.onaudioprocess,null);
 assert.equal(d.$('report').hidden,false);
 d.$('saveRun').onclick();
 const result=JSON.parse(await d.download.text());
 assert(!/pcm|recording|microphone|data:audio/.test(JSON.stringify(result)));
 const sent=result.events.filter(t=>t.type==='sent');
 assert.equal(sent.length,d.sent.length);
 for(const [i,e] of sent.entries()){
   const take=d.$('take');take.value=String(i);take.onchange();
   const blob=d.blobs.get(d.$('reviewAudio').src);
   const actual=Buffer.from(await blob.arrayBuffer());
   const want=Buffer.from(W.wav(d.sent[i].map(x=>x*.66)));
   assert.deepEqual(actual,want);
   assert.equal(e.form,W.transcribe(e.words));
   assert.equal(e.english,W.english(e.words));
 }
 return result;
}
async function dropped(){
 queue=[];now=0;
 const a=makeDevice('lead','Pip',44100);
 a.peer={rate:48000};a.silent=true;
 await a.$('connect').onclick();
 while(queue.length&&now<14000){
    queue.sort((a,b)=>a.at-b.at);
    const e=queue.shift();if(e.cancelled)continue;
    now=e.at;e.fn();
 }
 await a.$('connect').onclick();
 const report=await inspect(a);
 assert.deepEqual(report.events.map(e=>e.type).slice(0,4),['sent','retry','sent','timeout']);
 assert.match(a.$('counts').textContent,/1 retry · 1 unanswered/);
 console.log('PASS no reply, one retry, unanswered request, local JSON and exact WAV replay');
}
async function run(aRate,bRate,voice,caller='Pip',classic=false,check=false){
  queue=[];now=0;
  const a=makeDevice('lead',caller,aRate),b=makeDevice('reply',voice,bRate);
  a.$('classic').checked=b.$('classic').checked=classic;
  a.peer=b;b.peer=a;
  if(check)a.$('question').value='ask you hear me';
  await b.$('connect').onclick(); await a.$('connect').onclick();
  const lines=d=>d.$('history').children.slice().reverse().map(r=>({type:r.className,english:r.children[1].textContent,words:r.children[2].textContent.toLowerCase(),mood:r.children[0].textContent.split(' · ').pop()}));
  while(queue.length&&now<58000&&(lines(a).length<16||lines(b).length<16)){
    queue.sort((x,y)=>x.at-y.at);
    const e=queue.shift();if(e.cancelled)continue;
    now=e.at;e.fn();
  }
  const left=lines(a),right=lines(b);
  assert.equal(left.length,16);assert.equal(right.length,16);
  const expected=check?Array(8).fill(['ask you hear me / curious','yes i hear you / excited']).flat():[...reference.dialogue,'ask battery / curious','battery low / grumpy','ask path / curious','path clear / calm','ask go window / curious',...reference.dialogue.slice(1),'ask body / curious','body level / calm','ask go dock / curious','yes go dock / excited'];
  for(let i=0;i<16;i++){
    assert.equal(left[i].type,i%2?'heard':'said');assert.equal(right[i].type,i%2?'said':'heard');
    for(const item of [left[i],right[i]]){
      assert.equal(item.words+' / '+item.mood,expected[i]);
      if(check)assert.equal(item.english,i%2?'Yes, I hear you.':'Can you hear me?');
    }
  }
  await a.$('connect').onclick();b.hide();
  for(const device of [a,b]){
    const report=await inspect(device);
    assert.equal(report.sampleRate,device.rate);
    assert.equal(report.role,device===a?'ask':'answer');
    assert.deepEqual(report.events.map(e=>e.words.join(' ')+' / '+e.mood),expected);
    assert.equal(report.events.filter(e=>e.type==='sent').length,8);
    assert.equal(report.events.filter(e=>e.type==='heard').length,8);
    if(check&&caller==='Pip'&&device===a)fs.writeFileSync('output/simulated-sound-check.json',JSON.stringify({...report,simulation:true},null,2));
  }
  console.log('PASS simulated',check?'sound check':'rotation',classic?'original':'new',caller,aRate,'to',voice,bRate,'16 turns matched both directions, Stop and hide released mock tracks.');
}
(async()=>{
  await dropped();
  await run(44100,48000,'Brunt','Pip',false,true);
  await run(48000,44100,'Pip','Rook',false,true);
  await run(44100,48000,'Rook','Brunt',true,true);
  await run(44100,48000,'Brunt');
  await run(48000,44100,'Rook');
  await run(44100,48000,'Pip','Rook');
  await run(48000,44100,'Brunt','Rook');
  await run(44100,48000,'Rook','Brunt');
  await run(48000,44100,'Pip','Brunt');
  await run(44100,48000,'Brunt','Pip',true);
})().catch(e=>{console.error(e);process.exitCode=1});
