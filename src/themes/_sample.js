// ─────────────────────────────────────────────────────────────
// 연습용 견본 테마 — 새 테마를 만들 때 이 파일을 복사해서 시작하세요.
// 자세한 설명: docs/테마-만들기.md
//
// 이 견본은 시작 화면 목록에 없어요. 이렇게 열면 볼 수 있어요:
//   http://localhost:8765/?theme=./_sample.js
//
// 정답 (테마 맨 위 주석에 꼭 정답과 퍼즐 순서를 적어 주세요. 시험할 때 필요해요)
//   1. 쪽지: "상자 번호 = 별 개수, 달 개수" + 벽 그림(별 4개, 달 2개) → 상자 42 → 열쇠
//   2. 열쇠로 가운데 문 → 둘째 방 표지판(▲▼▲) → 레버 3개 → 나가는 문이 열림
// ─────────────────────────────────────────────────────────────
import { canvasTexture, mat, box } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 2.8;                              // 천장 높이 (m)
const X0 = -4, X1 = 4, Z0 = -2.5, Z1 = 2.5; // 지도 바깥 경계 (m). 플레이어는 이 밖으로 못 나가요.

export default {
  id: 'sample',                 // 영어 소문자·숫자·- 만. 다른 테마와 겹치면 안 돼요. 순위표가 이 이름으로 기록돼요.
  level: '연습',                 // '하' '중' '상' 또는 짧은 글자
  name: '연습용 작은 방',
  desc: '방 2개 · 퍼즐 2개 · 3분',
  author: '견본',               // 만든 사람 (시작 화면에 보여요)
  ready: true,
  goal: '작은 방에서 나가기',
  ambient: 'study',             // 배경음: 'study' | 'clocktower' | 'hospital' | 없음
  maxHints: null,               // 힌트 횟수 제한 (null이면 무제한)
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -2, z: 1.5, yaw: 0 },          // 시작 위치. yaw 0 = 북쪽(−z)을 봐요, Math.PI/2 = 서쪽(−x)
  rooms: [                                    // 화면 왼쪽 위에 지금 있는 방 이름을 보여 줘요
    { name: '첫째 방', x0: -4, x1: 0, z0: -2.5, z1: 2.5 },
    { name: '둘째 방', x0: 0, x1: 4, z0: -2.5, z1: 2.5 },
  ],
  build,
};

