import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9237',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-font9',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9237/json/list');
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

  // Check what font is used when cursive is set
  const fontUsed = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "cursive";
      return {
        fontFamily: window.getComputedStyle(el).fontFamily
      };
    })()`,
    returnByValue: true
  });
  console.log('Font used for cursive:', fontUsed.result.value);

  ws.close();
} finally {
  chrome.kill();
}
