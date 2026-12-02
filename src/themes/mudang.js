// 난이도 최상 — 무당 집 (공포, 손전등 없음, 힌트 없음, 소리 없이도 무섭게)
// 한옥 한 채: 마당을 가운데 두고 건넌방(시작·동쪽), 대청(북쪽), 안방(서쪽), 부엌(서쪽 날개), 신당(동쪽 날개),
// 광(남동쪽), 장독대(남서쪽), 우물(마당 남동), 대문(남쪽, 출구).
// 방마다 전구 하나가 제멋대로 켜졌다 꺼져요. 켜진 동안만 단서를 읽을 수 있어요.
// 퍼즐 순서와 정답:
//  1. 건넌방: 쪽지 "엽전은 막내부터 맏이까지" + 선반 인형 3개(키 작은 순: 엽전 7, 1, 4) → 경대 함 714 → 건넌방 열쇠
//  2. 건넌방 문 (열쇠)
//  3. 대청: 병풍 8폭 중 붉은 도장이 찍힌 그림의 학 수(왼쪽부터 2, 9, 5) + 안방 문 옆 쪽지 → 안방 문 295
//  4. 안방: 일기(동그라미 친 날) + 음력 달력(7월 15일) → 반닫이 바퀴 0715 → 부엌 열쇠
//  5. 부엌 문 (열쇠)
//  6. 부엌: 아궁이 재 뒤지기 → 도르래 손잡이
//  7. 마당: 안방 오방 부적(동 청·서 백·남 적·북 흑·가운데 황) + 마당 돌의 北(−z) → 오방기 5개 맞추기 → 신당 빗장 풀림
//  8. 신당: 벽 네 면 무신도의 별 수(동 3, 남 1, 서 8, 북 6) + 제단 쪽지 → 제단 바퀴(동·남·서·북) 3186 → 해원 부적
//  9. 광: 문 옆 쪽지 "금줄 두른 독, 해 지는 쪽부터" + 장독대(금줄 독: 서쪽부터 4, 0, 6) → 광 406 → 망치
//     (장독대를 바라보면 동쪽이 왼쪽이라, 그냥 왼쪽부터 읽은 604는 틀려요)
// 10. 우물: 손잡이로 두레박 올리기 → 대문 열쇠 (놀래키기)
// 11. 대문: 해원 부적으로 봉인 풀기 → 대문 열쇠로 자물쇠 → 망치로 녹슨 빗장 → 탈출
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.0;
const X0 = -9, X1 = 10, Z0 = -6, Z1 = 8;
const COLORS = [
  { name: '청', hex: '#2F5DA8' }, { name: '적', hex: '#B8322A' }, { name: '황', hex: '#D8B030' },
  { name: '백', hex: '#E8E4D8' }, { name: '흑', hex: '#161616' },
];

const ROOMS = [
  { name: '건넌방', x0: 3, x1: 10, z0: -6, z1: -2 },
  { name: '대청', x0: -3, x1: 3, z0: -6, z1: -2 },
  { name: '안방', x0: -9, x1: -3, z0: -6, z1: -2 },
  { name: '부엌', x0: -9, x1: -6, z0: -2, z1: 4 },
  { name: '신당', x0: 6, x1: 10, z0: -2, z1: 4 },
  { name: '광', x0: 6, x1: 10, z0: 4, z1: 8 },
  { name: '마당', x0: -9, x1: 10, z0: -2, z1: 8 },
];

