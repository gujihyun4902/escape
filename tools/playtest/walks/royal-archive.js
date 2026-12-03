// 규장각 금서고(royal-archive.js)를 처음부터 끝까지 푸는 점검 순서
// 실행: tools/playtest 폴더에서  node walks/royal-archive.js
// 테마가 ?test일 때만 만드는 window.__ra로 상태를 보며 기다려요 (자동 브라우저는 느려서 애니메이션이 오래 걸려요).
const { open } = require('../lib.js');

(async () => {
  const g = await open('royal-archive', { file: './royal-archive.js', scare: false });
  const { page, T, step, until, waitFor, keys, shot, finish, sleep, vis } = g;
  const S = (expr) => page.evaluate((e) => new Function('s', 'return ' + e)(window.__ra.s), expr);
  const opened = (n) => until(() => page.evaluate((n) => window.__ra.open[n](), n), 30000);
  const check = (label, ok, extra = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + label + (extra ? ' → ' + extra : '')); if (!ok) g.errors.push(label); };
  const HOOK = '__ra';
  // 걸어서 지나가기: place()는 순간이동이라 좁은 문이나 열린 문짝에 걸리는지 못 잡아요.
  // 지점마다 그쪽을 보며 W를 눌러 걷고, 4초 동안 더 가까워지지 않으면 막힌 거예요.
  async function walk(label, start, points, room) {
    await T('place', ...start);
    let stuck = null;
    for (const [x, z] of points) {
      const r = await page.evaluate((x, z, hook) => new Promise((res) => {
        const t = window.__test, h = window[hook];
        let best = Infinity, bestT = performance.now();
        t.hold('KeyW', true);
        const tick = () => {
          t.aimAt(x, 1.6, z);
          const [px, pz] = h.pos(), d = Math.hypot(px - x, pz - z), now = performance.now();
          if (d < 0.25) { t.hold('KeyW', false); return res(null); }
          if (d < best - 0.02) { best = d; bestT = now; }
          if (now - bestT > 4000) { t.hold('KeyW', false); return res([px, pz]); }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }), x, z, HOOK);
      if (r) { stuck = r.map((v) => v.toFixed(2)).join(', ') + ' → ' + x + ', ' + z; break; }
    }
    const here = await page.evaluate(() => document.getElementById('roomName').textContent);
    const ok = !stuck && here.includes(room);
    console.log((ok ? 'OK   ' : 'FAIL ') + label + ' (걸어서 · 지금 ' + here + ')' + (stuck ? ' 막힌 곳 ' + stuck : ''));
    if (!ok) g.errors.push(label + ' — 걸어서 못 지나가요');
  }
  const has = async (id) => (await T('inventory')).includes(id);
  const read = async (label, place, name, expect) => { const ok = await step(label, place, name, expect); if (ok) await keys('KeyE'); return ok; };
  const code = async (digits) => { await sleep(400); await keys(...digits.split(''), 'Enter'); await sleep(600); };
  await sleep(4000);   // 사진 불러오기
  await shot('start');

  // ① 전실: 편지 · 일지 · 호패 → 벼루갑 → 물고기 열쇠 → 대서고 문
  await read('편지', [0.6, 7.7], 'letter', '편지 읽기');
  await read('숙직 일지', [1.6, 7.1], 'dutyLog', '숙직 일지 읽기');
  await read('호패 (윤도겸)', [-2.0, 7.5], 'hopae1', '호패 보기');
  await step('대서고 문 (열쇠 없이)', [0, 6.9], 'anteDoor', '대서고 문 열기');
  check('대서고 문은 아직 잠김', !(await page.evaluate(() => window.__ra.open.ante())));
  await step('벼루갑 뚜껑', [1.4, 7.1], 'inkLid', '벼루갑 뚜껑 열기');
  check('물고기 열쇠가 보여요', await waitFor('fishkey', [1.4, 7.1], '물고기 열쇠 줍기'));
  await step('물고기 열쇠 줍기', null, 'fishkey', '물고기 열쇠 줍기');
  await step('대서고 문', [0, 6.9], 'anteDoor', '대서고 문 열기');
  check('대서고 문 열림', await opened('ante'));
  await shot('stacks');

  // ② 대서고: 간지표 → 乙 서가 酉 칸 (甲子는 미끼)
  await read('간지표', [-4.4, 4.6], 'ganji', '간지표 보기');
  await read('甲子 책갑 (미끼)', [-5.3, -3.2], 'case-0-0', '책갑 꺼내기');
  check('미끼는 열쇠 없음', !(await has('brasskey')));
  await read('乙酉 책갑', [-5.3, -1.8], 'case-1-9', '책갑 꺼내기');
  check('놋쇠 열쇠', await has('brasskey'));
  await read('비망록 다시 읽기', [-5.3, -1.8], 'memoCase', '비망록 읽기');

  // ③ 천문방
  await step('천문방 문', [-6.2, 4.6], 'astroDoor', '천문방 문 열기');
  check('천문방 문 열림', await opened('astro'));
  await read('시진표', [-10.8, 5.0], 'sijin', '시진표 보기');
  await read('팔괘도', [-8.6, 5.0], 'palgwae', '팔괘도 보기');
  await read('거북 그림', [-10.6, 4.7], 'turtle', '거북 그림 보기');
  await shot('astro');

  // ④ 물시계: 돼지(인정)에서 틀면 아무것도 안 나와요 → 범(寅)으로 돌려서
  await step('물꼭지 (돼지, 틀림)', [-10.1, 3.4], 'tap', '물꼭지 틀기');
  await sleep(4000);
  check('틀린 시각엔 구슬 없음', (await T('aimAt', ...(await T('where', 'bead')))) !== '청동 구슬 줍기');
  for (let i = 0; i < 3; i++) await step('바늘 돌리기 ' + (i + 1), [-10.1, 3.4], 'dial', '바늘 돌리기');
  check('바늘이 범', (await S('s.dial')) === 2);
  check('물이 다시 차요', await until(async () => (await S('s.flowCool')) <= 0, 300000));
  await step('물꼭지 (범)', [-10.1, 3.4], 'tap', '물꼭지 틀기');
  check('구슬이 굴러 나와요', await waitFor('bead', [-10.1, 3.4], '청동 구슬 줍기'));
  await step('청동 구슬 줍기', null, 'bead', '청동 구슬 줍기');

  // ⑤ 혼천의: 구슬 → 고리 3·5·4
  await step('구슬 넣기', [-9.5, 4.0], 'globe', '구슬 넣기');
  const turns = [3, 5, 4];
  for (let i = 0; i < 3; i++) for (let k = 0; k < turns[i]; k++) { await step(`고리 ${i + 1} 돌리기`, [-9.5, 4.1], 'ringKnob-' + i, '고리 돌리기'); }
  check('고리 3·5·4', (await S('s.rings.join()')) === '3,5,4');
  check('부절 왼쪽이 보여요', await waitFor('tallyA', [-9.5, 4.0], '부절 왼쪽 줍기'));
  await step('부절 왼쪽 줍기', null, 'tallyA', '부절 왼쪽 줍기');
  await shot('armillary');

  // ⑥ 발자국 → 서안실 3819 (틀린 번호 먼저)
  await step('서안실 문 (틀린 번호)', [6.2, 4.6], 'studyDoor', '서안실 문 열기');
  await code('3891');
  check('틀린 번호엔 안 열림', !(await page.evaluate(() => window.__ra.open.study())));
  await code('3819');   // 자물쇠 창은 틀려도 열려 있어요
  check('서안실 문 열림', await opened('study'));

  // ⑦ 서안실: 일기 · 초상 → 인장 거꾸로 (편지 순서대로 누르면 안 열림)
  await read('일기', [9.4, 3.2], 'diary', '일기 읽기');
  await step('초상화', [9.5, 2.0], 'portrait', '초상화 보기');
  for (const id of ['oct', 'circle', 'square', 'oval']) await step('인장 ' + id + ' (편지 순서)', [10.85, 2.2], 'seal-' + id, '인장 누르기');
  await sleep(1000);
  check('편지 순서로는 안 열림', !(await S('s.seals')));
  for (const id of ['oval', 'square', 'circle', 'oct']) await step('인장 ' + id, [10.85, 2.2], 'seal-' + id, '인장 누르기');
  check('인장함 열림', await until(() => S('s.seals'), 20000));
  check('안뜰 열쇠가 보여요', await waitFor('yardkey', [10.85, 2.2], '안뜰 열쇠 줍기'));
  await step('안뜰 열쇠 줍기', null, 'yardkey', '안뜰 열쇠 줍기');
  await read('측우 기록부', [10.85, 2.2], 'rainRecord', '측우 기록부 읽기');
  await step('초 집어 들기', [8.6, 1.7], 'candlePick', '초 집어 들기');
  check('불 붙은 초', await has('candle'));
  await shot('study');

  // ⑧ 안뜰
  await step('안뜰 문', [0, -3.3], 'yardDoor', '안뜰 문 열기');
  check('안뜰 문 열림', await opened('yard'));
  await step('사당 문 (빗장)', [0, -10.9], 'vaultDoor', '사당 문 열기');
  check('사당 문은 아직 잠김', !(await page.evaluate(() => window.__ra.open.vault())));

  // ⑨ 측우대 서랍 27 → 영침
  await step('측우대 서랍', [-4.4, -5.9], 'gaugeDrawer', '측우대 서랍 열기');
  await code('27');
  check('측우대 서랍 열림', await S('s.gauge'));
  check('영침이 보여요', await waitFor('gnomon', [-4.4, -5.9], '청동 영침 줍기'));
  await step('청동 영침 줍기', null, 'gnomon', '청동 영침 줍기');

  // ⑩ 앙부일구 + 석등 (석등을 다섯 번 밀어 寅)
  await step('영침 꽂기', [0, -7.6], 'sundial', '영침 꽂기');
  const lampAt = (k) => { const a = k / 12 * Math.PI * 2; return [Math.sin(a) * 2.2, -8.6 - Math.cos(a) * 2.2]; };
  await step('석등에 불 붙이기', lampAt(3), 'stoneLamp', '석등에 불 붙이기');
  check('석등에 불', await S('s.lit'));
  for (let k = 3; k < 8; k++) {
    check('석등 밀 수 있어요 ' + k, await waitFor('stoneLamp', lampAt(k), '석등 밀기'));
    await step('석등 밀기 ' + k + '→' + (k + 1), null, 'stoneLamp', '석등 밀기');
  }
  check('빗장이 풀려요', await until(() => S('s.bar'), 120000));
  await shot('sundial');

  // ⑪ 연못 디딤돌 건·태·리·진 (곤 먼저 한 번 밟아 보고)
  const STONE = { gam: 3.1, ri: 3.9, geon: 4.7, gan: 5.5, tae: 3.1, gon: 3.9, jin: 4.7, son: 5.5 };
  for (const id of ['gon', 'geon', 'tae', 'ri', 'jin']) await step('디딤돌 ' + id, [STONE[id], -6.85], 'stone-' + id, '디딤돌 밟기');
  check('돌함이 떠올라요', await until(() => S('s.tallyB'), 20000));
  check('부절 오른쪽이 보여요', await waitFor('tallyB', [4.3, -6.85], '부절 오른쪽 줍기'));
  await step('부절 오른쪽 줍기', null, 'tallyB', '부절 오른쪽 줍기');
  check('부절이 합쳐져요', await has('tally'));
  await shot('pond');

  // ⑫ 사당 문 → 민원록
  await step('사당 문', [0, -10.9], 'vaultDoor', '사당 문 열기');
  check('사당 문 열림', await opened('vault'));
  // 문을 다 연 뒤 걸어서 지나가 보기 (순간이동 말고). 민원록을 들면 문이 닫히니까 그 전에
  await walk('전실 → 대서고', [0, 7.4], [[0, 5.2]], '대서고');
  await walk('대서고 → 천문방', [-5.6, 4.6], [[-7.9, 4.6]], '천문방');
  await walk('대서고 → 서안실', [5.6, 4.6], [[7.9, 4.6]], '서안실');
  await walk('대서고 → 안뜰', [0, -2.6], [[0, -5.0]], '안뜰');
  await walk('안뜰 → 금서고', [0, -11.0], [[0, -13.2]], '금서고');

  await read('민원록 집기', [0, -14.6], 'book', '민원록 집어 들기');
  check('문이 닫혀요', await until(() => S('s.sealed'), 30000));
  await shot('vault');

  // ⑬ 낙서: 4 9 2 / 3 5 7 / 8 1 6 (가운데 5는 고정, 처음엔 모두 1, 누르면 5를 건너뛰어요)
  const target = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  const clicks = (v) => { let c = 0, x = 1; while (x !== v) { x = x % 9 + 1; if (x === 5) x = 6; c++; } return c; };
  // 한 칸 틀리게 먼저: 맨 위 왼쪽을 2로 두고 나머지를 다 맞춰도 안 열려요
  for (let k = 0; k < 9; k++) {
    if (k === 4) continue;
    const n = k === 0 ? 1 : clicks(target[k]);
    for (let i = 0; i < n; i++) await step(`돌판 ${k}`, [0, -14.0], 'sq-' + k, '돌판 돌리기');
  }
  check('한 칸 틀리면 안 열려요', !(await S('s.solved')));
  for (let i = 0; i < clicks(4) - 1; i++) await step('돌판 0 마저', [0, -14.0], 'sq-0', '돌판 돌리기');
  check('낙서가 맞아요', await until(() => S('s.solved'), 10000), await S('s.square.join()'));
  check('계단이 보여요', await waitFor('stairs', [0, -14.25], '계단 내려가기'));
  await shot('stairs');
  await step('계단 내려가기', null, 'stairs', '계단 내려가기');
  await until(() => vis('done'), 400000);
  await finish();
})();
