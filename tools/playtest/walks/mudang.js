// 무당 집(mudang.js)을 처음부터 끝까지 푸는 점검 순서
// 실행: tools/playtest 폴더에서  node walks/mudang.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('mudang', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('start');

  // 1. 건넌방: 인형 엽전 (키 작은 순 7, 1, 4) → 경대 함 714
  await step('인형 쪽지', [8.8, -2.9], [9.93, 1.85, -2.7], '쪽지 읽기'); await keys('KeyE');
  await step('경대 함', [5.2, -4.2], [5.2, 0.55, -5.53], '열기');
  await keys('7', '1', '4', 'Enter');
  await waitFor('k1', [5.2, -4.2], '건넌방 열쇠 줍기');
  await step('건넌방 열쇠', null, 'k1', '건넌방 열쇠 줍기');
  await step('건넌방 문', [4.0, -4], [3, 1.2, -3.8], '문 열기');
  await sleep(2500);
  await shot('daecheong');

  // 2. 대청 병풍 → 안방 문 295
  await step('안방 문', [-2, -4], [-3, 1.2, -3.8], '문 열기');
  await keys('2', '9', '5', 'Enter');
  await sleep(2500);

  // 3. 안방 반닫이 바퀴 0715 (판이 +x를 봐서 바퀴 i의 z = −4 − (i − 1.5) × 0.085)
  const wheel = async (x, y, zc, dir, place, digits) => {
    for (let i = 0; i < digits.length; i++) for (let k = 0; k < digits[i]; k++) await step('바퀴' + i, place, [x, y, zc + dir * (i - 1.5) * 0.085], '숫자 돌리기');
  };
  await wheel(-8.88, 1.15, -4, -1, [-7.8, -4], [0, 7, 1, 5]);
  await waitFor('kitchenKey', [-7.9, -4], '부엌 열쇠 줍기');
  await step('부엌 열쇠', null, 'kitchenKey', '부엌 열쇠 줍기');
  await shot('anbang');

  // 4. 부엌 아궁이
  await step('부엌 문', [-5, 1], [-6, 1.2, 1.2], '문 열기');
  await sleep(2500);
  await step('아궁이 재', [-7.3, 1], [-8.3, 0.07, 1.0], '재 뒤지기');
  await waitFor('crank', [-7.3, 1], '도르래 손잡이 줍기');
  await step('손잡이', null, 'crank', '도르래 손잡이 줍기');

  // 5. 마당 오방기 (북 흑, 남 적, 동 청, 서 백, 가운데 황)
  const flags = [['북', 0, 0.9, 2, [1.0, -0.4]], ['남', 0, 4.1, 3, [1.0, 5.6]], ['동', 1.6, 2.5, 1, [3.0, 2.5]], ['서', -1.6, 2.5, 2, [-3.0, 2.5]], ['가운데', 0, 2.5, 2, [1.0, 3.3]]];
  for (const [n, x, z, times, place] of flags) for (let k = 0; k < times; k++) await step('깃발 ' + n, place, [x + 0.3, 1.85, z], '깃발 바꾸기');
  await sleep(1500);
  await shot('yard');

  // 6. 신당 제단 바퀴 3186 (판이 −x를 봐서 바퀴 i의 z = 1 + (i − 1.5) × 0.085)
  await step('신당 문', [5, 1], [6, 1.2, 1.2], '문 열기');
  await sleep(2500);
  await wheel(9.17, 0.6, 1.0, 1, [8.2, 1.0], [3, 1, 8, 6]);
  await waitFor('talisman', [8.4, 1.0], '해원 부적 줍기');
  await step('해원 부적', null, 'talisman', '해원 부적 줍기');
  await shot('shrine');

  // 7. 광 406 → 망치 (해 지는 쪽 = 서쪽부터)
  await step('광 문', [5, 6], [6, 1.2, 6.2], '문 열기');
  await keys('4', '0', '6', 'Enter');
  await sleep(2500);
  await step('망치', [8.6, 6.2], 'hammer', '망치 줍기');

  // 8. 우물 → 대문 열쇠
  await step('우물', [2.0, 5.4], [3.6, 0.9, 5.7], '도르래 돌리기');   // 기둥(z 5.4)을 피해서 겨눠요
  await waitFor('gateKey', [3.6, 4.2], '대문 열쇠 줍기');
  await step('대문 열쇠', null, 'gateKey', '대문 열쇠 줍기');
  await sleep(2500);

  // 9. 대문: 부적 → 자물쇠 → 빗장
  for (let i = 0; i < 3; i++) { await step('대문 ' + (i + 1), [0, 6.6], [0, 1.1, 7.85], '대문 열기'); await sleep(600); }
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