export default {
  id: 'mudang',
  level: '최상',
  name: '무당 집',
  desc: '공포 · 깜빡이는 불빛 · 힌트 없음 · 방 7개 · 퍼즐 11개 · 60분+',
  ready: true,
  scary: true,
  goal: '무당 집에서 나가기',
  maxHints: 0,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: 7.2, z: -4, yaw: Math.PI / 2 },
  rooms: ROOMS,
  build,
};

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  // 가구·벽 자리를 기억해 두고, 귀신이 그 위에 나타나지 않게 해요
  const solids = [];
  const addCollider = ctx.collider;
  ctx.collider = (...a) => { const c = addCollider(...a); solids.push(c); return c; };
  const freeSpot = (x, z) => !solids.some((c) => !c.off && x > c.minX - 0.45 && x < c.maxX + 0.45 && z > c.minZ - 0.45 && z < c.maxZ + 0.45);
  const B = builder(ctx, { H });
  const W = builder(ctx, { H: 2.4 });   // 담장은 낮아요
  const s = { flags: false, altar: false, talisman: false, gateKey: false, hammer: false, sealOff: false, lockOff: false, barOff: false };
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  let blackout = 0;

  scene.background = new THREE.Color('#05070E');
  scene.fog = new THREE.FogExp2(0x05070e, 0.05);

  // ---------- 빛: 달빛 아주 조금 + 깜빡이는 전구 ----------
  scene.add(new THREE.HemisphereLight(0x8a90b0, 0x1a1210, 0.17));   // 불이 꺼져도 윤곽은 보이게
  const moon = new THREE.DirectionalLight(0x8ea0d0, 0.5);
  moon.position.set(-6, 12, -4);
  scene.add(moon);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: '#E8E4C8', fog: false }));
  moonDisc.position.set(-18, 22, -40);
  moonDisc.lookAt(0, 0, 0);
  scene.add(moonDisc);

  const lamps = [];
  // 전구: room은 이 전구가 비추는 방 이름, 켜짐/꺼짐 시간 범위(초)
  function lamp(x, y, z, room, base = 10, color = 0xffd9a0, on = [2.5, 5.5], off = [0.8, 2.2]) {
    const l = new THREE.PointLight(color, 0, 8.5, 2);
    l.position.set(x, y - 0.15, z);
    scene.add(l);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: '#40382A', emissive: new THREE.Color(color), emissiveIntensity: 0 }));
    bulb.position.set(x, y, z);
    scene.add(bulb);
    cylinder(scene, 0.006, 0.006, H - y, mat('#222'), x, y + (H - y) / 2, z, 6);
    const L = { l, bulb, base, on, off, isOn: false, t: Math.random() * 1.5, burst: 0, room, onEvents: [], offEvents: [] };
    lamps.push(L);
    return L;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- 무늬 ----------
  // 검붉은 다마스크(꽃무늬) 벽지 + 아래 나무 걸레받이
  const damaskTex = damaskTexture();
  const plaster = (len, hgt) => {
    const t = damaskTex.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, len / 1.1), Math.max(1, hgt / 1.1));
    return mat(0xffffff, { map: t, roughness: 0.85 });
  };
  const stoneWall = (len) => mat(0xffffff, { map: canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#4A4440'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const sh = 70 + ((r * 5 + c * 3) % 4) * 12; g.fillStyle = `rgb(${sh},${sh - 4},${sh - 10})`; g.beginPath(); g.ellipse(c * 44 + (r % 2) * 22 + 10, r * 32 + 16, 20, 13, 0, 0, Math.PI * 2); g.fill(); }
  }, [Math.max(1, len / 2.5), 1]) });
  const paperDoor = mat(0xffffff, { map: canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#E4DCC4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5A3A22';
    for (let x = 0; x <= w; x += 42) g.fillRect(x, 0, 6, h);
    for (let y = 0; y <= h; y += 52) g.fillRect(0, y, w, 6);
    g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
    g.fillStyle = 'rgba(90,60,30,.25)'; g.beginPath(); g.ellipse(w * 0.6, h * 0.7, 40, 70, 0.3, 0, Math.PI * 2); g.fill();
  }) });
  const maru = (rx, rz) => mat(0xffffff, { map: canvasTexture(256, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#6A4A2C', '#5E4026', '#73502F', '#644528'][i % 4]; g.fillRect(i * 32, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * 32, 0, 2, h); }
  }, [rx, rz]) });
  const jangpan = mat(0xffffff, { map: canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#B88A3A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(80,50,10,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
  }, [6, 4]) });
  const dirt = mat(0xffffff, { map: canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3E3426'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${90 + (i % 30)},${70 + (i % 20)},${50},.35)`; g.fillRect((i * 97) % w, (i * 57) % h, 3, 3); }
  }, [8, 5]) });

  // ---------- 바닥·천장 ----------
  B.floor(X0, -2, X1, Z1, dirt);                       // 마당
  B.floor(-3, Z0, 3, -2, maru(3, 2));                   // 대청
  B.floor(-9, Z0, -3, -2, jangpan);                     // 안방
  B.floor(3, Z0, 10, -2, jangpan);                      // 건넌방
  B.floor(-9, -2, -6, 4, mat('#4A3C2C'), 0.005);         // 부엌 (흙바닥)
  B.floor(6, -2, 10, 4, maru(2, 3), 0.005);              // 신당
  B.floor(6, 4, 10, 8, mat('#3A3026'), 0.005);           // 광
  const ceil = mat('#3A2A1C');
  [[X0, Z0, X1, -2], [-9, -2, -6, 4], [6, -2, 10, 8]].forEach(([a, b, c, d]) => B.floor(a, b, c, d, ceil, H, true));

  // ---------- 벽 ----------
  B.wall('x', Z0, X0, X1, plaster);
  B.wall('z', X0, Z0, 4, plaster);
  W.wall('z', X0, 4, Z1, stoneWall);
  B.wall('z', X1, Z0, Z1, plaster);
  W.wall('x', Z1, X0, 6, stoneWall, [{ at: 0, w: 1.6, h: 2.2 }]);
  B.wall('x', Z1, 6, X1, plaster);
  B.wall('z', -3, Z0, -2, plaster, [{ at: -4, w: 1 }]);
  B.wall('z', 3, Z0, -2, plaster, [{ at: -4, w: 1 }]);
  B.wall('x', -2, X0, -3, plaster);
  B.wall('x', -2, 3, X1, plaster);
  B.wall('z', -6, -2, 4, plaster, [{ at: 1, w: 1 }]);
  B.wall('x', 4, X0, -6, plaster);
  B.wall('z', 6, -2, Z1, plaster, [{ at: 1, w: 1 }, { at: 6, w: 1 }]);
  B.wall('x', 4, 6, X1, plaster);
  // 처마 (마당 쪽으로 나온 지붕 끝)
  const eave = mat('#1E1612');
  box(scene, 19, 0.15, 0.8, eave, 0.5, H + 0.05, -1.7, false);
  box(scene, 0.8, 0.15, 6, eave, -5.7, H + 0.05, 1, false);
  box(scene, 0.8, 0.15, 10, eave, 5.7, H + 0.05, 3, false);
  // 대청 앞 기둥과 댓돌
  [-3, -1, 1, 3].forEach((x) => cylinder(scene, 0.1, 0.1, H, mat('#4A3020'), x, H / 2, -2, 10));
  box(scene, 4, 0.18, 0.5, mat('#5A5650'), 0, 0.09, -1.6);
  [[-0.4, -1.5], [0.2, -1.55], [0.7, -1.45]].forEach(([x, z], i) => box(scene, 0.12, 0.06, 0.26, mat(i === 1 ? '#E8E4D8' : '#2A2A2A'), x, 0.21, z, false));

  // ---------- 전구 ----------
  lamp(6.5, 2.6, -4, '건넌방');
  const daecheongLamp = lamp(0, 2.6, -4, '대청', 12);
  lamp(-6, 2.6, -4, '안방');
  lamp(-7.5, 2.6, 1, '부엌', 8);
  const shrineLamp = lamp(8, 2.6, 1, '신당', 10, 0xff5a40, [1.5, 3], [1.5, 3]);
  lamp(8, 2.6, 6, '광', 8);
  const yardLampA = lamp(-5, 2.6, 5, '마당', 9);
  const yardLampB = lamp(2.5, 2.6, 1.2, '마당', 9);
  [[-5, 5], [2.5, 1.2]].forEach(([x, z]) => cylinder(scene, 0.05, 0.06, 2.6, mat('#2A2420'), x + 0.2, 1.3, z, 8));

  // ====================== 건넌방 (시작) ======================
  const k1Door = B.door({ axis: 'z', at: -4, fixed: 3, material: paperDoor, opensTo: '-x', lock: { key: 'k1' } });
  // 인형 선반 (동쪽 벽)
  box(scene, 0.45, 0.04, 1.8, mat('#5A3A22'), 9.7, 1.2, -4.0);
  const dolls = [{ z: -4.6, h: 0.38, coins: 1, color: '#2F5DA8' }, { z: -4.0, h: 0.5, coins: 4, color: '#B8322A' }, { z: -3.4, h: 0.26, coins: 7, color: '#D8B030' }];
  dolls.forEach((d) => {
    const g = new THREE.Group();
    g.position.set(9.78, 1.22, d.z);
    scene.add(g);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(d.h * 0.12, d.h * 0.3, d.h * 0.6, 16), mat(d.color));
    skirt.position.y = d.h * 0.3; g.add(skirt);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(d.h * 0.1, d.h * 0.13, d.h * 0.2, 12), mat('#F0E8D8'));
    top.position.y = d.h * 0.7; g.add(top);
    const head = new THREE.Mesh(new THREE.SphereGeometry(d.h * 0.13, 14, 10), mat('#F0D8C0'));
    head.position.y = d.h * 0.88; g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(d.h * 0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat('#111'));
    hair.position.y = d.h * 0.9; g.add(hair);
    [-1, 1].forEach((sx) => { const e = new THREE.Mesh(new THREE.SphereGeometry(d.h * 0.018, 6, 6), mat('#000')); e.position.set(-d.h * 0.12, d.h * 0.9, sx * d.h * 0.045); g.add(e); });
    hitBox(g, 0.3, d.h + 0.05, 0.3, 0, d.h / 2, 0);
    B.look(g, '인형 보기', '한복 입은 인형이에요. 앞에 엽전이 놓여 있어요.');
    for (let i = 0; i < d.coins; i++) {
      const c = cylinder(scene, 0.022, 0.022, 0.006, mat('#B8902A', { metalness: 0.7, roughness: 0.4 }), 9.53 - (i % 2) * 0.055, 1.225, d.z - 0.16 + Math.floor(i / 2) * 0.06, 12);
      c.castShadow = false;
    }
  });
  const dollNote = B.plate(talismanTexture('엽전은\n막내부터\n맏이까지'), 0.26, 0.42, 9.93, 1.85, -2.7, '-x');
  B.readable(dollNote, '쪽지 읽기', '엽전은\n막내부터 맏이까지');
  // 경대 + 함 (비밀번호 714)
  box(scene, 0.8, 0.45, 0.4, mat('#4A2E18'), 5.2, 0.225, -5.7);
  ctx.collider(4.8, 5.6, -5.94, -5.5);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({ color: '#8A949C', metalness: 0.9, roughness: 0.15 }));
  mirror.position.set(5.2, 0.95, -5.88);
  scene.add(mirror);
  const vanityBox = B.cabinet({ x: 5.2, y: 0.45, z: -5.68, w: 0.42, h: 0.2, d: 0.28, face: '+z', material: mat('#6A2A1C'), lock: { code: ['714'], title: '경대 함 비밀번호' }, collide: false });
  vanityBox.door.name = 'vanityBox';
  const k1 = keyMesh('#B8902A', 0.8);
  k1.position.set(0, 0.04, 0);
  k1.name = 'k1';
  vanityBox.inside.add(k1);
  B.item(k1, { id: 'k1', name: '건넌방 열쇠', icon: '🗝️', when: () => vanityBox.isOpen });
  // 이불 (장식)
  box(scene, 1.4, 0.25, 0.9, mat('#7A2A3A'), 7.6, 0.125, -5.4);
  box(scene, 1.4, 0.05, 0.9, mat('#C8B890'), 7.6, 0.275, -5.4);

  // ====================== 대청 ======================
  // 제사상 + 영정
  box(scene, 1.4, 0.7, 0.6, mat('#3A2414'), 0, 0.35, -5.4);
  ctx.collider(-0.7, 0.7, -5.7, -5.1);
  const hallFlames = [];
  [-0.45, 0.45].forEach((x) => {
    cylinder(scene, 0.03, 0.03, 0.22, mat('#E8E0D0'), x, 0.81, -5.45);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 8), new THREE.MeshBasicMaterial({ color: '#FFC870' }));
    fl.position.set(x, 0.945, -5.45); scene.add(fl);
    const l = new THREE.PointLight(0xff9a50, 0.9, 3.5, 2); l.position.set(x, 1.05, -5.25); scene.add(l);
    hallFlames.push({ fl, l, base: 0.9 });
  });
  // 천장 들보에 늘어진 흰 종이돈(지전)
  const jijeon = [];
  for (let i = 0; i < 14; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.7), new THREE.MeshStandardMaterial({ map: jijeonTexture(), side: THREE.DoubleSide, transparent: true, alphaTest: 0.3, roughness: 1 }));
    strip.geometry.translate(0, -0.35, 0);
    strip.position.set(-2.6 + (i % 7) * 0.86, H - 0.08, i < 7 ? -2.6 : -3.4);
    strip.rotation.y = (i * 0.7) % Math.PI;
    scene.add(strip);
    jijeon.push(strip);
  }
  const portrait = B.plate(canvasTexture(4, 4, () => {}), 0.5, 0.67, 0, 1.75, -5.93, '+z', mat('#1A1410'));   // 그림은 아래 '공포'에서 넣어요
  B.look(portrait, '영정 보기', '나이 든 여자의 영정 사진이에요. 눈이… 이쪽을 보고 있어요.');
  // 병풍 8폭 (붉은 도장: 왼쪽에서 2·4·7번째)
  const panelCounts = [3, 2, 1, 9, 6, 4, 5, 7];
  const sealed = [false, true, false, true, false, false, true, false];
  [-2.7, -2.25, -1.8, -1.35, 1.35, 1.8, 2.25, 2.7].forEach((x, i) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 1.4), new THREE.MeshStandardMaterial({ map: screenPanel(panelCounts[i], sealed[i], i), roughness: 0.9, side: THREE.DoubleSide }));
    p.position.set(x, 0.85, -5.72);
    p.rotation.y = i % 2 ? 0.14 : -0.14;
    p.name = 'panel' + i;
    scene.add(p);
    B.look(p, '병풍 보기', '학이 그려진 병풍이에요.');
  });
  ctx.collider(-3, -1.1, -5.94, -5.55);
  ctx.collider(1.1, 3, -5.94, -5.55);
  const anNote = B.plate(talismanTexture('붉은 도장\n찍힌 그림만\n왼쪽부터'), 0.24, 0.4, -2.93, 1.6, -2.9, '+x');
  B.readable(anNote, '쪽지 읽기', '붉은 도장 찍힌 그림만\n왼쪽부터');

  // ====================== 안방 ======================
  const anDoor = B.door({ axis: 'z', at: -4, fixed: -3, material: paperDoor, opensTo: '-x', lock: { code: ['295'], title: '안방 문' } });
  // 반닫이 (서쪽 벽) + 바퀴 자물쇠
  const chest = B.cabinet({ x: -8.69, z: -4.0, w: 1.2, h: 0.7, d: 0.5, face: '+x', material: mat('#5A2A14'), lock: { when: () => false, lockedText: '위에 달린 자물쇠로 잠겨 있어요.' } });
  chest.door.name = 'chest';
  const kKey = keyMesh('#8A8A92');
  kKey.position.set(0, 0.06, 0);
  kKey.name = 'kitchenKey';
  chest.inside.add(kKey);
  B.item(kKey, { id: 'kitchenKey', name: '부엌 열쇠', icon: '🗝️', when: () => chest.isOpen });
  const chestLock = new THREE.Group();
  chestLock.position.set(-8.93, 1.15, -4.0);
  chestLock.rotation.y = Math.PI / 2;
  chestLock.name = 'chestLock';
  scene.add(chestLock);
  box(chestLock, 0.42, 0.22, 0.02, mat('#3A3A34', { metalness: 0.5 }), 0, 0, 0, false);
  B.wheels({ parent: chestLock, z: 0.03, n: 4, answer: '0715', onSolve: () => chest.open() });
  // 음력 달력 (북쪽 벽)
  const cal = B.plate(canvasTexture(240, 300, (g, w, h) => {
    g.fillStyle = '#EDE4CC'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6A1A14'; g.font = "bold 28px 'Gowun Dodum', serif"; g.textAlign = 'center'; g.fillText('음력 7월', w / 2, 40);
    g.fillStyle = '#2B1D14'; g.font = '20px Georgia, serif';
    for (let d = 1; d <= 30; d++) { const c = (d - 1) % 6, r = Math.floor((d - 1) / 6); g.fillText(String(d), 30 + c * 36, 85 + r * 42); }
    g.strokeStyle = '#B8322A'; g.lineWidth = 3;
    const c = (15 - 1) % 6, r = Math.floor((15 - 1) / 6);
    g.beginPath(); g.arc(30 + c * 36, 78 + r * 42, 17, 0, Math.PI * 2); g.stroke();
  }), 0.4, 0.5, -6.2, 1.6, -5.93, '+z');
  cal.name = 'calendar';
  B.look(cal, '달력 보기', '음력 달력이에요. 날짜 하나에 붉은 동그라미가 있어요.');
  box(scene, 0.8, 0.3, 0.45, mat('#4A2E18'), -4.6, 0.15, -5.6);
  const diary = paperMesh('일기', -4.6, 0.305, -5.6, 0.2, '#D8CCAA');
  diary.name = 'diary';
  scene.add(diary);
  B.readable(diary, '일기 읽기', '큰 굿은 해마다 같은 날 올렸다.\n달력에 동그라미 쳐 둔 그날.\n\n반닫이는 그날을 기억한다.');
  const obang = B.plate(canvasTexture(320, 420, (g, w, h) => {
    g.fillStyle = '#E8D27A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#A82A1E'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#A82A1E'; g.font = "bold 40px 'Gowun Dodum', serif"; g.textAlign = 'center';
    g.fillText('오방신장', w / 2, 70);
    g.font = "30px 'Gowun Dodum', serif";
    [['동', '청', '#2F5DA8'], ['서', '백', '#E8E4D8'], ['남', '적', '#B8322A'], ['북', '흑', '#161616'], ['가운데', '황', '#D8B030']].forEach(([d, c, hex], i) => {
      g.fillStyle = '#A82A1E'; g.fillText(d + ' — ' + c, w / 2 - 20, 130 + i * 56);
      g.fillStyle = hex; g.fillRect(w / 2 + 70, 106 + i * 56, 32, 32); g.strokeStyle = '#5A1A10'; g.lineWidth = 2; g.strokeRect(w / 2 + 70, 106 + i * 56, 32, 32);
    });
  }), 0.5, 0.66, -6.2, 1.65, -2.07, '-z');
  obang.name = 'obang';
  B.readable(obang, '부적 보기', '오방신장\n\n동 — 청   서 — 백\n남 — 적   북 — 흑\n가운데 — 황');

  // ====================== 부엌 ======================
  B.door({ axis: 'z', at: 1, fixed: -6, material: mat('#4A3020'), opensTo: '-x', lock: { key: 'kitchenKey' } });
  // 아궁이 + 솥
  box(scene, 0.6, 0.6, 1.2, mat('#4A3A30'), -8.64, 0.3, 1.0);
  ctx.collider(-8.94, -8.34, 0.4, 1.6);
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshBasicMaterial({ color: '#050403' }));
  mouth.position.set(-8.335, 0.25, 1.0);
  mouth.rotation.y = Math.PI / 2;
  scene.add(mouth);
  cylinder(scene, 0.38, 0.3, 0.3, mat('#1A1A1A', { metalness: 0.6 }), -8.64, 0.72, 1.0, 20);
  const ash = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mat('#6A6660'));
  ash.scale.set(1, 0.35, 1.2);
  ash.position.set(-8.3, 0.07, 1.0);
  ash.name = 'ash';
  scene.add(ash);
  const crank = new THREE.Group();
  crank.position.set(-8.2, 0.05, 1.05);
  crank.visible = false;
  crank.name = 'crank';
  scene.add(crank);
  box(crank, 0.25, 0.03, 0.03, mat('#5A5A60', { metalness: 0.7 }), 0, 0, 0);
  box(crank, 0.03, 0.12, 0.03, mat('#5A5A60', { metalness: 0.7 }), 0.12, 0.06, 0);
  hitBox(crank, 0.3, 0.15, 0.15);
  let ashDug = false;
  ctx.interact(ash, {
    prompt: () => ashDug ? null : '재 뒤지기',
    use: () => { ashDug = true; ctx.anim(slide(ash.scale, 'y', 0.08, 0.6)); crank.visible = true; ctx.ui.toast('재 속에 딱딱한 게 있어요.'); },
  });
  B.item(crank, { id: 'crank', name: '도르래 손잡이', icon: '🔧' });
  // 찬장 (오방색 그릇 — 미끼 겸 분위기)
  box(scene, 1.6, 1.0, 0.35, mat('#5A3A22'), -7.5, 1.5, -1.8);
  COLORS.forEach((c, i) => cylinder(scene, 0.08, 0.05, 0.08, mat(c.hex), -8.1 + i * 0.3, 2.04, -1.8, 12));
  cylinder(scene, 0.3, 0.26, 0.7, mat('#5A3A2A'), -6.6, 0.35, 3.4, 16);
  ctx.collider(-6.95, -6.25, 3.05, 3.75);

  // ====================== 마당 ======================
  // 돌 나침반 (대문 앞): 北은 −z
  cylinder(scene, 0.4, 0.42, 0.08, mat('#6A6660'), 2.0, 0.04, 6.6, 20);
  const north = labelPlane('北\n↑', 0.42, 0.42, { bg: '#6A6660', color: '#1A1A1A', size: 90, weight: 'bold', font: 'serif' });
  north.rotation.x = -Math.PI / 2;
  north.position.set(2.0, 0.085, 6.6);
  north.name = 'compass';
  scene.add(north);
  B.look(north, '돌 보기', '돌에 글자가 새겨져 있어요.');
  // 오방기 5개
  const flagSpots = [
    { dir: '북', x: 0, z: 0.9, want: '흑', start: 2 }, { dir: '남', x: 0, z: 4.1, want: '적', start: 3 },
    { dir: '동', x: 1.6, z: 2.5, want: '청', start: 4 }, { dir: '서', x: -1.6, z: 2.5, want: '백', start: 1 },
    { dir: '가운데', x: 0, z: 2.5, want: '황', start: 0 },
  ];
  const flags = flagSpots.map((f) => {
    const g = new THREE.Group();
    g.position.set(f.x, 0, f.z);
    g.name = 'flag-' + f.dir;
    scene.add(g);
    cylinder(g, 0.025, 0.03, 2.2, mat('#3A2A1C'), 0, 1.1, 0, 8);
    cylinder(g, 0.12, 0.15, 0.12, mat('#5A5650'), 0, 0.06, 0, 10);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.42), new THREE.MeshStandardMaterial({ color: COLORS[f.start].hex, side: THREE.DoubleSide, roughness: 0.9 }));
    cloth.position.set(0.32, 1.9, 0);
    g.add(cloth);
    hitBox(g, 0.8, 0.7, 0.3, 0.3, 1.85, 0);
    hitBox(g, 0.2, 1.6, 0.2, 0, 0.8, 0);
    ctx.collider(f.x - 0.12, f.x + 0.12, f.z - 0.12, f.z + 0.12);
    const F = { ...f, cur: f.start, cloth, g };
    ctx.interact(g, {
      prompt: () => s.flags ? null : '깃발 바꾸기',
      use: () => {
        F.cur = (F.cur + 1) % COLORS.length;
        cloth.material.color.set(COLORS[F.cur].hex);
        sound.play('click');
        if (!s.flags && flagsRef.every((q) => COLORS[q.cur].name === q.want)) {
          s.flags = true;
          later(500, () => { sound.play('unlock'); ctx.ui.toast('어디선가 빗장이 툭 떨어지는 소리가 났어요.'); });
        }
      },
    });
    return F;
  });
  const flagsRef = flags;
  let windT = 0;
  // 장독대 (남서쪽): 금줄 두른 독은 서쪽부터 4, 0, 6
  box(scene, 3.4, 0.2, 1.3, mat('#5A5650'), -7.3, 0.1, 6.6);
  ctx.collider(-9, -5.6, 5.95, 7.25);
  const jars = [{ x: -8.5, n: 3, rope: false }, { x: -7.9, n: 4, rope: true }, { x: -7.3, n: 8, rope: false }, { x: -6.7, n: 0, rope: true }, { x: -6.1, n: 6, rope: true }];
  jars.forEach((j, i) => {
    const g = new THREE.Group();
    g.position.set(j.x, 0.2, 6.5);
    g.name = 'jar' + i;
    scene.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.62, 18), mat('#4A2A18', { roughness: 0.4 }));
    body.position.y = 0.31; g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), mat('#4A2A18', { roughness: 0.4 }));
    belly.scale.y = 0.95; belly.position.y = 0.32; g.add(belly);
    cylinder(g, 0.22, 0.22, 0.05, mat('#3A2010'), 0, 0.64, 0, 18);
    // 한지에 먹으로 쓴 이름표 (깜빡이는 불빛에서도 읽히게 밝은 종이에 진한 글씨)
    const num = labelPlane(String(j.n), 0.2, 0.2, { bg: '#E8DCC0', color: '#1A0E06', size: 200, weight: 'bold', font: 'serif' });
    num.position.set(0, 0.34, -0.285);
    num.rotation.y = Math.PI;
    g.add(num);
    if (j.rope) {
      const rope = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 6, 24), mat('#B8A070'));
      rope.rotation.x = Math.PI / 2; rope.position.y = 0.5; g.add(rope);
      [0, 1, 2].forEach((k) => { const p = box(g, 0.03, 0.08, 0.03, mat('#B8322A'), Math.cos(k * 2.1) * 0.27, 0.45, Math.sin(k * 2.1) * 0.27, false); p.castShadow = false; });
    }
    hitBox(g, 0.6, 0.8, 0.6, 0, 0.35, 0);
    B.look(g, '독 보기', j.rope ? '금줄을 두른 장독이에요.' : '장독이에요.');
  });
  // 우물 (마당 남동쪽): 손잡이로 두레박 올리기 → 대문 열쇠
  const wellX = 3.6, wellZ = 5.4;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.75, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#6A6660', side: THREE.DoubleSide }));
  ring.position.set(wellX, 0.375, wellZ);
  scene.add(ring);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.66, 24), new THREE.MeshStandardMaterial({ color: '#05080C', roughness: 0.1, metalness: 0.4 }));
  water.rotation.x = -Math.PI / 2; water.position.set(wellX, 0.15, wellZ);
  scene.add(water);
  [-0.8, 0.8].forEach((dx) => box(scene, 0.1, 1.8, 0.1, mat('#3A2A1C'), wellX + dx, 0.9, wellZ));
  box(scene, 1.7, 0.1, 0.1, mat('#3A2A1C'), wellX, 1.8, wellZ);
  const axle = cylinder(scene, 0.07, 0.07, 1.4, mat('#5A4030'), wellX, 1.55, wellZ, 12);
  axle.rotation.z = Math.PI / 2;
  ctx.collider(wellX - 0.8, wellX + 0.8, wellZ - 0.78, wellZ + 0.78);
  const bucket = new THREE.Group();
  bucket.position.set(wellX, 0.05, wellZ);
  scene.add(bucket);
  cylinder(bucket, 0.14, 0.11, 0.2, mat('#5A4030'), 0, 0, 0, 14);
  const ropeLine = cylinder(scene, 0.008, 0.008, 1.5, mat('#B8A070'), wellX, 0.8, wellZ, 6);
  const gateKey = keyMesh('#3A3A40', 1.3);
  gateKey.position.set(wellX, 0.18, wellZ);
  gateKey.visible = false;
  gateKey.name = 'gateKey';
  scene.add(gateKey);
  let wellUp = false;
  const wellHit = hitBox(scene, 1.6, 1.2, 1.6, wellX, 0.9, wellZ);
  wellHit.name = 'well';
  ctx.interact(wellHit, {
    prompt: () => wellUp ? null : '도르래 돌리기',
    use: () => {
      if (!ctx.inv.has('crank')) { ctx.ui.toast('도르래 손잡이가 빠져 있어요.'); return; }
      wellUp = true;
      wellHit.visible = false;   // 올라온 열쇠를 가리지 않게
      ctx.inv.remove('crank');
      sound.play('creak');
      ctx.anim(slide(bucket.position, 'y', 1.1, 0.4));
      ctx.anim(slide(gateKey.position, 'y', 1.24, 0.4));
      ctx.anim(slide(ropeLine.scale, 'y', 0.35, 0.4));
      later(2600, () => { gateKey.visible = true; });
    },
  });
  B.item(gateKey, { id: 'gateKey', name: '대문 열쇠', icon: '🗝️', onTake: () => { s.gateKey = true; wellScare(); } });

  // ====================== 신당 ======================
  B.door({ axis: 'z', at: 1, fixed: 6, material: mat('#5A1A14'), opensTo: '+x', lock: { when: () => s.flags, lockedText: '안쪽에서 빗장이 걸려 있는 것 같아요.' } });
  // 제단 (동쪽 벽): 붉은 칠 제단 + 뒤쪽 높은 단(신상 자리)
  const lacquer = mat('#6A100C', { roughness: 0.45 });
  const gold = mat('#C9A040', { metalness: 0.85, roughness: 0.3 });
  box(scene, 0.7, 0.8, 2.2, lacquer, 9.59, 0.4, 1.0);
  box(scene, 0.02, 0.05, 2.2, gold, 9.235, 0.76, 1.0, false);
  box(scene, 0.3, 0.3, 2.1, lacquer, 9.79, 0.95, 1.0);
  ctx.collider(9.24, X1, -0.1, 2.1);
  // 금빛 신상 세 개 (가운데가 가장 커요)
  [[1.0, 1], [0.32, 0.7], [1.68, 0.7]].forEach(([z, sc], i) => {
    const st = new THREE.Group();
    st.position.set(9.8, 1.1, z);
    st.rotation.y = -Math.PI / 2;
    st.scale.setScalar(sc);
    scene.add(st);
    const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.08, 16), gold); lotus.position.y = 0.04; st.add(lotus);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.32, 16), gold); body.position.y = 0.24; st.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), gold); head.position.y = 0.47; st.add(head);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 10), gold); crown.position.y = 0.56; st.add(crown);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 32), gold); halo.position.set(0, 0.47, -0.06); st.add(halo);
    [-1, 1].forEach((sd) => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 8), gold); arm.position.set(sd * 0.1, 0.24, 0.05); arm.rotation.x = 0.9; st.add(arm); });
    st.name = 'statue' + i;
  });
  // 과일 탑 (사과·귤)
  [[9.42, 0.33, '#9A1A14'], [9.42, 1.67, '#D87A1A']].forEach(([x, z, c]) => {
    box(scene, 0.22, 0.04, 0.22, gold, x, 0.82, z, false);
    [[0, 0, 0], [0.07, 0, 0.07], [-0.07, 0, 0.07], [0.07, 0, -0.07], [-0.07, 0, -0.07], [0, 0.09, 0.035], [0, 0.09, -0.035], [0, 0.17, 0]].forEach(([dx, dy, dz]) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mat(c, { roughness: 0.35 })); f.position.set(x + dx, 0.89 + dy, z + dz); scene.add(f);
    });
  });
  // 방울과 부채 (높은 단 위)
  const bells = new THREE.Group(); bells.position.set(9.88, 1.1, 1.4); scene.add(bells);
  cylinder(bells, 0.01, 0.01, 0.35, mat('#8A6A3A'), 0, 0.17, 0);
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), gold); b.position.set(Math.cos(i) * 0.05, 0.3 + (i % 3) * 0.03, Math.sin(i) * 0.05); bells.add(b); }
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20, 0, Math.PI), mat('#C83A2A', { side: THREE.DoubleSide }));
  fan.position.set(9.9, 1.15, 0.62); fan.rotation.y = -Math.PI / 2; fan.rotation.x = 0.2;
  scene.add(fan);
  // 촛불 (꺼지지 않아요): 높은 단 양 끝 + 제단 양옆 큰 촛대
  const flames = [];
  const candle = (x, y, z, hgt) => {
    cylinder(scene, 0.03, 0.03, hgt, mat('#EDE6D6'), x, y + hgt / 2, z, 10);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 8), new THREE.MeshBasicMaterial({ color: '#FFC870' }));
    fl.position.set(x, y + hgt + 0.03, z);
    scene.add(fl);
    const l = new THREE.PointLight(0xff8a40, 1.4, 4.5, 2);
    l.position.set(x - 0.15, y + hgt + 0.1, z);
    scene.add(l);
    flames.push({ fl, l, base: 1.4 });
  };
  candle(9.8, 1.1, 0.02, 0.24); candle(9.8, 1.1, 1.98, 0.24);
  [[9.05, -0.55], [9.05, 2.55]].forEach(([x, z]) => { cylinder(scene, 0.02, 0.06, 1.1, gold, x, 0.55, z, 10); box(scene, 0.12, 0.02, 0.12, gold, x, 1.1, z, false); candle(x, 1.11, z, 0.28); ctx.collider(x - 0.08, x + 0.08, z - 0.08, z + 0.08); });
  const altarNote = paperMesh('신령님 자리', 9.42, 0.805, 0.62, -Math.PI / 2, '#E8D27A');
  altarNote.name = 'altarNote';
  scene.add(altarNote);
  B.readable(altarNote, '쪽지 읽기', '신령님이 계신 자리 그대로.\n\n동 · 남 · 서 · 북');
  const altarBox = B.cabinet({ x: 9.44, y: 0.8, z: 1.0, w: 0.4, h: 0.22, d: 0.3, face: '-x', material: mat('#3A1410'), lock: { when: () => false, lockedText: '앞의 자물쇠로 잠겨 있어요.' }, collide: false });
  const talisman = labelPlane('解寃', 0.12, 0.2, { bg: '#E8D27A', color: '#A82A1E', size: 110, font: 'serif' });
  talisman.rotation.x = -Math.PI / 2;
  talisman.position.set(0, 0.035, 0);
  talisman.name = 'talisman';
  altarBox.inside.add(talisman);
  hitBox(talisman, 0.15, 0.22, 0.08);
  B.item(talisman, { id: 'talisman', name: '해원 부적', icon: '📜', when: () => altarBox.isOpen });
  const altarLock = new THREE.Group();
  altarLock.position.set(9.22, 0.62, 1.0);
  altarLock.rotation.y = -Math.PI / 2;
  altarLock.name = 'altarLock';
  scene.add(altarLock);
  box(altarLock, 0.44, 0.24, 0.02, mat('#3A2A20', { metalness: 0.4 }), 0, 0, 0, false);
  B.wheels({ parent: altarLock, z: 0.03, y: -0.02, n: 4, answer: '3186', labels: ['동', '남', '서', '북'], onSolve: () => { s.altar = true; altarBox.open(); if (ctx.scare) later(1800, () => { warn.visible = true; }); } });
  // 무신도: 퍼즐용 네 장(벽마다 가운데, 별이 그려져 있어요. 동 3, 남 1, 서 8, 북 6) + 벽을 채우는 장식 그림
  [
    { n: 3, x: 9.93, y: 2.25, z: 1.0, face: '-x', robe: '#2F5DA8' },
    { n: 1, x: 8.0, y: 1.75, z: 3.93, face: '-z', robe: '#B8322A' },
    { n: 8, x: 6.07, y: 1.75, z: -0.7, face: '+x', robe: '#E8E4D8' },
    { n: 6, x: 8.0, y: 1.75, z: -1.93, face: '+z', robe: '#3A3A3A' },
  ].forEach((p, i) => {
    const m = B.plate(deityTexture(p.n, p.robe), 0.6, 0.84, p.x, p.y, p.z, p.face, gold);
    m.name = 'deity' + i;
    B.look(m, '그림 보기', '무신도예요. 별이 그려져 있어요.');
  });
  [
    [9.93, 1.75, -1.2, '-x'], [9.93, 1.75, 3.2, '-x'],
    [6.9, 1.6, 3.93, '-z'], [9.1, 1.6, 3.93, '-z'],
    [6.9, 1.6, -1.93, '+z'], [9.1, 1.6, -1.93, '+z'],
    [6.07, 1.6, 2.7, '+x'], [6.07, 1.6, -1.55, '+x'],
  ].forEach(([x, y, z, face], i) => B.plate(muralTexture(i), 0.5, 0.7, x, y, z, face, mat('#3A1A10')));
  // 붉은 부적 줄 (북쪽 벽 아래)
  for (let i = 0; i < 7; i++) B.plate(talismanStrip(i), 0.1, 0.32, 6.5 + i * 0.16, 0.9, -1.925, '+z');
  // 천장 가장자리 종이꽃
  const flowerCols = ['#C81E28', '#E0507A', '#B0102A', '#F07898'];
  for (let i = 0; i < 6; i++) [[6.2 + i * 0.7, 2.78, -1.82], [6.2 + i * 0.7, 2.78, 3.82]].forEach(([x, y, z], k) => {
    const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshStandardMaterial({ color: flowerCols[(i + k) % 4], roughness: 1, flatShading: true }));
    fl.position.set(x, y, z); scene.add(fl);
  });
  for (let i = 0; i < 8; i++) [[6.18, 2.78, -1.6 + i * 0.7], [9.82, 2.78, -1.6 + i * 0.7]].forEach(([x, y, z], k) => {
    const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshStandardMaterial({ color: flowerCols[(i + k + 1) % 4], roughness: 1, flatShading: true }));
    fl.position.set(x, y, z); scene.add(fl);
  });
  // 연등 (은은하게 빛나요)
  const lanternCols = ['#F07898', '#F0C840', '#7AC870', '#E05050', '#F0A0C0', '#F0D060'];
  const lanterns = [];
  [[7.0, -0.8], [8.0, -0.8], [9.0, -0.6], [7.0, 2.8], [8.0, 3.0], [9.0, 2.8]].forEach(([x, z], i) => {
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.24, 14), new THREE.MeshStandardMaterial({ color: lanternCols[i], emissive: new THREE.Color(lanternCols[i]), emissiveIntensity: 0.55, roughness: 0.8 }));
    ln.position.set(x, 2.35, z); scene.add(ln);
    cylinder(scene, 0.004, 0.004, H - 2.47, mat('#222'), x, (H + 2.47) / 2, z, 4);
    lanterns.push(ln);
  });
  // 붉은 천장 천, 방석, 깔개
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.88, 5.88), mat('#4A0806', { side: THREE.DoubleSide }));
  cloth.rotation.x = Math.PI / 2; cloth.position.set(8.0, H - 0.03, 1.0); scene.add(cloth);
  const rugS = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), mat('#5A1A3A'));
  rugS.rotation.x = -Math.PI / 2; rugS.position.set(8.0, 0.01, 1.0); scene.add(rugS);
  [[7.2, 0.6], [7.2, 1.4]].forEach(([x, z]) => box(scene, 0.45, 0.1, 0.45, mat('#9A1A20'), x, 0.05, z));
  const warn = B.plate(canvasTexture(400, 200, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#7A0A08'; g.font = "bold 110px 'Gowun Dodum', serif"; g.textAlign = 'center';
    g.fillText('나가지 마', w / 2, 140);
  }), 1.4, 0.7, 8.0, 2.55, 3.92, '-z');
  warn.material.transparent = true;
  warn.visible = false;

  // ====================== 광 ======================
  B.door({ axis: 'z', at: 6, fixed: 6, material: mat('#4A3020'), opensTo: '+x', lock: { code: ['406'], title: '광 자물쇠' } });
  const gwangNote = B.plate(talismanTexture('금줄 두른 독\n해 지는 쪽부터'), 0.3, 0.42, 5.93, 1.55, 5.1, '-x');
  B.readable(gwangNote, '쪽지 읽기', '금줄 두른 독\n해 지는 쪽부터');
  // 선반 (뒤판 + 칸막이만 있어서 물건이 보여요)
  box(scene, 0.03, 1.6, 2.2, mat('#4A3020'), 9.92, 0.8, 6.0);
  [4.92, 7.08].forEach((z) => box(scene, 0.45, 1.6, 0.03, mat('#4A3020'), 9.7, 0.8, z));
  ctx.collider(9.47, X1, 4.9, 7.1);
  [0.5, 1.0, 1.5].forEach((y) => box(scene, 0.45, 0.03, 2.2, mat('#3A2414'), 9.7, y, 6.0, false));
  const hammer = new THREE.Group();
  hammer.position.set(9.6, 1.03, 6.2);
  hammer.name = 'hammer';
  scene.add(hammer);
  box(hammer, 0.04, 0.04, 0.32, mat('#6A4A2A'), 0, 0, 0);
  box(hammer, 0.07, 0.07, 0.14, mat('#3A3A40', { metalness: 0.7 }), 0, 0, 0.17);
  hitBox(hammer, 0.2, 0.15, 0.45);
  B.item(hammer, { id: 'hammer', name: '망치', icon: '🔨' });
  box(scene, 0.8, 0.9, 0.6, mat('#8A7A50'), 7.0, 0.45, 7.4);
  ctx.collider(6.6, 7.4, 7.1, 7.7);

  // ====================== 대문 (출구) ======================
  const gateL = new THREE.Group(); gateL.position.set(-0.8, 0, Z1 - 0.02); scene.add(gateL);
  const gateR = new THREE.Group(); gateR.position.set(0.8, 0, Z1 - 0.02); scene.add(gateR);
  const gateMat = mat('#3A2414');
  box(gateL, 0.8, 2.2, 0.08, gateMat, 0.4, 1.1, 0);
  box(gateR, 0.8, 2.2, 0.08, gateMat, -0.4, 1.1, 0);
  const gateBlock = ctx.collider(-0.8, 0.8, Z1 - 0.1, Z1);
  const seal = labelPlane('封', 0.22, 0.36, { bg: '#C8322A', color: '#1A0A08', size: 150, font: 'serif' });
  seal.position.set(0, 1.55, Z1 - 0.07); seal.rotation.y = Math.PI;
  scene.add(seal);
  const padlock = box(scene, 0.14, 0.16, 0.06, mat('#2A2A30', { metalness: 0.7 }), 0, 1.0, Z1 - 0.1);
  const bar = box(scene, 1.7, 0.08, 0.1, mat('#5A3A2A', { roughness: 0.9 }), 0, 1.3, Z1 - 0.14);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: '#141C2C' }));
  outside.position.set(0, 1.4, Z1 + 0.8); outside.rotation.y = Math.PI;
  scene.add(outside);
  const gateHit = hitBox(scene, 1.7, 2.2, 0.3, 0, 1.1, Z1 - 0.15);
  gateHit.name = 'gate';
  ctx.interact(gateHit, {
    prompt: () => s.barOff ? null : '대문 열기',
    use: () => {
      if (!s.sealOff) {
        if (!ctx.inv.has('talisman')) { ctx.ui.toast('붉은 부적이 대문을 봉하고 있어요.'); return; }
        s.sealOff = true; ctx.inv.remove('talisman');
        seal.material.color.set('#2A2A2A'); sound.play('zap');
        ctx.ui.toast('해원 부적을 붙이자 붉은 부적이 검게 타들어 갔어요.');
        return;
      }
      if (!s.lockOff) {
        if (!ctx.inv.has('gateKey')) { ctx.ui.toast('커다란 자물쇠가 걸려 있어요.'); return; }
        s.lockOff = true; ctx.inv.remove('gateKey'); padlock.visible = false; sound.play('unlock');
        ctx.ui.toast('자물쇠가 풀렸어요.');
        return;
      }
      if (!ctx.inv.has('hammer')) { ctx.ui.toast('빗장이 녹슬어 꿈쩍도 안 해요.'); return; }
      s.barOff = true; ctx.inv.remove('hammer'); sound.play('clank');
      ctx.anim(slide(bar.position, 'x', 1.9, 1.2));
      gateBlock.off = true;
      later(900, () => { sound.play('door'); ctx.anim(tween(gateL, 'rotation', 'y', -1.4, 1)); ctx.anim(tween(gateR, 'rotation', 'y', 1.4, 1)); });
      later(2200, ctx.finish);
    },
  });

  // ====================== 공포 (눈으로만) ======================
  // 귀신은 사진처럼 그린 그림을 세운 판이에요. 늘 나를 향해 돌아서고, 어둠 속에서도 아주 희미하게 윤곽이 보여요.
  const ghostTexA = ghostTexture(0.42, ctx.scare), ghostTexB = ghostTexture(-0.3, ctx.scare);   // 놀래키기를 켜면 소복에 피가 묻어 있어요
  const ghostMat = new THREE.MeshStandardMaterial({ map: ghostTexA, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, emissive: new THREE.Color('#FFFFFF'), emissiveMap: ghostTexA, emissiveIntensity: 0.12 });
  const ghostGeo = new THREE.PlaneGeometry(0.95, 1.95);
  ghostGeo.translate(0, 0.975, 0);   // 발이 바닥에 닿게
  const ghost = new THREE.Mesh(ghostGeo, ghostMat);
  ghost.visible = false;
  ghost.name = 'ghost';
  scene.add(ghost);
  const faceTo = (x, z) => {
    ghost.position.set(x, 0, z);
    const t = Math.random() < 0.5 ? ghostTexA : ghostTexB;   // 고개를 꺾은 방향이 매번 달라요
    ghostMat.map = t; ghostMat.emissiveMap = t; ghostMat.needsUpdate = true;
  };
  const ahead = (d, side = 0) => {
    const p = ctx.player();
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
    const sx = -dir.z, sz = dir.x;
    return [p.x + dir.x * d + sx * side, p.z + dir.z * d + sz * side];
  };
  const inYard = (x, z) => x > -5.6 && x < 5.6 && z > -1.4 && z < 7.6;
  // 마당 전구가 다시 켜질 때마다, 귀신이 조금씩 더 가까이 서 있어요
  let creepDist = 9, creepCool = 6;
  function yardLit() {
    const p = ctx.player();
    if (!inYard(p.x, p.z) || creepCool > 0 || ghost.visible) return;
    creepCool = 14;
    const d = ctx.scare ? creepDist : 9;
    for (let tries = 0; tries < 8; tries++) {
      const [x, z] = ahead(d, rnd(-2.5, 2.5));
      if (inYard(x, z) && freeSpot(x, z)) {
        faceTo(x, z);
        ghost.visible = true;
        if (ctx.scare) creepDist = Math.max(2.4, creepDist - 1.6);
        later(ctx.scare ? 1400 : 2200, () => { ghost.visible = false; });
        return;
      }
    }
  }
  // 어느 방에서든: 내가 있는 방의 불이 다시 켜지는 순간, 가끔 방 안 어딘가에 서 있어요 (놀래키기를 켰을 때만)
  let anyCool = 12;
  function roomLit(L) {
    if (!ctx.scare || anyCool > 0 || ghost.visible) return;
    const p = ctx.player();
    const r = ROOMS.find((q) => q.name === L.room && p.x >= q.x0 && p.x <= q.x1 && p.z >= q.z0 && p.z <= q.z1);
    if (!r || r.name === '마당' || Math.random() > 0.35) return;
    for (let tries = 0; tries < 10; tries++) {
      const [x, z] = ahead(rnd(1.6, 4.2), rnd(-1.6, 1.6));
      if (x > r.x0 + 0.4 && x < r.x1 - 0.4 && z > r.z0 + 0.4 && z < r.z1 - 0.4 && freeSpot(x, z)) {
        anyCool = rnd(18, 30);
        faceTo(x, z);
        ghost.visible = true;
        later(rnd(500, 1100), () => { ghost.visible = false; });
        return;
      }
    }
  }
  lamps.forEach((L) => { if (L.room !== '마당' && L.room !== '대청') L.onEvents.push(() => roomLit(L)); });
  // 대청은 영정·그림자가 있으니 귀신은 가끔만
  daecheongLamp.onEvents.push(() => { if (Math.random() < 0.4) roomLit(daecheongLamp); });
  // 불이 꺼지는 순간, 아주 가끔 어둠 속에 희미한 형체가 남아 있어요
  lamps.forEach((L) => L.offEvents.push(() => {
    if (!ctx.scare || anyCool > 0 || ghost.visible || Math.random() > 0.12) return;
    const p = ctx.player();
    const r = ROOMS.find((q) => q.name === L.room && p.x >= q.x0 && p.x <= q.x1 && p.z >= q.z0 && p.z <= q.z1);
    if (!r) return;
    const [x, z] = ahead(rnd(2.5, 4), rnd(-1, 1));
    if (!(x > r.x0 + 0.4 && x < r.x1 - 0.4 && z > r.z0 + 0.4 && z < r.z1 - 0.4 && freeSpot(x, z))) return;
    anyCool = rnd(18, 30);
    faceTo(x, z);
    ghost.visible = true;
    later(700, () => { ghost.visible = false; });
  }));
  yardLampA.onEvents.push(yardLit);
  yardLampB.onEvents.push(yardLit);
  // 신당에 처음 들어가면, 다음에 불이 켜질 때 구석에 서 있어요
  let shrineSeen = false;
  shrineLamp.onEvents.push(() => {
    const p = ctx.player();
    if (!ctx.scare || shrineSeen || !(p.x > 6 && p.z > -2 && p.z < 4) || ghost.visible) return;
    shrineSeen = true;
    faceTo(6.55, 3.5);
    ghost.visible = true;
    later(1100, () => { ghost.visible = false; });
  });
  // 대청 영정: 불이 켜질 때마다 가끔 얼굴이 바뀌어 있어요 (오방기를 맞춘 뒤에는 더 자주)
  // 영정 사진: assets/mudang/portrait.jpg (AI로 만든 가상 인물). 불러오기 전과 실패했을 때는 그린 그림을 써요.
  let portraitCalm = portraitTexture(false), portraitDead = portraitTexture(true);
  portrait.material.map = portraitCalm;
  portrait.material.needsUpdate = true;
  const photo = new Image();
  photo.onload = () => {
    portraitCalm = photoPortrait(photo, false);
    portraitDead = photoPortrait(photo, true);
    portrait.material.map = portraitCalm;
    portrait.material.needsUpdate = true;
  };
  photo.src = 'assets/mudang/portrait.jpg';
  daecheongLamp.onEvents.push(() => {
    const chance = s.flags ? 0.55 : 0.3;
    portrait.material.map = ctx.scare && Math.random() < chance ? portraitDead : portraitCalm;
    portrait.material.needsUpdate = true;
  });
  // 대청에서 보면 안방 문 창호지 너머로 사람 그림자가 비쳤다가 사라져요 (안방 문이 닫혀 있을 때)
  const shadowMat = new THREE.MeshBasicMaterial({ map: silhouetteTexture(), transparent: true, opacity: 0, depthWrite: false });
  const doorShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.9), shadowMat);
  doorShadow.position.set(0.5, 1.02, -0.03);
  doorShadow.rotation.y = Math.PI;
  doorShadow.name = 'doorShadow';
  anDoor.hinge.add(doorShadow);
  let shadowCool = 8;
  daecheongLamp.onEvents.push(() => {
    const p = ctx.player();
    if (!ctx.scare || anDoor.isOpen || shadowCool > 0 || !(p.x > -3 && p.x < 3 && p.z < -2) || Math.random() > 0.45) return;
    shadowCool = 20;
    let t = 0;
    ctx.anim((dt) => {
      t += dt;
      shadowMat.opacity = t < 0.8 ? t / 0.8 * 0.85 : t < 2.2 ? 0.85 : Math.max(0, 0.85 - (t - 2.2) / 0.5 * 0.85);
      doorShadow.position.x = 0.5 + Math.min(t, 2.2) * 0.06;   // 천천히 옆으로 움직여요
      return t > 2.7;
    });
  });
  // 우물에서 열쇠를 꺼내면 모든 불이 꺼졌다가, 켜지는 순간 화면 가득 얼굴
  const closeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ map: faceTexture(), depthTest: false, depthWrite: false }));
  closeFace.position.set(0, -0.03, -0.42);
  closeFace.renderOrder = 999;
  closeFace.visible = false;
  closeFace.name = 'closeFace';
  camera.add(closeFace);
  function wellScare() {
    blackout = 1.6;
    if (!ctx.scare) return;
    later(1600, () => { closeFace.visible = true; later(550, () => { closeFace.visible = false; }); });
  }
  // 신당 빗장이 풀리면 대청 창호지에 손자국
  const hands = B.plate(canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = ctx.scare ? 'rgba(92,5,4,.92)' : 'rgba(26,20,16,.88)';   // 놀래키기를 켜면 피, 끄면 그을음
    [[60, 80, 0.2], [150, 130, -0.3], [100, 190, 0.1], [190, 60, 0.4]].forEach(([x, y, r]) => {
      g.save(); g.translate(x, y); g.rotate(r);
      g.beginPath(); g.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2); g.fill();
      [-14, -5, 4, 13].forEach((fx, k) => { g.beginPath(); g.ellipse(fx, -30 - (k % 2) * 4, 4, 12, 0, 0, Math.PI * 2); g.fill(); });
      g.beginPath(); g.ellipse(22, -6, 4, 10, 0.8, 0, Math.PI * 2); g.fill();
      g.restore();
    });
  }), 1.2, 1.2, 2.93, 1.5, -2.9, '-x');
  hands.material.transparent = true;
  hands.visible = false;

  // 벽과 바닥, 대문의 핏자국 (놀래키기를 켰을 때만)
  if (ctx.scare) {
    const decal = (tex, w, hgt, x, y, z, face, rot = 0, parent = scene) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.1 }));   // 불빛에 번들거려요
      m.position.set(x, y, z);
      m.rotation.y = B.FACE[face];
      m.rotation.z = rot;
      m.raycast = () => {};   // 조준을 가리지 않게
      parent.add(m);
      return m;
    };
    const decalH = (tex, w, hgt, ...rest) => decal(tex, w * 1.6, hgt * 1.6, ...rest);   // 손자국은 실제 손보다 조금 크게
    // 건넌방: 문 옆 벽 손자국, 이불 위 벽에 튄 피
    decalH(bloodHandTexture(1), 0.32, 0.64, 3.075, 1.25, -2.85, '+x', 0.1);
    decal(bloodSplatTexture(2), 1.6, 1.6, 7.4, 1.4, -5.925, '+z');
    // 대청: 안방 문 쪽 벽에 이어지는 손자국 + 바닥에 끌린 자국
    decalH(bloodHandTexture(3), 0.3, 0.6, -2.925, 1.35, -5.3, '+x', -0.2);
    decalH(bloodHandTexture(4), 0.3, 0.6, -2.925, 1.0, -4.85, '+x', 0.3);
    decalH(bloodHandTexture(5), 0.3, 0.6, -2.925, 0.75, -2.6, '+x', -0.1);
    const trailTex = bloodTrailTexture();
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.0), new THREE.MeshStandardMaterial({ map: trailTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.12 }));
    trail.rotation.x = -Math.PI / 2;
    trail.rotation.z = -2.0;              // 대청 가운데에서 안방 문 쪽으로
    trail.position.set(-1.45, 0.012, -3.3);
    trail.raycast = () => {};
    scene.add(trail);
    // 안방: 벽에 튄 피, 반닫이 옆 손자국
    decal(bloodSplatTexture(6), 1.6, 1.6, -4.3, 1.45, -2.075, '-z');
    decalH(bloodHandTexture(7), 0.3, 0.6, -8.925, 1.2, -5.25, '+x', 0.2);
    // 부엌: 아궁이 옆 벽
    decal(bloodSplatTexture(8), 0.9, 0.9, -8.925, 1.3, 2.4, '+x');
    // 신당: 제단 옆 벽
    decal(bloodSplatTexture(9), 0.8, 0.8, 9.3, 0.9, 3.925, '-z');
    decalH(bloodHandTexture(10), 0.28, 0.56, 9.925, 1.3, -0.6, '-x', 0.15);
    // 대문 안쪽: 나가려고 몸부림친 손자국 (문이 열리면 같이 움직여요)
    [[gateL, 0.25, 1.55, -0.2], [gateL, 0.55, 1.15, 0.25], [gateR, -0.3, 1.4, 0.1], [gateR, -0.6, 0.95, -0.35]].forEach(([gt, x, y, rot], i) => decalH(bloodHandTexture(20 + i), 0.26, 0.52, x, y, -0.05, '-z', rot, gt));
  }

  ctx.setGoal('무당 집에 갇혔어요. 불이 켜진 동안 잘 봐 두세요.');

  // ---------- 매 프레임 ----------
  return {
    update(dt) {
      creepCool = Math.max(0, creepCool - dt);
      anyCool = Math.max(0, anyCool - dt);
      shadowCool = Math.max(0, shadowCool - dt);
      if (ghost.visible) {
        // 늘 나를 향해 돌아서고, 아주 조금씩 흔들려요
        ghost.rotation.y = Math.atan2(camera.position.x - ghost.position.x, camera.position.z - ghost.position.z);
        ghost.rotation.z = Math.sin(performance.now() / 700) * 0.015;
      }
      if (blackout > 0) blackout -= dt;
      lamps.forEach((L) => {
        L.t -= dt;
        if (L.t <= 0) {
          L.isOn = !L.isOn;
          L.t = L.isOn ? rnd(L.on[0], L.on[1]) : rnd(L.off[0], L.off[1]);
          if (L.isOn) { L.burst = 0.35; L.onEvents.forEach((fn) => fn()); } else L.offEvents.forEach((fn) => fn());
        }
        if (L.burst > 0) L.burst -= dt;
        let v = L.isOn ? 1 : 0.1;   // 꺼져도 아주 희미하게 남아요
        if (L.burst > 0) v = Math.random() < 0.5 ? 1 : 0.1;
        if (blackout > 0) v = 0;
        L.l.intensity = L.base * v;
        L.bulb.material.emissiveIntensity = v * 2.5;
      });
      // 촛불이 일렁이고, 우물 장면에서는 함께 꺼져요
      flames.concat(hallFlames).forEach((f) => {
        const k = blackout > 0 ? 0 : 0.8 + Math.random() * 0.35;
        f.l.intensity = f.base * k;
        f.fl.visible = blackout <= 0;
        f.fl.scale.y = 0.85 + Math.random() * 0.3;
      });
      lanterns.forEach((ln) => { ln.material.emissiveIntensity = blackout > 0 ? 0 : 0.55; });
      jijeon.forEach((j, i) => { j.rotation.z = Math.sin(windT * 0.9 + i * 1.7) * 0.07; });
      // 바람에 깃발이 살랑
      windT += dt;
      flags.forEach((f, i) => { f.cloth.rotation.y = Math.sin(windT * 1.3 + i) * 0.25; });
      if (s.flags && !hands.visible) hands.visible = true;
    },
    hint() { return ''; },
    dispose() { timers.forEach(clearTimeout); },
  };
}

