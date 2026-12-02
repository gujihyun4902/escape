// 모든 테마가 열리는지 빠르게 확인해요 (퍼즐은 풀지 않아요). 올리기 전에 꼭 돌려 주세요.
// 실행: tools/playtest 폴더에서  node smoke.js
const { serve, findChrome, sleep } = require('./lib.js');
const puppeteer = require('puppeteer-core');

(async () => {
  const server = await serve();
  const port = server.address().port;
  const browser = await puppeteer.launch({ executablePath: findChrome(), headless: 'new', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
  let bad = 0;
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/?test`, { waitUntil: 'networkidle0' });
  const themes = await page.evaluate(() => [...document.querySelectorAll('#themes .theme')].map((b) => ({ name: b.querySelector('.name').textContent, ok: !b.disabled })));
  const ids = await page.evaluate(() => window.__test ? window.__test.themeIds() : []);
  for (let i = 0; i < ids.length; i++) {
    if (!themes[i].ok) { bad++; console.log('FAIL ' + themes[i].name + ' — 불러오지 못했어요'); continue; }
    errors.length = 0;
    await page.evaluate((id) => window.__test.pick(id), ids[i]);
    await page.evaluate(() => { document.getElementById('nickname').value = '점검'; });
    await page.click('#startBtn');
    await sleep(2500);
    const inGame = await page.evaluate(() => !document.getElementById('hud').hidden);
    const startErr = await page.$eval('#startError', (e) => e.textContent);
    if (!inGame || startErr || errors.length) { bad++; console.log('FAIL ' + themes[i].name + ' — ' + (startErr || errors.join(' / ') || '게임에 들어가지 못했어요')); }
    else console.log('OK   ' + themes[i].name);
    await page.evaluate(() => window.__test.quit());
    await sleep(500);
  }
  console.log(`\n테마 ${ids.length}개 중 문제 ${bad}개`);
  await browser.close();
  server.close();
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
