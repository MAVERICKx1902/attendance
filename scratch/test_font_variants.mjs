import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9232',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-font4',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9232/json/list');
  const tabs = await res.json();
  const tab = tabs.find(t => t.url.includes('5173')) || tabs[0];
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  let id = 1;
  const send = (m, p = {}) => new Promise(resolve => {
    const cur = id++;
    const h = (e) => {
      const d = JSON.parse(e.data);
      if (d.id === cur) { ws.removeEventListener('message', h); resolve(d.result); }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: cur, method: m, params: p }));
  });
  await new Promise(r => ws.addEventListener('open', r));
  await send('Runtime.enable');
  await send('Page.enable');

  for (let i = 0; i < 30; i++) {
    const chk = await send('Runtime.evaluate', { expression: '!!document.querySelector(".brand-script")' });
    if (chk.result && chk.result.value) break;
    await new Promise(r => setTimeout(r, 500));
  }

  // Variant A: Dancing Script 'A' with subtle stroke to perfectly match Pacifico's juicy weight
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "Pacifico, cursive";
      el.innerHTML = '<span style="font-family: \'Dancing Script\', cursive; font-weight: 700; font-size: 1.26em; display: inline-block; vertical-align: -0.05em; margin-right: -0.04em; -webkit-text-stroke: 1.2px currentColor; paint-order: stroke fill;">A</span>ttendo';
    `
  });
  await new Promise(r => setTimeout(r, 600));
  let snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_thick_A.png', Buffer.from(snap.data, 'base64'));

  // Variant B: Caveat 700 'A'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "Pacifico, cursive";
      el.innerHTML = '<span style="font-family: \'Caveat\', cursive; font-weight: 700; font-size: 1.35em; display: inline-block; vertical-align: -0.02em; margin-right: -0.02em; -webkit-text-stroke: 1px currentColor;">A</span>ttendo';
    `
  });
  await new Promise(r => setTimeout(r, 600));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_caveat_A.png', Buffer.from(snap.data, 'base64'));

  console.log('Saved variants A & B');
  ws.close();
} finally {
  chrome.kill();
}
