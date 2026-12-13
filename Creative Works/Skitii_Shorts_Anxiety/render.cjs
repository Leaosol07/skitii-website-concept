/* Frame-perfect renderer for the Skitii Shorts motion graphic.
   Launches headless Chrome, seeks the CSS animation timeline frame by frame
   and captures each frame as JPEG via the DevTools protocol. No dependencies. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const URL = process.env.PAGE_URL || 'http://127.0.0.1:8123/index.html';
const OUT = path.join(__dirname, 'frames');
const FPS = 30;
const DURATION = 60;               // seconds
const TOTAL = Number(process.env.FRAMES) || FPS * DURATION;      // 1800 frames by default
const PROFILE = path.join(process.env.TEMP || '.', 'skitii-headless-profile');

fs.mkdirSync(OUT, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitForEndpoint() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return await r.json();
    } catch (e) { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome debug endpoint did not start');
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

(async () => {
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--no-first-run', '--no-default-browser-check',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    await waitForEndpoint();

    const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(URL)}`, { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    const cdp = new CDP(ws);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: URL });
    await sleep(2500);

    const evalJS = async expr => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
      return r.result.value;
    };
    await evalJS('document.fonts.ready.then(() => document.fonts.status)');
    const imgs = await evalJS(`[...document.images].every(i => i.complete && i.naturalWidth > 0)`);
    if (!imgs) throw new Error('images not loaded');
    console.log('3D check:', await evalJS(`JSON.stringify({ gl: window.__glOK, seek3d: typeof window.__seek3d })`));

    const started = Date.now();
    for (let i = 0; i < TOTAL; i++) {
      const ms = (i * 1000) / FPS;
      await evalJS(`window.__det = true; window.__seek3d && window.__seek3d(${ms / 1000}); document.getAnimations().forEach(a => { a.pause(); a.currentTime = ${ms}; }); 1`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
      fs.writeFileSync(path.join(OUT, `frame-${String(i).padStart(4, '0')}.jpg`), Buffer.from(shot.data, 'base64'));
      if (i % 90 === 0) {
        const el = ((Date.now() - started) / 1000).toFixed(1);
        console.log(`frame ${i}/${TOTAL}  (${el}s elapsed)`);
      }
    }
    console.log(`DONE ${TOTAL} frames in ${((Date.now() - started) / 1000).toFixed(1)}s`);
    ws.close();
  } finally {
    chrome.kill();
  }
})().catch(e => { console.error('RENDER FAILED:', e.message); process.exit(1); });
