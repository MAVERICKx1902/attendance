import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9245',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-actual2',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9245/json/list');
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

  // Wait for loader to disappear
  for (let i = 0; i < 60; i++) {
    const chk = await send('Runtime.evaluate', {
      expression: `(() => {
        const hasBrand = !!document.querySelector(".brand-script");
        const loader = document.querySelector(".minimal-bottom-loader");
        const loadingText = document.body.innerText.includes("LOADING APPLICATION");
        return hasBrand && !loader && !loadingText;
      })()`
    });
    if (chk.result && chk.result.value) {
      console.log('Loader complete at iteration', i);
      break;
    }
    await new Promise(r => setTimeout(r, 300));
  }

  await new Promise(r => setTimeout(r, 1000));

  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelector('.brand-script');
      const cs = window.getComputedStyle(el);
      return {
        text: el.textContent.trim(),
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight
      };
    })()`,
    returnByValue: true
  });
  console.log('Live brand-script info:', info.result.value);

  const snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/live_attendo_capital_A.png', Buffer.from(snap.data, 'base64'));
  console.log('Saved live screenshot to scratch/live_attendo_capital_A.png');

  ws.close();
} finally {
  chrome.kill();
}
