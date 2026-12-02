// 난이도 중 — 멈춘 시계탑 (방 6개)
// 작업실(시작, 남서) · 종탑 홀(북서) · 회랑(가운데) · 창고(남동) · 시계공의 방(동) · 기계실(북동, 출구)
// 퍼즐 순서 (10개):
//  1. 작업실 메모(높은 소리부터) + 종탑 홀 종 숫자(작은 종 5, 중간 8, 큰 종 3) → 공구함 583 → 렌치
//  2. 종탑 홀 악보(낮은→높은→가운데→낮은) 대로 종 치기 → 벽 상자 → 녹슨 열쇠
//  3. 녹슨 열쇠로 창고 문
//  4. 창고: 렌치로 밸브 상자 → 작은 톱니
//  5. 창고: 칠판(상자 = 종의 개수 × 2 + 1 = 7kg) → 저울에 2+5 또는 1+2+4 → 큰 톱니
//  6. 창고 설계도(▲▼▲▲) → 회랑 레버 → 시계공의 방 문
//  7. 시계공의 방: 액자(준공식 1시간 15분 뒤) + 종탑 홀 명판(오후 3시 15분) → 받침대 시계 4:30 → 중간 톱니 + 기계실 열쇠
//  8. 기계실 문
//  9. 톱니판에 톱니 세 개 → 큰 시계가 돌다가 10:50에 멈춤
// 10. 시계공 메모(하루 24시간으로) → 출구 2250 (1050은 틀림)
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, gearGeometry, labelPlane, bellGeometry } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 4.2;
const X0 = -9, X1 = 9, Z0 = -7, Z1 = 7;
const TOOLBOX_CODE = '583';
const EXIT_CODES = ['2250'];
const STOP_H = 10, STOP_M = 50;
const PED_H = 4, PED_M = 30;
const TARGET_KG = 7;

export default {
  id: 'clocktower',
  level: '중',
  name: '멈춘 시계탑',
  desc: '방 6개를 오가요 · 퍼즐 10개 · 40~60분',
  ready: true,
  goal: '시계탑에서 나가기',
  ambient: 'clocktower',
  maxHints: 2,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -5.5, z: 3.2, yaw: Math.PI },
  rooms: [
    { name: '작업실', x0: -9, x1: -2, z0: 0, z1: 7 },
    { name: '종탑 홀', x0: -9, x1: -2, z0: -7, z1: 0 },
    { name: '회랑', x0: -2, x1: 2, z0: -7, z1: 7 },
    { name: '창고', x0: 2, x1: 9, z0: 2.5, z1: 7 },
    { name: '시계공의 방', x0: 2, x1: 9, z0: -2, z1: 2.5 },
    { name: '기계실', x0: 2, x1: 9, z0: -7, z1: -2 },
  ],
  build,
};

