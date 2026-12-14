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

  const typeString = async (str) => {
    for (const ch of str) {
      await send('Runtime.evaluate', {
        expression: `window.dispatchEvent(new KeyboardEvent('keydown', { key: '${ch}', bubbles: true }))`
      });
      await new Promise(r => setTimeout(r, 25));
    }
  };

  // 1. Initial State
  let state = await send('Runtime.evaluate', {
    expression: `(() => {
      const canvas = document.getElementById('arcadeCanvas');
      const panel = document.getElementById('liquidPanel');
      const brand = document.getElementById('brandOverlay');
      return {
        arcadeCanvasHidden: canvas ? canvas.classList.contains('hidden') : null,
        isArcadeActive: panel ? panel.classList.contains('arcade-active') : null,
        brandHidden: brand ? (brand.classList.contains('hidden') || brand.classList.contains('faded-out')) : null
      };
    })()`,
    returnByValue: true
  });
  console.log('1. INITIAL STATE:', state.result.value);

  // 2. Type 'dino123' to activate Dino
  await typeString('dino123');
  await new Promise(r => setTimeout(r, 200));

  state = await send('Runtime.evaluate', {
    expression: `(() => {
      const canvas = document.getElementById('arcadeCanvas');
      const panel = document.getElementById('liquidPanel');
      const brand = document.getElementById('brandOverlay');
      const toast = document.getElementById('toastMessage');
      return {
        arcadeCanvasHidden: canvas ? canvas.classList.contains('hidden') : null,
        isArcadeActive: panel ? panel.classList.contains('arcade-active') : null,
        brandFadedOut: brand ? brand.classList.contains('faded-out') : null,
        toastMessage: toast ? toast.textContent.trim() : null
      };
    })()`,
    returnByValue: true
  });
  console.log('2. AFTER TYPING dino123 (OPENED):', state.result.value);

  // 3. Type 'dino123' again to trigger fade away
  await typeString('dino123');

  // Immediately check fading state (within 50ms)
  let fadeState = await send('Runtime.evaluate', {
    expression: `(() => {
      const canvas = document.getElementById('arcadeCanvas');
      const hud = document.getElementById('arcadeHud');
      const brand = document.getElementById('brandOverlay');
      const panel = document.getElementById('liquidPanel');
      return {
        canvasFadingOut: canvas ? canvas.classList.contains('arcade-fading-out') : null,
        hudFadingOut: hud ? hud.classList.contains('arcade-fading-out') : null,
        brandRestored: brand ? !brand.classList.contains('faded-out') : null,
        panelArcadeRemoved: panel ? !panel.classList.contains('arcade-active') : null
      };
    })()`,
    returnByValue: true
  });
  console.log('3. FADE-OUT IN PROGRESS (DURING 400ms TRANSITION):', fadeState.result.value);

  // Wait 500ms for fade transition to finish
  await new Promise(r => setTimeout(r, 500));

  state = await send('Runtime.evaluate', {
    expression: `(() => {
      const canvas = document.getElementById('arcadeCanvas');
      const panel = document.getElementById('liquidPanel');
      const brand = document.getElementById('brandOverlay');
      const toast = document.getElementById('toastMessage');
      return {
        arcadeCanvasHidden: canvas ? canvas.classList.contains('hidden') : null,
        isArcadeActive: panel ? panel.classList.contains('arcade-active') : null,
        brandVisible: brand ? (!brand.classList.contains('hidden') && !brand.classList.contains('faded-out')) : null,
        toastMessage: toast ? toast.textContent.trim() : null
      };
    })()`,
    returnByValue: true
  });
  console.log('4. AFTER FADE-OUT COMPLETE (BACK TO OPTICAL WATER):', state.result.value);

  // 5. Test Exit via Escape
  await typeString('dino123');
  await new Promise(r => setTimeout(r, 200));
  await send('Runtime.evaluate', {
    expression: `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`
  });
  await new Promise(r => setTimeout(r, 500));

  const escState = await send('Runtime.evaluate', {
    expression: `(() => {
      const canvas = document.getElementById('arcadeCanvas');
      const panel = document.getElementById('liquidPanel');
      return {
        canvasHiddenAfterEsc: canvas ? canvas.classList.contains('hidden') : null,
        panelArcadeActive: panel ? panel.classList.contains('arcade-active') : null
      };
    })()`,
    returnByValue: true
  });
  console.log('5. AFTER ESCAPE EXIT:', escState.result.value);

  ws.close();
} finally {
  chrome.kill();
  process.exit(0);
}
