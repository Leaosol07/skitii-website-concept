/* Renders each Instagram carousel slide (1080x1350) to PNG via CDP element clips. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const URL = 'http://127.0.0.1:8123/carousel.html';
const OUT = path.join(__dirname, 'carousel_slides');
const PROFILE = path.join(process.env.TEMP || '.', 'skitii-headless-profile');

fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitForEndpoint() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return await r.json();
    } catch (e) {}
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
    '--no-first-run', '--no-default-browser-check', '--force-device-scale-factor=1',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, 'about:blank'
  ], { stdio: 'ignore' });

  try {
    await waitForEndpoint();
    const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(URL)}`, { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    const cdp = new CDP(ws);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1350, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: URL });
    await sleep(2200);

    const evalJS = async expr => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
      return r.result.value;
    };
    await evalJS('document.fonts.ready.then(() => document.fonts.status)');
    const imgs = await evalJS(`[...document.images].every(i => i.complete && i.naturalWidth > 0)`);
    if (!imgs) throw new Error('images not loaded');

    for (let i = 1; i <= 6; i++) {
      const metrics = await evalJS(`(() => {
        const s = document.getElementById('slide-${i}');
        const sr = s.getBoundingClientRect();
        const leaves = [...s.querySelectorAll('*')].filter(el => el.children.length === 0 && (el.textContent||'').trim() && getComputedStyle(el).opacity !== '0');
        let maxB = 0, maxR = 0;
        leaves.forEach(el => { const r = el.getBoundingClientRect(); maxB = Math.max(maxB, r.bottom - sr.top); maxR = Math.max(maxR, r.right - sr.left); });
        const swipe = s.querySelector('.s1-swipe'), foot = s.querySelector('.foot'), main = s.querySelector('.s1-main');
        return { maxTextBottom: Math.round(maxB), maxTextRight: Math.round(maxR),
          mainBottom: main ? Math.round(main.getBoundingClientRect().bottom - sr.top) : null,
          swipeTop: swipe ? Math.round(swipe.getBoundingClientRect().top - sr.top) : null,
          footTop: foot ? Math.round(foot.getBoundingClientRect().top - sr.top) : null };
      })()`);
      console.log(`  slide ${i} metrics: ${JSON.stringify(metrics)}`);
      const rect = await evalJS(`(() => { const r = document.getElementById('slide-${i}').getBoundingClientRect();
        return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })()`);
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: rect.x, y: rect.y, width: rect.w, height: rect.h, scale: 1 },
        captureBeyondViewport: true
      });
      const file = path.join(OUT, `slide-${i}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      console.log(`slide ${i}: ${rect.w}x${rect.h} -> ${file}`);
    }
    ws.close();
  } finally {
    chrome.kill();
  }
})().catch(e => { console.error('CAROUSEL FAILED:', e.message); process.exit(1); });
