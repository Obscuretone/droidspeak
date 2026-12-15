// Both the standalone lab and the listening room share the same links and
// specification summary. Inline the corner so opening the page stays local.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const W=require('../speech.js');
const repository='https://github.com/Obscuretone/droidspeak';
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
module.exports=function project(html,pdf){
 const corner=`<a class="github-corner" href="${repository}" aria-label="View Droidspeak on GitHub" title="View Droidspeak on GitHub" rel="noreferrer">${read('github-corner.svg')}</a>`;
 const summary=`<section id="spec" aria-labelledby="spec-title">
  <h2 id="spec-title">Droidspeak v${W.version} specification</h2>
  <p>${W.lexicon.size.toLocaleString('en-US')} words · ${W.alphabet.length} syllables · ${W.phrases.size} short forms</p>
  <p>Pitch tells you the words. Emphasis tells you the mood. Pip, Rook and Brunt all say “Yes, I hear you” as <code>${W.transcribe(W.parse('yes i hear you'))}</code>.</p>
  <div class="spec-links">
   <a href="${pdf}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h8l4 4v12H4zM11 2v5h5M7 11h6M7 14h5"/></svg>Read the PDF</a>
   <a href="${repository}" rel="noreferrer">Source on GitHub <span aria-hidden="true">↗</span></a>
  </div>
 </section>`;
 return html.replace('/*PROJECT_STYLE*/',()=>read('project.css'))
  .replace('<!--CORNER-->',()=>corner).replace('<!--SPEC-->',()=>summary);
};
