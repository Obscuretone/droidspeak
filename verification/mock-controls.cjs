// Execute the exported scripts in Node with minimal DOM controls, no browser.
const fs=require('node:fs'),vm=require('node:vm');
module.exports=function load(page,hash=''){
 const html=fs.readFileSync('public/'+page+'.html','utf8');
 const el=()=>({
   value:'',children:[],style:{},checked:false,currentTime:0,paused:true,clientWidth:400,clientHeight:74,
   classList:{items:new Set(),toggle(key,on){if(on)this.items.add(key);else this.items.delete(key)},remove(key){this.items.delete(key)},contains(key){return this.items.has(key)}},
   get textContent(){return this.children.map(c=>typeof c==='string'?c:c.textContent).join('')},
   set textContent(text){this.children=[text]},
   handlers:{},addEventListener(name,fn){(this.handlers[name]??=[]).push(fn)},
   emit(name){for(const fn of this.handlers[name]??[])fn()},
   append(...xs){this.children.push(...xs)},
   setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},querySelector(){return el()},
   removeAttribute(k){delete this[k]},
   pause(){if(!this.paused){this.paused=true;this.emit('pause')}},
   load(){this.paused=true;this.currentTime=0;this.ended=false},
   play(){this.paused=false;this.ended=false;this.emit('play');return Promise.resolve()},
   finish(){this.ended=true;this.pause();this.emit('ended')},
   replaceChildren(){this.children=[]},getContext(){return new Proxy({},{get:()=>()=>{}})}
 });
 const dom={};
 for(const m of html.matchAll(/\bid="([^"]+)"/g))dom[m[1]]=el();
 for(const m of html.matchAll(/<select[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
   const opts=Array.from(m[2].matchAll(/<option(?: value="([^"]+)")?>([^<]+)<\/option>/g),v=>({value:v[1]||v[2],text:v[2]}));
   if(!opts.length)continue;
   dom[m[1]].selectedOptions=[opts[0]];
   dom[m[1]].value=opts[0].value;
 }
 dom.lexicon.textContent=html.match(/id="lexicon">([\s\S]*?)<\/script>/)[1];
 if(page==='lab'){dom.sentence.value='I need help';dom.low.checked=true}
 const blobs=new Map();
 let next=0;
 const URL={createObjectURL(blob){const key='blob:audio-'+next++;blobs.set(key,blob);return key},revokeObjectURL(key){blobs.delete(key)}};
 const ctx=vm.createContext({Blob,URL,location:{hash},document:{getElementById:id=>dom[id],createElement:el,addEventListener(){}},window:{addEventListener(){}},requestAnimationFrame(){return 1},cancelAnimationFrame(){},clearTimeout(){}});
 const codes=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),v=>v[1]);
 for(const code of codes)vm.runInContext(code,ctx);
 const run=s=>vm.runInContext(s,ctx);
 function seekScene(time,paused=false){
   const lines=run('tracks[selected][6]');
   const index=lines.findLastIndex(l=>l.offset<=time);
   if(run('turn')!==index||!dom.audio.src)run('playTurn('+index+')');
   dom.audio.currentTime=time-lines[index].offset;
   dom.audio.paused=paused;
   run('tick()');
 }
 return {dom,run,blobs,seekScene};
}
