// 난이도 최상 — 심해의 비키니 시티 (공포 · 아날로그 호러 · 어둑한 심해 · 방 5개 · 퍼즐 9개)
// 파인애플 집(시작) · 비키니 시티 거리 · 모아이 집 · 집게리아 홀 · 집게리아 주방, 출구는 거리 북쪽 심해 버스 정류장이에요.
//
// 퍼즐 순서와 정답 (총 9개):
//  1. 파인애플 집 보물상자(315): 핑핑이 사료통 쪽지("벽 시계 시각에서 1시간 전 — 시·분 3자리") + 벽 시계(4:15) → 315 → 파인애플 집 열쇠
//     (탁자 위 출근 메모 8:30은 미끼)
//  2. 파인애플 집 현관문: 파인애플 집 열쇠로 열기 → 비키니 시티 거리 진출
//  3. 집게리아 정문(4290): 거리 전단지("단품 세 가지 정가 합계") + 집게리아 외부 메뉴판(게살버거 2,400 + 켈프 튀김 1,100 + 음료 790, 세트 3,900은 미끼) → 4290
//  4. 집게리아 계산대 바퀴 자물쇠(468): 계산대 메모("파인애플 우편함 끝자리 · 우수사원 액자 수 · 심해 버스 노선 번호")
//     + 거리 파인애플 우편함(124 → 4) + 집게리아 우수사원 액자 6개(6) + 버스 정류장 표지판(8번 → 8) → 468 → 모아이 집 열쇠
//  5. 모아이 집 문: 모아이 집 열쇠로 열기
//  6. 모아이 집 클라리넷 연주(미 → 도 → 솔 → 레): 모아이 집 벽 악보 순서대로 음표 건반 누르기 → 화랑 진열장 열림 → 집게리아 주방 열쇠
//  7. 집게리아 주방 문: 집게리아 주방 열쇠로 열기
//  8. 주방 그릴 차단기 레버(▲▼▲▼): 모아이 집 쪽지("홀수 번 올림, 짝수 번 내림") → 비밀 금고 해제 + 버스 정류장 호출기 전력 복구
//  9. 주방 비밀 금고 → 심해 버스 토큰 획득(추격전 시작!) → 거리 북쪽 심해 버스 정류장 호출기 → 탈출
import { canvasTexture, mat, box, cylinder, tween, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.2;
const X0 = -9, X1 = 10, Z0 = -7, Z1 = 7;

const ROOMS = [
  { name: '파인애플 집', x0: -9, x1: -3, z0: 1, z1: 7 },
  { name: '모아이 집', x0: -9, x1: -3, z0: -7, z1: -1 },
  { name: '비키니 시티 거리', x0: -3, x1: 3, z0: -7, z1: 7 },
  { name: '집게리아 홀', x0: 3, x1: 10, z0: 1, z1: 7 },
  { name: '집게리아 주방', x0: 3, x1: 10, z0: -7, z1: -1 },
];

export default {
  id: 'bikini-abyss',
  level: '최상',
  name: '심해의 비키니 시티',
  desc: '공포 · 최상 · 어둑한 심해 · 아날로그 호러 · 방 5개 · 퍼즐 9개 · 45~60분',
  author: '심해 당직자',
  ready: true,
  scary: true,
  goal: '심해의 비키니 시티에서 버스를 타고 빠져나가기',
  ambient: 'hospital',
  maxHints: 3,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -6.0, z: 5.3, yaw: 0 },
  rooms: ROOMS,
  build,
};

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const s = {
    chest: false,
    pineappleKey: false,
    krustyDoor: false,
    register: false,
    moaiKey: false,
    clarinet: false,
    kitchenKey: false,
    grillPower: false,
    busToken: false,
    exit: false,
    scareStreet: false,
    scareKrusty: false,
  };
  let blackout = 0;
  let alertT = 0;
  let ghostMove = null;
  let behindTrap = null;
  let escapeChase = false;
  let chaseCool = 0;
  let stalkT = 70;
  const checkpoint = { x: -6.0, z: 5.3, label: '파인애플 집' };
  const savePoint = (x, z, label) => {
    checkpoint.x = x;
    checkpoint.z = z;
    checkpoint.label = label;
  };

  // 수집한 단서 수첩 (N 키로 언제든 다시 볼 수 있어요)
  const clues = new Map();
  const recordClue = (title, body) => {
    if (!clues.has(title)) clues.set(title, body);
  };
  const onKeyDown = (e) => {
    if (e.code !== 'KeyN') return;
    const blocked = ['note', 'keypad', 'done', 'start'].some((id) => {
      const el = document.getElementById(id);
      return el && !el.hidden;
    });
    if (blocked) return;
    if (clues.size === 0) {
      ctx.ui.note('[수집한 단서 수첩]\n\n아직 기록된 단서가 없어요.\n쪽지나 안내판을 살펴보면 자동으로 기록돼요.');
      return;
    }
    const lines = ['[수집한 단서 수첩]  (E 또는 Esc로 닫기)\n'];
    clues.forEach((body, title) => lines.push('■ ' + title + '\n' + body + '\n'));
    ctx.ui.note(lines.join('\n'));
  };
  document.addEventListener('keydown', onKeyDown);

  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  // 심해 비키니 시티 전용 왜곡된 수중 공포 사운드스케이프
  const abyssAudio = createAbyssHorrorAudio();

  // ---------- 어둑침침한 심해 비키니 시티 안개 & 조명 ----------
  scene.background = new THREE.Color('#02090B');
  scene.fog = new THREE.FogExp2(0x031215, 0.09);

  scene.add(new THREE.HemisphereLight(0x28565a, 0x050d0e, 0.22));

  // 심해 방수 손전등 (그림자 1개)
  const torch = new THREE.SpotLight(0xfff0c8, 46, 18, 0.48, 0.55, 2);
  torch.position.set(0.12, -0.12, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(512, 512);
  torch.shadow.bias = -0.002;
  const torchTarget = new THREE.Object3D();
  torchTarget.position.set(0, -0.1, -4);
  camera.add(torch, torchTarget);
  torch.target = torchTarget;

  // 방마다 병든 청록·황녹색 심해 조명 1개씩
  const lamps = [];
  function addAbyssLamp(x, z, base = 3.0, tint = 0x58a89a) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#2A403C',
      emissive: new THREE.Color(tint),
      emissiveIntensity: base > 0 ? 1.1 : 0,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), bulbMat);
    bulb.position.set(x, H - 0.14, z);
    scene.add(bulb);
    const l = new THREE.PointLight(tint, base, 10.5, 2);
    l.position.set(x, H - 0.3, z);
    scene.add(l);
    const L = { bulb, l, base, flick: 0 };
    lamps.push(L);
    return L;
  }
  const lampPine = addAbyssLamp(-6.0, 4.0, 3.2, 0x8ea862);   // 파인애플 집 (탁한 황녹색)
  const lampMoai = addAbyssLamp(-6.0, -4.0, 2.4, 0x4a7e94);  // 모아이 집 (음산한 심해 청색)
  addAbyssLamp(0.0, 3.0, 2.6, 0x3a8880);                     // 비키니 시티 거리 남쪽
  addAbyssLamp(0.0, -3.5, 2.4, 0x388878);                    // 비키니 시티 거리 북쪽(버스 정류장)
  const lampKrusty = addAbyssLamp(6.5, 4.0, 3.0, 0x869a68);  // 집게리아 홀
  const lampKitchen = addAbyssLamp(6.5, -4.0, 2.2, 0x5e9a86);// 집게리아 주방

  // 수중 부유물 & 올라가는 심해 기포 입자 (raycast 비활성)
  const bubbleCount = 130;
  const bubblePos = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    bubblePos[i * 3] = X0 + Math.random() * (X1 - X0);
    bubblePos[i * 3 + 1] = 0.2 + Math.random() * (H - 0.3);
    bubblePos[i * 3 + 2] = Z0 + Math.random() * (Z1 - Z0);
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubblePoints = new THREE.Points(
    bubbleGeo,
    new THREE.PointsMaterial({ color: '#78C8C4', size: 0.036, transparent: true, opacity: 0.42 })
  );
  bubblePoints.raycast = () => {};
  scene.add(bubblePoints);

  // ---------- 바닥 · 천장 · 벽 텍스처 ----------
  const sandMat = mat(0xffffff, { map: abyssSandFloorTexture(), roughness: 0.92 });
  const deckMat = mat(0xffffff, { map: shipWoodFloorTexture(), roughness: 0.84 });
  const steelWallMat = (len) => mat(0xffffff, { map: pineSteelWallTexture(Math.max(1, len / 2.2)), roughness: 0.85 });
  const moaiWallMat = (len) => mat(0xffffff, { map: moaiStoneWallTexture(Math.max(1, len / 2.2)), roughness: 0.95 });
  const krustyWallMat = (len) => mat(0xffffff, { map: krustyPlankWallTexture(Math.max(1, len / 2.2)), roughness: 0.88 });
  const darkSeaWall = mat(0xffffff, { map: abyssBackdropTexture(), roughness: 0.95 });
  const woodMat = mat('#4E3824', { roughness: 0.8 });
  const metalMat = mat('#3A4A4C', { metalness: 0.55, roughness: 0.48 });
  const darkMat = mat('#141E20', { metalness: 0.65, roughness: 0.45 });

  // 바닥 (거리는 어두운 심해 모래, 실내는 낡은 나무 갑판/타일)
  B.floor(-3, Z0, 3, Z1, sandMat);
  B.floor(-9, 1, -3, 7, deckMat);
  B.floor(-9, -7, -3, -1, mat('#2C3438', { roughness: 0.9 }));
  B.floor(3, 1, 10, 7, deckMat);
  B.floor(3, -7, 10, -1, mat('#283230', { roughness: 0.85 }));
  // 천장 (어두운 심해 수면 + 비키니 시티 특유의 흐린 꽃구름 실루엣)
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: abyssCeilingTexture(), roughness: 0.95 }), H, true);

  // ---------- 외벽 & 방 구획 ----------
  B.wall('x', Z1, X0, X1, darkSeaWall);
  B.wall('x', Z0, X0, X1, darkSeaWall);
  B.wall('z', X0, Z0, Z1, steelWallMat);
  B.wall('z', X1, Z0, Z1, krustyWallMat);

  // 파인애플 집 벽 (x -9~-3, z 1~7) — 동쪽 벽 x = -3, 문 at z = 4
  B.wall('x', 1, -9, -3, steelWallMat);
  B.wall('z', -3, 1, 7, steelWallMat, [{ at: 4, w: 1.0, h: 2.2 }]);

  // 모아이 집 벽 (x -9~-3, z -7~-1) — 동쪽 벽 x = -3, 문 at z = -4
  B.wall('x', -1, -9, -3, moaiWallMat);
  B.wall('z', -3, -7, -1, moaiWallMat, [{ at: -4, w: 1.0, h: 2.2 }]);

  // 집게리아 홀 벽 (x 3~10, z 1~7) — 서쪽 벽 x = 3, 문 at z = 4
  B.wall('x', 1, 3, 10, krustyWallMat);
  B.wall('z', 3, 1, 7, krustyWallMat, [{ at: 4, w: 1.0, h: 2.2 }]);

  // 집게리아 주방 벽 (x 3~10, z -7~-1) — 남쪽 벽 z = -1은 홀과 별도, 서쪽 벽 x = 3, 문 at z = -4
  B.wall('x', -1, 3, 10, krustyWallMat);
  B.wall('z', 3, -7, -1, krustyWallMat, [{ at: -4, w: 1.0, h: 2.2 }]);

  // 방 간판
  B.sign('파인애플 집', -2.92, 2.45, 4, '+x', 0.85, 0.2, { bg: '#6E6632', color: '#14140A' });
  B.sign('모아이 집', -2.92, 2.45, -4, '+x', 0.8, 0.2, { bg: '#3E525A', color: '#D8E4E8' });
  B.sign('집게리아', 2.92, 2.45, 4, '-x', 0.8, 0.2, { bg: '#6E2822', color: '#F0E4C8' });
  B.sign('집게리아 주방', 2.92, 2.45, -4, '-x', 0.9, 0.2, { bg: '#384A44', color: '#DCE8E0' });

  // ---------- 아날로그 호러 심해 스펀지 귀신 & 화면 클로즈업 얼굴 ----------
  const spongeGhostTex = analogSpongeGhostTexture();
  const spongeFaceTex = analogSpongeFaceTexture();

  const ghostMat = new THREE.MeshStandardMaterial({
    map: spongeGhostTex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: new THREE.Color('#A8B058'),
    emissiveMap: spongeGhostTex,
    emissiveIntensity: 0.32,
  });
  const ghostGeo = new THREE.PlaneGeometry(1.18, 1.92);
  ghostGeo.translate(0, 0.96, 0);
  const ghost = new THREE.Mesh(ghostGeo, ghostMat);
  ghost.visible = false;
  ghost.name = 'ghost';
  ghost.raycast = () => {};
  scene.add(ghost);

  // 추격전용 스펀지 귀신 + 병든 황녹색 오라 조명
  const chaseGroup = new THREE.Group();
  const chaseSprite = new THREE.Mesh(ghostGeo, ghostMat);
  chaseGroup.add(chaseSprite);
  const chaseLight = new THREE.PointLight(0xb8c840, 2.8, 5.5, 2);
  chaseLight.position.set(0, 1.4, 0.35);
  chaseGroup.add(chaseLight);
  chaseGroup.traverse((o) => { o.raycast = () => {}; });
  chaseGroup.visible = false;
  scene.add(chaseGroup);

  // 화면 가득 아날로그 호러 클로즈업 얼굴 (유저 참고 사진 스타일: 텅 빈 거대한 검은 눈구멍 + 낡은 노란 스펀지)
  const closeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.7),
    new THREE.MeshBasicMaterial({ map: spongeFaceTex, depthTest: false, depthWrite: false })
  );
  closeFace.position.set(0, -0.02, -0.42);
  closeFace.renderOrder = 999;
  closeFace.visible = false;
  closeFace.raycast = () => {};
  camera.add(closeFace);

  const aheadPos = (d) => {
    const p = ctx.player();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    return [p.x + dir.x * d, p.z + dir.z * d];
  };

  function startGhostMove(spec) {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    ghost.position.set(spec.x, 0, spec.z);
    ghost.visible = true;
    alertT = Math.max(alertT, spec.alert || 1.3);
    if (spec.snd) sound.play(spec.snd);
    abyssAudio.scare(spec.mode === 'rush' ? 'shriek' : 'slam');
    ghostMove = { t: 0, ...spec };
  }

  function crossScare(x0, z0, x1, z1, dur = 0.48, snd = 'creak') {
    startGhostMove({ mode: 'cross', x: x0, z: z0, x0, z0, x1, z1, dur, snd, alert: 0.9 });
  }

  function rushScare(dist = 2.8) {
    if (!ctx.scare || ghost.visible) return;
    const [sx, sz] = aheadPos(dist);
    startGhostMove({
      mode: 'rush',
      x: Math.max(X0 + 0.45, Math.min(X1 - 0.45, sx)),
      z: Math.max(Z0 + 0.45, Math.min(Z1 - 0.45, sz)),
      dur: 0.36,
      speed: 9.5,
      snd: 'sting',
      alert: 1.9,
    });
  }

  function armBehindAmbush(chance = 1.0) {
    if (!ctx.scare || Math.random() > chance) return;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    behindTrap = { fx: dir.x, fz: dir.z, life: 14.0 };
  }

  function flashCloseFace(ms = 420) {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    closeFace.visible = true;
    alertT = 2.0;
    sound.play('sting');
    sound.play('bang');
    abyssAudio.scare('shriek');
    later(ms, () => {
      closeFace.visible = false;
    });
  }

  // ---------- 문 ----------
  const doorPine = B.door({
    axis: 'z',
    at: 4,
    fixed: -3,
    h: 2.2,
    material: mat('#5B6C68', { metalness: 0.5, roughness: 0.5 }),
    opensTo: '+x',
    lock: { key: 'pineappleKey', lockedText: '현관문이 잠겨 있어요. 열쇠가 필요해요.' },
    onOpen: () => savePoint(-1.2, 4.0, '비키니 시티 거리'),
  });
  doorPine.hinge.name = 'doorPine';

  const doorMoai = B.door({
    axis: 'z',
    at: -4,
    fixed: -3,
    h: 2.2,
    material: mat('#3B484E', { roughness: 0.85 }),
    opensTo: '-x',
    lock: { key: 'moaiKey', lockedText: '무거운 돌문이 잠겨 있어요.' },
    onOpen: () => savePoint(-4.5, -4.0, '모아이 집'),
  });
  doorMoai.hinge.name = 'doorMoai';

  const doorKrusty = B.door({
    axis: 'z',
    at: 4,
    fixed: 3,
    h: 2.2,
    material: mat('#6B4428', { roughness: 0.72 }),
    opensTo: '+x',
    lock: { code: ['4290'], title: '집게리아 야간 잠금장치' },
    onOpen: () => {
      s.krustyDoor = true;
      savePoint(4.5, 4.0, '집게리아 홀');
    },
  });
  doorKrusty.hinge.name = 'doorKrusty';

  const doorKitchen = B.door({
    axis: 'z',
    at: -4,
    fixed: 3,
    h: 2.2,
    material: mat('#4C5854', { metalness: 0.5, roughness: 0.45 }),
    opensTo: '+x',
    lock: { key: 'kitchenKey', lockedText: '주방 문이 잠겨 있어요.' },
    onOpen: () => savePoint(4.5, -4.0, '집게리아 주방'),
  });
  doorKitchen.hinge.name = 'doorKitchen';

  // ====================== 1. 파인애플 집 (x -9~-3, z 1~7) ======================
  // 낡은 침대 & 협탁
  box(scene, 1.4, 0.45, 2.0, mat('#3A4C48'), -8.0, 0.225, 5.6);
  box(scene, 1.32, 0.14, 1.9, mat('#7A8652'), -8.0, 0.52, 5.6);
  ctx.collider(-8.75, -7.25, 4.55, 6.65);

  // 핑핑이 사료통 + 쪽지 (퍼즐 1 단서)
  cylinder(scene, 0.18, 0.22, 0.12, mat('#6E3832'), -7.2, 0.06, 3.8, 16);
  const snailNote = paperMesh('핑핑이 메모', -6.8, 0.015, 3.8, 0.3, '#DDD6BC', 0.28, 0.2);
  snailNote.name = 'snailNote';
  scene.add(snailNote);
  B.readable(
    snailNote,
    '메모 읽기',
    '[핑핑이 밥 주는 시간]\n\n보물상자 비밀번호는\n벽에 멈춰 있는 뱃고동 시계 시각에서\n정확히 1시간 전 시각(시·분 세 자리)이에요.\n\n(요즘 집게리아 출근 시간이 자꾸 헷갈려요…)',
    () => recordClue('핑핑이 메모', '보물상자 번호: 벽 뱃고동 시계 시각에서 1시간 전 (세 자리)')
  );

  // 탁자 + 미끼 출근 메모 (8:30)
  box(scene, 1.2, 0.72, 0.65, woodMat, -6.0, 0.36, 2.0);
  ctx.collider(-6.62, -5.38, 1.65, 2.35);
  const decoyWork = paperMesh('출근 메모', -6.0, 0.726, 2.0, -0.2, '#D8D2BE', 0.24, 0.18);
  scene.add(decoyWork);
  B.readable(decoyWork, '출근 메모 읽기', '집게리아 출근 시간 : 오전 8시 30분\n지각하면 집게사장님이 화내요.');

  // 멈춘 뱃고동 시계 (북쪽 벽 z = 1.08, 4:15)
  const pineClock = B.plate(
    canvasTexture(300, 300, (g, w, h) => {
      g.fillStyle = '#24302C';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#9A8446';
      g.lineWidth = 14;
      g.beginPath(); g.arc(w / 2, h / 2, 124, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#DCD6C0';
      g.beginPath(); g.arc(w / 2, h / 2, 114, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1A1C1A';
      g.font = 'bold 30px Georgia, serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        g.fillText(String(i), w / 2 + Math.cos(a) * 86, h / 2 + Math.sin(a) * 86);
      }
      // 4시 15분 바늘
      g.strokeStyle = '#181818'; g.lineCap = 'round';
      g.lineWidth = 10;
      const ha = ((4.25 / 12) * Math.PI * 2) - Math.PI / 2;
      g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(ha) * 56, h / 2 + Math.sin(ha) * 56); g.stroke();
      g.lineWidth = 6;
      const ma = ((15 / 60) * Math.PI * 2) - Math.PI / 2;
      g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(ma) * 84, h / 2 + Math.sin(ma) * 84); g.stroke();
    }),
    0.76,
    0.76,
    -4.5,
    1.9,
    1.08,
    '+z'
  );
  pineClock.name = 'pineClock';
  ctx.interact(pineClock, {
    prompt: () => '벽 시계 보기',
    use: () => {
      recordClue('파인애플 집 뱃고동 시계', '4시 15분에 멈춰 있음');
      ctx.ui.toast('시계 바늘이 멈춰 있어요. (단서 수첩 기록됨)');
    },
  });

  // 아날로그 호러 구형 브라운관 TV (서쪽 벽 x = -8.92 — 보물상자를 열면 기괴한 스펀지 얼굴이 화면에 켜져요!)
  const tvGroup = new THREE.Group();
  tvGroup.position.set(-8.65, 0.9, 3.0);
  tvGroup.rotation.y = Math.PI / 2;
  scene.add(tvGroup);
  box(tvGroup, 0.92, 0.72, 0.45, mat('#2C3432'), 0, 0, 0);
  ctx.collider(-8.92, -8.38, 2.5, 3.5);
  const tvStaticTex = vhsStaticTexture('CH 04  신호 없음');
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.56),
    new THREE.MeshBasicMaterial({ map: tvStaticTex })
  );
  tvScreen.position.set(0, 0.02, 0.232);
  tvScreen.name = 'tvScreen';
  tvGroup.add(tvScreen);
  B.look(tvScreen, 'TV 보기', () =>
    s.chest && ctx.scare
      ? '화면 속에서 텅 빈 눈의 노란 얼굴이 나를 뚫어져라 쳐다보고 있어요…'
      : '지지직거리는 흑백 노이즈만 나오고 있어요.'
  );

  // 퍼즐 1: 파인애플 집 보물상자 (315 → 파인애플 집 열쇠)
  const pineChest = B.cabinet({
    x: -7.8,
    z: 1.55,
    w: 0.76,
    h: 0.56,
    d: 0.52,
    face: '+z',
    material: mat('#5B3A1E', { roughness: 0.75 }),
    lock: { code: ['315'], title: '보물상자 자물쇠' },
    prompt: '보물상자 열기',
    onOpen: () => {
      s.chest = true;
      ctx.ui.toast('덜컥— 보물상자가 열렸어요.');
      if (ctx.scare) {
        tvScreen.material.map = spongeFaceTex;
        tvScreen.material.needsUpdate = true;
        sound.play('zap');
        abyssAudio.scare('slam');
      }
    },
  });
  pineChest.door.name = 'pineChestDoor';

  const pineKey = keyMesh('#D8B442', 0.95);
  pineKey.position.set(0, 0.06, 0.02);
  pineKey.name = 'pineappleKey';
  pineChest.inside.add(pineKey);
  B.item(pineKey, {
    id: 'pineappleKey',
    name: '파인애플 집 열쇠',
    icon: '🔑',
    when: () => pineChest.isOpen,
    onTake: () => {
      s.pineappleKey = true;
      if (ctx.scare) {
        ctx.ui.toast('[TV 방송] 치지직… 아직 출근 안 했니…? 뒤를 돌아봐…');
        armBehindAmbush(0.6);
      }
    },
  });

  // ====================== 2. 비키니 시티 거리 (x -3~3, z -7~7) ======================
  // 우편함 3개 (파인애플 124, 모아이 122, 바위 120)
  const addMailbox = (x, z, num, label) => {
    cylinder(scene, 0.04, 0.04, 1.0, metalMat, x, 0.5, z, 8);
    const mb = box(scene, 0.34, 0.24, 0.42, mat('#344E54', { metalness: 0.4 }), x, 1.08, z);
    const sign = labelPlane(num, 0.3, 0.16, { bg: '#D8D4BE', color: '#181C1A', size: 80, weight: 'bold' });
    sign.position.set(0.175, 0, 0);
    sign.rotation.y = Math.PI / 2;
    mb.add(sign);
    ctx.collider(x - 0.2, x + 0.2, z - 0.22, z + 0.22);
    ctx.interact(mb, {
      prompt: () => label + ' 우편함 보기',
      use: () => {
        recordClue(label + ' 우편함', '번지 번호: ' + num);
        ctx.ui.toast(label + ' 우편함에 번지 번호가 적혀 있어요. (단서 수첩 기록됨)');
      },
    });
  };
  addMailbox(-2.45, 5.2, '124', '파인애플 집');
  addMailbox(-2.45, -2.5, '122', '모아이 집');

  // 거리 전단지 (퍼즐 3 단서)
  const flyer = paperMesh('집게리아 전단지', 0.2, 0.008, 3.6, 0.4, '#DCD4BA', 0.3, 0.22);
  flyer.name = 'flyer';
  scene.add(flyer);
  B.readable(
    flyer,
    '전단지 읽기',
    '[집게리아 야간 출입 안내]\n\n야간 정문 비밀번호는\n단품 메뉴 세 가지(버거·튀김·음료)의\n정가를 모두 더한 네 자리 숫자예요.\n\n※ 세트 할인은 계산에 넣지 말 것!',
    () => recordClue('집게리아 전단지', '정문 번호: 단품 3종(버거·튀김·음료) 정가 합계 (세트 제외)')
  );

  // 집게리아 외부 메뉴판 (x = 2.92, z = 2.2)
  const extMenu = B.plate(
    canvasTexture(440, 340, (g, w, h) => {
      g.fillStyle = '#2A2218';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7A5430';
      g.lineWidth = 10;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#EAD8B0';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('⚓ 집게리아 메뉴판 ⚓', w / 2, 54);
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.fillText('게살버거 : 2,400', w / 2, 118);
      g.fillText('켈프 튀김 : 1,100', w / 2, 168);
      g.fillText('심해 음료 :   790', w / 2, 218);
      g.fillStyle = '#B87868';
      g.font = "22px 'Gowun Dodum', sans-serif";
      g.fillText('(특가 세트 : 3,900)', w / 2, 286);
    }),
    1.15,
    0.88,
    2.92,
    1.62,
    2.2,
    '-x'
  );
  extMenu.name = 'extMenu';
  ctx.interact(extMenu, {
    prompt: () => '메뉴판 보기',
    use: () => {
      recordClue('집게리아 메뉴판', '게살버거 2,400 · 켈프 튀김 1,100 · 심해 음료 790 (세트 3,900)');
      ctx.ui.toast('집게리아 단품 가격들이 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // 북쪽 출구: 메롱시티행 심해 버스 정류장 (z = -6.8)
  cylinder(scene, 0.05, 0.05, 2.5, metalMat, -1.2, 1.25, -6.3, 10);
  const busSign = B.plate(
    canvasTexture(360, 220, (g, w, h) => {
      g.fillStyle = '#183842';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#78B0B8';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#E4F4F0';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('심해 버스 정류장', w / 2, 68);
      g.fillStyle = '#E6D068';
      g.font = "bold 46px 'Gowun Dodum', sans-serif";
      g.fillText('노선 : 8번', w / 2, 148);
    }),
    0.9,
    0.56,
    -1.2,
    2.1,
    -6.24,
    '+z'
  );
  busSign.name = 'busSign';
  ctx.interact(busSign, {
    prompt: () => '정류장 표지판 보기',
    use: () => {
      recordClue('심해 버스 정류장', '노선 번호: 8번');
      ctx.ui.toast('8번 심해 버스 정류장 표지판이에요. (단서 수첩 기록됨)');
    },
  });

  // 버스 정류장 호출 단말기 (전력 + 버스 토큰으로 탈출!)
  const busTerminal = box(scene, 0.36, 1.35, 0.28, darkMat, 1.1, 0.675, -6.35);
  busTerminal.name = 'busTerminal';
  const busLed = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.06),
    new THREE.MeshBasicMaterial({ color: '#421212' })
  );
  busLed.position.set(0, 0.45, 0.145);
  busTerminal.add(busLed);
  ctx.collider(0.88, 1.32, -6.55, -6.15);
  ctx.interact(busTerminal, {
    prompt: () => (s.exit ? null : '심해 버스 호출기 확인'),
    use: () => {
      if (!s.grillPower) {
        sound.play('click');
        ctx.ui.toast('호출기 전원이 꺼져 있어요. 집게리아 주방 차단기를 먼저 올려야 해요.');
        return;
      }
      if (!ctx.inv.has('busToken')) {
        sound.play('wrong');
        ctx.ui.toast('심해 버스 토큰을 넣어야 버스를 부를 수 있어요.');
        return;
      }
      s.exit = true;
      escapeChase = false;
      abyssAudio.setChase(false);
      chaseGroup.visible = false;
      ctx.inv.remove('busToken');
      busLed.material.color.set('#3FBF7F');
      sound.play('chime');
      ctx.ui.toast('뿌우웅— 어둠을 가르며 심해 버스가 도착했어요!');
      later(1300, ctx.finish);
    },
  });

  // ====================== 3. 집게리아 홀 (x 3~10, z 1~7) ======================
  // 배 모양 계산대
  box(scene, 1.2, 0.92, 2.2, woodMat, 6.2, 0.46, 4.2);
  ctx.collider(5.55, 6.85, 3.05, 5.35);
  // 배럴 테이블 2개
  [[8.4, 2.5], [8.4, 5.5]].forEach(([bx, bz]) => {
    cylinder(scene, 0.45, 0.42, 0.78, woodMat, bx, 0.39, bz, 14);
    ctx.collider(bx - 0.48, bx + 0.48, bz - 0.48, bz + 0.48);
  });

  // 이달의 우수사원 액자 6개 (남쪽 벽 z = 6.92) — 퍼즐 4 단서 (개수: 6)
  for (let i = 0; i < 6; i++) {
    const px = 4.2 + i * 0.92;
    const frame = B.plate(spongeFaceTex, 0.46, 0.56, px, 1.72, 6.92, '-z', mat('#5A4624'));
    B.look(frame, '우수사원 액자 보기', '이달의 우수사원 사진이에요. 눈이 텅 비어 있어요…');
  }

  // 계산대 위 메모 (퍼즐 4 조합 순서)
  const regNote = paperMesh('계산대 메모', 6.1, 0.935, 3.6, 0.1, '#E2DAC2', 0.28, 0.2);
  regNote.name = 'regNote';
  scene.add(regNote);
  B.readable(
    regNote,
    '계산대 메모 읽기',
    '[집게사장님 금고 계산대 번호]\n\n1번째 : 파인애플 집 우편함 끝자리\n2번째 : 집게리아 벽 우수사원 액자 개수\n3번째 : 거리 심해 버스 노선 번호',
    () => recordClue('계산대 메모', '계산대 번호: 파인애플 우편함 끝자리 · 우수사원 액자 수 · 심해 버스 노선 번호')
  );

  // 퍼즐 4: 계산대 금고 + 3자리 숫자 바퀴 자물쇠 (468 → 모아이 집 열쇠)
  const regCab = B.cabinet({
    x: 6.2,
    y: 0.92,
    z: 4.7,
    w: 0.54,
    h: 0.36,
    d: 0.44,
    face: '-x',
    material: mat('#2E3A38', { metalness: 0.6, roughness: 0.45 }),
    lock: { when: () => false, lockedText: '옆의 숫자 바퀴 자물쇠로 잠겨 있어요.' },
    prompt: '계산대 열기',
    collide: false,
  });
  regCab.door.name = 'regCabDoor';

  const regWheelPanel = new THREE.Group();
  regWheelPanel.position.set(5.58, 1.15, 4.15);
  regWheelPanel.rotation.y = -Math.PI / 2;
  scene.add(regWheelPanel);
  box(regWheelPanel, 0.34, 0.22, 0.03, darkMat, 0, 0, 0, false);
  B.wheels({
    parent: regWheelPanel,
    z: 0.025,
    n: 3,
    answer: '468',
    onSolve: () => {
      s.register = true;
      regCab.open();
      ctx.ui.toast('땡그랑— 계산대 금고가 열렸어요.');
    },
  });

  const moaiKey = keyMesh('#7EA4B8', 0.95);
  moaiKey.position.set(0, 0.06, 0.02);
  moaiKey.name = 'moaiKey';
  regCab.inside.add(moaiKey);
  B.item(moaiKey, {
    id: 'moaiKey',
    name: '모아이 집 열쇠',
    icon: '🗝️',
    when: () => regCab.isOpen,
    onTake: () => {
      s.moaiKey = true;
      armBehindAmbush(0.65);
    },
  });

  // ====================== 4. 모아이 집 (x -9~-3, z -7~-1) ======================
  // 벽면 악보 (퍼즐 6: 미 → 도 → 솔 → 레)
  const sheetMusic = B.plate(
    canvasTexture(440, 260, (g, w, h) => {
      g.fillStyle = '#DCD6C4';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#303436';
      g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        g.beginPath(); g.moveTo(30, 80 + i * 18); g.lineTo(w - 30, 80 + i * 18); g.stroke();
      }
      g.fillStyle = '#181C1E';
      g.font = "bold 28px 'Gowun Dodum', serif";
      g.textAlign = 'center';
      g.fillText('[심해의 밤 — 클라리넷 악보]', w / 2, 46);
      g.font = "bold 40px 'Gowun Dodum', serif";
      g.fillText('미  →  도  →  솔  →  레', w / 2, 206);
    }),
    1.1,
    0.64,
    -6.0,
    1.72,
    -6.92,
    '+z',
    darkMat
  );
  sheetMusic.name = 'sheetMusic';
  ctx.interact(sheetMusic, {
    prompt: () => '악보 보기',
    use: () => {
      recordClue('모아이 집 악보', '연주 순서: 미 → 도 → 솔 → 레');
      ctx.ui.toast('클라리넷 연주 순서가 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // 주방 차단기 규칙 메모 (퍼즐 8 단서)
  const grillNote = B.plate(
    canvasTexture(400, 220, (g, w, h) => {
      g.fillStyle = '#D2CCC0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#221C1A';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[집게리아 주방 차단기 메모]', w / 2, 68);
      g.fillText('홀수 번 레버는 올리고(▲)', w / 2, 130);
      g.fillText('짝수 번 레버는 내려 두기(▼)', w / 2, 178);
    }),
    0.95,
    0.52,
    -8.92,
    1.62,
    -3.8,
    '+x'
  );
  grillNote.name = 'grillNote';
  ctx.interact(grillNote, {
    prompt: () => '차단기 메모 보기',
    use: () => {
      recordClue('주방 차단기 메모', '홀수 번 올림(▲), 짝수 번 내림(▼)');
      ctx.ui.toast('주방 그릴 차단기 규칙이 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // 퍼즐 6: 클라리넷 음표 건반 5개 (도·레·미·파·솔 → 미→도→솔→레)
  const musicPanel = new THREE.Group();
  musicPanel.position.set(-6.0, 1.25, -1.08);
  musicPanel.rotation.y = Math.PI;
  scene.add(musicPanel);
  box(musicPanel, 1.32, 0.38, 0.06, darkMat, 0, 0, 0, false);
  const noteNames = ['도', '레', '미', '파', '솔'];
  const noteBtns = noteNames.map((nm, i) => {
    const bg = new THREE.Group();
    bg.position.set(-0.48 + i * 0.24, 0, 0.04);
    bg.name = 'note_' + nm;
    musicPanel.add(bg);
    box(bg, 0.16, 0.22, 0.04, mat('#D8D2C0'), 0, 0, 0, false);
    const lab = labelPlane(nm, 0.14, 0.14, { bg: '#D8D2C0', color: '#141818', size: 110, weight: 'bold' });
    lab.position.set(0, 0, 0.025);
    bg.add(lab);
    hitBox(bg, 0.2, 0.28, 0.12);
    return { obj: bg, id: nm, label: nm + ' 누르기', sound: nm };
  });

  // 화랑 진열장 (내부에 집게리아 주방 열쇠)
  const artCab = B.cabinet({
    x: -4.2,
    z: -6.58,
    w: 0.72,
    h: 1.5,
    d: 0.52,
    face: '+z',
    material: mat('#303E44', { roughness: 0.75 }),
    shelves: [0.8],
    lock: { when: () => false, lockedText: '클라리넷 연주가 끝나야 열릴 것 같아요.' },
    prompt: '진열장 열기',
  });
  artCab.door.name = 'artCabDoor';

  const kitchenKey = keyMesh('#C8923A', 0.95);
  kitchenKey.position.set(0, 0.83, 0.02);
  kitchenKey.name = 'kitchenKey';
  artCab.inside.add(kitchenKey);
  B.item(kitchenKey, {
    id: 'kitchenKey',
    name: '주방 열쇠',
    icon: '🔑',
    when: () => artCab.isOpen,
    onTake: () => {
      s.kitchenKey = true;
      armBehindAmbush(0.7);
    },
  });

  B.sequence({
    buttons: noteBtns,
    answer: ['미', '도', '솔', '레'],
    onSolve: () => {
      s.clarinet = true;
      sound.play('chime');
      ctx.ui.toast('띠링— 화랑 진열장 잠금이 풀렸어요.');
      artCab.open();
    },
  });

  // ====================== 5. 집게리아 주방 (x 3~10, z -7~-1) ======================
  // 낡은 철판 그릴
  box(scene, 2.0, 0.86, 0.85, metalMat, 6.5, 0.43, -6.3);
  ctx.collider(5.45, 7.55, -6.78, -5.82);

  // 퍼즐 8: 주방 그릴 차단기 레버 4개 (▲▼▲▼ → 비밀 금고 해제 + 버스 정류장 전력 복구)
  const grillPanel = new THREE.Group();
  grillPanel.position.set(6.5, 1.45, -1.08);
  grillPanel.rotation.y = Math.PI;
  scene.add(grillPanel);
  box(grillPanel, 1.06, 0.62, 0.04, darkMat, 0, 0, -0.02, false);
  const gpTitle = labelPlane('주방·정류장 차단기', 0.62, 0.1, { bg: '#D8B638', color: '#181818', size: 48, weight: 'bold' });
  gpTitle.position.set(0, 0.24, 0.01);
  grillPanel.add(gpTitle);
  B.levers({
    parent: grillPanel,
    z: 0.02,
    answer: [true, false, true, false],
    labels: ['1', '2', '3', '4'],
    onSolve: () => {
      s.grillPower = true;
      busLed.material.color.set('#E0A020');
      sound.play('zap');
      sound.play('unlock');
      ctx.ui.toast('웅— 주방 비밀 금고와 버스 정류장 호출기에 전력이 들어왔어요.');
      secretSafe.open();
    },
  });

  // 퍼즐 9: 주방 비밀 금고 (내부에 심해 버스 토큰 → 획득 시 마지막 추격전!)
  const secretSafe = B.cabinet({
    x: 9.2,
    z: -4.2,
    w: 0.72,
    h: 0.9,
    d: 0.62,
    face: '-x',
    material: mat('#263230', { metalness: 0.65, roughness: 0.45 }),
    shelves: [0.46],
    lock: { when: () => false, lockedText: '전력이 차단되어 열리지 않아요.' },
    prompt: '비밀 금고 열기',
  });
  secretSafe.door.name = 'secretSafeDoor';

  const busToken = new THREE.Group();
  busToken.position.set(0, 0.49, 0.02);
  busToken.name = 'busToken';
  cylinder(busToken, 0.07, 0.07, 0.016, mat('#E6C440', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0, 18);
  hitBox(busToken, 0.24, 0.14, 0.24);
  secretSafe.inside.add(busToken);
  B.item(busToken, {
    id: 'busToken',
    name: '심해 버스 토큰',
    icon: '🪙',
    when: () => secretSafe.isOpen,
    onTake: () => {
      s.busToken = true;
      if (ctx.scare) {
        blackout = 1.0;
        sound.play('whisper');
        later(1000, () => {
          flashCloseFace(480);
          escapeChase = true;
          chaseGroup.position.set(0.0, 0, 4.2);
          chaseGroup.visible = true;
          ctx.ui.toast('경보— 뒤에서 무언가 쫓아와요! 북쪽 심해 버스 정류장까지 뛰세요!');
        });
      }
    },
  });

  ctx.setGoal('어둑한 심해 비키니 시티에 갇혔어요. (N키: 수집한 단서 수첩)');

  // 손전등 근거리 밝기 자동 보정
  const torchRay = new THREE.Raycaster();
  torchRay.far = 6;
  const torchDir = new THREE.Vector3();
  let near = 1, nearT = 0, nearSmooth = 1;
  function nearFactor(dt) {
    nearT -= dt;
    if (nearT <= 0) {
      nearT = 0.1;
      camera.getWorldDirection(torchDir);
      torchRay.set(camera.position, torchDir);
      const hit = torchRay
        .intersectObjects(scene.children, true)
        .find((h) => h.object.visible && h.object.material && h.object.material.visible !== false);
      const d = hit ? hit.distance : 6;
      near = Math.min(1, Math.max(0.14, (d / 2.3) * (d / 2.3)));
    }
    return near;
  }

  let flickT = 4.0;
  const camDir = new THREE.Vector3();

  return {
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);
      if (alertT > 0) alertT = Math.max(0, alertT - dt);
      if (chaseCool > 0) chaseCool = Math.max(0, chaseCool - dt);

      torch.intensity = (blackout > 0 ? 0 : 46) * nearSmooth;

      // 수중 기포 상승
      const bAttr = bubbleGeo.attributes.position;
      for (let i = 0; i < bubbleCount; i++) {
        let by = bAttr.getY(i) + dt * (0.12 + (i % 4) * 0.04);
        if (by > H - 0.15) by = 0.15;
        bAttr.setY(i, by);
      }
      bAttr.needsUpdate = true;

      // 조명 깜빡임
      flickT -= dt;
      if (flickT <= 0) {
        flickT = 4.0 + Math.random() * 5.5;
        const L = lamps[Math.floor(Math.random() * lamps.length)];
        L.flick = 0.45 + Math.random() * 0.45;
      }
      lamps.forEach((L) => {
        if (L.flick > 0) L.flick = Math.max(0, L.flick - dt);
        let v = L.base > 0 ? 1 : 0;
        if (L.flick > 0) v = Math.random() < 0.45 ? 0.15 : 1.25;
        if (alertT > 0) v = Math.random() < 0.5 ? 0.1 : 1.6;
        if (blackout > 0) v = 0;
        L.l.intensity = L.base * v;
        L.bulb.material.emissiveIntensity = L.base > 0 ? 1.1 * v : 0;
      });

      // 움직이는 귀신 처리
      if (ghost.visible) {
        ghost.rotation.y = Math.atan2(camera.position.x - ghost.position.x, camera.position.z - ghost.position.z);
        ghost.rotation.z = Math.sin(performance.now() / 320) * 0.04;
      }
      if (ghostMove) {
        ghostMove.t += dt;
        const p = ctx.player();
        if (ghostMove.mode === 'cross') {
          const u = Math.min(1, ghostMove.t / ghostMove.dur);
          ghost.position.x = ghostMove.x0 + (ghostMove.x1 - ghostMove.x0) * u;
          ghost.position.z = ghostMove.z0 + (ghostMove.z1 - ghostMove.z0) * u;
          if (u >= 1) { ghostMove = null; ghost.visible = false; }
        } else {
          const dx = p.x - ghost.position.x;
          const dz = p.z - ghost.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.72) {
            ghost.position.x += (dx / dist) * ghostMove.speed * dt;
            ghost.position.z += (dz / dist) * ghostMove.speed * dt;
          }
          if (ghostMove.t >= ghostMove.dur || dist <= 0.75) {
            ghostMove = null;
            ghost.visible = false;
            blackout = 0.45;
            sound.play('bang');
          }
        }
      }

      if (alertT > 0 && ctx.scare) {
        camera.rotation.z = (Math.random() - 0.5) * Math.min(1, alertT) * 0.04;
      }

      // 180도 뒤돌아보기 매복
      const p = ctx.player();
      if (p) {
        camera.getWorldDirection(camDir);
        if (behindTrap && ctx.scare) {
          behindTrap.life -= dt;
          if (camDir.x * behindTrap.fx + camDir.z * behindTrap.fz < -0.78) {
            behindTrap = null;
            rushScare(2.5);
          } else if (behindTrap.life <= 0) {
            behindTrap = null;
          }
        }

        // 거리 첫 진입 시 0.48초 스쳐감
        if (!s.scareStreet && p.x > -2.5 && p.x < 2.5 && p.z > 1.5 && p.z < 5.5) {
          s.scareStreet = true;
          crossScare(-1.8, -1.8, 1.8, -1.8, 0.48, 'creak');
        }

        // 마지막 추격전: 잡히면 직전 세이브 위치에서 다시 시작!
        if (escapeChase && chaseGroup.visible && !s.exit) {
          abyssAudio.setChase(true);
          const dx = p.x - chaseGroup.position.x;
          const dz = p.z - chaseGroup.position.z;
          const dist = Math.hypot(dx, dz);
          chaseGroup.rotation.y = Math.atan2(dx, dz);
          const w = performance.now() / 160;
          chaseSprite.rotation.z = Math.sin(w * 1.4) * 0.065;
          chaseGroup.position.y = Math.abs(Math.sin(w)) * 0.045;
          alertT = Math.max(alertT, 0.3);
          if (dist > 0.78) {
            chaseGroup.position.x += (dx / dist) * 1.95 * dt;
            chaseGroup.position.z += (dz / dist) * 1.95 * dt;
          } else if (chaseCool <= 0) {
            chaseCool = 3.5;
            flashCloseFace(480);
            blackout = 0.9;
            p.x = checkpoint.x;
            p.z = checkpoint.z;
            chaseGroup.position.set(0.0, 0, 4.6);
            ctx.ui.toast('붙잡혔어요… 직전 저장 위치(' + checkpoint.label + ')에서 다시 시작해요!');
          }
        }

        // 방심할 때 아주 가끔(75~120초) 랜덤 돌진
        if (ctx.scare && !s.exit && !escapeChase) {
          stalkT -= dt;
          if (stalkT <= 0) {
            stalkT = 75 + Math.random() * 45;
            if (!ghost.visible && !closeFace.visible && blackout <= 0) rushScare(3.0);
          }
        }
      }
    },
    hint() {
      if (!s.chest) return '파인애플 집 핑핑이 메모와 북쪽 벽 멈춘 뱃고동 시계를 보고 보물상자를 열어 보세요.';
      if (!s.pineappleKey) return '열린 보물상자 안에서 파인애플 집 열쇠를 챙겨 보세요.';
      if (!s.krustyDoor) return '거리 바닥의 전단지와 집게리아 외부 메뉴판 단품 가격을 합쳐 정문 번호를 입력해 보세요.';
      if (!s.register) return '집게리아 계산대 메모대로 파인애플 우편함, 우수사원 액자 수, 심해 버스 노선 번호를 바퀴에 맞춰 보세요.';
      if (!s.moaiKey) return '열린 계산대 안에서 모아이 집 열쇠를 챙겨 보세요.';
      if (!s.clarinet) return '모아이 집 벽 악보 순서대로 음표 건반 네 개를 차례로 눌러 보세요.';
      if (!s.kitchenKey) return '열린 화랑 진열장 안에서 집게리아 주방 열쇠를 챙겨 보세요.';
      if (!s.grillPower) return '모아이 집 벽의 주방 차단기 메모대로 주방 차단기 레버 네 개를 맞춰 보세요.';
      if (!s.busToken) return '열린 주방 비밀 금고 안에서 심해 버스 토큰을 챙겨 보세요.';
      return '비키니 시티 거리 북쪽 심해 버스 정류장 호출기에 토큰을 넣어 보세요.';
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      timers.forEach(clearTimeout);
      abyssAudio.stop();
    },
  };
}

// =====================================================================
// 심해 비키니 시티 전용 공포 BGM + 귀신 점프스케어 사운드 (WebAudio)
// =====================================================================
function createAbyssHorrorAudio() {
  const noop = { scare() {}, setChase() {}, stop() {} };
  let ac = null;
  let master = null;
  const nodes = [];
  const timers = [];
  let stopped = false;
  let chasing = false;

  const ensureRunning = () => {
    if (ac && ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
  };

  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return noop;
    ac = new AC();
    ensureRunning();

    master = ac.createGain();
    master.gain.setValueAtTime(0.0001, ac.currentTime);
    master.gain.linearRampToValueAtTime(0.42, ac.currentTime + 1.8);
    master.connect(ac.destination);

    // 1) 수심 압박 불협화음 저주파 드론 + LFO 떨림
    const droneGain = ac.createGain();
    droneGain.gain.value = 0.42;
    const droneFilter = ac.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 175;
    droneGain.connect(droneFilter).connect(master);

    const lfo = ac.createOscillator();
    const lfoDepth = ac.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.19;
    lfoDepth.gain.value = 48;
    lfo.connect(lfoDepth).connect(droneFilter.frequency);
    lfo.start();
    nodes.push(lfo);

    [
      [44.0, 'sine', 0.42],
      [46.6, 'triangle', 0.22],
      [62.2, 'sine', 0.18],
      [88.8, 'sawtooth', 0.05],
    ].forEach(([f, type, v]) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.value = v;
      o.connect(g).connect(droneGain);
      o.start();
      nodes.push(o);
    });

    // 2) 아날로그 VHS 노이즈 (은은한 테이프 치지직 소리)
    const hissLen = Math.floor(ac.sampleRate * 2);
    const hissBuf = ac.createBuffer(1, hissLen, ac.sampleRate);
    const hissData = hissBuf.getChannelData(0);
    for (let i = 0; i < hissLen; i++) hissData[i] = Math.random() * 2 - 1;
    const hissSrc = ac.createBufferSource();
    hissSrc.buffer = hissBuf;
    hissSrc.loop = true;
    const hissFilter = ac.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.value = 1450;
    hissFilter.Q.value = 0.9;
    const hissGain = ac.createGain();
    hissGain.gain.value = 0.022;
    hissSrc.connect(hissFilter).connect(hissGain).connect(master);
    hissSrc.start();
    nodes.push(hissSrc);

    // 3) 끊이지 않고 깔리는 왜곡된 수중 단조 멜로디 (9.6초 주기)
    const melody = [293.66, 277.18, 246.94, 220.0, 233.08, 207.65, 196.0, 174.61];
    const playWarpedMelody = () => {
      if (stopped || !ac) return;
      ensureRunning();
      if (ac.state !== 'running') return;
      melody.forEach((f, i) => {
        const t = ac.currentTime + i * 1.15;
        const o = ac.createOscillator();
        const g = ac.createGain();
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 620;
        o.type = 'triangle';
        o.frequency.setValueAtTime(f * 0.99, t);
        o.frequency.exponentialRampToValueAtTime(f * 0.92, t + 1.05);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.11, t + 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.12);
        o.connect(lp).connect(g).connect(master);
        o.start(t);
        o.stop(t + 1.18);
      });
    };

    const schedMelody = () => {
      if (stopped) return;
      playWarpedMelody();
      timers.push(setTimeout(schedMelody, 9600));
    };
    timers.push(setTimeout(schedMelody, 1500));

    // 4) 심장 박동 (평소 3.8초 간격, 추격 시 0.52초 간격으로 빨라짐)
    const playHeartbeat = () => {
      if (stopped || !ac) return;
      ensureRunning();
      if (ac.state === 'running') {
        [0, 0.18].forEach((offset, idx) => {
          const t = ac.currentTime + offset;
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(idx === 0 ? 64 : 52, t);
          o.frequency.exponentialRampToValueAtTime(28, t + 0.16);
          const peak = chasing ? (idx === 0 ? 0.34 : 0.24) : (idx === 0 ? 0.15 : 0.1);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
          o.connect(g).connect(master);
          o.start(t);
          o.stop(t + 0.22);
        });
      }
      timers.push(setTimeout(playHeartbeat, chasing ? 520 : 3800));
    };
    timers.push(setTimeout(playHeartbeat, 2200));

    // 5) 귀신 등장 점프스케어 효과음 (shriek: 날카로운 비명 불협화음 / slam: 묵직한 충격음)
    const scare = (type = 'shriek') => {
      if (stopped || !ac) return;
      try {
        ensureRunning();
        const now = ac.currentTime;
        const out = ac.createGain();
        out.gain.value = 0.85;
        out.connect(ac.destination);

        if (type === 'slam') {
          // 묵직한 심해 선체 충격음 + 저음 굉음
          const o = ac.createOscillator();
          const og = ac.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(115, now);
          o.frequency.exponentialRampToValueAtTime(24, now + 0.55);
          og.gain.setValueAtTime(0.0001, now);
          og.gain.exponentialRampToValueAtTime(0.75, now + 0.015);
          og.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
          o.connect(og).connect(out);
          o.start(now);
          o.stop(now + 0.65);

          const nSrc = ac.createBufferSource();
          nSrc.buffer = hissBuf;
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(750, now);
          lp.frequency.exponentialRampToValueAtTime(90, now + 0.55);
          const ng = ac.createGain();
          ng.gain.setValueAtTime(0.0001, now);
          ng.gain.exponentialRampToValueAtTime(0.65, now + 0.01);
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
          nSrc.connect(lp).connect(ng).connect(out);
          nSrc.start(now);
          nSrc.stop(now + 0.6);
          return;
        }

        // 'shriek': 귀신 돌진/얼굴 클로즈업용 불협화음 비명 + 저음 붐 + 파열 노이즈
        [920, 1245, 1680, 2110].forEach((f, idx) => {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(f, now);
          o.frequency.exponentialRampToValueAtTime(f * (0.58 + idx * 0.04), now + 0.65);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
          o.connect(g).connect(out);
          o.start(now);
          o.stop(now + 0.75);
        });

        const sub = ac.createOscillator();
        const subG = ac.createGain();
        sub.type = 'square';
        sub.frequency.setValueAtTime(95, now);
        sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
        subG.gain.setValueAtTime(0.0001, now);
        subG.gain.exponentialRampToValueAtTime(0.45, now + 0.012);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
        sub.connect(subG).connect(out);
        sub.start(now);
        sub.stop(now + 0.62);

        const blast = ac.createBufferSource();
        blast.buffer = hissBuf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600, now);
        bp.Q.value = 0.7;
        const bg = ac.createGain();
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.exponentialRampToValueAtTime(0.55, now + 0.01);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
        blast.connect(bp).connect(bg).connect(out);
        blast.start(now);
        blast.stop(now + 0.55);
      } catch {
        /* 무시 */
      }
    };

    const setChase = (on) => {
      chasing = !!on;
    };

    return {
      scare,
      setChase,
      stop() {
        stopped = true;
        chasing = false;
        timers.forEach(clearTimeout);
        if (ac) {
          try { if (master) master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.3); } catch { /* 무시 */ }
          setTimeout(() => {
            nodes.forEach((n) => { try { n.stop(); } catch { /* 무시 */ } });
            try { ac.close(); } catch { /* 무시 */ }
          }, 350);
        }
      },
    };
  } catch {
    return noop;
  }
}

// =====================================================================
// 아날로그 호러 스펀지 얼굴 · 전신 귀신 · 심해 비키니 시티 텍스처
// =====================================================================
function seeded(seed) {
  let k = seed * 7919 + 17;
  return () => (k = (k * 16807) % 2147483647) / 2147483647;
}

function addGrain(g, w, h, amt) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const n = (Math.random() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

// 유저 참고 사진 스타일: 낡고 병든 노란 스펀지 + 거대한 텅 빈 검은 눈구멍 + VHS 주사선
function analogSpongeFaceTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    const r = seeded(777);
    // 탁하고 썩은 황녹색 스펀지 바탕
    const bg = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 320);
    bg.addColorStop(0, '#8A8C3C');
    bg.addColorStop(0.65, '#4E5222');
    bg.addColorStop(1, '#080A06');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 스펀지 구멍들
    for (let i = 0; i < 28; i++) {
      g.fillStyle = `rgba(22, 26, 10, ${0.35 + r() * 0.45})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 8 + r() * 20, 10 + r() * 22, r() * 3, 0, Math.PI * 2);
      g.fill();
    }

    // 거대한 텅 빈 검은 두 눈구멍 (불쾌한 골짜기 흰 테두리 + 칠흑 구멍)
    [[168, 178], [344, 178]].forEach(([ex, ey]) => {
      g.fillStyle = '#B8BAA2';
      g.beginPath(); g.ellipse(ex, ey, 78, 84, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#030403';
      g.beginPath(); g.ellipse(ex, ey, 68, 74, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(220,230,210,0.65)';
      g.beginPath(); g.arc(ex + (ex < 256 ? 8 : -8), ey + 4, 3.5, 0, Math.PI * 2); g.fill();
    });

    // 길게 드리운 코 그림자
    g.fillStyle = 'rgba(10, 12, 6, 0.92)';
    g.fillRect(w / 2 - 22, 230, 44, 118);
    g.fillStyle = '#6E7232';
    g.fillRect(w / 2 - 12, 236, 24, 96);

    // 쩍 벌어진 검은 입과 누렇게 바랜 앞니
    g.fillStyle = '#040504';
    g.fillRect(92, 358, 328, 104);
    g.fillStyle = '#B6B496';
    g.fillRect(156, 366, 56, 48);
    g.fillRect(300, 366, 56, 48);
    g.fillStyle = '#24241A';
    g.fillRect(212, 366, 88, 30);

    // VHS 주사선 + 강한 노이즈 + 비네팅
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
    addGrain(g, w, h, 46);
    const v = g.createRadialGradient(w / 2, h / 2, 110, w / 2, h / 2, 340);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.92)');
    g.fillStyle = v; g.fillRect(0, 0, w, h);
  });
}

// 아날로그 호러 스펀지 전신 귀신 (배경 투명)
function analogSpongeGhostTexture() {
  return canvasTexture(512, 860, (g, w, h) => {
    const cx = w / 2;
    const r = seeded(888);

    // 길게 늘어진 가느다란 검은 팔다리
    g.strokeStyle = '#181A10';
    g.lineWidth = 18; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - 115, 290); g.quadraticCurveTo(cx - 160, 480, cx - 140, 670);
    g.moveTo(cx + 115, 290); g.quadraticCurveTo(cx + 165, 480, cx + 135, 675);
    g.moveTo(cx - 56, 540); g.lineTo(cx - 64, 825);
    g.moveTo(cx + 56, 540); g.lineTo(cx + 64, 825);
    g.stroke();

    // 네모난 몸통 (썩은 황녹색 스펀지 + 흰 셔츠 + 갈색 바지)
    const body = g.createLinearGradient(0, 110, 0, 560);
    body.addColorStop(0, '#8A8E3E'); body.addColorStop(0.68, '#585C26'); body.addColorStop(1, '#262814');
    g.fillStyle = body;
    g.fillRect(cx - 118, 110, 236, 320);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = 'rgba(18,22,8,0.5)';
      g.beginPath(); g.ellipse(cx - 105 + r() * 210, 125 + r() * 290, 6 + r() * 14, 7 + r() * 15, 0, 0, Math.PI * 2); g.fill();
    }
    // 셔츠 & 어두운 넥타이 & 바지
    g.fillStyle = '#A8AA9A'; g.fillRect(cx - 118, 420, 236, 48);
    g.fillStyle = '#4A1210'; g.fillRect(cx - 14, 424, 28, 56);
    g.fillStyle = '#2B2014'; g.fillRect(cx - 118, 468, 236, 86);

    // 거대한 텅 빈 검은 두 눈 + 검은 입
    [[cx - 48, 224], [cx + 48, 224]].forEach(([ex, ey]) => {
      g.fillStyle = '#B8BAA2';
      g.beginPath(); g.ellipse(ex, ey, 40, 44, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#030403';
      g.beginPath(); g.ellipse(ex, ey, 34, 38, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#E6ECE0';
      g.beginPath(); g.arc(ex, ey, 2.8, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = '#050604';
    g.fillRect(cx - 64, 314, 128, 66);
    g.fillStyle = '#B2B096';
    g.fillRect(cx - 34, 320, 24, 26);
    g.fillRect(cx + 10, 320, 24, 26);

    addGrain(g, w, h, 34);
  });
}

function vhsStaticTexture(label) {
  return canvasTexture(384, 288, (g, w, h) => {
    g.fillStyle = '#141A18'; g.fillRect(0, 0, w, h);
    addGrain(g, w, h, 75);
    g.fillStyle = '#88D8C8';
    g.font = 'bold 20px monospace';
    g.fillText(label, 18, 32);
  });
}

function abyssSandFloorTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(11);
    g.fillStyle = '#2C3A36'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${25 + r() * 40},${45 + r() * 35},${40 + r() * 30},0.35)`;
      g.fillRect(r() * w, r() * h, 4, 4);
    }
  }, [10, 10]);
}

function shipWoodFloorTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ['#3A3224', '#312A1E', '#413828', '#2C261B'][i % 4];
      g.fillRect(0, i * 32, w, 32);
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, i * 32, w, 2);
    }
  }, [6, 6]);
}

function pineSteelWallTexture(rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#384D48'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#20302C'; g.lineWidth = 4;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#22322E';
    for (let x = 24; x < w; x += 48) { g.beginPath(); g.arc(x, 22, 4, 0, Math.PI * 2); g.arc(x, h - 22, 4, 0, Math.PI * 2); g.fill(); }
    addGrain(g, w, h, 22);
  }, [rx, 1]);
}

function moaiStoneWallTexture(rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#2A363C'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#182024'; g.lineWidth = 3;
    for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    addGrain(g, w, h, 28);
  }, [rx, 1]);
}

function krustyPlankWallTexture(rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = x % 64 ? '#422F1E' : '#382718';
      g.fillRect(x, 0, 32, h);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, 0, 2, h);
    }
    addGrain(g, w, h, 20);
  }, [rx, 1]);
}

function abyssBackdropTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#041216'); gr.addColorStop(1, '#0C2428');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // 비키니 시티 특유의 어두운 심해 꽃구름 실루엣
    g.fillStyle = 'rgba(28, 72, 74, 0.25)';
    [[64, 70, 24], [190, 120, 30]].forEach(([cx, cy, r]) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.beginPath(); g.arc(cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7, r * 0.55, 0, Math.PI * 2); g.fill();
      }
    });
  }, [4, 1]);
}

function abyssCeilingTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#06181C'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(30, 82, 84, 0.22)';
    for (let i = 0; i < 6; i++) {
      g.beginPath(); g.arc(40 + i * 38, 60 + (i % 3) * 65, 26, 0, Math.PI * 2); g.fill();
    }
  }, [6, 5]);
}
