import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9236',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-font8',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9236/json/list');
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

  // Trigger loading of Dancing Script by adding a test element and waiting for document.fonts.ready
  await send('Runtime.evaluate', {
    expression: `(async () => {
      await document.fonts.load("700 16px 'Dancing Script'");
      await document.fonts.load("700 16px Caveat");
      await document.fonts.load("800 16px 'Plus Jakarta Sans'");
      return {
        dancingReady: document.fonts.check("16px 'Dancing Script'"),
        caveatReady: document.fonts.check("16px Caveat")
      };
    })()`,
    awaitPromise: true,
    returnByValue: true
  });

  const check = await send('Runtime.evaluate', {
    expression: `({ dancing: document.fonts.check("16px 'Dancing Script'"), caveat: document.fonts.check("16px Caveat") })`,
    returnByValue: true
  });
  console.log('Fonts after load:', check.result.value);

  ws.close();
} finally {
  chrome.kill();
}
