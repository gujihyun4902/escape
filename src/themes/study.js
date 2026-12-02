// 난이도 하 — 할머니 댁 (방 5개)
// 서재(시작) · 거실 · 복도 · 부엌 · 안방, 출구는 복도 서쪽 끝 현관문.
// 퍼즐 순서 (8개):
//  1. 서재: 쪽지(좋아하는 옷 색의 책) + 초상화(빨간 원피스) → 빨간 책 → 작은 열쇠
//  2. 서재: 작은 열쇠로 책상 서랍 → 쪽지(시간이 멈춘 순간)
//  3. 서재: 멈춘 벽시계 9:15 (창턱 탁상시계는 미끼) → 금고 0915 → 서재 문 열쇠
//  4. 거실: 장식장 — 복도 가족사진 4장을 연도 순으로 놓고 사람 수 2·3·4·7 → 2347 → 부엌 열쇠
//  5. 부엌: 냉장고 식혜 레시피를 찬장 자물쇠의 재료 순서(설탕·물·생강·엿기름)대로 → 2914 → 악보
//  6. 거실: 피아노로 악보(미 레 도 레 미 미 미) → 피아노 의자 → 안방 열쇠
//  7. 안방: 화장대 쪽지(부부가 된 날) + 복도 결혼사진(1975.10.27) → 옷장 1027 → 현관 열쇠
//  8. 현관문
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 2.8;
const X0 = -7, X1 = 7, Z0 = -6, Z1 = 6;
const SAFE_CODES = ['0915', '2115'];

export default {
  id: 'study',
  level: '하',
  name: '할머니 댁',
  desc: '방 5개를 오가요 · 퍼즐 8개 · 25~35분',
  ready: true,
  goal: '할머니 댁에서 나가기',
  ambient: 'study',
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -4.5, z: 4.2, yaw: 0 },
  rooms: [
    { name: '서재', x0: -7, x1: -2, z0: 1, z1: 6 },
    { name: '거실', x0: -2, x1: 7, z0: 1, z1: 6 },
    { name: '복도', x0: -7, x1: 7, z0: -1, z1: 1 },
    { name: '부엌', x0: -7, x1: 0, z0: -6, z1: -1 },
    { name: '안방', x0: 0, x1: 7, z0: -6, z1: -1 },
  ],
  build,
};