// ---------- 그림 ----------
function talismanTexture(text) {
  return canvasTexture(200, 320, (g, w, h) => {
    g.fillStyle = '#E8D27A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#A82A1E'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#A82A1E'; g.font = "bold 30px 'Gowun Dodum', serif"; g.textAlign = 'center';
    const lines = text.split('\n');
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 42 + 10));
  });
}

function screenPanel(n, sealed, seed) {
  return canvasTexture(176, 560, (g, w, h) => {
    g.fillStyle = '#D8CCA8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3A2A1C'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.strokeStyle = '#3A3020'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(30, h - 40); g.quadraticCurveTo(w * 0.4, h * 0.5, w - 30, 60); g.stroke();
    let k = seed * 7 + 3;
    const r = () => (k = (k * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) {
      const x = 30 + r() * (w - 60), y = 50 + (i / Math.max(1, n)) * (h - 160) + r() * 30;
      g.fillStyle = '#F4F0E4'; g.beginPath(); g.ellipse(x, y, 19, 9, -0.3, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#F4F0E4'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x - 26, y - 12); g.moveTo(x + 6, y - 2); g.lineTo(x + 20, y - 16); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.arc(x + 14, y - 4, 3.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#B8322A'; g.fillRect(x + 12, y - 9, 4, 3);
    }
    if (sealed) { g.fillStyle = '#B8322A'; g.fillRect(w - 46, h - 70, 30, 30); g.fillStyle = '#E8C0A0'; g.fillRect(w - 40, h - 64, 7, 7); g.fillRect(w - 29, h - 53, 7, 7); }
  });
}

function deityTexture(n, robe) {
  return canvasTexture(300, 420, (g, w, h) => {
    g.fillStyle = '#C8B890'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#D8A030'; g.beginPath(); g.arc(w / 2, 150, 54, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#E8D0B0'; g.beginPath(); g.ellipse(w / 2, 150, 34, 42, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.fillRect(w / 2 - 18, 140, 10, 4); g.fillRect(w / 2 + 8, 140, 10, 4);
    g.fillStyle = '#1A1A1A'; g.fillRect(w / 2 - 40, 98, 80, 22);
    g.fillStyle = robe; g.beginPath(); g.moveTo(w / 2 - 40, 195); g.lineTo(w / 2 + 40, 195); g.lineTo(w / 2 + 100, h - 20); g.lineTo(w / 2 - 100, h - 20); g.fill();
    g.strokeStyle = '#3A2A1C'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#F4E8A0'; g.font = '34px serif'; g.textAlign = 'center';
    for (let i = 0; i < n; i++) { const a = -Math.PI * 0.9 + (i / Math.max(1, n - 1)) * Math.PI * 0.8; g.fillText('★', w / 2 + Math.cos(a) * 110, 150 + Math.sin(a) * 110 + 12); }
  });
}

// ---------- 무서운 그림 (사진처럼 보이게 한 겹씩 그려요. 피 대신 검은색·회색만 써요) ----------
// 필름 입자: 픽셀마다 밝기를 조금씩 흔들어요
function grain(g, w, h, amount) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const n = (Math.random() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
function vignette(g, w, h, strength) {
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${strength})`);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
}
// 젖은 머리카락 한 올씩 (x0, y0에서 아래로)
function hairStrands(g, cx, top, spread, len, count, seed) {
  let k = seed;
  const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const x0 = cx + (r() - 0.5) * spread;
    const y0 = top + r() * 20;
    const l = len * (0.6 + r() * 0.5);
    const sway = (r() - 0.5) * 40;
    g.strokeStyle = `rgba(${4 + r() * 10},${4 + r() * 8},${6 + r() * 8},${0.55 + r() * 0.4})`;
    g.lineWidth = 0.8 + r() * 2.4;
    g.beginPath();
    g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + sway * 0.3, y0 + l * 0.35, x0 + sway, y0 + l * 0.7, x0 + sway * 0.6 + (r() - 0.5) * 20, y0 + l);
    g.stroke();
  }
}

// 흰 소복 귀신 전신 (배경은 투명). tilt: 고개를 꺾은 정도(라디안)
function ghostTexture(tilt, bloody = false) {
  return canvasTexture(512, 1024, (g, w, h) => {
    const cx = w / 2;
    let k = Math.round((tilt + 1) * 1000);
    const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    // 길게 늘어진 팔 (소매 밑으로)
    [[-1, 168], [1, 344]].forEach(([sd, ax]) => {
      const handY = 700 + sd * 12;
      const arm = g.createLinearGradient(ax, 300, ax, handY);
      arm.addColorStop(0, '#B8BCB6'); arm.addColorStop(1, '#9EA4A0');
      g.strokeStyle = arm; g.lineCap = 'round';
      g.lineWidth = 22; g.beginPath(); g.moveTo(ax, 320); g.quadraticCurveTo(ax + sd * 10, 520, ax + sd * 4, handY); g.stroke();
      // 손과 긴 손가락
      g.fillStyle = '#A6ACA8';
      g.beginPath(); g.ellipse(ax + sd * 4, handY + 18, 16, 26, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#9AA09C'; g.lineWidth = 5;
      for (let f = 0; f < 4; f++) { const fx = ax + sd * 4 - 12 + f * 8; g.beginPath(); g.moveTo(fx, handY + 34); g.quadraticCurveTo(fx + sd * 3, handY + 70, fx + (f - 1.5) * 3, handY + 96 + (f % 2) * 8); g.stroke(); }
      g.strokeStyle = 'rgba(40,44,42,.5)'; g.lineWidth = 1.5;
      for (let f = 0; f < 4; f++) { const fx = ax + sd * 4 - 12 + f * 8; g.beginPath(); g.moveTo(fx + 2, handY + 40); g.lineTo(fx + 2, handY + 90); g.stroke(); }
    });
    // 소복 (아래가 해진 흰 옷)
    g.beginPath();
    g.moveTo(cx - 70, 250);
    g.quadraticCurveTo(cx - 120, 300, cx - 150, 560);
    g.lineTo(cx - 175, 940);
    for (let x = cx - 175; x <= cx + 175; x += 14) g.lineTo(x, 940 + r() * 60 - (r() < 0.2 ? 50 : 0));
    g.lineTo(cx + 150, 560);
    g.quadraticCurveTo(cx + 120, 300, cx + 70, 250);
    g.closePath();
    const cloth = g.createLinearGradient(0, 250, 0, 1000);
    cloth.addColorStop(0, '#E2DED2'); cloth.addColorStop(0.6, '#C8C3B6'); cloth.addColorStop(1, '#9A958A');
    g.fillStyle = cloth; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 46; i++) {   // 옷 주름
      const x = cx - 160 + r() * 320;
      g.strokeStyle = `rgba(70,66,58,${0.08 + r() * 0.16})`; g.lineWidth = 4 + r() * 14;
      g.beginPath(); g.moveTo(x, 260 + r() * 80); g.quadraticCurveTo(x + (r() - 0.5) * 40, 600, x + (r() - 0.5) * 60, 1000); g.stroke();
    }
    for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(50,46,40,${0.06 + r() * 0.12})`; g.beginPath(); g.ellipse(cx - 170 + r() * 340, 650 + r() * 320, 10 + r() * 40, 6 + r() * 30, r(), 0, Math.PI * 2); g.fill(); }
    if (bloody) {
      // 치마 아래부터 피에 젖은 얼룩, 흘러내린 자국, 움켜쥔 손자국
      const br = bloodRand(Math.round((tilt + 2) * 50));
      const soak = g.createLinearGradient(0, 760, 0, 1000);
      soak.addColorStop(0, 'rgba(96,6,5,0)'); soak.addColorStop(0.3, 'rgba(96,6,5,.75)'); soak.addColorStop(1, 'rgba(45,2,2,.96)');
      g.fillStyle = soak; g.fillRect(0, 760, w, 260);
      for (let i = 0; i < 12; i++) bloodBlob(g, cx - 130 + br() * 260, 480 + br() * 460, 32 + br() * 34, 28 + br() * 34, br);
      bloodDrips(g, cx - 40, 380, 7, 520, 160, br);
      bloodDrips(g, cx + 60, 520, 5, 380, 90, br);
      // 앞자락을 움켜쥔 손자국
      g.save(); g.translate(cx + 40, 640); g.rotate(0.3);
      bloodBlob(g, 0, 0, 26, 30, br);
      [-18, -6, 6, 18].forEach((fx) => { g.fillStyle = 'rgba(92,5,4,.9)'; g.beginPath(); g.ellipse(fx, -36, 5, 18, 0, 0, Math.PI * 2); g.fill(); });
      g.restore();
    }
    g.restore();
    // 소매
    [[-1], [1]].forEach(([sd]) => {
      g.fillStyle = '#D6D2C6';
      g.beginPath(); g.moveTo(cx + sd * 70, 255); g.quadraticCurveTo(cx + sd * 125, 300, cx + sd * 112, 470); g.lineTo(cx + sd * 72, 470); g.closePath(); g.fill();
    });
    // 목과 꺾인 고개
    const hx = cx + Math.sin(tilt) * 46, hy = 168 + Math.abs(tilt) * 22;
    g.strokeStyle = '#A8AEAA'; g.lineWidth = 30; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, 260); g.quadraticCurveTo(cx + Math.sin(tilt) * 10, 225, hx, hy + 40); g.stroke();
    g.save();
    g.translate(hx, hy); g.rotate(tilt);
    const skin = g.createRadialGradient(-10, -10, 10, 0, 0, 90);
    skin.addColorStop(0, '#C4CAC6'); skin.addColorStop(1, '#7E8682');
    g.fillStyle = skin; g.beginPath(); g.ellipse(0, 0, 58, 76, 0, 0, Math.PI * 2); g.fill();
    // 머리카락 틈으로 보이는 눈 하나
    g.fillStyle = '#0A0A0A'; g.beginPath(); g.ellipse(16, 2, 17, 11, 0.1, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#C8C8C0'; g.beginPath(); g.ellipse(16, 2, 12, 6, 0.1, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#050505'; g.beginPath(); g.arc(19, 2, 3.2, 0, Math.PI * 2); g.fill();
    // 얼굴을 덮은 머리카락
    hairStrands(g, -28, -86, 110, 300, 520, 7);
    hairStrands(g, 40, -86, 40, 220, 90, 11);
    g.fillStyle = 'rgba(6,6,8,.95)'; g.beginPath(); g.ellipse(0, -46, 64, 44, 0, Math.PI, 0); g.fill();
    g.restore();
    // 어깨 위로 흘러내린 긴 머리
    hairStrands(g, hx, hy + 30, 150, 420, 420, 23);
    if (bloody) {
      // 붉게 물든 손끝
      [[-1, 168], [1, 344]].forEach(([sd, ax]) => { const hy2 = 700 + sd * 12; g.fillStyle = 'rgba(80,4,3,.9)'; g.beginPath(); g.ellipse(ax + sd * 4, hy2 + 86, 18, 22, 0, 0, Math.PI * 2); g.fill(); bloodDrips(g, ax + sd * 4, hy2 + 100, 2, 70, 14, bloodRand(sd + 5)); });
    }
    grain(g, w, h, 22);
  });
}

