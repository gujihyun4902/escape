// 심해의 비키니 시티(bikini-abyss.js, 최상 · 퍼즐 9개)를 처음부터 끝까지 푸는 점검 순서예요.
// 실행: tools/playtest 폴더에서  node walks/bikini-abyss.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('bikini-abyss', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-start');

  // 1. 파인애플 집: 핑핑이 메모 + 보물상자(315) → 파인애플 집 열쇠
  await step('핑핑이 메모', [-6.4, 4.4], 'snailNote', '메모 읽기');
  await keys('KeyE');
  await step('보물상자 열기', [-7.8, 2.8], [-7.8, 0.28, 1.82], '보물상자 열기');
  await keys('3', '1', '5', 'Enter');
  await waitFor('pineappleKey', [-7.8, 2.8], '파인애플 집 열쇠 줍기');
  await step('파인애플 집 열쇠', null, 'pineappleKey', '파인애플 집 열쇠 줍기');

  // 2. 파인애플 집 현관문 → 비키니 시티 거리
  await step('파인애플 집 문', [-4.0, 4.0], [-3.0, 1.1, 4.0], '문 열기');
  await sleep(2200);
  await shot('02-street');

  // 3. 집게리아 정문(4290)
  await step('집게리아 정문', [2.0, 4.0], [3.0, 1.1, 4.0], '문 열기');
  await keys('4', '2', '9', '0', 'Enter');
  await sleep(2200);
  await shot('03-krusty');

  // 4. 집게리아 계산대 바퀴 자물쇠(468) → 모아이 집 열쇠
  const digits = [4, 6, 8];
  for (let i = 0; i < digits.length; i++) {
    const wz = 4.15 + (i - 1) * 0.085;
    for (let k = 0; k < digits[i]; k++) {
      await step('계산대 바퀴 ' + (i + 1), [4.5, 4.15], [5.555, 1.15, wz], '숫자 돌리기');
    }
  }
  await waitFor('moaiKey', [4.9, 4.7], '모아이 집 열쇠 줍기');
  await step('모아이 집 열쇠', null, 'moaiKey', '모아이 집 열쇠 줍기');

  // 5 & 6. 모아이 집 문 → 클라리넷 연주(미 → 도 → 솔 → 레) → 주방 열쇠
  await step('모아이 집 문', [-2.0, -4.0], [-3.0, 1.1, -4.0], '문 열기');
  await sleep(2200);
  await step('음표 미', [-6.0, -2.3], 'note_미', '미 누르기');
  await step('음표 도', [-6.0, -2.3], 'note_도', '도 누르기');
  await step('음표 솔', [-6.0, -2.3], 'note_솔', '솔 누르기');
  await step('음표 레', [-6.0, -2.3], 'note_레', '레 누르기');
  await waitFor('kitchenKey', [-4.2, -5.2], '주방 열쇠 줍기');
  await shot('04-moai');
  await step('주방 열쇠', null, 'kitchenKey', '주방 열쇠 줍기');

  // 7 & 8. 집게리아 주방 문 → 그릴 차단기 레버(▲▼▲▼ → 1번·3번 올림) → 비밀 금고 → 심해 버스 토큰
  await step('주방 문', [2.0, -4.0], [3.0, 1.1, -4.0], '문 열기');
  await sleep(2200);
  await step('차단기 1번', [6.5, -2.3], [6.83, 1.45, -1.12], '레버 당기기');
  await step('차단기 3번', [6.5, -2.3], [6.39, 1.45, -1.12], '레버 당기기');
  await waitFor('busToken', [8.0, -4.2], '심해 버스 토큰 줍기');
  await shot('05-kitchen');
  await step('심해 버스 토큰', null, 'busToken', '심해 버스 토큰 줍기');
  await sleep(2200);

  // 9. 북쪽 심해 버스 정류장 호출기 → 탈출
  await step('심해 버스 호출기', [1.1, -5.0], 'busTerminal', '심해 버스 호출기 확인');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
