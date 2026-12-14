import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9241',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-sizes',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9241/json/list');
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

  // Load Dancing Script font properly with 58px and tuned text-shadow
  await send('Runtime.evaluate', {
    expression: `(async () => {
      await document.fonts.load("700 48px 'Dancing Script'");
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Dancing Script', cursive";
      el.style.fontWeight = "700";
      el.className = "brand-script text-white text-[50px] sm:text-[58px] lg:text-[62px] mt-0.5 sm:mt-1";
      el.textContent = "Attendo";
    })()`,
    awaitPromise: true
  });

  await new Promise(r => setTimeout(r, 800));
  const snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/dancing_script_58px.png', Buffer.from(snap.data, 'base64'));
  console.log('Saved dancing_script_58px.png');

  ws.close();
} finally {
  chrome.kill();
}
