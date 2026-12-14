import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9238',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-font10',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9238/json/list');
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

  const check = await send('Runtime.evaluate', {
    expression: `(() => {
      return {
        dancing500: document.fonts.check("500 16px 'Dancing Script'"),
        dancing700: document.fonts.check("700 16px 'Dancing Script'"),
        caveat600: document.fonts.check("600 16px Caveat"),
        caveat700: document.fonts.check("700 16px Caveat"),
        jakarta700: document.fonts.check("700 16px 'Plus Jakarta Sans'"),
        pacifico400: document.fonts.check("400 16px Pacifico")
      };
    })()`,
    returnByValue: true
  });
  console.log('Fonts weight check:', check.result.value);

  ws.close();
} finally {
  chrome.kill();
}
