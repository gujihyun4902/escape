// 사라진 시계공의 밀실(clockmaker-alibi.js, 상 · 추리 & 감동 반전) 자동 플레이테스트
// 실행: tools/playtest 폴더에서  node walks/clockmaker-alibi.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('clockmaker-alibi');
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-parlor');

  // 1. 응접실 증거 조사 + 거짓말쟁이 '윤서연' 지목 → UV 손전등 획득
  await step('찻잔 조사', [-4.0, 1.2], 'teaCup', '탁자 위 찻잔 조사하기');
  await step('벽난로 조사', [-6.4, 2.5], 'fireplace', '벽난로 조사하기');
  await step('거짓말쟁이 윤서연 지목', [-4.0, 0.7], 'suspect_윤서연', "거짓말쟁이로 '윤서연' 지목하기");

  // 2. 빈 액자에 UV 손전등 비추기 → 서재 문(2045) 개방
  await step('UV 형광 메모', [-1.6, 0.8], 'uvCanvas', '빈 액자 살펴보기');
  await step('서재 문', [-1.2, 2.5], [0.0, 1.1, 2.5], '문 열기');
  await keys('2', '0', '4', '5', 'Enter');
  await sleep(1600);
  await shot('02-study');

  // 3. 서재 전등 스위치 끄기 → 야광 책 3권(2→4→6) 당기기 → 숨겨진 비밀 아틀리에 개방!
  await step('서재 전등 끄기', [1.2, 1.2], 'studySwitch', '서재 전등 끄기');
  await sleep(300);
  await shot('03-glow-books');
  await step('야광 책 2번', [2.32, 0.9], 'book_2', '2번 책 당기기');
  await step('야광 책 4번', [2.96, 0.9], 'book_4', '4번 책 당기기');
  await step('야광 책 6번', [3.60, 0.9], 'book_6', '6번 책 당기기');
  await sleep(1800);
  await shot('04-atelier');

  // 4. 비밀 아틀리에 별빛 회중시계 보관함(719) → 별빛 회중시계 획득
  await step('회중시계 보관함', [4.0, -2.2], 'watchCaseDoor', '별빛 회중시계 보관함 열기');
  await keys('7', '1', '9', 'Enter');
  await waitFor('starWatch', [4.0, -2.2], '별빛 회중시계 줍기');
  await step('별빛 회중시계', null, 'starWatch', '별빛 회중시계 줍기');

  // 5. 비밀 통로 출구 문 → 사건 해결 & 감동 엔딩!
  await step('비밀 통로 출구', [4.0, -5.2], [4.0, 1.1, -6.5], '문 열기');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
