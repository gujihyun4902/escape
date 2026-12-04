// 마운트사이드 정신병원: 제7병동(mount-asylum.js, 최상 · 아웃라스트 · 물리장치 20개) 자동 플레이테스트
// 실행: tools/playtest 폴더에서  node walks/mount-asylum.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('mount-asylum', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-lobby');

  // 1. 로비: 나이트비전(F키) → IR 공고판(417) → 접수대 금고(417) → 기록실 열쇠 + 공압 튜브
  await keys('KeyF');
  await sleep(250);
  await shot('02-nightvision');
  await step('IR 공고판 해독', [-9.0, 5.4], 'lobbyBoard', '적외선(IR) 공고판 해독하기');
  await keys('KeyF');
  await step('접수대 금고', [-6.2, 7.6], 'lobbySafeDoor', '접수대 금고 열기');
  await keys('4', '1', '7', 'Enter');
  await waitFor('recordsKey', [-6.2, 7.6], '기록보관실 열쇠 줍기');
  await step('기록실 열쇠', null, 'recordsKey', '기록보관실 열쇠 줍기');
  await step('공압 튜브 회수', [-5.2, 6.2], 'pneumaticTube', '공압 튜브 회수 레버 당기기');

  // 2. 기록보관실 문 → 3×3 라이츠아웃(0,4,8) → X선 필름 + 영사기 초점(2,1,3)
  await step('기록보관실 문', [2.6, 8.0], [4.0, 1.1, 8.0], '문 열기');
  await sleep(1600);
  await step('전자 잠금 (1,1)', [8.6, 5.8], 'lo_0', '전자 잠금 노드 (1,1) 토글');
  await step('전자 잠금 (2,2)', [8.6, 5.8], 'lo_4', '전자 잠금 노드 (2,2) 토글');
  await step('전자 잠금 (3,3)', [8.6, 5.8], 'lo_8', '전자 잠금 노드 (3,3) 토글');
  await waitFor('xrayFilm', [11.2, 6.0], '제7병동 X선 필름 줍기');
  await step('X선 필름', null, 'xrayFilm', '제7병동 X선 필름 줍기');
  for (let i = 0; i < 2; i++) await step('영사기 초점', [8.05, 7.6], 'proj_0', '영사기 초점 다이얼 돌리기');
  await step('영사기 조리개', [8.6, 7.6], 'proj_1', '영사기 조리개 다이얼 돌리기');
  for (let i = 0; i < 3; i++) await step('영사기 배율', [9.15, 7.6], 'proj_2', '영사기 배율 다이얼 돌리기');

  // 3. 격리 병동 A 문(3826) → 인터콤(103→101→104→102) → 퓨즈A + 자석 막대 → 배수구 X선실 열쇠
  await step('격리 병동 A 문', [-2.6, 0.0], [-4.0, 1.1, 0.0], '문 열기');
  await keys('3', '8', '2', '6', 'Enter');
  await sleep(1600);
  await step('인터콤 103호', [-11.4, -2.5], 'ic_103', '103호 인터콤 호출');
  await step('인터콤 101호', [-11.4, 2.5], 'ic_101', '101호 인터콤 호출');
  await step('인터콤 104호', [-7.2, -2.5], 'ic_104', '104호 인터콤 호출');
  await step('인터콤 102호', [-7.2, 2.5], 'ic_102', '102호 인터콤 호출');
  await waitFor('fuse1', [-11.8, 0.0], '고압 퓨즈 A 줍기');
  await step('고압 퓨즈 A', null, 'fuse1', '고압 퓨즈 A 줍기');
  await step('자석 회수 막대', [-11.8, 0.0], 'magnetRod', '자석 회수 막대 줍기');
  await step('104호 배수구 낚시', [-5.8, -1.4], 'floorDrain', '배수구 그릴 아래 살펴보기');

  // 4. 진료실·X선실 문 → 라이트박스 필름 장착 + 저울 17g(2+5+10) → 지하 열쇠 + ECG(2,3,1) → 퓨즈B
  await step('X선실 문', [2.6, 0.0], [4.0, 1.1, 0.0], '문 열기');
  await sleep(1600);
  await step('X선 필름 장착', [12.4, 1.4], 'xrayLightbox', 'X선 라이트박스에 필름 장착하기');
  await shot('03-xray');
  await step('저울 2g', [8.85, -2.1], 'w2', '2g 분동 올리기');
  await step('저울 5g', [9.35, -2.1], 'w5', '5g 분동 올리기');
  await step('저울 10g', [9.85, -2.1], 'w10', '10g 분동 올리기');
  await waitFor('basementKey', [11.8, -2.4], '지하 발전실 열쇠 줍기');
  await step('지하 발전실 열쇠', null, 'basementKey', '지하 발전실 열쇠 줍기');
  for (let i = 0; i < 2; i++) await step('ECG A', [8.6, 2.6], 'ecg_A', '심전도 채널 A 노브 돌리기');
  for (let i = 0; i < 3; i++) await step('ECG B', [9.2, 2.6], 'ecg_B', '심전도 채널 B 노브 돌리기');
  await step('ECG C', [9.8, 2.6], 'ecg_C', '심전도 채널 C 노브 돌리기');
  await waitFor('fuse2', [6.2, 2.1], '고압 퓨즈 B 줍기');
  await step('고압 퓨즈 B', null, 'fuse2', '고압 퓨즈 B 줍기');

  // 5. 지하 발전실 문 → 증기 밸브(X:3,Y:1,Z:2) + 퓨즈 장착 + 5단 차단기(16▲,1▲) + 시동
  await step('지하 발전실 문', [-2.6, -8.0], [-4.0, 1.1, -8.0], '문 열기');
  await sleep(1800);
  for (let i = 0; i < 3; i++) await step('증기 밸브 X', [-11.4, -5.5], 'bvalve_X', '증기 밸브 X 돌리기');
  await step('증기 밸브 Y', [-9.75, -5.5], 'bvalve_Y', '증기 밸브 Y 돌리기');
  for (let i = 0; i < 2; i++) await step('증기 밸브 Z', [-8.1, -5.5], 'bvalve_Z', '증기 밸브 Z 돌리기');
  await step('고압 퓨즈 장착', [-10.8, -10.5], 'fuseBox', '고압 퓨즈 박스 확인 / 퓨즈 장착');
  await step('차단기 16', [-8.4, -10.4], [-8.4 - 0.44, 1.45, -11.80], '레버 당기기');
  await step('차단기 1', [-8.4, -10.4], [-8.4 + 0.44, 1.45, -11.80], '레버 당기기');
  await sleep(700);
  await step('발전기 시동', [-6.6, -10.0], 'genStartBtn', '비상 발전기 시동 걸기');
  await sleep(1600);

  // 6. 수술·전기치료실 → 3상 변압기(A 2회, C 1회) + 냉동 시약고(705) → 병원장 마스터 카드키
  await step('변압기 A (1)', [7.2, -5.8], 'phase_A', '3상 변압기 A 위상 돌리기');
  await step('변압기 A (2)', [7.2, -5.8], 'phase_A', '3상 변압기 A 위상 돌리기');
  await step('변압기 C (1)', [10.8, -5.8], 'phase_C', '3상 변압기 C 위상 돌리기');
  await step('냉동 시약고', [11.8, -8.0], 'cryoSafeDoor', '냉동 시약고 열기');
  await keys('7', '0', '5', 'Enter');
  await waitFor('masterCard', [11.8, -8.0], '병원장 마스터 카드키 줍기');
  await step('마스터 카드키', null, 'masterCard', '병원장 마스터 카드키 줍기');

  // 7. 중앙 보안 통제실 문 → CCTV 확인 → 셔터 오버라이드 → 정문 비상 셔터(6294) → 탈출!
  await step('보안 통제실 문', [0.0, -3.6], [0.0, 1.1, -5.0], '문 열기');
  await sleep(1600);
  await step('보안 CCTV 확인', [-0.9, -9.1], 'securityCctv', '보안 통제실 3채널 CCTV 보기');
  await sleep(300);
  await keys('Escape');
  await sleep(300);
  await step('셔터 오버라이드', [1.2, -9.1], 'shutterOverride', '정문 비상 셔터 오버라이드 해제');
  await sleep(1800);
  await step('정문 비상 셔터', [1.45, 10.4], 'exitPanel', '정문 비상 셔터 단말기');
  await keys('6', '2', '9', '4', 'Enter');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
