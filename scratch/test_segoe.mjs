import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9242',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-segoe',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9242/json/list');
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

  // Test Segoe Script explicitly:
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Segoe Script', cursive";
      el.style.fontWeight = "bold";
      el.style.fontSize = "54px";
      el.textContent = "Attendo";
    `
  });
  await new Promise(r => setTimeout(r, 600));
  const snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/test_segoe_script.png', Buffer.from(snap.data, 'base64'));

  // Test Segoe Print explicitly:
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Segoe Print', cursive";
      el.style.fontWeight = "bold";
      el.style.fontSize = "52px";
      el.textContent = "Attendo";
    `
  });
  await new Promise(r => setTimeout(r, 600));
  const snap2 = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/test_segoe_print.png', Buffer.from(snap2.data, 'base64'));

  console.log('Saved segoe tests');
  ws.close();
} finally {
  chrome.kill();
}
