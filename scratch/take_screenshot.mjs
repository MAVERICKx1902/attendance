import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9228',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-ss',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const versionRes = await fetch('http://127.0.0.1:9228/json/list');
  const tabs = await versionRes.json();
  const tab = tabs.find(t => t.url.includes('5173')) || tabs[0];
  const ws = new WebSocket(tab.webSocketDebuggerUrl);

  let msgId = 1;
  const send = (method, params = {}) => {
    return new Promise((resolve) => {
      const id = msgId++;
      const handler = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener('message', handler);
          resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  await new Promise(r => ws.addEventListener('open', r));
  await send('Page.enable');
  await send('Runtime.enable');

  for (let i = 0; i < 30; i++) {
    const chk = await send('Runtime.evaluate', { expression: '!!document.querySelector(".brand-script")' });
    if (chk.result && chk.result.value) {
      console.log('Found .brand-script at iteration', i);
      break;
    }
    await new Promise(r => setTimeout(r, 500));
  }

  // Wait extra 1s for fonts to render
  await new Promise(r => setTimeout(r, 1000));

  const { data } = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/login_attendo_view2.png', Buffer.from(data, 'base64'));
  console.log('Screenshot saved to scratch/login_attendo_view2.png');

  // Also inspect what textContent is inside .brand-script
  const textInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelector('.brand-script');
      if (!el) return null;
      const computed = window.getComputedStyle(el);
      return {
        textContent: el.textContent,
        fontFamily: computed.fontFamily,
        textTransform: computed.textTransform
      };
    })()`,
    returnByValue: true
  });
  console.log('brand-script info:', textInfo.result.value);

  ws.close();
} finally {
  chrome.kill();
}