// 화면을 꽉 채우는 얼굴 (우물 장면)
function faceTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const skin = g.createRadialGradient(w / 2, 250, 30, w / 2, 280, 260);
    skin.addColorStop(0, '#C2C8C2'); skin.addColorStop(0.7, '#7C847E'); skin.addColorStop(1, '#2A2E2C');
    g.fillStyle = skin; g.beginPath(); g.ellipse(w / 2, 290, 180, 250, 0, 0, Math.PI * 2); g.fill();
    // 핏줄 (어두운 회청색)
    g.strokeStyle = 'rgba(50,60,70,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const x = 120 + Math.random() * 270, y = 150 + Math.random() * 260; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40); g.stroke(); }
    // 텅 빈 눈구멍과 바늘 같은 눈동자
    [[178, 250], [334, 246]].forEach(([x, y], i) => {
      const sock = g.createRadialGradient(x, y, 4, x, y, 70);
      sock.addColorStop(0, 'rgba(0,0,0,1)'); sock.addColorStop(0.55, 'rgba(0,0,0,.95)'); sock.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sock; g.beginPath(); g.ellipse(x, y, 72, 54, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#E8E8E0'; g.beginPath(); g.arc(x + (i ? -6 : 6), y + 2, 4, 0, Math.PI * 2); g.fill();
      // 검은 눈물
      g.strokeStyle = 'rgba(8,8,8,.8)'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 6, y + 40); g.bezierCurveTo(x - 10, y + 100, x - 2, y + 150, x - 8, y + 220); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(x + 14, y + 44); g.lineTo(x + 16, y + 120); g.stroke();
    });
    // 벌어진 입
    const m = g.createRadialGradient(w / 2, 430, 4, w / 2, 430, 70);
    m.addColorStop(0, '#000'); m.addColorStop(0.7, '#050505'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.beginPath(); g.ellipse(w / 2, 430, 44, 72, 0, 0, Math.PI * 2); g.fill();
    // 얼굴 위로 흘러내린 머리카락
    hairStrands(g, w / 2, -20, 420, 360, 700, 3);
    hairStrands(g, 70, 60, 120, 460, 160, 5);
    hairStrands(g, 440, 60, 120, 460, 160, 9);
    grain(g, w, h, 40);
    vignette(g, w, h, 0.95);
  });
}

