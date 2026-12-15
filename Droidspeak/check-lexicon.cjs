// One deterministic performance per dictionary entry, cycling cast and mood.
// Only mono samples and the rate are available to the acoustic receiver.
const W=require('./speech.js');
const assert=require('node:assert/strict');
const voices=Object.keys(W.profiles), moods=['calm','curious','excited','grumpy'];
const tally=[0,0,0,0];let n=0, correct=0, toneOK=0;
for(const {word,ids} of W.lexicon.values()){
 const v=voices[n%3],m=moods[n%4];
 const take=W.synthesise([word],v,m,2000+n);
 const x=take.pcm;
 assert.equal(take.form,W.transcribe([word]));
 const result=W.listen(x,W.RATE);
 const good=result.length===1&&result[0].heard.join(' ')===word&&result[0].form===take.form;
 const affect=result.length===1&&result[0].tone===m;
 if(!good||!affect)console.warn(n,word,m,v,W.transcribe([word]),result.map(t=>[t.heard,t.tone,t.syllables]));
 correct+=Number(good);toneOK+=Number(affect);
 tally[ids.length]++;n++;
}
console.log('Entries by syllable count',tally.slice(1));
console.log('Words',correct,'of',n,'Mood',toneOK,'of',n);
assert.deepEqual(tally.slice(1),[16,112,5214]);assert.equal(n,5342);
assert.equal(correct,n);assert.equal(toneOK,n);
