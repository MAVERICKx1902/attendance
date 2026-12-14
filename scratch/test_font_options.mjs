import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9230',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-font2',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9230/json/list');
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

  // Wait for .brand-script
  for (let i = 0; i < 20; i++) {
    const chk = await send('Runtime.evaluate', { expression: '!!document.querySelector(".brand-script")' });
    if (chk.result && chk.result.value) break;
    await new Promise(r => setTimeout(r, 500));
  }

  // 1. Dancing Script (as used in dashboard / App.tsx header!)
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Dancing Script', 'Caveat', cursive";
      el.style.fontWeight = "700";
      el.style.fontSize = "62px";
      el.style.lineHeight = "1.05";
      el.textContent = "Attendo";
    `
  });
  await new Promise(r => setTimeout(r, 500));
  let snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_dancing_script.png', Buffer.from(snap.data, 'base64'));

  // 2. Dancing Script specifically for capital 'A', Pacifico for 'ttendo'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "Pacifico, cursive";
      el.style.fontWeight = "400";
      el.style.fontSize = "";
      el.style.lineHeight = "1.15";
      el.innerHTML = '<span style="font-family: \'Dancing Script\', cursive; font-weight: 700; font-size: 1.22em; display: inline-block; vertical-align: -0.04em; margin-right: -0.03em;">A</span>ttendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_hybrid_A.png', Buffer.from(snap.data, 'base64'));

  // 3. Caveat
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Caveat', cursive";
      el.style.fontWeight = "700";
      el.style.fontSize = "68px";
      el.style.lineHeight = "1";
      el.textContent = "Attendo";
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_caveat.png', Buffer.from(snap.data, 'base64'));

  console.log('Generated font comparison screenshots!');
  ws.close();
} finally {
  chrome.kill();
}
