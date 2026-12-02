// 난이도 상 — 불 꺼진 폐병원 (공포)
// 복도 하나와 방 세 개: 301호 병실(서쪽), 진료실(가운데), 약품실(동쪽). 출구는 복도 동쪽 끝 비상구.
// 퍼즐 순서 (6개):
//  1. 환자 기록 → 베개 밑 진료실 열쇠
//  2. 진료실 문 열기 (놀래키기 ①)
//  3. 병실 협탁 서랍의 퓨즈 → 진료실 두꺼비집 → 엑스레이에 숫자 2741
//  4. 약품실 문 비밀번호 2741
//  5. 처방전 색 순서(초록→빨강→파랑) 약병 번호 963 → 약품 냉장고 → 카드키 (놀래키기 ②)
//  6. 비상구 카드 단말기에 카드키
// 손전등 배터리가 줄어들어요. 배터리 두 개를 주울 수 있어요.
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';

const X0 = -6, X1 = 6, Z0 = -5.2, Z1 = 1.2, H = 3.0;
const CZ = -1.2;                       // 복도와 방 사이 벽
const T = 0.12;                        // 벽 두께
const DOOR_C_CODE = '2741';
const FRIDGE_CODE = '963';
const DRAIN = 0.17;                    // 배터리 닳는 속도 (%/초)

