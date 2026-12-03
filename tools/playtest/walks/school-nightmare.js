// 밤의 구관 교사(school-nightmare.js)를 처음부터 끝까지 푸는 점검 순서예요.
// 실행: tools/playtest 폴더에서  node walks/school-nightmare.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('school-nightmare', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-start');

  // 1. 교무실: 황동 열쇠 + 방송 점검표 → 1학년 교실 문 열기
  await step('황동 열쇠', [-4.2, 3.6], 'classKey', '황동 열쇠 줍기');
  await step('방송 점검표', [-3.6, 3.6], 'noteFaculty', '점검표 읽기');
  await keys('KeyE');
  await step('1학년 교실 문', [-3.0, 1.1], [-3.0, 1.1, 0], '문 열기');
  await sleep(2200);
  await shot('02-classroom');

  // 2. 1학년 교실 칠판 확인 → 교무실 쪽 복도 키패드(0512)
  await step('칠판 보기', [-3.2, -4.6], 'board', '칠판 보기');
  await step('복도 키패드', [-1.1, 2.2], 'padHall', '번호판 누르기');
  await keys('0', '5', '1', '2', 'Enter');
  await sleep(2200);
  await shot('03-corridor');

  // 3. 중앙 복도 공지 확인 → 1학년 교실 사물함(483) → 방송실 열쇠
  await step('복도 공지', [1.2, -1.2], 'hallNotice', '복도 공지 보기');
  await step('사물함 열기', [-1.1, -4.3], [-1.1, 0.86, -5.35], '사물함 열기');
  await keys('4', '8', '3', 'Enter');
  await waitFor('radioKey', [-1.1, -4.3], '방송실 열쇠 줍기');
  await step('방송실 열쇠', null, 'radioKey', '방송실 열쇠 줍기');
  await sleep(1600);

  // 4. 방송실 문 → 배전반 회로 (1 → 3 → 2) → 숨겨진 표식 드러남
  await step('방송실 문', [2.0, 3.0], [3.0, 1.1, 3.0], '문 열기');
  await sleep(2200);
  await step('배전반 1번', [5.8, 1.2], 'breaker1', '1번 회로 누르기');
  await step('배전반 3번', [5.8, 1.2], 'breaker3', '3번 회로 누르기');
  await step('배전반 2번', [5.8, 1.2], 'breaker2', '2번 회로 누르기');
  await sleep(1500);
  await shot('04-radio');

  // 5. 숙직실 키패드(1994) → 순찰 일지 → 호출 벨 (3 → 1 → 4 → 2) → 금고 → 현관 카드키
  await step('숙직실 키패드', [1.9, -2.2], 'padDuty', '번호판 누르기');
  await keys('1', '9', '9', '4', 'Enter');
  await sleep(2200);
  await step('순찰 일지', [5.7, -3.3], 'noteDuty', '순찰 일지 읽기');
  await keys('KeyE');
  await step('호출 벨 3번', [6.0, -5.25], 'bell3', '3번 벨 누르기');
  await step('호출 벨 1번', [6.0, -5.25], 'bell1', '1번 벨 누르기');
  await step('호출 벨 4번', [6.0, -5.25], 'bell4', '4번 벨 누르기');
  await step('호출 벨 2번', [6.0, -5.25], 'bell2', '2번 벨 누르기');
  await waitFor('gateKey', [7.2, -4.6], '현관 카드키 줍기');
  await shot('05-duty');
  await step('현관 카드키', null, 'gateKey', '현관 카드키 줍기');
  await sleep(2400);

  // 6. 현관 출구 카드 단말기 → 탈출
  await step('현관 단말기', [2.0, -4.8], 'gateReader', '카드 단말기 확인');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
