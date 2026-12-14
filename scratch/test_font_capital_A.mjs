import { spawn } from 'child_process';
import fs from 'fs';

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9233',
  '--user-data-dir=C:\\Users\\Mervin\\AppData\\Local\\Temp\\chrome-test-profile-font5',
  'http://localhost:5173'
]);

await new Promise(r => setTimeout(r, 2000));

try {
  const res = await fetch('http://127.0.0.1:9233/json/list');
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

  // Add Google Fonts for various distinct, unmistakable Capital A styles:
  // - Great Vibes
  // - Satisfy
  // - Yellowtail
  // - Montserrat / Plus Jakarta Sans bold
  await send('Runtime.evaluate', {
    expression: `
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Satisfy&family=Yellowtail&family=Kaushan+Script&family=Lobster&display=swap';
      document.head.appendChild(link);
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Option 1: Plus Jakarta Sans / Inter Bold 'A' + Pacifico 'ttendo'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "Pacifico, cursive";
      el.innerHTML = '<span style="font-family: \'Plus Jakarta Sans\', sans-serif; font-weight: 800; font-size: 1.05em; display: inline-block; vertical-align: -0.02em; margin-right: 0.02em; letter-spacing: -0.02em;">A</span>ttendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  let snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_opt1_bold_sans_A.png', Buffer.from(snap.data, 'base64'));

  // Option 2: Satisfy font for whole word 'Attendo'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Satisfy', cursive";
      el.style.fontSize = "54px";
      el.innerHTML = 'Attendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_opt2_satisfy.png', Buffer.from(snap.data, 'base64'));

  // Option 3: Yellowtail font for whole word 'Attendo'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Yellowtail', cursive";
      el.style.fontSize = "54px";
      el.innerHTML = 'Attendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_opt3_yellowtail.png', Buffer.from(snap.data, 'base64'));

  // Option 4: Kaushan Script font for whole word 'Attendo'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "'Kaushan Script', cursive";
      el.style.fontSize = "50px";
      el.innerHTML = 'Attendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_opt4_kaushan.png', Buffer.from(snap.data, 'base64'));

  // Option 5: Great Vibes 'A' + Pacifico 'ttendo'
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "Pacifico, cursive";
      el.style.fontSize = "";
      el.innerHTML = '<span style="font-family: \'Great Vibes\', cursive; font-size: 1.4em; font-weight: 700; display: inline-block; vertical-align: -0.06em; margin-right: -0.05em;">A</span>ttendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_opt5_great_vibes_A.png', Buffer.from(snap.data, 'base64'));

  // Option 6: Custom SVG stylized script capital A matching Pacifico
  // In Pacifico style, a classic retro brush capital 'A' with apex, left stem, right downstem and cross swash
  await send('Runtime.evaluate', {
    expression: `
      const el = document.querySelector(".brand-script");
      el.style.fontFamily = "Pacifico, cursive";
      el.style.fontSize = "";
      // Let's test a clean SVG capital A that matches Pacifico's stroke and curvature
      el.innerHTML = '<svg style="display:inline-block; vertical-align: -0.1em; margin-right: -2px; width: 0.9em; height: 1em; fill: currentColor; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));" viewBox="0 0 100 115"><path d="M 46 15 C 49 15 52 18 54 23 L 84 94 C 86 98 84 103 80 105 C 76 107 71 105 68 100 L 60 80 L 32 80 L 26 98 C 24 103 19 106 14 104 C 10 102 8 97 10 92 L 40 19 C 42 16 44 15 46 15 Z M 46 42 L 36 68 L 56 68 Z"/></svg>ttendo';
    `
  });
  await new Promise(r => setTimeout(r, 500));
  snap = await send('Page.captureScreenshot');
  fs.writeFileSync('scratch/font_opt6_svg_A.png', Buffer.from(snap.data, 'base64'));

  console.log('Finished capturing all 6 options');
  ws.close();
} finally {
  chrome.kill();
}
