import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9249',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-lightmount',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9249/json/list');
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

  // Set localStorage app-theme to 'light' and reload
  await send('Runtime.evaluate', {
    expression: `localStorage.setItem('app-theme', 'light')`
  });
  await send('Page.reload');

  // Wait for loader to disappear
  for (let i = 0; i < 40; i++) {
    const chk = await send('Runtime.evaluate', {
      expression: '!document.body.innerText.includes("LOADING APPLICATION") && !!document.getElementById("themeToggleBtn")'
    });
    if (chk.result && chk.result.value) break;
    await new Promise(r => setTimeout(r, 400));
  }

  const initialLight = await send('Runtime.evaluate', {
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
  console.log('INITIAL STATE IN LIGHT MODE (before click):', initialLight.result.value);

  // Single click should toggle to dark mode
  await send('Runtime.evaluate', {
    expression: `document.getElementById('themeToggleBtn').click()`
  });
  await new Promise(r => setTimeout(r, 500));

  const afterSingleClick = await send('Runtime.evaluate', {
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
  console.log('AFTER SINGLE CLICK (to dark):', afterSingleClick.result.value);

  ws.close();
} finally {
  chrome.kill();
}