function build(ctx) {
  const { THREE, scene, sound } = ctx;
  const B = builder(ctx, { H });
  const s = { noteRead: false, bookPulled: false, smallKey: false, drawerOpen: false, cardRead: false, safeOpen: false, studyKey: false, cabinet: false, kitchenKey: false, cupboard: false, sheetRead: false, piano: false, bedKey: false, wardrobe: false, frontKey: false };

  scene.background = new THREE.Color('#1A120C');

  // ---------- 빛 ----------
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6b4a30, 0.75));
  const sun = new THREE.DirectionalLight(0xfff0d0, 0.6);
  sun.position.set(3, 6, 8);
  scene.add(sun);
  const lamp = (x, z, i = 10) => {
    const l = new THREE.PointLight(0xffdcae, i, 9, 2);
    l.position.set(x, H - 0.35, z);
    scene.add(l);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFF1C8' }));
    bulb.position.set(x, H - 0.25, z);
    scene.add(bulb);
  };
  lamp(-4.5, 3.5, 12); lamp(1.5, 3.5); lamp(5, 3.5); lamp(-4, 0); lamp(3, 0); lamp(-3.5, -3.5); lamp(3.5, -3.5);

  // ---------- 바닥·천장·벽 ----------
  const planks = (rx, rz) => canvasTexture(512, 512, (g, w, h) => {
    const cols = ['#8A5A32', '#94643A', '#7E5230', '#9A6A40'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4]; g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, i * 64, w, 2);
      g.fillRect(((i * 197) % 400) + 40, i * 64, 2, 64);
    }
  }, [rx, rz]);
  const tiles = canvasTexture(256, 256, (g) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#D8D2C0' : '#B8C8C0'; g.fillRect(x * 64, y * 64, 64, 64); }
  }, [7, 5]);
  B.floor(-7, 1, 7, 6, mat(0xffffff, { map: planks(5, 2) }));
  B.floor(-7, -1, 7, 1, mat(0xffffff, { map: planks(5, 1) }));
  B.floor(0, -6, 7, -1, mat(0xffffff, { map: planks(3, 2) }));
  B.floor(-7, -6, 0, -1, mat(0xffffff, { map: tiles }));
  B.floor(X0, Z0, X1, Z1, mat('#F4ECDA'), H, true);

  const paper = (len, hgt) => mat(0xffffff, { map: canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#EADBB8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#D9C79C';
    for (let x = 0; x < w; x += 64) g.fillRect(x + 24, 0, 16, h);
    g.fillStyle = '#C7A86A';
    for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.beginPath(); g.arc(x + 32, y + 32, 3, 0, Math.PI * 2); g.fill(); }
  }, [Math.max(1, len / 0.9), Math.max(1, hgt / 0.9)]) });
  // 바깥 벽
  B.wall('x', Z1, X0, X1, paper);
  B.wall('x', Z0, X0, X1, paper);
  B.wall('z', X0, Z0, Z1, paper, [{ at: 0, w: 1.0 }]);
  B.wall('z', X1, Z0, Z1, paper);
  // 안쪽 벽
  B.wall('x', 1, X0, X1, paper, [{ at: -4.5, w: 1.0 }, { at: 2.5, w: 1.6, h: 2.3 }]);
  B.wall('z', -2, 1, Z1, paper);
  B.wall('x', -1, X0, X1, paper, [{ at: -3.5, w: 1.0 }, { at: 3.5, w: 1.0 }]);
  B.wall('z', 0, Z0, -1, paper);

  const woodDoor = mat(0xffffff, { map: canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#7A4A1E'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5A3416'; g.lineWidth = 10;
    g.strokeRect(36, 40, w - 72, h * 0.36); g.strokeRect(36, h * 0.5, w - 72, h * 0.42);
  }) });
  const brass = mat('#D9A441', { metalness: 0.85, roughness: 0.3 });
  const wood = mat('#6B3F1C');

  // 이름판
  B.sign('서재', -4.5, 2.3, 0.93, '-z');
  B.sign('부엌', -3.5, 2.3, -0.93, '+z');
  B.sign('안방', 3.5, 2.3, -0.93, '+z');
  B.sign('거실', 2.5, 2.45, 0.93, '-z');

  // ====================== 서재 (x −7~−2, z 1~6) ======================
  const sx0 = -6.94, sx1 = -2.06, sz0 = 1.06, sz1 = 5.94;

  // 책장 (서쪽 벽)
  const shelf = new THREE.Group();
  shelf.position.set(sx0, 0, 3.6);
  scene.add(shelf);
  const shelfMat = mat('#5A3416');
  const SW = 1.6, SD = 0.4, SH = 2.0;
  box(shelf, 0.02, SH, SW, shelfMat, 0.01, SH / 2, 0);
  box(shelf, SD, SH, 0.04, shelfMat, SD / 2, SH / 2, -SW / 2 + 0.02);
  box(shelf, SD, SH, 0.04, shelfMat, SD / 2, SH / 2, SW / 2 - 0.02);
  [0.08, 0.5, 0.95, 1.4, 1.98].forEach((y) => box(shelf, SD, 0.04, SW, shelfMat, SD / 2, y, 0));
  const bookCols = ['#2F5D8A', '#3F7A4E', '#D9A441', '#6B4A8A', '#8A6A4A', '#2E6E6E', '#C9B48E', '#4A4A6A'];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let redBook = null;
  const plainBooks = [];
  [0.1, 0.52, 0.97, 1.42].forEach((y, li) => {
    let z = -SW / 2 + 0.07;
    while (z < SW / 2 - 0.12) {
      const t = 0.035 + rnd() * 0.035;
      const h = 0.24 + rnd() * 0.14;
      if (rnd() < 0.08) { z += 0.06; continue; }
      const isRed = li === 3 && !redBook && z > 0.1;
      const b = box(shelf, 0.24, isRed ? 0.36 : h, t, mat(isRed ? '#C0392B' : bookCols[Math.floor(rnd() * bookCols.length)]), 0.2, y + 0.02 + (isRed ? 0.36 : h) / 2, z + t / 2);
      if (isRed) redBook = b; else if (li >= 2) plainBooks.push(b);
      z += t + 0.004;
    }
  });
  redBook.name = 'redBook';
  box(redBook, 0.245, 0.02, redBook.geometry.parameters.depth + 0.002, mat('#E8C25A', { metalness: 0.6, roughness: 0.4 }), 0, 0.12, 0, false);
  ctx.collider(sx0, sx0 + SD, 3.6 - SW / 2, 3.6 + SW / 2);
  const smallKey = keyMesh('#D9A441', 0.6);
  smallKey.position.set(sx0 + 0.36, 1.44, 3.6 + redBook.position.z - 0.09);
  smallKey.visible = false;
  smallKey.name = 'smallKey';
  scene.add(smallKey);
  plainBooks.forEach((b) => ctx.interact(b, {
    prompt: () => '책 꺼내기',
    use: () => {
      sound.play('click');
      const x0 = b.position.x;
      ctx.anim(slide(b.position, 'x', x0 + 0.1, 0.8));
      setTimeout(() => ctx.anim(slide(b.position, 'x', x0, 0.8)), 500);
      ctx.ui.toast('평범한 책이에요. 다시 꽂았어요.');
    },
  }));
  ctx.interact(redBook, {
    prompt: () => s.bookPulled ? null : '책 꺼내기',
    use: () => {
      s.bookPulled = true;
      sound.play('click');
      ctx.anim(slide(redBook.position, 'x', 0.36, 0.6));
      setTimeout(() => { smallKey.visible = true; ctx.ui.toast('책 뒤에서 무언가 떨어졌어요!'); }, 450);
    },
  });
  B.item(smallKey, { id: 'smallKey', name: '작은 열쇠', icon: '🗝️', onTake: () => { s.smallKey = true; } });

  // 책상 (동쪽 벽) + 서랍
  const deskD = 0.7, deskW = 1.4, deskH = 0.76, deskZ = 3.8;
  const deskX = sx1 - deskD / 2;
  const deskMat = mat('#7A4A1E');
  box(scene, deskD, 0.05, deskW, deskMat, deskX, deskH - 0.025, deskZ);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.06, deskH - 0.05, 0.06, deskMat, deskX + a * (deskD / 2 - 0.05), (deskH - 0.05) / 2, deskZ + b * (deskW / 2 - 0.05)));
  box(scene, deskD - 0.06, 0.16, 0.02, deskMat, deskX + 0.03, deskH - 0.13, deskZ - 0.27);
  box(scene, deskD - 0.06, 0.16, 0.02, deskMat, deskX + 0.03, deskH - 0.13, deskZ + 0.27);
  box(scene, deskD - 0.06, 0.02, 0.56, deskMat, deskX + 0.03, deskH - 0.215, deskZ);
  ctx.collider(sx1 - deskD, sx1, deskZ - deskW / 2, deskZ + deskW / 2);
  const drawer = new THREE.Group();
  const drawerClosedX = sx1 - deskD + 0.27;
  drawer.position.set(drawerClosedX, deskH - 0.13, deskZ);
  scene.add(drawer);
  const drawerMat = mat('#6B3F1C');
  box(drawer, 0.03, 0.15, 0.5, drawerMat, -0.255, 0, 0);
  box(drawer, 0.5, 0.01, 0.48, mat('#5A3416'), 0, -0.065, 0, false);
  box(drawer, 0.5, 0.1, 0.01, drawerMat, 0, -0.02, -0.24, false);
  box(drawer, 0.5, 0.1, 0.01, drawerMat, 0, -0.02, 0.24, false);
  box(drawer, 0.01, 0.1, 0.48, drawerMat, 0.245, -0.02, 0, false);
  cylinder(drawer, 0.02, 0.02, 0.03, brass, -0.28, 0.02, 0).rotation.z = Math.PI / 2;
  const card = paperMesh('할머니의 쪽지', -0.1, -0.058, 0.05, -Math.PI / 2, '#F7EED8', 0.2, 0.14);
  drawer.add(card);
  ctx.interact(drawer, {
    prompt: () => s.drawerOpen ? null : '서랍 열기',
    use: () => {
      if (!ctx.inv.has('smallKey')) { ctx.ui.toast('잠겨 있어요.'); sound.play('click'); return; }
      s.drawerOpen = true;
      ctx.inv.remove('smallKey');
      sound.play('unlock');
      ctx.anim(slide(drawer.position, 'x', drawerClosedX - 0.34, 0.8));
    },
  });
  ctx.interact(card, {
    prompt: () => s.drawerOpen ? '쪽지 읽기' : null,
    use: () => { s.cardRead = true; ctx.ui.note('할머니가 집을 나선 그 순간,\n이 방의 시간도 함께 멈췄단다.\n\n금고는 그 순간을 기억하고 있어.'); },
  });
  const note = paperMesh('우리 강아지에게', deskX - 0.12, deskH + 0.002, deskZ - 0.25, -Math.PI / 2 + 0.15, '#FFFDF5', 0.24, 0.17);
  scene.add(note);
  B.readable(note, '쪽지 읽기', '우리 강아지, 왔구나!\n할머니는 잠깐 시장에 다녀올게.\n\n심심하면 할머니가 아끼는 책을 꺼내 보렴.\n할머니가 제일 좋아하는 옷과 같은 색이란다.\n\n— 할머니가', () => { s.noteRead = true; });
  // 스탠드
  cylinder(scene, 0.09, 0.11, 0.03, mat('#3A3A3A'), deskX + 0.15, deskH + 0.015, deskZ + 0.5);
  cylinder(scene, 0.012, 0.012, 0.4, mat('#3A3A3A'), deskX + 0.15, deskH + 0.22, deskZ + 0.5);
  cylinder(scene, 0.07, 0.15, 0.16, mat('#3F7A4E', { side: THREE.DoubleSide }), deskX + 0.15, deskH + 0.45, deskZ + 0.5).castShadow = false;
  // 초상화 (책상 위)
  const portrait = B.plate(canvasTexture(310, 400, (g, w, h) => {
    g.fillStyle = '#D9C8A0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#B8A478'; g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#C0392B';
    g.beginPath(); g.moveTo(w / 2 - 46, h * 0.45); g.lineTo(w / 2 + 46, h * 0.45); g.lineTo(w / 2 + 92, h); g.lineTo(w / 2 - 92, h); g.fill();
    g.fillStyle = '#F2D2B0'; g.fillRect(w / 2 - 12, h * 0.36, 24, 34);
    g.beginPath(); g.ellipse(w / 2, h * 0.3, 40, 50, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3A2414'; g.beginPath(); g.ellipse(w / 2, h * 0.24, 46, 36, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#2B1D14'; g.fillRect(w / 2 - 20, h * 0.29, 8, 5); g.fillRect(w / 2 + 12, h * 0.29, 8, 5);
    g.fillStyle = '#B5534A'; g.fillRect(w / 2 - 10, h * 0.35, 20, 4);
  }), 0.56, 0.74, sx1 - 0.03, 1.7, deskZ, '-x', mat('#C9963E', { metalness: 0.5 }));
  B.look(portrait, '그림 보기', '젊은 시절 할머니 그림이에요. 아끼던 옷을 입고 계시네요.');

  // 멈춘 벽시계 (남쪽 벽)
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.28, 48), new THREE.MeshStandardMaterial({ map: clockTexture(9, 15) }));
  clockFace.position.set(-5.4, 1.95, sz1 - 0.02);
  clockFace.rotation.y = Math.PI;
  scene.add(clockFace);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 12, 48), mat('#5A3416'));
  rim.position.copy(clockFace.position);
  scene.add(rim);
  B.look(clockFace, '시계 보기', '바늘이 움직이지 않아요. 시계가 멈춰 있어요.');

  // 창문 + 창턱 위 탁상시계 (잘 가는 미끼)
  const winX = -3.6;
  window_(winX, sz1 + 0.06, '-z');
  const dc = new THREE.Group();
  dc.position.set(winX + 0.35, 1.12, sz1 - 0.07);
  dc.rotation.y = Math.PI;
  scene.add(dc);
  box(dc, 0.2, 0.2, 0.08, mat('#6B3F1C'), 0, 0, 0);
  const dcFace = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), new THREE.MeshStandardMaterial({ map: clockTexture(null) }));
  dcFace.position.z = 0.041;
  dc.add(dcFace);
  const dcHand = (len, w, z) => { const g = new THREE.Group(); g.position.z = z; box(g, w, len, 0.003, mat('#1E1612'), 0, len / 2, 0, false); dc.add(g); return g; };
  const dcH = dcHand(0.035, 0.007, 0.043), dcM = dcHand(0.055, 0.005, 0.045), dcS = dcHand(0.06, 0.002, 0.047);
  let dcSec = (3 * 60 + 40) * 60;
  B.look(dc, '탁상시계 보기', '째깍째깍, 잘 가고 있어요.');

  // 금고 (서재 북서쪽 구석, 앞이 +z)
  const safeX = -6.25, safeZ = sz0 + 0.3, sW = 0.6, sH = 0.7, sD = 0.55;
  const steel = mat('#4A4A52', { metalness: 0.6, roughness: 0.45 });
  box(scene, sW, sH, 0.04, steel, safeX, sH / 2, safeZ - sD / 2 + 0.02);
  box(scene, 0.04, sH, sD, steel, safeX - sW / 2 + 0.02, sH / 2, safeZ);
  box(scene, 0.04, sH, sD, steel, safeX + sW / 2 - 0.02, sH / 2, safeZ);
  box(scene, sW, 0.04, sD, steel, safeX, sH - 0.02, safeZ);
  box(scene, sW, 0.04, sD, steel, safeX, 0.02, safeZ);
  box(scene, sW - 0.08, 0.02, sD - 0.06, mat('#2A2A30'), safeX, sH / 2, safeZ, false);
  ctx.collider(safeX - sW / 2, safeX + sW / 2, safeZ - sD / 2, safeZ + sD / 2);
  const safeDoor = new THREE.Group();
  safeDoor.position.set(safeX - sW / 2, sH / 2, safeZ + sD / 2 + 0.02);
  scene.add(safeDoor);
  box(safeDoor, sW, sH, 0.04, mat('#5E5E66', { metalness: 0.6, roughness: 0.4 }), sW / 2, 0, 0);
  cylinder(safeDoor, 0.07, 0.07, 0.03, mat('#8A8A92', { metalness: 0.8, roughness: 0.3 }), sW / 2 - 0.08, 0.08, 0.03).rotation.x = Math.PI / 2;
  const padFace = box(safeDoor, 0.16, 0.2, 0.02, mat('#1E1E22'), sW / 2 + 0.14, -0.08, 0.03);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.035), new THREE.MeshBasicMaterial({ color: '#6FD08C' }));
  screen.position.set(0, 0.07, 0.011);
  padFace.add(screen);
  const studyKey = keyMesh('#C9963E', 1.0);
  studyKey.position.set(safeX - 0.06, sH / 2 + 0.02, safeZ + 0.05);
  studyKey.name = 'studyKey';
  scene.add(studyKey);
  ctx.interact(safeDoor, {
    prompt: () => s.safeOpen ? null : '금고 열기',
    use: () => ctx.ui.keypad({
      title: '금고 비밀번호', length: 4, check: (c) => SAFE_CODES.includes(c),
      onSuccess: () => { s.safeOpen = true; screen.material.color.set('#7FE0FF'); ctx.anim(tween(safeDoor, 'rotation', 'y', -1.9, 1.6)); },
    }),
  });
  B.item(studyKey, { id: 'studyKey', name: '서재 열쇠', icon: '🔑', when: () => s.safeOpen, onTake: () => { s.studyKey = true; } });
  const studyDoor = B.door({ axis: 'x', at: -4.5, fixed: 1, material: woodDoor, opensTo: '-z', lock: { key: 'studyKey' } });

  armchair(-6.3, 5.3, Math.PI * 0.75);
  rug(-4.5, 3.6, 2.2, 1.6, '#8E3B3B');

  // ====================== 복도 (x −7~7, z −1~1) ======================
  // 가족사진 4장 (복도 남쪽 벽, 연도 순서가 섞여 있어요)
  const photos = [
    { x: -1.0, year: 1983, n: 4, cap: '1983년 봄' },
    { x: 0.5, year: 1975, n: 2, cap: '1975. 10. 27\n결혼식' },
    { x: 4.4, year: 2001, n: 7, cap: '2001년 설날' },
    { x: 5.9, year: 1979, n: 3, cap: '1979년 여름' },
  ];
  photos.forEach((p) => {
    const ph = B.plate(familyPhoto(p.n, p.cap.split('\n')[0], p.year === 1975), 0.5, 0.42, p.x, 1.6, 0.93, '-z', mat('#5A3416'));
    ph.name = 'photo' + p.year;
    B.look(ph, '사진 보기', p.cap.replace('\n', ' ') + ' 사진이에요.');
  });
  // 신발장, 전화 탁자
  box(scene, 1.0, 0.9, 0.35, mat('#9A7A58'), -6.2, 0.45, 0.8);
  ctx.collider(-6.7, -5.7, 0.62, 1);
  box(scene, 0.8, 0.75, 0.35, mat('#7A4A1E'), 1.2, 0.375, -0.8);
  ctx.collider(0.8, 1.6, -1, -0.62);
  const phone = box(scene, 0.22, 0.08, 0.18, mat('#E8E2D0'), 1.1, 0.79, -0.8);
  B.look(phone, '전화기 보기', '수화기를 들어 봤지만 아무 소리도 안 나요.');
  // 현관문
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.6), new THREE.MeshBasicMaterial({ color: '#FFF4DC' }));
  outside.position.set(X0 - 0.6, 1.2, 0);
  outside.rotation.y = Math.PI / 2;
  scene.add(outside);
  const frontDoor = B.door({ axis: 'z', at: 0, fixed: X0, material: mat('#4A3020'), opensTo: '-x', prompt: '현관문 열기', lock: { key: 'frontKey' }, onOpen: () => setTimeout(ctx.finish, 1300) });
  frontDoor.hinge.name = 'frontDoor';
  B.sign('현관', X0 + 0.07, 2.3, 0, '+x');

  // ====================== 거실 (x −2~7, z 1~6) ======================
  rug(3.5, 3.6, 3, 2, '#2F5D8A');
  const sofa = new THREE.Group(); sofa.position.set(3.2, 0, 3.6); sofa.rotation.y = -Math.PI / 2; scene.add(sofa);
  const fabric = mat('#8A6A4A');
  box(sofa, 2.0, 0.42, 0.85, fabric, 0, 0.21, 0); box(sofa, 2.0, 0.5, 0.18, fabric, 0, 0.62, -0.34);
  box(sofa, 0.16, 0.3, 0.85, fabric, -1.0, 0.5, 0); box(sofa, 0.16, 0.3, 0.85, fabric, 1.0, 0.5, 0);
  ctx.collider(2.75, 3.65, 2.5, 4.7);
  box(scene, 0.5, 0.5, 1.6, mat('#5A3416'), 6.65, 0.25, 3.6);
  box(scene, 0.08, 0.6, 1.1, mat('#1A1A1E'), 6.6, 0.85, 3.6);
  ctx.collider(6.4, 7, 2.8, 4.4);
  box(scene, 0.9, 0.42, 0.6, mat('#7A4A1E'), 5.0, 0.21, 3.6);
  ctx.collider(4.55, 5.45, 3.3, 3.9);
  window_(4.5, sz1 + 0.06, '-z');

  // 장식장 (남쪽 벽, 유리문, 비밀번호 2347)
  const cab = B.cabinet({ x: 0.6, z: sz1 - 0.24, w: 1.2, h: 1.8, d: 0.45, face: '-z', material: mat('#5A3416'), glass: true, shelves: [0.6, 1.2], lock: { code: ['2347'], title: '장식장 비밀번호' }, onOpen: () => { s.cabinet = true; } });
  cab.door.name = 'cabinetDoor';
  [-0.35, 0, 0.35].forEach((x, i) => { const c = cylinder(cab.inside, 0.05, 0.04, 0.08, mat(['#E8E8E0', '#9EC3D9', '#F2D68A'][i]), x, 1.25, 0); c.castShadow = false; });
  const kitchenKey = keyMesh('#8A8A92', 1.0);
  kitchenKey.position.set(0.1, 0.63, 0.05);
  kitchenKey.name = 'kitchenKey';
  cab.inside.add(kitchenKey);
  B.item(kitchenKey, { id: 'kitchenKey', name: '부엌 열쇠', icon: '🔑', when: () => cab.isOpen, onTake: () => { s.kitchenKey = true; } });
  const sticky = B.plate(canvasTexture(200, 200, (g, w, h) => {
    g.fillStyle = '#F7E36A'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2B1D14'; g.font = "28px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    ['우리 가족이', '늘어난', '순서대로'].forEach((l, i) => g.fillText(l, w / 2, 70 + i * 40));
  }), 0.16, 0.16, 1.4, 1.45, sz1 - 0.02, '-z');
  B.readable(sticky, '메모 읽기', '(장식장 옆 메모)\n\n우리 가족이 늘어난 순서대로');

  // 피아노 (서쪽 벽, 거실 쪽) + 의자 속 안방 열쇠
  const pX = -2 + 0.06, pZ = 4.6;
  box(scene, 0.55, 1.2, 1.4, mat('#2A1A12', { roughness: 0.4 }), pX + 0.275, 0.6, pZ);
  box(scene, 0.25, 0.06, 1.3, mat('#1A100A'), pX + 0.65, 0.72, pZ);
  ctx.collider(pX, pX + 0.8, pZ - 0.7, pZ + 0.7);
  const notesName = ['도', '레', '미', '파', '솔'];
  const pianoKeys = notesName.map((n, i) => {
    const k = new THREE.Group();
    k.position.set(pX + 0.65, 0.77, pZ + 0.4 - i * 0.2);   // 피아노 앞에 서면 왼쪽부터 도레미파솔
    k.name = 'key-' + n;
    scene.add(k);
    box(k, 0.22, 0.04, 0.18, mat('#F4F1E6', { roughness: 0.3 }), 0, 0, 0);
    const lab = labelPlane(n, 0.12, 0.12, { bg: '#F4F1E6', size: 120 });
    lab.rotation.x = -Math.PI / 2; lab.rotation.z = Math.PI / 2;
    lab.position.y = 0.021;
    k.add(lab);
    hitBox(k, 0.24, 0.1, 0.19);
    return { obj: k, id: n, label: n + ' 누르기', sound: n, onPress: () => { ctx.anim(tween(k, 'position', 'y', 0.75, 1)); setTimeout(() => ctx.anim(tween(k, 'position', 'y', 0.77, 1)), 150); } };
  });
  B.look(box(scene, 0.02, 0.3, 0.5, mat('#F4F1E6'), pX + 0.56, 1.0, pZ), '악보 받침 보기', '악보가 없어요.');
  const bench = new THREE.Group();
  bench.position.set(pX + 1.1, 0, pZ);
  scene.add(bench);
  box(bench, 0.4, 0.45, 0.8, mat('#2A1A12'), 0, 0.225, 0);
  const benchLid = new THREE.Group();
  benchLid.position.set(-0.2, 0.47, 0);
  bench.add(benchLid);
  box(benchLid, 0.42, 0.04, 0.82, mat('#3A2A1C'), 0.21, 0, 0);
  ctx.collider(pX + 0.9, pX + 1.3, pZ - 0.4, pZ + 0.4);
  const bedKey = keyMesh('#C9963E', 1.0);
  bedKey.position.set(pX + 1.1, 0.48, pZ);
  bedKey.visible = false;
  bedKey.name = 'bedKey';
  scene.add(bedKey);
  B.sequence({
    buttons: pianoKeys,
    answer: ['미', '레', '도', '레', '미', '미', '미'],
    onSolve: () => {
      s.piano = true;
      sound.play('unlock');
      ctx.anim(tween(benchLid, 'rotation', 'z', 1.6, 2));
      bedKey.visible = true;
      ctx.ui.toast('딸깍! 피아노 의자 뚜껑이 열렸어요.');
    },
  });
  ctx.interact(bench, { prompt: () => s.piano ? null : '의자 열기', use: () => ctx.ui.toast('뚜껑이 꽉 닫혀 있어요.') });
  B.item(bedKey, { id: 'bedKey', name: '안방 열쇠', icon: '🔑', onTake: () => { s.bedKey = true; } });
  cylinder(scene, 0.2, 0.16, 0.4, mat('#B5651D'), 6.5, 0.2, 5.5);
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat('#4E8A4A'));
  leaves.position.set(6.5, 0.8, 5.5);
  scene.add(leaves);
  ctx.collider(6.25, 6.75, 5.25, 5.75);

  // ====================== 부엌 (x −7~0, z −6~−1) ======================
  const kitchenDoor = B.door({ axis: 'x', at: -3.5, fixed: -1, material: woodDoor, opensTo: '-z', lock: { key: 'kitchenKey' } });
  box(scene, 0.8, 1.8, 0.7, mat('#E8E8E2', { roughness: 0.35 }), -6.45, 0.9, -5.55);
  ctx.collider(-6.85, -6.05, -5.94, -5.2);
  const recipe = B.plate(canvasTexture(220, 300, (g, w, h) => {
    g.fillStyle = '#FFFDF5'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#C0392B'; g.beginPath(); g.arc(w / 2, 14, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2B1D14'; g.textAlign = 'center';
    g.font = "bold 28px 'Gowun Dodum', sans-serif"; g.fillText('할머니표 식혜', w / 2, 60);
    g.font = "24px 'Gowun Dodum', sans-serif";
    ['엿기름 4컵', '설탕 2컵', '물 9컵', '생강 1쪽'].forEach((l, i) => g.fillText(l, w / 2, 110 + i * 42));
  }), 0.22, 0.3, -6.45, 1.25, -5.19, '+z');
  recipe.name = 'recipe';
  B.readable(recipe, '레시피 읽기', '할머니표 식혜\n\n엿기름 4컵\n설탕 2컵\n물 9컵\n생강 1쪽');
  box(scene, 4.0, 0.9, 0.6, mat('#C8BCA8'), -3.55, 0.45, -5.65);
  box(scene, 4.0, 0.04, 0.62, mat('#8A8478'), -3.55, 0.92, -5.65);
  ctx.collider(-5.55, -1.55, -5.94, -5.35);
  [-2.2, -1.9].forEach((x) => { const b = cylinder(scene, 0.1, 0.1, 0.02, mat('#2A2A2A'), x, 0.95, -5.7); b.castShadow = false; });
  box(scene, 0.5, 0.05, 0.4, mat('#9AA4A8', { metalness: 0.6 }), -4.6, 0.93, -5.65);
  // 찬장 (조리대 위, 옆에 숫자 바퀴 자물쇠)
  const cup = B.cabinet({ x: -3.6, y: 1.35, z: -5.94 + 0.18, w: 1.1, h: 0.7, d: 0.35, face: '+z', material: mat('#D8C8A8'), shelves: [0.35], lock: { when: () => false, lockedText: '옆에 달린 자물쇠로 잠겨 있어요.' }, collide: false, onOpen: () => { s.cupboard = true; } });
  const sheet = labelPlane('할머니의 노래\n\n미 레 도 레\n미 미 미', 0.3, 0.3, { bg: '#FFFDF5', size: 40 });
  sheet.position.set(0, 0.17, 0);
  sheet.name = 'sheet';
  cup.inside.add(sheet);
  ctx.interact(sheet, { prompt: () => cup.isOpen ? '악보 읽기' : null, use: () => { s.sheetRead = true; ctx.ui.note('할머니의 노래\n\n미 레 도 레 미 미 미'); } });
  const lockPlate = new THREE.Group();
  lockPlate.position.set(-2.7, 1.75, -5.94 + 0.02);
  lockPlate.name = 'cupLock';
  scene.add(lockPlate);
  box(lockPlate, 0.44, 0.24, 0.02, mat('#6E6A60', { metalness: 0.5 }), 0, 0, 0, false);
  B.wheels({ parent: lockPlate, z: 0.03, y: -0.02, n: 4, answer: '2914', labels: ['설탕', '물', '생강', '엿기름'], onSolve: () => { ctx.ui.toast('딸깍! 찬장이 열렸어요.'); cup.open(); } });
  // 식탁
  box(scene, 1.6, 0.06, 0.9, mat('#9A6A40'), -3.5, 0.74, -3.3);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.06, 0.72, 0.06, mat('#7A4A1E'), -3.5 + a * 0.72, 0.36, -3.3 + b * 0.38));
  ctx.collider(-4.3, -2.7, -3.75, -2.85);
  [[-4.0, -2.5], [-3.0, -2.5], [-4.0, -4.1], [-3.0, -4.1]].forEach(([x, z]) => { box(scene, 0.4, 0.04, 0.4, wood, x, 0.45, z); box(scene, 0.4, 0.5, 0.04, wood, x, 0.7, z + (z > -3.3 ? 0.18 : -0.18)); });
  // 달력 (미끼)
  const cal = B.plate(canvasTexture(240, 300, (g, w, h) => {
    g.fillStyle = '#FFFDF5'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#C0392B'; g.fillRect(0, 0, w, 50);
    g.fillStyle = '#FFF'; g.font = "bold 30px 'Gowun Dodum', sans-serif"; g.textAlign = 'center'; g.fillText('3월', w / 2, 36);
    g.fillStyle = '#2B1D14'; g.font = '20px Georgia, serif';
    for (let d = 1; d <= 31; d++) { const c = (d - 1) % 7, r = Math.floor((d - 1) / 7); g.fillText(String(d), 22 + c * 33, 85 + r * 40); }
    g.strokeStyle = '#C0392B'; g.lineWidth = 3;
    [3, 8, 13, 18, 23, 28].forEach((d) => { const c = (d - 1) % 7, r = Math.floor((d - 1) / 7); g.beginPath(); g.arc(22 + c * 33, 78 + r * 40, 15, 0, Math.PI * 2); g.stroke(); });
    g.fillStyle = '#C0392B'; g.font = "18px 'Gowun Dodum', sans-serif"; g.fillText('○ = 장날', w / 2, h - 12);
  }), 0.4, 0.5, X0 + 0.07, 1.6, -3.0, '+x');
  B.look(cal, '달력 보기', '3월 달력이에요. 동그라미 친 날은 장날이래요.');

  // ====================== 안방 (x 0~7, z −6~−1) ======================
  const bedDoor = B.door({ axis: 'x', at: 3.5, fixed: -1, material: woodDoor, opensTo: '-z', lock: { key: 'bedKey' } });
  box(scene, 1.7, 0.45, 2.1, mat('#6B3F1C'), 3.5, 0.225, -4.85);
  box(scene, 1.6, 0.18, 2.0, mat('#F0EAD8'), 3.5, 0.54, -4.85);
  box(scene, 1.62, 0.08, 1.2, mat('#C07A8A'), 3.5, 0.66, -4.4);
  box(scene, 1.7, 1.0, 0.08, mat('#6B3F1C'), 3.5, 0.5, -5.9);
  ctx.collider(2.65, 4.35, -5.94, -3.8);
  // 화장대 (서쪽 벽) + 쪽지
  box(scene, 0.45, 0.75, 1.0, mat('#9A6A40'), 0.3, 0.375, -4.0);
  ctx.collider(0.06, 0.55, -4.5, -3.5);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({ color: '#C8D8E0', metalness: 0.9, roughness: 0.08 }));
  mirror.position.set(0.08, 1.35, -4.0);
  mirror.rotation.y = Math.PI / 2;
  scene.add(mirror);
  const vNote = paperMesh('쪽지', 0.35, 0.752, -3.75, -Math.PI / 2 + 0.3, '#FFFDF5');
  vNote.name = 'vanityNote';
  scene.add(vNote);
  B.readable(vNote, '쪽지 읽기', '옷장 비밀번호는\n우리가 부부가 된 날이란다.');
  B.look(mirror, '거울 보기', '거울에 내 얼굴이 비쳐요.');
  // 옷장 (동쪽 벽, 비밀번호 1027)
  const wd = B.cabinet({ x: X1 - 0.06 - 0.3, z: -3.0, w: 1.4, h: 2.0, d: 0.6, face: '-x', material: mat('#8A5A32'), shelves: [1.6], lock: { code: ['1027'], title: '옷장 비밀번호' }, onOpen: () => { s.wardrobe = true; } });
  wd.door.name = 'wardrobeDoor';
  box(wd.inside, 0.5, 1.1, 0.06, mat('#C0392B'), -0.3, 0.95, -0.05, false);
  box(wd.inside, 0.5, 1.0, 0.06, mat('#3A5A8A'), 0.3, 1.0, -0.05, false);
  const frontKey = keyMesh('#8A6A3A', 1.3);
  frontKey.position.set(0, 1.62, 0.1);
  frontKey.name = 'frontKey';
  wd.inside.add(frontKey);
  B.item(frontKey, { id: 'frontKey', name: '현관 열쇠', icon: '🔑', when: () => wd.isOpen, onTake: () => { s.frontKey = true; } });
  box(scene, 1.0, 0.9, 0.45, mat('#9A6A40'), 6.0, 0.45, -5.7);
  ctx.collider(5.5, 6.5, -5.94, -5.45);
  rug(3.5, -2.6, 2.2, 1.2, '#7A8A5A');

  ctx.setGoal('할머니 댁에 혼자 남았어요. 현관문 열쇠를 찾아 나가요.');

  return {
    update(dt) {
      dcSec += dt;
      dcS.rotation.z = -(dcSec % 60) / 60 * Math.PI * 2;
      dcM.rotation.z = -((dcSec / 60) % 60) / 60 * Math.PI * 2;
      dcH.rotation.z = -((dcSec / 3600) % 12) / 12 * Math.PI * 2;
    },
    hint() {
      if (!s.noteRead) return '서재 책상 위에 할머니가 남긴 쪽지가 있어요.';
      if (!s.bookPulled) return '할머니가 좋아하는 옷 색깔은 책상 위 그림에서 알 수 있어요. 그 색의 책을 책장에서 찾아요.';
      if (!s.smallKey) return '책장 칸에 떨어진 작은 열쇠를 주워요.';
      if (!s.drawerOpen) return '작은 열쇠는 서재 책상 서랍에 맞아요.';
      if (!s.cardRead) return '열린 서랍 안에 쪽지가 있어요.';
      if (!s.safeOpen) return '서재에서 멈춰 있는 시계를 찾아요. 그 시각을 시 두 자리, 분 두 자리로 금고에 눌러요.';
      if (!s.studyKey) return '열린 금고 안의 열쇠를 챙겨요.';
      if (!studyDoor.isOpen) return '금고에서 나온 열쇠로 서재 문을 열어요.';
      if (!s.cabinet) return '복도 가족사진 4장을 연도 순서대로 놓고, 사진마다 사람 수를 세어 거실 장식장에 눌러요.';
      if (!s.kitchenKey) return '장식장 안의 열쇠를 챙겨요.';
      if (!kitchenDoor.isOpen) return '장식장에서 나온 열쇠는 부엌 문 열쇠예요.';
      if (!s.cupboard) return '냉장고 레시피의 숫자를, 찬장 자물쇠 위에 적힌 재료 순서대로 맞춰요.';
      if (!s.sheetRead) return '열린 찬장 안의 악보를 읽어요.';
      if (!s.piano) return '거실 피아노로 악보의 음 7개를 순서대로 눌러요. 피아노 앞에 서면 왼쪽부터 도·레·미·파·솔이에요.';
      if (!s.bedKey) return '피아노 의자 안의 열쇠를 챙겨요.';
      if (!bedDoor.isOpen) return '피아노 의자에서 나온 열쇠는 안방 문 열쇠예요.';
      if (!s.wardrobe) return '화장대 쪽지와 복도 결혼식 사진의 날짜를 합쳐 봐요. 월 두 자리, 일 두 자리로 옷장에 눌러요.';
      if (!s.frontKey) return '옷장 안의 열쇠를 챙겨요.';
      return '복도 서쪽 끝 현관문을 열어요.';
    },
  };

  // ---------- 이 테마에서 쓰는 모양 ----------
  // 창문: zWall은 벽 가운데 줄, 창은 방 안쪽 면에 붙어요
  function window_(x, zWall, face) {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), new THREE.MeshBasicMaterial({ map: canvasTexture(260, 220, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#9CC9E8'); gr.addColorStop(1, '#F6E3B4');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#7BAA6A';
      g.beginPath(); g.ellipse(60, h, 90, 60, 0, Math.PI, 0); g.fill();
      g.beginPath(); g.ellipse(210, h, 110, 45, 0, Math.PI, 0); g.fill();
    }) }));
    const zz = zWall - 0.07;
    sky.position.set(x, 1.55, zz);
    sky.rotation.y = B.FACE[face];
    scene.add(sky);
    const winMat = mat('#F4ECDA');
    box(scene, 1.42, 0.06, 0.08, winMat, x, 2.13, zz - 0.02);
    box(scene, 1.42, 0.08, 0.14, winMat, x, 0.97, zz - 0.05);
    box(scene, 0.06, 1.2, 0.08, winMat, x - 0.68, 1.55, zz - 0.02);
    box(scene, 0.06, 1.2, 0.08, winMat, x + 0.68, 1.55, zz - 0.02);
    box(scene, 0.03, 1.1, 0.04, winMat, x, 1.55, zz - 0.01);
    box(scene, 1.3, 0.03, 0.04, winMat, x, 1.55, zz - 0.01);
    B.look(sky, '창밖 보기', '창문은 열리지 않아요.');
  }
  function armchair(x, z, ry) {
    const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; scene.add(a);
    const f = mat('#3F7A4E');
    box(a, 0.8, 0.4, 0.75, f, 0, 0.25, 0); box(a, 0.8, 0.6, 0.15, f, 0, 0.7, -0.32);
    box(a, 0.14, 0.3, 0.75, f, -0.4, 0.55, 0); box(a, 0.14, 0.3, 0.75, f, 0.4, 0.55, 0);
    ctx.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5);
  }
  function rug(x, z, w, d, color) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(0xffffff, { map: canvasTexture(480, 320, (g, cw, ch) => {
      g.fillStyle = color; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = '#E8C25A'; g.lineWidth = 8; g.strokeRect(20, 20, cw - 40, ch - 40);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 6; g.strokeRect(44, 44, cw - 88, ch - 88);
    }) }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.005, z);
    r.receiveShadow = true;
    scene.add(r);
  }
}

