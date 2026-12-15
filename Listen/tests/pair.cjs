#!/usr/bin/env node
// Run with "node tests/pair.cjs" while the Listen site is on localhost:3000.
// The two page contexts have isolated storage. The relay carries only 24 kHz
// mono float PCM. The app still has to read, segment and decode its mic stream.
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin = 'http://localhost:3000/';
const lines = [
  'Shall we go to the kitchen?',
  'No. My battery is low.',
  'Shall we go to the dock?',
  'Yes, let’s go to the dock.',
  'How’s your battery?', 'My battery is low.',
  'Is your path clear?', 'My path is clear.',
  'Shall we go to the window?', 'No. My battery is low.',
  'Shall we go to the dock?', 'Yes, let’s go to the dock.',
  'Are you upright?', 'I’m upright.',
  'Shall we go to the dock?', 'Yes, let’s go to the dock.'
];
const devices = {
  laptop: {role:'lead', voice:'Pip', width:430, height:932},
  phone:  {role:'reply', voice:'Brunt', width:390, height:844}
};

function virtualMic() {
  const nativeStart = AudioBufferSourceNode.prototype.start;
  const rate = 24000;
  let context, destination;
  Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
    configurable:true,
    value:async function() {
      context = new AudioContext();
      destination = context.createMediaStreamDestination();
      destination.channelCount = 1;
      await context.resume();
      return destination.stream;
    }
  });
  window.__micReady = () => context?.state === 'running' && destination?.stream.active;
  window.__feedMic = encoded => {
    if (!window.__micReady()) throw new Error('PCM arrived before the simulated microphone opened');
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const pcm = new Float32Array(bytes.buffer);
    const src = context.createBufferSource();
    src.buffer = context.createBuffer(1, pcm.length, rate);
    src.buffer.copyToChannel(pcm, 0);
    src.connect(destination);
    src.onended = () => src.disconnect();
    // Bypass the outgoing tap. A simulated mic must never transmit itself.
    nativeStart.call(src);
  };
  AudioBufferSourceNode.prototype.start = function(...args) {
    const result = nativeStart.apply(this, args);
    const buf = this.buffer;
    if (!buf || buf.numberOfChannels !== 1 || buf.sampleRate !== rate) return result;
    const pcm = buf.getChannelData(0);
    const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 16384) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
    }
    const payload = btoa(binary);
    const delay = Math.max(0, (args[0] || 0) - this.context.currentTime);
    setTimeout(() => window.__forwardPCM(payload), delay * 1000);
    return result;
  };
}

function historyMatches({role, lines}) {
  const norm = s => s.replace(/[‘’]/g, "'").replace(/\s+/g,' ').trim().toLowerCase();
  const rows = [...document.querySelectorAll('#history .heard, #history .said')];
  const matches = items => lines.every((line,i) => {
    const direction = i % 2 === (role === 'lead' ? 0 : 1) ? 'said' : 'heard';
    return items[i]?.classList.contains(direction) && norm(items[i].textContent).includes(norm(line));
  });
  // Support either oldest or newest entry at the top.
  return matches(rows) || matches(rows.reverse());
}

async function main() {
  const browser = await chromium.launch({
    executablePath:'/usr/bin/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']
  });
  const pages = {}, started = new Set(), sent = {laptop:0,phone:0};
  let closing = false, fail;
  const reported = new Promise((_,reject) => { fail = reject; });
  function error(who, detail) {
    if (!closing) fail(new Error(who + ': ' + (detail.stack || detail)));
  }
  async function prepare(who) {
    const {role,voice,width,height} = devices[who];
    const other = who === 'laptop' ? 'phone' : 'laptop';
    const page = pages[who] = await browser.newPage({
      viewport:{width,height},isMobile:true,hasTouch:true
    });
    page.setDefaultTimeout(7000);
    page.on('pageerror', e => error(who,e));
    page.on('crash', () => error(who,'browser page crashed'));
    page.on('console', m => {
      if (m.type() === 'error') error(who,m.text());
    });
    await page.route('**/favicon.ico', route => route.fulfill({status:204}));
    await page.exposeFunction('__forwardPCM', async payload => {
      if (closing) return;
      try {
        const raw = Buffer.from(payload,'base64');
        assert.ok(raw.length > 0 && raw.length % 4 === 0,'bad Float32 PCM size');
        await pages[other].evaluate(b64 => window.__feedMic(b64),raw.toString('base64'));
        sent[who]++;
        console.log(who + ' -> ' + other,raw.length/4,'samples');
      } catch (e) { error(who,e); }
    });
    await page.addInitScript(virtualMic);
    const response = await page.goto(origin,{waitUntil:'domcontentloaded',timeout:10000});
    assert.ok(response?.ok(),who+' could not load '+origin);
    await page.locator('#pairTab').click();
    await page.locator('#role').selectOption(role);
    await page.locator('#voice').selectOption(voice);
  }
  async function connect(who) {
    const page = pages[who];
    await page.locator('#connect').click();
    started.add(who);
    await page.waitForFunction(() => window.__micReady(),null,{timeout:5000});
  }
  async function test() {
    await Promise.all(Object.keys(devices).map(prepare));
    await connect('phone');
    const start = Date.now();
    await connect('laptop');
    await Promise.all(Object.keys(devices).map(who => pages[who].waitForFunction(
      historyMatches, {role:devices[who].role,lines}, {timeout:62000,polling:100}
    )));
    for (const [who,n] of Object.entries(sent)) assert.ok(n>=8,who+' sent fewer than two audio buffers');
    console.log('PASS two independent histories matched all sixteen turns in',((Date.now()-start)/1000).toFixed(2),'seconds');
  }
  try {
    await Promise.race([test(),reported]);
  } finally {
    closing = true;
    await Promise.all(Object.entries(pages).map(async ([who,page]) => {
      const snapshot = await page.evaluate(() => ({
        status:document.querySelector('#status')?.textContent,
        history:[...document.querySelectorAll('#history .heard, #history .said')]
          .map(row => row.className+' '+row.innerText.replace(/\s+/g,' ').trim())
      })).catch(e=>e.message);
      console.log(who, snapshot);
    }));
    await Promise.all([...started].map(who => pages[who].locator('#connect').click({timeout:1500}).catch(()=>{})));
    for(const [who,page] of Object.entries(pages)){
      if(!started.has(who))continue;
      await page.waitForFunction(()=>!window.__micReady(),null,{timeout:2000});
      assert.equal(await page.locator('#status').textContent(),'Microphone off');
      console.log('PASS',who,'released the microphone');
    }
    await browser.close();
  }
}
main().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
