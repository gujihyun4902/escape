// 난이도 하 — 할머니의 서재
// 퍼즐 순서: 쪽지 읽기 → 빨간 책 꺼내기 → 작은 열쇠로 서랍 열기 → 카드 읽기
//            → 벽시계가 멈춘 시각(0915)으로 금고 열기 → 큰 열쇠로 문 열기
import { canvasTexture, mat, box, cylinder, tween } from '../kit.js';

const W = 6, D = 5, H = 2.8;                 // 방 크기 (x, z, 높이)
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const CODES = ['0915', '2115'];              // 9시 15분 (밤 9시 15분도 정답)

export default {
  id: 'study',
  level: '하',
  name: '할머니의 서재',
  desc: '밝고 아늑한 서재 · 퍼즐 4개 · 10~15분',
  ready: true,
  goal: '서재에서 나가기',
  ambient: 'study',
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: 0, z: 1.2, yaw: 0 },
  build,
};

function build(ctx) {
  const { THREE, scene } = ctx;
  const s = { noteRead: false, bookPulled: false, smallKey: false, drawerOpen: false, cardRead: false, safeOpen: false, doorKey: false, doorOpen: false };

  scene.background = new THREE.Color('#1A120C');

  // ---------- 빛 ----------
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6b4a30, 0.9));
  const ceiling = new THREE.PointLight(0xffdcae, 22, 0, 2);
  ceiling.position.set(0, 2.45, 0.2);
  ceiling.castShadow = true;
  ceiling.shadow.mapSize.set(1024, 1024);
  ceiling.shadow.bias = -0.002;
  scene.add(ceiling);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.2);
  sun.position.set(2.5, 4, 6);
  scene.add(sun);

  // ---------- 바닥·벽·천장 ----------
  const floorTex = canvasTexture(512, 512, (g, w, h) => {
    const cols = ['#8A5A32', '#94643A', '#7E5230', '#9A6A40'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4];
      g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(0, i * 64, w, 2);
      g.fillRect(((i * 197) % 400) + 40, i * 64, 2, 64);
    }
  }, [3, 3]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat('#F4ECDA'));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  scene.add(ceil);

  const paperTex = (rx) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#EADBB8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#D9C79C';
    for (let x = 0; x < w; x += 64) g.fillRect(x + 24, 0, 16, h);
    g.fillStyle = '#C7A86A';
    for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.beginPath(); g.arc(x + 32, y + 32, 3, 0, Math.PI * 2); g.fill(); }
  }, [rx, 3]);
  const wallMat = (len) => mat(0xffffff, { map: paperTex(len / 0.9) });
  const wall = (w, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat(w));
    m.position.set(x, H / 2, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  wall(D, X0, 0, Math.PI / 2);     // 서쪽 (책장)
  wall(D, X1, 0, -Math.PI / 2);    // 동쪽 (책상)
  wall(W, 0, Z1, Math.PI);         // 남쪽 (창문, 시계)
  // 북쪽 벽은 문 자리를 비워 두고 세 조각으로
  const doorW = 1.0, doorH = 2.1;
  const northMat = wallMat(W / 2);
  const north = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), northMat);
    m.position.set(x, y, Z0);
    m.receiveShadow = true;
    scene.add(m);
  };
  const side = (W - doorW) / 2;
  north(side, H, X0 + side / 2, H / 2);
  north(side, H, X1 - side / 2, H / 2);
  north(doorW, H - doorH, 0, doorH + (H - doorH) / 2);

  // 걸레받이
  const wood = mat('#6B3F1C');
  box(scene, 0.03, 0.12, D, wood, X0 + 0.015, 0.06, 0, false);
  box(scene, 0.03, 0.12, D, wood, X1 - 0.015, 0.06, 0, false);
  box(scene, W, 0.12, 0.03, wood, 0, 0.06, Z1 - 0.015, false);
  box(scene, side, 0.12, 0.03, wood, X0 + side / 2, 0.06, Z0 + 0.015, false);
  box(scene, side, 0.12, 0.03, wood, X1 - side / 2, 0.06, Z0 + 0.015, false);

  // ---------- 문 (북쪽) ----------
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.6), new THREE.MeshBasicMaterial({ color: '#FFF4DC' }));
  outside.position.set(0, 1.2, Z0 - 0.6);
  scene.add(outside);
  const frameMat = mat('#4A2A12');
  box(scene, 0.08, doorH + 0.08, 0.12, frameMat, -doorW / 2 - 0.04, doorH / 2, Z0);
  box(scene, 0.08, doorH + 0.08, 0.12, frameMat, doorW / 2 + 0.04, doorH / 2, Z0);
  box(scene, doorW + 0.16, 0.08, 0.12, frameMat, 0, doorH + 0.04, Z0);
  const hinge = new THREE.Group();
  hinge.position.set(-doorW / 2, 0, Z0 + 0.03);
  scene.add(hinge);
  const doorTex = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#7A4A1E'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5A3416'; g.lineWidth = 10;
    g.strokeRect(36, 40, w - 72, h * 0.36);
    g.strokeRect(36, h * 0.5, w - 72, h * 0.42);
  });
  const doorPanel = box(hinge, doorW, doorH, 0.05, mat(0xffffff, { map: doorTex }), doorW / 2, doorH / 2, 0);
  cylinder(hinge, 0.035, 0.035, 0.06, mat('#D9A441', { metalness: 0.8, roughness: 0.3 }), doorW - 0.1, 1.0, 0.05).rotation.x = Math.PI / 2;
  box(hinge, 0.05, 0.09, 0.012, mat('#3A2A12'), doorW - 0.1, 0.88, 0.03);   // 열쇠 구멍
  ctx.interact(hinge, {
    prompt: () => s.doorOpen ? null : s.doorKey ? '큰 열쇠로 문 열기' : '문 살펴보기',
    use: () => {
      if (!s.doorKey) { ctx.ui.toast('잠겨 있어요. 큰 열쇠 구멍이 있네요.'); return; }
      s.doorOpen = true;
      ctx.inv.remove('doorKey');
      ctx.sound.play('unlock');
      setTimeout(() => ctx.sound.play('door'), 300);
      ctx.anim(tween(hinge, 'rotation', 'y', 1.6, 1.4));
      setTimeout(ctx.finish, 1300);
    },
  });

  // ---------- 책장 (서쪽) ----------
  const shelf = new THREE.Group();
  shelf.position.set(X0, 0, -0.6);
  scene.add(shelf);
  const shelfMat = mat('#5A3416');
  const SW = 1.6, SD = 0.4, SH = 2.0;
  box(shelf, 0.02, SH, SW, shelfMat, 0.01, SH / 2, 0);
  box(shelf, SD, SH, 0.04, shelfMat, SD / 2, SH / 2, -SW / 2 + 0.02);
  box(shelf, SD, SH, 0.04, shelfMat, SD / 2, SH / 2, SW / 2 - 0.02);
  const levels = [0.08, 0.5, 0.95, 1.4, 1.98];
  levels.forEach((y) => box(shelf, SD, 0.04, SW, shelfMat, SD / 2, y, 0));
  const bookCols = ['#2F5D8A', '#3F7A4E', '#D9A441', '#6B4A8A', '#8A6A4A', '#2E6E6E', '#C9B48E', '#4A4A6A'];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let redBook = null;
  [0.1, 0.52, 0.97, 1.42].forEach((y, li) => {
    let z = -SW / 2 + 0.07;
    while (z < SW / 2 - 0.12) {
      const t = 0.035 + rnd() * 0.035;
      const h = 0.24 + rnd() * 0.14;
      if (rnd() < 0.08) { z += 0.06; continue; }
      const isRed = li === 3 && !redBook && z > 0.1;
      const b = box(shelf, 0.24, isRed ? 0.36 : h, t, mat(isRed ? '#C0392B' : bookCols[Math.floor(rnd() * bookCols.length)]), 0.2, y + 0.02 + (isRed ? 0.36 : h) / 2, z + t / 2);
      if (isRed) redBook = b;
      z += t + 0.004;
    }
  });
  // 빨간 책에 금박 띠
  box(redBook, 0.245, 0.02, redBook.geometry.parameters.depth + 0.002, mat('#E8C25A', { metalness: 0.6, roughness: 0.4 }), 0, 0.12, 0, false);
  ctx.collider(X0, X0 + SD, -0.6 - SW / 2, -0.6 + SW / 2);

  const brass = mat('#D9A441', { metalness: 0.85, roughness: 0.3 });
  const smallKey = makeKey(THREE, brass, 0.6);
  smallKey.position.set(X0 + 0.36, 1.44, redBook.position.z - 0.6 - 0.09);
  smallKey.visible = false;
  scene.add(smallKey);

  ctx.interact(redBook, {
    prompt: () => s.bookPulled ? null : '빨간 책 꺼내기',
    use: () => {
      s.bookPulled = true;
      ctx.sound.play('click');
      ctx.anim(slide(redBook.position, 'x', 0.36, 0.6));
      setTimeout(() => { smallKey.visible = true; ctx.ui.toast('책 뒤에서 작은 열쇠가 떨어졌어요!'); }, 450);
    },
  });
  ctx.interact(smallKey, {
    prompt: () => smallKey.visible ? '작은 열쇠 줍기' : null,
    use: () => { smallKey.visible = false; s.smallKey = true; ctx.inv.add({ id: 'smallKey', icon: '🗝️', name: '작은 열쇠' }); },
  });

  // ---------- 책상 (동쪽) ----------
  const deskZ = 0.3, deskW = 1.4, deskD = 0.7, deskH = 0.76;
  const deskX = X1 - deskD / 2;
  const deskMat = mat('#7A4A1E');
  box(scene, deskD, 0.05, deskW, deskMat, deskX, deskH - 0.025, deskZ);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.06, deskH - 0.05, 0.06, deskMat, deskX + a * (deskD / 2 - 0.05), (deskH - 0.05) / 2, deskZ + b * (deskW / 2 - 0.05)));
  // 서랍 칸 (양옆과 뒤판)
  box(scene, deskD - 0.06, 0.16, 0.02, deskMat, deskX + 0.03, deskH - 0.13, deskZ - 0.27);
  box(scene, deskD - 0.06, 0.16, 0.02, deskMat, deskX + 0.03, deskH - 0.13, deskZ + 0.27);
  box(scene, deskD - 0.06, 0.02, 0.56, deskMat, deskX + 0.03, deskH - 0.215, deskZ);
  ctx.collider(X1 - deskD, X1, deskZ - deskW / 2, deskZ + deskW / 2);

  const drawer = new THREE.Group();
  const drawerClosedX = X1 - deskD + 0.27;
  drawer.position.set(drawerClosedX, deskH - 0.13, deskZ);
  scene.add(drawer);
  const drawerMat = mat('#6B3F1C');
  box(drawer, 0.03, 0.15, 0.5, drawerMat, -0.255, 0, 0);
  box(drawer, 0.5, 0.01, 0.48, mat('#5A3416'), 0, -0.065, 0, false);
  box(drawer, 0.5, 0.1, 0.01, drawerMat, 0, -0.02, -0.24, false);
  box(drawer, 0.5, 0.1, 0.01, drawerMat, 0, -0.02, 0.24, false);
  box(drawer, 0.01, 0.1, 0.48, drawerMat, 0.245, -0.02, 0, false);
  cylinder(drawer, 0.02, 0.02, 0.03, brass, -0.28, 0.02, 0).rotation.z = Math.PI / 2;
  box(drawer, 0.01, 0.04, 0.025, mat('#2A1A0A'), -0.272, -0.03, 0, false);   // 열쇠 구멍
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), new THREE.MeshStandardMaterial({ map: textCard('금고 비밀번호는\n벽시계가 멈춘 시각', '#F7EED8') }));
  card.rotation.x = -Math.PI / 2;
  card.rotation.z = -Math.PI / 2;
  card.position.set(-0.1, -0.058, 0.05);
  drawer.add(card);

  ctx.interact(drawer, {
    prompt: () => s.drawerOpen ? null : s.smallKey ? '작은 열쇠로 서랍 열기' : '서랍 열기',
    use: () => {
      if (!s.smallKey) { ctx.ui.toast('서랍이 잠겨 있어요. 작은 열쇠 구멍이 보여요.'); return; }
      s.drawerOpen = true;
      ctx.inv.remove('smallKey');
      ctx.sound.play('unlock');
      ctx.anim(slide(drawer.position, 'x', drawerClosedX - 0.34, 0.8));
    },
  });
  ctx.interact(card, {
    prompt: () => s.drawerOpen ? '카드 읽기' : null,
    use: () => { s.cardRead = true; ctx.ui.note('금고 비밀번호는\n벽시계가 멈춘 시각이란다.\n\n시 두 자리, 분 두 자리로 누르렴.'); },
  });

  // 책상 위: 쪽지, 스탠드, 사진
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.17), new THREE.MeshStandardMaterial({ map: textCard('우리 강아지에게', '#FFFDF5') }));
  note.rotation.x = -Math.PI / 2;
  note.rotation.z = -Math.PI / 2 + 0.15;
  note.position.set(deskX - 0.12, deskH + 0.002, deskZ - 0.25);
  note.receiveShadow = true;
  scene.add(note);
  ctx.interact(note, {
    prompt: () => '쪽지 읽기',
    use: () => {
      s.noteRead = true;
      ctx.ui.note('우리 강아지, 왔구나!\n할머니는 잠깐 시장에 다녀올게.\n\n심심하면 할머니가 제일 아끼는\n빨간 책을 꺼내 보렴.\n\n— 할머니가');
    },
  });

  cylinder(scene, 0.09, 0.11, 0.03, mat('#3A3A3A'), deskX + 0.15, deskH + 0.015, deskZ + 0.5);
  cylinder(scene, 0.012, 0.012, 0.4, mat('#3A3A3A'), deskX + 0.15, deskH + 0.22, deskZ + 0.5);
  const shade = cylinder(scene, 0.07, 0.15, 0.16, mat('#3F7A4E', { side: THREE.DoubleSide }), deskX + 0.15, deskH + 0.45, deskZ + 0.5);
  shade.castShadow = false;
  const lamp = new THREE.PointLight(0xffc880, 3, 3, 2);
  lamp.position.set(deskX + 0.12, deskH + 0.36, deskZ + 0.5);
  scene.add(lamp);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.18), new THREE.MeshStandardMaterial({ map: canvasTexture(140, 180, (g, w, h) => {
    g.fillStyle = '#C9963E'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9EC3D9'; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#6B8A4E'; g.fillRect(12, h * 0.6, w - 24, h * 0.4 - 12);
    g.fillStyle = '#F2D2B0'; g.beginPath(); g.arc(w / 2, h * 0.42, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#C0392B'; g.fillRect(w / 2 - 22, h * 0.52, 44, 50);
  }) }));
  photo.position.set(deskX + 0.25, deskH + 0.1, deskZ - 0.45);
  photo.rotation.y = -Math.PI / 2 + 0.3;
  scene.add(photo);

  // 의자
  const chairMat = mat('#5A3416');
  const chair = new THREE.Group();
  chair.position.set(X1 - deskD - 0.35, 0, deskZ + 0.75);
  scene.add(chair);
  box(chair, 0.45, 0.05, 0.45, chairMat, 0, 0.46, 0);
  box(chair, 0.05, 0.5, 0.45, chairMat, 0.2, 0.72, 0);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(chair, 0.04, 0.44, 0.04, chairMat, a * 0.19, 0.22, b * 0.19));
  ctx.collider(chair.position.x - 0.23, chair.position.x + 0.23, chair.position.z - 0.23, chair.position.z + 0.23);

  // 책상 위 그림 (동쪽 벽)
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshStandardMaterial({ map: canvasTexture(360, 248, (g, w, h) => {
    g.fillStyle = '#C9963E'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7FB3D5'; g.fillRect(16, 16, w - 32, h - 32);
    g.fillStyle = '#F7DC6F'; g.beginPath(); g.arc(w * 0.72, h * 0.32, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4E7A4A'; g.beginPath(); g.moveTo(16, h - 16); g.lineTo(w * 0.35, h * 0.45); g.lineTo(w * 0.6, h - 16); g.fill();
    g.fillStyle = '#3B5E38'; g.beginPath(); g.moveTo(w * 0.4, h - 16); g.lineTo(w * 0.7, h * 0.5); g.lineTo(w - 16, h - 16); g.fill();
  }) }));
  painting.position.set(X1 - 0.01, 1.7, deskZ);
  painting.rotation.y = -Math.PI / 2;
  scene.add(painting);

  // ---------- 벽시계 (남쪽) ----------
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.28, 48), new THREE.MeshStandardMaterial({ map: clockTexture(9, 15) }));
  clockFace.position.set(-1.2, 1.95, Z1 - 0.04);
  clockFace.rotation.y = Math.PI;
  scene.add(clockFace);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 12, 48), mat('#5A3416'));
  rim.position.copy(clockFace.position);
  scene.add(rim);
  ctx.interact(clockFace, {
    prompt: () => '시계 보기',
    use: () => ctx.ui.toast('바늘이 움직이지 않아요. 시계가 멈춰 있어요.'),
  });

  // ---------- 창문 (남쪽) ----------
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), new THREE.MeshBasicMaterial({ map: canvasTexture(260, 220, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#9CC9E8'); gr.addColorStop(1, '#F6E3B4');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7BAA6A';
    g.beginPath(); g.ellipse(60, h, 90, 60, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(210, h, 110, 45, 0, Math.PI, 0); g.fill();
  }) }));
  sky.position.set(1.2, 1.55, Z1 - 0.01);
  sky.rotation.y = Math.PI;
  scene.add(sky);
  const winMat = mat('#F4ECDA');
  box(scene, 1.42, 0.06, 0.08, winMat, 1.2, 2.13, Z1 - 0.04);
  box(scene, 1.42, 0.08, 0.14, winMat, 1.2, 0.97, Z1 - 0.07);
  box(scene, 0.06, 1.2, 0.08, winMat, 0.52, 1.55, Z1 - 0.04);
  box(scene, 0.06, 1.2, 0.08, winMat, 1.88, 1.55, Z1 - 0.04);
  box(scene, 0.03, 1.1, 0.04, winMat, 1.2, 1.55, Z1 - 0.03);
  box(scene, 1.3, 0.03, 0.04, winMat, 1.2, 1.55, Z1 - 0.03);
  const curtain = mat('#B5534A');
  box(scene, 0.28, 1.6, 0.04, curtain, 0.32, 1.45, Z1 - 0.1);
  box(scene, 0.28, 1.6, 0.04, curtain, 2.08, 1.45, Z1 - 0.1);
  ctx.interact(sky, { prompt: () => '창밖 보기', use: () => ctx.ui.toast('창문은 열리지 않아요. 문으로 나가야겠어요.') });

  // ---------- 금고 (북서쪽 구석) ----------
  const safeX = -2.0, safeZ = -2.15, sW = 0.6, sH = 0.7, sD = 0.55;
  const steel = mat('#4A4A52', { metalness: 0.6, roughness: 0.45 });
  box(scene, sW, sH, 0.04, steel, safeX, sH / 2, safeZ - sD / 2 + 0.02);
  box(scene, 0.04, sH, sD, steel, safeX - sW / 2 + 0.02, sH / 2, safeZ);
  box(scene, 0.04, sH, sD, steel, safeX + sW / 2 - 0.02, sH / 2, safeZ);
  box(scene, sW, 0.04, sD, steel, safeX, sH - 0.02, safeZ);
  box(scene, sW, 0.04, sD, steel, safeX, 0.02, safeZ);
  box(scene, sW - 0.08, 0.02, sD - 0.06, mat('#2A2A30'), safeX, sH / 2, safeZ, false);   // 가운데 선반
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
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box(padFace, 0.03, 0.03, 0.01, mat('#6E6E76'), -0.04 + c * 0.04, 0.02 - r * 0.04, 0.012, false);

  const doorKey = makeKey(THREE, brass, 1.1);
  doorKey.position.set(safeX - 0.06, sH / 2 + 0.02, safeZ + 0.05);   // 가운데 선반 위
  scene.add(doorKey);

  ctx.interact(safeDoor, {
    prompt: () => s.safeOpen ? null : '금고 열기 (비밀번호 4자리)',
    use: () => ctx.ui.keypad({
      title: '금고 비밀번호',
      length: 4,
      check: (code) => CODES.includes(code),
      onSuccess: () => {
        s.safeOpen = true;
        screen.material.color.set('#7FE0FF');
        ctx.anim(tween(safeDoor, 'rotation', 'y', -1.9, 1.6));
        ctx.ui.toast('딸깍! 금고가 열렸어요.');
      },
    }),
  });
  ctx.interact(doorKey, {
    prompt: () => s.safeOpen && doorKey.visible ? '큰 열쇠 줍기' : null,
    use: () => { doorKey.visible = false; s.doorKey = true; ctx.inv.add({ id: 'doorKey', icon: '🔑', name: '큰 열쇠' }); },
  });

  // ---------- 그 밖의 가구 ----------
  // 러그
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), mat(0xffffff, { map: canvasTexture(480, 320, (g, w, h) => {
    g.fillStyle = '#8E3B3B'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#E8C25A'; g.lineWidth = 8; g.strokeRect(20, 20, w - 40, h - 40);
    g.strokeStyle = '#2F5D8A'; g.lineWidth = 6; g.strokeRect(44, 44, w - 88, h - 88);
    g.fillStyle = '#E8C25A';
    g.beginPath(); g.moveTo(w / 2, 80); g.lineTo(w / 2 + 70, h / 2); g.lineTo(w / 2, h - 80); g.lineTo(w / 2 - 70, h / 2); g.fill();
  }) }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.005, 0.2);
  rug.receiveShadow = true;
  scene.add(rug);

  // 안락의자 (남서쪽)
  const arm = new THREE.Group();
  arm.position.set(-2.2, 0, 1.7);
  arm.rotation.y = Math.PI * 0.75;
  scene.add(arm);
  const fabric = mat('#3F7A4E');
  box(arm, 0.8, 0.4, 0.75, fabric, 0, 0.25, 0);
  box(arm, 0.8, 0.6, 0.15, fabric, 0, 0.7, -0.32);
  box(arm, 0.14, 0.3, 0.75, fabric, -0.4, 0.55, 0);
  box(arm, 0.14, 0.3, 0.75, fabric, 0.4, 0.55, 0);
  ctx.collider(-2.75, -1.65, 1.15, 2.25);

  // 화분 (문 옆)
  cylinder(scene, 0.18, 0.14, 0.35, mat('#B5651D'), 1.1, 0.175, -2.15);
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mat('#4E8A4A'));
  leaves.position.set(1.1, 0.68, -2.15);
  leaves.castShadow = true;
  scene.add(leaves);
  ctx.collider(0.9, 1.3, -2.35, -1.95);

  // 천장 등
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFF1C8' }));
  bulb.position.set(0, 2.55, 0.2);
  scene.add(bulb);
  cylinder(scene, 0.008, 0.008, 0.2, mat('#3A3A3A'), 0, 2.7, 0.2);

  ctx.setGoal('할머니 댁 서재에 갇혔어요. 문을 열고 나가요.');

  return {
    hint() {
      if (!s.noteRead) return '책상 위에 할머니가 남긴 쪽지가 있어요.';
      if (!s.bookPulled) return '쪽지에 나온 색깔의 책을 책장에서 찾아 꺼내 보세요.';
      if (!s.smallKey) return '책장 칸에 떨어진 작은 열쇠를 주워요.';
      if (!s.drawerOpen) return '작은 열쇠는 책상 서랍에 맞아요.';
      if (!s.cardRead) return '열린 서랍 안에 카드가 있어요.';
      if (!s.safeOpen) return '남쪽 벽의 시계가 몇 시에 멈춰 있나요? 시 두 자리, 분 두 자리로 금고에 눌러요. (예: 3시 5분 → 0305)';
      if (!s.doorKey) return '열린 금고 안에 큰 열쇠가 있어요.';
      return '큰 열쇠로 문을 열어요.';
    },
  };

  // ---------- 이 테마에서 쓰는 그림 ----------
  function textCard(text, bg) {
    return canvasTexture(400, 280, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2B1D14';
      g.font = "34px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      text.split('\n').forEach((line, i, arr) => g.fillText(line, w / 2, h / 2 + (i - (arr.length - 1) / 2) * 46 + 12));
    });
  }
}

