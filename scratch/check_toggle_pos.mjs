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

  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.getElementById('themeToggleBtn');
      const card = document.getElementById('loginCard');
      const form = document.getElementById('loginForm');
      const panel = document.getElementById('liquidPanel');
      return {
        themeToggleRect: btn ? btn.getBoundingClientRect().toJSON() : null,
        cardRect: card ? card.getBoundingClientRect().toJSON() : null,
        formRect: form ? form.getBoundingClientRect().toJSON() : null,
        panelRect: panel ? panel.getBoundingClientRect().toJSON() : null,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight
      };
    })()`,
    returnByValue: true
  });
  console.log('TOGGLE POSITION INFO:', JSON.stringify(info.result.value, null, 2));

  // Capture screenshot to see where it is
  const ss = await send('Page.captureScreenshot', { format: 'png' });
  if (ss && ss.data) {
    fs.writeFileSync('scratch/login_view.png', Buffer.from(ss.data, 'base64'));
    console.log('Saved screenshot to scratch/login_view.png');
  }

  ws.close();
} finally {
  chrome.kill();
  process.exit(0);
}
