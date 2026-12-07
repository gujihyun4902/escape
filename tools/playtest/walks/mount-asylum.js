// 마운트사이드 정신병원: 제7병동(mount-asylum.js, 최상 · 고유 물리장치 20개 · 4,072폴리곤 3D 환자) 자동 플레이테스트
// 실행: tools/playtest 폴더에서  node walks/mount-asylum.js
const { open } = require('../lib.js');

(async () => {
  const g = await open('mount-asylum', { scare: process.argv[2] !== 'noscare' });
  const { step, waitFor, keys, shot, finish, sleep } = g;
  await shot('01-lobby');

  // 1~3. 로비: UV 살균등 ON + 나이트비전(F키) → 칠판 획수(362) → 손목밴드 발급기 → 공압 캡슐 → 기록실 바코드 개방
  await step('UV 살균등 켜기', [-10.6, 5.4], 'uvLampSwitch', 'UV 살균등 스위치 켜기');
  await keys('KeyF');
  await sleep(250);
  await shot('02-uv-tally');
  await step('손톱 획수 세기', [-9.0, 5.4], 'scratchBoard', '손톱 긁힘 획수 세어 보기');
  await keys('KeyF');
  await step('손목밴드 발급기', [-6.2, 7.6], 'wristEmbosser', '환자 손목밴드 발급기 조작');
  await keys('3', '6', '2', 'Enter');
  await sleep(300);
  await step('공압 수송관 회수', [-5.1, 6.0], 'pneumaticTube', '공압 수송관 캡슐 회수하기');
  await step('기록실 바코드 스캔', [2.6, 6.9], 'barcodeGate', '바코드 스캐너에 손목밴드 찍기');
  await sleep(1600);

  // 4~5. 기록보관·상담실: 릴투릴 녹음기(1.5x + HIGH) → X선 필름 A + 로르샤흐 비대칭 3번 카드(5184)
  await step('녹음기 속도 1.5x', [8.45, 6.4], 'reelSpeedBtn', '테이프 재생 속도 전환');
  await step('녹음기 필터 MID', [9.55, 6.4], 'reelFilterBtn', '테이프 노이즈 필터 전환');
  await step('녹음기 필터 HIGH', [9.55, 6.4], 'reelFilterBtn', '테이프 노이즈 필터 전환');
  await waitFor('xraySheet1', [11.6, 6.0], '투명 X선 필름 A (상단부) 줍기');
  await step('X선 필름 A', null, 'xraySheet1', '투명 X선 필름 A (상단부) 줍기');
  await step('로르샤흐 3번 카드', [9.6, 10.4], 'rorschach_3', '로르샤흐 3번 카드 판독');
  await shot('03-rorschach');

  // 6~8. 격리 병동·독방(5184): 압력 매트(1→4→3→6→7) → X선 필름 B + 겸자 + 구속복(허리→오른팔→왼팔→목) → 열쇠
  await step('격리 병동 문', [-2.6, 0.0], [-4.0, 1.1, 0.0], '문 열기');
  await keys('5', '1', '8', '4', 'Enter');
  await sleep(1600);
  await step('매트 (1,2)', [-11.3, -1.0], 'pad_1', '압력 매트 (1행 2열) 누르기');
  await step('매트 (2,2)', [-11.3, 0.0], 'pad_4', '압력 매트 (2행 2열) 누르기');
  await step('매트 (2,1)', [-12.2, 0.0], 'pad_3', '압력 매트 (2행 1열) 누르기');
  await step('매트 (3,1)', [-12.2, 0.8], 'pad_6', '압력 매트 (3행 1열) 누르기');
  await step('매트 (3,2)', [-11.3, 0.8], 'pad_7', '압력 매트 (3행 2열) 누르기');
  await waitFor('xraySheet2', [-11.3, -2.1], '투명 X선 필름 B (하단부) 줍기');
  await step('X선 필름 B', null, 'xraySheet2', '투명 X선 필름 B (하단부) 줍기');
  await step('의료용 겸자', [-11.1, -2.1], 'tweezers', '장거리 의료용 겸자(집게) 줍기');

  await step('구속복 허리 버클', [-6.8, 1.3], 'buckle_허리', '구속복 허리 버클 풀기');
  await step('구속복 오른팔 버클', [-6.35, 1.3], 'buckle_오른팔', '구속복 오른팔 버클 풀기');
  await step('구속복 왼팔 버클', [-7.25, 1.3], 'buckle_왼팔', '구속복 왼팔 버클 풀기');
  await step('구속복 목 버클', [-6.8, 1.3], 'buckle_목', '구속복 목 버클 풀기');
  await sleep(500);

  // 9~12. 조제실·X선실: 2중 X선 겹치기+180° 정렬(839) + 4칸 알약(1,2,3,4) → 시료병 + 원심분리기(3,5번) → 지하 열쇠
  await step('조제·X선실 문', [2.6, 0.0], [4.0, 1.1, 0.0], '문 열기');
  await sleep(1600);
  await step('2중 X선 필름 장착', [12.4, 1.65], 'xrayLightbox', 'X선 라이트박스에 투명 필름 겹쳐 끼우기');
  await step('X선 정렬 90도', [12.4, 0.65], 'xrayAlignBtn', 'X선 필름 회전 정렬 (90° 회전)');
  await step('X선 정렬 180도', [12.4, 0.65], 'xrayAlignBtn', 'X선 필름 회전 정렬 (90° 회전)');
  await shot('04-xray-overlay');

  await step('아침 알약 노랑', [7.9, -2.0], 'pill_0', '아침 투약칸 알약 바꾸기');
  for (let i = 0; i < 2; i++) await step('점심 알약 빨강', [8.56, -2.0], 'pill_1', '점심 투약칸 알약 바꾸기');
  for (let i = 0; i < 3; i++) await step('저녁 알약 초록', [9.22, -2.0], 'pill_2', '저녁 투약칸 알약 바꾸기');
  for (let i = 0; i < 4; i++) await step('취침 알약 파랑', [9.88, -2.0], 'pill_3', '취침 투약칸 알약 바꾸기');
  await waitFor('centrifugeVials', [11.6, -2.0], '원심분리 시료병 (2개 세트) 줍기');
  await step('원심분리 시료병', null, 'centrifugeVials', '원심분리 시료병 (2개 세트) 줍기');

  await step('원심분리기 3번 홀', [8.79, 2.0], 'centSlot_3', '원심분리기 3번 홀 시료 꽂기');
  await step('원심분리기 5번 홀', [9.47, 2.0], 'centSlot_5', '원심분리기 5번 홀 시료 꽂기');
  await step('원심분리기 가동', [10.1, 2.0], 'centSpinBtn', '원심분리기 고속 회전 가동');

  // 13~16. 지하 수치료·발전실: 욕조 배수 + 겸자 회수(진공관1) + 골상학(공포,시각 → 진공관2) + 3BAR 펌핑 + 시동
  await step('지하 수치료실 문', [-2.6, -8.0], [-4.0, 1.1, -8.0], '문 열기');
  await sleep(1800);
  await step('욕조 배수 밸브', [-8.2, -6.6], 'tubValve', '수치료 욕조 배수 밸브 돌리기');
  await step('욕조 진공관 회수', [-9.6, -6.6], 'tubDrain', '수치료 욕조 내부 살펴보기');
  await step('골상학 공포 핀', [-9.75, -9.9], 'phren_1', '골상학 [공포] 구역 핀 꽂기');
  await step('골상학 시각 핀', [-8.65, -9.9], 'phren_3', '골상학 [시각] 구역 핀 꽂기');
  await waitFor('vacuumTube2', [-6.5, -10.0], '발전기 진공관 릴레이 2 줍기');
  await step('진공관 릴레이 2', null, 'vacuumTube2', '발전기 진공관 릴레이 2 줍기');

  await step('진공관 소켓 장착', [-11.5, -7.8], 'tubeSocket', '발전기 진공관 소켓에 릴레이 장착');
  for (let i = 0; i < 3; i++) await step('연료 프라이머 펌핑', [-11.5, -8.8], 'fuelPump', '연료 프라이머 펌프 누르기 (목표 3 BAR)');
  await step('발전기 시동 핸들', [-11.5, -9.85], 'genStartBtn', '디젤 발전기 시동 핸들 당기기');
  await sleep(1600);

  // 17~18. 전기충격 치료실: 제세동기 200J(2회 클릭) + 방전 서지 + 시약 냉장고(839) → 원장 보안 배지
  await step('제세동기 150J', [7.95, -6.4], 'defibDial', '제세동기 전압 다이얼 돌리기');
  await step('제세동기 200J', [7.95, -6.4], 'defibDial', '제세동기 전압 다이얼 돌리기');
  await step('제세동기 패들 방전', [8.85, -6.4], 'defibShock', '제세동기 패들 방전(SHOCK) 실행');
  await step('시약 냉장고', [11.8, -8.0], 'cryoSafeDoor', '시약 냉장고 열기');
  await keys('8', '3', '9', 'Enter');
  await waitFor('directorBadge', [11.8, -8.0], '원장 보안 배지 줍기');
  await step('원장 보안 배지', null, 'directorBadge', '원장 보안 배지 줍기');

  // 19~20. 중앙 보안 통제실 → CCTV(7419) → 정문 봉쇄 해제(3D 정신병자 추격!) → 정문 비상 셔터(7419) 탈출!
  await step('보안 통제실 문', [0.0, -3.6], [0.0, 1.1, -5.0], '문 열기');
  await sleep(1600);
  await step('보안 CCTV 확인', [-0.9, -9.1], 'securityCctv', '보안 통제실 3채널 CCTV 보기');
  await sleep(300);
  await keys('Escape');
  await sleep(300);
  await step('정문 봉쇄 해제', [1.2, -9.1], 'shutterOverride', '정문 비상 셔터 봉쇄 해제 레버');
  await sleep(1800);
  await shot('05-3d-patient-chase');
  await step('정문 비상 셔터', [1.45, 10.4], 'exitPanel', '정문 비상 셔터 단말기');
  await keys('7', '4', '1', '9', 'Enter');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
