// 마법사의 옥상 빵집(sky-bakery.js, 중 · 힐링 · 퍼즐 6개) 자동 플레이테스트
// 실행: tools/playtest 폴더에서  node walks/sky-bakery.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('sky-bakery');
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-hall');

  // 1. 빵집 홀 마카롱 순서: 딸기 → 말차 → 레몬 → 황금 밀가루 포대
  await step('마카롱 딸기', [-4.0, 1.8], 'mac_딸기', '딸기 마카롱 누르기');
  await step('마카롱 말차', [-3.1, 1.8], 'mac_말차', '말차 마카롱 누르기');
  await step('마카롱 레몬', [-4.9, 1.8], 'mac_레몬', '레몬 마카롱 누르기');
  await waitFor('goldenFlour', [-5.5, 2.2], '황금 밀가루 포대 줍기');
  await step('황금 밀가루', null, 'goldenFlour', '황금 밀가루 포대 줍기');

  // 2. 빵집 홀 계산대(245) → 오븐 주방 열쇠 → 오븐 주방 문
  await step('계산대 열기', [-1.4, 1.8], 'cashBoxDoor', '계산대 서랍 열기');
  await keys('2', '4', '5', 'Enter');
  await waitFor('kitchenKey', [-1.4, 1.8], '오븐 주방 열쇠 줍기');
  await step('주방 열쇠', null, 'kitchenKey', '오븐 주방 열쇠 줍기');
  await step('오븐 주방 문', [-1.2, 2.5], [0.0, 1.1, 2.5], '문 열기');
  await sleep(1600);
  await shot('02-kitchen');

  // 3. 오븐 주방 마법 반죽기: 밀가루 → 달걀 → 버터 → 꿀
  await step('재료 밀가루', [3.75, 3.8], 'ing_밀가루', '밀가루 넣기');
  await step('재료 달걀', [2.95, 3.8], 'ing_달걀', '달걀 넣기');
  await step('재료 버터', [5.35, 3.8], 'ing_버터', '버터 넣기');
  await step('재료 꿀', [4.55, 3.8], 'ing_꿀', '꿀 넣기');

  // 4. 마법 오븐 반죽 넣기 + 180°C 레버(1번 ▲, 2번 ▲) → 황금 크루아상
  await step('오븐 반죽 투입', [5.5, 2.0], 'magicOven', '오븐에 크루아상 반죽 넣기');
  await step('오븐 레버 1번', [6.2, 0.5], [7.38, 1.43, 0.72], '레버 당기기');
  await step('오븐 레버 2번', [6.2, 0.5], [7.38, 1.43, 0.50], '레버 당기기');
  await sleep(800);

  // 5. 배달 바구니에 황금 크루아상 올리기 → 구름 테라스 문 자동 개방
  await step('배달 바구니', [2.15, 0.7], 'deliveryBasket', '배달 바구니에 황금 크루아상 올리기');
  await sleep(1600);
  await shot('03-terrace');

  // 6. 구름 테라스 풍향 깃발 서쪽(W) 맞추기(3회) → 열기구 버너 점화 → 탈출
  for (let i = 0; i < 3; i++) {
    await step('풍향 깃발 돌리기', [0.4, -2.8], 'windWheel', '풍향 깃발 돌리기');
  }
  await step('열기구 버너 점화', [-1.25, -2.6], 'balloonBurner', '열기구 버너 점화하기');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