// 가족사진: n명이 나란히 서 있어요. 결혼사진은 신랑·신부.
function familyPhoto(n, caption, wedding) {
  return canvasTexture(300, 252, (g, w, h) => {
    g.fillStyle = '#EFE3C8'; g.fillRect(0, 0, w, h);
    g.fillStyle = wedding ? '#B8C8D8' : '#A8C49A'; g.fillRect(12, 12, w - 24, h - 64);
    const gap = (w - 40) / n;
    for (let i = 0; i < n; i++) {
      const cx = 20 + gap * (i + 0.5);
      const small = !wedding && i >= 2;
      const top = small ? 110 : 70;
      g.fillStyle = '#F2D2B0';
      g.beginPath(); g.arc(cx, top, small ? 11 : 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = wedding ? (i === 0 ? '#2B2B30' : '#FAFAF4') : ['#C0392B', '#2F5D8A', '#3F7A4E', '#D9A441', '#6B4A8A', '#E07A5F', '#4A4A6A'][i % 7];
      g.fillRect(cx - (small ? 11 : 16), top + (small ? 12 : 16), small ? 22 : 32, small ? 50 : 90);
    }
    g.fillStyle = '#2B1D14'; g.font = "24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    g.fillText(caption, w / 2, h - 20);
  });
}

function clockTexture(hour, minute) {
  return canvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#FFFBEF'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2B1D14'; g.strokeStyle = '#2B1D14';
    g.font = 'bold 52px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), cx + Math.sin(a) * 190, cy - Math.cos(a) * 190); }
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 232 : 222;
      g.lineWidth = i % 5 ? 3 : 6;
      g.beginPath(); g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); g.lineTo(cx + Math.sin(a) * 244, cy - Math.cos(a) * 244); g.stroke();
    }
    if (hour == null) return;
    const hand = (a, len, width) => { g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); g.stroke(); };
    hand(((hour % 12) + minute / 60) / 12 * Math.PI * 2, 120, 16);
    hand(minute / 60 * Math.PI * 2, 180, 9);
    g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fill();
  });
}
