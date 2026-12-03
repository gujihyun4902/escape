// 겨울 우체국(winter-post.js)을 처음부터 끝까지 푸는 점검 순서
// 실행: tools/playtest 폴더에서  node walks/winter-post.js
// 테마가 ?test일 때만 만드는 window.__wp로 상태를 보며 기다려요.
const { open } = require('../lib.js');

(async () => {
  const g = await open('winter-post', { file: './winter-post.js', scare: false });
  const { page, T, step, until, waitFor, keys, shot, finish, sleep, vis } = g;
  const S = (expr) => page.evaluate((e) => new Function('s', 'return ' + e)(window.__wp.s), expr);
  const opened = (n) => until(() => page.evaluate((n) => window.__wp.open[n](), n), 30000);
  const check = (label, ok, extra = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + label + (extra ? ' → ' + extra : '')); if (!ok) g.errors.push(label); };
  const HOOK = '__wp';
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
  await sleep(4000);
  await shot('start');

  // ① 분류실: 쪽지 · 지도 → 편지 넷 (한 번은 장터 8을 4구에 꽂아 틀려 보기)
  await read('국장님 쪽지', [5.3, -0.4], 'sortMemo', '쪽지 읽기');
  await read('마을 지도', [4.6, 2.6], 'villageMap', '마을 지도 보기');
  const RACK = [6.6, -0.6];
  const sortAll = async (bins) => {
    for (let i = 0; i < 4; i++) {
      await read('편지 집기 ' + (i + 1), [4.7, 1.7], 'letterStack', '편지 한 통 집기');
      await step('칸에 꽂기 ' + bins[i], RACK, 'bin-' + bins[i], '편지 꽂기');
    }
  };
  await sortAll(['3-3', '4-1', '5-2', '1-2']);
  await sleep(1500);
  check('틀리게 꽂으면 안 열림', !(await S('s.sorted')));
  check('편지가 분류대로 돌아와요', (await S('s.placed.every((p) => !p)')));
  await sortAll(['3-3', '5-1', '5-2', '1-2']);
  check('분류 끝', await until(() => S('s.sorted'), 10000));
  check('사무실 열쇠가 보여요', await waitFor('officeKey', RACK, '사무실 열쇠 줍기'));
  await step('사무실 열쇠 줍기', null, 'officeKey', '사무실 열쇠 줍기');
  await step('사무실 문', [2.8, -1], 'officeDoor', '사무실 문 열기');
  check('사무실 문 열림', await opened('office'));
  await shot('office');

  // ② 사무실: 현판 · 노란 쪽지 → 서랍 0302 (1969 먼저)
  await read('현판', [-3.4, -2.0], 'plaque', '현판 보기');
  await read('노란 쪽지', [-2.9, -1.8], 'deskMemo', '쪽지 읽기');
  await read('유리 밑 사진', [-3.85, -1.8], 'deskPhoto', '사진 보기');
  await step('책상 서랍 (틀린 번호)', [-3.6, -1.7], 'deskDrawer', '서랍 열기');
  await code('1969');
  check('1969로는 안 열림', !(await S('s.drawer')));
  await code('0302');
  check('서랍 열림', await S('s.drawer'));
  check('수첩이 보여요', await waitFor('notebook', [-3.6, -1.7], '국장님 수첩 읽기'));
  await read('국장님 수첩', null, 'notebook', '국장님 수첩 읽기');

  // ③ 접수 장부 + 요금표 → 금고 1520 (등기를 빼먹은 620 먼저)
  await read('접수 장부', [-2.6, 0.7], 'ledger', '접수 장부 읽기');
  await step('칸막이 문', [1.05, 1.2], 'counterGate', '칸막이 문 열기');
  await sleep(1500);
  await read('요금표', [-4.6, 5.6], 'rates', '요금표 보기');
  await step('금고 (틀린 번호)', [-4.5, -0.5], 'safe', '금고 다이얼 돌리기');
  await code('0620');
  check('620으로는 안 열림', !(await S('s.safe')));
  await code('1520');
  check('금고 열림', await S('s.safe'));
  check('숙직실 열쇠가 보여요', await waitFor('dutyKey', [-4.5, -0.5], '숙직실 열쇠 줍기'));
  await step('숙직실 열쇠 줍기', null, 'dutyKey', '숙직실 열쇠 줍기');
  await step('우체통 열쇠 줍기', [-4.5, -0.5], 'postKey', '우체통 열쇠 줍기');
  await shot('safe');

  // ④ 숙직실: 달력 → 라디오 97.3
  await step('숙직실 문', [-5.3, -2.8], 'dutyDoor', '숙직실 문 열기');
  check('숙직실 문 열림', await opened('duty'));
  await read('달력', [-8.6, 0.5], 'calendar', '달력 보기');
  await step('라디오 켜기', [-8.7, 0.2], 'radioPower', '라디오 켜기');
  for (let i = 0; i < 8; i++) await step('큰 손잡이 ' + (i + 1), [-8.7, 0.2], 'radioBig', '주파수 크게 돌리기');
  for (let i = 0; i < 8; i++) await step('작은 손잡이 ' + (i + 1), [-8.7, 0.2], 'radioFine', '주파수 조금 돌리기');
  check('97.3', (await S('s.mhz * 10 + s.khz')) === 973);
  check('사연을 들어요', await until(() => S('s.heard'), 10000));
  await sleep(5000); await keys('KeyE');

  // ⑤ 사물함 207
  await step('사물함 자물쇠', [-6.9, 0.6], 'lockerPad', '자물쇠 번호 맞추기');
  await code('207');
  check('사물함 열림', await S('s.locker'));
  check('오토바이 열쇠가 보여요', await waitFor('bikeKey', [-6.9, 0.6], '오토바이 열쇠 줍기'));
  await step('오토바이 열쇠 줍기', null, 'bikeKey', '오토바이 열쇠 줍기');
  await step('빈 행낭 줍기', [-6.9, 0.6], 'mailBag', '빈 우편 행낭 줍기');

  // ⑥ 타자기 먹지 → 스탠드
  await step('타자기', [-7.8, -0.4], 'typewriter', '타자기 살펴보기');
  check('먹지', await has('carbon'));
  await read('먹지 비추기', [-8.7, -3.3], 'lampHit', '먹지를 불빛에 비춰 보기');
  check('1970을 알아냈어요', await S('s.year'));
  await shot('duty');

  // ⑦ 우체통
  await step('우체통 열기', [-0.3, 6.0], 'postbox', '우체통 열기');
  check('편지가 보여요', await waitFor('selfLetters', [-0.3, 6.0], '편지 읽기'));
  await read('국장님이 자기에게 쓴 편지', null, 'selfLetters', '편지 읽기');
  check('뒷문 열쇠가 보여요', await waitFor('backKey', [-0.3, 6.0], '뒷문 열쇠 줍기'));
  await step('뒷문 열쇠 줍기', null, 'backKey', '뒷문 열쇠 줍기');
  await shot('postbox');

  // ⑨ 뒷문: 언 자물쇠 → 주전자 → 열쇠
  await step('뒷문 (얼어 있음)', [-1, -3.3], 'backDoor', '뒷문 열기');
  check('언 문은 안 열림', !(await S('s.thawed')) && !(await page.evaluate(() => window.__wp.open.back())));
  await step('주전자 들기', [-3.2, 4.0], 'kettle', '뜨거운 주전자 들기');
  await step('뒷문에 물 붓기', [-1, -3.3], 'backDoor', '뒷문 열기');
  check('얼음이 녹았어요', await S('s.thawed'));
  await step('뒷문 열기', [-1, -3.3], 'backDoor', '뒷문 열기');
  check('뒷문 열림', await opened('back'));
  await step('오토바이 (빈손)', [4.8, -7.3], 'bike', '오토바이 시동 걸기');
  check('빈손으론 못 떠나요', !(await S('s.ending')));

  // ⑧ 반송함 1970 → 답장 꾸러미
  const wheel = (i) => [7.2, 0.55, -3.1 + (i - 1.5) * 0.085];
  const turns = [1, 9, 7, 0];
  for (let i = 0; i < 4; i++) for (let k = 0; k < turns[i]; k++) await step(`반송함 바퀴 ${i + 1}`, [6.4, -3.1], wheel(i), '숫자 돌리기');
  check('반송함 열림', await until(() => S('s.dead'), 10000));
  check('꾸러미가 보여요', await waitFor('replies', [6.4, -3.1], '편지 꾸러미 꺼내기'));
  await read('답장 꾸러미', null, 'replies', '편지 꾸러미 꺼내기');
  await shot('replies');

  // ⑩ 소인기: 23일로 찍어 보고 → 24일로 넘겨 찍기
  await step('소인 (어제 날짜)', [-4.6, 1.0], 'stamp', '꾸러미에 소인 찍기');
  check('어제 날짜는 안 됨', !(await S('s.stamped')));
  await step('날짜 바퀴', [-4.6, 1.0], 'stampWheel', '날짜 바퀴 돌리기');
  check('24일', (await S('s.day')) === 24);
  await step('소인 찍기', [-4.6, 1.0], 'stamp', '꾸러미에 소인 찍기');
  check('소인 찍힘', await S('s.stamped'));
  check('답장 행낭', await has('bagfull'));

  // 문을 다 연 뒤 걸어서 지나가 보기 (순간이동 말고)
  await walk('분류실 → 사무실', [3.4, 2.6], [[3.0, -1.0], [1.0, -1.0]], '사무실');
  await walk('사무실 → 창구 (칸막이 문)', [1.05, 1.0], [[1.05, 3.0]], '창구');
  await walk('사무실 → 숙직실', [-5.0, -2.8], [[-7.0, -2.8]], '숙직실');
  await walk('사무실 → 뒷마당', [-1, -3.0], [[-1, -5.2]], '뒷마당');

  // ⑪ 오토바이 → 배달
  await step('오토바이 시동', [4.8, -7.3], 'bike', '오토바이 시동 걸기');
  check('출발', await S('s.ending'));
  await until(() => vis('done'), 400000);
  await finish();
})();