function build(ctx) {
  const { THREE, scene } = ctx;
  const B = builder(ctx, { H });
  const s = { noteRead: false, box: false, key: false };   // 퍼즐 상태 (힌트에서 써요)

  // ---------- 빛 ----------
  scene.background = new THREE.Color('#1A1410');
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6b4a30, 0.8));
  [-2, 2].forEach((x) => { const l = new THREE.PointLight(0xffdcae, 10, 8, 2); l.position.set(x, H - 0.3, 0); scene.add(l); });

  // ---------- 바닥·천장·벽 ----------
  B.floor(X0, Z0, X1, Z1, mat('#8A5A32'));
  B.floor(X0, Z0, X1, Z1, mat('#F4ECDA'), H, true);
  const wallMat = mat('#E8DCC0');
  B.wall('x', Z0, X0, X1, wallMat);                         // 북쪽 벽 (z = −2.5)
  B.wall('x', Z1, X0, X1, wallMat);                         // 남쪽 벽
  B.wall('z', X0, Z0, Z1, wallMat);                         // 서쪽 벽
  B.wall('z', X1, Z0, Z1, wallMat, [{ at: 0, w: 1 }]);      // 동쪽 벽, 가운데에 나가는 문 자리
  B.wall('z', 0, Z0, Z1, wallMat, [{ at: 0, w: 1 }]);       // 두 방 사이 벽, 가운데에 문 자리

  // ---------- 첫째 방 ----------
  // 탁자 + 쪽지
  box(scene, 1.0, 0.75, 0.6, mat('#6B3F1C'), -2, 0.375, -1.8);
  ctx.collider(-2.5, -1.5, -2.1, -1.5);                     // 부딪히는 상자 (x0, x1, z0, z1)
  const note = paperMesh('쪽지', -2, 0.752, -1.8, 0);
  scene.add(note);
  B.readable(note, '쪽지 읽기', '상자 번호는\n별 개수, 달 개수', () => { s.noteRead = true; });

  // 벽 그림 (서쪽 벽, 별 4개와 달 2개). B.plate(텍스처, 너비, 높이, x, y, z, 바라보는 쪽, 액자 재질)
  const pic = B.plate(canvasTexture(320, 240, (g, w, h) => {
    g.fillStyle = '#16204A'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F2D68A'; g.font = '48px serif';
    [[40, 70], [130, 50], [220, 90], [270, 180]].forEach(([x, y]) => g.fillText('★', x, y));
    [[90, 170], [180, 150]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = '#16204A'; g.beginPath(); g.arc(x + 9, y - 6, 20, 0, Math.PI * 2); g.fill(); g.fillStyle = '#F2D68A'; });
  }), 0.8, 0.6, X0 + 0.08, 1.6, 0, '+x', mat('#C9963E'));
  B.look(pic, '그림 보기', '밤하늘 그림이에요.');

  // 비밀번호 상자 (안에 열쇠). B.cabinet은 속이 빈 장이에요. 물건은 .inside에 넣어요.
  const chest = B.cabinet({ x: -3.4, z: 1.6, w: 0.6, h: 0.5, d: 0.5, face: '+x', material: mat('#7A4A1E'), lock: { code: ['42'], title: '상자 번호' }, onOpen: () => { s.box = true; } });
  const key = keyMesh('#D9A441');
  key.position.set(0, 0.05, 0);
  key.name = 'sampleKey';                                   // name을 붙이면 자동 점검에서 찾기 쉬워요
  chest.inside.add(key);
  B.item(key, { id: 'sampleKey', name: '열쇠', icon: '🔑', when: () => chest.isOpen, onTake: () => { s.key = true; } });

  // 두 방 사이 문 (열쇠가 있어야 열려요)
  const midDoor = B.door({ axis: 'z', at: 0, fixed: 0, material: mat('#7A4A1E'), opensTo: '+x', lock: { key: 'sampleKey' } });

  // ---------- 둘째 방 ----------
  const sign = B.plate(canvasTexture(300, 120, (g, w, h) => {
    g.fillStyle = '#F4ECDA'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2B1D14'; g.font = "bold 64px sans-serif"; g.textAlign = 'center';
    g.fillText('▲ ▼ ▲', w / 2, 85);
  }), 0.6, 0.24, 2, 1.8, Z0 + 0.08, '+z');
  B.look(sign, '표지판 보기', '세모가 그려져 있어요.');
  // 레버 3개 (북쪽 벽). 위(true)/아래(false)
  const panel = new THREE.Group();
  panel.position.set(2, 1.2, Z0 + 0.08);
  scene.add(panel);
  const exitDoor = B.door({ axis: 'z', at: 0, fixed: X1, material: mat('#4A3020'), opensTo: '+x', lock: { when: () => false, lockedText: '꿈쩍도 안 해요.' }, onOpen: () => setTimeout(ctx.finish, 1200) });
  B.levers({ parent: panel, answer: [true, false, true], labels: ['1', '2', '3'], onSolve: () => { ctx.ui.toast('철컥! 문이 풀렸어요.'); exitDoor.open(); } });
  // 문 밖 빛
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.6), new THREE.MeshBasicMaterial({ color: '#FFF4DC' }));
  outside.position.set(X1 + 0.6, 1.2, 0);
  outside.rotation.y = -Math.PI / 2;
  scene.add(outside);

  ctx.setGoal('작은 방 두 개를 지나 밖으로 나가요.');

  return {
    // 힌트: 지금 막힌 단계에 맞는 한 줄을 돌려줘요
    hint() {
      if (!s.noteRead) return '탁자 위 쪽지를 읽어요.';
      if (!s.box) return '서쪽 벽 그림에서 별과 달을 세어 보세요.';
      if (!s.key) return '열린 상자에서 열쇠를 챙겨요.';
      if (!midDoor.isOpen) return '열쇠로 가운데 문을 열어요.';
      return '둘째 방 표지판의 세모 방향대로 레버를 맞춰요. ▲ 위, ▼ 아래.';
    },
    // update(dt) { },   // 매 프레임 할 일이 있으면 (예: 움직이는 시계)
    // dispose() { },    // setTimeout을 썼다면 여기서 지워요
  };
}
