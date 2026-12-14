import { spawn } from 'child_process';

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

  // Check state before click
  let state = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.getElementById('themeToggleBtn');
      const body = document.body;
      const html = document.documentElement;
      const rect = btn.getBoundingClientRect().toJSON();
      const card = document.getElementById('loginCard').getBoundingClientRect().toJSON();
      return {
        rect,
        card,
        isDark: body.classList.contains('theme-dark'),
        isLight: body.classList.contains('theme-light'),
        htmlDark: html.classList.contains('dark')
      };
    })()`,
    returnByValue: true
  });
  console.log('1. BEFORE TOGGLE CLICK:', state.result.value);

  // Click theme toggle button
  await send('Runtime.evaluate', {
    expression: `document.getElementById('themeToggleBtn').click()`
  });
  await new Promise(r => setTimeout(r, 200));

  state = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body;
      const html = document.documentElement;
      return {
        isDark: body.classList.contains('theme-dark'),
        isLight: body.classList.contains('theme-light'),
        htmlDark: html.classList.contains('dark'),
        toastMsg: document.getElementById('toastMessage')?.textContent
      };
    })()`,
    returnByValue: true
  });
  console.log('2. AFTER TOGGLE TO LIGHT:', state.result.value);

  // Click again to toggle back to dark
  await send('Runtime.evaluate', {
    expression: `document.getElementById('themeToggleBtn').click()`
  });
  await new Promise(r => setTimeout(r, 200));

  state = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body;
      const html = document.documentElement;
      return {
        isDark: body.classList.contains('theme-dark'),
        isLight: body.classList.contains('theme-light'),
        htmlDark: html.classList.contains('dark'),
        toastMsg: document.getElementById('toastMessage')?.textContent
      };
    })()`,
    returnByValue: true
  });
  console.log('3. AFTER TOGGLE TO DARK:', state.result.value);

  ws.close();
} finally {
  chrome.kill();
  process.exit(0);
}
