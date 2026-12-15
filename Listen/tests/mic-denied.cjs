'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:()=>Promise.reject(new DOMException('denied','NotAllowedError'))})
 });
 await p.goto('http://127.0.0.1:3000/');
 await p.tap('#pairTab');
 assert.equal(await p.locator('#voice').inputValue(),'Rook')
 await p.selectOption('#role','lead');
 assert.equal(await p.locator('#voice').inputValue(),'Pip')
 await p.tap('#connect');
 await p.waitForSelector('#warning:not([hidden])',{timeout:3000});
 assert.match(await p.locator('#warning').textContent(),/denied/);
 assert.equal(await p.locator('#status').textContent(),'Microphone off');
 assert.equal(await p.locator('#role').isDisabled(),false);
 await p.tap('#listenTab');await p.tap('#play');
 await p.waitForFunction(()=>!document.querySelector('audio').paused&&document.querySelector('audio').currentTime>.2,null,{timeout:4000});
 assert.deepEqual(errors,[]);
 console.log('PASS permission denial, cleanup and normal playback');
 }finally{await b.close()}
})()
