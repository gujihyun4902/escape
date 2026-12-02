// 난이도 상 — 불 꺼진 폐병원 (공포, 방 7개 + 복도 두 개)
// 복도 A(동서, 출구는 동쪽 끝 비상구) · 복도 B(남북)
// 북쪽 줄: 301호, 302호, 진료실 / 그 안쪽: 수술실, 약품실 / 복도 B 동쪽: 간호사실, 보일러실
// 두 갈래가 마지막에 합쳐져요.
// ① 카드키: 환자 기록 → 베개 밑 진료실 열쇠 → 진료실(놀래키기 ①) → 301호 협탁 퓨즈 → 두꺼비집
//    → 뒤집힌 엑스레이 2741 → 약품실 → 처방전 초록·빨강·파랑 = 963 (초록 '폐기' 2번은 미끼) → 냉장고
//    → 수술실 열쇠(놀래키기 ②) → 수술 기록 23:40 + 4시간 = 0340 → 수술실 약장 → 비상구 카드키
// ② 전기: 301호 바닥 꾸깃한 쪽지(304→301→304→302) → 간호사실 호출 버튼 → 열쇠함 → 302호 열쇠
//    → 302호 벽 긁힌 자국 3·7·5 → 곰 인형 지퍼 375 → 보일러실 열쇠 → 간호사실 화이트보드(▼▲▲▼)
//    → 보일러실 차단기 → 전기 들어옴(놀래키기 ③)
// 출구: 전기 + 카드키로 비상구
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const X0 = -8, X1 = 10, Z0 = -10, Z1 = 1.2, H = 3.0;
const DRAIN = 0.12;                    // 배터리 닳는 속도 (%/초)

