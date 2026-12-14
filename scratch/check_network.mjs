import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9239',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-net',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9239/json/list');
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

  const netCheck = await send('Runtime.evaluate', {
    expression: `(async () => {
      try {
        const r = await fetch('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap');
        const text = await r.text();
        return { ok: r.ok, length: text.length, sample: text.slice(0, 100) };
      } catch (err) {
        return { error: err.message };
      }
    })()`,
    awaitPromise: true,
    returnByValue: true
  });
  console.log('Network check in browser:', netCheck.result.value);

  ws.close();
} finally {
  chrome.kill();
}
