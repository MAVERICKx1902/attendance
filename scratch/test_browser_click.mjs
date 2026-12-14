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

  // Open popover
  await send('Runtime.evaluate', { expression: `document.getElementById('floatingKeyBtn').click()` });
  await new Promise(r => setTimeout(r, 150));

  // Switch to Themes tab
  await send('Runtime.evaluate', {
    expression: `(() => {
      const tabs = document.querySelectorAll('.popover-tab');
      if (tabs[1]) tabs[1].click();
    })()`
  });
  await new Promise(r => setTimeout(r, 150));

  // Switch to Blue
  const blueRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const themeBtns = document.querySelectorAll('.mb-3 button');
      // Look for button containing Cobalt Blue
      const allBtns = Array.from(document.querySelectorAll('button'));
      const blueBtn = allBtns.find(b => b.textContent.includes('Cobalt Blue'));
      if (blueBtn) blueBtn.click();
      return {
        accentPrimary: document.documentElement.style.getPropertyValue('--accent-primary'),
        accentRgb: document.documentElement.style.getPropertyValue('--accent-rgb')
      };
    })()`,
    returnByValue: true
  });
  console.log('THEME AFTER BLUE CLICK:', blueRes.result.value);

  // Switch to Green
  const greenRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const allBtns = Array.from(document.querySelectorAll('button'));
      const greenBtn = allBtns.find(b => b.textContent.includes('Emerald'));
      if (greenBtn) greenBtn.click();
      return {
        accentPrimary: document.documentElement.style.getPropertyValue('--accent-primary'),
        accentRgb: document.documentElement.style.getPropertyValue('--accent-rgb')
      };
    })()`,
    returnByValue: true
  });
  console.log('THEME AFTER GREEN CLICK:', greenRes.result.value);

  ws.close();
} finally {
  chrome.kill();
  process.exit(0);
}