export default {
  id: 'hospital',
  level: '상',
  name: '불 꺼진 폐병원',
  desc: '공포 · 손전등 · 방 7개 · 퍼즐 10개 · 50~70분',
  ready: true,
  scary: true,
  goal: '병원에서 나가기',
  ambient: 'hospital',
  maxHints: 1,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -7.2, z: 0, yaw: -Math.PI / 2 },
  rooms: [
    { name: '복도', x0: -8, x1: 10, z0: -1.2, z1: 1.2 },
    { name: '복도', x0: 4, x1: 6.4, z0: -10, z1: -1.2 },
    { name: '301호', x0: -8, x1: -4, z0: -5.2, z1: -1.2 },
    { name: '302호', x0: -4, x1: 0, z0: -5.2, z1: -1.2 },
    { name: '진료실', x0: 0, x1: 4, z0: -5.2, z1: -1.2 },
    { name: '약품실', x0: 0, x1: 4, z0: -10, z1: -5.2 },
    { name: '수술실', x0: -8, x1: 0, z0: -10, z1: -5.2 },
    { name: '간호사실', x0: 6.4, x1: 10, z0: -6, z1: -1.2 },
    { name: '보일러실', x0: 6.4, x1: 10, z0: -10, z1: -6 },
  ],
  build,
};

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const s = { chart: false, pillow: false, keyB: false, fuse: false, fusebox: false, keyOR: false, card: false, callPaper: false, key302: false, teddy: false, keyBoiler: false, power: false, exit: false };
  let battery = 100;
  let blackout = 0;
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  scene.background = new THREE.Color('#020203');
  scene.fog = new THREE.FogExp2(0x020203, 0.085);

  // ---------- 빛: 손전등 ----------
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
  const wallMat = (len) => mat(0xffffff, { map: wallTex(Math.max(1, len / 2.5)) });
  const floorTex = canvasTexture(256, 256, (g, w, h) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#6E6E68' : '#A8A89E'; g.fillRect(x * 32, y * 32, 32, 32); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(40,30,20,.25)'; g.beginPath(); g.arc((i * 71) % w, (i * 113) % h, 6 + (i % 5) * 5, 0, Math.PI * 2); g.fill(); }
  }, [18, 11]);
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: floorTex }));
  B.floor(X0, Z0, X1, Z1, mat('#5A5E58'), H, true);

  // ---------- 벽 ----------
  B.wall('x', Z1, X0, X1, wallMat);
  B.wall('x', Z0, X0, X1, wallMat);
  B.wall('z', X0, Z0, Z1, wallMat);
  B.wall('z', X1, Z0, Z1, wallMat, [{ at: 0, w: 1.3, h: 2.2 }]);
  B.wall('x', -1.2, X0, 4, wallMat, [{ at: -6, w: 1 }, { at: -2, w: 1 }, { at: 2, w: 1 }]);
  B.wall('x', -1.2, 6.4, X1, wallMat);
  B.wall('z', -4, -5.2, -1.2, wallMat);
  B.wall('z', 0, -5.2, -1.2, wallMat);
  B.wall('x', -5.2, X0, 4, wallMat);
  B.wall('z', 4, Z0, -1.2, wallMat, [{ at: -7.5, w: 1 }]);
  B.wall('z', 0, Z0, -5.2, wallMat, [{ at: -7.5, w: 1 }]);
  B.wall('z', 6.4, Z0, -1.2, wallMat, [{ at: -3.5, w: 1.2, h: 2.3 }, { at: -8, w: 1 }]);
  B.wall('x', -6, 6.4, X1, wallMat);

  const doorMat = mat('#B8B8A8', { roughness: 0.7 });
  const metal = mat('#8A8E88', { metalness: 0.6, roughness: 0.5 });
  const white = mat('#D8DCD8', { roughness: 0.4 });

  // 명패
  B.sign('301호', -6, 2.35, -1.13, '+z');
  B.sign('302호', -2, 2.35, -1.13, '+z');
  B.sign('진료실', 2, 2.35, -1.13, '+z');
  B.sign('약품실', 4.07, 2.35, -7.5, '+x');
  B.sign('간호사실', 6.33, 2.5, -3.5, '-x', 0.7);
  B.sign('보일러실', 6.33, 2.35, -8, '-x', 0.7);
  B.sign('수술실', 0.07, 2.35, -7.5, '+x');

  // ---------- 천장등 (가끔 지직거리고, 전기가 들어오면 켜져요) ----------
  const lamps = [[-6, 0], [-2, 0], [2, 0], [7, 0], [5.2, -4], [5.2, -8]].map(([x, z]) => {
    const tube = box(scene, 1.0, 0.05, 0.15, new THREE.MeshStandardMaterial({ color: '#CCCCC0', emissive: '#E8F0FF', emissiveIntensity: 0 }), x, H - 0.04, z, false);
    if (z !== 0) tube.rotation.y = Math.PI / 2;
    const l = new THREE.PointLight(0xdfe8ff, 0, 6, 2);
    l.position.set(x, H - 0.2, z);
    scene.add(l);
    return { tube, l };
  });
  const setLamp = (i, v) => { lamps[i].l.intensity = v * 14; lamps[i].tube.material.emissiveIntensity = v * 1.5; };

  // ---------- 손전등 건전지 ----------
  function addBattery(x, y, z) {
    const b = new THREE.Group();
    b.position.set(x, y + 0.018, z);
    b.rotation.z = Math.PI / 2;
    scene.add(b);
    cylinder(b, 0.018, 0.018, 0.07, mat('#C8A030', { metalness: 0.5 }), 0, 0, 0);
    cylinder(b, 0.019, 0.019, 0.025, mat('#2A2A2A'), 0, -0.025, 0);
    hitBox(b, 0.14, 0.14, 0.14);
    ctx.interact(b, {
      prompt: () => b.visible ? '건전지 줍기' : null,
      use: () => { b.visible = false; battery = Math.min(100, battery + 45); sound.play('pickup'); ctx.ui.toast('손전등 건전지를 갈아 끼웠어요. (+45%)'); },
    });
    return b;
  }

  // ====================== 301호 (x −8~−4) ======================
  B.door({ axis: 'x', at: -6, fixed: -1.2, material: doorMat, opensTo: '-z', startOpen: 0.75 });
  const bedX = -7.0, bedZ0 = -5.1, bedZ1 = -3.1, bedMid = (bedZ0 + bedZ1) / 2;
  hospitalBed(bedX, bedZ0, bedZ1);
  const pillow = box(scene, 0.6, 0.12, 0.38, mat('#E0DDD0'), bedX, 0.74, bedZ0 + 0.3);
  pillow.name = 'pillow';
  const keyB = keyMesh('#B08A3A');
  keyB.position.set(bedX + 0.05, 0.69, bedZ0 + 0.3);
  keyB.visible = false;
  keyB.name = 'keyB';
  scene.add(keyB);
  ctx.interact(pillow, {
    prompt: () => s.pillow ? null : '베개 들추기',
    use: () => { s.pillow = true; ctx.anim(slide(pillow.position, 'x', bedX - 0.4, 0.8)); ctx.anim(tween(pillow, 'rotation', 'z', 0.5, 1.2)); keyB.visible = true; ctx.ui.toast('베개 밑에 뭔가 있어요.'); },
  });
  B.item(keyB, { id: 'keyB', name: '진료실 열쇠', icon: '🗝️', onTake: () => { s.keyB = true; } });
  const chart = labelPlane('301호\n환자 기록', 0.3, 0.38, { bg: '#EDEBE0', border: '#7A6A4A', size: 52 });
  chart.position.set(bedX, 0.78, bedZ1 + 0.005);
  chart.name = 'chart';
  scene.add(chart);
  B.readable(chart, '환자 기록 읽기', '301호 환자 기록\n\n— 밤마다 복도 끝에서\n   누가 서 있다고 호소함.\n— 진료실에서 무언가를 훔쳐 와\n   잘 때 머리 밑에 두고 잠.\n— 불 꺼지면 절대 혼자 나가지 말 것.', () => { s.chart = true; });
  // 협탁 (서랍에 퓨즈)
  const ntX = -6.15, ntZ = -4.85;
  box(scene, 0.45, 0.6, 0.45, mat('#9A8E78'), ntX, 0.3, ntZ);
  ctx.collider(ntX - 0.23, ntX + 0.23, ntZ - 0.23, ntZ + 0.23);
  const ntDrawer = new THREE.Group();
  ntDrawer.position.set(ntX, 0.45, ntZ + 0.02);
  ntDrawer.name = 'ntDrawer';
  scene.add(ntDrawer);
  box(ntDrawer, 0.4, 0.13, 0.02, mat('#8A7E68'), 0, 0, 0.215);
  box(ntDrawer, 0.38, 0.01, 0.4, mat('#5A5040'), 0, -0.055, 0);
  const fuse = new THREE.Group();
  fuse.position.set(0, -0.03, 0.08);
  fuse.name = 'fuse';
  ntDrawer.add(fuse);
  cylinder(fuse, 0.018, 0.018, 0.08, new THREE.MeshStandardMaterial({ color: '#CFE8F0', transparent: true, opacity: 0.6 }), 0, 0, 0).rotation.z = Math.PI / 2;
  [-0.045, 0.045].forEach((x) => { cylinder(fuse, 0.02, 0.02, 0.015, metal, x, 0, 0).rotation.z = Math.PI / 2; });
  hitBox(fuse, 0.16, 0.08, 0.1);
  let ntOpen = false;
  ctx.interact(ntDrawer, { prompt: () => ntOpen ? null : '서랍 열기', use: () => { ntOpen = true; sound.play('click'); ctx.anim(slide(ntDrawer.position, 'z', ntZ + 0.3, 0.6)); } });
  B.item(fuse, { id: 'fuse', name: '퓨즈', icon: '🔌', when: () => ntOpen, onTake: () => { s.fuse = true; } });
  addBattery(ntX + 0.08, 0.6, ntZ - 0.05).name = 'bat1';
  // 꾸깃한 쪽지 (바닥)
  const crumpled = paperMesh('꾸깃한 쪽지', -5.0, 0.004, -2.6, 0.7, '#D8D4C4', 0.2, 0.15);
  crumpled.name = 'callPaper';
  scene.add(crumpled);
  B.readable(crumpled, '쪽지 읽기', '(삐뚤빼뚤한 글씨)\n\n무서울 때 간호사 부르는 법\n\n304 → 301 → 304 → 302', () => { s.callPaper = true; });
  ivStand(-4.6, -4.7);

  // ====================== 302호 (x −4~0) ======================
  B.door({ axis: 'x', at: -2, fixed: -1.2, material: doorMat, opensTo: '-z', lock: { key: 'key302' } });
  hospitalBed(-1.0, -5.1, -3.1);
  // 곰 인형 (지퍼 자물쇠 3자리)
  const teddy = new THREE.Group();
  teddy.position.set(-1.0, 0.68, -3.7);
  teddy.rotation.y = Math.PI;
  teddy.name = 'teddy';
  scene.add(teddy);
  const fur = mat('#8A6A4A', { roughness: 1 });
  const sph = (r, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), fur); m.position.set(x, y, z); teddy.add(m); return m; };
  sph(0.14, 0, 0.14, 0); sph(0.1, 0, 0.33, 0); sph(0.04, -0.07, 0.41, 0); sph(0.04, 0.07, 0.41, 0);
  sph(0.05, -0.14, 0.17, 0.04); sph(0.05, 0.14, 0.17, 0.04); sph(0.055, -0.07, 0.03, 0.08); sph(0.055, 0.07, 0.03, 0.08);
  [-0.035, 0.035].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), mat('#111')); e.position.set(x, 0.35, -0.09); teddy.add(e); });
  box(teddy, 0.012, 0.16, 0.01, mat('#C8C8C0', { metalness: 0.7 }), 0, 0.14, -0.14, false);
  hitBox(teddy, 0.34, 0.5, 0.3, 0, 0.2, 0);
  const keyBoiler = keyMesh('#6A6A72');
  keyBoiler.position.set(-0.75, 0.7, -3.75);
  keyBoiler.visible = false;
  keyBoiler.name = 'keyBoiler';
  scene.add(keyBoiler);
  ctx.interact(teddy, {
    prompt: () => s.teddy ? null : '곰 인형 살펴보기',
    use: () => ctx.ui.keypad({
      title: '인형 지퍼 자물쇠', length: 3, check: (c) => c === '375',
      onSuccess: () => { s.teddy = true; keyBoiler.visible = true; ctx.ui.toast('인형 배 속에서 열쇠가 나왔어요.'); },
    }),
  });
  B.item(keyBoiler, { id: 'keyBoiler', name: '보일러실 열쇠', icon: '🗝️', onTake: () => { s.keyBoiler = true; } });
  // 벽에 긁힌 자국 (북쪽 벽)
  const scratches = B.plate(canvasTexture(400, 200, (g, w, h) => {
    g.fillStyle = '#8E9A8E'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2A1A14'; g.lineWidth = 5; g.lineCap = 'round';
    const group = (x0, n) => {
      for (let i = 0; i < n; i++) {
        const k = i % 5;
        const gx = x0 + Math.floor(i / 5) * 58;
        if (k === 4) { g.beginPath(); g.moveTo(gx - 6, 120); g.lineTo(gx + 42, 70); g.stroke(); }
        else { g.beginPath(); g.moveTo(gx + k * 10, 60 + (i % 2) * 4); g.lineTo(gx + k * 10 + 2, 130); g.stroke(); }
      }
    };
    group(20, 3); group(110, 7); group(270, 5);
    g.fillStyle = '#5A1A14'; g.font = "26px 'Gowun Dodum', sans-serif"; g.fillText('엄마 보고 싶어', 120, 180);
  }), 1.0, 0.5, -2.4, 1.35, -5.13, '+z');
  scratches.name = 'scratches';
  B.look(scratches, '벽 살펴보기', '벽에 손톱으로 긁은 자국이 세 무더기 있어요.');
  addBattery(-3.5, 0.45, -1.7).name = 'bat2';
  box(scene, 0.45, 0.45, 0.45, mat('#6A6A62'), -3.5, 0.225, -1.7);

  // ====================== 진료실 (x 0~4, z −5.2~−1.2) ======================
  const doorB = B.door({ axis: 'x', at: 2, fixed: -1.2, material: doorMat, opensTo: '-z', lock: { key: 'keyB' }, onOpen: () => scare1() });
  doorB.hinge.name = 'doorB';
  const deskX = 2.9, deskZ = -4.75, deskH = 0.76;
  box(scene, 1.4, 0.05, 0.7, mat('#6A5A48'), deskX, deskH, deskZ);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.05, deskH, 0.05, metal, deskX + a * 0.66, deskH / 2, deskZ + b * 0.31));
  ctx.collider(deskX - 0.7, deskX + 0.7, deskZ - 0.35, deskZ + 0.35);
  const memo = paperMesh('원장의 메모', deskX - 0.35, deskH + 0.03, deskZ + 0.05, 0.1, '#EAE6D6', 0.24, 0.17);
  memo.name = 'memo';
  scene.add(memo);
  B.readable(memo, '메모 읽기', '약품실 비밀번호는\n엑스레이에 적어 두었다.\n\n전기가 나가서 안 보이면\n두꺼비집에 퓨즈부터 끼울 것.\n\n— 김 원장');
  const rx = paperMesh('처방전', deskX + 0.3, deskH + 0.03, deskZ + 0.08, -0.15, '#EAE6D6', 0.24, 0.17);
  rx.name = 'rx';
  scene.add(rx);
  B.readable(rx, '처방전 읽기', '처방전\n\n초록 → 빨강 → 파랑\n\n이 순서대로 투약할 것.\n폐기 약은 절대 쓰지 말 것.');
  addBattery(deskX + 0.55, deskH + 0.03, deskZ - 0.15).name = 'bat3';
  // 엑스레이 (서쪽 벽, 진료실 쪽)
  box(scene, 0.06, 0.8, 1.08, mat('#3A3E40'), 0.06 + 0.03, 1.6, -3.2);
  const xrOff = new THREE.MeshStandardMaterial({ color: '#1A1E20', roughness: 0.3 });
  const xrOn = new THREE.MeshBasicMaterial({ map: xrayTexture() });
  const xr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.72), xrOff);
  xr.position.set(0.06 + 0.065, 1.6, -3.2);
  xr.rotation.y = Math.PI / 2;
  xr.name = 'xray';
  scene.add(xr);
  const xrLight = new THREE.PointLight(0xcfe6ff, 0, 4, 2);
  xrLight.position.set(0.6, 1.6, -3.2);
  scene.add(xrLight);
  B.look(xr, '엑스레이 보기', () => s.fusebox ? '필름이 좌우로 뒤집혀 걸려 있는 것 같아요.' : '불이 꺼져 있어서 아무것도 안 보여요.');
  // 두꺼비집 (북쪽 벽)
  const fb = new THREE.Group();
  fb.position.set(0.9, 1.5, -5.2 + 0.06 + 0.06);
  fb.name = 'fusebox';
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
    prompt: () => s.fusebox ? null : '두꺼비집 열기',
    use: () => {
      if (!ctx.inv.has('fuse')) { ctx.ui.toast('퓨즈 한 칸이 비어 있어요.'); return; }
      s.fusebox = true;
      ctx.inv.remove('fuse');
      fbSlots[1].material = new THREE.MeshStandardMaterial({ color: '#CFE8F0', emissive: '#FFE8A0', emissiveIntensity: 0.6 });
      sound.play('zap');
      let t = 0;
      ctx.anim((dt) => { t += dt; const on = t > 1.2 || Math.sin(t * 40) > 0.3; xr.material = on ? xrOn : xrOff; xrLight.intensity = on ? 3 : 0; return t > 1.2; });
      ctx.ui.toast('지직… 어딘가에 불이 들어왔어요.');
    },
  });
  box(scene, 0.7, 0.6, 1.8, mat('#4A5A50'), 3.3, 0.3, -2.6);
  box(scene, 0.72, 0.08, 1.82, mat('#2E3A34'), 3.3, 0.64, -2.6);
  ctx.collider(2.95, 3.65, -3.5, -1.7);

  // ====================== 약품실 (x 0~4, z −10~−5.2) ======================
  B.door({ axis: 'z', at: -7.5, fixed: 4, material: doorMat, opensTo: '-x', lock: { code: ['2741'], title: '약품실 비밀번호' }, prompt: '숫자판 누르기' });
  const padC = box(scene, 0.04, 0.3, 0.22, mat('#1E1E22'), 4.08, 1.35, -6.7);
  const padLed = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.04), new THREE.MeshBasicMaterial({ color: '#C0392B' }));
  padLed.position.set(0.021, 0.1, 0); padLed.rotation.y = Math.PI / 2;
  padC.add(padLed);
  // 약장 (남쪽 벽, 약품실 쪽 면을 봐요)
  const shelf = new THREE.Group();
  shelf.position.set(2.0, 0, -5.2 - 0.06);
  shelf.rotation.y = Math.PI;
  scene.add(shelf);
  const shelfMat = mat('#C8C8BC', { metalness: 0.3 });
  box(shelf, 1.9, 1.9, 0.04, shelfMat, 0, 0.95, 0.02);
  [0.05, 0.6, 1.15, 1.7, 1.9].forEach((y) => box(shelf, 1.9, 0.03, 0.4, shelfMat, 0, y, 0.22));
  [-0.95, 0.95].forEach((dx) => box(shelf, 0.03, 1.9, 0.4, shelfMat, dx, 0.95, 0.22));
  ctx.collider(1.03, 2.97, -5.26 - 0.42, -5.26);
  const bottles = [
    { color: '#3FA05A', name: '초록', num: 9, x: -0.55, y: 1.15 },
    { color: '#C0392B', name: '빨강', num: 6, x: 0.45, y: 0.6 },
    { color: '#2F6DB5', name: '파랑', num: 3, x: 0.1, y: 1.15 },
    { color: '#E0C040', name: '노랑', num: 1, x: -0.2, y: 0.6 },
    { color: '#7A4A9A', name: '보라', num: 4, x: 0.55, y: 1.15 },
    { color: '#E8E8E0', name: '흰', num: 7, x: -0.6, y: 0.6 },
    { color: '#3FA05A', name: '초록', num: 2, x: -0.15, y: 0.05, discard: true },
  ];
  bottles.forEach((b) => {
    const g = new THREE.Group();
    g.position.set(b.x, b.y + 0.015, 0.27);
    shelf.add(g);
    cylinder(g, 0.07, 0.07, 0.24, mat(b.color, { roughness: 0.25 }), 0, 0.12, 0);
    cylinder(g, 0.035, 0.035, 0.06, mat('#E8E8E0'), 0, 0.27, 0);
    const lab = labelPlane(String(b.num), 0.09, 0.09, { bg: '#F4F1E6', size: 170, weight: 'bold' });
    lab.position.set(0, 0.12, 0.072);
    g.add(lab);
    if (b.discard) {
      const st = labelPlane('폐기', 0.13, 0.065, { bg: '#F2D040', color: '#B03030', size: 120, weight: 'bold' });
      st.position.set(0, 0.2, 0.074);
      st.rotation.z = 0.25;
      g.add(st);
    }
    hitBox(g, 0.18, 0.34, 0.18, 0, 0.15, 0);
    B.look(g, '약병 보기', b.name + ' 약병이에요.' + (b.discard ? " '폐기' 스티커가 붙어 있어요." : ''));
  });
  // 약품 냉장고 (북쪽 벽)
  const frLight = new THREE.PointLight(0xd8f0ff, 0, 2.5, 2);
  frLight.position.set(3.0, 1.5, -9.3);
  scene.add(frLight);
  const fridge = B.cabinet({ x: 3.0, z: Z0 + 0.06 + 0.3, w: 0.8, h: 1.8, d: 0.6, face: '+z', material: white, shelves: [1.0], lock: { code: ['963'], title: '냉장고 비밀번호' }, prompt: '냉장고 열기', onOpen: () => { frLight.intensity = 4; } });
  fridge.door.name = 'fridgeDoor';
  const cross = labelPlane('✚ 약품', 0.36, 0.16, { bg: '#D8DCD8', color: '#B03030', size: 90 });
  cross.position.set(0.4, 1.5, 0.03);
  fridge.door.add(cross);
  const keyOR = keyMesh('#A0A8B0', 1.0);
  keyOR.position.set(0, 1.03, 0.02);
  keyOR.name = 'keyOR';
  fridge.inside.add(keyOR);
  B.item(keyOR, { id: 'keyOR', name: '수술실 열쇠', icon: '🗝️', when: () => fridge.isOpen, onTake: () => { s.keyOR = true; scare2(); } });

  // ====================== 수술실 (x −8~0, z −10~−5.2) ======================
  B.door({ axis: 'z', at: -7.5, fixed: 0, material: doorMat, opensTo: '-x', lock: { key: 'keyOR' } });
  box(scene, 2.0, 0.08, 0.7, mat('#5A6A68', { metalness: 0.4 }), -4.0, 0.9, -7.6);
  cylinder(scene, 0.12, 0.2, 0.86, metal, -4.0, 0.43, -7.6);
  ctx.collider(-5.0, -3.0, -7.95, -7.25);
  const orLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.15, 24), new THREE.MeshStandardMaterial({ color: '#C8CCC8', emissive: '#FFFFF0', emissiveIntensity: 0 }));
  orLamp.position.set(-4.0, H - 0.5, -7.6);
  scene.add(orLamp);
  const orLight = new THREE.SpotLight(0xffffff, 0, 6, 0.6, 0.4, 2);
  orLight.position.set(-4.0, H - 0.55, -7.6);
  orLight.target.position.set(-4.0, 0, -7.6);
  scene.add(orLight, orLight.target);
  box(scene, 0.6, 0.04, 0.4, metal, -2.6, 0.95, -8.6);
  cylinder(scene, 0.015, 0.015, 0.95, metal, -2.6, 0.475, -8.6);
  [-0.15, 0, 0.15].forEach((dx) => box(scene, 0.02, 0.01, 0.2, mat('#D8D8D0', { metalness: 0.8 }), -2.6 + dx, 0.975, -8.6, false));
  const record = labelPlane('수술 기록\n\n시작 23:40\n소요 4시간', 0.5, 0.6, { bg: '#EDEBE0', border: '#5A5A5A', size: 46 });
  record.position.set(X0 + 0.07, 1.5, -7.6);
  record.rotation.y = Math.PI / 2;
  record.name = 'record';
  scene.add(record);
  B.readable(record, '수술 기록 읽기', '수술 기록\n\n시작: 23:40\n소요: 4시간\n\n※ 약장 비밀번호는 수술이 끝난 시각');
  const orCab = B.cabinet({ x: -4.0, z: Z0 + 0.06 + 0.22, w: 1.0, h: 1.6, d: 0.45, face: '+z', material: white, glass: true, shelves: [0.8], lock: { code: ['0340'], title: '약장 비밀번호' }, onOpen: () => {} });
  orCab.door.name = 'orCab';
  const card = new THREE.Group();
  card.position.set(0, 0.83, 0.02);
  card.name = 'card';
  orCab.inside.add(card);
  box(card, 0.12, 0.005, 0.085, mat('#E8E8E8'), 0, 0, 0);
  box(card, 0.12, 0.006, 0.02, mat('#2F6DB5'), 0, 0, -0.025);
  hitBox(card, 0.24, 0.1, 0.2);
  B.item(card, { id: 'card', name: '비상구 카드키', icon: '💳', when: () => orCab.isOpen, onTake: () => { s.card = true; } });

  // ====================== 간호사실 (x 6.4~10, z −6~−1.2) ======================
  box(scene, 2.0, 1.0, 0.6, mat('#B8B0A0'), 8.6, 0.5, -2.0);
  ctx.collider(7.6, 9.6, -2.3, -1.7);
  box(scene, 0.4, 0.3, 0.05, mat('#1A1E22'), 8.4, 1.15, -2.1);
  addBattery(9.2, 1.0, -2.0).name = 'bat4';
  const wb = labelPlane('정전 시 보일러실 차단기\n\n1 ▼    2 ▲    3 ▲    4 ▼', 1.2, 0.7, { bg: '#F4F4F0', color: '#1A3A8A', border: '#9A9A9A', size: 48 });
  wb.position.set(X1 - 0.07, 1.6, -4.0);
  wb.rotation.y = -Math.PI / 2;
  wb.name = 'whiteboard';
  scene.add(wb);
  B.readable(wb, '화이트보드 보기', '정전 시 보일러실 차단기\n\n1 내림 ▼   2 올림 ▲\n3 올림 ▲   4 내림 ▼');
  // 호출 버튼판 (북쪽 벽)
  const callPanel = new THREE.Group();
  callPanel.position.set(8.4, 1.4, -6 + 0.07);
  callPanel.name = 'callPanel';
  scene.add(callPanel);
  box(callPanel, 0.9, 0.35, 0.03, mat('#D8D8D0'), 0, 0, 0, false);
  const callTitle = labelPlane('병실 호출', 0.3, 0.07, { bg: '#D8D8D0', size: 70 });
  callTitle.position.set(0, 0.12, 0.016);
  callPanel.add(callTitle);
  const callButtons = ['301', '302', '303', '304'].map((n, i) => {
    const bgp = new THREE.Group();
    bgp.position.set(-0.3 + i * 0.2, -0.04, 0.02);
    bgp.name = 'call' + n;
    callPanel.add(bgp);
    cylinder(bgp, 0.05, 0.05, 0.03, mat('#C0392B'), 0, 0, 0).rotation.x = Math.PI / 2;
    const lab = labelPlane(n, 0.12, 0.05, { bg: '#D8D8D0', size: 90 });
    lab.position.set(0, -0.09, 0);
    bgp.add(lab);
    hitBox(bgp, 0.14, 0.14, 0.1);
    return { obj: bgp, id: n, label: n + '호 호출', sound: 'click' };
  });
  const keyBox = B.cabinet({ x: 7.0, y: 1.1, z: -6 + 0.06 + 0.1, w: 0.45, h: 0.55, d: 0.2, face: '+z', material: mat('#7A7A70', { metalness: 0.5 }), lock: { when: () => false, lockedText: '열쇠함이 잠겨 있어요. 열쇠 구멍이 없어요.' }, collide: false });
  keyBox.door.name = 'keyBox';
  const key302 = keyMesh('#C8A060');
  key302.position.set(0, 0.25, 0);
  key302.name = 'key302';
  keyBox.inside.add(key302);
  const tag = labelPlane('302', 0.06, 0.04, { bg: '#F2D040', size: 90 });
  tag.position.set(0.06, 0.2, 0.01);
  keyBox.inside.add(tag);
  B.item(key302, { id: 'key302', name: '302호 열쇠', icon: '🗝️', when: () => keyBox.isOpen, onTake: () => { s.key302 = true; } });
  B.sequence({
    buttons: callButtons,
    answer: ['304', '301', '304', '302'],
    onSolve: () => { sound.play('chime'); ctx.ui.toast('띵— 열쇠함이 열렸어요.'); keyBox.open(); },
  });

  // ====================== 보일러실 (x 6.4~10, z −10~−6) ======================
  B.door({ axis: 'z', at: -8, fixed: 6.4, material: mat('#6A6A62', { metalness: 0.4 }), opensTo: '+x', lock: { key: 'keyBoiler' } });
  cylinder(scene, 0.6, 0.6, 2.2, mat('#5A5048', { metalness: 0.5 }), 9.0, 1.1, -8.8);
  ctx.collider(8.4, 9.6, -9.4, -8.2);
  cylinder(scene, 0.08, 0.08, H - 2.2, mat('#4A4038', { metalness: 0.5 }), 9.0, 2.2 + (H - 2.2) / 2, -8.8);
  const breaker = new THREE.Group();
  breaker.position.set(8.0, 1.4, -6 - 0.07);
  breaker.rotation.y = Math.PI;
  breaker.name = 'breaker';
  scene.add(breaker);
  box(breaker, 1.0, 0.6, 0.03, mat('#4A4A50', { metalness: 0.5 }), 0, 0, -0.02, false);
  const bTitle = labelPlane('차단기', 0.24, 0.07, { bg: '#E8C040', size: 80 });
  bTitle.position.set(0, 0.24, 0.0);
  breaker.add(bTitle);
  B.levers({ parent: breaker, z: 0.02, answer: [false, true, true, false], labels: ['1', '2', '3', '4'], onSolve: () => powerOn() });

  // ====================== 비상구 (복도 A 동쪽 끝) ======================
  const exitSign = labelPlane('비상구', 0.7, 0.24, { bg: '#1E8A4A', color: '#F4FFF4', size: 110, font: "'Jua', sans-serif", basic: true });
  exitSign.position.set(X1 - 0.07, 2.45, 0);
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
  const exitBlock = ctx.collider(X1 - 0.1, X1, -0.65, 0.65);
  const reader = box(scene, 0.04, 0.2, 0.12, mat('#1E1E22'), X1 - 0.08, 1.3, 0.95);
  reader.name = 'reader';
  const readerLed = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), new THREE.MeshBasicMaterial({ color: '#2A0A0A' }));
  readerLed.rotation.y = -Math.PI / 2;
  readerLed.position.set(-0.021, 0.07, 0);
  reader.add(readerLed);
  ctx.interact(reader, {
    prompt: () => s.exit ? null : '카드 단말기',
    use: () => {
      if (!s.power) { ctx.ui.toast('단말기가 꺼져 있어요. 전기가 안 들어와요.'); return; }
      if (!ctx.inv.has('card')) { ctx.ui.toast('빨간 불이 깜빡여요.'); return; }
      s.exit = true;
      ctx.inv.remove('card');
      readerLed.material.color.set('#3FBF6F');
      sound.play('unlock');
      exitBlock.off = true;
      later(400, () => sound.play('door'));
      ctx.anim(tween(exitL, 'rotation', 'y', 1.4, 1.2));
      ctx.anim(tween(exitR, 'rotation', 'y', -1.4, 1.2));
      later(1500, ctx.finish);
    },
  });
  [exitL, exitR].forEach((d) => B.look(d, '비상구 밀기', () => s.exit ? '' : '꿈쩍도 안 해요.'));
  // 휠체어 (복도 A)
  const wc = new THREE.Group(); wc.position.set(5.6, 0, 0.7); wc.rotation.y = -0.6; scene.add(wc);
  box(wc, 0.5, 0.05, 0.45, mat('#2A2A2A'), 0, 0.5, 0); box(wc, 0.5, 0.45, 0.04, mat('#2A2A2A'), 0, 0.75, 0.22);
  [-0.28, 0.28].forEach((x) => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 8, 24), metal); w.position.set(x, 0.3, 0); w.rotation.y = Math.PI / 2; wc.add(w); });
  ctx.collider(5.25, 5.95, 0.35, 1.05);

  // ---------- 전기 ----------
  function powerOn() {
    s.power = true;
    sound.play('zap');
    readerLed.material.color.set('#E8A020');
    orLamp.material.emissiveIntensity = 1.2;
    orLight.intensity = 30;
    ctx.ui.toast('웅— 병원에 전기가 들어왔어요.');
    let t = 0;
    ctx.anim((dt) => {
      t += dt;
      lamps.forEach((_, i) => setLamp(i, t > 1.4 ? 0.35 : (Math.random() < 0.5 ? 0.6 : 0)));
      return t > 1.4;
    });
    scare3();
  }

  // ---------- 놀래키기 ----------
  const figure = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: '#000000' });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.25, 4, 12), dark);
  body.position.y = 0.95; body.scale.z = 0.7;
  figure.add(body);
  [-1, 1].forEach((side) => { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.95, 4, 8), dark); arm.position.set(side * 0.22, 1.05, 0); arm.rotation.z = side * 0.08; figure.add(arm); });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), dark);
  head.scale.set(0.9, 1.35, 0.95); head.position.set(0.03, 1.86, 0); head.rotation.z = -0.35;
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
  const ahead = (d) => {
    const p = ctx.player();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    return [p.x + dir.x * d, p.z + dir.z * d];
  };
  // ① 진료실 문이 열리면 안에 무언가 서 있다가 사라져요
  function scare1() {
    if (!ctx.scare) { later(700, () => sound.play('creak')); return; }
    later(700, () => { showFigure(2.1, -3.0, 420); sound.play('bang'); later(420, () => { blackout = 0.5; }); });
  }
  // ② 냉장고에서 열쇠를 꺼내면 불이 꺼졌다가, 켜지면 눈앞에
  function scare2() {
    if (!ctx.scare) { later(600, () => { sound.play('whisper'); ctx.ui.toast('어디선가 속삭이는 소리가 들렸어요…'); }); return; }
    frLight.intensity = 0;
    blackout = 1.1;
    sound.play('whisper');
    later(1100, () => { const [x, z] = ahead(0.75); showFigure(x, z, 500); sound.play('sting'); });
  }
  // ③ 전기가 들어오는 순간 복도 저편에
  function scare3() {
    if (!ctx.scare) { later(900, () => sound.play('creak')); return; }
    later(900, () => { const [x, z] = ahead(2.6); showFigure(x, z, 600); sound.play('bang'); });
  }

  ctx.setGoal('불 꺼진 병원에 혼자 남았어요. 비상구로 나가요.');

  // 손전등이 가까운 곳을 비추면 하얗게 날아가지 않게 빛을 줄여요 (멀수록 원래 밝기)
  const torchRay = new THREE.Raycaster();
  torchRay.far = 6;
  const torchDir = new THREE.Vector3();
  let near = 1, nearT = 0;
  function nearFactor(dt) {
    nearT -= dt;
    if (nearT <= 0) {
      nearT = 0.1;
      camera.getWorldDirection(torchDir);
      torchRay.set(camera.position, torchDir);
      const hit = torchRay.intersectObjects(scene.children, true).find((h) => h.object.visible && h.object.material && h.object.material.visible !== false);
      const d = hit ? hit.distance : 6;
      near = Math.min(1, Math.max(0.1, (d / 2.4) * (d / 2.4)));
    }
    return near;
  }
  let nearSmooth = 1;

  let flick = 0, ambientT = 4;
  return {
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      battery = Math.max(0, battery - DRAIN * dt);
      let k = 1;
      if (battery <= 0) k = 0.08;
      else if (battery < 20) { flick -= dt; if (flick < 0) flick = Math.random() * 0.6; k = flick < 0.08 ? 0.15 : 0.55 + battery / 50; }
      if (blackout > 0) { blackout -= dt; k = 0; }
      torch.intensity = 45 * k * nearSmooth;
      ctx.setStatus(battery <= 0 ? '🔦 배터리 없음' : '🔦 손전등 ' + Math.ceil(battery) + '%');
      if (!s.power) {
        ambientT -= dt;
        if (ambientT < 0) {
          ambientT = 8 + Math.random() * 10;
          const i = Math.floor(Math.random() * lamps.length);
          let t = 0;
          ctx.anim((d) => { t += d; setLamp(i, Math.random() < 0.5 ? 0.35 : 0); if (t > 0.5) { setLamp(i, 0); return true; } return false; });
        }
      }
    },
    hint() {
      if (!s.chart) return '301호 침대 발치의 환자 기록을 읽어 보세요.';
      if (!s.keyB) return '환자는 잘 때 머리 밑에 무언가를 숨겨요. 베개를 들춰 보세요.';
      if (!doorB.isOpen) return '베개 밑 열쇠로 진료실 문을 열어요.';
      if (!s.fuse) return '301호 침대 옆 협탁 서랍에 퓨즈가 있어요.';
      if (!s.fusebox) return '진료실 북쪽 벽 두꺼비집의 빈 칸에 퓨즈를 끼워요.';
      if (!s.keyOR) return '엑스레이는 좌우로 뒤집혀 있어요(약품실 문). 처방전의 색 순서대로 약병 번호를 이어서 냉장고에 눌러요. 폐기 약병은 빼요.';
      if (!s.card) return '수술실 약장 번호는 수술이 끝난 시각이에요. 시작 23:40에 4시간을 더해 네 자리로.';
      if (!s.callPaper) return '301호 바닥에 꾸깃한 쪽지가 떨어져 있어요.';
      if (!s.key302) return '꾸깃한 쪽지의 순서대로 간호사실 병실 호출 버튼을 눌러요.';
      if (!s.teddy) return '302호 벽에 긁힌 자국 세 무더기를 세어 곰 인형 자물쇠에 눌러요.';
      if (!s.power) return '간호사실 화이트보드대로 보일러실 차단기 레버를 맞춰요.';
      return '복도 동쪽 끝 비상구 단말기에 카드키를 대요.';
    },
    dispose() { timers.forEach(clearTimeout); },
  };

  // ---------- 이 테마에서 쓰는 모양 ----------
  function hospitalBed(x, z0, z1) {
    const mid = (z0 + z1) / 2;
    box(scene, 0.95, 0.08, z1 - z0, metal, x, 0.5, mid);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.04, 0.5, 0.04, metal, x + a * 0.45, 0.25, mid + b * 0.98));
    box(scene, 0.95, 0.5, 0.04, metal, x, 0.8, z0 + 0.02);
    box(scene, 0.95, 0.3, 0.04, metal, x, 0.7, z1 - 0.02);
    box(scene, 0.9, 0.14, (z1 - z0) - 0.1, mat('#C8C4B4'), x, 0.61, mid);
    box(scene, 0.92, 0.06, 1.1, mat('#7E8A9A'), x, 0.7, mid + 0.35).rotation.z = 0.05;
    ctx.collider(x - 0.48, x + 0.48, z0, z1);
  }
  function ivStand(x, z) {
    cylinder(scene, 0.015, 0.015, 1.8, metal, x, 0.9, z);
    cylinder(scene, 0.2, 0.2, 0.03, metal, x, 0.02, z, 5);
    box(scene, 0.12, 0.2, 0.05, new THREE.MeshStandardMaterial({ color: '#D8E8E0', transparent: true, opacity: 0.5 }), x, 1.65, z);
  }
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
    // 필름이 뒤집혀 걸려 있어서 숫자가 거울 글씨로 보여요
    g.save();
    g.translate(w, 0);
    g.scale(-1, 1);
    g.fillStyle = '#E03A30';
    g.font = "bold 58px 'Jua', sans-serif";
    g.textAlign = 'center';
    g.fillText('2 7 4 1', w / 2, h - 46);
    g.restore();
  });
}
