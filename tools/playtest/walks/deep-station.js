// 심해 기지 7(deep-station.js)을 처음부터 끝까지 푸는 점검 순서
// 실행: tools/playtest 폴더에서  node walks/deep-station.js
// 기다림이 긴 장면(물 빼기, 크레인, 상승)은 테마가 ?test일 때만 만드는 window.__deep으로 상태를 보며 기다려요.
// 「?」의 방위는 시간이 지나야 바뀌어서 thingA로 옮겨 놓고 레버를 당겨요.
const { open } = require('../lib.js');

(async () => {
  const g = await open('deep-station', { file: './deep-station.js', scare: false });
  const { page, T, step, until, waitFor, keys, shot, finish, sleep } = g;
  const D = (fn, ...a) => page.evaluate((fn, a) => window.__deep[fn](...a), fn, a);
  const S = (expr) => page.evaluate((e) => new Function('s', 'return ' + e)(window.__deep.s), expr);
  const check = (label, ok, extra = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + label + (extra ? ' → ' + extra : '')); if (!ok) g.errors.push(label); };
  const HOOK = '__deep';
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
  const PANEL = [-2.9, -1.95];
  const NAME = { light: '조명', doors: '해치', pump: '펌프', sonar: '소나', crane: '크레인', pod: '탈출정' };
  const sw = (key, word) => step('배전반 ' + NAME[key] + ' ' + word, PANEL, 'sw-' + key, NAME[key] + ' ' + word);
  const opened = (n) => until(() => D('hatchOpen', n), 8000);
  await sleep(3000);   // 사진 불러오기
  await D('o2', 95);
  await shot('start');

  // ① 배전반: 차단기 → 해치 전기 → 연구동 해치
  await step('차단기 올리기', PANEL, 'breaker', '차단기 올리기');
  await sw('doors', '켜기');
  check('해치 전기 들어옴', await S('s.power.doors'));
  await step('연구동 해치', [-2, 3.0], 'labHatch', '해치 열기');
  await sleep(1500);
  check('연구동 해치 열림', await opened('lab'));

  // ② 신분증 ↔ 명부 → 통신실 3920
  await step('신분증 게시판', [0, 2.6], 'badges', '신분증 살펴보기'); await keys('KeyE');
  await step('통신실 해치', [2, 8.9], 'commsHatch', '해치 번호 누르기');
  await keys('3', '9', '2', '0', 'Enter');
  check('통신실 해치 열림', await opened('comms'));
  await sleep(2500);
  await shot('comms-open');

  // ③ 도감 포스터 · 냉동고 5421 → 카트리지 → O₂ 재생기
  await step('도감 포스터', [-3.9, 14.6], 'guide', '도감 보기'); await keys('KeyE');
  await step('냉동고 번호', [-7.4, 12.9], 'freezerDoor', '냉동고 번호 누르기');
  await keys('5', '4', '2', '1', 'Enter');
  check('카트리지가 조준돼요', await waitFor('cartridge', [-7.4, 13.3], '산소 정화 카트리지 줍기'));
  await step('카트리지 줍기', null, 'cartridge', '산소 정화 카트리지 줍기');
  await shot('freezer-open');
  await step('재생기에 끼우기', [2.4, -2.3], 'regen', '카트리지 끼우기');
  await D('o2', 50);
  await sleep(4000);
  const o2 = await S('s.o2');
  check('재생기 앞에서 산소가 차요', o2 > 50.5, o2.toFixed(1) + '%');

  // ④ 금고 2145 → 점화 키 (창밖 박자 2·4·1·3 → 도감 번호)
  await step('금고 번호', [-5.7, 14.3], 'safeDoor', '금고 번호 누르기');
  await keys('2', '1', '4', '5', 'Enter');
  check('점화 키가 조준돼요', await waitFor('ignition', [-5.7, 14.6], '점화 키 줍기'));
  await step('점화 키 줍기', null, 'ignition', '점화 키 줍기');
  await shot('safe-open');

  // ⑤ 밸브가 틀린 채로 펌프 → 허브로 넘침
  await sw('pump', '켜기');
  check('틀린 밸브면 펌프가 멈추고 허브에 물이 차요', await until(() => S('!s.power.pump && s.hubFlood > 0'), 240000));
  // 밸브 맞추기: 빨강 열기 · 파랑 닫기 · 노랑 열기
  await step('빨강 밸브', [5.3, 11.5], 'valve-red', '빨강 밸브 열기');
  await step('파랑 밸브', [5.3, 11.5], 'valve-blue', '파랑 밸브 잠그기');
  await step('노랑 밸브', [5.3, 11.5], 'valve-yellow', '노랑 밸브 열기');
  await shot('valves');
  await sw('pump', '켜기');
  // 자동 브라우저가 느리면(초당 1프레임 아래) 물 빼기에 10분 넘게 걸려요
  check('동쪽 통로 물이 빠져요', await until(() => S('s.drained'), 900000),
    await S('"물 높이 " + s.water.toFixed(2) + " · 펌프 " + s.power.pump + " · 밸브 " + JSON.stringify(s.valves)'));

  // ⑥ 숙소 함정 8814: 산소 −30%
  await D('o2', 90);
  await step('숙소 해치 (함정)', [3.5, 13.9], 'bunkHatch', '해치 번호 누르기');
  await keys('8', '8', '1', '4', 'Enter');
  check('숙소 해치 열림', await opened('bunk'));
  check('숙소를 열면 산소가 크게 줄어요', await until(() => S('s.o2 < 65'), 20000));
  await D('o2', 95);

  // ⑦ 크레인 12020 → 상자 → 손잡이 · 카드
  await sw('pump', '끄기');
  await sw('crane', '켜기');
  await step('크레인 조작반', [22.7, -1.5], 'cranePanel', '크레인 조작반');
  await keys('1', '2', '0', '2', '0', 'Enter');
  check('크레인이 상자를 건져요', await until(() => S('s.crateUp'), 600000));
  await shot('crate-up');
  await step('상자 열기', [20.5, 1.9], 'crate', '상자 열기');
  check('손잡이가 조준돼요', await waitFor('handle', [20.5, 1.9], '해치 손잡이 줍기'));
  await step('손잡이 줍기', null, 'handle', '해치 손잡이 줍기');
  await step('상승 절차 카드', [20.6, 1.9], 'ascentCard', '상승 절차 카드 읽기'); await keys('KeyE');
  await shot('crate-open');

  // ⑧ 탈출정 해치 → 점화 키
  await step('탈출정 해치', [23.0, 0], 'podHatch', '탈출정 해치 열기');
  check('탈출정 해치 열림', await opened('pod'));
  check('손잡이를 썼어요', !(await T('inventory')).includes('handle'));
  await sleep(3000);
  await step('점화 키 꽂기', [26.5, 0], 'podSlot', '점화 키 꽂기');

  // 해치를 다 연 뒤 걸어서 지나가 보기 (순간이동 말고)
  await D('o2', 100);
  await walk('도킹실 → 서쪽 통로 → 허브', [-15, 0], [[-11, 0], [-5, 0], [-2.5, 0.6]], '중앙 허브');
  await walk('허브 → 연구동 통로 → 연구실', [-2, 2.8], [[-2, 9], [-2, 11.2]], '연구실');
  await walk('연구실 → 표본 보관실', [-5.0, 12.5], [[-7.6, 12.5]], '표본 보관실');
  await D('o2', 100);
  await walk('허브 → 통신동 통로 → 통신실', [2, 2.8], [[2, 9], [2, 11.2]], '통신실');
  await walk('통신실 → 숙소', [3.5, 13.8], [[3.5, 16.2]], '숙소');
  await D('o2', 100);
  await walk('허브 → 동쪽 통로 → 펌프실 → 문풀', [2.5, 0], [[6, 0], [11, 0], [14.5, 0], [18.2, 0]], '문풀');
  await walk('문풀 → 탈출정', [18.4, 0], [[19.0, -2.0], [22.2, -2.0], [23.3, 0], [25.8, 0]], '탈출정');
  await D('o2', 100);

  // ⑨ 전력: 크레인·해치 끄고 탈출정 2칸 + 소나
  await sw('crane', '끄기');
  await sw('doors', '끄기');
  await sw('sonar', '켜기');
  await sw('pod', '켜기');
  check('전력 탈출정 + 소나', await S('s.power.pod && s.power.sonar && !s.tripped'));

  // ⑩ 「?」가 동쪽에 있을 때 당기면 실패, 서쪽이면 상승
  await D('thingA', 1.0);
  await step('발사 레버 (?가 동쪽)', [26.5, 0.45], 'podLever', '발사 레버 당기기');
  check('?가 가까우면 붙잡혀요', await until(() => S('s.podCool > 0'), 5000));
  await page.evaluate(() => { window.__deep.s.podCool = 0; });
  await D('thingA', 4.7);
  await shot('pod');
  await step('발사 레버 (?가 서쪽)', [26.5, 0.45], 'podLever', '발사 레버 당기기');
  check('탈출정이 떠올라요', await until(() => S('s.launching'), 5000));
  await until(() => g.vis('done'), 420000);
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