function build(ctx) {
  const { THREE, scene, sound } = ctx;
  const B = builder(ctx, { H });
  const s = { memo: false, toolbox: false, wrench: false, melody: false, rustyKey: false, valve: false, gearS: false, scale: false, gearL: false, blueprint: false, ped: false, gearM: false, machineKey: false, gearsIn: false, clockStopped: false, exitMemo: false };
  const spinning = [];

  scene.background = new THREE.Color('#140D08');

  // ---------- 빛 ----------
  scene.add(new THREE.HemisphereLight(0xffe2b8, 0x3a2a1a, 0.6));
  const sun = new THREE.DirectionalLight(0xffa060, 0.8);
  sun.position.set(2, 8, 9);
  scene.add(sun);
  const lantern = (x, z, i = 14) => {
    const l = new THREE.PointLight(0xffc070, i, 11, 2);
    l.position.set(x, 3.2, z);
    scene.add(l);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), new THREE.MeshBasicMaterial({ color: '#FFD890' }));
    glass.position.set(x, 3.2, z);
    scene.add(glass);
    cylinder(scene, 0.01, 0.01, H - 3.3, mat('#2A2A2A'), x, (H + 3.3) / 2, z);
  };
  lantern(-5.5, 3.5); lantern(-5.5, -3.5); lantern(0, 3.5, 9); lantern(0, -3.5, 9); lantern(5.5, 4.7); lantern(5.5, 0.2); lantern(5.5, -4.5, 16);

  // ---------- 바닥·천장·벽 ----------
  const planks = (rx, rz) => canvasTexture(512, 512, (g, w, h) => {
    const cols = ['#5A3A22', '#634028', '#54351F', '#6A452A'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4]; g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 64, w, 3);
      g.fillRect(((i * 211) % 420) + 30, i * 64, 3, 64);
    }
  }, [rx, rz]);
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: planks(9, 7) }));
  B.floor(X0, Z0, X1, Z1, mat('#3A2A1C'), H, true);
  for (let x = -8; x <= 8; x += 2) box(scene, 0.2, 0.25, Z1 - Z0, mat('#4A2E18'), x, H - 0.125, 0, false);
  const brickTex = (rx, ry) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6E3B2A'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 64;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0);
      const shade = 100 + ((r * 7 + c * 13) % 5) * 12;
      g.fillStyle = `rgb(${shade + 40},${shade - 30},${shade - 55})`;
      g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }, [rx, ry]);
  const brick = (len, hgt) => mat(0xffffff, { map: brickTex(Math.max(1, len / 1.2), Math.max(1, hgt / 1.2)) });
  B.wall('x', Z0, X0, X1, brick);
  B.wall('x', Z1, X0, X1, brick);
  B.wall('z', X0, Z0, Z1, brick);
  B.wall('z', X1, Z0, Z1, brick, [{ at: -4.5, w: 1.0, h: 2.2 }]);
  B.wall('z', -2, Z0, Z1, brick, [{ at: 3.5, w: 1.4, h: 2.4 }, { at: -3.5, w: 1.4, h: 2.4 }]);
  B.wall('x', 0, X0, -2, brick);
  B.wall('z', 2, Z0, Z1, brick, [{ at: 4.7, w: 1.0 }, { at: 0.2, w: 1.0 }, { at: -4.5, w: 1.0 }]);
  B.wall('x', 2.5, 2, X1, brick);
  B.wall('x', -2, 2, X1, brick);

  const brass = mat('#C9963E', { metalness: 0.8, roughness: 0.35 });
  const iron = mat('#3A3A40', { metalness: 0.7, roughness: 0.5 });
  const wood = mat('#6B3F1C');
  const doorTex = mat(0xffffff, { map: canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#5A3416'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4A2A10'; for (let x = 0; x < w; x += 42) g.fillRect(x, 0, 4, h);
    g.fillStyle = '#2A2A30'; g.fillRect(0, 70, w, 20); g.fillRect(0, h - 110, w, 20);
  }) });

  // 이름판 (회랑에서 보이게)
  B.sign('작업실', -1.93, 2.7, 3.5, '+x', 0.7);
  B.sign('종탑 홀', -1.93, 2.7, -3.5, '+x', 0.7);
  B.sign('창고', 1.93, 2.4, 4.7, '-x');
  B.sign('시계공의 방', 1.93, 2.4, 0.2, '-x', 0.8);
  B.sign('기계실', 1.93, 2.4, -4.5, '-x');

  // ====================== 작업실 (x −9~−2, z 0~7) ======================
  const benchX = -5.5, benchZ = Z1 - 0.06 - 0.4, benchH = 0.9;
  box(scene, 1.9, 0.07, 0.8, mat('#7A4A1E'), benchX, benchH - 0.035, benchZ);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.08, benchH - 0.07, 0.08, wood, benchX + a * 0.88, (benchH - 0.07) / 2, benchZ + b * 0.34));
  box(scene, 1.8, 0.04, 0.7, wood, benchX, 0.25, benchZ);
  ctx.collider(benchX - 0.95, benchX + 0.95, benchZ - 0.4, Z1);
  const memo = paperMesh('시계공의 메모', benchX + 0.45, benchH + 0.002, benchZ - 0.1, Math.PI + 0.2, '#FFF8E6', 0.3, 0.21);
  scene.add(memo);
  B.readable(memo, '메모 읽기', '시계탑이 또 멈췄다.\n톱니 세 개를 빼서 여기저기 숨겨 두었으니\n제자리에 끼우면 다시 움직일 게다.\n\n공구함 번호는 자꾸 잊어버려서\n종에 써 두었다.\n높은 소리부터 낮은 소리 순서로.\n\n— 시계공 할아버지', () => { s.memo = true; });
  // 공구함 (3자리)
  const tb = new THREE.Group();
  tb.position.set(benchX - 0.4, benchH, benchZ - 0.05);
  scene.add(tb);
  const red = mat('#9E2B25', { metalness: 0.4, roughness: 0.5 });
  box(tb, 0.56, 0.02, 0.3, red, 0, 0.01, 0);
  box(tb, 0.56, 0.18, 0.02, red, 0, 0.1, -0.14); box(tb, 0.56, 0.18, 0.02, red, 0, 0.1, 0.14);
  box(tb, 0.02, 0.18, 0.3, red, -0.27, 0.1, 0); box(tb, 0.02, 0.18, 0.3, red, 0.27, 0.1, 0);
  const lidHinge = new THREE.Group();
  lidHinge.position.set(0, 0.19, 0.15);
  tb.add(lidHinge);
  box(lidHinge, 0.58, 0.03, 0.31, red, 0, 0.015, -0.155);
  const dial = box(tb, 0.16, 0.07, 0.015, mat('#1E1E22'), 0, 0.12, -0.155);
  const dialLab = labelPlane('_ _ _', 0.14, 0.05, { bg: '#1E1E22', color: '#E8D9BC', size: 60 });
  dialLab.rotation.y = Math.PI; dialLab.position.z = -0.009;
  dial.add(dialLab);
  tb.name = 'toolbox';
  const wrench = new THREE.Group();
  wrench.position.set(benchX - 0.4, benchH + 0.05, benchZ - 0.05);
  wrench.rotation.y = 0.3;
  const steel = mat('#A8A8B0', { metalness: 0.8, roughness: 0.3 });
  box(wrench, 0.32, 0.02, 0.04, steel, 0, 0, 0); box(wrench, 0.07, 0.02, 0.09, steel, 0.17, 0, 0);
  hitBox(wrench, 0.4, 0.12, 0.14);
  wrench.name = 'wrench';
  scene.add(wrench);
  ctx.interact(tb, {
    prompt: () => s.toolbox ? null : '공구함 열기',
    use: () => ctx.ui.keypad({
      title: '공구함 번호', length: 3, check: (c) => c === TOOLBOX_CODE,
      onSuccess: () => {
        s.toolbox = true;
        ctx.anim(tween(lidHinge, 'rotation', 'x', 1.9, 2.5));
        ctx.anim(slide(wrench.position, 'y', benchH + 0.21, 0.4));
      },
    }),
  });
  B.item(wrench, { id: 'wrench', name: '렌치', icon: '🔧', when: () => s.toolbox, onTake: () => { s.wrench = true; } });
  // 장식: 벽 큰 톱니, 공구 선반
  const bigDeco = new THREE.Mesh(gearGeometry(0.7, 24, 0.08), mat('#5A4A3A', { metalness: 0.6, roughness: 0.5 }));
  bigDeco.position.set(X0 + 0.1, 1.8, 3.0);
  bigDeco.rotation.y = Math.PI / 2;
  scene.add(bigDeco);
  box(scene, 0.4, 1.6, 1.2, wood, X0 + 0.26, 0.8, 5.6);
  ctx.collider(X0, X0 + 0.46, 5.0, 6.2);
  window_(-5.5, Z1, '-z', 0.55);

  // ====================== 종탑 홀 (x −9~−2, z −7~0) ======================
  box(scene, 0.16, 0.16, 5.6, wood, X0 + 0.5, 3.35, -3.5, false);
  [-6.2, -0.8].forEach((z) => box(scene, 0.5, 0.12, 0.12, wood, X0 + 0.25, 3.35, z, false));
  const bells = [
    { id: 'mid', z: -5.4, r: 0.27, num: '8', snd: 'bell-mid' },
    { id: 'hi', z: -3.5, r: 0.18, num: '5', snd: 'bell-hi' },
    { id: 'lo', z: -1.6, r: 0.37, num: '3', snd: 'bell-lo' },
  ];
  const bellMat = mat('#B08A3A', { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
  const bellButtons = bells.map((b) => {
    const top = 3.27, rope = 0.25;
    const pivot = new THREE.Group();
    pivot.position.set(X0 + 0.5, top, b.z);
    scene.add(pivot);
    cylinder(pivot, 0.012, 0.012, rope, mat('#8A7A5A'), 0, -rope / 2, 0);
    const bell = new THREE.Mesh(bellGeometry(b.r), bellMat);
    bell.position.y = -rope - b.r * 1.3;
    pivot.add(bell);
    const lab = labelPlane(b.num, b.r * 0.62, b.r * 0.62, { bg: '#F4ECDA', size: 150, weight: 'bold', font: 'Georgia, serif' });
    lab.position.set(b.r * 0.62, bell.position.y + b.r * 0.55, 0);
    lab.rotation.y = Math.PI / 2;
    pivot.add(lab);
    const hit = hitBox(pivot, b.r * 2, b.r * 1.6, b.r * 2, 0, bell.position.y + b.r * 0.65, 0);
    hit.name = 'bell-' + b.id;
    let swing = 0;
    const ring = () => {
      swing = 1;
      ctx.anim((dt) => { swing = Math.max(0, swing - dt * 0.5); pivot.rotation.z = Math.sin(performance.now() / 160) * 0.18 * swing; return swing <= 0; });
    };
    return { obj: hit, id: b.id, label: '종 치기', sound: b.snd, onPress: ring, after: () => '종 치기', afterUse: () => { sound.play(b.snd); ring(); } };
  });
  // 악보대
  const stand = new THREE.Group();
  stand.position.set(-5.2, 0, -2.2);
  stand.rotation.y = Math.PI * 0.5;
  scene.add(stand);
  cylinder(stand, 0.02, 0.02, 1.1, iron, 0, 0.55, 0);
  const sheet = labelPlane('저녁 종\n\n낮은 소리 → 높은 소리\n→ 가운데 소리 → 낮은 소리', 0.42, 0.32, { bg: '#F4ECDA', size: 30 });
  sheet.position.set(0, 1.2, 0.02);
  sheet.rotation.x = -0.4;
  stand.add(sheet);
  sheet.name = 'bellSheet';
  B.readable(sheet, '악보 읽기', '저녁 종 치는 순서\n\n낮은 소리 → 높은 소리\n→ 가운데 소리 → 낮은 소리');
  // 벽 상자 (멜로디를 맞추면 열려요) — 북쪽 벽
  const wallBox = B.cabinet({ x: -5.2, y: 1.2, z: Z0 + 0.06 + 0.15, w: 0.5, h: 0.4, d: 0.3, face: '+z', material: mat('#4A2E18'), lock: { when: () => false, lockedText: '틈이 없이 꽉 닫혀 있어요. 열쇠 구멍도 없어요.' }, collide: false });
  const rustyKey = keyMesh('#7A5A3A', 1.1);
  rustyKey.position.set(0, 0.06, 0);
  rustyKey.name = 'rustyKey';
  wallBox.inside.add(rustyKey);
  B.item(rustyKey, { id: 'rustyKey', name: '녹슨 열쇠', icon: '🗝️', when: () => wallBox.isOpen, onTake: () => { s.rustyKey = true; } });
  B.sequence({
    buttons: bellButtons,
    answer: ['lo', 'hi', 'mid', 'lo'],
    onSolve: () => { s.melody = true; sound.play('chime'); ctx.ui.toast('어디선가 딸깍 소리가 났어요.'); wallBox.open(); },
  });
  // 명판 (남쪽 벽, 홀 쪽 면)
  const plaque = labelPlane('시계탑 준공식\n1898년 5월 3일\n오후 3시 15분', 0.56, 0.36, { bg: '#B08A3A', color: '#2B1D14', border: '#6B4A1A', size: 40 });
  plaque.position.set(-7.4, 1.5, -0.07);
  plaque.rotation.y = Math.PI;
  plaque.name = 'plaque';
  scene.add(plaque);
  B.readable(plaque, '명판 읽기', '시계탑 준공식\n1898년 5월 3일 오후 3시 15분');
  // 긴 의자 (장식)
  [-3.6, -5.6].forEach((x) => { box(scene, 0.45, 0.45, 2.0, wood, x, 0.225, -4.2); ctx.collider(x - 0.23, x + 0.23, -5.2, -3.2); });

  // ====================== 회랑 (x −2~2) ======================
  window_(0, Z1, '-z', 0.6);
  window_(0, Z0, '+z', 0.6);
  // 레버 판 (시계공의 방 문 옆, 회랑 쪽)
  const leverPanel = new THREE.Group();
  leverPanel.position.set(2 - 0.07, 1.3, 1.6);
  leverPanel.rotation.y = -Math.PI / 2;
  leverPanel.name = 'levers';
  scene.add(leverPanel);
  box(leverPanel, 1.0, 0.55, 0.03, mat('#4A4A50', { metalness: 0.5 }), 0, 0, -0.02, false);
  B.levers({ parent: leverPanel, z: 0.02, answer: [true, false, true, true], labels: ['1', '2', '3', '4'], onSolve: () => { ctx.ui.toast('철컥! 어딘가 문이 풀렸어요.'); officeDoor.open(); } });

  // ====================== 창고 (x 2~9, z 2.5~7) ======================
  B.door({ axis: 'z', at: 4.7, fixed: 2, material: doorTex, opensTo: '+x', lock: { key: 'rustyKey' } });
  // 밸브 상자 (동쪽 벽)
  const vz = 4.0, vy = 1.3, vd = 0.3, vx = X1 - 0.06 - vd;
  box(scene, 0.02, 0.8, 0.8, iron, X1 - 0.07, vy, vz);
  box(scene, vd, 0.02, 0.8, iron, vx + vd / 2, vy + 0.4, vz); box(scene, vd, 0.02, 0.8, iron, vx + vd / 2, vy - 0.4, vz);
  box(scene, vd, 0.8, 0.02, iron, vx + vd / 2, vy, vz - 0.4); box(scene, vd, 0.8, 0.02, iron, vx + vd / 2, vy, vz + 0.4);
  ctx.collider(vx, X1, vz - 0.42, vz + 0.42);
  cylinder(scene, 0.06, 0.06, H - vy - 0.4, mat('#5A4A3A', { metalness: 0.6 }), X1 - 0.2, (H + vy + 0.4) / 2, vz + 0.25);
  const vDoor = new THREE.Group();
  vDoor.position.set(vx, vy, vz + 0.4);
  vDoor.name = 'valve';
  scene.add(vDoor);
  box(vDoor, 0.03, 0.8, 0.8, mat('#4E4E56', { metalness: 0.6, roughness: 0.45 }), 0, 0, -0.4);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 24), mat('#9E2B25'));
  wheel.rotation.y = Math.PI / 2; wheel.position.set(-0.05, 0, -0.4);
  vDoor.add(wheel);
  const gS = new THREE.Mesh(gearGeometry(0.15, 10, 0.04), mat('#D9B45A', { metalness: 0.75, roughness: 0.35 }));
  gS.rotation.y = Math.PI / 2;
  gS.position.set(X1 - 0.18, vy - 0.2, vz);
  gS.name = 'gearS';
  scene.add(gS);
  hitBox(gS, 0.3, 0.3, 0.1);
  ctx.interact(vDoor, {
    prompt: () => s.valve ? null : '밸브 상자 열기',
    use: () => {
      if (!ctx.inv.has('wrench')) { ctx.ui.toast('볼트가 꽉 조여 있어요.'); sound.play('clank'); return; }
      s.valve = true;
      ctx.inv.remove('wrench');
      sound.play('clank');
      ctx.anim(tween(vDoor, 'rotation', 'y', 1.7, 2));
    },
  });
  B.item(gS, { id: 'gearS', name: '작은 톱니', icon: '⚙️', when: () => s.valve, onTake: () => { s.gearS = true; } });
  // 칠판 (남쪽 벽)
  const board = labelPlane('상자의 무게\n= 종의 개수\n× 2 + 1', 1.1, 0.75, { bg: '#2E4A3A', color: '#F4F1E6', border: '#7A4A1E', size: 50, font: "'Jua', sans-serif" });
  board.position.set(6.8, 1.75, Z1 - 0.07);
  board.rotation.y = Math.PI;
  scene.add(board);
  B.readable(board, '칠판 보기', '상자의 무게(kg)\n= 종의 개수 × 2 + 1');
  // 저울 탁자 (앞이 +z)
  const tx = 4.6, tz = 4.0, tH = 0.8;
  box(scene, 1.5, 0.06, 0.8, wood, tx, tH - 0.03, tz);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.07, tH - 0.06, 0.07, wood, tx + a * 0.68, (tH - 0.06) / 2, tz + b * 0.34));
  ctx.collider(tx - 0.75, tx + 0.75, tz - 0.4, tz + 0.4);
  box(scene, 0.05, 0.55, 0.05, brass, tx, tH + 0.275, tz - 0.15);
  const beam = new THREE.Group();
  beam.position.set(tx, tH + 0.55, tz - 0.15);
  scene.add(beam);
  box(beam, 1.0, 0.03, 0.03, brass, 0, 0, 0);
  const pan = (x) => {
    const p = new THREE.Group(); p.position.set(x, 0, 0); beam.add(p);
    [[-0.08, -0.08], [-0.08, 0.08], [0.08, -0.08], [0.08, 0.08]].forEach(([a, b]) => { cylinder(p, 0.003, 0.003, 0.25, mat('#8A7A5A'), a / 2, -0.125, b / 2, 6).castShadow = false; });
    cylinder(p, 0.14, 0.12, 0.02, brass, 0, -0.26, 0);
    return p;
  };
  const leftPan = pan(-0.45), rightPan = pan(0.45);
  const mystery = box(leftPan, 0.14, 0.14, 0.14, mat('#3A3A40'), 0, -0.18, 0);
  const q = labelPlane('?', 0.1, 0.1, { bg: '#3A3A40', color: '#F2D68A', size: 160 });
  q.position.z = 0.071;
  mystery.add(q);
  B.look(mystery, '상자 살펴보기', '무게를 알 수 없는 상자예요.');
  const weights = [1, 2, 4, 5].map((kg, i) => {
    const r = 0.035 + kg * 0.008, h = 0.04 + kg * 0.012;
    const w = new THREE.Group();
    const home = new THREE.Vector3(tx - 0.45 + i * 0.3, tH + h / 2, tz + 0.22);
    w.position.copy(home);
    w.name = 'w' + kg;
    scene.add(w);
    cylinder(w, r, r, h, iron, 0, 0, 0);
    cylinder(w, 0.012, 0.012, 0.03, iron, 0, h / 2 + 0.015, 0);
    const lab = labelPlane(kg + 'kg', 0.09, 0.045, { bg: '#E8D9BC', size: 80, weight: 'bold' });
    lab.position.set(0, 0, r + 0.002);
    w.add(lab);
    hitBox(w, 0.16, h + 0.1, 0.16);
    return { kg, w, h, home, on: false };
  });
  let tilt = 0;
  const panSum = () => weights.filter((x) => x.on).reduce((a, x) => a + x.kg, 0);
  const layoutPan = () => {
    let k = 0;
    weights.forEach((x) => { if (!x.on) return; const a = k * 1.9; x.w.position.set(Math.cos(a) * (k ? 0.07 : 0), -0.25 + x.h / 2, Math.sin(a) * (k ? 0.07 : 0)); k++; });
  };
  const tDrawer = new THREE.Group();
  tDrawer.position.set(tx, tH - 0.13, tz + 0.2);
  scene.add(tDrawer);
  box(tDrawer, 0.6, 0.14, 0.02, wood, 0, 0, 0.2);
  box(tDrawer, 0.58, 0.01, 0.4, mat('#3A2210'), 0, -0.06, 0);
  box(tDrawer, 0.01, 0.1, 0.4, wood, -0.29, -0.02, 0); box(tDrawer, 0.01, 0.1, 0.4, wood, 0.29, -0.02, 0);
  const gL = new THREE.Mesh(gearGeometry(0.17, 18, 0.03), mat('#B5843A', { metalness: 0.75, roughness: 0.35 }));
  gL.rotation.x = -Math.PI / 2;
  gL.position.set(0, -0.04, 0.02);
  gL.name = 'gearL';
  tDrawer.add(gL);
  hitBox(gL, 0.3, 0.3, 0.12);
  weights.forEach((x) => ctx.interact(x.w, {
    prompt: () => s.scale ? null : x.on ? x.kg + 'kg 추 내리기' : x.kg + 'kg 추 올리기',
    use: () => {
      x.on = !x.on;
      sound.play('click');
      if (x.on) rightPan.add(x.w); else { scene.add(x.w); x.w.position.copy(x.home); }
      layoutPan();
      if (panSum() === TARGET_KG && !s.scale) {
        s.scale = true;
        setTimeout(() => { sound.play('unlock'); ctx.anim(slide(tDrawer.position, 'z', tz + 0.55, 0.4)); }, 900);
      }
    },
  }));
  B.item(gL, { id: 'gearL', name: '큰 톱니', icon: '⚙️', when: () => s.scale, onTake: () => { s.gearL = true; } });
  // 상자 더미와 설계도
  box(scene, 0.7, 0.6, 0.7, mat('#7A5A3A'), 7.9, 0.3, 6.2);
  box(scene, 0.5, 0.45, 0.5, mat('#8A6A4A'), 7.9, 0.82, 6.2);
  ctx.collider(7.55, X1, 5.85, Z1);
  box(scene, 0.6, 0.5, 0.6, mat('#7A5A3A'), 3.0, 0.25, 6.3);
  ctx.collider(2.7, 3.3, 6.0, 6.6);
  const bp = paperMesh('설계도', 3.0, 0.505, 6.3, 0.3, '#C8DCF0', 0.4, 0.3);
  bp.name = 'blueprint';
  scene.add(bp);
  B.readable(bp, '설계도 보기', '시계공의 방 — 문 레버\n\n1  2  3  4\n▲  ▼  ▲  ▲\n\n(▲ 위로, ▼ 아래로)', () => { s.blueprint = true; });

  // ====================== 시계공의 방 (x 2~9, z −2~2.5) ======================
  const officeDoor = B.door({ axis: 'z', at: 0.2, fixed: 2, material: doorTex, opensTo: '+x', lock: { when: () => false, lockedText: '꿈쩍도 안 해요. 문 옆에 레버가 있어요.' } });
  // 책상 (동쪽 벽) + 메모
  box(scene, 0.7, 0.05, 1.4, mat('#7A4A1E'), X1 - 0.06 - 0.35, 0.76, 0.2);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.05, 0.74, 0.05, wood, X1 - 0.41 + a * 0.3, 0.37, 0.2 + b * 0.65));
  ctx.collider(X1 - 0.76, X1, -0.5, 0.9);
  const exitMemo = paperMesh('메모', X1 - 0.45, 0.79, 0.1, -Math.PI / 2 + 0.2, '#FFF8E6');
  exitMemo.name = 'exitMemo';
  scene.add(exitMemo);
  B.readable(exitMemo, '메모 읽기', '기계실 바깥문 비밀번호는\n큰 시계가 멈춘 시각.\n\n단, 하루 스물네 시간으로 적을 것.\n(낮에 멈췄는지 밤에 멈췄는지는…\n창밖을 보면 알겠지.)', () => { s.exitMemo = true; });
  // 받침대 시계 (앞이 +z)
  const px = 5.4, pz = -1.2;
  const ped = new THREE.Group();
  ped.position.set(px, 0, pz);
  scene.add(ped);
  box(ped, 0.4, 1.0, 0.4, wood, 0, 0.5, 0);
  box(ped, 0.6, 0.55, 0.3, mat('#5A3416'), 0, 1.28, 0);
  ctx.collider(px - 0.3, px + 0.3, pz - 0.22, pz + 0.22);
  const pFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 48), new THREE.MeshStandardMaterial({ map: clockFace(true) }));
  pFace.position.set(0, 1.28, 0.152);
  ped.add(pFace);
  const pHour = new THREE.Group(); pHour.position.set(0, 1.28, 0.16); ped.add(pHour);
  box(pHour, 0.025, 0.12, 0.008, mat('#1E1612'), 0, 0.05, 0, false);
  const pMin = new THREE.Group(); pMin.position.set(0, 1.28, 0.168); ped.add(pMin);
  box(pMin, 0.016, 0.18, 0.008, mat('#1E1612'), 0, 0.08, 0, false);
  const knob = (x, label, name) => {
    const k = cylinder(ped, 0.05, 0.05, 0.08, brass, x, 1.28, 0);
    k.rotation.z = Math.PI / 2;
    k.name = name;
    const lab = labelPlane(label, 0.1, 0.06, { bg: '#5A3416', color: '#F4ECDA', size: 70 });
    lab.position.set(Math.sign(x) * 0.23, 1.07, 0.152);
    ped.add(lab);
    hitBox(k, 0.14, 0.14, 0.14);
    return k;
  };
  const kH = knob(-0.35, '시', 'knobH');
  const kM = knob(0.35, '분', 'knobM');
  let ph = 12, pm = 0;
  const showPed = () => { pHour.rotation.z = -((ph % 12) + pm / 60) / 12 * Math.PI * 2; pMin.rotation.z = -(pm / 60) * Math.PI * 2; };
  showPed();
  const pDrawer = new THREE.Group();
  pDrawer.position.set(0, 0.75, 0.05);
  ped.add(pDrawer);
  box(pDrawer, 0.3, 0.14, 0.02, mat('#5A3416'), 0, 0, 0.16);
  box(pDrawer, 0.28, 0.01, 0.3, mat('#3A2210'), 0, -0.06, 0);
  const gM = new THREE.Mesh(gearGeometry(0.12, 14, 0.03), mat('#C9A04A', { metalness: 0.75, roughness: 0.35 }));
  gM.rotation.x = -Math.PI / 2;
  gM.position.set(-0.06, -0.04, 0.02);
  gM.name = 'gearM';
  pDrawer.add(gM);
  hitBox(gM, 0.2, 0.2, 0.08);
  const machineKey = keyMesh('#8A8A92', 0.8);
  machineKey.position.set(0.08, -0.05, 0.06);
  machineKey.name = 'machineKey';
  pDrawer.add(machineKey);
  const checkPed = () => {
    if (s.ped || ph !== PED_H || pm !== PED_M) return;
    s.ped = true;
    sound.play('unlock');
    ctx.anim(slide(pDrawer.position, 'z', 0.28, 0.4));
  };
  ctx.interact(kH, { prompt: () => s.ped ? null : '시침 한 칸 돌리기', use: () => { ph = ph % 12 + 1; sound.play('tick'); showPed(); checkPed(); } });
  ctx.interact(kM, { prompt: () => s.ped ? null : '분침 5분 돌리기', use: () => { pm = (pm + 5) % 60; sound.play('tick'); showPed(); checkPed(); } });
  B.look(pFace, '작은 시계 보기', '작은 시계예요. 양옆에 손잡이가 달려 있어요.');
  B.item(gM, { id: 'gearM', name: '중간 톱니', icon: '⚙️', when: () => s.ped, onTake: () => { s.gearM = true; } });
  B.item(machineKey, { id: 'machineKey', name: '기계실 열쇠', icon: '🔑', when: () => s.ped, onTake: () => { s.machineKey = true; } });
  // 액자 (남쪽 벽, 방 쪽 면)
  const photo = labelPlane('첫 종은\n준공식이 시작되고\n1시간 15분 뒤에\n울렸다', 0.62, 0.74, { bg: '#EFE3C8', border: '#C9963E', size: 44 });
  photo.position.set(6.6, 1.7, 2.5 - 0.07);
  photo.rotation.y = Math.PI;
  photo.name = 'photo';
  scene.add(photo);
  B.readable(photo, '액자 보기', '시계탑의 첫 종은\n준공식이 시작되고\n1시간 15분 뒤에 울렸다.');
  // 책장 (장식) + 의자
  box(scene, 1.4, 2.0, 0.4, wood, 3.3, 1.0, -1.74);
  ctx.collider(2.6, 4.0, -1.94, -1.54);
  box(scene, 0.45, 0.45, 0.45, wood, X1 - 1.05, 0.225, 0.2);

  // ====================== 기계실 (x 2~9, z −7~−2) ======================
  B.door({ axis: 'z', at: -4.5, fixed: 2, material: doorTex, opensTo: '+x', lock: { key: 'machineKey' } });
  const cx = 5.5;
  // 큰 시계 (북쪽 벽)
  const clockY = 3.0;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.0, 64), new THREE.MeshStandardMaterial({ map: clockFace(), emissive: '#3A2A10', emissiveIntensity: 0.4 }));
  face.position.set(cx, clockY, Z0 + 0.09);
  face.name = 'bigClock';
  scene.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.06, 12, 64), brass);
  rim.position.copy(face.position);
  scene.add(rim);
  const hand = (len, width, z) => {
    const g = new THREE.Group();
    g.position.set(cx, clockY, Z0 + z);
    box(g, width, len, 0.02, mat('#1E1612'), 0, len / 2 - 0.08, 0, false);
    scene.add(g);
    return g;
  };
  const hourHand = hand(0.55, 0.07, 0.12);
  const minHand = hand(0.82, 0.045, 0.14);
  B.look(face, '큰 시계 보기', () => s.clockStopped ? '시계가 다시 움직였다가… 한 시각에서 딱 멈췄어요.' : '큰 시계가 멈춰 있어요.');
  // 바깥 창 (밤인지 낮인지 알 수 있어요)
  const night = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#0E1430'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F4F1D0'; g.beginPath(); g.arc(80, 40, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0E1430'; g.beginPath(); g.arc(86, 36, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFF'; [[20, 30], [40, 70], [100, 90], [60, 20], [30, 100]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
  }) }));
  night.position.set(X1 - 0.07, 2.6, -3.0);
  night.rotation.y = -Math.PI / 2;
  scene.add(night);
  B.look(night, '창밖 보기', '밖은 깜깜한 밤이에요. 달이 떠 있어요.');
  // 톱니판
  const boardY = 1.35;
  box(scene, 2.8, 1.5, 0.06, mat('#4A2E18'), cx, boardY, Z0 + 0.09);
  const slots = [
    { id: 'gearL', r: 0.38, teeth: 18, x: cx - 0.8, color: '#B5843A' },
    { id: 'gearM', r: 0.3, teeth: 14, x: cx - 0.12, color: '#C9A04A' },
    { id: 'gearS', r: 0.22, teeth: 10, x: cx + 0.4, color: '#D9B45A' },
  ];
  slots.forEach((sl, i) => {
    cylinder(scene, 0.03, 0.03, 0.12, iron, sl.x, boardY, Z0 + 0.16).rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(sl.r, 0.012, 8, 48), mat('#E8D9BC'));
    ring.position.set(sl.x, boardY, Z0 + 0.125);
    scene.add(ring);
    sl.ring = ring;
    const gmesh = new THREE.Mesh(gearGeometry(sl.r, sl.teeth, 0.05), mat(sl.color, { metalness: 0.75, roughness: 0.35 }));
    gmesh.position.set(sl.x, boardY, Z0 + 0.16);
    gmesh.visible = false;
    scene.add(gmesh);
    sl.mesh = gmesh;
    spinning.push([gmesh, (i % 2 ? -1 : 1) * 0.25 / sl.r]);
  });
  const deco = new THREE.Mesh(gearGeometry(0.25, 12, 0.05), mat('#8A6A3A', { metalness: 0.7, roughness: 0.4 }));
  deco.position.set(cx + 0.87, boardY, Z0 + 0.16);
  scene.add(deco);
  spinning.push([deco, 0.9]);
  const boardHit = hitBox(scene, 2.8, 1.5, 0.2, cx, boardY, Z0 + 0.18);
  boardHit.name = 'gearBoard';
  ctx.interact(boardHit, {
    prompt: () => s.gearsIn ? null : '톱니판 살펴보기',
    use: () => {
      const have = slots.filter((sl) => ctx.inv.has(sl.id));
      if (have.length < 3) { ctx.ui.toast(have.length ? '아직 빈 축이 있어요.' : '빈 축 세 개가 있어요.'); return; }
      s.gearsIn = true;
      slots.forEach((sl) => { ctx.inv.remove(sl.id); sl.mesh.visible = true; sl.ring.visible = false; });
      sound.play('clank');
      setTimeout(() => sound.play('gears'), 300);
      let t = 0;
      const endMin = -(STOP_M / 60) * Math.PI * 2 - Math.PI * 2 * 4;
      const endHour = -((STOP_H % 12) + STOP_M / 60) / 12 * Math.PI * 2;
      ctx.anim((dt) => {
        t += dt;
        const k = Math.min(1, t / 5);
        const e = 1 - Math.pow(1 - k, 3);
        minHand.rotation.z = endMin * e;
        hourHand.rotation.z = endHour * e;
        if (k >= 1) { s.clockStopped = true; sound.play('chime'); ctx.ui.toast('댕— 댕— 큰 시계가 울리고 멈췄어요.'); return true; }
        return false;
      });
    },
  });
  // 출구 (동쪽 벽) + 숫자판
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: '#1A2040' }));
  outside.position.set(X1 + 0.7, 1.3, -4.5);
  outside.rotation.y = -Math.PI / 2;
  scene.add(outside);
  const exitDoor = B.door({ axis: 'z', at: -4.5, fixed: X1, material: doorTex, opensTo: '+x', h: 2.2, prompt: '바깥문 열기', lock: { when: () => false, lockedText: '꿈쩍도 안 해요. 옆에 숫자판이 있어요.' }, onOpen: () => setTimeout(ctx.finish, 1400) });
  const pad = box(scene, 0.04, 0.3, 0.22, mat('#1E1E22'), X1 - 0.08, 1.35, -3.6);
  pad.name = 'exitPad';
  const padScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), new THREE.MeshBasicMaterial({ color: '#C0392B' }));
  padScreen.position.set(-0.021, 0.09, 0);
  padScreen.rotation.y = -Math.PI / 2;
  pad.add(padScreen);
  ctx.interact(pad, {
    prompt: () => exitDoor.isOpen ? null : '숫자판 누르기',
    use: () => ctx.ui.keypad({ title: '바깥문 비밀번호', length: 4, check: (c) => EXIT_CODES.includes(c), onSuccess: () => { padScreen.material.color.set('#3FBF6F'); exitDoor.open(); } }),
  });
  // 장식 큰 톱니
  const big2 = new THREE.Mesh(gearGeometry(0.9, 28, 0.1), mat('#5A4A3A', { metalness: 0.6, roughness: 0.5 }));
  big2.position.set(2.2, 2.6, -5.5);
  big2.rotation.y = Math.PI / 2;
  scene.add(big2);
  spinning.push([big2, -0.2]);

  ctx.setGoal('멈춘 시계탑에 갇혔어요. 큰 시계를 다시 움직이고 바깥문으로 나가요.');

  return {
    update(dt) {
      if (s.gearsIn) spinning.forEach(([m, sp]) => { m.rotation.z += sp * dt; });
      const target = Math.max(-0.3, Math.min(0.3, (TARGET_KG - panSum()) * 0.06));
      tilt += (target - tilt) * Math.min(1, dt * 3);
      beam.rotation.z = tilt;
      leftPan.rotation.z = rightPan.rotation.z = -tilt;
    },
    hint() {
      if (!s.memo) return '작업실 작업대 위에 시계공의 메모가 있어요.';
      if (!s.toolbox) return '종탑 홀 종 세 개에 숫자가 쓰여 있어요. 작은 종일수록 높은 소리가 나요.';
      if (!s.wrench) return '열린 공구함에서 렌치를 챙겨요.';
      if (!s.melody) return '종탑 홀 악보대의 순서대로 종을 쳐요. 큰 종이 낮은 소리, 작은 종이 높은 소리예요.';
      if (!s.rustyKey) return '종탑 홀 북쪽 벽 상자가 열렸어요.';
      if (!s.valve) return '창고 동쪽 벽의 밸브 상자를 렌치로 열어요.';
      if (!s.gearS) return '밸브 상자 안에 작은 톱니가 있어요.';
      if (!s.scale) return '종은 세 개예요. 칠판 식으로 상자 무게를 구해서 저울 오른쪽에 추를 올려요.';
      if (!s.gearL) return '저울 탁자 서랍에서 큰 톱니를 챙겨요.';
      if (!officeDoor.isOpen) return '창고 상자 위 설계도대로 회랑의 레버 네 개를 맞춰요.';
      if (!s.ped) return '종탑 홀 명판의 준공식 시각에 시계공의 방 액자의 시간을 더해서 받침대 시계를 맞춰요.';
      if (!s.gearM || !s.machineKey) return '받침대 서랍에서 중간 톱니와 열쇠를 챙겨요.';
      if (!s.gearsIn) return '기계실 톱니판에 톱니 세 개를 끼워요.';
      return '큰 시계가 멈춘 시각을, 시계공 메모대로 24시간으로 바꿔 바깥문에 눌러요. 기계실 창밖도 보세요.';
    },
  };

  function window_(x, zWall, face, r) {
    const z = zWall + (face === '-z' ? -0.07 : 0.07);
    const win = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#0E1430'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#FFF'; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, (i * 53) % (h * 0.6), 2, 2);
      g.fillStyle = '#1A1A28'; for (let i = 0; i < 9; i++) g.fillRect(i * 30, h - 40 - (i * 37) % 50, 26, 90);
    }) }));
    win.position.set(x, 3.0, z);
    win.rotation.y = B.FACE[face];
    scene.add(win);
    const rimW = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.05, 10, 40), wood);
    rimW.position.copy(win.position);
    rimW.rotation.y = win.rotation.y;
    scene.add(rimW);
  }
}

function clockFace(small) {
  return canvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = small ? '#F7EED8' : '#EFE3C8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2B1D14'; g.fillStyle = '#2B1D14';
    g.font = 'bold ' + (small ? 64 : 56) + 'px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), cx + Math.sin(a) * 186, cy - Math.cos(a) * 186); }
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 234 : 220;
      g.lineWidth = i % 5 ? 3 : 7;
      g.beginPath(); g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); g.lineTo(cx + Math.sin(a) * 248, cy - Math.cos(a) * 248); g.stroke();
    }
  });
}
