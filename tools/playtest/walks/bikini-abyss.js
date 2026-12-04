// 심해의 비키니 시티(bikini-abyss.js, 최상 · 색다른 퍼즐 9개) 자동 플레이테스트
// 실행: tools/playtest 폴더에서  node walks/bikini-abyss.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('bikini-abyss', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-start');

  // 1. 파인애플 집: 핑핑이 메모 + 보물상자(315) → 파인애플 집 열쇠
  await step('핑핑이 메모', [-6.4, 4.4], 'snailNote', '메모 읽기');
  await keys('KeyE');
  await step('보물상자 열기', [-7.8, 2.8], 'pineChestDoor', '보물상자 열기');
  await keys('3', '1', '5', 'Enter');
  await waitFor('pineappleKey', [-7.8, 2.8], '파인애플 집 열쇠 줍기');
  await step('파인애플 집 열쇠', null, 'pineappleKey', '파인애플 집 열쇠 줍기');

  // 2. 파인애플 집 현관문 → 비키니 시티 거리
  await step('파인애플 집 문', [-4.0, 4.0], [-3.0, 1.1, 4.0], '문 열기');
  await sleep(2000);
  await shot('02-street');

  // 3. 심해 수압 밸브 3개 맞추기 (A:2, B:1, C:3) → 집게리아 정문 자동 개방
  for (let i = 0; i < 2; i++) {
    await step('밸브 A 돌리기', [-1.6, 1.8], 'valveA', '수압 밸브 A 돌리기');
  }
  await step('밸브 B 돌리기', [1.6, 5.8], 'valveB', '수압 밸브 B 돌리기');
  for (let i = 0; i < 3; i++) {
    await step('밸브 C 돌리기', [-1.6, -1.6], 'valveC', '수압 밸브 C 돌리기');
  }
  await sleep(2000);

  // 4. 집게리아 홀 보안 CCTV 모니터 확인 후 닫기
  await step('CCTV 모니터', [4.5, 4.15], 'cctvMonitor', '보안 CCTV 모니터 보기');
  await sleep(400);
  await shot('03-cctv');
  await keys('Escape');
  await sleep(300);

  // 5. 모아이 집 보안 문(973)
  await step('모아이 집 문', [-2.0, -4.0], [-3.0, 1.1, -4.0], '문 열기');
  await keys('9', '7', '3', 'Enter');
  await sleep(2000);

  // 6. 모아이 집 저주받은 초상화 3점 회전 맞추기 (1:3회, 2:2회, 3:1회) → 주방 열쇠
  for (let i = 0; i < 3; i++) {
    await step('초상화 1 회전', [-7.8, -2.5], 'portrait_1', '초상화 1 똑바로 돌리기');
  }
  for (let i = 0; i < 2; i++) {
    await step('초상화 2 회전', [-6.2, -2.5], 'portrait_2', '초상화 2 똑바로 돌리기');
  }
  await step('초상화 3 회전', [-4.6, -2.5], 'portrait_3', '초상화 3 똑바로 돌리기');
  await waitFor('kitchenKey', [-4.2, -5.2], '집게리아 주방 열쇠 줍기');
  await shot('04-moai');
  await step('주방 열쇠', null, 'kitchenKey', '집게리아 주방 열쇠 줍기');

  // 7. 집게리아 주방 문 → 게살버거 레시피 조립 (빵 → 패티 → 치즈 → 피클 → 양상추)
  await step('주방 문', [2.0, -4.0], [3.0, 1.1, -4.0], '문 열기');
  await sleep(2000);
  await step('재료 빵', [5.95, -5.0], 'ing_빵', '빵 올리기');
  await step('재료 패티', [7.15, -5.0], 'ing_패티', '패티 올리기');
  await step('재료 치즈', [5.35, -5.0], 'ing_치즈', '치즈 올리기');
  await step('재료 피클', [7.75, -5.0], 'ing_피클', '피클 올리기');
  await step('재료 양상추', [6.55, -5.0], 'ing_양상추', '양상추 올리기');

  // 8. 비밀 금고 심해 버스 토큰 → 최종 추격전
  await waitFor('busToken', [7.8, -3.8], '심해 버스 토큰 줍기');
  await shot('05-kitchen');
  await step('심해 버스 토큰', null, 'busToken', '심해 버스 토큰 줍기');
  await sleep(2000);

  // 9. 북쪽 심해 버스 정류장 호출기 → 탈출
  await step('심해 버스 호출기', [1.1, -5.0], 'busTerminal', '심해 버스 호출기 확인');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
