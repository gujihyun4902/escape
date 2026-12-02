// 난이도 중 — 멈춘 시계탑
// 퍼즐 순서 (6개):
//  1. 메모 → 종 세 개의 숫자를 작은 종부터 큰 종 순서로(583) → 공구함 → 렌치
//  2. 렌치로 밸브 상자 열기 → 작은 톱니
//  3. 액자의 시각(4시 30분)으로 받침대 시계 맞추기 → 중간 톱니
//  4. 칠판의 무게(7kg)만큼 저울에 추 올리기 → 큰 톱니
//  5. 톱니 세 개를 톱니판에 끼우기 → 큰 시계가 돌다가 10시 50분에 멈춤
//  6. 문 옆 숫자판에 1050 → 탈출
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, gearGeometry, labelPlane, bellGeometry } from '../kit.js';

const W = 8, D = 8, H = 4.5;
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const TOOLBOX_CODE = '583';
const DOOR_CODES = ['1050', '2250'];
const STOP_H = 10, STOP_M = 50;      // 큰 시계가 멈추는 시각
const PED_H = 4, PED_M = 30;         // 받침대 시계 정답
const TARGET_KG = 7;

export default {
  id: 'clocktower',
  level: '중',
  name: '멈춘 시계탑',
  desc: '단서를 조합해요 · 퍼즐 6개 · 20~30분',
  ready: true,
  goal: '시계탑에서 나가기',
  ambient: 'clocktower',
  maxHints: 3,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: 0, z: 2.4, yaw: 0 },
  build,
};

