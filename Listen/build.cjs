const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.resolve(__dirname,file),'utf8')
let page=read('player.in').replace('/*DICTIONARY*/',()=>read('../Droidspeak/lexicon.tsv')).replace('/*SPEECH*/',()=>read('../Droidspeak/speech.js'))
for (const name of ['player','capture','pair']){
  const file=name+'.js'
  if(fs.existsSync(path.resolve(__dirname,file)))page=page.replace('/*'+name.toUpperCase()+'*/',()=>read(file))
}
const W=require('../Droidspeak/speech.js');
const assert=require('node:assert/strict');
page=require('../Droidspeak/source/project.cjs')(page.replaceAll('/*VERSION*/',W.version),'spec.pdf');
const {execFileSync}=require('node:child_process');
const spectrum=require('./spectrum.cjs');
const scenes=require('../Droidspeak/scenes.cjs');
const cues=require('./cues.cjs');
const clips={};
for (const name of ['voices','workshop','moods','dialogue']){
  const input=path.resolve(__dirname,'../Droidspeak',name+'.wav');
  const mp3=path.join(__dirname,name+'.mp3');
  if(process.argv.includes('--audio')){
    execFileSync('ffmpeg',['-v','error','-y','-i',input,'-map_metadata','-1','-ar','44100',
      '-ac','1','-c:a','libmp3lame','-b:a','160k',mp3]);
  }
  const raw=execFileSync('ffmpeg',['-v','error','-i',mp3,'-ar',String(W.RATE),'-ac','1','-f','f32le','pipe:1']);
  const mp3PCM=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
  const scene=scenes[name];
  const takes=scene.map(([text,voice,mood,take])=>W.synthesise(W.parse(text),voice,mood,take));
  const pcm=W.join(takes);
  const duration=pcm.length/W.RATE;
  const lines=cues(pcm,scene);
  // Each player source holds exactly one take and its trailing silence.
  // Check each voice against the downloadable MP3 independently, since
  // swapping two droids can preserve every decoded word and mood.
  const gap=(pcm.length-takes.reduce((n,t)=>n+t.pcm.length,0))/Math.max(1,takes.length-1);
  assert(Number.isInteger(gap)&&gap>=0);
  let offset=0;
  for (const [i,{pcm:turn}] of takes.entries()){
    let aa=0,bb=0,ab=0;
    for(let j=0;j<turn.length;j++){
      const a=turn[j],b=mp3PCM[offset+j];
      aa+=a*a;bb+=b*b;ab+=a*b;
    }
    assert(ab/Math.sqrt(aa*bb)>.98,name+' voice or take mismatch on line '+(i+1));
    const samples=turn.length+(i===takes.length-1?0:gap);
    Object.assign(lines[i],{offset:offset/W.RATE,samples});
    offset+=samples;
  }
  assert.equal(offset,pcm.length);
  cues(mp3PCM,scene);
  clips[name]={spectrum:spectrum(pcm,W.RATE),duration,lines};
  console.log(name,duration,'seconds, audible onsets',lines.map(line=>line.voice+' '+line.notes[0][0].toFixed(3)));
}
fs.writeFileSync(path.resolve(__dirname,'index.html'),page.replace('/*CLIPS*/{}',JSON.stringify(clips)));