function clockTexture(hour, minute) {
  return canvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#FFFBEF'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2B1D14';
    g.font = "bold 52px Georgia, serif";
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.fillText(String(i), cx + Math.sin(a) * 190, cy - Math.cos(a) * 190);
    }
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 232 : 222;
      g.lineWidth = i % 5 ? 3 : 6;
      g.beginPath(); g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); g.lineTo(cx + Math.sin(a) * 244, cy - Math.cos(a) * 244); g.stroke();
    }
    const hand = (a, len, width) => {
      g.lineWidth = width; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); g.stroke();
    };
    hand(((hour % 12) + minute / 60) / 12 * Math.PI * 2, 120, 16);
    hand(minute / 60 * Math.PI * 2, 180, 9);
    g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fill();
  });
}

// 열쇠 모양 (고리 + 막대 + 이빨)
function makeKey(THREE, material, scale) {
  const k = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 20), material);
  ring.rotation.x = Math.PI / 2;
  k.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.012), material);
  shaft.position.x = 0.08;
  k.add(shaft);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.01, 0.03), material);
  tooth.position.set(0.12, 0, 0.018);
  k.add(tooth);
  k.scale.setScalar(scale);
  k.traverse((o) => { o.castShadow = true; });
  // 작은 물건도 조준하기 쉽게 보이지 않는 큰 상자를 붙여요
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.1), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.x = 0.05;
  k.add(hit);
  return k;
}

// 일정한 속도로 미끄러지기 (서랍, 책)
function slide(vec, axis, target, speed) {
  return (dt) => {
    const d = target - vec[axis];
    const step = Math.sign(d) * speed * dt;
    if (Math.abs(d) <= Math.abs(step)) { vec[axis] = target; return true; }
    vec[axis] += step;
    return false;
  };
}
