import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9225',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-dino-removed',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const versionRes = await fetch('http://127.0.0.1:9225/json/list');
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

  // Verify DOM elements
  const checkDom = await send('Runtime.evaluate', {
    expression: `(() => {
      return {
        arcadeCanvas: !!document.getElementById('arcadeCanvas'),
        arcadeHud: !!document.getElementById('arcadeHud'),
        liquidCanvas: !!document.getElementById('liquidCanvas'),
        liquidPanel: !!document.getElementById('liquidPanel'),
        isDinoActiveFn: typeof window.__isDinoActive,
        activateArcadeFn: typeof window.__activateArcadeMode,
        triggerCapillarySplashFn: typeof window.__triggerCapillarySplash,
      };
    })()`,
    returnByValue: true
  });
  console.log('DOM & window inspection:', JSON.stringify(checkDom.result.value, null, 2));

  // Try typing dino123
  for (const ch of 'dino123') {
    await send('Runtime.evaluate', {
      expression: `window.dispatchEvent(new KeyboardEvent('keydown', { key: '${ch}', bubbles: true }))`
    });
    await new Promise(r => setTimeout(r, 20));
  }

  const postTyping = await send('Runtime.evaluate', {
    expression: `(() => {
      return {
        arcadeCanvasStillAbsent: !document.getElementById('arcadeCanvas'),
        liquidCanvasActive: !!document.getElementById('liquidCanvas')
      };
    })()`,
    returnByValue: true
  });
  console.log('Post typing dino123:', JSON.stringify(postTyping.result.value, null, 2));

  ws.close();
} finally {
  chrome.kill();
}
