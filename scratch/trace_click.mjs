import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9248',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-clicktrace',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9248/json/list');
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

  for (let i = 0; i < 40; i++) {
    const chk = await send('Runtime.evaluate', {
      expression: '!document.body.innerText.includes("LOADING APPLICATION") && !!document.getElementById("themeToggleBtn")'
    });
    if (chk.result && chk.result.value) break;
    await new Promise(r => setTimeout(r, 400));
  }

  const s0 = await send('Runtime.evaluate', {
    expression: `({
      body: document.body.className,
      html: document.documentElement.className,
      hasOnclick: typeof document.getElementById('themeToggleBtn').onclick
    })`,
    returnByValue: true
  });
  console.log('Before click:', s0.result.value);

  const clickRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.getElementById('themeToggleBtn');
      if (btn.onclick) {
        btn.onclick(new MouseEvent('click'));
        return { clickedViaOnclick: true, body: document.body.className, html: document.documentElement.className };
      } else {
        btn.click();
        return { clickedViaDomClick: true, body: document.body.className, html: document.documentElement.className };
      }
    })()`,
    returnByValue: true
  });
  console.log('Immediately after click:', clickRes.result.value);

  await new Promise(r => setTimeout(r, 600));

  const s1 = await send('Runtime.evaluate', {
    expression: `({
      body: document.body.className,
      html: document.documentElement.className,
      cardBg: window.getComputedStyle(document.getElementById('loginCard')).backgroundColor
    })`,
    returnByValue: true
  });
  console.log('600ms after click:', s1.result.value);

  ws.close();
} finally {
  chrome.kill();
}
