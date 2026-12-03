// 평양 호텔의 숨겨진 층(pyongyang-hotel.js)을 처음부터 끝까지 푸는 점검 순서
// 실행: tools/playtest 폴더에서  node walks/pyongyang-hotel.js
// 점검 중에는 경비원·카메라에 들키지 않게 해요(globalThis.__escapeCalm).
const { open } = require('../lib.js');

(async () => {
  const g = await open('pyongyang-hotel');
  const { step, waitFor, keys, shot, finish, sleep, page, T } = g;
  await page.evaluate(() => { globalThis.__escapeCalm = true; });
  await shot('start');
  const wheel = async (x, y, z, digits, place) => {   // 판이 −z(남쪽 벽에서 북쪽)를 볼 때: 바퀴 i의 x = x − (i − 1)·0.085
    for (let i = 0; i < digits.length; i++) for (let k = 0; k < digits[i]; k++) await step('바퀴' + i, place, [x - (i - (digits.length - 1) / 2) * 0.085, y, z], '숫자 돌리기');
  };

  // 1. 502호: 수첩, 여권, 가방 531
  await step('수첩', [8.1, 6.6], 'diary', '수첩 읽기'); await keys('KeyE');
  await step('여권', [11.0, 4.2], 'passport', '여권 보기'); await keys('KeyE');
  await step('가방', [9.2, 3.4], [9.2, 0.22, 2.36], '가방 열기');
  await keys('5', '3', '1', 'Enter');
  await waitFor('numTable', [9.2, 3.2], '쪽지 읽기');
  await step('숫자표', null, 'numTable', '쪽지 읽기'); await keys('KeyE');

  // 2. 501호: 쪽지, 도청기 셋
  await step('침대 쪽지', [-17.5, -5.8], 'bedNote', '쪽지 읽기'); await keys('KeyE');
  await step('전화기', [-15.1, -6.6], [-15.1, 0.85, -7.65], '전화기 살피기');
  await step('전등', [-18.6, -2.4], 'lampShade', '전등 살피기');
  await step('액자', [-18.6, -4.6], [-19.9, 1.7, -4.6], '액자 들춰 보기');

  // 3. 도청실 742 → 녹취록, 서랍 → 통역원실 열쇠
  await step('도청실 문', [0, -0.3], [0.2, 1.2, -1.5], '숫자판 누르기');
  await keys('7', '4', '2', 'Enter');
  await sleep(2500);
  await step('녹취록', [-0.4, -6.4], 'transcript', '녹취록 읽기'); await keys('KeyE');
  await T('place', -2.6, -4.2); await T('aimAt', -3.74, 1.38, -4.2); await sleep(1000); await shot('tapes');
  await step('도청실 서랍', [2.9, -6.4], [2.9, 0.25, -7.48], '서랍 열기');
  await waitFor('interpKey', [2.9, -6.6], '통역원실 열쇠 줍기');
  await step('통역원실 열쇠', null, 'interpKey', '통역원실 열쇠 줍기');

  // 4. 통역원실 → 근무표, 서랍 1203 → 마스터키
  await step('통역원실 문', [-8, -0.3], [-7.8, 1.2, -1.5], '문 열기');
  await sleep(2500);
  await step('근무표', [-5.2, -4.8], 'roster', '근무표 보기'); await keys('KeyE');
  await step('통역원 서랍', [-10.8, -6.2], [-10.8, 0.3, -7.48], '서랍 열기');
  await keys('1', '2', '0', '3', 'Enter');
  await waitFor('master', [-10.8, -6.4], '마스터키 줍기');
  await step('마스터키', null, 'master', '마스터키 줍기');

  // 5. 감시실 2519 → 레버 ▼▲▼▲ → 당직실 열쇠
  await step('감시실 문', [9, -0.3], [9.2, 1.2, -1.5], '숫자판 누르기');
  await keys('2', '5', '1', '9', 'Enter');
  await sleep(2500);
  for (const i of [1, 3]) await step('레버 ' + (i + 1), [9.9, -6.0], [9.9 + (i - 1.5) * 0.22, 1.05, -7.42], '레버 당기기');
  await waitFor('dutyKey', [11.0, -5.8], '당직실 열쇠 줍기');
  await shot('monitor');
  await step('당직실 열쇠', null, 'dutyKey', '당직실 열쇠 줍기');

  // 6. 당직실 → 열쇠함 247 → 서류실·기계실 열쇠
  await step('당직실 문', [-16, 0.3], [-15.8, 1.2, 1.5], '문 열기');
  await sleep(2500);
  await step('칠판', [-18.0, 3.6], 'chalkboard', '칠판 보기'); await keys('KeyE');
  await wheel(-16.0, 1.45, 7.89, [2, 4, 7], [-16.0, 6.6]);
  await waitFor('archiveKey', [-15.0, 6.6], '서류실 열쇠 줍기');
  await step('서류실 열쇠', null, 'archiveKey', '서류실 열쇠 줍기');
  await step('기계실 열쇠', null, 'machineKey', '기계실 열쇠 줍기');

  // 7. 503호 (마스터키) → 옷장 → 소장실 열쇠
  await step('503호 문', [-7, 0.3], [-6.8, 1.2, 1.5], '문 열기');
  await sleep(2500);
  await step('바닥 쪽지', [-6.0, 3.2], 'warnNote', '쪽지 읽기'); await keys('KeyE');
  await step('옷장', [-3.0, 6.0], [-3.0, 1.0, 7.28], '옷장 열기');
  await waitFor('directorKey', [-3.0, 6.0], '소장실 열쇠 줍기');
  await step('소장실 열쇠', null, 'directorKey', '소장실 열쇠 줍기');

  // 8. 서류 보관실 → ㄹ 서랍 → 3817
  await step('서류실 문', [15.5, -11], [14, 1.2, -10.8], '문 열기');
  await sleep(2500);
  await step('서랍장 ㄹ', [11.5, -12.2], [11.5, 0.6, -13.34], '서랍장 열기');
  await waitFor('rec3', [11.5, -12.4], '인사 기록 읽기');
  await step('인사 기록', null, 'rec3', '인사 기록 읽기'); await keys('KeyE');

  // 9. 관리소장실 → 금고 7183 → 출입증, 배선도
  await step('소장실 문', [15.5, -10], [17, 1.2, -9.8], '문 열기');
  await sleep(2500);
  await step('금고', [20.3, -8.0], [21.34, 0.4, -8.0], '금고 열기');
  await keys('7', '1', '8', '3', 'Enter');
  await waitFor('pass', [20.3, -8.0], '출입증 줍기');
  await step('출입증', null, 'pass', '출입증 줍기');
  await step('배선도', [20.3, -8.0], 'wiring', '배선도 보기'); await keys('KeyE');

  // 10. 기계실 → 배전반 2·3·5
  await step('기계실 문', [15.5, -3.5], [17, 1.2, -3.3], '문 열기');
  await sleep(2500);
  for (const i of [1, 2, 4]) await step('배전반 ' + (i + 1), [20.6, -4.0], [21.9, 1.35, -4.0 + (i - 2.5) * 0.22], '레버 당기기');
  await sleep(1500);

  // 11. 엘리베이터
  await step('엘리베이터 판', [3.4, 6.8], 'elevPanel', '엘리베이터 판');
  await keys('5', '0', '5', 'Enter');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
