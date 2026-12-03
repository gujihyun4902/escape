// 밤의 구관 교사(school-nightmare.js, 최상 · 퍼즐 10개)를 처음부터 끝까지 푸는 점검 순서예요.
// 실행: tools/playtest 폴더에서  node walks/school-nightmare.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('school-nightmare', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-start');

  // 1. 교무실: 당직 인계서 + 철제 서류함(766) → 황동 열쇠
  await step('당직 인계서', [-4.2, 3.6], 'noteHandover', '인계서 읽기');
  await keys('KeyE');
  await step('서류함 열기', [-2.0, 4.3], [-2.0, 0.45, 5.31], '서류함 열기');
  await keys('7', '6', '6', 'Enter');
  await waitFor('classKey', [-2.0, 4.3], '황동 열쇠 줍기');
  await step('황동 열쇠', null, 'classKey', '황동 열쇠 줍기');

  // 2. 1학년 교실 문 열기 + 책상 밑 숨겨진 쪽지
  await step('1학년 교실 문', [-3.0, 1.1], [-3.0, 1.1, 0], '문 열기');
  await sleep(2200);
  await shot('02-classroom');
  await g.T('hold', 'KeyC', true);
  await sleep(600);
  await step('책상 밑 쪽지', [-4.6, -2.2], 'underDeskNote', '책상 밑 쪽지 읽기');
  await keys('KeyE');
  await g.T('hold', 'KeyC', false);
  await sleep(400);

  // 3. 중앙 복도 출입 번호 (4956)
  await step('복도 키패드', [-1.1, 2.2], 'padHall', '번호판 누르기');
  await keys('4', '9', '5', '6', 'Enter');
  await sleep(2200);
  await shot('03-corridor');

  // 4. 1학년 교실 사물함 숫자 바퀴 자물쇠 (834) → 방송실 열쇠
  const digits = [8, 3, 4];
  for (let i = 0; i < digits.length; i++) {
    const wx = -0.45 + (i - 1) * 0.085;
    for (let k = 0; k < digits[i]; k++) {
      await step('사물함 바퀴 ' + (i + 1), [-0.45, -4.6], [wx, 1.32, -5.885], '숫자 돌리기');
    }
  }
  await waitFor('radioKey', [-1.1, -4.3], '방송실 열쇠 줍기');
  await step('방송실 열쇠', null, 'radioKey', '방송실 열쇠 줍기');
  await sleep(1600);

  // 5 & 6. 방송실 문 → 배전반 4회로 순서 (4 → 1 → 3 → 2)
  await step('방송실 문', [2.0, 3.0], [3.0, 1.1, 3.0], '문 열기');
  await sleep(2200);
  await step('배전반 4번', [5.8, 1.2], 'breaker4', '4번 회로 누르기');
  await step('배전반 1번', [5.8, 1.2], 'breaker1', '1번 회로 누르기');
  await step('배전반 3번', [5.8, 1.2], 'breaker3', '3번 회로 누르기');
  await step('배전반 2번', [5.8, 1.2], 'breaker2', '2번 회로 누르기');
  await sleep(1500);
  await shot('04-radio');

  // 7. 숙직실 키패드 (3784)
  await step('숙직실 키패드', [1.9, -2.2], 'padDuty', '번호판 누르기');
  await keys('3', '7', '8', '4', 'Enter');
  await sleep(2200);

  // 8. 숙직실 현관 전력 차단기 레버 (▲▼▼▲ → 1번·4번 올림)
  await step('차단기 1번', [7.4, -1.2], [7.73, 1.42, -0.12], '레버 당기기');
  await step('차단기 4번', [7.4, -1.2], [7.07, 1.42, -0.12], '레버 당기기');
  await sleep(1600);

  // 9. 숙직실 순찰 일지 + 호출 벨 (2 → 4 → 1 → 3) → 금고 → 현관 카드키
  await step('순찰 일지', [5.7, -3.3], 'noteDuty', '순찰 일지 읽기');
  await keys('KeyE');
  await step('호출 벨 2번', [6.0, -5.25], 'bell2', '2번 벨 누르기');
  await step('호출 벨 4번', [6.0, -5.25], 'bell4', '4번 벨 누르기');
  await step('호출 벨 1번', [6.0, -5.25], 'bell1', '1번 벨 누르기');
  await step('호출 벨 3번', [6.0, -5.25], 'bell3', '3번 벨 누르기');
  await waitFor('gateKey', [7.2, -4.6], '현관 카드키 줍기');
  await shot('05-duty');
  await step('현관 카드키', null, 'gateKey', '현관 카드키 줍기');
  await sleep(2500);

  // 10. 현관 출구 카드 단말기 → 탈출
  await step('현관 단말기', [2.0, -4.8], 'gateReader', '카드 단말기 확인');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
