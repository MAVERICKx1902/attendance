import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9243',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-compare',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9243/json/list');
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

  // Wait for loader to disappear completely
  for (let i = 0; i < 40; i++) {
    const chk = await send('Runtime.evaluate', { expression: '!document.querySelector(".minimal-bottom-loader") && !!document.querySelector(".brand-script")' });
    if (chk.result && chk.result.value) break;
    await new Promise(r => setTimeout(r, 500));
  }

  // Load fonts
  await send('Runtime.evaluate', {
    expression: `
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Satisfy&family=Dancing+Script:wght@700&display=swap';
      document.head.appendChild(link);
    `
  });
  await new Promise(r => setTimeout(r, 1200));

  // 1. Satisfy (bold, flowing, gorgeous capital A)
  await send('Runtime.evaluate', {
    expression: `(async () => {
      await document.fonts.load("48px Satisfy");
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Satisfy', cursive";
      el.style.fontSize = "52px";
      el.style.fontWeight = "400";
      el.style.lineHeight = "1.1";
      el.textContent = "Attendo";
    })()`,
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 600));
  let snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/compare_satisfy.png', Buffer.from(snap.data, 'base64'));

  // 2. Dancing Script 700
  await send('Runtime.evaluate', {
    expression: `(async () => {
      await document.fonts.load("700 48px 'Dancing Script'");
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Dancing Script', cursive";
      el.style.fontSize = "56px";
      el.style.fontWeight = "700";
      el.style.lineHeight = "1.1";
      el.textContent = "Attendo";
    })()`,
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 600));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/compare_dancing.png', Buffer.from(snap.data, 'base64'));

  console.log('Comparison screenshots saved');
  ws.close();
} finally {
  chrome.kill();
}
