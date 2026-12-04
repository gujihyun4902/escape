// 오르비스 궤도 우주정거장(orbital-heist.js, 하드코어 최상 · 7구역 초대형) 자동 플레이테스트
// 실행: tools/playtest 폴더에서  node walks/orbital-heist.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('orbital-heist');
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-hub');

  // 1. 보안 관제실 3×3 라이츠 아웃 (대각선 0, 4, 8 토글) → XOR 터미널 개방
  await step('라이츠아웃 (1,1)', [-9.0, 8.2], 'lo_0', '보안 노드 (1,1) 토글');
  await step('라이츠아웃 (2,2)', [-9.0, 8.2], 'lo_4', '보안 노드 (2,2) 토글');
  await step('라이츠아웃 (3,3)', [-9.0, 8.2], 'lo_8', '보안 노드 (3,3) 토글');
  await step('XOR 터미널 확인', [-12.2, 6.6], 'xorScreen', '관제실 보안 터미널 보기');

  // 2. 수경 재배실 스펙트럼 4색 논리 추론(파랑→초록→빨강→보라) → 원자로 출입 카드
  await step('스펙트럼 파랑', [9.3, 7.8], 'spec_파랑', '파랑 스펙트럼 가동');
  await step('스펙트럼 초록', [8.1, 7.8], 'spec_초록', '초록 스펙트럼 가동');
  await step('스펙트럼 빨강', [8.7, 7.8], 'spec_빨강', '빨강 스펙트럼 가동');
  await step('스펙트럼 보라', [9.9, 7.8], 'spec_보라', '보라 스펙트럼 가동');
  await waitFor('reactorCard', [11.8, 4.5], '원자로 출입 카드 줍기');
  await step('원자로 출입 카드', null, 'reactorCard', '원자로 출입 카드 줍기');

  // 3. 양자 암호실 문(XOR 6493) → 시저 암호 바퀴 자물쇠(849) → 핵융합 연료전지
  await step('양자 암호실 문', [-2.6, 0.0], [-4.0, 1.1, 0.0], '문 열기');
  await keys('6', '4', '9', '3', 'Enter');
  await sleep(1600);
  const digits = [8, 4, 9];
  for (let i = 0; i < digits.length; i++) {
    const wx = -7.9 + (i - 1) * 0.085;
    for (let k = 0; k < digits[i]; k++) {
      await step('시저 바퀴 ' + (i + 1), [-7.9, -1.9], [wx, 1.35, -3.08], '숫자 돌리기');
    }
  }
  await waitFor('fuelCell', [-9.0, -1.2], '핵융합 연료전지 줍기');
  await step('핵융합 연료전지', null, 'fuelCell', '핵융합 연료전지 줍기');

  // 4. 원자로 기관실 문 → 연립방정식 밸브(X:3, Y:1, Z:2) + 소수합 이진 레버(17 = 10001)
  await step('원자로 문', [2.6, 0.0], [4.0, 1.1, 0.0], '문 열기');
  await sleep(1600);
  for (let i = 0; i < 3; i++) await step('냉각 밸브 X', [7.4, 1.8], 'valve_X', '냉각 밸브 X 돌리기');
  await step('냉각 밸브 Y', [9.0, 1.8], 'valve_Y', '냉각 밸브 Y 돌리기');
  for (let i = 0; i < 2; i++) await step('냉각 밸브 Z', [10.6, 1.8], 'valve_Z', '냉각 밸브 Z 돌리기');
  // 5단 레버: 16(index 0), 1(index 4) 올리기
  await step('배전 레버 16', [9.0, -1.8], [9.0 - 0.44, 1.45, -3.06], '레버 당기기');
  await step('배전 레버 1', [9.0, -1.8], [9.0 + 0.44, 1.45, -3.06], '레버 당기기');
  await sleep(700);

  // 5. 선장 함교 문(4×4 행렬 경로 7294) → 연동 3-링 자이로(A 2회, C 1회) → 발사 마스터 키
  await step('선장 함교 문', [-2.6, -6.5], [-4.0, 1.1, -6.5], '문 열기');
  await keys('7', '2', '9', '4', 'Enter');
  await sleep(1600);
  await step('연동 자이로 A (1)', [-10.8, -5.2], 'gyro_A', '연동 자이로 A 돌리기');
  await step('연동 자이로 A (2)', [-10.8, -5.2], 'gyro_A', '연동 자이로 A 돌리기');
  await step('연동 자이로 C (1)', [-7.2, -5.2], 'gyro_C', '연동 자이로 C 돌리기');
  await waitFor('launchKey', [-11.8, -6.5], '포드 발사 마스터 키 줍기');
  await step('발사 마스터 키', null, 'launchKey', '포드 발사 마스터 키 줍기');

  // 6. 탈출 포드 격납고 문 → 연료전지 장착 → 최종 발사 코드(4781) → 발사!
  await step('격납고 문', [2.6, -6.5], [4.0, 1.1, -6.5], '문 열기');
  await sleep(1600);
  await shot('02-pod');
  await step('연료전지 장착', [7.2, -6.8], 'fuelSlot', '핵융합 연료전지 장착하기');
  await step('발사 코드 입력', [7.2, -6.4], 'launchConsole', '발사 콘솔 보안코드 입력');
  await keys('4', '7', '8', '1', 'Enter');
  await sleep(400);
  await step('탈출 포드 발사', [7.2, -6.4], 'launchConsole', '탈출 포드 최종 발사!');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
