import { spawn } from 'child_process';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9246',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-theme-persist',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9246/json/list');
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

  await new Promise(r => setTimeout(r, 1500));

  // Test 1: Check initial boot styles
  console.log('--- TEST 1: Initial Boot Theme Variables ---');
  let evalResult = await send('Runtime.evaluate', {
    expression: `(() => {
      const root = document.documentElement;
      return {
        accent: root.style.getPropertyValue('--theme-accent-primary'),
        colorThemeDataset: root.dataset.colorTheme,
        localTheme: localStorage.getItem('attendo-color-theme'),
        appTheme: localStorage.getItem('app-theme')
      };
    })()`,
    returnByValue: true
  });
  console.log('Initial Boot:', evalResult.result.value);

  // Test 2: Switch to wine-red
  console.log('--- TEST 2: Switch to Wine Red ---');
  evalResult = await send('Runtime.evaluate', {
    expression: `(() => {
      const event = new CustomEvent('app-theme-changed', {
        detail: { colorTheme: 'wine-red' }
      });
      window.dispatchEvent(event);
      localStorage.setItem('attendo-color-theme', 'wine-red');
      localStorage.setItem('app-color-theme', 'wine-red');
      // Also invoke the themeManager if exposed or trigger button
      const root = document.documentElement;
      return {
        accent: root.style.getPropertyValue('--theme-accent-primary'),
        heroGradient: root.style.getPropertyValue('--theme-hero-gradient')
      };
    })()`,
    returnByValue: true
  });
  console.log('Wine Red switch result:', evalResult.result.value);

  // Test 3: Reload page to verify persistence
  console.log('--- TEST 3: Reload & Verify Persistence ---');
  await send('Page.reload');
  await new Promise(r => setTimeout(r, 2000));

  evalResult = await send('Runtime.evaluate', {
    expression: `(() => {
      const root = document.documentElement;
      return {
        accent: root.style.getPropertyValue('--theme-accent-primary'),
        colorThemeDataset: root.dataset.colorTheme,
        localTheme: localStorage.getItem('attendo-color-theme'),
        heroGradient: root.style.getPropertyValue('--theme-hero-gradient'),
        isDark: root.classList.contains('dark')
      };
    })()`,
    returnByValue: true
  });
  console.log('After Reload (Wine Red retained):', evalResult.result.value);

  // Test 4: Switch to imperial-emerald
  console.log('--- TEST 4: Switch to Imperial Emerald ---');
  evalResult = await send('Runtime.evaluate', {
    expression: `(() => {
      localStorage.setItem('attendo-color-theme', 'imperial-emerald');
      localStorage.setItem('app-color-theme', 'imperial-emerald');
      window.dispatchEvent(new CustomEvent('app-theme-changed', { detail: { colorTheme: 'imperial-emerald' } }));
      const root = document.documentElement;
      return {
        accent: root.style.getPropertyValue('--theme-accent-primary'),
        colorThemeDataset: root.dataset.colorTheme
      };
    })()`,
    returnByValue: true
  });
  console.log('Imperial Emerald result:', evalResult.result.value);

  // Test 5: Reload page again
  console.log('--- TEST 5: Reload & Verify Imperial Emerald Persistence ---');
  await send('Page.reload');
  await new Promise(r => setTimeout(r, 2000));

  evalResult = await send('Runtime.evaluate', {
    expression: `(() => {
      const root = document.documentElement;
      return {
        accent: root.style.getPropertyValue('--theme-accent-primary'),
        colorThemeDataset: root.dataset.colorTheme,
        localTheme: localStorage.getItem('attendo-color-theme')
      };
    })()`,
    returnByValue: true
  });
  console.log('After Reload (Emerald retained):', evalResult.result.value);

  // Reset back to cobalt-blue for standard default
  await send('Runtime.evaluate', {
    expression: `(() => {
      localStorage.setItem('attendo-color-theme', 'cobalt-blue');
      localStorage.setItem('app-color-theme', 'cobalt-blue');
    })()`
  });
  console.log('Reset default back to cobalt-blue.');

  ws.close();
} catch (err) {
  console.error('Error during test:', err);
} finally {
  chrome.kill();
  process.exit(0);
}
