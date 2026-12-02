// 연습용 견본 테마(_sample.js)를 처음부터 끝까지 푸는 점검 순서 — 새 테마의 점검 파일을 만들 때 참고하세요.
// 실행: tools/playtest 폴더에서  node walks/sample.js
const { open } = require('../lib.js');

(async () => {
  // 목록(themes/index.js)에 아직 안 넣은 테마는 file로 알려 줘요
  const g = await open('sample', { file: './_sample.js' });
  const { step, waitFor, keys, shot, finish } = g;
  await shot('start');

  // step(설명, [서 있을 x, z], 바라볼 [x, y, z] 또는 물건 name, 기대하는 안내 문구)
  await step('쪽지', [-2, -1.0], [-2, 0.752, -1.8], '쪽지 읽기');
  await keys('KeyE');                                         // 쪽지 닫기
  await step('그림', [-3, 0], [-3.92, 1.6, 0], '그림 보기');
  await step('상자', [-2.6, 1.6], [-3.1, 0.25, 1.6], '열기'); // 장은 몸통 가운데가 아니라 앞판을 겨눠요
  await keys('4', '2', 'Enter');
  await waitFor('sampleKey', [-1.9, 1.6], '열쇠 줍기');   // 낮은 상자 속은 조금 떨어져서 봐야 보여요
  await step('열쇠', null, 'sampleKey', '열쇠 줍기');
  await step('가운데 문', [-0.8, 0], [0, 1.2, 0.2], '문 열기');
  await g.sleep(2500);
  // 레버 i의 위치: 판 가운데(2, 1.2)에서 0.22m 간격
  for (const i of [0, 2]) await step('레버 ' + (i + 1), [2, -1.2], [2 + (i - 1) * 0.22, 1.25, -2.4], '레버 당기기');
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