// 낡은 흑백 영정 사진. dead면 눈이 검은 구멍이 되고 검은 눈물이 흘러요.
function portraitTexture(dead) {
  return canvasTexture(400, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#8A8478'); bg.addColorStop(1, '#55504A');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const cx = w / 2, fy = dead ? 214 : 210, sy = dead ? 1.08 : 1;
    // 한복 어깨와 흰 동정
    g.fillStyle = '#26231F';
    g.beginPath(); g.moveTo(cx - 60, 300); g.quadraticCurveTo(cx - 170, 340, cx - 190, h); g.lineTo(cx + 190, h); g.quadraticCurveTo(cx + 170, 340, cx + 60, 300); g.fill();
    g.strokeStyle = '#D8D4C8'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(cx - 48, 312); g.lineTo(cx + 6, 400); g.lineTo(cx + 52, 318); g.stroke();
    // 목
    g.fillStyle = '#8C8476'; g.fillRect(cx - 26, 280, 52, 50);
    // 얼굴
    g.save(); g.translate(cx, fy); g.scale(1, sy);
    const face = g.createRadialGradient(-14, -20, 10, 0, 0, 110);
    face.addColorStop(0, '#CEC6B6'); face.addColorStop(0.75, '#9A9282'); face.addColorStop(1, '#6E675C');
    g.fillStyle = face; g.beginPath(); g.ellipse(0, 0, 78, 98, 0, 0, Math.PI * 2); g.fill();
    // 쪽 찐 회색 머리
    g.fillStyle = '#3A3734'; g.beginPath(); g.ellipse(0, -58, 84, 56, 0, Math.PI, 0); g.fill();
    g.strokeStyle = 'rgba(150,146,140,.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(-4, -110); g.quadraticCurveTo(-40 - i * 2, -90, -80 + i, -50); g.stroke(); g.beginPath(); g.moveTo(4, -110); g.quadraticCurveTo(40 + i * 2, -90, 80 - i, -50); g.stroke(); }
    g.strokeStyle = 'rgba(30,28,26,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, -64); g.stroke();
    // 주름
    g.strokeStyle = 'rgba(60,52,44,.35)'; g.lineWidth = 1.6;
    [[-40, -36], [-36, -28], [-30, -20]].forEach(([y, l]) => { g.beginPath(); g.moveTo(-l, y); g.quadraticCurveTo(0, y - 4, -l * -1, y); g.stroke(); });
    [[-1], [1]].forEach(([sd]) => {
      g.beginPath(); g.moveTo(sd * 22, 26); g.quadraticCurveTo(sd * 40, 52, sd * 30, 70); g.stroke();
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sd * 58, -6 + i * 6); g.lineTo(sd * 70, -10 + i * 8); g.stroke(); }
    });
    // 코
    g.strokeStyle = 'rgba(60,52,44,.45)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-4, -6); g.quadraticCurveTo(-10, 26, -12, 32); g.quadraticCurveTo(0, 38, 12, 32); g.stroke();
    if (!dead) {
      // 가늘게 뜬 눈이 이쪽을 봐요
      [[-1], [1]].forEach(([sd]) => {
        g.fillStyle = '#D8D2C4'; g.beginPath(); g.ellipse(sd * 30, -8, 15, 5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1A1814'; g.beginPath(); g.arc(sd * 30 + (sd > 0 ? -3 : 3), -8, 4.5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(40,34,28,.8)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(sd * 14, -11); g.quadraticCurveTo(sd * 30, -17, sd * 46, -10); g.stroke();
      });
      g.strokeStyle = 'rgba(50,40,34,.85)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-22, 54); g.quadraticCurveTo(0, 50, 22, 56); g.stroke();
    } else {
      // 텅 빈 검은 눈과 흘러내리는 검은 눈물, 벌어진 입
      [[-1], [1]].forEach(([sd]) => {
        const e = g.createRadialGradient(sd * 30, -6, 2, sd * 30, -6, 28);
        e.addColorStop(0, '#000'); e.addColorStop(0.7, '#050505'); e.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = e; g.beginPath(); g.ellipse(sd * 30, -6, 27, 21, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(6,6,6,.85)'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(sd * 30, 12); g.bezierCurveTo(sd * 26, 50, sd * 34, 80, sd * 28, 120); g.stroke();
      });
      const m = g.createRadialGradient(0, 62, 2, 0, 62, 30);
      m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = m; g.beginPath(); g.ellipse(0, 62, 16, 30, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // 누렇게 바랜 색, 긁힌 자국, 먼지
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(190,170,130,.55)'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(230,226,215,${0.08 + Math.random() * 0.2})`; g.lineWidth = 0.8; const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 30, h); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,18,14,${Math.random() * 0.35})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 2.5, 0, Math.PI * 2); g.fill(); }
    grain(g, w, h, 36);
    vignette(g, w, h, 0.75);
    // 검은 리본
    g.fillStyle = '#0A0A0A';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.lineTo(0, 70); g.fill();
    g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 70, 0); g.lineTo(w, 70); g.fill();
  });
}