export default {
  id: 'hospital',
  level: '상',
  name: '불 꺼진 폐병원',
  desc: '손전등 하나로 버텨요. 공포 테마 · 퍼즐 6개 · 30~45분',
  ready: true,
  scary: true,
  goal: '병원에서 나가기',
  ambient: 'hospital',
  maxHints: 1,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -5.3, z: 0, yaw: -Math.PI / 2 },
  build,
};

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const s = { chartRead: false, pillow: false, keyB: false, doorB: false, drawerA: false, fuse: false, power: false, doorC: false, fridge: false, card: false, exit: false };
  let battery = 100;
  let blackout = 0;          // 0보다 크면 손전등이 꺼진 시간 (놀래키기)
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  scene.background = new THREE.Color('#020203');
  scene.fog = new THREE.FogExp2(0x020203, 0.085);

  // ---------- 빛 ----------
  scene.add(new THREE.HemisphereLight(0x8899aa, 0x080808, 0.09));
  const torch = new THREE.SpotLight(0xfff2d8, 45, 18, 0.48, 0.5, 2);
  torch.position.set(0.12, -0.12, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(512, 512);
  torch.shadow.bias = -0.002;
  const torchTarget = new THREE.Object3D();
  torchTarget.position.set(0, -0.1, -4);
  camera.add(torch, torchTarget);
  torch.target = torchTarget;

  // ---------- 무늬 ----------
  const wallTex = (rx) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#8E9A8E'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5E7466'; g.fillRect(0, h * 0.55, w, h * 0.45);
    g.strokeStyle = '#46584C'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, h * 0.55); g.lineTo(x, h); g.stroke(); }
    for (let y = h * 0.55; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#3E4A40'; g.fillRect(0, h * 0.53, w, 6);
    for (let i = 0; i < 14; i++) {
      const x = (i * 97) % w, len = 30 + (i * 53) % 90;
      const gr = g.createLinearGradient(0, 0, 0, len);
      gr.addColorStop(0, 'rgba(70,50,30,.45)'); gr.addColorStop(1, 'rgba(70,50,30,0)');
      g.fillStyle = gr; g.fillRect(x, 0, 6 + (i % 3) * 4, len);
    }
  }, [rx, 1]);
  const floorTex = canvasTexture(256, 256, (g, w, h) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#6E6E68' : '#A8A89E';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(40,30,20,.25)'; g.beginPath(); g.arc((i * 71) % w, (i * 113) % h, 6 + (i % 5) * 5, 0, Math.PI * 2); g.fill(); }
  }, [12, 6]);

  // ---------- 바닥·천장 ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), mat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (Z0 + Z1) / 2);
  floor.receiveShadow = true;
  scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), mat('#5A5E58'));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, (Z0 + Z1) / 2);
  scene.add(ceil);

  // ---------- 벽 ----------
  const wallMat = (len) => mat(0xffffff, { map: wallTex(Math.max(1, len / 2.5)) });
  const wall = (x0, x1, z0, z1, y0 = 0, y1 = H, collide = true) => {
    const w = x1 - x0, d = z1 - z0;
    const m = box(scene, w, y1 - y0, d, wallMat(Math.max(w, d)), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, false);
    if (collide) ctx.collider(x0, x1, z0, z1);
    return m;
  };
  // 바깥 벽
  wall(X0 - T, X1 + T, Z0 - T, Z0);
  wall(X0 - T, X1 + T, Z1, Z1 + T);
  wall(X0 - T, X0, Z0, Z1);
  wall(X1, X1 + T, Z0, -0.65);
  wall(X1, X1 + T, 0.65, Z1);
  wall(X1, X1 + T, -0.65, 0.65, 2.2, H, false);
  // 복도 북쪽 벽 (문 자리 세 곳)
  const doorXs = [-4, 0, 4];
  const segs = [[X0, -4.5], [-3.5, -0.5], [0.5, 3.5], [4.5, X1]];
  segs.forEach(([a, b]) => wall(a, b, CZ - T / 2, CZ + T / 2));
  doorXs.forEach((x) => wall(x - 0.5, x + 0.5, CZ - T / 2, CZ + T / 2, 2.1, H, false));
  // 방 사이 벽
  wall(-2 - T / 2, -2 + T / 2, Z0, CZ - T / 2);
  wall(2 - T / 2, 2 + T / 2, Z0, CZ - T / 2);

  // 문 위 명패
  [['301호', -4], ['진료실', 0], ['약품실', 4]].forEach(([t, x]) => {
    const p = labelPlane(t, 0.6, 0.18, { bg: '#D8D8CC', color: '#2A2A2A', size: 70 });
    p.position.set(x, 2.35, CZ + T / 2 + 0.005);
    scene.add(p);
  });

  // ---------- 방문 ----------
  const doorMat = mat('#B8B8A8', { roughness: 0.7 });
  const makeDoor = (x, openAngle) => {
    const hinge = new THREE.Group();
    hinge.position.set(x - 0.5, 0, CZ);
    hinge.rotation.y = openAngle;
    scene.add(hinge);
    box(hinge, 1.0, 2.1, 0.05, doorMat, 0.5, 1.05, 0);
    box(hinge, 0.3, 0.3, 0.06, mat('#1A1E22', { roughness: 0.2, metalness: 0.4 }), 0.5, 1.55, 0);
    cylinder(hinge, 0.03, 0.03, 0.12, mat('#7A7A70', { metalness: 0.7 }), 0.88, 1.0, 0).rotation.x = Math.PI / 2;
    return hinge;
  };
  makeDoor(-4, 1.15);   // 301호는 조금 열려 있어요
  const doorB = makeDoor(0, 0);
  const doorBBlock = ctx.collider(-0.5, 0.5, CZ - T / 2, CZ + T / 2);
  const doorC = makeDoor(4, 0);
  const doorCBlock = ctx.collider(3.5, 4.5, CZ - T / 2, CZ + T / 2);

  ctx.interact(doorB, {
    prompt: () => s.doorB ? null : s.keyB ? '열쇠로 진료실 문 열기' : '진료실 문 열기',
    use: () => {
      if (!s.keyB) { sound.play('click'); ctx.ui.toast('잠겨 있어요. 오래된 열쇠 구멍이 보여요.'); return; }
      s.doorB = true;
      ctx.inv.remove('keyB');
      doorBBlock.off = true;
      sound.play('creak');
      ctx.anim(tween(doorB, 'rotation', 'y', 1.45, 1.0));
      scare1();
    },
  });
  // 약품실 숫자판
  const padC = box(scene, 0.22, 0.3, 0.04, mat('#1E1E22'), 4.85, 1.35, CZ + T / 2 + 0.02);
  const padCLed = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.04), new THREE.MeshBasicMaterial({ color: '#C0392B' }));
  padCLed.position.set(0, 0.1, 0.021);
  padC.add(padCLed);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box(padC, 0.04, 0.04, 0.01, mat('#5E5E66'), -0.05 + c * 0.05, 0.02 - r * 0.055, 0.02, false);
  ctx.interact(padC, {
    prompt: () => s.doorC ? null : '약품실 숫자판 (4자리)',
    use: () => ctx.ui.keypad({
      title: '약품실 비밀번호',
      length: 4,
      check: (c) => c === DOOR_C_CODE,
      onSuccess: () => {
        s.doorC = true;
        doorCBlock.off = true;
        padCLed.material.color.set('#3FBF6F');
        sound.play('creak');
        ctx.anim(tween(doorC, 'rotation', 'y', 1.45, 1.0));
      },
    }),
  });
  ctx.interact(doorC, { prompt: () => s.doorC ? null : '약품실 문 열기', use: () => ctx.ui.toast('잠겨 있어요. 옆에 숫자판이 있어요.') });

  // ---------- 301호 병실 (서쪽) ----------
  const bedX = -5.0, bedZ0 = -4.95, bedZ1 = -2.95;
  const bedMid = (bedZ0 + bedZ1) / 2;
  const metal = mat('#8A8E88', { metalness: 0.6, roughness: 0.5 });
  box(scene, 0.95, 0.08, bedZ1 - bedZ0, metal, bedX, 0.5, bedMid);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.04, 0.5, 0.04, metal, bedX + a * 0.45, 0.25, bedMid + b * 0.98));
  box(scene, 0.95, 0.5, 0.04, metal, bedX, 0.8, bedZ0 + 0.02);
  box(scene, 0.95, 0.3, 0.04, metal, bedX, 0.7, bedZ1 - 0.02);
  box(scene, 0.9, 0.14, (bedZ1 - bedZ0) - 0.1, mat('#C8C4B4'), bedX, 0.61, bedMid);
  const blanket = box(scene, 0.92, 0.06, 1.1, mat('#7E8A9A'), bedX, 0.7, bedMid + 0.35);
  blanket.rotation.z = 0.05;
  ctx.collider(bedX - 0.48, bedX + 0.48, bedZ0, bedZ1);
  // 베개와 숨긴 열쇠
  const pillow = box(scene, 0.6, 0.12, 0.38, mat('#E0DDD0'), bedX, 0.74, bedZ0 + 0.3);
  const keyB = makeKey(THREE, mat('#B08A3A', { metalness: 0.8, roughness: 0.35 }));
  keyB.position.set(bedX + 0.05, 0.69, bedZ0 + 0.3);
  keyB.visible = false;
  scene.add(keyB);
  ctx.interact(pillow, {
    prompt: () => s.pillow ? null : '베개 들추기',
    use: () => {
      s.pillow = true;
      ctx.anim(slide(pillow.position, 'x', bedX - 0.4, 0.8));
      ctx.anim(tween(pillow, 'rotation', 'z', 0.5, 1.2));
      keyB.visible = true;
      ctx.ui.toast('베개 밑에 낡은 열쇠가 있어요.');
    },
  });
  ctx.interact(keyB, {
    prompt: () => keyB.visible ? '진료실 열쇠 줍기' : null,
    use: () => { keyB.visible = false; s.keyB = true; ctx.inv.add({ id: 'keyB', icon: '🗝️', name: '진료실 열쇠' }); },
  });
  // 환자 기록 (침대 발치)
  const chart = labelPlane('301호\n환자 기록', 0.3, 0.38, { bg: '#EDEBE0', border: '#7A6A4A', size: 52 });
  chart.position.set(bedX, 0.78, bedZ1 + 0.005);
  scene.add(chart);
  ctx.interact(chart, {
    prompt: () => '환자 기록 읽기',
    use: () => {
      s.chartRead = true;
      ctx.ui.note('301호 환자 기록\n\n— 밤마다 복도 끝에서\n   누가 서 있다고 호소함.\n— 진료실 열쇠를 자꾸\n   베개 밑에 숨김. 회수 요망.\n— 불 꺼지면 절대 혼자 나가지 말 것.');
    },
  });
  // 협탁 (서랍 안 퓨즈, 위에 배터리)
  const ntX = -4.25, ntZ = -4.75;
  box(scene, 0.45, 0.6, 0.45, mat('#9A8E78'), ntX, 0.3, ntZ);
  ctx.collider(ntX - 0.23, ntX + 0.23, ntZ - 0.23, ntZ + 0.23);
  const ntDrawer = new THREE.Group();
  ntDrawer.position.set(ntX, 0.45, ntZ + 0.02);
  scene.add(ntDrawer);
  box(ntDrawer, 0.4, 0.13, 0.02, mat('#8A7E68'), 0, 0, 0.215);
  box(ntDrawer, 0.38, 0.01, 0.4, mat('#5A5040'), 0, -0.055, 0);
  cylinder(ntDrawer, 0.012, 0.012, 0.03, metal, 0, 0, 0.235).rotation.x = Math.PI / 2;
  const fuse = new THREE.Group();
  fuse.position.set(0, -0.03, 0.08);
  ntDrawer.add(fuse);
  const glass = cylinder(fuse, 0.018, 0.018, 0.08, new THREE.MeshStandardMaterial({ color: '#CFE8F0', transparent: true, opacity: 0.6 }), 0, 0, 0);
  glass.rotation.z = Math.PI / 2;
  [-0.045, 0.045].forEach((x) => { const c = cylinder(fuse, 0.02, 0.02, 0.015, metal, x, 0, 0); c.rotation.z = Math.PI / 2; });
  hitBox(fuse, 0.16, 0.08, 0.1);
  ctx.interact(ntDrawer, {
    prompt: () => s.drawerA ? null : '협탁 서랍 열기',
    use: () => { s.drawerA = true; sound.play('click'); ctx.anim(slide(ntDrawer.position, 'z', ntZ + 0.3, 0.6)); },
  });
  ctx.interact(fuse, {
    prompt: () => s.drawerA && fuse.visible ? '퓨즈 줍기' : null,
    use: () => { fuse.visible = false; s.fuse = true; ctx.inv.add({ id: 'fuse', icon: '🔌', name: '퓨즈' }); },
  });
  addBattery(ntX + 0.08, 0.6, ntZ - 0.05);
  // 링거 거치대
  cylinder(scene, 0.015, 0.015, 1.8, metal, -3.4, 0.9, -4.6);
  cylinder(scene, 0.2, 0.2, 0.03, metal, -3.4, 0.02, -4.6, 5);
  box(scene, 0.12, 0.2, 0.05, new THREE.MeshStandardMaterial({ color: '#D8E8E0', transparent: true, opacity: 0.5 }), -3.4, 1.65, -4.6);

  // ---------- 진료실 (가운데) ----------
  // 책상 (북쪽 벽 쪽)
  const deskX = 0.9, deskZ = -4.75, deskH = 0.76;
  box(scene, 1.4, 0.05, 0.7, mat('#6A5A48'), deskX, deskH, deskZ);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.05, deskH, 0.05, metal, deskX + a * 0.66, deskH / 2, deskZ + b * 0.31));
  ctx.collider(deskX - 0.7, deskX + 0.7, deskZ - 0.35, deskZ + 0.35);
  const memo = flatPaper('원장의 메모', deskX - 0.35, deskH + 0.03, deskZ + 0.05, 0.1);
  ctx.interact(memo, {
    prompt: () => '메모 읽기',
    use: () => ctx.ui.note('약품실 비밀번호는\n엑스레이에 적어 두었다.\n\n전기가 나가서 안 보이면\n두꺼비집에 퓨즈부터 끼울 것.\n\n— 김 원장'),
  });
  const rx = flatPaper('처방전', deskX + 0.3, deskH + 0.03, deskZ + 0.08, -0.15);
  ctx.interact(rx, {
    prompt: () => '처방전 읽기',
    use: () => ctx.ui.note('처방전\n\n초록 → 빨강 → 파랑\n\n이 순서대로 투약할 것.\n번호는 약병 라벨 참고.'),
  });
  addBattery(deskX + 0.55, deskH + 0.03, deskZ - 0.15);
  // 엑스레이 판 (서쪽 벽, 진료실 쪽 면)
  const xrW = 1.0, xrH = 0.72;
  box(scene, 0.06, xrH + 0.08, xrW + 0.08, mat('#3A3E40'), -2 + T / 2 + 0.03, 1.6, -3.2);
  const xrOff = new THREE.MeshStandardMaterial({ color: '#1A1E20', roughness: 0.3 });
  const xrOn = new THREE.MeshBasicMaterial({ map: xrayTexture() });
  const xr = new THREE.Mesh(new THREE.PlaneGeometry(xrW, xrH), xrOff);
  xr.position.set(-2 + T / 2 + 0.065, 1.6, -3.2);
  xr.rotation.y = Math.PI / 2;
  scene.add(xr);
  const xrLight = new THREE.PointLight(0xcfe6ff, 0, 4, 2);
  xrLight.position.set(-1.5, 1.6, -3.2);
  scene.add(xrLight);
  ctx.interact(xr, {
    prompt: () => '엑스레이 보기',
    use: () => s.power
      ? ctx.ui.note('엑스레이 위에 빨간 펜으로\n숫자가 적혀 있어요.\n\n2  7  4  1')
      : ctx.ui.toast('불이 꺼져 있어서 아무것도 안 보여요.'),
  });
  // 두꺼비집 (북쪽 벽)
  const fb = new THREE.Group();
  fb.position.set(-1.1, 1.5, Z0 + 0.08);
  scene.add(fb);
  box(fb, 0.4, 0.5, 0.12, mat('#6E7270', { metalness: 0.5 }), 0, 0, 0);
  const fbLabel = labelPlane('⚡ 두꺼비집', 0.3, 0.07, { bg: '#E8C040', color: '#1A1A1A', size: 60 });
  fbLabel.position.set(0, 0.19, 0.061);
  fb.add(fbLabel);
  const fbSlots = [-0.1, 0, 0.1].map((x, i) => {
    const sl = cylinder(fb, 0.02, 0.02, 0.09, i === 1 ? mat('#1A1A1A') : new THREE.MeshStandardMaterial({ color: '#CFE8F0', transparent: true, opacity: 0.7 }), x, -0.03, 0.07);
    sl.rotation.x = Math.PI / 2;
    return sl;
  });
  ctx.interact(fb, {
    prompt: () => s.power ? null : s.fuse ? '퓨즈 끼우기' : '두꺼비집 살펴보기',
    use: () => {
      if (!s.fuse) { ctx.ui.toast('퓨즈 세 칸 중 가운데 하나가 비어 있어요.'); return; }
      s.power = true;
      ctx.inv.remove('fuse');
      fbSlots[1].material = new THREE.MeshStandardMaterial({ color: '#CFE8F0', emissive: '#FFE8A0', emissiveIntensity: 0.6 });
      sound.play('zap');
      // 엑스레이 판이 깜빡이다 켜져요
      let t = 0;
      ctx.anim((dt) => {
        t += dt;
        const on = t > 1.2 || Math.sin(t * 40) > 0.3;
        xr.material = on ? xrOn : xrOff;
        xrLight.intensity = on ? 3 : 0;
        return t > 1.2;
      });
      ctx.ui.toast('지직… 어딘가에 불이 들어왔어요.');
    },
  });
  // 진찰대
  box(scene, 0.7, 0.6, 1.8, mat('#4A5A50'), 1.3, 0.3, -2.6);
  box(scene, 0.72, 0.08, 1.82, mat('#2E3A34'), 1.3, 0.64, -2.6);
  ctx.collider(0.95, 1.65, -3.5, -1.7);

  // ---------- 약품실 (동쪽) ----------
  // 약장 (북쪽 벽)
  const shX = 3.9, shZ = Z0 + 0.22;
  const shelfMat = mat('#C8C8BC', { metalness: 0.3 });
  box(scene, 1.9, 1.9, 0.04, shelfMat, shX, 0.95, Z0 + 0.02);
  [0.05, 0.6, 1.15, 1.7, 1.9].forEach((y) => box(scene, 1.9, 0.03, 0.4, shelfMat, shX, y, shZ));
  [-0.95, 0.95].forEach((dx) => box(scene, 0.03, 1.9, 0.4, shelfMat, shX + dx, 0.95, shZ));
  ctx.collider(shX - 0.97, shX + 0.97, Z0, shZ + 0.2);
  const bottles = [
    { color: '#3FA05A', name: '초록', num: 9, x: -0.55, y: 1.15 },
    { color: '#C0392B', name: '빨강', num: 6, x: 0.45, y: 0.6 },
    { color: '#2F6DB5', name: '파랑', num: 3, x: 0.1, y: 1.15 },
    { color: '#E0C040', name: '노랑', num: 1, x: -0.2, y: 0.6 },
    { color: '#7A4A9A', name: '보라', num: 4, x: 0.55, y: 1.15 },
    { color: '#E8E8E0', name: '흰', num: 7, x: -0.6, y: 0.6 },
  ];
  bottles.forEach((b) => {
    const g = new THREE.Group();
    g.position.set(shX + b.x, b.y + 0.015, shZ + 0.05);
    scene.add(g);
    cylinder(g, 0.07, 0.07, 0.24, mat(b.color, { roughness: 0.25 }), 0, 0.12, 0);
    cylinder(g, 0.035, 0.035, 0.06, mat('#E8E8E0'), 0, 0.27, 0);
    const lab = labelPlane(String(b.num), 0.09, 0.09, { bg: '#F4F1E6', size: 170, weight: 'bold' });
    lab.position.set(0, 0.12, 0.072);
    g.add(lab);
    hitBox(g, 0.18, 0.34, 0.18, 0, 0.15, 0);
    ctx.interact(g, { prompt: () => '약병 보기', use: () => ctx.ui.toast(b.name + ' 약병이에요. 라벨에 ' + b.num + '번이라고 쓰여 있어요.') });
  });
  // 약품 냉장고 (동쪽 벽)
  const frZ = -3.0, frW = 0.8, frH = 1.8, frD = 0.6;
  const frX = X1 - frD / 2;
  const white = mat('#D8DCD8', { roughness: 0.4 });
  box(scene, 0.03, frH, frW, white, X1 - 0.015, frH / 2, frZ);
  box(scene, frD, 0.03, frW, white, frX, frH, frZ);
  box(scene, frD, 0.03, frW, white, frX, 0.015, frZ);
  box(scene, frD, frH, 0.03, white, frX, frH / 2, frZ - frW / 2);
  box(scene, frD, frH, 0.03, white, frX, frH / 2, frZ + frW / 2);
  box(scene, frD - 0.04, 0.02, frW - 0.06, mat('#A8B0B0'), frX, 1.0, frZ);
  ctx.collider(X1 - frD, X1, frZ - frW / 2, frZ + frW / 2);
  const frLight = new THREE.PointLight(0xd8f0ff, 0, 2.5, 2);
  frLight.position.set(frX, 1.5, frZ);
  scene.add(frLight);
  const frDoor = new THREE.Group();
  frDoor.position.set(X1 - frD, 0, frZ + frW / 2);
  scene.add(frDoor);
  box(frDoor, 0.05, frH, frW, white, -0.025, frH / 2, -frW / 2);
  box(frDoor, 0.04, 0.5, 0.04, metal, -0.07, 1.1, -frW + 0.08);
  const frRedCross = labelPlane('✚ 약품', 0.36, 0.16, { bg: '#D8DCD8', color: '#B03030', size: 90 });
  frRedCross.rotation.y = -Math.PI / 2;
  frRedCross.position.set(-0.052, 1.5, -frW / 2);
  frDoor.add(frRedCross);
  const frPad = box(frDoor, 0.02, 0.18, 0.14, mat('#1E1E22'), -0.06, 1.2, -frW / 2);
  const frLed = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.03), new THREE.MeshBasicMaterial({ color: '#C0392B' }));
  frLed.rotation.y = -Math.PI / 2;
  frLed.position.set(-0.011, 0.06, 0);
  frPad.add(frLed);
  const card = new THREE.Group();
  card.position.set(frX, 1.03, frZ);
  scene.add(card);
  box(card, 0.12, 0.005, 0.085, mat('#E8E8E8'), 0, 0, 0);
  box(card, 0.12, 0.006, 0.02, mat('#2F6DB5'), 0, 0, -0.025);
  hitBox(card, 0.24, 0.1, 0.2);
  ctx.interact(frDoor, {
    prompt: () => s.fridge ? null : '약품 냉장고 열기 (3자리)',
    use: () => ctx.ui.keypad({
      title: '냉장고 비밀번호',
      length: 3,
      check: (c) => c === FRIDGE_CODE,
      onSuccess: () => {
        s.fridge = true;
        frLed.material.color.set('#3FBF6F');
        frLight.intensity = 4;
        ctx.anim(tween(frDoor, 'rotation', 'y', 1.6, 1.4));
      },
    }),
  });
  ctx.interact(card, {
    prompt: () => s.fridge && card.visible ? '카드키 줍기' : null,
    use: () => {
      card.visible = false;
      s.card = true;
      ctx.inv.add({ id: 'card', icon: '💳', name: '카드키' });
      scare2();
    },
  });

  // ---------- 복도와 비상구 ----------
  // 휠체어
  const wc = new THREE.Group();
  wc.position.set(2.6, 0, 0.65);
  wc.rotation.y = -0.6;
  scene.add(wc);
  box(wc, 0.5, 0.05, 0.45, mat('#2A2A2A'), 0, 0.5, 0);
  box(wc, 0.5, 0.45, 0.04, mat('#2A2A2A'), 0, 0.75, 0.22);
  [-0.28, 0.28].forEach((x) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 8, 24), metal);
    w.position.set(x, 0.3, 0);
    w.rotation.y = Math.PI / 2;
    wc.add(w);
  });
  ctx.collider(2.25, 2.95, 0.3, 1.0);
  // 깨진 천장등 (가끔 깜빡여요)
  const lamps = [-3, 1, 4.6].map((x) => {
    const tube = box(scene, 1.0, 0.05, 0.15, new THREE.MeshStandardMaterial({ color: '#CCCCC0', emissive: '#E8F0FF', emissiveIntensity: 0 }), x, H - 0.04, 0, false);
    const l = new THREE.PointLight(0xdfe8ff, 0, 6, 2);
    l.position.set(x, H - 0.2, 0);
    scene.add(l);
    return { tube, l };
  });
  const setLamp = (i, v) => { lamps[i].l.intensity = v * 14; lamps[i].tube.material.emissiveIntensity = v * 1.5; };
  // 비상구
  const exitSign = labelPlane('비상구', 0.7, 0.24, { bg: '#1E8A4A', color: '#F4FFF4', size: 110, font: "'Jua', sans-serif", basic: true });
  exitSign.position.set(X1 - 0.01, 2.45, 0);
  exitSign.rotation.y = -Math.PI / 2;
  scene.add(exitSign);
  const exitGlow = new THREE.PointLight(0x40ff80, 1.6, 4, 2);
  exitGlow.position.set(X1 - 0.4, 2.3, 0);
  scene.add(exitGlow);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshBasicMaterial({ color: '#E8EEF2' }));
  outside.position.set(X1 + 0.6, 1.3, 0);
  outside.rotation.y = -Math.PI / 2;
  scene.add(outside);
  const exitL = new THREE.Group(); exitL.position.set(X1 - 0.03, 0, -0.65); scene.add(exitL);
  const exitR = new THREE.Group(); exitR.position.set(X1 - 0.03, 0, 0.65); scene.add(exitR);
  const exitMat = mat('#7A8A80', { metalness: 0.5, roughness: 0.5 });
  box(exitL, 0.06, 2.2, 0.65, exitMat, 0, 1.1, 0.325);
  box(exitR, 0.06, 2.2, 0.65, exitMat, 0, 1.1, -0.325);
  box(exitL, 0.05, 0.05, 0.5, metal, -0.06, 1.05, 0.33);
  box(exitR, 0.05, 0.05, 0.5, metal, -0.06, 1.05, -0.33);
  const reader = box(scene, 0.04, 0.2, 0.12, mat('#1E1E22'), X1 - 0.02, 1.3, 0.95);
  const readerLed = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), new THREE.MeshBasicMaterial({ color: '#C0392B' }));
  readerLed.rotation.y = -Math.PI / 2;
  readerLed.position.set(-0.021, 0.07, 0);
  reader.add(readerLed);
  ctx.interact(reader, {
    prompt: () => s.exit ? null : s.card ? '카드키 대기' : '카드 단말기 보기',
    use: () => {
      if (!s.card) { ctx.ui.toast('빨간 불이 깜빡여요. 카드키가 필요해요.'); return; }
      s.exit = true;
      ctx.inv.remove('card');
      readerLed.material.color.set('#3FBF6F');
      sound.play('unlock');
      later(400, () => sound.play('door'));
      ctx.anim(tween(exitL, 'rotation', 'y', 1.4, 1.2));
      ctx.anim(tween(exitR, 'rotation', 'y', -1.4, 1.2));
      later(1500, ctx.finish);
    },
  });
  [exitL, exitR].forEach((d) => ctx.interact(d, { prompt: () => s.exit ? null : '비상구 밀기', use: () => ctx.ui.toast('꿈쩍도 안 해요. 옆에 카드 단말기가 있어요.') }));

  // ---------- 놀래키기 ----------
  // 빛을 받지 않는 새까만 실루엣이라 손전등에 비춰도 그림자처럼 보여요
  const figure = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: '#000000' });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.25, 4, 12), dark);
  body.position.y = 0.95;
  body.scale.z = 0.7;
  figure.add(body);
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.95, 4, 8), dark);
    arm.position.set(side * 0.22, 1.05, 0);
    arm.rotation.z = side * 0.08;
    figure.add(arm);
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), dark);
  head.scale.set(0.9, 1.35, 0.95);
  head.position.set(0.03, 1.86, 0);
  head.rotation.z = -0.35;
  figure.add(head);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#D8D8C8', transparent: true, opacity: 0.85 });
  [-0.045, 0.045].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), eyeMat); e.position.set(0.03 + x, 1.88 - x * 0.35, 0.14); figure.add(e); });
  figure.name = 'figure';
  figure.visible = false;
  scene.add(figure);
  const showFigure = (x, z, ms) => {
    figure.position.set(x, 0, z);
    const p = ctx.player();
    figure.rotation.y = Math.atan2(p.x - x, p.z - z);
    figure.visible = true;
    later(ms, () => { figure.visible = false; });
  };

  // 바라보는 방향으로 d m 앞 (바닥 기준)
  const ahead = (d) => {
    const p = ctx.player();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    return [p.x + dir.x * d, p.z + dir.z * d];
  };

  // ① 진료실 문이 열리면 문 안쪽에 무언가 서 있다가, 불이 꺼졌다 켜지면 사라져요
  function scare1() {
    if (!ctx.scare) { later(700, () => sound.play('creak')); return; }
    later(700, () => {
      showFigure(0.1, -2.5, 420);
      sound.play('bang');
      later(420, () => { blackout = 0.5; });
    });
  }
  function scare2() {
    if (!ctx.scare) {
      later(600, () => { sound.play('whisper'); ctx.ui.toast('어디선가 속삭이는 소리가 들렸어요…'); });
      return;
    }
    frLight.intensity = 0;
    blackout = 1.1;
    sound.play('whisper');
    later(1100, () => {
      // 불이 돌아오면 바로 눈앞에 서 있어요
      const [x, z] = ahead(0.75);
      showFigure(x, z, 500);
      sound.play('sting');
    });
  }

  ctx.setGoal('불 꺼진 병원에 혼자 남았어요. 비상구로 나가요.');

  // ---------- 배터리 ----------
  function addBattery(x, y, z) {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.rotation.z = Math.PI / 2;
    scene.add(b);
    cylinder(b, 0.018, 0.018, 0.07, mat('#C8A030', { metalness: 0.5 }), 0, 0, 0);
    cylinder(b, 0.019, 0.019, 0.025, mat('#2A2A2A'), 0, -0.025, 0);
    b.position.y += 0.018;
    hitBox(b, 0.14, 0.14, 0.14);
    ctx.interact(b, {
      prompt: () => b.visible ? '건전지 줍기' : null,
      use: () => {
        b.visible = false;
        battery = Math.min(100, battery + 45);
        sound.play('pickup');
        ctx.ui.toast('손전등에 건전지를 갈아 끼웠어요. (+45%)');
      },
    });
  }
  function flatPaper(title, x, y, z, rot) {
    const p = labelPlane(title, 0.24, 0.17, { bg: '#EAE6D6', size: 34 });
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = rot;
    p.position.set(x, y, z);
    scene.add(p);
    return p;
  }

  let flick = 0, ambientT = 4;
  return {
    update(dt) {
      battery = Math.max(0, battery - DRAIN * dt);
      let k = 1;
      if (battery <= 0) k = 0.06;
      else if (battery < 20) {
        flick -= dt;
        if (flick < 0) flick = Math.random() * 0.6;
        k = flick < 0.08 ? 0.15 : 0.55 + battery / 50;
      }
      if (blackout > 0) { blackout -= dt; k = 0; }
      torch.intensity = 45 * k;
      ctx.setStatus(battery <= 0 ? '🔦 배터리 없음' : '🔦 손전등 ' + Math.ceil(battery) + '%');
      // 가끔 복도 등이 지직거려요 (놀래키기와 상관없는 분위기)
      ambientT -= dt;
      if (ambientT < 0) {
        ambientT = 8 + Math.random() * 10;
        const i = Math.floor(Math.random() * 2);
        let t = 0;
        ctx.anim((d) => { t += d; setLamp(i, Math.random() < 0.5 ? 0.35 : 0); if (t > 0.5) { setLamp(i, 0); return true; } return false; });
      }
    },
    hint() {
      if (!s.chartRead) return '301호 침대 발치의 환자 기록을 읽어 보세요.';
      if (!s.keyB) return '환자가 열쇠를 숨기는 곳… 베개를 들춰 보세요.';
      if (!s.doorB) return '가운데 진료실 문을 열쇠로 열어요.';
      if (!s.fuse) return '301호 침대 옆 협탁 서랍에 퓨즈가 있어요.';
      if (!s.power) return '진료실 북쪽 벽 두꺼비집의 빈 칸에 퓨즈를 끼워요.';
      if (!s.doorC) return '불이 들어온 엑스레이에 적힌 숫자가 약품실 문 비밀번호예요.';
      if (!s.fridge) return '처방전의 색 순서대로 약병 라벨 번호를 이어서 냉장고에 눌러요.';
      if (!s.card) return '냉장고 안 카드키를 챙겨요.';
      return '복도 끝 비상구 옆 카드 단말기에 카드키를 대요.';
    },
    dispose() { timers.forEach(clearTimeout); },
  };
}

function xrayTexture() {
  return canvasTexture(400, 288, (g, w, h) => {
    g.fillStyle = '#C8D8E0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#20282E'; g.fillRect(14, 14, w - 28, h - 28);
    g.strokeStyle = 'rgba(220,235,240,.85)'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w / 2, 30); g.lineTo(w / 2, h - 30); g.stroke();
    for (let i = 0; i < 6; i++) {
      const y = 60 + i * 30;
      g.beginPath(); g.ellipse(w / 2 - 70, y, 70, 18, -0.2, Math.PI * 0.95, Math.PI * 1.9); g.stroke();
      g.beginPath(); g.ellipse(w / 2 + 70, y, 70, 18, 0.2, Math.PI * 1.1, Math.PI * 2.05); g.stroke();
    }
    g.fillStyle = '#E03A30';
    g.font = "bold 58px 'Jua', sans-serif";
    g.textAlign = 'center';
    g.fillText('2 7 4 1', w / 2, h - 46);
  });
}

function makeKey(THREE, material) {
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
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.x = 0.05;
  k.add(hit);
  return k;
}