function build(ctx) {
  const { THREE, scene, sound } = ctx;
  const s = { noteRead: false, toolboxOpen: false, wrench: false, valveOpen: false, gearS: false, pedOpen: false, gearM: false, scaleOpen: false, gearL: false, gearsIn: false, clockStopped: false, doorOpen: false };
  const spinning = [];   // 톱니를 끼우면 돌아가는 바퀴들 [mesh, 속도]

  scene.background = new THREE.Color('#140D08');

  // ---------- 빛 ----------
  scene.add(new THREE.HemisphereLight(0xffe2b8, 0x3a2a1a, 0.75));
  const sun = new THREE.DirectionalLight(0xffa060, 2.0);
  sun.position.set(1, 6, 9);
  sun.target.position.set(0, 0, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
  scene.add(sun, sun.target);
  const lantern = new THREE.PointLight(0xffc070, 18, 0, 2);
  lantern.position.set(0, 3.3, 0.3);
  scene.add(lantern);
  const lanternGlass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFD890' }));
  lanternGlass.position.copy(lantern.position);
  scene.add(lanternGlass);
  cylinder(scene, 0.01, 0.01, H - 3.42, mat('#2A2A2A'), 0, (H + 3.42) / 2, 0.3);

  // ---------- 바닥·벽·천장 ----------
  const floorTex = canvasTexture(512, 512, (g, w, h) => {
    const cols = ['#5A3A22', '#634028', '#54351F', '#6A452A'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4]; g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 64, w, 3);
      g.fillRect(((i * 211) % 420) + 30, i * 64, 3, 64);
    }
  }, [4, 4]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat('#3A2A1C'));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  scene.add(ceil);
  // 천장 들보
  for (let x = -3; x <= 3; x += 2) box(scene, 0.2, 0.25, D, mat('#4A2E18'), x, H - 0.125, 0);

  const brick = (rx, ry) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6E3B2A'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 64;
    for (let r = 0; r < h / bh; r++) {
      for (let c = -1; c < w / bw + 1; c++) {
        const x = c * bw + (r % 2 ? bw / 2 : 0);
        const shade = 100 + ((r * 7 + c * 13) % 5) * 12;
        g.fillStyle = `rgb(${shade + 40},${shade - 30},${shade - 55})`;
        g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
  }, [rx, ry]);
  const wallPlane = (w, h, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: brick(w / 1.2, h / 1.2) }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  wallPlane(W, H, 0, H / 2, Z0, 0);                    // 북쪽
  wallPlane(D, H, X0, H / 2, 0, Math.PI / 2);          // 서쪽
  wallPlane(W, H, 0, H / 2, Z1, Math.PI);              // 남쪽
  // 동쪽 벽은 문 자리(z 1.3~2.3)를 비워 둬요
  const doorZ0 = 1.3, doorZ1 = 2.3, doorH = 2.2;
  wallPlane(doorZ0 - Z0, H, X1, H / 2, (Z0 + doorZ0) / 2, -Math.PI / 2);
  wallPlane(Z1 - doorZ1, H, X1, H / 2, (doorZ1 + Z1) / 2, -Math.PI / 2);
  wallPlane(doorZ1 - doorZ0, H - doorH, X1, doorH + (H - doorH) / 2, (doorZ0 + doorZ1) / 2, -Math.PI / 2);

  const brass = mat('#C9963E', { metalness: 0.8, roughness: 0.35 });
  const iron = mat('#3A3A40', { metalness: 0.7, roughness: 0.5 });
  const wood = mat('#6B3F1C');

  // ---------- 큰 시계 (북쪽 벽 위) ----------
  const clockY = 3.15;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.0, 64), new THREE.MeshStandardMaterial({ map: clockFace(), emissive: '#3A2A10', emissiveIntensity: 0.4 }));
  face.position.set(0, clockY, Z0 + 0.03);
  scene.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.06, 12, 64), brass);
  rim.position.copy(face.position);
  scene.add(rim);
  const hand = (len, width, z) => {
    const g = new THREE.Group();
    g.position.set(0, clockY, Z0 + z);
    box(g, width, len, 0.02, mat('#1E1612'), 0, len / 2 - 0.08, 0, false);
    scene.add(g);
    return g;
  };
  const hourHand = hand(0.55, 0.07, 0.06);
  const minHand = hand(0.82, 0.045, 0.08);
  cylinder(scene, 0.06, 0.06, 0.06, brass, 0, clockY, Z0 + 0.09).rotation.x = Math.PI / 2;
  ctx.interact(face, {
    prompt: () => '큰 시계 보기',
    use: () => ctx.ui.toast(s.clockStopped ? '시계가 다시 움직였다가… 한 시각에서 딱 멈췄어요.' : '큰 시계가 멈춰 있어요. 바늘이 12시에 서 있네요.'),
  });

  // ---------- 톱니판 (북쪽 벽 아래) ----------
  const boardY = 1.35;
  box(scene, 2.8, 1.5, 0.06, mat('#4A2E18'), 0, boardY, Z0 + 0.03);
  const slots = [
    { id: 'gearL', name: '큰 톱니', r: 0.38, teeth: 18, x: -0.8, color: '#B5843A' },
    { id: 'gearM', name: '중간 톱니', r: 0.3, teeth: 14, x: -0.12, color: '#C9A04A' },
    { id: 'gearS', name: '작은 톱니', r: 0.22, teeth: 10, x: 0.4, color: '#D9B45A' },
  ];
  slots.forEach((sl, i) => {
    cylinder(scene, 0.03, 0.03, 0.12, iron, sl.x, boardY, Z0 + 0.1).rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(sl.r, 0.012, 8, 48), mat('#E8D9BC'));
    ring.position.set(sl.x, boardY, Z0 + 0.065);
    scene.add(ring);
    sl.ring = ring;
    const g = new THREE.Mesh(gearGeometry(sl.r, sl.teeth, 0.05), mat(sl.color, { metalness: 0.75, roughness: 0.35 }));
    g.position.set(sl.x, boardY, Z0 + 0.1);
    g.visible = false;
    g.castShadow = true;
    scene.add(g);
    sl.mesh = g;
    spinning.push([g, (i % 2 ? -1 : 1) * 0.9 / sl.r * 0.25]);
  });
  // 원래 달려 있던 톱니 (장식)
  const deco = new THREE.Mesh(gearGeometry(0.25, 12, 0.05), mat('#8A6A3A', { metalness: 0.7, roughness: 0.4 }));
  deco.position.set(0.87, boardY, Z0 + 0.1);
  scene.add(deco);
  spinning.push([deco, 0.9]);
  const deco2 = new THREE.Mesh(gearGeometry(0.18, 9, 0.05), mat('#8A6A3A', { metalness: 0.7, roughness: 0.4 }));
  deco2.position.set(-0.8, boardY + 0.56, Z0 + 0.1);
  scene.add(deco2);
  spinning.push([deco2, -1.3]);
  const boardHit = hitBox(scene, 2.8, 1.5, 0.2, 0, boardY, Z0 + 0.12);
  ctx.interact(boardHit, {
    prompt: () => s.gearsIn ? null : '톱니판 살펴보기',
    use: () => {
      const have = slots.filter((sl) => ctx.inv.has(sl.id));
      if (have.length < 3) {
        ctx.ui.toast(have.length ? '톱니가 ' + (3 - have.length) + '개 더 필요해요.' : '빈 축 세 개가 있어요. 크기가 다른 톱니가 빠져 있네요.');
        return;
      }
      s.gearsIn = true;
      slots.forEach((sl) => { ctx.inv.remove(sl.id); sl.mesh.visible = true; sl.ring.visible = false; });
      sound.play('clank');
      setTimeout(() => sound.play('gears'), 300);
      // 큰 시계 바늘이 빙글빙글 돌다가 10시 50분에서 멈춰요
      let t = 0;
      const total = 5;
      const endMin = -(STOP_M / 60) * Math.PI * 2 - Math.PI * 2 * 4;
      const endHour = -((STOP_H % 12) + STOP_M / 60) / 12 * Math.PI * 2;
      ctx.anim((dt) => {
        t += dt;
        const k = Math.min(1, t / total);
        const e = 1 - Math.pow(1 - k, 3);
        minHand.rotation.z = endMin * e;
        hourHand.rotation.z = endHour * e;
        if (k >= 1) {
          s.clockStopped = true;
          sound.play('chime');
          ctx.ui.toast('댕— 댕— 큰 시계가 울리고 멈췄어요.');
          return true;
        }
        return false;
      });
    },
  });

  // ---------- 종 세 개 (서쪽 벽) ----------
  box(scene, 0.16, 0.16, 5.4, wood, X0 + 0.5, 3.35, 0);
  [-2.6, 2.6].forEach((z) => box(scene, 0.5, 0.12, 0.12, wood, X0 + 0.25, 3.35, z));
  const bells = [
    { z: -1.8, r: 0.27, num: '8', snd: 'bell-mid' },
    { z: 0, r: 0.18, num: '5', snd: 'bell-hi' },
    { z: 1.8, r: 0.37, num: '3', snd: 'bell-lo' },
  ];
  const bellMat = mat('#B08A3A', { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
  bells.forEach((b) => {
    const top = 3.27;
    const rope = 0.25;
    const pivot = new THREE.Group();
    pivot.position.set(X0 + 0.5, top, b.z);
    scene.add(pivot);
    cylinder(pivot, 0.012, 0.012, rope, mat('#8A7A5A'), 0, -rope / 2, 0);
    const bell = new THREE.Mesh(bellGeometry(b.r), bellMat);
    bell.position.y = -rope - b.r * 1.3;
    bell.castShadow = true;
    pivot.add(bell);
    const lab = labelPlane(b.num, b.r * 0.62, b.r * 0.62, { bg: '#F4ECDA', size: 150, weight: 'bold', font: 'Georgia, serif' });
    lab.position.set(b.r * 0.62, bell.position.y + b.r * 0.55, 0);
    lab.rotation.y = Math.PI / 2;
    pivot.add(lab);
    const hit = hitBox(pivot, b.r * 2, b.r * 1.6, b.r * 2, 0, bell.position.y + b.r * 0.65, 0);
    let swing = 0;
    ctx.interact(hit, {
      prompt: () => '종 치기',
      use: () => {
        sound.play(b.snd);
        swing = 1;
        ctx.ui.toast('종에 숫자 ' + b.num + '이(가) 쓰여 있어요.');
        ctx.anim((dt) => {
          swing = Math.max(0, swing - dt * 0.5);
          pivot.rotation.z = Math.sin(performance.now() / 160) * 0.18 * swing;
          return swing <= 0;
        });
      },
    });
  });

  // ---------- 작업대 (남서쪽) ----------
  const benchX = -2.0, benchZ = Z1 - 0.45, benchH = 0.9;
  box(scene, 1.9, 0.07, 0.8, mat('#7A4A1E'), benchX, benchH - 0.035, benchZ);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.08, benchH - 0.07, 0.08, wood, benchX + a * 0.88, (benchH - 0.07) / 2, benchZ + b * 0.34));
  box(scene, 1.8, 0.04, 0.7, wood, benchX, 0.25, benchZ);
  ctx.collider(benchX - 0.95, benchX + 0.95, benchZ - 0.4, Z1);

  // 메모
  const memo = labelPlane('시계공의 메모', 0.3, 0.21, { bg: '#FFF8E6', size: 40 });
  memo.rotation.x = -Math.PI / 2;
  memo.rotation.z = Math.PI + 0.2;
  memo.position.set(benchX + 0.45, benchH + 0.002, benchZ - 0.1);
  scene.add(memo);
  ctx.interact(memo, {
    prompt: () => '메모 읽기',
    use: () => {
      s.noteRead = true;
      ctx.ui.note('시계탑이 또 멈췄다.\n톱니 세 개를 빼서 여기저기 숨겨 두었으니\n제자리에 끼우면 다시 움직일 게다.\n\n공구함 번호는 자꾸 잊어버려서\n종에 써 두었다.\n작은 종부터 큰 종 순서로.\n\n— 시계공 할아버지');
    },
  });

  // 공구함 (숫자 자물쇠 3자리)
  const tb = new THREE.Group();
  tb.position.set(benchX - 0.4, benchH, benchZ - 0.05);
  scene.add(tb);
  const red = mat('#9E2B25', { metalness: 0.4, roughness: 0.5 });
  box(tb, 0.56, 0.02, 0.3, red, 0, 0.01, 0);
  box(tb, 0.56, 0.18, 0.02, red, 0, 0.1, -0.14);
  box(tb, 0.56, 0.18, 0.02, red, 0, 0.1, 0.14);
  box(tb, 0.02, 0.18, 0.3, red, -0.27, 0.1, 0);
  box(tb, 0.02, 0.18, 0.3, red, 0.27, 0.1, 0);
  const lidHinge = new THREE.Group();
  lidHinge.position.set(0, 0.19, 0.15);
  tb.add(lidHinge);
  box(lidHinge, 0.58, 0.03, 0.31, red, 0, 0.015, -0.155);
  box(lidHinge, 0.2, 0.03, 0.04, iron, 0, 0.045, -0.155);
  const dial = box(tb, 0.16, 0.07, 0.015, mat('#1E1E22'), 0, 0.12, -0.155);
  const dialLab = labelPlane('_ _ _', 0.14, 0.05, { bg: '#1E1E22', color: '#E8D9BC', size: 60 });
  dialLab.rotation.y = Math.PI;      // 앞면(−z)을 보게
  dialLab.position.z = -0.009;
  dial.add(dialLab);
  // 렌치
  const wrench = new THREE.Group();
  wrench.position.set(benchX - 0.4, benchH + 0.05, benchZ - 0.05);
  wrench.rotation.y = 0.3;
  const steel = mat('#A8A8B0', { metalness: 0.8, roughness: 0.3 });
  box(wrench, 0.32, 0.02, 0.04, steel, 0, 0, 0);
  box(wrench, 0.07, 0.02, 0.09, steel, 0.17, 0, 0);
  hitBox(wrench, 0.4, 0.12, 0.14);
  scene.add(wrench);
  ctx.interact(tb, {
    prompt: () => s.toolboxOpen ? null : '공구함 열기 (번호 3자리)',
    use: () => ctx.ui.keypad({
      title: '공구함 번호',
      length: 3,
      check: (c) => c === TOOLBOX_CODE,
      onSuccess: () => {
        s.toolboxOpen = true;
        ctx.anim(tween(lidHinge, 'rotation', 'x', 1.9, 2.5));
        ctx.anim(slide(wrench.position, 'y', benchH + 0.21, 0.4));   // 렌치가 공구함 위로 올라와요
        ctx.ui.toast('공구함이 열렸어요.');
      },
    }),
  });
  ctx.interact(wrench, {
    prompt: () => s.toolboxOpen && wrench.visible ? '렌치 줍기' : null,
    use: () => { wrench.visible = false; s.wrench = true; ctx.inv.add({ id: 'wrench', icon: '🔧', name: '렌치' }); },
  });

  // ---------- 칠판 (남쪽 벽) ----------
  const board = labelPlane('추의 무게\n= 7 kg', 1.1, 0.75, { bg: '#2E4A3A', color: '#F4F1E6', border: '#7A4A1E', size: 64, font: "'Jua', sans-serif" });
  board.position.set(2.7, 1.75, Z1 - 0.02);
  board.rotation.y = Math.PI;
  scene.add(board);
  ctx.interact(board, { prompt: () => '칠판 보기', use: () => ctx.ui.toast('칠판에 "추의 무게 = 7 kg"이라고 쓰여 있어요.') });

  // 둥근 창 (남쪽 벽 위, 노을)
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ map: canvasTexture(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5A6FA0'); gr.addColorStop(0.55, '#F2A65A'); gr.addColorStop(1, '#E2724A');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3A2A3A';
    for (let i = 0; i < 9; i++) g.fillRect(i * 30, h - 40 - (i * 37) % 50, 26, 90);
  }) }));
  win.position.set(0.3, 3.1, Z1 - 0.01);
  win.rotation.y = Math.PI;
  scene.add(win);
  const winRim = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.05, 10, 48), wood);
  winRim.position.copy(win.position);
  scene.add(winRim);
  box(scene, 0.04, 1.5, 0.04, wood, 0.3, 3.1, Z1 - 0.03);
  box(scene, 1.5, 0.04, 0.04, wood, 0.3, 3.1, Z1 - 0.03);

  // ---------- 밸브 상자 (동쪽 벽) ----------
  const vz = -2.2, vy = 1.3, vd = 0.3;
  const vx = X1 - vd;
  box(scene, 0.02, 0.8, 0.8, iron, X1 - 0.01, vy, vz);
  box(scene, vd, 0.02, 0.8, iron, X1 - vd / 2, vy + 0.4, vz);
  box(scene, vd, 0.02, 0.8, iron, X1 - vd / 2, vy - 0.4, vz);
  box(scene, vd, 0.8, 0.02, iron, X1 - vd / 2, vy, vz - 0.4);
  box(scene, vd, 0.8, 0.02, iron, X1 - vd / 2, vy, vz + 0.4);
  ctx.collider(vx, X1, vz - 0.42, vz + 0.42);
  // 파이프
  cylinder(scene, 0.06, 0.06, H - vy - 0.4, mat('#5A4A3A', { metalness: 0.6 }), X1 - 0.15, (H + vy + 0.4) / 2, vz + 0.25);
  const vDoor = new THREE.Group();
  vDoor.position.set(vx, vy, vz + 0.4);
  scene.add(vDoor);
  box(vDoor, 0.03, 0.8, 0.8, mat('#4E4E56', { metalness: 0.6, roughness: 0.45 }), 0, 0, -0.4);
  [[-0.33, -0.33], [-0.33, 0.33], [0.33, -0.33], [0.33, 0.33]].forEach(([y, z]) => cylinder(vDoor, 0.025, 0.025, 0.03, brass, -0.02, y, -0.4 + z).rotation.z = Math.PI / 2);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 24), mat('#9E2B25'));
  wheel.rotation.y = Math.PI / 2;
  wheel.position.set(-0.05, 0, -0.4);
  vDoor.add(wheel);
  const gearS = slots[2];
  const gS = new THREE.Mesh(gearGeometry(gearS.r * 0.7, gearS.teeth, 0.04), mat(gearS.color, { metalness: 0.75, roughness: 0.35 }));
  gS.rotation.y = Math.PI / 2;
  gS.position.set(X1 - 0.12, vy - 0.2, vz);
  scene.add(gS);
  hitBox(gS, 0.3, 0.3, 0.1);
  ctx.interact(vDoor, {
    prompt: () => s.valveOpen ? null : s.wrench ? '렌치로 볼트 풀기' : '밸브 상자 열기',
    use: () => {
      if (!s.wrench) { ctx.ui.toast('볼트 네 개가 꽉 조여 있어요. 공구가 필요해요.'); sound.play('clank'); return; }
      s.valveOpen = true;
      ctx.inv.remove('wrench');
      sound.play('clank');
      ctx.anim(tween(vDoor, 'rotation', 'y', 1.7, 2));
    },
  });
  ctx.interact(gS, {
    prompt: () => s.valveOpen && gS.visible ? '작은 톱니 줍기' : null,
    use: () => { gS.visible = false; s.gearS = true; ctx.inv.add({ id: 'gearS', icon: '⚙️', name: '작은 톱니' }); },
  });

  // ---------- 받침대 시계 (가운데 오른쪽) ----------
  const px = 1.6, pz = -0.6;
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
  const knob = (x, label) => {
    const k = cylinder(ped, 0.05, 0.05, 0.08, brass, x, 1.28, 0);
    k.rotation.z = Math.PI / 2;
    const lab = labelPlane(label, 0.1, 0.06, { bg: '#5A3416', color: '#F4ECDA', size: 70 });
    lab.position.set(Math.sign(x) * 0.23, 1.07, 0.152);
    ped.add(lab);
    hitBox(k, 0.14, 0.14, 0.14);
    return k;
  };
  const kH = knob(-0.35, '시');
  const kM = knob(0.35, '분');
  let ph = 12, pm = 0;
  const showPed = () => {
    pHour.rotation.z = -((ph % 12) + pm / 60) / 12 * Math.PI * 2;
    pMin.rotation.z = -(pm / 60) * Math.PI * 2;
  };
  showPed();
  const pDrawer = new THREE.Group();
  pDrawer.position.set(0, 0.75, 0.05);
  ped.add(pDrawer);
  box(pDrawer, 0.3, 0.14, 0.02, mat('#5A3416'), 0, 0, 0.16);
  box(pDrawer, 0.28, 0.01, 0.3, mat('#3A2210'), 0, -0.06, 0);
  cylinder(pDrawer, 0.015, 0.015, 0.03, brass, 0, 0, 0.18).rotation.x = Math.PI / 2;
  const gearM = slots[1];
  const gM = new THREE.Mesh(gearGeometry(gearM.r * 0.4, gearM.teeth, 0.03), mat(gearM.color, { metalness: 0.75, roughness: 0.35 }));
  gM.rotation.x = -Math.PI / 2;
  gM.position.set(0, -0.04, 0.02);
  pDrawer.add(gM);
  hitBox(gM, 0.2, 0.2, 0.08);
  const checkPed = () => {
    if (s.pedOpen || ph !== PED_H || pm !== PED_M) return;
    s.pedOpen = true;
    sound.play('unlock');
    ctx.ui.toast('딸깍! 받침대 아래 서랍이 열렸어요.');
    ctx.anim(slide(pDrawer.position, 'z', 0.28, 0.4));
  };
  ctx.interact(kH, {
    prompt: () => s.pedOpen ? null : '시침 한 칸 돌리기',
    use: () => { ph = ph % 12 + 1; sound.play('tick'); showPed(); checkPed(); },
  });
  ctx.interact(kM, {
    prompt: () => s.pedOpen ? null : '분침 5분 돌리기',
    use: () => { pm = (pm + 5) % 60; sound.play('tick'); showPed(); checkPed(); },
  });
  ctx.interact(pFace, { prompt: () => s.pedOpen ? null : '작은 시계 보기', use: () => ctx.ui.toast('양옆 손잡이로 시침과 분침을 돌릴 수 있어요.') });
  ctx.interact(gM, {
    prompt: () => s.pedOpen && gM.visible ? '중간 톱니 줍기' : null,
    use: () => { gM.visible = false; s.gearM = true; ctx.inv.add({ id: 'gearM', icon: '⚙️', name: '중간 톱니' }); },
  });

  // 액자 (동쪽 벽, 문 오른쪽)
  const photo = labelPlane('시계탑의 첫 종이\n울린 시각\n\n오후 4시 30분', 0.62, 0.74, { bg: '#EFE3C8', border: '#C9963E', size: 46 });
  photo.position.set(X1 - 0.02, 1.7, 3.1);
  photo.rotation.y = -Math.PI / 2;
  scene.add(photo);
  ctx.interact(photo, { prompt: () => '액자 보기', use: () => ctx.ui.note('시계탑의 첫 종이 울린 시각\n\n오후 4시 30분') });

  // ---------- 저울 (가운데 왼쪽) ----------
  const tx = -1.6, tz = -1.0, tH = 0.8;
  box(scene, 1.5, 0.06, 0.8, wood, tx, tH - 0.03, tz);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.07, tH - 0.06, 0.07, wood, tx + a * 0.68, (tH - 0.06) / 2, tz + b * 0.34));
  ctx.collider(tx - 0.75, tx + 0.75, tz - 0.4, tz + 0.4);
  // 기둥과 저울대
  box(scene, 0.05, 0.55, 0.05, brass, tx, tH + 0.275, tz - 0.15);
  const beam = new THREE.Group();
  beam.position.set(tx, tH + 0.55, tz - 0.15);
  scene.add(beam);
  box(beam, 1.0, 0.03, 0.03, brass, 0, 0, 0);
  const pan = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 0, 0);
    beam.add(p);
    [[-0.08, -0.08], [-0.08, 0.08], [0.08, -0.08], [0.08, 0.08]].forEach(([a, b]) => {
      const c = cylinder(p, 0.003, 0.003, 0.25, mat('#8A7A5A'), a / 2, -0.125, b / 2, 6);
      c.castShadow = false;
    });
    cylinder(p, 0.14, 0.12, 0.02, brass, 0, -0.26, 0);
    return p;
  };
  const leftPan = pan(-0.45);
  const rightPan = pan(0.45);
  const mystery = box(leftPan, 0.14, 0.14, 0.14, mat('#3A3A40'), 0, -0.18, 0);
  const q = labelPlane('?', 0.1, 0.1, { bg: '#3A3A40', color: '#F2D68A', size: 160 });
  q.position.z = 0.071;
  mystery.add(q);
  // 추 네 개
  const kgs = [1, 2, 4, 5];
  const weights = kgs.map((kg, i) => {
    const r = 0.035 + kg * 0.008, h = 0.04 + kg * 0.012;
    const w = new THREE.Group();
    const home = new THREE.Vector3(tx - 0.45 + i * 0.3, tH + h / 2, tz + 0.22);
    w.position.copy(home);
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
    weights.forEach((x) => {
      if (!x.on) return;
      const a = k * 1.9;
      x.w.position.set(Math.cos(a) * (k ? 0.07 : 0), -0.25 + x.h / 2, Math.sin(a) * (k ? 0.07 : 0));
      k++;
    });
  };
  weights.forEach((x) => {
    ctx.interact(x.w, {
      prompt: () => s.scaleOpen ? null : x.on ? x.kg + 'kg 추 내리기' : x.kg + 'kg 추 올리기',
      use: () => {
        x.on = !x.on;
        sound.play('click');
        if (x.on) { rightPan.add(x.w); } else { scene.add(x.w); x.w.position.copy(x.home); }
        layoutPan();
        if (panSum() === TARGET_KG && !s.scaleOpen) {
          s.scaleOpen = true;
          setTimeout(() => {
            sound.play('unlock');
            ctx.ui.toast('저울이 수평이 되자 탁자 서랍이 열렸어요.');
            ctx.anim(slide(tDrawer.position, 'z', tz + 0.55, 0.4));
          }, 900);
        }
      },
    });
  });
  ctx.interact(mystery, { prompt: () => '상자 살펴보기', use: () => ctx.ui.toast('무게를 알 수 없는 상자예요. 반대쪽에 추를 올려 균형을 맞춰 볼까요?') });
  // 탁자 서랍과 큰 톱니
  const tDrawer = new THREE.Group();
  tDrawer.position.set(tx, tH - 0.13, tz + 0.2);
  scene.add(tDrawer);
  box(tDrawer, 0.6, 0.14, 0.02, wood, 0, 0, 0.2);
  box(tDrawer, 0.58, 0.01, 0.4, mat('#3A2210'), 0, -0.06, 0);
  box(tDrawer, 0.01, 0.1, 0.4, wood, -0.29, -0.02, 0);
  box(tDrawer, 0.01, 0.1, 0.4, wood, 0.29, -0.02, 0);
  cylinder(tDrawer, 0.015, 0.015, 0.03, brass, 0, 0, 0.22).rotation.x = Math.PI / 2;
  const gearL = slots[0];
  const gL = new THREE.Mesh(gearGeometry(gearL.r * 0.45, gearL.teeth, 0.03), mat(gearL.color, { metalness: 0.75, roughness: 0.35 }));
  gL.rotation.x = -Math.PI / 2;
  gL.position.set(0, -0.04, 0.02);
  tDrawer.add(gL);
  hitBox(gL, 0.3, 0.12, 0.3);
  ctx.interact(gL, {
    prompt: () => s.scaleOpen && gL.visible ? '큰 톱니 줍기' : null,
    use: () => { gL.visible = false; s.gearL = true; ctx.inv.add({ id: 'gearL', icon: '⚙️', name: '큰 톱니' }); },
  });

  // ---------- 나가는 문 (동쪽 벽) ----------
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: '#F6C98A' }));
  outside.position.set(X1 + 0.7, 1.3, (doorZ0 + doorZ1) / 2);
  outside.rotation.y = -Math.PI / 2;
  scene.add(outside);
  const frame = mat('#3A2210');
  box(scene, 0.14, doorH + 0.1, 0.08, frame, X1, doorH / 2, doorZ0 - 0.04);
  box(scene, 0.14, doorH + 0.1, 0.08, frame, X1, doorH / 2, doorZ1 + 0.04);
  box(scene, 0.14, 0.08, doorZ1 - doorZ0 + 0.16, frame, X1, doorH + 0.04, (doorZ0 + doorZ1) / 2);
  const dHinge = new THREE.Group();
  dHinge.position.set(X1 - 0.03, 0, doorZ1);
  scene.add(dHinge);
  const doorTex = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#5A3416'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4A2A10';
    for (let x = 0; x < w; x += 42) g.fillRect(x, 0, 4, h);
    g.fillStyle = '#2A2A30'; g.fillRect(0, 70, w, 20); g.fillRect(0, h - 110, w, 20);
  });
  box(dHinge, 0.06, doorH, doorZ1 - doorZ0, mat(0xffffff, { map: doorTex }), 0, doorH / 2, -(doorZ1 - doorZ0) / 2);
  cylinder(dHinge, 0.04, 0.04, 0.06, brass, -0.05, 1.05, -(doorZ1 - doorZ0) + 0.12).rotation.z = Math.PI / 2;
  ctx.interact(dHinge, { prompt: () => s.doorOpen ? null : '문 열기', use: () => ctx.ui.toast('꿈쩍도 안 해요. 옆에 숫자판이 있어요.') });
  // 숫자판
  const pad = box(scene, 0.04, 0.3, 0.22, mat('#1E1E22'), X1 - 0.02, 1.35, doorZ0 - 0.35);
  const padScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.05), new THREE.MeshBasicMaterial({ color: '#C0392B' }));
  padScreen.position.set(-0.021, 0.09, 0);
  padScreen.rotation.y = -Math.PI / 2;
  pad.add(padScreen);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box(pad, 0.01, 0.04, 0.04, mat('#6E6E76'), -0.02, 0.02 - r * 0.055, -0.055 + c * 0.055, false);
  ctx.interact(pad, {
    prompt: () => s.doorOpen ? null : '숫자판 누르기 (4자리)',
    use: () => ctx.ui.keypad({
      title: '문 비밀번호',
      length: 4,
      check: (c) => DOOR_CODES.includes(c),
      onSuccess: () => {
        s.doorOpen = true;
        padScreen.material.color.set('#3FBF6F');
        sound.play('door');
        ctx.anim(tween(dHinge, 'rotation', 'y', -1.5, 1.3));
        setTimeout(ctx.finish, 1400);
      },
    }),
  });

  // 장식: 상자 더미, 큰 기어 (남동쪽)
  box(scene, 0.6, 0.5, 0.6, mat('#7A5A3A'), 3.3, 0.25, 3.3);
  box(scene, 0.45, 0.4, 0.45, mat('#8A6A4A'), 3.25, 0.7, 3.25);
  ctx.collider(2.95, X1, 2.95, Z1);
  const bigDeco = new THREE.Mesh(gearGeometry(0.7, 24, 0.08), mat('#5A4A3A', { metalness: 0.6, roughness: 0.5 }));
  bigDeco.position.set(X0 + 0.05, 1.2, -3.2);
  bigDeco.rotation.y = Math.PI / 2;
  scene.add(bigDeco);

  ctx.setGoal('멈춘 시계탑 기계실이에요. 큰 시계를 다시 움직이고 나가요.');

  return {
    update(dt) {
      if (s.gearsIn) spinning.forEach(([m, sp]) => { m.rotation.z += sp * dt; });
      // 저울: 왼쪽 상자(7kg)보다 가벼우면 왼쪽이 내려가요. 접시는 늘 아래로 매달려요.
      const target = Math.max(-0.3, Math.min(0.3, (TARGET_KG - panSum()) * 0.06));
      tilt += (target - tilt) * Math.min(1, dt * 3);
      beam.rotation.z = tilt;
      leftPan.rotation.z = rightPan.rotation.z = -tilt;
    },
    hint() {
      if (!s.noteRead) return '남쪽 작업대 위에 시계공의 메모가 있어요.';
      if (!s.toolboxOpen) return '서쪽 벽 종 세 개에 숫자가 쓰여 있어요. 작은 종부터 큰 종 순서로 공구함에 눌러요.';
      if (!s.wrench) return '열린 공구함에서 렌치를 주워요.';
      if (!s.valveOpen) return '동쪽 벽의 밸브 상자 볼트를 렌치로 풀어요.';
      if (!s.gearS) return '밸브 상자 안에 작은 톱니가 있어요.';
      if (!s.pedOpen) return '문 옆 액자에 적힌 시각으로 받침대 시계를 맞춰요. 양옆 손잡이가 시침과 분침이에요.';
      if (!s.gearM) return '받침대 아래 서랍에서 중간 톱니를 주워요.';
      if (!s.scaleOpen) return '칠판에 적힌 무게만큼 저울 오른쪽 접시에 추를 올려요. 추 여러 개를 더해도 돼요.';
      if (!s.gearL) return '탁자 서랍에서 큰 톱니를 주워요.';
      if (!s.gearsIn) return '톱니 세 개를 북쪽 벽 톱니판에 끼워요.';
      return '큰 시계가 멈춘 시각이 문 비밀번호예요. 시 두 자리, 분 두 자리로 눌러요. (예: 3시 5분 → 0305)';
    },
  };
}

// 시계 판 (숫자 12개)
function clockFace(small) {
  return canvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = small ? '#F7EED8' : '#EFE3C8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2B1D14'; g.fillStyle = '#2B1D14';
    g.font = 'bold ' + (small ? 64 : 56) + 'px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.fillText(String(i), cx + Math.sin(a) * 186, cy - Math.cos(a) * 186);
    }
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 234 : 220;
      g.lineWidth = i % 5 ? 3 : 7;
      g.beginPath(); g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); g.lineTo(cx + Math.sin(a) * 248, cy - Math.cos(a) * 248); g.stroke();
    }
  });
}