// 창호지 너머로 비치는 사람 그림자 (흐릿하게)
function silhouetteTexture() {
  return canvasTexture(256, 600, (g, w, h) => {
    g.filter = 'blur(9px)';
    g.fillStyle = 'rgba(0,0,0,.92)';
    g.save(); g.translate(w / 2 + 14, 110); g.rotate(0.35);
    g.beginPath(); g.ellipse(0, 0, 36, 46, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(-40, -10, 80, 170);   // 늘어진 머리카락
    g.restore();
    g.beginPath(); g.moveTo(w / 2 - 50, 170); g.quadraticCurveTo(w / 2 - 90, 260, w / 2 - 80, 580); g.lineTo(w / 2 + 80, 580); g.quadraticCurveTo(w / 2 + 90, 260, w / 2 + 50, 170); g.fill();
    g.lineWidth = 18; g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w / 2 - 70, 200); g.lineTo(w / 2 - 92, 430); g.stroke();
    g.beginPath(); g.moveTo(w / 2 + 70, 200); g.lineTo(w / 2 + 96, 440); g.stroke();
    g.filter = 'none';
  });
}

// 벽을 채우는 장식 무신도 (별 없음): 여러 신령과 구름
function muralTexture(seed) {
  return canvasTexture(250, 350, (g, w, h) => {
    let k = seed * 31 + 7;
    const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    g.fillStyle = ['#C83A2A', '#2A5A3A', '#2F4A8A', '#8A2A4A'][seed % 4]; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(240,220,160,.25)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * w, r() * h * 0.4, 40, 14, 0, 0, Math.PI * 2); g.fill(); }
    const n = 3 + (seed % 3);
    for (let i = 0; i < n; i++) {
      const x = 30 + (i + 0.5) * ((w - 60) / n), y = 120 + (i % 2) * 70;
      g.fillStyle = '#E8C050'; g.beginPath(); g.arc(x, y - 30, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#E8D0B0'; g.beginPath(); g.ellipse(x, y - 30, 12, 15, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = ['#E8E4D8', '#2F5DA8', '#D8B030', '#1A1A1A', '#3F8A5A'][(i + seed) % 5];
      g.beginPath(); g.moveTo(x - 16, y - 12); g.lineTo(x + 16, y - 12); g.lineTo(x + 30, y + 90); g.lineTo(x - 30, y + 90); g.fill();
      g.fillStyle = '#111'; g.fillRect(x - 6, y - 34, 4, 2); g.fillRect(x + 2, y - 34, 4, 2);
    }
    g.strokeStyle = '#E8C050'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    grain(g, w, h, 24);
  });
}
// 붉은 부적 한 줄
function talismanStrip(seed) {
  return canvasTexture(64, 200, (g, w, h) => {
    g.fillStyle = '#B8141A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#F0D060'; g.lineWidth = 3;
    let k = seed * 13 + 5;
    const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    g.beginPath(); g.moveTo(w / 2, 14);
    for (let i = 0; i < 9; i++) g.lineTo(12 + r() * (w - 24), 20 + i * 20);
    g.stroke();
    g.beginPath(); g.arc(w / 2, h - 28, 12, 0, Math.PI * 2); g.stroke();
  });
}
// 지전 (가위로 오린 흰 종이돈)
function jijeonTexture() {
  return canvasTexture(64, 448, (g, w, h) => {
    g.fillStyle = '#E8E4D8'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    for (let y = 30; y < h - 20; y += 34) { g.beginPath(); g.arc(w / 2, y, 7, 0, Math.PI * 2); g.fill(); g.fillRect(6, y + 12, 14, 6); g.fillRect(w - 20, y + 12, 14, 6); }
    for (let x = 0; x < w; x += 10) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 5, h - 26); g.lineTo(x + 10, h); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  });
}

