// Screenshot capture: renders the real game in headless Chromium (via the
// sandbox wrapper + CDP pipe) and writes screenshots/*.jpg. The sandbox
// cannot read local files, so the ES modules are inlined into one HTML
// document in dependency order — same code, same canvas, real render.
// Usage: node shot.mjs [cover|play|climax|end ...]   (default: all four)

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const MODULES = ['config', 'maze', 'world', 'figures', 'art', 'panels', 'hud', 'shots', 'input', 'main'];

function bundle(shot) {
  const parts = MODULES.map((name) => {
    let src = readFileSync(join(here, 'game', 'src', `${name}.js`), 'utf8');
    src = src.replace(/^import[\s\S]*?;\n/gm, '');
    src = src.replace(/^export /gm, '');
    if (name === 'main') {
      src = src.replace("const shot = params.get('shot');", `const shot = ${JSON.stringify(shot)};`);
      src = src.replace("const seed = Number(params.get('seed')) || 20261212;", 'const seed = 20261212;');
    }
    return `// ---- ${name}.js ----\n${src}`;
  });
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;background:#081120}
    canvas{display:block;width:1280px;height:720px}
  </style></head><body>
  <canvas id="game" width="1280" height="720"></canvas>
  <script>\n${parts.join('\n')}\n</script></body></html>`;
}

const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox',
  ['--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
   '--remote-debugging-pipe', '--window-size=1280,720', 'about:blank'],
  { stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'], detached: true });
const write = chrome.stdio[3], read = chrome.stdio[4];
let buf = '', nextId = 0;
const pending = new Map();
read.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\0')) >= 0) {
    const msg = JSON.parse(buf.slice(0, i));
    buf = buf.slice(i + 1);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  }
});
const send = (method, params = {}, sessionId) => new Promise((res) => {
  const m = { id: ++nextId, method, params };
  if (sessionId) m.sessionId = sessionId;
  pending.set(m.id, res);
  write.write(JSON.stringify(m) + '\0');
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const scenes = process.argv.slice(2).length ? process.argv.slice(2) : ['cover', 'play', 'climax', 'end'];
const names = { cover: '1-cover.jpg', play: '2-play.jpg', climax: '3-climax.jpg', end: '4-end.jpg' };
mkdirSync(join(here, 'screenshots'), { recursive: true });

try {
  const { result: { targetInfos } } = await send('Target.getTargets');
  const page = targetInfos.find((t) => t.type === 'page');
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId);
  for (const scene of scenes) {
    await send('Page.navigate', { url: 'about:blank' }, sessionId);
    await sleep(400);
    const { result: { frameTree } } = await send('Page.getFrameTree', {}, sessionId);
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: bundle(scene) }, sessionId);
    let ready = false;
    for (let i = 0; i < 60 && !ready; i++) {
      await sleep(150);
      const r = await send('Runtime.evaluate',
        { expression: 'window.__shotReady === true', returnByValue: true }, sessionId);
      ready = r.result?.result?.value === true;
    }
    if (!ready) throw new Error(`scene ${scene} never signalled __shotReady`);
    await sleep(250);
    const shot = await send('Page.captureScreenshot',
      { format: 'jpeg', quality: 84, fromSurface: true, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 } },
      sessionId);
    const data = shot.result?.data;
    if (!data) throw new Error(`scene ${scene}: no screenshot data ${JSON.stringify(shot).slice(0, 300)}`);
    const file = join(here, 'screenshots', names[scene]);
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`${names[scene]}: ${Buffer.from(data, 'base64').length} bytes`);
  }
} finally {
  try { process.kill(-chrome.pid, 'SIGKILL'); } catch { chrome.kill('SIGKILL'); }
}
