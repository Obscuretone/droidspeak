// Shared cast, glosses and takes for rendering and checking the public clips.
'use strict';
const dialogue=require('./vectors/index.json').files.find(f=>f.file==='dialogue.wav');
module.exports={
  dialogue:dialogue.turns.map(t=>[t.words.join(' '),t.voice,t.tone,t.take]),
  voices:['Pip','Rook','Brunt'].map(voice=>['ask go dock',voice,'curious',1]),
  moods:['calm','curious','excited','grumpy'].map(mood=>['ask go dock','Rook',mood,1]),
  workshop:[
    ['ask you hear me','Pip','curious',1],
    ['yes i hear you','Brunt','grumpy',2],
    ['my third leg jammed','Brunt','calm',3],
    ['ask you need help','Pip','curious',4],
    ['yes please','Brunt','excited',5]
  ]
};