// ---------- 핏자국 (놀래키기를 켰을 때만 써요) ----------
function bloodRand(seed) { let k = seed * 7919 + 13; return () => (k = (k * 16807) % 2147483647) / 2147483647; }
// 덩어리: 작은 원을 겹쳐서 가장자리가 울퉁불퉁하게
function bloodBlob(g, x, y, rx, ry, r, dark = 0) {
  const col = (a) => `rgba(${120 + r() * 28 - dark},${5 + r() * 6},${4 + r() * 4},${a})`;   // 검붉은 피
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    g.fillStyle = col(0.55 + r() * 0.35);
    g.beginPath(); g.ellipse(x + Math.cos(a) * rx * d * 0.7, y + Math.sin(a) * ry * d * 0.7, rx * (0.25 + r() * 0.35), ry * (0.25 + r() * 0.35), r() * 3, 0, Math.PI * 2); g.fill();
  }
}
// 아래로 흘러내린 핏물
function bloodDrips(g, x, y, count, maxLen, width, r) {
  for (let i = 0; i < count; i++) {
    const dx = x + (r() - 0.5) * width, len = maxLen * (0.3 + r() * 0.7), lw = 2 + r() * 5;
    const grad = g.createLinearGradient(0, y, 0, y + len);
    grad.addColorStop(0, 'rgba(128,8,6,.93)'); grad.addColorStop(1, 'rgba(78,3,2,.97)');
    g.strokeStyle = grad; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.moveTo(dx, y); g.bezierCurveTo(dx + (r() - 0.5) * 4, y + len * 0.4, dx + (r() - 0.5) * 6, y + len * 0.8, dx + (r() - 0.5) * 3, y + len); g.stroke();
    g.fillStyle = 'rgba(72,3,2,.97)'; g.beginPath(); g.ellipse(dx, y + len + lw * 0.4, lw * 0.75, lw, 0, 0, Math.PI * 2); g.fill();
  }
}
// 피 묻은 손바닥 자국 (아래로 끌린 자국과 흘러내린 핏물)
function bloodHandTexture(seed) {
  return canvasTexture(256, 512, (g, w, h) => {
    const r = bloodRand(seed);
    const cx = w / 2, cy = 150;
    g.save(); g.translate(cx, cy); g.rotate((r() - 0.5) * 0.6);
    // 손바닥이 아래로 미끄러진 자국
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(115,6,4,${0.1 + r() * 0.08})`; g.fillRect(-46 + r() * 8, 10 + i * 9, 92 - r() * 16, 14); }
    bloodBlob(g, 0, 10, 46, 52, r);
    [[-38, -48, 9, 34, -0.3], [-16, -78, 10, 42, -0.1], [8, -84, 10, 44, 0.05], [30, -70, 9, 38, 0.2], [52, -12, 9, 28, 0.9]].forEach(([fx, fy, fw, fh, rot]) => {
      g.save(); g.translate(fx, fy); g.rotate(rot);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${118 + r() * 28},6,4,${0.65 + r() * 0.3})`; g.beginPath(); g.ellipse((r() - 0.5) * 3, (r() - 0.5) * 6, fw * (0.7 + r() * 0.3), fh * (0.4 + r() * 0.15), 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
    });
    g.restore();
    bloodDrips(g, cx, cy + 40, 6, 300, 80, r);
    g.fillStyle = 'rgba(255,230,220,.45)';   // 젖은 광택
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(cx - 25 + r() * 50, cy - 10 + r() * 40, 3 + r() * 5, 1.5 + r() * 2.5, r() * 3, 0, Math.PI * 2); g.fill(); }
    // 굳은 가장자리를 조금 더 어둡게
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(28,6,2,.18)'; g.fillRect(0, 0, w, h);   // 굳어서 거무스름하게
    g.globalCompositeOperation = 'source-over';
  });
}
// 흩뿌려진 피 (큰 얼룩 + 튄 방울 + 흘러내림)
function bloodSplatTexture(seed) {
  return canvasTexture(512, 512, (g, w, h) => {
    const r = bloodRand(seed + 100);
    const cx = w / 2, cy = 200;
    bloodBlob(g, cx, cy, 70, 60, r);
    bloodBlob(g, cx + 30, cy + 20, 40, 34, r, 20);
    for (let i = 0; i < 90; i++) {   // 사방으로 튄 방울 (멀수록 작고 길쭉해요)
      const a = r() * Math.PI * 2, d = 70 + r() * 170, s = Math.max(1.5, 10 - d / 25) * (0.5 + r());
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
      g.fillStyle = `rgba(${115 + r() * 30},6,4,${0.75 + r() * 0.25})`;
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, s * (1 + d / 120), s, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    bloodDrips(g, cx, cy + 40, 9, 260, 120, r);
    g.fillStyle = 'rgba(255,230,220,.45)';   // 젖은 광택
    for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(cx - 30 + r() * 60, cy - 30 + r() * 50, 4 + r() * 6, 2 + r() * 3, r() * 3, 0, Math.PI * 2); g.fill(); }
  });
}
// 바닥에 끌린 핏자국
function bloodTrailTexture() {
  return canvasTexture(256, 1024, (g, w, h) => {
    const r = bloodRand(77);
    for (let y = 0; y < h; y += 6) {
      const wob = Math.sin(y / 60) * 18, fade = 0.25 + 0.55 * (y / h);
      g.fillStyle = `rgba(${112 + r() * 30},6,4,${fade * (0.55 + r() * 0.4)})`;
      g.fillRect(w / 2 - 50 + wob + r() * 10, y, 100 - r() * 30, 7);
    }
    for (let i = 0; i < 5; i++) bloodBlob(g, w / 2 + (r() - 0.5) * 60, 120 + i * 190, 40, 30, r);
    for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(40,0,0,.35)'; g.lineWidth = 2; const x = w / 2 - 40 + r() * 80; g.beginPath(); g.moveTo(x, r() * 200); g.lineTo(x + (r() - 0.5) * 10, h); g.stroke(); }
  });
}

