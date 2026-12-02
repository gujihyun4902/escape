// 한밤의 침대열차(night-train.js)를 처음부터 끝까지 푸는 점검 순서
// 실행: tools/playtest 폴더에서  node walks/night-train.js
// 창밖이 움직이는 테마라서, 테마가 ?test일 때만 만드는 window.__nightTrain으로 열차 위치(track)와 빠르기(fast)를 바꿔요.
const { open } = require('../lib.js');

(async () => {
  const g = await open('night-train');
  const { page, T, step, until, waitFor, keys, shot, finish, sleep } = g;
  const NT = (fn, ...a) => page.evaluate((fn, a) => window.__nightTrain[fn](...a), fn, a);
  // 앉아서(C) 보기: 자리를 잡고 C를 누른 채 눈높이가 내려갈 때까지 기다려요
  async function crouchAt(x, z) {
    await T('place', x, z);
    await T('hold', 'KeyC', true);
    await until(async () => (await T('height')) < 1.0, 20000);
  }
  const stand = () => T('hold', 'KeyC', false);
  // 서 있으면 안 보여야 하는 단서
  async function expectHidden(label, name) {
    const p = await T('where', name);
    const got = await T('aimAt', ...p);
    const ok = !got || got === '';
    console.log((ok ? 'OK   ' : 'FAIL ') + label + ' → ' + got);
    if (!ok) g.errors.push(label);
  }
  await shot('start');

  // ⓪ 2호실: 베개 밑 조각 + 침대 밑 조각 → 문 1207
  await step('2호실 베개', [-13.1, 0.25], 'pillow2', '베개 들추기');
  await waitFor('ticketA', [-13.1, 0.25], '승차권 조각 보기');
  await step('베개 밑 승차권 조각', null, 'ticketA', '승차권 조각 보기');
  await keys('KeyE');
  await T('place', -12.3, 0.3);
  await expectHidden('서서는 침대 밑 조각이 안 보여요', 'ticketB');
  await crouchAt(-12.3, 0.3);
  await step('침대 밑 승차권 조각 (앉아서)', null, 'ticketB', '승차권 조각 보기');
  await keys('KeyE');
  await stand();
  await step('창턱 지난 승차권 (미끼)', [-12.2, 0.3], 'oldTicket', '승차권 보기');
  await keys('KeyE');
  await step('2호실 문', [-11.75, 0.1], [-11.75, 1.2, -0.37], '문 열기');
  await keys('1', '2', '0', '7', 'Enter');
  await sleep(2500);
  await shot('room2-open');

  // ① 식당칸: 영수증(앉아서) + 메뉴판 → 금전등록기 5700 → 짐칸 열쇠
  await T('place', -0.95, 0.2);
  await expectHidden('서서는 탁자 밑 영수증이 안 보여요', 'receipt');
  await crouchAt(-0.95, -0.1);
  await step('2번 탁자 밑 영수증 (앉아서)', null, 'receipt', '영수증 보기');
  await shot('receipt-crouch');
  await keys('KeyE');
  await stand();
  await step('메뉴판', [3.3, 0.2], 'menu', '메뉴판 보기');
  await keys('KeyE');
  await step('금전등록기', [2.65, 0.3], 'register', '숫자판 누르기');
  await keys('5', '7', '0', '0', 'Enter');
  await waitFor('baggageKey', [2.65, 0.3], '짐칸 열쇠 줍기');
  await step('짐칸 열쇠', null, 'baggageKey', '짐칸 열쇠 줍기');

  // ② 짐칸 문 → 터널 속 야광 숫자 → 차장실 문 6381
  await step('짐칸 문', [4.2, -0.8], [4.7, 1.2, -0.8], '문 열기');
  await sleep(2500);
  await step('차장실 문패', [10.9, -0.2], 'crewSign', '문패 읽기');
  await keys('KeyE');
  await NT('track', 100);                    // 열차를 터널 안으로 → 불이 다 꺼질 때까지
  const dark = await until(() => page.evaluate(() => window.__nightTrain.light().baggage < 0.1), 60000);
  console.log((dark ? 'OK   ' : 'FAIL ') + '터널에서 짐칸 불이 꺼졌어요');
  if (!dark) g.errors.push('터널에서 짐칸 불이 안 꺼졌어요');
  await T('place', 8.0, -0.3); await T('aimAt', 5.9, 0.5, 0.6);
  await shot('baggage-tunnel-glow');
  await step('은하 상자', [6.0, 0.2], 'crate_은하', '상자 살펴보기');
  await step('차장실 문', [12.1, -0.8], [12.6, 1.2, -0.8], '문 열기');
  await keys('6', '3', '8', '1', 'Enter');
  await sleep(2500);

  // ③ 무전기 모스 부호 → 열쇠함 529 → 기관실 열쇠
  await step('무전기', [14.2, -0.4], 'radio', '무전기 살펴보기');
  await step('열쇠함', [17.9, 0.3], [18.37, 1.5, 0.65], '열기');
  await keys('5', '2', '9', 'Enter');
  await waitFor('cabKey', [17.9, 0.3], '기관실 열쇠 줍기');
  await step('기관실 열쇠', null, 'cabKey', '기관실 열쇠 줍기');

  // ④ 식당칸 탁자등: 1번 끄고 2·4번 켜기 → 찬장 → 1호실 열쇠
  await step('예약표', [-6.6, -0.1], 'reserve', '예약표 보기');
  await keys('KeyE');
  await step('1번 등 끄기', [-3.7, -0.2], 'lamp1', '등 끄기');
  await step('2번 등 켜기', [-1.3, -0.2], 'lamp2', '등 켜기');
  await step('4번 등 켜기', [-1.3, 0.2], 'lamp4', '등 켜기');
  await sleep(1500);
  await step('찬장', [2.6, -0.5], [2.6, 0.7, -0.955], '열기');
  await waitFor('room1Key', [2.6, -0.5], '1호실 열쇠 줍기');
  await step('1호실 열쇠', null, 'room1Key', '1호실 열쇠 줍기');

  // ⑤ 1호실: 도감 + 메모 + 창밖 별자리 → 트렁크 75 → 3호실 열쇠
  await step('1호실 문', [-14.15, -0.85], [-14.15, 1.2, -0.37], '문 열기');
  await sleep(2500);
  await step('별자리 도감', [-15.2, 0.2], 'atlas', '도감 보기');
  await step('손님 메모', [-14.6, 0.3], 'starMemo', '메모 읽기');
  await keys('KeyE');
  await NT('fast', 0);                       // 별은 터널 밖에서 (열차를 세워 두고)
  await NT('track', 560);
  await until(() => page.evaluate(() => window.__nightTrain.light().sleeper > 0.95), 30000);
  await crouchAt(-12.5, 0.3);                // 2호실 창으로 남쪽 하늘 (앉아서)
  await T('aimAt', -11.0, 30, 95);
  await shot('sky-south-crouch');
  await stand();
  await T('place', -13.0, -1.0); await T('aimAt', -11.0, 30, -95);
  await shot('sky-north');
  await NT('fast', 1);
  await step('트렁크', [-15.2, 0.2], [-15.7, 0.46, 0.15], '열기');
  await keys('7', '5', 'Enter');
  await waitFor('room3Key', [-15.2, 0.2], '3호실 열쇠 줍기');
  await step('3호실 열쇠', null, 'room3Key', '3호실 열쇠 줍기');

  // ⑥ 3호실: 제복 주머니 안전핀 + 운전 수첩
  await step('3호실 문', [-9.35, -0.85], [-9.35, 1.2, -0.37], '문 열기');
  await sleep(2500);
  await step('제복 주머니', [-10.4, 0.2], [-10.95, 1.2, 0.2], '주머니 뒤지기');
  await step('운전 수첩', [-10.0, 0.25], 'handbook', '수첩 읽기');
  await keys('KeyE');

  // ⑦ 기관실 문 → 안전핀 꽂기
  await step('기관실 문', [19.0, -0.8], [19.5, 1.2, -0.8], '문 열기');
  await sleep(2500);
  await step('안전핀 꽂기', [22.45, -1.0], [22.9, 1.2, -0.95], '안전핀 꽂기');

  // ⑧ 신호등 (터널 앞) 보기 → 레버 ▲▼▼▲
  await NT('fast', 0);                       // 열차를 세워 두고 보기
  await NT('track', 1650);
  await sleep(1500);
  await until(() => page.evaluate(() => window.__nightTrain.light().cab > 0.95), 30000);
  await T('place', 22.6, -0.6); await T('aimAt', 72, 2.6, -2.35);
  await shot('cab-signals');
  // 일부러 틀린 레버로 먼저 당겨 보기 → 압력이 빠져서 기다려야 해요
  await step('레버 1', [22.6, 0.6], 'lever1', '레버 당기기');
  await step('틀린 레버로 비상 제동', [22.45, -1.0], [22.9, 1.2, -0.95], '비상 제동 당기기');
  await NT('fast', 10);
  await until(() => page.evaluate(() => window.__nightTrain.state().pressure >= 6), 60000);
  await step('레버 4', [22.6, 0.6], 'lever4', '레버 당기기');
  // 레버는 맞지만 엉뚱한 곳(은하역과 솔숲역 사이)에서 당기면 섰다가 다시 달려요
  await NT('fast', 0);
  await NT('track', 560);
  await step('엉뚱한 곳에서 비상 제동', [22.45, -1.0], [22.9, 1.2, -0.95], '비상 제동 당기기');
  await NT('fast', 10);
  const stopped = await until(() => page.evaluate(() => window.__nightTrain.state().brake === 'stop' && window.__nightTrain.speed() === 0), 60000);
  const rerun = await until(() => page.evaluate(() => window.__nightTrain.state().brake === 'idle' && window.__nightTrain.state().pressure >= 6), 60000);
  console.log((stopped && rerun ? 'OK   ' : 'FAIL ') + '엉뚱한 곳에선 섰다가 다시 달려요');
  if (!(stopped && rerun)) g.errors.push('엉뚱한 곳 제동 뒤 다시 달리지 않았어요');

  // ⑨ 새벽역이 앞에 보일 때 비상 제동 → 새벽역에 서고 탈출
  await NT('fast', 0);
  await NT('track', 1020 - 110);
  await sleep(1500);
  await T('place', 22.6, 0.0); await T('aimAt', 60, 1.0, 2.5);
  await shot('cab-dawn-station-ahead');
  await step('비상 제동 (새벽역)', [22.45, -1.0], [22.9, 1.2, -0.95], '비상 제동 당기기');
  await NT('fast', 8);
  const arrived = await until(() => page.evaluate(() => window.__nightTrain.state().brake === 'arrived'), 60000);
  console.log((arrived ? 'OK   ' : 'FAIL ') + '새벽역에 섰어요 (' + (await NT('tp')).toFixed(1) + 'm)');
  if (!arrived) g.errors.push('새벽역에 서지 않았어요');
  await T('place', -12.5, 0.2); await T('aimAt', -12.5, 1.4, 5);
  await shot('dawn');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
