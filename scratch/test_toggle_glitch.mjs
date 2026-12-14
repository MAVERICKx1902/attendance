import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9247',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-glitch',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9247/json/list');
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

  // Wait for loader to disappear
  for (let i = 0; i < 40; i++) {
    const chk = await send('Runtime.evaluate', {
      expression: '!document.body.innerText.includes("LOADING APPLICATION") && !!document.getElementById("themeToggleBtn")'
    });
    if (chk.result && chk.result.value) break;
    await new Promise(r => setTimeout(r, 400));
  }

  // State 0: Initial Mount State
  const initial = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body;
      const html = document.documentElement;
      const card = document.getElementById('loginCard');
      const input = document.getElementById('emailInput');
      const thumb = document.querySelector('.theme-switch-thumb');
      return {
        htmlClasses: html.className,
        bodyClasses: body.className,
        cardBg: window.getComputedStyle(card).backgroundColor,
        cardBorder: window.getComputedStyle(card).borderColor,
        inputBg: input ? window.getComputedStyle(input).backgroundColor : null,
        thumbTransform: thumb ? window.getComputedStyle(thumb).transform : null
      };
    })()`,
    returnByValue: true
  });
  console.log('INITIAL STATE (before any click):', initial.result.value);

  // Click 1 on themeToggleBtn
  await send('Runtime.evaluate', {
    expression: `document.getElementById('themeToggleBtn').click()`
  });
  await new Promise(r => setTimeout(r, 500));

  const afterClick1 = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body;
      const html = document.documentElement;
      const card = document.getElementById('loginCard');
      const input = document.getElementById('emailInput');
      const thumb = document.querySelector('.theme-switch-thumb');
      return {
        htmlClasses: html.className,
        bodyClasses: body.className,
        cardBg: window.getComputedStyle(card).backgroundColor,
        cardBorder: window.getComputedStyle(card).borderColor,
        inputBg: input ? window.getComputedStyle(input).backgroundColor : null,
        thumbTransform: thumb ? window.getComputedStyle(thumb).transform : null
      };
    })()`,
    returnByValue: true
  });
  console.log('AFTER CLICK 1:', afterClick1.result.value);

  // Click 2 on themeToggleBtn
  await send('Runtime.evaluate', {
    expression: `document.getElementById('themeToggleBtn').click()`
  });
  await new Promise(r => setTimeout(r, 500));

  const afterClick2 = await send('Runtime.evaluate', {
    expression: `(() => {
      const body = document.body;
      const html = document.documentElement;
      const card = document.getElementById('loginCard');
      const input = document.getElementById('emailInput');
      const thumb = document.querySelector('.theme-switch-thumb');
      return {
        htmlClasses: html.className,
        bodyClasses: body.className,
        cardBg: window.getComputedStyle(card).backgroundColor,
        cardBorder: window.getComputedStyle(card).borderColor,
        inputBg: input ? window.getComputedStyle(input).backgroundColor : null,
        thumbTransform: thumb ? window.getComputedStyle(thumb).transform : null
      };
    })()`,
    returnByValue: true
  });
  console.log('AFTER CLICK 2 (back to dark):', afterClick2.result.value);

  ws.close();
} finally {
  chrome.kill();
}