// 검붉은 다마스크 벽지 (한 칸이 반복돼요)
function damaskTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#42060E'); base.addColorStop(1, '#34040A');
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const motif = (cx, cy, s, col) => {
      g.fillStyle = col;
      g.save(); g.translate(cx, cy); g.scale(s, s);
      // 가운데 줄기와 꽃봉오리
      g.beginPath(); g.moveTo(0, -60); g.bezierCurveTo(12, -40, 12, -20, 0, -8); g.bezierCurveTo(-12, -20, -12, -40, 0, -60); g.fill();
      g.beginPath(); g.ellipse(0, 10, 9, 22, 0, 0, Math.PI * 2); g.fill();
      // 양쪽으로 말린 잎
      [-1, 1].forEach((sd) => {
        g.beginPath(); g.moveTo(0, 0);
        g.bezierCurveTo(sd * 30, -30, sd * 58, -10, sd * 46, 18);
        g.bezierCurveTo(sd * 40, 34, sd * 22, 30, sd * 26, 14);
        g.bezierCurveTo(sd * 30, 2, sd * 16, -4, 0, 12); g.fill();
        g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(sd * 24, 30, sd * 44, 48, sd * 30, 64); g.bezierCurveTo(sd * 22, 54, sd * 12, 46, 0, 44); g.fill();
        g.beginPath(); g.arc(sd * 40, -36, 6, 0, Math.PI * 2); g.fill();
      });
      g.fillRect(-2, 30, 4, 40);
      g.restore();
    };
    // 그림자 무늬 + 위에 살짝 밝은 무늬로 올록볼록하게
    [[128, 90, 1], [0, 220, 0.9], [256, 220, 0.9], [0, -36, 0.9], [256, -36, 0.9]].forEach(([x, y, sc]) => { motif(x + 2, y + 3, sc, '#1E0105'); motif(x, y, sc, '#5A0E18'); });
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  });
}

// 사진 영정 (512×686). dead면 같은 얼굴의 눈이 텅 빈 검은 구멍이 되고 검은 눈물이 흘러요.
function photoPortrait(img, dead) {
  return canvasTexture(512, 686, (g, w, h) => {
    g.drawImage(img, 0, 0, w, h);
    // 오래된 사진처럼 누렇게 바래고 살짝 어둡게
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = dead ? 'rgba(150,140,120,1)' : 'rgba(205,190,160,1)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    if (dead) {
      const eyes = [[208, 258], [296, 258]];
      eyes.forEach(([x, y]) => {
        const e = g.createRadialGradient(x, y, 2, x, y, 34);
        e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.55, 'rgba(0,0,0,.97)'); e.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = e; g.beginPath(); g.ellipse(x, y, 34, 26, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(8,4,4,.9)'; g.lineCap = 'round';
        g.lineWidth = 7; g.beginPath(); g.moveTo(x - 2, y + 18); g.bezierCurveTo(x - 6, y + 70, x + 4, y + 120, x - 3, y + 190); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.moveTo(x + 10, y + 20); g.bezierCurveTo(x + 12, y + 60, x + 6, y + 90, x + 11, y + 130); g.stroke();
      });
      const m = g.createRadialGradient(253, 372, 2, 253, 372, 36);
      m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.7, 'rgba(0,0,0,.9)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = m; g.beginPath(); g.ellipse(253, 372, 22, 36, 0, 0, Math.PI * 2); g.fill();
      // 얼굴 둘레를 어둡게
      const v = g.createRadialGradient(253, 300, 60, 253, 300, 330);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)');
      g.fillStyle = v; g.fillRect(0, 0, w, h);
    }
    // 긁힌 자국과 먼지
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(235,230,215,${0.06 + Math.random() * 0.16})`; g.lineWidth = 0.8; const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 30, h); g.stroke(); }
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(20,18,14,${Math.random() * 0.3})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 2.2, 0, Math.PI * 2); g.fill(); }
    grain(g, w, h, 18);
  });
}
