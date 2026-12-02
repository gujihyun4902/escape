// 자동 점검 도구: 게임을 띄우고 ?test 모드로 테마를 처음부터 끝까지 풀어 봐요.
// 필요한 것: Node.js 18 이상, 컴퓨터에 설치된 Chrome(또는 Edge), 이 폴더에서 `npm install` 한 번.
// Chrome 위치가 다르면 환경 변수 CHROME_PATH로 알려 주세요.
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const list = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = list.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Chrome을 찾지 못했어요. CHROME_PATH 환경 변수로 위치를 알려 주세요.');
  return found;
}

// 게임 폴더를 작은 웹 서버로 띄워요
function serve(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

// 테마를 열어서 게임 안까지 들어가요. 돌려주는 도우미로 조작해요.
//   themeId: 테마 id, opts.file: 목록에 아직 없는 테마 파일 ('./my-theme.js'), opts.scare: 놀래키기 켜기
async function open(themeId, opts = {}) {
  const server = await serve();
  const port = server.address().port;
  const outDir = opts.shots || path.join(__dirname, 'shots', themeId);
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,720'],
    defaultViewport: { width: 1280, height: 720 },
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const q = '?test' + (opts.file ? '&theme=' + encodeURIComponent(opts.file) : '');
  await page.goto(`http://127.0.0.1:${port}/${q}`, { waitUntil: 'networkidle0' });
  const ok = await page.evaluate((id) => { if (!window.__test) return false; window.__test.pick(id); return true; }, themeId);
  if (!ok) throw new Error('게임이 시작되지 않았어요: ' + errors.join(' / '));
  if (opts.scare === false) await page.evaluate(() => { document.getElementById('scare').checked = false; });
  await page.type('#nickname', '점검');
  await page.click('#startBtn');
  await sleep(2000);
  const startError = await page.$eval('#startError', (e) => e.textContent);
  if (startError) errors.push('시작 화면: ' + startError);

  const T = (fn, ...a) => page.evaluate((fn, a) => window.__test[fn](...a), fn, a);
  const vis = (id) => page.evaluate((id) => !document.getElementById(id).hidden, id);
  const text = (id) => page.evaluate((id) => document.getElementById(id).textContent, id);
  let fails = 0;

  // 위치로 가서(place: [x, z]) 대상(target: [x, y, z] 또는 물건 이름)을 바라보고, 안내 문구가 expect와 같으면 살펴보기(E)
  async function step(label, place, target, expect) {
    if (place) await T('place', ...place);
    if (typeof target === 'string') {
      const p = await T('where', target);
      if (!p) { fails++; console.log('FAIL ' + label + ' → 이름이 ' + target + '인 물건이 없어요'); return false; }
      target = p;
    }
    const got = await T('aimAt', ...target);
    const ok = expect ? got === expect : !!got;
    if (!ok) fails++;
    console.log((ok ? 'OK   ' : 'FAIL ') + label + ' → ' + got + (ok ? '' : '  (기대: ' + expect + ')'));
    if (ok) await T('use');
    await sleep(300);
    return ok;
  }
  // 조건이 맞을 때까지 기다려요 (자동 브라우저는 그림을 느리게 그려서 애니메이션이 오래 걸려요)
  async function until(fn, ms = 60000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(300); }
    return false;
  }
  // 이름 붙인 물건이 안내 문구 expect로 조준될 때까지 기다려요 (서랍·문이 다 열릴 때까지)
  const waitFor = (name, place, expect) => until(async () => {
    if (place) await T('place', ...place);
    const p = await T('where', name);
    return p && (await T('aimAt', ...p)) === expect;
  });
  // 키 누르기: 숫자 자물쇠는 keys('1','2','3','4','Enter'), 쪽지 닫기는 keys('KeyE')
  const keys = async (...ks) => { for (const k of ks) await T('key', k); await sleep(200); };
  const shot = (name) => page.screenshot({ path: path.join(outDir, name + '.png') });

  async function finish() {
    const done = await until(() => vis('done'), 30000);
    console.log(done ? 'OK   탈출 화면이 나왔어요 (' + (await text('doneTime')) + ')' : 'FAIL 탈출 화면이 안 나왔어요');
    if (!done) fails++;
    await shot('done');
    console.log(`\n결과: 실패 ${fails}개, 브라우저 오류 ${errors.length}개`);
    errors.forEach((e) => console.log('  ' + e));
    await browser.close();
    server.close();
    process.exitCode = fails || errors.length ? 1 : 0;
  }

  return { page, T, vis, text, step, until, waitFor, keys, shot, finish, sleep, errors };
}

module.exports = { open, serve, findChrome, sleep, ROOT };
