/* Droidspeak • experimental language 0.4. All pitches are relative, in semitones.
   The receiver gets mono audio and a sample rate. No side channel or hidden text. */
const Whistle = (() => {
const version="0.4";
const RATE = 24000, TAU = Math.PI*2;
const roots = {
//           middle end seconds   articulation
  ask:       [-5,  8, .345, 'swoop'],
  yes:       [ 7, 12, .242, 'double'],
  no:        [-4,-10, .365, 'buzz'],
  go:        [ 9,  2, .226, 'zip'],
  kitchen:   [ 5, -5, .373, 'double'],
  dock:      [-9, -3, .394, 'warble'],
  window:    [10, 10, .305, 'swoop'],
  battery:   [-8,  5, .292, 'pulse'],
  low:       [ 1,-12, .460, 'buzz'],
  good:      [ 3, 10, .266, 'zip'],
  body:      [ 6,  4, .240, 'pulse'],
  level:     [ 0,  5, .306, 'warble'],
  tilted:    [ 9, -5, .380, 'swoop'],
  path:      [-4,  2, .262, 'double'],
  clear:     [ 3, -1, .244, 'zip'],
  blocked:   [-9, -9, .309, 'buzz']
};
const keys=Object.keys(roots);
// In a spelling, the initial syllable sets the word length. White space
// separates words on paper. The receiver recovers length from pitch alone.
const alphabet='ka ki ko ku ta ti to tu pa pi po pu sa si so su ra ri ro ru ma mi mo mu la li lo lu'.split(' ');
const more=[[-2,-5],[-12,1],[-2,12],[12,6],[-5,-2],[-6,-6],[-12,-6],[-12,-12],[12,-1],[2,-8],[-8,1],[8,7]];
const shapes=keys.map(k=>roots[k].slice(0,2)).concat(more);
const lengthOf=i=>i<16?1:i<20?2:3;
// The offline HTML embeds the identical UTF-8 tab-separated dictionary.
const tsv=typeof module!=='undefined'&&module.exports ?
  require('node:fs').readFileSync(require('node:path').join(__dirname,'lexicon.tsv'),'utf8') :
  document.getElementById('lexicon').textContent;
const lexicon=new Map(),spellings=new Map();
for(const row of tsv.trim().split(/\r?\n/).slice(1)){
 const [word,form,pos,topic]=row.split('\t');
 const ids=form.split('-').map(s=>alphabet.indexOf(s));
 if(lexicon.has(word)||spellings.has(form)||ids.includes(-1)||ids.length!==lengthOf(ids[0])||
    (ids.length===1&&word!==keys[ids[0]]))throw new Error('Invalid dictionary entry '+word);
 lexicon.set(word,{word,form,pos,topic,ids});
 spellings.set(form,word);
}
// One three-note word replaces an exact sequence of three glosses. Its
// initial still signals length 3. Reserve only unassigned dictionary forms.
// Seconds set the pulse of the gesture before voice and mood are applied.
const phrases=new Map();
for(const [text,form,seconds] of [
 ['you hear me',  'mi-lo-pi',[.17,.20,.25]],
 ['i hear you',   'lo-la-pa',[.19,.16,.27]],
 ['my third leg', 'la-lu-ti',[.24,.17,.20]],
 ['you need help','lu-mo-tu',[.19,.17,.24]],
 ['i need help',  'mu-li-tu',[.19,.17,.24]],
 ['i love you',   'mo-lu-so',[.18,.25,.21]]
]){
 const words=text.split(' '),ids=form.split('-').map(s=>alphabet.indexOf(s));
 if(words.length!==3||words.some(w=>!lexicon.has(w))||ids.length!==3||ids.includes(-1)||
    lengthOf(ids[0])!==3||spellings.has(form)||phrases.has(text)||
    seconds.length!==ids.length||!seconds.every(n=>Number.isFinite(n)&&n>0))
   throw new Error('Invalid short form '+text);
 phrases.set(text,{word:text,form,ids,seconds,pos:'phrase',topic:'conversation'});
 spellings.set(form,text);
}
function phrasing(words){
 const units=[];
 for(let i=0;i<words.length;){
   const phrase=phrases.get(words.slice(i,i+3).join(' '));
   units.push(phrase||lexicon.get(words[i]));
   i+=phrase?3:1;
 }
 return units;
}
function parse(text){
 const tokens=text.trim().toLowerCase().replace(/[,.!?]+/g,' ').trim().split(/\s+/).filter(Boolean);
 return tokens.map(k=>lexicon.has(k)?k:'?');
}
function transcribe(words){return phrasing(words).map(u=>u?.form||'?').join(' ')}

// Register, duration multiplier, second harmonic, roughness and lower voice mix.
const originals={
  Pip:   [2080, .77, .105, .045, .065],
  Rook:  [1650, .94, .17, .115, .17],
  Brunt: [ 710, 1.19,.30, .18, .225]
};
const moods={curious:[1.035,1.00,1.1],excited:[1.1,.84,1.48],calm:[.98,1.04,.63],grumpy:[.91,1.15,1.2]};
// Prosody: the same stress contour works with every pitch motif and voice.
function stress(u,mood,classic=false){
 const rise=smooth((u-.14)/.66);
 const depth=classic ? .57:.64;
 switch(mood){
  case 'curious':return (classic ? .43:.36)+depth*rise;
  case 'grumpy':return 1-depth*rise;
  case 'excited':return 1-(classic ? .61:.69)*Math.exp(-(((u-.488)/.175)**2));
  default:return .87;
 }
}
const place={kitchen:'the kitchen',dock:'the dock',window:'the window'};
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const smooth=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
const bell=(u,at,w)=>Math.exp(-(((u-at)/w)**2));
// Character voices. Same nominal syllables and stress as the original set.
// The receiver samples .142, .486 and .840. Leave plateaus around those
// instants, using the spaces between them for slurs, attacks and trills.
// Brunt’s final three controls set gear contact, air pressure and motor level.
const profiles={
  Pip:   [2450,.71,.057,.042,.00],
  Rook:  [1930,.95,.098,.075,.14],
  Brunt: [ 485,1.37,.54,.76,.235]
};
// Move the whole syllable so the three pitches that spell it stay in tune.
// Give curiosity room to climb, excitement a bouncing accent and complaints
// a downward slide. Brunt starts higher to leave room above the gear floor.
function inflection(mood,voice,i,count){
 const p=count===1?1:i/(count-1);
 switch(mood){
  case 'curious':return -6+11*p*p;
  case 'excited':return i%2 ? (voice==='Brunt'?1:-.8):4;
  case 'grumpy':return (voice==='Brunt'?1:-4)-5*p;
  default:return voice==='Brunt'?2.2:-2.2-.8*p;
 }
}
// Brunt uses the repetition rate of teeth striking a steel housing as the
// pitch. The same train of short impacts drives the motor at a lower rate.
// A table of damped pulses keeps the mesh band-limited and inexpensive.
const gearTeeth=Float32Array.from({length:2048},(_,i)=>{
 const t=TAU*i/2048;
 // A tooth makes two contacts. Remove DC and keep only nine partials.
 let sample=0;
 for(let k=1;k<=9;k++){
   const weight=(1-.094*k)/(1+.075*k*k);
   sample+=weight*(Math.sin(k*t)-.24*Math.sin(k*(t-.68)+.13));
 }
 return sample;
});
function machinery(out,rand,{a,b,f0,d,mood,style,flutter,last}){
 const n=Math.round(d*RATE),dt=TAU/RATE;
 const [,,mesh,rasp,rumble]=profiles.Brunt;
 // Whole-motif transposition keeps the shaft speed above the pitch floor.
 const calm=mood==='calm',lively=mood==='excited',heavy=mood==='grumpy';
 const base=clamp(f0,345*2**(-Math.min(0,a,b)/12),1150*2**(-Math.max(0,a,b)/12));
 const load=style==='buzz'?1.18:style==='zip' ? .85:1;
 const idle=(57+rand()*13)*(heavy ? .83:lively?1.25:1);
 const stroke=(rand()*.2+.9)*(heavy ? .75:lively?1.45:1);
 // Leave the gear pitch above the motor and the short metal strikes,
 // especially in the quiet middle of an excited double pulse.
 const motorGain=heavy?1.12:lively ? .62:1, impactGain=calm ? .55:1;
 const wobble=calm ? .32:.19;
 const release=last&&mood==='curious'?6:heavy?-10:lively?3:-4;
 let angle=0,shaft=flutter,pump=0,air=0,body=0,dust=0,slip=0;
 for(let j=0;j<n;j++){
   const u=j/n,t=j/RATE,left=d-t;
   const noise=rand()*2-1;
   air+=.35*(noise-air);body+=.10*(air-body);dust+=.024*(body-dust);
   // Shift under load. Disengage the gears, then let the next ratio bite.
   const a1=smooth((u-.288)/.048),a2=smooth((u-.624)/.043);
   const start=1-smooth(u/.081),dump=smooth((u-.905)/.095);
   const s=a*a1+(b-a)*a2-6*start+release*dump+1.1*dust+wobble*Math.sin(151*t+flutter);
   const hz=base*2**(s/12);
   // Keep the pressure burst brief on long grumpy syllables. Otherwise
   // the microphone gate can learn the exhaust as the new noise floor.
   const width=Math.min(.035,.009/d);
   const shift=bell(u,.309,width)+bell(u,.643,width);
   const shaftHz=idle+hz*.042-16*shift-22*dump;
   shaft+=dt*shaftHz;
   pump+=dt*stroke*(11+.009*hz);
   const piston=Math.sin(pump),knock=Math.max(0,piston)**6;
   // The contact is irregular but each pitch measurement spans many teeth.
   angle+=hz/RATE;
   angle-=Math.floor(angle);
   slip+=.045*(noise-slip);
   const phase=angle+.017*Math.sin(shaft)+.010*slip;
   const tooth=gearTeeth[Math.floor(phase*2048)&2047];
   const meshGain=(.89+.38*knock+.093*Math.sin(shaft*2))*(1-.42*shift-.67*dump);
   const drive=mesh*meshGain*tooth;
   const crank=Math.sin(shaft)+.52*Math.sin(2*shaft+.18)+.22*Math.sin(3*shaft+1.1);
   const motor=rumble*crank*(.84+.21*piston+.80*shift+.55*dump);
   // The housing rings at fixed frequencies on each clutch strike. Keep
   // these short so the moving pitch remains clear between impacts.
   const age=u<.294?t:u<.63?t-.294*d:t-.63*d;
   const strike=smooth(age/.001)*Math.exp(-age/.010);
   const steel=.78*Math.sin(TAU*312*age)+.66*Math.sin(TAU*897*age+.36)
     +.57*Math.sin(TAU*1796*age+.9)+.39*Math.sin(TAU*3173*age)+.22*Math.sin(TAU*4739*age);
   const blow=strike*(.55*steel+.58*air);
   // A piston chuffs through a port. A separate air exhaust takes over
   // in the gaps between gears and during the last few milliseconds.
   const valve=shift+.95*dump+.4*start;
   const hiss=rasp*load*((.12+.43*knock+1.70*valve)*(air-body)+(.015+.17*valve)*(noise-air));
   const edge=smooth(t/.002)*smooth(left/.008);
   const level=stress(u,mood)*(lively?1:1+(calm ? .20:.10)*bell(u,.475,.136));
   out.push(.78*edge*level*Math.tanh(drive+motor*motorGain+blow*impactGain+hiss));
 }
}

function perform(out,rand,{voice,mood,a,b,f0,d,style,flare,lip,grace,flutter,last}){
 if(voice==='Brunt')return machinery(out,rand,{a,b,f0,d,mood,style,flutter,last});
 const bird=voice==='Pip';
 const [,,bright,rasp,sub]=profiles[voice];
 const roll=style==='warble'||style==='pulse',cut=style==='double'||style==='zip',buzz=style==='buzz';
 const n=Math.round(d*RATE), dt=TAU/RATE;
 // Transpose the entire motif together if a performance would run out of range.
 // Reserve extra high notes for the bounce and the end of a question.
 const calm=mood==='calm',lively=mood==='excited',heavy=mood==='grumpy';
 const high=lively||mood==='curious'&&last;
 const top=bird ? (high?4280:3940) : (lively?2940:high?2760:2500)+45*lip;
 const bottom=bird?360:820;
 const base=clamp(f0,bottom*2**(-Math.min(0,a,b)/12),top*2**(-Math.max(0,a,b)/12));
 const birdEnd=heavy?-1.2:calm?-.25:lively ? .94:last?1.45:.35;
 const turn=rand(), speed=.88+rand()*.24;
 // Rook alternates a keyed bleep and a sliding whistle even in one mood.
 // Save the big upward or downward flourish for the end of the phrase.
 const chopA=cut||roll||(!buzz&&turn<.33);
 const chopB=cut||(!roll&&!buzz&&turn>.72);
 const release=last ? (heavy?-12:calm?-4:lively?7:10):grace*4-1;
 const attack=buzz?7:chopA?-5:-12;
 const wobble=heavy||roll?27:16;
 const lowMix=sub*(heavy||buzz ? .94:.72);
 const notch=Math.min(.046,.009/d);
 if(calm)flare=bird ? .2:.62;
 let phi=0,air=0,drift=0,other=0,lag=base;
 for(let j=0;j<n;j++){
   const u=j/n,t=j/RATE,left=d-t;
   const noise=rand()*2-1;
   air+=.31*(noise-air);drift+=.022*(air-drift);
   const edge=smooth(t/.0045)*smooth(left/(bird ? .010:.013));
   // A little lift in the middle resists cancellation from early reflections.
   const level=edge*stress(u,mood)*(lively?1:1+(calm ? .20:.098)*bell(u,.475,.136));
   const start=1-smooth(u/.094),tail=smooth((u-.895)/.105);
   const x=bell(u,.312,.054),y=bell(u,.655,.054);
   let v;
   if(bird){
     // A clear flute with two independent syrinx-like tones. The faint second
     // whistle diverges on the turns, converging again on each sustained note.
     const song=TAU*speed*t*(16+13*u)+flutter;
     const trill=Math.sin(song+.45*Math.sin(song*.53));
     let s=a*smooth((u-.224)/.165)+(b-a)*smooth((u-.578)/.157);
     s+=((heavy?5:calm?-3:-9)+lip)*start+(7*birdEnd-2+lip)*tail;
     s+=flare*(x*(5.2+3.1*trill)+y*(grace*4.8+(roll?5.8:3.4)*trill));
     s+=.21*trill+.09*Math.sin(47*t+flutter)+.15*Math.sin(277*t)+.36*drift;
     const hz=clamp(base*2**(s/12),650,4930);
     phi+=dt*hz;
     other+=dt*hz*(1.012+.38*x-.27*y+.15*tail);
     const beak=1-(calm ? .22:1)*(.76*bell(u,.358,.026)+.67*bell(u,.601,.022));
     const puff=.026+.14*(x+y+start+tail);
     const flute=Math.sin(phi+.06*air)+bright*Math.sin(2*phi)+puff*Math.sin(other);
     v=.51*beak*(.966+.034*trill)*(flute+rasp*(noise-air)*(.32+2*start+tail));
   }else{
     // The lower oscillator follows a bend a few milliseconds late. Bring it
     // forward on the swoops and let the three pitch landmarks ring clear.
     const trill=Math.sin(TAU*(roll?29:buzz?36:11)*speed*t+flutter+.72*Math.sin(47*t));
     let s=a*(chopA?smooth((u-.286)/.052):smooth((u-.213)/.190));
     s+=(b-a)*(chopB?smooth((u-.62)/.065):smooth((u-.547)/.209));
     s+=start*(attack+lip)+tail*(release+lip);
     s+=.245*trill+.85*drift+.235*Math.sin(TAU*41*t+flutter);
     // A rolling dive and a quick return between the held tones.
     const curl=Math.sin(TAU*wobble*speed*t+1.9*Math.sin(18*t)+flutter);
     s+=flare*(x*(chopA?grace*5:grace*2+curl*1.8)+y*(roll?7*curl-3:buzz?-6:chopB?grace*5:3));
     const hz=clamp(base*2**(s/12),550,3180);
     phi+=dt*hz;
     lag+=(hz-lag)*.009;
     other+=dt*lag*(.5+.011*trill+.044*drift);
     const tremolo=Math.sin(TAU*(heavy?36:buzz?47:24)*t+flutter+4*drift);
     const vowels=Math.sin(other+.68*Math.sin(.5*other)+.5*tremolo)+.35*Math.sin(other*.5);
     // Put the rasp on transitions. Strong subharmonics on the held notes
     // can make the receiver lock to half the intended frequency.
     const bend=x+y+.65*(start+tail);
     const grain=rasp+(roll ? .82:.56)*bend;
     const whistle=Math.sin(phi+grain*Math.sin(other+.4*tremolo)+.06*air);
     const core=whistle+bright*Math.sin(2*phi+.2)+.045*Math.sin(3*phi-.5);
     const note=(1-.25*bend)*core+(lowMix+.54*bend)*vowels;
     // Brief breaths within a syllable stay below the 32 ms word split.
     const gate=1-(chopA ? .94:.12)*bell(u,.302,notch)-(chopB ? .92:roll ? .26:.10)*bell(u,.648,notch);
     const burble=1-(roll||buzz ? .34:.14)*bend*(.5+.5*curl);
     v=.53*gate*burble*(.965+.035*trill+(heavy ? .135:.055)*tremolo)*(note+(.05+.19*start+.13*tail)*air);
   }
   out.push(level*v);
 }
}

// Voice and mood never select a different spelling. Full words are a lab comparison.
function synthesise(words,voice,mood,take,classic=false){
 return render(words,voice,mood,take,classic,true);
}
function synthesiseFull(words,voice,mood,take,classic=false){
 return render(words,voice,mood,take,classic,false);
}
function render(words,voice='Pip',mood='curious',take=0,classic,compact) {
 if(!Object.hasOwn(profiles,voice)||!Object.hasOwn(moods,mood))throw new RangeError('Unknown voice or mood');
 if(!Array.isArray(words)||words.some(x=>!lexicon.has(x)))throw new RangeError('Unknown word');
 const [hz,tempo,bright,rasp,sub]= (classic?originals:profiles)[voice], [key,stretch,flare]=moods[mood];
 const out=[], spans=[];
 let seed=(take+73)*1997;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const empty=sec=>{for(let k=0;k<Math.round(sec*RATE);k++)out.push(0)};
 empty(.055);
 const units=compact?phrasing(words):words.map(w=>lexicon.get(w));
 const count=units.reduce((n,unit)=>n+unit.ids.length,0);
 // Keep Rook in the whistle register while retaining each mood's direction.
 const range=voice==='Rook' ? .78:1;
 let note=0;
 for(let w=0;w<units.length;w++){
   const {word,ids,seconds:beat}=units[w];
   const startWord=out.length;
   for(let z=0;z<ids.length;z++){
     const short=ids.length>1, i=ids[z];
     const [a,b]=shapes[i];
     const seconds=beat?beat[z]:short?(.185+(i%5)*.011):roots[word][2];
     const style=short?['double','pulse','swoop','zip','warble','buzz'][i%6]:roots[word][3];
     const tail=z===ids.length-1,last=tail&&w===units.length-1, zip=style==='zip', split=style==='double'||zip;
     const buzz=style==='buzz', fluttering=style==='warble'||style==='pulse';
     const pickup=(word==='ask'||word==='go')&&!last;
     const rhythm=classic?1:voice==='Rook'?(zip ? .84:fluttering?1.04:1):voice==='Pip'&&last?1.04:1;
     const d=clamp(seconds*rhythm*tempo*stretch*(.892+.207*rand())*(last?1.15:pickup ? .83:.955),.16,.77);
     const offset=-(Math.min(0,a,b)+Math.max(0,a,b))/2;
     const swing=1.6*Math.sin(3.4*w+2.4*z+take*.83),jitter=rand();
     const shift=classic ? offset+swing+jitter-.5
       :offset+range*inflection(mood,voice,note++,count)+.45*(swing+jitter-.5);
     const f0=hz*key*2**(shift/12);
     const n=Math.round(d*RATE);
     const flutter=rand()*TAU,grace=rand()>.6?1:-1,lip=(rand()-.5)*3;
     if(!classic){
       perform(out,rand,{voice,mood,a,b,f0,d,style,flare,lip,grace,flutter,last});
     }else{
       // Original renderer and random sequence for byte-exact v0.3 comparisons.
       const pace=(voice==='Pip'?1.17:voice==='Brunt' ? .76:1)*(.9+.2*rand());
       const dip=(voice==='Pip'||split||style==='pulse') ? .88:buzz ? .30:.12;
       const scoop=last?({grumpy:-6,curious:4.8,excited:3.5,calm:-2})[mood]:-4+lip;
       let phi=0,breath=0,grain=0,throat=0,fray=0;
       for(let j=0;j<n;j++){
         const t=j/RATE,u=j/n;
         const g1=bell(u,.307,Math.min(.051,.015/d)),g2=bell(u,.667,Math.min(.049,.015/d));
         // Gesture lives between pitch landmarks. Fast re-attacks alternate with wide glides.
         let s=a*smooth((u-(split ? .275:.192))/(split ? .072:.229));
         s+=(b-a)*smooth((u-(style==='pulse'||zip ? .623:.553))/(style==='pulse'||zip ? .086:.225));
         s+=(1-smooth(u/.101))*((buzz?5:-5.5)+lip);
         s+=smooth((u-.884)/.116)*(scoop+lip)*flare;
         s+=flare*(g1*(split?grace*5:lip)+g2*(fluttering?grace*6.2:zip?4.3*Math.sin(217*t):buzz?-3:2.1));
         const trill=Math.sin(TAU*(fluttering?26:buzz?33:9.6)*pace*t+flutter);
         s+=trill*flare*(.21+(fluttering ? .95:buzz ? .61:.2)*(g1+g2))+.135*Math.sin(TAU*43*t+flutter);
         breath=.68*breath+.32*(rand()*2-1);
         grain=.981*grain+.019*breath;
         s+=rasp*grain*6;
         const freq=clamp(f0*2**(s/12),280,4390);
         phi+=TAU*freq/RATE;
         const rumble=Math.sin(TAU*(buzz?41:29)*t+2.3*grain+flutter);
         let env=smooth(t/.005)*smooth((d-t)/.014)*stress(u,mood,true);
         env*=(1-dip*g1)*(1-(fluttering||zip ? .85:split ? .50:.16)*g2);
         env*=.93+.07*trill+(rasp*.35+(buzz ? .038:0))*rumble;
         const grit=rasp*(buzz?1.17:1)*(mood==='grumpy'?1.1:1);
         const mod=phi+grit*Math.sin(.5*phi+.4*rumble)+.093*Math.sin(79*t+.8*trill);
         // Track a slower, uneven lower oscillator under the identifiable whistle.
         throat+=TAU*freq*(.495+.009*rumble+.034*grain)/RATE;
         fray+=TAU*(71+17*rumble+108*grain)/RATE;
         const growl=voice==='Brunt' ? .56*Math.sin(fray+3*grain)+.18*breath:0;
         const under=Math.sin(throat+.42*Math.sin(throat*.5))+.46*Math.sin(.5*throat+rumble);
         const h2=bright*(.81+.19*trill)*Math.sin(2*phi+.5);
         const h3=.073*(1-smooth((freq-3100)/680))*Math.sin(3*phi+rumble);
         let v=Math.sin(mod+growl)+h2+h3+sub*under+breath*(.035+.37*rasp+.19*Math.exp(-t/.015));
         out.push(.53*env*v);
       }
     }
     // A contraction is one playable unit. Its isolated notes can mean other words.
     if(tail)spans.push([startWord,out.length]);
     // Leave room for the gear coast without a false end-of-turn after NO.
     const pause=!classic&&voice==='Brunt' ? .081:.117;
     const inner=beat?(z===0 ? .052:.073):.064;
     empty(!tail?inner:last ? .09:(word==='no'||word==='yes')?pause:.066+rand()*.031);
   }
 }
 return {pcm:Float32Array.from(out,x=>clamp(x,-.98,.98)),spans,form:units.map(u=>u.form).join(' ')};
}
// Keep a little of the surrounding silence when auditioning a unit. Otherwise
// an isolated note can leave the listener with no quiet samples to measure.
function replayBounds([start,end]){
 const pad=Math.round(.032*RATE);
 return [Math.max(0,start-pad),end+pad];
}
function wav(pcm) {
 const buf=new ArrayBuffer(44+2*pcm.length),v=new DataView(buf);
 const str=(n,s)=>[...s].forEach((c,i)=>v.setUint8(n+i,c.charCodeAt(0)));
 const u32=(a,b)=>v.setUint32(a,b,true), u16=(a,b)=>v.setUint16(a,b,true);
 str(0,'RIFF');u32(4,buf.byteLength-8);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);
 u32(24,RATE);u32(28,RATE*2);u16(32,2);u16(34,16);str(36,'data');u32(40,pcm.length*2);
 pcm.forEach((x,i)=>v.setInt16(44+2*i,Math.round(32767*clamp(x,-1,1)),true));return buf;
}
// Estimate the loudest whistle using a windowed time-domain autocorrelation.
// Check alternating cycles of a subharmonic by taking the first strong peak.
function pitch(x,mid,rate){
 const len=Math.round(rate*.014), lo=Math.max(2,Math.floor(rate/4800)), hi=Math.ceil(rate/270), corr=[];
 let best=-2,lag=0;
 for(let l=lo-1;l<=hi+1;l++){
  let ab=0,aa=0,bb=0;
  let start=Math.round(mid-(len+l)/2);
  for(let i=start;i<start+len;i++){let a=x[i]||0,b=x[i+l]||0;ab+=a*b;aa+=a*a;bb+=b*b}
  corr[l]=2*ab/(aa+bb+1e-12);
  if(l>lo&&corr[l-1]>corr[l-2]&&corr[l-1]>corr[l]&&corr[l-1]>best){
    best=corr[l-1]; lag=l-1;if(best>.59)break;
  }
 }
 if(best<.49||!lag)return 0;
 let [a,b,c]=[corr[lag-1],corr[lag],corr[lag+1]];
 return rate/(lag+.5*(a-c)/(a-2*b+c||1));
}
// Listening is blind to the speaker. First locate syllables using the audio envelope.
function segments(x,rate) {
 const hop=Math.round(rate*.004),env=[];
 let peak=0;
 for(let i=0;i<x.length;i+=hop){
   let e=0;for(let j=i;j<Math.min(x.length,i+hop);j++)e+=x[j]*x[j];
   let a=Math.sqrt(e/hop);peak=Math.max(peak,a);env.push(a);
 }
 const floor=env.slice().sort((a,b)=>a-b)[Math.floor(env.length*.07)]||0;
 if(peak<1e-5)return [];
 // A single threshold for the entire conversation clips the quieter speaker.
 const ambient=Math.max(peak*.018,Math.min(peak*.42,floor*1.62));
 const out=[];let start=-1,last=-1;
 for(let i=0;i<env.length+10;i++){
   let local=0;
   for(let k=Math.max(0,i-51);k<=Math.min(env.length-1,i+51);k++)local=Math.max(local,env[k]);
   if(env[i]>Math.max(ambient,local*.205)){if(start===-1)start=i;last=i}
   else if(start>=0&&i-last>=8){if(last-start>=29)out.push([start*hop,(last+1)*hop]);start=-1;}
 }
 return out;
}
function hearSyllable(x,rate,[s,e]){
 if(e-s>rate*.84)return '?';
 const f=[.142,.486,.840].map(p=>{
   const values=[-.045,-.022,0,.022,.045].map(u=>pitch(x,s+(e-s)*(p+u),rate)).filter(h=>h>0).sort((a,b)=>a-b);
   return values.length>=3?values[Math.floor(values.length/2)]:NaN;
 });
 const a=12*Math.log2(f[1]/f[0]),b=12*Math.log2(f[2]/f[0]);
 const ranked=shapes.map(([x,y],i)=>[alphabet[i],Math.hypot(x-a,y-b)]).sort((a,b)=>a[1]-b[1]);
 return ranked[0][1]<2.45 && ranked[1][1]-ranked[0][1]>.6 ? ranked[0][0]:'?';
}
// A second listener only measures the way energy is distributed through each
// syllable. It knows neither vocabulary, pitch, speaker nor the selected mood.
function hearStress(x,[s,e]){
 const rms=(l,r)=>{
   let a=Math.round(s+(e-s)*l),b=Math.min(x.length,Math.round(s+(e-s)*r)),q=0;
   for(let i=a;i<b;i++)q+=x[i]*x[i];
   return Math.sqrt(q/Math.max(1,b-a));
 };
 const levels=[rms(.075,.22),rms(.405,.565),rms(.74,.885)];
 const [a,b,c]=levels.map(n=>20*Math.log10(Math.max(n,1e-8)));
 return {slope:c-a,center:b-(a+c)/2};
}
function hearMood(x,spans) {
 const measures=spans.map(span=>hearStress(x,span));
 const vote=({slope,center})=>{
   if(center < -3.1 && Math.abs(slope)<3.2)return 'excited';
   if(slope>3.6 && center>-1.8)return 'curious';
   if(slope< -3.6 && center>-1.8)return 'grumpy';
   if(Math.abs(slope)<2.7 && center>-1.7 && center<4.2)return 'calm';
   return 'unknown';
 };
 const votes=measures.map(vote),group=votes[0];
 return {tone:votes.every(k=>k===group)?group:'unknown',measures};
}
function decode(x,rate=RATE){return listen(x,rate).flatMap(t=>t.heard)}
function listen(x,rate=RATE){
 const phrases=[];
 for(let span of segments(x,rate)){
   const prev=phrases.at(-1);
   if(!prev || span[0]-prev.at(-1)[1]>rate*.21)phrases.push([]);
   phrases.at(-1).push(span);
 }
 return phrases.map(spans=>{
   const syllables=spans.map(span=>hearSyllable(x,rate,span));
   const units=[],bounds=[],forms=[];
   for(let j=0;j<syllables.length;){
     const end=j+lengthOf(alphabet.indexOf(syllables[j]));
     const key=syllables.slice(j,end).join('-');
     forms.push(key);
     units.push(spellings.get(key)||'?');
     bounds.push([spans[j][0],spans[Math.min(end,spans.length)-1][1]]);
     j=end;
   }
   const heard=units.flatMap(unit=>unit.split(' '));
   return {heard,line:english(heard),units,form:forms.join(' '),spans:bounds,syllables,syllableSpans:spans,...hearMood(x,spans)};
 });
}
const status={'battery low':'My battery is low.','battery good':'My battery is good.','body tilted':'I’m leaning.','body level':'I’m upright.','path blocked':'Something’s in my way.','path clear':'My path is clear.'};
const questions={battery:'How’s your battery?',body:'Are you upright?',path:'Is your path clear?'};
const soundCheck={question:'ask you hear me',answer:'yes i hear you'};
const conversation={
 [soundCheck.question]:'Can you hear me?', [soundCheck.answer]:'Yes, I hear you.',
 'my third leg jammed':'My third leg is jammed.', 'ask you need help':'Do you need help?',
 'yes please':'Yes, please!', 'i need help':'I need help.', 'i love you':'I love you.',
 'i hear you':'I hear you.', 'you hear me':'You hear me.', 'my third leg':'My third leg.',
 'you need help':'You need help.'
};
function english(words){
 const [a,b,c]=words,k=words.join(' ');
 if (Object.hasOwn(conversation,k))return conversation[k];
 if (Object.hasOwn(status,k))return status[k];
 if (a==='ask' && words.length===2 && Object.hasOwn(questions,b))return questions[b];
 if (b==='go' && words.length===3 && Object.hasOwn(place,c)){
  if(a==='ask')return 'Shall we go to '+place[c]+'?';
  if(a==='yes')return 'Yes, let’s go to '+place[c]+'.';
 }
 if (a==='no'&&words.length===3&&status[b+' '+c]&&['low','blocked','tilted'].includes(c))return 'No. '+status[b+' '+c];
 return words.length===1 && lexicon.has(a)? a.toUpperCase():'Unrecognized phrase';
}
function reply(heard,sensor={}){
 const [a,b,c]=heard;
 if(a!=='ask')return [];
 if(heard.join(' ')===soundCheck.question)return soundCheck.answer.split(' ');
 // Understand a line without granting it a sensor or movement response.
 if(b==='go' ? heard.length!==3||!Object.hasOwn(place,c)
             : heard.length!==2||!Object.hasOwn(questions,b))return [];
 const s={battery:sensor.low?'low':'good',body:sensor.tilt?'tilted':'level',path:sensor.block?'blocked':'clear'};
 if(b!=='go')return [b,s[b]];
 if(sensor.tilt)return ['no','body','tilted'];
 if(sensor.block)return ['no','path','blocked'];
 if(sensor.low&&c!=='dock')return ['no','battery','low'];
 return ['yes','go',c];
}
function exchange(start,sensor={},mood='curious',take=0,replyMood='auto',caller='Pip',partner='Rook',classic=false){
 const turns=[];
 let words=start.slice();
 for(let i=0;words.length&&i<4;i++){
  let who=i%2?partner:caller, tone=i%2?(words[0]==='no'||['low','tilted','blocked'].includes(words[1])?'grumpy':words[0]==='yes'?'excited':'calm'):mood;
  if(i%2&&Object.hasOwn(moods,replyMood))tone=replyMood;
  let audio=synthesise(words,who,tone,take+i,classic);
  const recovered=listen(audio.pcm);
  const {heard,units,tone:decodedTone,measures}=recovered.length===1?recovered[0]:{heard:[],units:[],tone:'unknown',measures:[]};
  turns.push({...audio,who,tone:decodedTone,heard,units,measures,line:english(heard)});
  words=i%2===0?reply(heard,sensor):heard.join(' ')==='no battery low'?['ask','go','dock']:[];
 }
 return turns;
}
function join(turns){
 if(!turns.length)return new Float32Array(0);
 const gap=Math.round(RATE*.245);let y=new Float32Array(turns.reduce((n,t)=>n+t.pcm.length+gap,-gap)),offs=0;
 for(let t of turns){y.set(t.pcm,offs);offs+=t.pcm.length+gap}
 return y;
}
return {version,RATE,roots,lexicon,phrases,alphabet,shapes,parse,transcribe,profiles,moods,soundCheck,synthesise,synthesiseFull,decode,listen,replayBounds,wav,english,reply,exchange,join};
})();
if(typeof module!=='undefined')module.exports=Whistle;
