import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9223',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const versionRes = await fetch('http://127.0.0.1:9223/json/list');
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
  await send('Runtime.enable');

  // Test Option 1: Top-Right of Card (position: absolute !important)
  const opt1 = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.getElementById('themeToggleBtn');
      btn.style.setProperty('position', 'absolute', 'important');
      btn.style.setProperty('top', '18px');
      btn.style.setProperty('right', '20px');
      btn.style.setProperty('left', 'auto');
      const rect = btn.getBoundingClientRect().toJSON();
      const card = document.getElementById('loginCard').getBoundingClientRect().toJSON();
      return { rect, card };
    })()`,
    returnByValue: true
  });
  console.log('OPTION 1 (CARD TOP-RIGHT):', opt1.result.value);

  // Test Option 2: Top-Right of Viewport (fixed top-5 right-6)
  const opt2 = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.getElementById('themeToggleBtn');
      btn.style.setProperty('position', 'fixed', 'important');
      btn.style.setProperty('top', '20px');
      btn.style.setProperty('right', '24px');
      btn.style.setProperty('left', 'auto');
      return btn.getBoundingClientRect().toJSON();
    })()`,
    returnByValue: true
  });
  console.log('OPTION 2 (VIEWPORT TOP-RIGHT):', opt2.result.value);

  ws.close();
} finally {
  chrome.kill();
  process.exit(0);
}
