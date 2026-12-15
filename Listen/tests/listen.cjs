const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];
p.on('pageerror',e=>errors.push(e.message))
const r=await p.goto('http://127.0.0.1:3000/');assert.equal(r.status(),200);console.log(await p.title())
await p.screenshot({path:'/tmp/p-listen.png',fullPage:true})
for (let i=0;i<4;i++){
 await (i===0?p.locator('#play'):p.locator('.track').nth(i)).tap()
 await p.waitForFunction(()=>{let a=document.querySelector('audio');return a.currentTime>.15&&a.readyState>=2&&!a.paused},null,{timeout:4500})
 console.log(await p.locator('#trackName').textContent(),await p.locator('#identity').textContent(), await p.evaluate(()=>document.querySelector('audio').duration))
 if(i===0){await p.waitForTimeout(1500);assert.ok((await p.locator('#identity').textContent()).includes('Rook'))}
 await p.tap('#play')
 assert.ok(await p.evaluate(()=>document.querySelector('audio').paused))
}
for(let size of [320,390,1024]){
 await p.setViewportSize({width:size,height:830})
 for(let tab of ['#listenTab','#pairTab']){
  await p.tap(tab)
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
}
await p.setViewportSize({width:390,height:844});await p.screenshot({path:'/tmp/p-pair.png',fullPage:true});assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser.close()}})()
