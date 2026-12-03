// 난이도 최상 — 밤의 구관 교사 (공포 · 붉은 그림자 복도 · 손전등 배터리 · 힌트 없음 · 방 5개 · 퍼즐 10개)
// 교무실(시작) · 1학년 교실 · 중앙 복도 · 방송실 · 숙직실, 출구는 중앙 복도 북쪽 현관 출구예요.
//
// 퍼즐 순서와 정답 (총 10개):
//  1. 교무실 철제 서류함(766): 기념패(1997. 05. 12) + 당직 인계서("개교 연도 뒤 세 자리를 거꾸로 읽고, 9는 6으로 뒤집음")
//     → 997 → 거꾸로 799 → 9를 6으로 766 (폐교 공고 1994는 미끼) → 황동 열쇠
//  2. 1학년 교실 문: 황동 열쇠로 열기
//  3. 중앙 복도 출입 번호(4956): 1학년 교실 책상 밑 숨겨진 쪽지(앉아서 확인, "개교 월·일 각 자리에 자율학습 학급 번호를 더함")
//     + 교무실 기념패(0512) + 교무실 안내판(4반, 취소된 7반은 미끼) → 0+4, 5+4, 1+4, 2+4 = 4956
//  4. 1학년 교실 사물함 바퀴 자물쇠(834): 사물함 옆 시간표("복도 사물함 → 교실 분단 → 교무실 학급 순")
//     + 복도 공지(8번, 폐쇄 2번은 미끼) + 자리표(3번 분단) + 교무실 안내판(4반) → 834 → 방송실 열쇠
//  5. 방송실 문: 방송실 열쇠로 열기
//  6. 방송실 배전반 4회로 순서(4 → 1 → 3 → 2): 교무실 점검표("1번은 4번 바로 다음") + 복도 공지("2번은 마지막")
//     + 방송실 메모("3번은 1번과 2번 사이") → 붉은 비상등 점등 & 거울 반전 벽면 표식(37) 드러남
//  7. 숙직실 출입 번호(3784): 방송실 거울 반전 표식(좌우 뒤집힌 37) + 1학년 교실 시력표(오른쪽 눈 기준 84, 왼쪽 94는 미끼) → 3784
//  8. 숙직실 현관 전력 차단기 레버(▲▼▼▲): 칠판·복도 암호("1번 올림, 2·3번은 1번과 반대, 4번은 2번과 반대") → 현관 단말기 전력 복구
//  9. 숙직실 호출 벨(2 → 4 → 1 → 3): 순찰 일지("1학년 교실 → 숙직실 → 교무실 → 방송실")
//     + 벨 배선표(교무실 1 · 1학년 교실 2 · 방송실 3 · 숙직실 4) → 철제 금고 열림 → 현관 카드키
// 10. 중앙 복도 북쪽 현관 출구: 전력 복구 + 현관 카드키로 카드 단말기 해제 → 탈출
import { canvasTexture, mat, box, cylinder, tween, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.0;
const X0 = -6, X1 = 9, Z0 = -6, Z1 = 6;
const DRAIN = 0.14; // 손전등 배터리 소모 속도 (%/초)

const ROOMS = [
  { name: '교무실', x0: -6, x1: 0, z0: 0, z1: 6 },
  { name: '1학년 교실', x0: -6, x1: 0, z0: -6, z1: 0 },
  { name: '중앙 복도', x0: 0, x1: 3, z0: -6, z1: 6 },
  { name: '방송실', x0: 3, x1: 9, z0: 0, z1: 6 },
  { name: '숙직실', x0: 3, x1: 9, z0: -6, z1: 0 },
];

export default {
  id: 'school-nightmare',
  level: '최상',
  name: '밤의 구관 교사',
  desc: '공포 · 최상 · 붉은 어둠 · 손전등 배터리 · 방 5개 · 퍼즐 10개 · 50~70분',
  author: '구관 야간 당직',
  ready: true,
  scary: true,
  goal: '밤의 구관 교사에서 빠져나가기',
  ambient: 'hospital',
  maxHints: 3,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -3.0, z: 4.5, yaw: 0 },
  rooms: ROOMS,
  build,
};

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const s = {
    facultyBox: false,
    classKey: false,
    corridor: false,
    locker: false,
    radioKey: false,
    power: false,
    duty: false,
    exitPower: false,
    bell: false,
    gateKey: false,
    exit: false,
    scareHall: false,
    scareRadio: false,
    scareEscape: false,
  };
  let battery = 100;
  let blackout = 0;
  let redAlert = 0; // 깜놀 직후 붉은 조명 광란 점멸 + 카메라 떨림 타이머
  let ghostMove = null; // 움직이는 귀신(가로지르기 / 다가오기 / 고속 돌진) 애니메이션 상태
  let behindTrap = null; // 기믹을 풀고 뒤돌아보는 순간 코앞으로 확 돌진하는 함정!
  let stalkT = 75; // 방심할 때 가끔 터지는 동적 공포 타이머 (첫 75초, 이후 75~120초)
  let escapeChase = false; // 마지막 카드키 획득 후 실사 교복 귀신 추격전!
  let chaseCatchCool = 0;
  let deskShifted = false; // 열쇠 획득 후 뒤돌아볼 때 공간 변형 상태
  const checkpoint = { x: -3.0, z: 4.5, label: '교무실' };
  const savePoint = (x, z, label) => {
    checkpoint.x = x;
    checkpoint.z = z;
    checkpoint.label = label;
  };
  // 수집한 단서 수첩 (N 키로 언제든 다시 볼 수 있어요)
  const clues = new Map();
  const recordClue = (title, body) => {
    if (!clues.has(title)) {
      clues.set(title, body);
    }
  };
  const onKeyDown = (e) => {
    if (e.code !== 'KeyN') return;
    const noteEl = document.getElementById('note');
    const padEl = document.getElementById('keypad');
    const doneEl = document.getElementById('done');
    const startEl = document.getElementById('start');
    if ((noteEl && !noteEl.hidden) || (padEl && !padEl.hidden) || (doneEl && !doneEl.hidden) || (startEl && !startEl.hidden)) return;
    if (clues.size === 0) {
      ctx.ui.note('[수집한 단서 수첩]\n\n아직 기록된 단서가 없어요.\n쪽지나 안내판을 살펴보면 자동으로 기록돼요.');
      return;
    }
    const lines = ['[수집한 단서 수첩]  (E 또는 Esc로 닫기)\n'];
    clues.forEach((body, title) => {
      lines.push('■ ' + title + '\n' + body + '\n');
    });
    ctx.ui.note(lines.join('\n'));
  };
  document.addEventListener('keydown', onKeyDown);

  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  // 공포 배경음 레이어 (불협화음 드론 + 어긋난 차임벨 + 발소리 + 심장 박동)
  const horrorAudio = createHorrorAudio();

  // ---------- 그림자 복도 스타일 짙은 검붉은 어둠 & 안개 ----------
  scene.background = new THREE.Color('#080102');
  scene.fog = new THREE.FogExp2(0x160204, 0.115);

  scene.add(new THREE.HemisphereLight(0x661016, 0x0a0102, 0.16));

  // 따뜻한 호박색 손전등(그림자 1개)
  const torch = new THREE.SpotLight(0xffc070, 50, 18, 0.45, 0.56, 2);
  torch.position.set(0.12, -0.12, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(512, 512);
  torch.shadow.bias = -0.002;
  const torchTarget = new THREE.Object3D();
  torchTarget.position.set(0, -0.1, -4);
  camera.add(torch, torchTarget);
  torch.target = torchTarget;

  // 방마다 붉게 깜빡이는 천장등
  const lamps = [];
  function addRedLamp(x, z, base = 3.0, alongZ = false, tint = 0xe01820) {
    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#481414',
      emissive: new THREE.Color(tint),
      emissiveIntensity: base > 0 ? 1.15 : 0,
    });
    const tube = box(scene, alongZ ? 0.14 : 1.0, 0.05, alongZ ? 1.0 : 0.14, tubeMat, x, H - 0.04, z, false);
    const l = new THREE.PointLight(tint, base, 9.5, 2);
    l.position.set(x, H - 0.25, z);
    scene.add(l);
    const L = { tube, l, base, flick: 0 };
    lamps.push(L);
    return L;
  }
  const lampFaculty = addRedLamp(-3.0, 3.0, 3.0, false, 0xd81e1a);
  const lampClass = addRedLamp(-3.0, -3.0, 2.6, false, 0xc81418);
  addRedLamp(1.5, 2.5, 3.6, true, 0xe8121a);
  addRedLamp(1.5, -3.2, 4.5, true, 0xf2161e);
  const lampRadio = addRedLamp(6.0, 3.0, 0.0, false, 0xff5242);
  const lampDuty = addRedLamp(6.0, -3.0, 2.8, false, 0xd8281e);

  // 한밤중 교내 방송 연출 (소리 없이도 등골이 서늘한 방송 알림 + 방 불 꺼짐)
  function broadcastPA(msg, targetLamp = null, offDelayMs = 2000) {
    sound.play('zap');
    ctx.ui.toast('[교내 방송] ' + msg);
    if (targetLamp && ctx.scare) {
      later(offDelayMs, () => {
        targetLamp.base = 0.25;
        sound.play('click');
      });
    }
  }

  // 손전등 예비 건전지 (방 3곳에 배치)
  function addBattery(x, y, z, name, parent = scene) {
    const b = new THREE.Group();
    b.position.set(x, y + 0.018, z);
    b.rotation.z = Math.PI / 2;
    b.name = name;
    parent.add(b);
    cylinder(b, 0.018, 0.018, 0.075, mat('#C89828', { metalness: 0.55 }), 0, 0, 0, 12);
    cylinder(b, 0.019, 0.019, 0.026, mat('#1E1E1E'), 0, -0.025, 0, 12);
    hitBox(b, 0.16, 0.16, 0.16);
    ctx.interact(b, {
      prompt: () => (b.visible ? '건전지 줍기' : null),
      use: () => {
        b.visible = false;
        battery = Math.min(100, battery + 45);
        sound.play('pickup');
        ctx.ui.toast('손전등 건전지를 갈아 끼웠어요. (+45%)');
      },
    });
    return b;
  }

  // ---------- 낡고 어두운 구관 목재·벽지 텍스처 ----------
  const floorTex = darkSchoolFloorTexture();
  const ceilTex = darkCeilingTexture();
  const wallMat = (len) => mat(0xffffff, { map: darkSchoolWallTexture(Math.max(1, len / 2.4)), roughness: 0.92 });
  const woodMat = mat(0xffffff, { map: darkWoodTexture(), roughness: 0.8 });
  const metalMat = mat('#363A3E', { metalness: 0.55, roughness: 0.5 });
  const darkMat = mat('#141214', { metalness: 0.65, roughness: 0.45 });
  const doorTex = darkSchoolDoorTexture();
  const doorMat = mat(0xffffff, { map: doorTex, roughness: 0.75 });

  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: floorTex, roughness: 0.82 }));
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: ceilTex, roughness: 0.95 }), H, true);

  // ---------- 외벽 & 내벽 (남쪽 외벽 Z1에 실제 3D 창문 개구부 2개 뚫기!) ----------
  // 남쪽 외벽: 교무실(x=-3)과 방송실(x=6)에 진짜 뚫린 창문 자리 (너비 2.0m, y=1.0~2.35m)
  B.wall('x', Z1, X0, X1, wallMat, [
    { at: -3.0, w: 2.0, h: 2.35 },
    { at: 6.0, w: 2.0, h: 2.35 },
  ]);
  // 창문 아래쪽 허리벽(y=0~1.0) + 창틀 + 반투명 유리 + 바깥 충돌 막기
  [-3.0, 6.0].forEach((wx) => {
    box(scene, 2.0, 1.0, 0.12, wallMat(2.0), wx, 0.5, Z1, false);
    ctx.collider(wx - 1.0, wx + 1.0, Z1 - 0.1, Z1 + 0.1);
    // 3D 나무 창틀 & 창살
    box(scene, 2.04, 0.08, 0.18, darkMat, wx, 1.02, Z1, false);
    box(scene, 2.04, 0.06, 0.16, darkMat, wx, 2.34, Z1, false);
    box(scene, 0.06, 1.35, 0.16, darkMat, wx - 0.98, 1.68, Z1, false);
    box(scene, 0.06, 1.35, 0.16, darkMat, wx + 0.98, 1.68, Z1, false);
    box(scene, 0.04, 1.32, 0.05, darkMat, wx, 1.68, Z1, false);
    box(scene, 1.96, 0.04, 0.05, darkMat, wx, 1.68, Z1, false);
    // 반투명 어두운 유리창
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.96, 1.3),
      new THREE.MeshStandardMaterial({ color: '#1A2428', transparent: true, opacity: 0.24, roughness: 0.12, metalness: 0.3 })
    );
    glass.position.set(wx, 1.68, Z1);
    glass.rotation.y = Math.PI;
    glass.raycast = () => {};
    scene.add(glass);
  });

  // 실제 3D 창밖 야간 학교 운동장 (z = 6.0 ~ 16.0)
  B.floor(X0 - 4, Z1, X1 + 4, Z1 + 11, mat('#161414', { roughness: 0.95 }), -0.05);
  // 창밖 어두운 학교 담장 & 죽은 나무 실루엣 & 붉은 달
  box(scene, 22, 1.6, 0.15, mat('#1A1616'), 1.5, 0.75, Z1 + 7.5, false);
  [-5.2, -1.2, 3.5, 8.2].forEach((tx, idx) => {
    cylinder(scene, 0.12, 0.18, 3.6, mat('#120E0E'), tx, 1.8, Z1 + 4.8 + (idx % 2) * 1.4, 8);
    const branch = box(scene, 1.3, 0.08, 0.08, mat('#120E0E'), tx + (idx % 2 ? 0.5 : -0.5), 2.8, Z1 + 4.8 + (idx % 2) * 1.4, false);
    branch.rotation.z = idx % 2 ? 0.45 : -0.45;
  });
  const outerMoon = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 24),
    new THREE.MeshBasicMaterial({ color: '#A82622', fog: false })
  );
  outerMoon.position.set(-2.2, 6.2, Z1 + 18);
  outerMoon.rotation.y = Math.PI;
  scene.add(outerMoon);

  // 창밖 야간 번개 조명 (가끔 번쩍이며 창밖 운동장과 교복 귀신 실루엣을 비춰요!)
  const lightningLight = new THREE.PointLight(0xdce8ff, 0, 22, 1.5);
  lightningLight.position.set(1.5, 3.6, Z1 + 3.2);
  scene.add(lightningLight);
  let lightningT = 9.0;
  let lightningFlash = 0;

  // 창밖 3D 빗줄기 입자 (실제로 창밖에서 비가 내려요!)
  const rainCount = 140;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = X0 - 1 + Math.random() * (X1 - X0 + 2);
    rainPos[i * 3 + 1] = Math.random() * 4.2;
    rainPos[i * 3 + 2] = Z1 + 0.4 + Math.random() * 5.0;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: '#9AB0C4', size: 0.045, transparent: true, opacity: 0.45 })
  );
  rainPoints.raycast = () => {};
  scene.add(rainPoints);

  B.wall('x', Z0, X0, X1, wallMat);
  B.wall('z', X0, Z0, Z1, wallMat);
  B.wall('z', X1, Z0, Z1, wallMat);

  B.wall('x', 0, -6, 0, wallMat, [{ at: -3, w: 1.0, h: 2.2 }]);
  B.wall('z', 0, -6, 6, wallMat, [{ at: 3, w: 1.0, h: 2.2 }]);
  B.wall('z', 3, -6, 6, wallMat, [
    { at: 3, w: 1.0, h: 2.2 },
    { at: -3, w: 1.0, h: 2.2 },
  ]);
  B.wall('x', 0, 3, 9, wallMat);

  B.sign('1학년 교실', -3, 2.38, 0.08, '+z', 0.72, 0.18, { bg: '#C6BCB0', color: '#1A1210' });
  B.sign('교무실', -3, 2.38, -0.08, '-z', 0.6, 0.18, { bg: '#C6BCB0', color: '#1A1210' });
  B.sign('중앙 복도', -0.08, 2.38, 3, '-x', 0.68, 0.18, { bg: '#C6BCB0', color: '#1A1210' });
  B.sign('교무실', 0.08, 2.38, 3, '+x', 0.6, 0.18, { bg: '#C6BCB0', color: '#1A1210' });
  B.sign('방송실', 2.92, 2.38, 3, '-x', 0.6, 0.18, { bg: '#C6BCB0', color: '#1A1210' });
  B.sign('숙직실', 2.92, 2.38, -3, '-x', 0.6, 0.18, { bg: '#C6BCB0', color: '#1A1210' });

  // 창밖 운동장(z = 6.55)에서 실제로 걸어와 창문을 들여다보는 교복 귀신!
  const winGhostMat = new THREE.MeshStandardMaterial({
    map: fallbackGhostTexture(),
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: new THREE.Color('#D8A8A8'),
    emissiveMap: fallbackGhostTexture(),
    emissiveIntensity: 0.25,
  });
  const winGhostGeo = new THREE.PlaneGeometry(1.1, 1.95);
  winGhostGeo.translate(0, 0.975, 0);
  const winGhost = new THREE.Mesh(winGhostGeo, winGhostMat);
  winGhost.position.set(-3.0, 0.05, Z1 + 0.65);
  winGhost.rotation.y = Math.PI;
  winGhost.visible = false;
  winGhost.raycast = () => {};
  scene.add(winGhost);
  let winGhostShownF = false;
  let winGhostShownR = false;

  function triggerWindowGhost(wx) {
    if (!ctx.scare) return;
    // 창밖 왼쪽 어둠 속에서 걸어와 창문 정중앙에 멈춰 안을 들여다보다가, 번개와 함께 사라져요!
    winGhost.position.set(wx - 1.5, 0.08, Z1 + 0.62);
    winGhost.visible = true;
    lightningFlash = 0.28;
    sound.play('creak');
    let t = 0;
    ctx.anim((dt) => {
      t += dt;
      if (t < 1.2) {
        winGhost.position.x = (wx - 1.5) + (t / 1.2) * 1.5;
        winGhost.position.y = 0.08 + Math.abs(Math.sin(t * 6)) * 0.04;
      } else if (t < 2.6) {
        winGhost.position.x = wx;
        winGhost.position.y = 0.08;
        winGhost.rotation.z = Math.sin((t - 1.2) * 4.5) * 0.05;
      } else if (t < 3.1) {
        if (t > 2.6 && t < 2.75) lightningFlash = 0.22;
        winGhost.position.z = Z1 + 0.62 + ((t - 2.6) / 0.5) * 2.2;
      } else {
        winGhost.visible = false;
        winGhost.rotation.z = 0;
        return true;
      }
      return false;
    });
  }

  // 바닥에 흩어진 낡은 시험지들 (화이트데이 구관 분위기 — 조준에 방해 안 되게 raycast 비활성)
  [
    [-3.8, 3.7, 0.4], [-2.1, 1.8, -0.7], [-4.1, -1.5, 0.9], [-1.7, -2.1, -0.3],
    [1.1, 1.4, 0.5], [1.9, -0.8, -1.1], [1.3, -3.8, 0.2], [5.1, 2.8, 0.6], [6.4, -2.2, -0.8],
  ].forEach(([px, pz, rot]) => {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.32),
      new THREE.MeshStandardMaterial({ color: '#CFC6B4', roughness: 0.95 })
    );
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = rot;
    p.position.set(px, 0.004, pz);
    p.raycast = () => {};
    scene.add(p);
  });

  // ---------- 추격전용 실사 교복 귀신 (어색한 원통 블록 제거 → 고화질 실사 귀신 + 붉은 오라 조명!) ----------
  const ghost3D = new THREE.Group();
  const chaseMat = new THREE.MeshStandardMaterial({
    map: fallbackGhostTexture(),
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.85,
    emissive: new THREE.Color('#D85050'),
    emissiveMap: fallbackGhostTexture(),
    emissiveIntensity: 0.55,
  });
  const chaseGeo = new THREE.PlaneGeometry(1.22, 1.98);
  chaseGeo.translate(0, 0.99, 0);
  const chaseSprite = new THREE.Mesh(chaseGeo, chaseMat);
  ghost3D.add(chaseSprite);
  // 발밑 어두운 그림자 오라 + 붉은빛 포인트 라이트
  const chaseLight = new THREE.PointLight(0xff1a18, 3.2, 5.5, 2);
  chaseLight.position.set(0, 1.4, 0.35);
  ghost3D.add(chaseLight);
  ghost3D.traverse((o) => { o.raycast = () => {}; });
  ghost3D.visible = false;
  ghost3D.name = 'ghost3D';
  scene.add(ghost3D);

  // ---------- AI 생성 구관 교복 귀신 (스쳐감·빼꼼·창밖·추격전 통일!) ----------
  let ghostTex = fallbackGhostTexture();
  const ghostMat = new THREE.MeshStandardMaterial({
    map: ghostTex,
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: new THREE.Color('#E8A4A4'),
    emissiveMap: ghostTex,
    emissiveIntensity: 0.42,
  });
  const ghostGeo = new THREE.PlaneGeometry(1.18, 1.96);
  ghostGeo.translate(0, 0.98, 0);
  const ghost = new THREE.Mesh(ghostGeo, ghostMat);
  ghost.visible = false;
  ghost.name = 'ghost';
  ghost.raycast = () => {};
  scene.add(ghost);

  loadImage('assets/school-nightmare/ghost.jpg', (img) => {
    ghostTex = chromaKeyBlackTexture(img, 512, 768, 22);
    ghostMat.map = ghostTex;
    ghostMat.emissiveMap = ghostTex;
    ghostMat.needsUpdate = true;
    chaseMat.map = ghostTex;
    chaseMat.emissiveMap = ghostTex;
    chaseMat.needsUpdate = true;
    // 창밖 운동장을 걸어와 들여다보는 교복 귀신 전신
    winGhostMat.map = ghostTex;
    winGhostMat.emissiveMap = ghostTex;
    winGhostMat.needsUpdate = true;
    // 문틀 빼꼼 귀신 텍스처
    const pTex = peekerGhostTexture(img);
    peekerMat.map = pTex;
    peekerMat.emissiveMap = pTex;
    peekerMat.needsUpdate = true;
  });

  // 시선 반응 "문틀 빼꼼 귀신" (복도 벽에서 고개만 빼꼼 내밀다, 손전등으로 똑바로 쳐다보면 휙 숨어요!)
  const peekerMat = new THREE.MeshStandardMaterial({
    map: fallbackGhostTexture(),
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: new THREE.Color('#E0A8A8'),
    emissiveMap: fallbackGhostTexture(),
    emissiveIntensity: 0.45,
  });
  const peeker = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), peekerMat);
  peeker.position.set(0.28, 1.62, -2.05);
  peeker.rotation.z = -0.32;
  peeker.visible = ctx.scare;
  peeker.raycast = () => {};
  scene.add(peeker);
  let peekerState = 'wait'; // wait → hiding → gone
  const peekerDir = new THREE.Vector3();
  const peekerTo = new THREE.Vector3();

  // 공중에 천천히 떠다니는 붉은 재/먼지 입자 (사일런트 힐·그림자 복도 분위기)
  const dustCount = 120;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = X0 + Math.random() * (X1 - X0);
    dustPos[i * 3 + 1] = 0.25 + Math.random() * (H - 0.5);
    dustPos[i * 3 + 2] = Z0 + Math.random() * (Z1 - Z0);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: '#FF5248', size: 0.032, transparent: true, opacity: 0.48 })
  );
  dustPoints.raycast = () => {};
  scene.add(dustPoints);

  const aheadPos = (d) => {
    const p = ctx.player();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    return [p.x + dir.x * d, p.z + dir.z * d];
  };

  // 움직이는 교복 귀신 연출: 다가오기(creep), 가로질러 지나가기(cross), 돌진(rush)
  function startGhostMove(spec) {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    ghostMat.map = ghostTex;
    ghostMat.emissiveMap = ghostTex;
    ghostMat.needsUpdate = true;
    ghost.position.set(spec.x, 0, spec.z);
    ghost.visible = true;
    redAlert = Math.max(redAlert, spec.alert || 1.2);
    if (spec.snd) sound.play(spec.snd);
    ghostMove = { t: 0, ...spec };
  }

  // 플레이어 쪽으로 스르르 다가오다 사라지는 귀신
  function creepScare(x, z, dur = 1.1, speed = 1.6, snd = 'bang', stalker = false) {
    startGhostMove({ mode: 'creep', x, z, dur, speed, snd, alert: 1.4, stalker });
  }

  // 복도/방 저편을 가로질러 스르르 걸어가며 사라지는 귀신
  function crossScare(x0, z0, x1, z1, dur = 1.35, snd = 'creak', stalker = true) {
    startGhostMove({ mode: 'cross', x: x0, z: z0, x0, z0, x1, z1, dur, snd, alert: 0.9, stalker });
  }

  // 눈앞으로 돌진하는 깜놀 (정전 후 눈앞에서 다가오다 사라짐)
  function ambushScare(dist = 1.65, delayMs = 650, snd = 'sting', stalker = false) {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    blackout = delayMs / 1000;
    sound.play('whisper');
    later(delayMs, () => {
      const [gx, gz] = aheadPos(dist);
      creepScare(
        Math.max(X0 + 0.4, Math.min(X1 - 0.4, gx)),
        Math.max(Z0 + 0.4, Math.min(Z1 - 0.4, gz)),
        0.65,
        1.5,
        snd,
        stalker
      );
    });
  }

  // 기믹 해제 후 180도 가까이 뒤돌아보는 순간(dot < -0.78) 코앞에서 고속 돌진 예약!
  // chance로 확률을 섞어서 매번 똑같이 터지지 않게 예측 불가능하게 만들어요.
  function armBehindAmbush(chance = 1.0) {
    if (!ctx.scare || Math.random() > chance) return;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    behindTrap = { fx: dir.x, fz: dir.z, life: 14.0 };
  }

  // 멀리서 플레이어 코앞까지 매우 빠른 속도로 확! 돌진하는 귀신
  function rushScare(dist = 3.2) {
    if (!ctx.scare || ghost.visible) return;
    const [sx, sz] = aheadPos(dist);
    startGhostMove({
      mode: 'rush',
      x: Math.max(X0 + 0.45, Math.min(X1 - 0.45, sx)),
      z: Math.max(Z0 + 0.45, Math.min(Z1 - 0.45, sz)),
      dur: 0.36,
      speed: 9.8,
      snd: 'sting',
      alert: 1.9,
    });
  }

  // 화면 가득 클로즈업 공포 얼굴 (클라이맥스 전용 — 문에 붙어 있던 어색한 얼굴 제거!)
  const faceMat = new THREE.MeshBasicMaterial({
    map: fallbackFaceTexture(),
    depthTest: false,
    depthWrite: false,
  });
  const closeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), faceMat);
  closeFace.position.set(0, -0.02, -0.42);
  closeFace.renderOrder = 999;
  closeFace.visible = false;
  closeFace.name = 'closeFace';
  closeFace.raycast = () => {};
  camera.add(closeFace);

  loadImage('assets/school-nightmare/face.jpg', (img) => {
    faceMat.map = photoTexture(img, 512, 512);
    faceMat.needsUpdate = true;
  });

  function flashCloseFace(ms = 420) {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    closeFace.visible = true;
    redAlert = 2.0;
    sound.play('sting');
    sound.play('bang');
    later(ms, () => {
      closeFace.visible = false;
    });
  }

  function climaxScare() {
    if (!ctx.scare) {
      sound.play('whisper');
      ctx.ui.toast('등 뒤에서 차가운 숨결이 스쳐 지나갔어요…');
      return;
    }
    blackout = 1.1;
    sound.play('whisper');
    later(1100, () => {
      flashCloseFace(480);
      // 마지막 10초 진짜 추격전 시작! (3D 교복 귀신이 복도 남쪽에서 현관 쪽으로 쫓아와요!)
      escapeChase = true;
      ghost3D.position.set(1.5, 0, 3.6);
      ghost3D.visible = true;
      broadcastPA('경보— 현관까지 뛰어오세요! 복도 끝에서 무언가 쫓아오고 있어요…');
    });
  }

  // ---------- 공포 데칼 (손으로 거칠게 휘갈겨 쓴 붉은 붓글씨 · 손톱 긁힌 자국) ----------
  const addDecal = (tex, w, hgt, x, y, z, face, rot = 0, parent = scene) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, hgt),
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        roughness: 0.82,
      })
    );
    m.position.set(x, y, z);
    m.rotation.y = B.FACE[face];
    m.rotation.z = rot;
    m.raycast = () => {};
    parent.add(m);
    return m;
  };

  addDecal(handScrawlTexture('HELP', 1), 1.65, 0.88, -4.45, 1.72, 0.075, '+z', -0.05);
  addDecal(handScrawlTexture('RUN', 2), 1.55, 0.88, -1.25, 1.78, -0.075, '-z', 0.06);
  addDecal(handScrawlTexture('GET OUT', 3), 1.9, 0.86, 0.075, 1.75, -3.4, '+x', -0.04);
  addDecal(handScrawlTexture('BEHIND', 4), 1.8, 0.86, 2.925, 1.74, 0.4, '-x', 0.05);
  addDecal(handScrawlTexture('NO EXIT', 5), 1.85, 0.86, 4.4, 1.78, 5.925, '-z', -0.05);
  addDecal(handScrawlTexture('HELP', 6), 1.35, 0.82, 1.5, 1.42, -5.85, '+z', 0.04);

  addDecal(scratchDecalTexture(11), 0.95, 0.72, -5.925, 1.35, -4.4, '+x', 0.05);
  addDecal(scratchDecalTexture(15), 0.85, 0.65, -0.075, 1.38, 1.2, '-x', -0.08);
  addDecal(scratchDecalTexture(19), 0.9, 0.68, 0.075, 1.32, -3.6, '+x', 0.1);
  addDecal(scratchDecalTexture(22), 0.95, 0.7, 8.925, 1.25, -2.0, '-x', -0.08);

  // ---------- 문 & 키패드 ----------
  let cctvEmptyTex = fallbackPortraitTexture();
  let cctvGhostTex = fallbackPortraitTexture();

  const triggerCctvGhost = () => {
    if (ctx.scare) {
      cctvScreen.material.map = cctvGhostTex;
      cctvScreen.material.needsUpdate = true;
      sound.play('zap');
    }
  };

  // 퍼즐 2: 1학년 교실 문
  const doorClass = B.door({
    axis: 'x',
    at: -3,
    fixed: 0,
    h: 2.2,
    material: doorMat,
    opensTo: '-z',
    lock: { key: 'classKey', lockedText: '열쇠로 잠겨 있어요.' },
    onOpen: () => savePoint(-3.0, -1.2, '1학년 교실'),
  });
  doorClass.hinge.name = 'doorClass';

  // 퍼즐 3: 중앙 복도 출입 번호 (4956)
  const unlockCorridor = () => {
    s.corridor = true;
    savePoint(1.5, 3.0, '중앙 복도');
    padHallLed.material.color.set('#3FBF6F');
    sound.play('unlock');
    ctx.ui.toast('철컥— 중앙 복도 문 잠금이 풀렸어요.');
    doorHall.open();
    triggerCctvGhost();
  };

  const openHallKeypad = () => {
    ctx.ui.keypad({
      title: '구관 복도 출입 번호',
      length: 4,
      check: (code) => code === '4956',
      onSuccess: unlockCorridor,
    });
  };

  const doorHall = B.door({
    axis: 'z',
    at: 3,
    fixed: 0,
    h: 2.2,
    material: doorMat,
    opensTo: '+x',
    lock: { code: ['4956'], title: '구관 복도 출입 번호' },
    onOpen: () => {
      if (!s.corridor) {
        s.corridor = true;
        padHallLed.material.color.set('#3FBF6F');
        triggerCctvGhost();
      }
    },
  });
  doorHall.hinge.name = 'doorHall';

  const padHall = makeKeypadUnit(-0.09, 1.35, 2.2, '-x');
  const padHallLed = padHall.led;
  padHall.group.name = 'padHall';
  ctx.interact(padHall.group, {
    prompt: () => (s.corridor ? null : '번호판 누르기'),
    use: openHallKeypad,
  });

  // 퍼즐 5: 방송실 문
  const doorRadio = B.door({
    axis: 'z',
    at: 3,
    fixed: 3,
    h: 2.2,
    material: doorMat,
    opensTo: '+x',
    lock: { key: 'radioKey', lockedText: '잠겨 있어요. 열쇠가 필요한 것 같아요.' },
  });
  doorRadio.hinge.name = 'doorRadio';

  const shadowMat = new THREE.MeshBasicMaterial({
    map: doorSilhouetteTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const radioDoorShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.65), shadowMat);
  radioDoorShadow.position.set(0.5, 1.15, -0.032);
  radioDoorShadow.rotation.y = Math.PI;
  doorRadio.hinge.add(radioDoorShadow);

  // 퍼즐 7: 숙직실 출입 번호 (3784)
  const unlockDuty = () => {
    s.duty = true;
    savePoint(4.8, -3.0, '숙직실');
    padDutyLed.material.color.set('#3FBF6F');
    sound.play('unlock');
    ctx.ui.toast('숙직실 문 잠금이 풀렸어요.');
    doorDuty.open();
  };

  const openDutyKeypad = () => {
    ctx.ui.keypad({
      title: '숙직실 출입 번호',
      length: 4,
      check: (code) => code === '3784',
      onSuccess: unlockDuty,
    });
  };

  const doorDuty = B.door({
    axis: 'z',
    at: -3,
    fixed: 3,
    h: 2.2,
    material: doorMat,
    opensTo: '+x',
    lock: { code: ['3784'], title: '숙직실 출입 번호' },
    onOpen: () => {
      if (!s.duty) {
        s.duty = true;
        padDutyLed.material.color.set('#3FBF6F');
      }
    },
  });
  doorDuty.hinge.name = 'doorDuty';

  const padDuty = makeKeypadUnit(2.91, 1.35, -2.2, '-x');
  const padDutyLed = padDuty.led;
  padDuty.group.name = 'padDuty';
  ctx.interact(padDuty.group, {
    prompt: () => (s.duty ? null : '번호판 누르기'),
    use: openDutyKeypad,
  });

  // ====================== 1. 교무실 (x -6~0, z 0~6) ======================
  makeDesk(-4.2, 2.5, 2.0, 0.82, 0.85);
  const facultyChair = makeChair(-4.2, 1.65, 0);
  box(scene, 0.45, 2.1, 1.8, woodMat, -5.7, 1.05, 1.2);
  ctx.collider(-5.94, -5.45, 0.3, 2.1);

  // 예비 건전지 ① (교무실 책상 위 구석)
  addBattery(-5.0, 0.82, 2.7, 'bat1');

  // 당직 인계서 (퍼즐 1 단서)
  const noteHandover = paperMesh('당직 인계서', -4.5, 0.835, 2.45, 0.15, '#E4DCC8', 0.28, 0.2);
  noteHandover.name = 'noteHandover';
  scene.add(noteHandover);
  B.readable(
    noteHandover,
    '인계서 읽기',
    '[교무실 야간 당직 인계서]\n\n교실 열쇠는 철제 서류함에 잠가 두었어요.\n\n서류함 비밀번호는 구관 개교 연도의\n뒤 세 자리를 거꾸로 읽은 숫자예요.\n단, 숫자 9는 거꾸로 뒤집어서 읽어야 해요.',
    () => recordClue('당직 인계서', '서류함 번호: 구관 개교 연도 뒤 세 자리를 거꾸로 읽고, 숫자 9는 뒤집어서 읽음.')
  );

  // 방송 점검표 (퍼즐 6 단서 ①)
  const noteFaculty = paperMesh('방송 점검표', -3.55, 0.835, 2.5, -Math.PI / 2, '#E4DCC8', 0.28, 0.2);
  noteFaculty.name = 'noteFaculty';
  scene.add(noteFaculty);
  B.readable(
    noteFaculty,
    '점검표 읽기',
    '[교내 방송 설비 점검표]\n\n1번 회로는 반드시 4번 회로 바로 다음에\n눌러야 전력이 안정돼요.\n\n나머지 순서 조건은 복도 공지와\n방송실 벽면 메모를 함께 확인하세요.',
    () => recordClue('방송 점검표', '1번 회로는 반드시 4번 회로 바로 다음에 누름.')
  );

  // 퍼즐 1: 교무실 철제 서류함 (766 → 황동 열쇠)
  const facultyBox = B.cabinet({
    x: -2.0,
    z: 5.58,
    w: 0.64,
    h: 0.9,
    d: 0.52,
    face: '-z',
    material: mat('#2E3236', { metalness: 0.55, roughness: 0.5 }),
    doorMaterial: mat('#3A4044', { metalness: 0.5, roughness: 0.48 }),
    shelves: [0.45],
    lock: { code: ['766'], title: '교무실 철제 서류함' },
    prompt: '서류함 열기',
    onOpen: () => {
      s.facultyBox = true;
      ctx.ui.toast('덜컥— 철제 서류함이 열렸어요.');
      triggerCctvGhost();
      if (ctx.scare) {
        blackout = 0.45;
        sound.play('whisper');
      }
    },
  });
  facultyBox.door.name = 'facultyBoxDoor';

  const classKey = keyMesh('#D4AF37', 0.95);
  classKey.position.set(0, 0.48, 0.02);
  classKey.name = 'classKey';
  facultyBox.inside.add(classKey);
  B.item(classKey, {
    id: 'classKey',
    name: '황동 열쇠',
    icon: '🔑',
    when: () => facultyBox.isOpen,
    onTake: () => {
      s.classKey = true;
      // 의자 변형 + 교내 방송. 55% 확률로 180도 뒤돌아볼 때 확 돌진(안 나오면 방심 유도!)
      if (ctx.scare) {
        facultyChair.position.set(-2.5, 0, 3.2);
        facultyChair.rotation.y = Math.PI;
        broadcastPA('치지직… 야간 당직 선생님… 교무실 문을 꼭 잠그고 계세요…', lampFaculty, 2400);
        armBehindAmbush(0.55);
      }
    },
  });

  // 구관 준공 기념패 (서쪽 벽: 1997. 05. 12)
  const plaque = B.plate(
    canvasTexture(512, 256, (g, w, h) => {
      g.fillStyle = '#241B16';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8C6E3A';
      g.lineWidth = 10;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#E4D4AA';
      g.font = "bold 34px 'Gowun Dodum', serif";
      g.textAlign = 'center';
      g.fillText('구관 교사 준공 기념패', w / 2, 92);
      g.font = 'bold 46px Georgia, serif';
      g.fillText('1997. 05. 12', w / 2, 172);
      addFilmGrain(g, w, h, 16);
    }),
    1.15,
    0.58,
    -5.92,
    1.72,
    3.8,
    '+x',
    mat('#3A2616')
  );
  plaque.name = 'plaque';
  ctx.interact(plaque, {
    prompt: () => '기념패 보기',
    use: () => {
      recordClue('구관 준공 기념패', '1997. 05. 12');
      ctx.ui.toast('구관 교사가 지어진 날짜가 새겨져 있어요. (단서 수첩 기록됨)');
    },
  });

  // 미끼 공고문 (서쪽 벽 남쪽: 1994년 미끼 연도)
  const decoyNotice = B.plate(
    canvasTexture(360, 220, (g, w, h) => {
      g.fillStyle = '#CCC4B6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2A1816';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[구관 안전 점검 기록]', w / 2, 74);
      g.fillText('최초 설계 : 1994년', w / 2, 148);
      addFilmGrain(g, w, h, 20);
    }),
    0.72,
    0.44,
    -5.92,
    1.62,
    5.1,
    '+x'
  );
  B.look(decoyNotice, '점검 기록 보기', '개교 전 설계 시기가 적힌 낡은 기록이에요.');

  // 야간 자율학습 안내판 (남쪽 벽: 대상 학급 4반, 보충 학급 7반 취소 미끼)
  const classNo = B.plate(
    canvasTexture(420, 280, (g, w, h) => {
      g.fillStyle = '#D2CCC0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2B221E';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#181412';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('야간 자율학습 안내', w / 2, 74);
      g.font = "bold 38px 'Gowun Dodum', sans-serif";
      g.fillText('대상 학급 : 4반', w / 2, 148);
      g.fillStyle = '#6A5E58';
      g.font = "24px 'Gowun Dodum', sans-serif";
      g.fillText('보충 학급 : 7반 (취소)', w / 2, 218);
      g.strokeStyle = '#6E1E1E';
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(75, 212); g.lineTo(345, 212); g.stroke();
      addFilmGrain(g, w, h, 18);
    }),
    0.96,
    0.62,
    -0.85,
    1.72,
    5.92,
    '-z',
    darkMat
  );
  classNo.name = 'classNo';
  ctx.interact(classNo, {
    prompt: () => '안내판 보기',
    use: () => {
      recordClue('야간 자율학습 안내판', '대상 학급: 4반 (보충 학급 7반 취소)');
      ctx.ui.toast('야간 자율학습 대상 학급이 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // 교무실 야간 방범 CRT CCTV 모니터 (빈 복도 → 서류함 해제 시 렌즈를 노려보는 귀신 화면!)
  const cctvGroup = new THREE.Group();
  cctvGroup.position.set(-1.2, 1.72, 0.14);
  scene.add(cctvGroup);
  box(cctvGroup, 0.86, 0.64, 0.16, darkMat, 0, 0, -0.04, false);
  const cctvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.54),
    new THREE.MeshBasicMaterial({ map: cctvEmptyTex })
  );
  cctvScreen.position.set(0, 0.01, 0.045);
  cctvScreen.name = 'cctvScreen';
  cctvGroup.add(cctvScreen);
  const cctvRecLed = new THREE.Mesh(
    new THREE.PlaneGeometry(0.035, 0.035),
    new THREE.MeshBasicMaterial({ color: '#FF2020' })
  );
  cctvRecLed.position.set(0.35, -0.28, 0.045);
  cctvGroup.add(cctvRecLed);
  B.look(cctvScreen, '방범 CCTV 보기', () =>
    (s.facultyBox || s.corridor) && ctx.scare
      ? '방금 전까지 비어 있던 중앙 복도 카메라 바로 앞에서… 누군가 이쪽을 노려보고 있어요.'
      : '중앙 복도를 비추는 야간 방범 모니터예요. 지지직거리며 녹화 불빛이 깜빡여요.'
  );
  loadImage('assets/school-nightmare/cctv-empty.jpg', (img) => {
    cctvEmptyTex = cctvScreenTexture(img, 'CAM-02 중앙 복도  02:14');
    if (!(s.facultyBox || s.corridor)) {
      cctvScreen.material.map = cctvEmptyTex;
      cctvScreen.material.needsUpdate = true;
    }
  });
  loadImage('assets/school-nightmare/cctv-ghost.jpg', (img) => {
    cctvGhostTex = cctvScreenTexture(img, 'CAM-02 신호 이상  ERR');
    if ((s.facultyBox || s.corridor) && ctx.scare) {
      cctvScreen.material.map = cctvGhostTex;
      cctvScreen.material.needsUpdate = true;
    }
  });

  // 공포 경보 시 거꾸로 미친 듯이 회전하는 3D 구관 벽시계 (교무실 북쪽 벽 왼쪽)
  const schoolClock = new THREE.Group();
  schoolClock.position.set(-4.6, 2.38, 0.09);
  scene.add(schoolClock);
  cylinder(schoolClock, 0.24, 0.24, 0.04, darkMat, 0, 0, 0, 20).rotation.x = Math.PI / 2;
  const clockDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 20),
    new THREE.MeshStandardMaterial({ color: '#D2C8B8', roughness: 0.85 })
  );
  clockDial.position.z = 0.024;
  schoolClock.add(clockDial);
  const clockHour = new THREE.Group();
  clockHour.position.z = 0.03;
  box(clockHour, 0.02, 0.11, 0.008, darkMat, 0, 0.045, 0, false);
  schoolClock.add(clockHour);
  const clockMin = new THREE.Group();
  clockMin.position.z = 0.035;
  box(clockMin, 0.014, 0.16, 0.008, mat('#6E1414'), 0, 0.07, 0, false);
  schoolClock.add(clockMin);

  // ====================== 2. 1학년 교실 (x -6~0, z -6~0) ======================
  // 칠판 (퍼즐 3 안내 + 퍼즐 8 차단기 암호 일부, 사물함 열쇠를 집으면 붉은 경고가 덧씌워져요!)
  const makeBoardTex = (cursed) => canvasTexture(740, 360, (g, w, h) => {
    g.fillStyle = '#14241C';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(210,215,205,${0.03 + (i % 4) * 0.015})`;
      g.fillRect(30 + (i * 39) % (w - 120), 25 + (i * 53) % (h - 70), 90, 26);
    }
    g.fillStyle = '#E2E4DC';
    g.font = "bold 28px 'Gowun Dodum', sans-serif";
    g.textAlign = 'center';
    g.fillText('복도 출입 번호 변경 안내', w / 2, 74);
    g.font = "24px 'Gowun Dodum', sans-serif";
    g.fillText('바뀐 계산법은 첫 번째 학생 책상 아래에 붙여 둠', w / 2, 134);
    g.fillStyle = '#B8C0B6';
    g.fillText('[현관 전력 차단기 규칙]', w / 2, 212);
    g.fillText('1번은 올림(▲) · 2번과 3번은 1번과 반대 · 4번은 2번과 반대', w / 2, 266);
    if (cursed) {
      g.fillStyle = 'rgba(180, 22, 18, 0.9)';
      g.font = "bold 46px 'Gowun Dodum', serif";
      g.fillText('너 지금 혼자 아니야', w / 2, 326);
    }
    addFilmGrain(g, w, h, 18);
  });
  const board = B.plate(makeBoardTex(false), 2.1, 1.02, -3.2, 1.62, -5.92, '+z', woodMat);
  board.name = 'board';
  ctx.interact(board, {
    prompt: () => '칠판 보기',
    use: () => {
      recordClue('1학년 교실 칠판', '복도 번호 계산법: 첫 번째 학생 책상 아래\n현관 차단기: 1번 ▲, 2·3번은 1번과 반대, 4번은 2번과 반대');
      ctx.ui.toast(
        deskShifted && ctx.scare
          ? '아까는 없던 붉은 글씨가 칠판 맨 아래에 새로 적혀 있어요…'
          : '복도 번호 안내와 현관 차단기 규칙이 분필로 적혀 있어요. (단서 수첩 기록됨)'
      );
    },
  });
  box(scene, 2.14, 0.05, 0.1, woodMat, -3.2, 1.09, -5.88);

  // 학생 책상과 의자 (첫 번째 책상 밑에 앉아서 보는 숨겨진 쪽지!)
  makeDesk(-4.6, -3.4, 0.85, 0.76, 0.56);
  const classChair1 = makeChair(-4.05, -2.75, 0.45);
  const underDeskNote = labelPlane('복도 번호\n계산 쪽지', 0.28, 0.18, { bg: '#E4DCC8', color: '#1A1412', size: 42 });
  underDeskNote.position.set(-4.6, 0.56, -3.105);
  underDeskNote.name = 'underDeskNote';
  hitBox(underDeskNote, 0.34, 0.24, 0.1);
  scene.add(underDeskNote);
  B.readable(
    underDeskNote,
    '책상 밑 쪽지 읽기',
    '[복도 출입 번호 계산법]\n\n교무실 기념패의 개교 월·일 네 자리에서\n각 자리 숫자에 교무실 자율학습 학급 번호를\n하나씩 더해 네 자리를 만들어요.\n(취소된 보충 학급은 제외해요)',
    () => {
      recordClue('책상 밑 계산 쪽지', '개교 월·일 네 자리 각 숫자에 자율학습 학급 번호를 더함 (취소 학급 제외).');
      // 예상 못 한 순간: 책상 밑 쪽지를 읽고 일어나 180도 뒤돌아볼 때 65% 확률로 매복!
      if (!s.corridor) armBehindAmbush(0.65);
    }
  );

  makeDesk(-2.4, -3.4, 0.85, 0.76, 0.56);
  const fallenChair = makeChair(-2.3, -2.55, -0.4);
  fallenChair.rotation.x = Math.PI / 2 - 0.15;
  fallenChair.position.y = 0.24;

  // 실사 고전 석고상 + 받침대 그룹 (사물함 열쇠를 집으면 받침대째 내 바로 등 뒤로 이동 + 눈이 텅 비고 금이 간 저주 버전으로 변해요!)
  const bustGroup = new THREE.Group();
  bustGroup.position.set(-5.45, 0, -5.35);
  scene.add(bustGroup);
  box(bustGroup, 0.44, 0.92, 0.44, woodMat, 0, 0.46, 0);
  const bustCol = ctx.collider(-5.7, -5.2, -5.6, -5.1);

  let bustNormalTex = fallbackGhostTexture();
  let bustCursedTex = fallbackGhostTexture();
  const bustMat = new THREE.MeshStandardMaterial({
    map: bustNormalTex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.72,
    emissive: new THREE.Color('#5A1212'),
    emissiveMap: bustNormalTex,
    emissiveIntensity: 0.0,
  });
  const plasterHead = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.74), bustMat);
  plasterHead.position.set(0, 1.29, 0);
  plasterHead.name = 'plasterHead';
  bustGroup.add(plasterHead);

  // 뒤돌아 석고상을 마주치는 순간 턱 아래에서 붉게 번쩍이는 공포 하부 조명!
  const bustLight = new THREE.PointLight(0xff1e18, 0, 3.8, 2);
  bustLight.position.set(0, 1.02, 0.35);
  bustGroup.add(bustLight);
  let bustShocked = false;

  loadImage('assets/school-nightmare/bust.jpg', (img) => {
    bustNormalTex = bustPhotoTexture(img, false);
    bustCursedTex = bustPhotoTexture(img, true);
    const tex = deskShifted && ctx.scare ? bustCursedTex : bustNormalTex;
    bustMat.map = tex;
    bustMat.emissiveMap = tex;
    bustMat.needsUpdate = true;
  });
  B.look(plasterHead, '석고상 보기', () =>
    deskShifted && ctx.scare
      ? '석고상에 금이 가고 두 눈이 검게 파인 채… 내 바로 등 뒤까지 다가와 있어요!'
      : '코가 깨진 고전 석고상이에요… 방금 전보다 고개가 이쪽으로 돌아가 있는 것 같아요.'
  );

  // 좌석 배정표
  const seatSign = B.plate(
    canvasTexture(300, 150, (g, w, h) => {
      g.fillStyle = '#DCD6C6';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#302A26';
      g.lineWidth = 6;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#1A1614';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('좌석 배정 : 3번 분단', w / 2, 86);
      addFilmGrain(g, w, h, 16);
    }),
    0.72,
    0.36,
    -4.9,
    1.45,
    -5.92,
    '+z'
  );
  seatSign.name = 'seatSign';
  ctx.interact(seatSign, {
    prompt: () => '자리표 보기',
    use: () => {
      recordClue('1학년 교실 자리표', '좌석 배정: 3번 분단');
      ctx.ui.toast('분단 좌석 배정표가 붙어 있어요. (단서 수첩 기록됨)');
    },
  });

  // 시력 측정표 (퍼즐 7 단서: 오른쪽 눈 기준 84, 왼쪽 눈 94는 미끼)
  const eyeChart = B.plate(
    canvasTexture(340, 520, (g, w, h) => {
      g.fillStyle = '#DFDCD0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2B2624';
      g.lineWidth = 6;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#141212';
      g.font = "bold 34px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('시력 측정표', w / 2, 70);
      g.font = 'bold 68px sans-serif';
      g.fillText('C  E', w / 2, 160);
      g.font = 'bold 44px sans-serif';
      g.fillText('3  8  5', w / 2, 226);
      g.fillStyle = '#2A2624';
      g.fillRect(36, 266, w - 72, 3);
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.fillText('왼쪽 눈 기록 : 94', w / 2, 326);
      g.fillStyle = '#6E1616';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.fillText('오른쪽 눈(기준) : 84', w / 2, 412);
      g.strokeStyle = '#6E1616';
      g.lineWidth = 4;
      g.beginPath(); g.ellipse(w / 2, 404, 134, 34, 0, 0, Math.PI * 2); g.stroke();
      addFilmGrain(g, w, h, 18);
    }),
    0.68,
    1.04,
    -5.92,
    1.62,
    -1.8,
    '+x'
  );
  eyeChart.name = 'eyeChart';
  ctx.interact(eyeChart, {
    prompt: () => '시력표 보기',
    use: () => {
      recordClue('시력 측정표', '오른쪽 눈(기준): 84 (왼쪽 눈 94)');
      ctx.ui.toast('오른쪽 눈 기준 번호에 붉은 동그라미가 쳐져 있어요. (단서 수첩 기록됨)');
    },
  });

  // 1학년 교실 금 간 저주받은 벽거울 (사물함을 열면 거울 속 붉은 그림자 너머 귀신이 또렷해져요!)
  let mirrorDimTex = fallbackPortraitTexture();
  let mirrorClearTex = fallbackPortraitTexture();
  const hauntedMirror = B.plate(mirrorDimTex, 0.66, 0.96, -0.08, 1.62, -3.2, '-x', mat('#1A100C'));
  hauntedMirror.name = 'hauntedMirror';
  B.look(hauntedMirror, '금 간 거울 보기', () =>
    s.locker && ctx.scare
      ? '거울 속에 내 모습이 없어요… 대신 붉은 어둠 속에서 고개가 꺾인 누군가가 나를 쳐다보고 있어요.'
      : '먼지가 두껍게 쌓인 금 간 벽거울이에요. 어둠 너머로 무언가 희미하게 비치는 것 같아요.'
  );
  loadImage('assets/school-nightmare/mirror.jpg', (img) => {
    mirrorDimTex = mirrorTexture(img, false);
    mirrorClearTex = mirrorTexture(img, true);
    hauntedMirror.material.map = s.locker && ctx.scare ? mirrorClearTex : mirrorDimTex;
    hauntedMirror.material.needsUpdate = true;
  });

  // 퍼즐 4: 철제 사물함 + 3자리 숫자 바퀴 자물쇠 (834 → 방송실 열쇠 + 예비 건전지 ②)
  const lockerCab = B.cabinet({
    x: -1.1,
    z: -5.64,
    w: 0.72,
    h: 1.72,
    d: 0.56,
    face: '+z',
    material: mat('#32363A', { metalness: 0.5, roughness: 0.55 }),
    doorMaterial: mat('#3E4448', { metalness: 0.45, roughness: 0.52 }),
    shelves: [0.9],
    lock: { when: () => false, lockedText: '오른쪽 벽 숫자 바퀴 자물쇠로 잠겨 있어요.' },
    prompt: '사물함 열기',
  });
  lockerCab.door.name = 'lockerDoor';
  const lockerNote = labelPlane('바퀴 순서\n사물함·분단·학급', 0.46, 0.2, {
    bg: '#DDD5BE',
    color: '#1A1614',
    size: 42,
    weight: 'bold',
  });
  lockerNote.position.set(0.36, 1.38, 0.03);
  lockerCab.door.add(lockerNote);

  const lockerWheelPanel = new THREE.Group();
  lockerWheelPanel.position.set(-0.45, 1.32, -5.91);
  lockerWheelPanel.name = 'lockerWheelPanel';
  scene.add(lockerWheelPanel);
  box(lockerWheelPanel, 0.34, 0.22, 0.03, darkMat, 0, 0, 0, false);
  B.wheels({
    parent: lockerWheelPanel,
    z: 0.025,
    n: 3,
    answer: '834',
    onSolve: () => {
      s.locker = true;
      lockerCab.open();
      ctx.ui.toast('덜컥— 사물함 문이 열렸어요.');
      if (ctx.scare) {
        hauntedMirror.material.map = mirrorClearTex;
        hauntedMirror.material.needsUpdate = true;
      }
    },
  });

  const radioKey = keyMesh('#8CB4CC', 0.95);
  radioKey.position.set(-0.1, 0.93, 0.02);
  radioKey.name = 'radioKey';
  lockerCab.inside.add(radioKey);
  B.item(radioKey, {
    id: 'radioKey',
    name: '방송실 열쇠',
    icon: '🗝️',
    when: () => lockerCab.isOpen,
    onTake: () => {
      s.radioKey = true;
      // 열쇠를 집고 뒤돌아보면: 석고상이 받침대째 사라져 내 바로 등 뒤로 이동 + 눈이 검게 파이고 금이 간 저주 버전으로 변형!
      if (ctx.scare && !deskShifted) {
        deskShifted = true;
        bustCol.off = true;
        bustGroup.position.set(-1.35, 0, -3.45);
        bustGroup.rotation.y = Math.PI;
        bustMat.map = bustCursedTex;
        bustMat.emissiveMap = bustCursedTex;
        bustMat.emissiveIntensity = 0.28;
        bustMat.needsUpdate = true;
        classChair1.position.set(-3.2, 0, -1.6);
        classChair1.rotation.y = Math.PI;
        fallenChair.rotation.x = 0;
        fallenChair.position.set(-2.6, 0, -1.5);
        fallenChair.rotation.y = Math.PI;
        board.material.map = makeBoardTex(true);
        board.material.needsUpdate = true;
        broadcastPA('치지직… 아직 1학년 교실에 남아 있는 분… 뒤를 돌아보지 말고 나오세요…', lampClass, 2000);
        // 석고상 등 뒤 공포 효과로 놀래키고, 45% 확률로 귀신 돌진도 추가!
        armBehindAmbush(0.45);
      }
    },
  });
  addBattery(0.16, 0.91, 0.02, 'bat2', lockerCab.inside);

  // ====================== 3. 중앙 복도 (x 0~3, z -6~6) ======================
  const hallNotice = B.plate(
    canvasTexture(540, 400, (g, w, h) => {
      g.fillStyle = '#261E1C';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5A3A28';
      g.lineWidth = 14;
      g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#E8DFD6';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[복도 사물함·회로 공지]', w / 2, 68);
      g.fillText('지정 사물함 : 8번 (2번은 폐쇄)', w / 2, 134);
      g.fillStyle = '#D6C8BE';
      g.fillText('방송실 2번 회로는 가장 마지막에', w / 2, 214);
      g.fillText('조작하도록 주의하세요.', w / 2, 260);
      g.fillStyle = '#C8A89A';
      g.font = "22px 'Gowun Dodum', sans-serif";
      g.fillText('숙직실 번호 뒷자리는 교실 시력표 기준값', w / 2, 336);
      addFilmGrain(g, w, h, 18);
    }),
    1.26,
    0.92,
    0.08,
    1.62,
    -1.2,
    '+x'
  );
  hallNotice.name = 'hallNotice';
  ctx.interact(hallNotice, {
    prompt: () => '복도 공지 보기',
    use: () => {
      recordClue('복도 공지', '지정 사물함: 8번 (2번 폐쇄)\n방송실 2번 회로는 가장 마지막\n숙직실 뒷자리는 교실 시력표 기준값');
      ctx.ui.toast('사물함 번호와 방송실 회로, 숙직실 번호 안내가 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  box(scene, 0.95, 1.75, 0.45, metalMat, 1.5, 0.875, 5.45);
  ctx.collider(1.02, 1.98, 5.2, 5.7);

  // 북쪽 현관 출구 (퍼즐 10: 전력 복구 + 현관 카드키)
  const exitSign = labelPlane('현관 출구', 0.8, 0.24, {
    bg: '#165E32',
    color: '#E8FFE8',
    size: 92,
    basic: true,
  });
  exitSign.position.set(1.5, 2.52, -5.91);
  scene.add(exitSign);

  const exitL = new THREE.Group();
  exitL.position.set(0.85, 0, -5.92);
  scene.add(exitL);
  const exitR = new THREE.Group();
  exitR.position.set(2.15, 0, -5.92);
  scene.add(exitR);
  const exitDoorMat = mat('#222E26', { roughness: 0.7, metalness: 0.25 });
  box(exitL, 0.65, 2.25, 0.08, exitDoorMat, 0.325, 1.125, 0);
  box(exitR, 0.65, 2.25, 0.08, exitDoorMat, -0.325, 1.125, 0);
  addDecal(scratchDecalTexture(31), 0.48, 0.62, 0.32, 1.25, 0.05, '+z', 0.1, exitL);
  addDecal(scratchDecalTexture(32), 0.48, 0.62, -0.32, 1.15, 0.05, '+z', -0.14, exitR);

  const gateReader = box(scene, 0.2, 0.28, 0.07, darkMat, 2.42, 1.32, -5.91);
  gateReader.name = 'gateReader';
  const gateLed = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.035),
    new THREE.MeshBasicMaterial({ color: '#380C0A' })
  );
  gateLed.position.set(0, 0.09, 0.038);
  gateReader.add(gateLed);
  ctx.interact(gateReader, {
    prompt: () => (s.exit ? null : '카드 단말기 확인'),
    use: () => {
      if (!s.exitPower) {
        sound.play('click');
        ctx.ui.toast('단말기 전원이 꺼져 있어요. 숙직실 차단기를 먼저 올려야 해요.');
        return;
      }
      if (!ctx.inv.has('gateKey')) {
        sound.play('wrong');
        ctx.ui.toast('빨간 불이 깜빡여요. 현관 카드키가 필요해요.');
        return;
      }
      s.exit = true;
      escapeChase = false;
      ghost3D.visible = false;
      ctx.inv.remove('gateKey');
      gateLed.material.color.set('#3FBF6F');
      sound.play('unlock');
      ctx.ui.toast('띠릭— 현관 출구 잠금이 풀렸어요!');
      ctx.anim(tween(exitL, 'rotation', 'y', -1.35, 1.2));
      ctx.anim(tween(exitR, 'rotation', 'y', 1.35, 1.2));
      later(400, () => sound.play('door'));
      later(1300, ctx.finish);
    },
  });

  // ====================== 4. 방송실 (x 3~9, z 0~6) ======================
  makeDesk(7.2, 4.2, 1.9, 0.8, 0.78);
  box(scene, 0.9, 0.1, 0.42, darkMat, 7.1, 0.86, 4.2);
  cylinder(scene, 0.015, 0.015, 0.26, metalMat, 7.7, 0.93, 4.25, 10);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), darkMat);
  micHead.position.set(7.7, 1.08, 4.25);
  scene.add(micHead);
  addBattery(6.45, 0.8, 4.15, 'bat3');

  const radioNote = B.plate(
    canvasTexture(440, 260, (g, w, h) => {
      g.fillStyle = '#CFC8BE';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1E1616';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('불이 꺼져서 아무것도 안 보여요…', w / 2, 68);
      g.fillText('3번 회로는 1번과 2번 사이에', w / 2, 134);
      g.fillText('눌러야 보조등이 켜져요.', w / 2, 192);
      addFilmGrain(g, w, h, 20);
    }),
    0.98,
    0.6,
    8.92,
    1.55,
    2.2,
    '-x'
  );
  radioNote.name = 'radioNote';
  ctx.interact(radioNote, {
    prompt: () => '방송실 메모 보기',
    use: () => {
      recordClue('방송실 메모', '3번 회로는 1번과 2번 사이에 누름.');
      ctx.ui.toast('벽에 급하게 적어 둔 메모가 붙어 있어요. (단서 수첩 기록됨)');
    },
  });

  // 퍼즐 6: 방송실 배전반 4회로 순서 (4 → 1 → 3 → 2)
  const breakerPanel = new THREE.Group();
  breakerPanel.position.set(5.8, 1.42, 0.08);
  breakerPanel.name = 'breakerPanel';
  scene.add(breakerPanel);
  box(breakerPanel, 1.18, 0.46, 0.08, metalMat, 0, 0, 0, false);
  const brTitle = labelPlane('⚡ 방송실 배전반', 0.5, 0.1, {
    bg: '#D8B638',
    color: '#181818',
    size: 54,
    weight: 'bold',
  });
  brTitle.position.set(0, 0.16, 0.045);
  breakerPanel.add(brTitle);

  const breakerButtons = ['1', '2', '3', '4'].map((num, i) => {
    const bgp = new THREE.Group();
    bgp.position.set(-0.39 + i * 0.26, -0.05, 0.05);
    bgp.name = 'breaker' + num;
    breakerPanel.add(bgp);
    const btnMesh = box(bgp, 0.14, 0.14, 0.05, mat('#2C282A', { metalness: 0.5 }), 0, 0, 0, false);
    const lab = labelPlane(num + '번', 0.13, 0.09, { bg: '#E6DDD0', color: '#181414', size: 74, weight: 'bold' });
    lab.position.set(0, 0, 0.028);
    bgp.add(lab);
    hitBox(bgp, 0.18, 0.2, 0.14);
    return {
      obj: bgp,
      id: num,
      label: num + '번 회로 누르기',
      sound: 'click',
      onPress: () => {
        btnMesh.material.emissive.set('#883322');
        later(220, () => btnMesh.material.emissive.set('#000000'));
      },
    };
  });

  B.sequence({
    buttons: breakerButtons,
    answer: ['4', '1', '3', '2'],
    onSolve: () => {
      s.power = true;
      lampRadio.base = 5.4;
      lampRadio.l.intensity = 5.4;
      lampRadio.tube.material.emissiveIntensity = 1.25;
      hiddenPlate.visible = true;
      sound.play('zap');
      sound.play('unlock');
      broadcastPA('아… 아… 방송실에 누가 들어왔나요… 거기 아무도 없어야 하는데…');
      // 배전반 풀었을 땐 안 나와서 방심시키고, 벽면 표식을 보고 뒤돌아볼 때 터져요!
    },
  });

  // 좌우로 뒤집힌 거울 글씨 표식 (37)
  const hiddenPlate = B.plate(
    canvasTexture(420, 220, (g, w, h) => {
      g.fillStyle = '#DBD2C8';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6E1E1E';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#381010';
      g.font = "bold 24px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[거울 반사 표식 — 숙직실 앞자리]', w / 2, 62);
      g.save();
      g.translate(w, 0);
      g.scale(-1, 1);
      g.font = 'bold 78px Georgia, serif';
      g.fillText('3 7', w / 2, 168);
      g.restore();
      addFilmGrain(g, w, h, 14);
    }),
    0.98,
    0.52,
    6.0,
    1.72,
    5.92,
    '-z'
  );
  hiddenPlate.name = 'hiddenPlate';
  hiddenPlate.visible = false;
  let hiddenPlateArmed = false;
  ctx.interact(hiddenPlate, {
    prompt: () => (hiddenPlate.visible ? '벽면 표식 보기' : null),
    use: () => {
      recordClue('방송실 거울 표식', '좌우 반전된 숙직실 앞자리 숫자: 37');
      ctx.ui.toast('거울에 비친 것처럼 숫자가 좌우로 뒤집혀 적혀 있어요. (단서 수첩 기록됨)');
      if (!hiddenPlateArmed) {
        hiddenPlateArmed = true;
        armBehindAmbush(0.85); // 배전반 말고 단서를 읽고 뒤돌아볼 때 예상 못 하게 확!
      }
    },
  });

  // ====================== 5. 숙직실 (x 3~9, z -6~0) ======================
  makeDesk(5.8, -4.4, 1.7, 0.78, 0.85);
  box(scene, 1.0, 0.45, 2.0, woodMat, 8.2, 0.225, -1.6);
  box(scene, 0.94, 0.14, 1.92, mat('#7A7066'), 8.2, 0.52, -1.6);
  box(scene, 0.55, 0.1, 0.34, mat('#B8AFA2'), 8.2, 0.62, -0.9);
  ctx.collider(7.68, 8.75, -2.65, -0.58);

  // 야간 순찰 일지 (방 이름 순서로만 적혀 있음 → 벽면 배선표와 조합!)
  const noteDuty = paperMesh('야간 순찰 일지', 5.7, 0.795, -4.4, -Math.PI / 2, '#E4DCC8', 0.28, 0.2);
  noteDuty.name = 'noteDuty';
  scene.add(noteDuty);
  B.readable(
    noteDuty,
    '순찰 일지 읽기',
    '[숙직실 야간 순찰 일지]\n\n철제 금고를 열기 전에 아래 순찰 순서대로\n호출 벨을 눌러 확인해요.\n\n1단계 : 1학년 교실\n2단계 : 숙직실\n3단계 : 교무실\n4단계 : 방송실',
    () => recordClue('야간 순찰 일지', '순찰 순서: 1학년 교실 → 숙직실 → 교무실 → 방송실')
  );

  // 벨 배선표 (남쪽 벽: 방 이름 ↔ 벨 번호 매핑)
  const bellMap = B.plate(
    canvasTexture(360, 260, (g, w, h) => {
      g.fillStyle = '#D8CFC2';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#3A2824';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#1C1414';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[호출 벨 배선표]', w / 2, 54);
      g.font = "bold 24px 'Gowun Dodum', sans-serif";
      g.fillText('1번 : 교무실    2번 : 1학년 교실', w / 2, 128);
      g.fillText('3번 : 방송실    4번 : 숙직실', w / 2, 192);
      addFilmGrain(g, w, h, 18);
    }),
    0.86,
    0.6,
    5.4,
    1.62,
    -0.08,
    '-z'
  );
  bellMap.name = 'bellMap';
  ctx.interact(bellMap, {
    prompt: () => '배선표 보기',
    use: () => {
      recordClue('호출 벨 배선표', '1번: 교무실 · 2번: 1학년 교실 · 3번: 방송실 · 4번: 숙직실');
      ctx.ui.toast('각 호출 벨 번호가 어느 방과 연결돼 있는지 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // 퍼즐 8: 현관 전력 차단기 레버 4개 (▲▼▼▲ → 현관 단말기 전력 복구 + 깜놀!)
  const exitBreaker = new THREE.Group();
  exitBreaker.position.set(7.4, 1.42, -0.08);
  exitBreaker.rotation.y = Math.PI;
  exitBreaker.name = 'exitBreaker';
  scene.add(exitBreaker);
  box(exitBreaker, 1.06, 0.62, 0.04, darkMat, 0, 0, -0.02, false);
  const ebTitle = labelPlane('현관 전력 차단기', 0.56, 0.1, {
    bg: '#D8B638',
    color: '#181414',
    size: 52,
    weight: 'bold',
  });
  ebTitle.position.set(0, 0.24, 0.01);
  exitBreaker.add(ebTitle);
  B.levers({
    parent: exitBreaker,
    z: 0.02,
    answer: [true, false, false, true],
    labels: ['1', '2', '3', '4'],
    onSolve: () => {
      s.exitPower = true;
      gateLed.material.color.set('#E03020');
      sound.play('zap');
      sound.play('unlock');
      ctx.ui.toast('웅— 현관 출구 카드 단말기에 전력이 들어왔어요.');
      armBehindAmbush(0.6);
    },
  });

  // 철제 금고 (내부에 현관 카드키)
  const dutySafe = B.cabinet({
    x: 8.35,
    z: -4.6,
    w: 0.72,
    h: 0.82,
    d: 0.62,
    face: '-x',
    material: mat('#26282A', { metalness: 0.65, roughness: 0.45 }),
    doorMaterial: mat('#32363A', { metalness: 0.7, roughness: 0.4 }),
    shelves: [0.42],
    lock: { when: () => false, lockedText: '호출 벨 연동 잠금이 걸려 있어요.' },
    prompt: '금고 열기',
  });
  dutySafe.door.name = 'dutySafeDoor';
  const safeLabel = labelPlane('비상 열쇠 금고', 0.42, 0.11, {
    bg: '#262426',
    color: '#D8CEC2',
    size: 48,
    weight: 'bold',
  });
  safeLabel.position.set(0.36, 0.66, 0.03);
  dutySafe.door.add(safeLabel);

  const gateKey = new THREE.Group();
  gateKey.position.set(0, 0.445, 0.02);
  gateKey.name = 'gateKey';
  box(gateKey, 0.14, 0.008, 0.095, mat('#E6ECF2', { roughness: 0.3 }), 0, 0, 0);
  box(gateKey, 0.14, 0.009, 0.022, mat('#1E5EB8'), 0, 0, -0.025);
  hitBox(gateKey, 0.28, 0.14, 0.24);
  dutySafe.inside.add(gateKey);
  B.item(gateKey, {
    id: 'gateKey',
    name: '현관 카드키',
    icon: '💳',
    when: () => dutySafe.isOpen,
    onTake: () => {
      s.gateKey = true;
      climaxScare();
    },
  });

  // 퍼즐 9: 숙직실 호출 벨 (2 → 4 → 1 → 3)
  const bellPanel = new THREE.Group();
  bellPanel.position.set(6.0, 1.44, -5.92);
  bellPanel.name = 'bellPanel';
  scene.add(bellPanel);
  box(bellPanel, 1.12, 0.42, 0.06, darkMat, 0, 0, 0, false);
  const bellTitle = labelPlane('숙직실 호출 벨', 0.44, 0.09, {
    bg: '#D8CFC2',
    color: '#1A1414',
    size: 54,
    weight: 'bold',
  });
  bellTitle.position.set(0, 0.14, 0.035);
  bellPanel.add(bellTitle);

  const bellSounds = ['도', '레', '미', '파'];
  const bellButtons = ['1', '2', '3', '4'].map((num, i) => {
    const bgp = new THREE.Group();
    bgp.position.set(-0.36 + i * 0.24, -0.05, 0.04);
    bgp.name = 'bell' + num;
    bellPanel.add(bgp);
    cylinder(bgp, 0.055, 0.055, 0.035, mat('#8C1E1C', { metalness: 0.3 }), 0, 0, 0, 14).rotation.x = Math.PI / 2;
    const lab = labelPlane(num + '번', 0.12, 0.06, { bg: '#E6DDD0', color: '#181414', size: 70, weight: 'bold' });
    lab.position.set(0, -0.1, 0);
    bgp.add(lab);
    hitBox(bgp, 0.16, 0.18, 0.12);
    return { obj: bgp, id: num, label: num + '번 벨 누르기', sound: bellSounds[i] };
  });

  B.sequence({
    buttons: bellButtons,
    answer: ['2', '4', '1', '3'],
    onSolve: () => {
      s.bell = true;
      sound.play('chime');
      ctx.ui.toast('딩동— 철제 금고 잠금이 풀렸어요.');
      dutySafe.open();
    },
  });

  ctx.setGoal('붉은 어둠이 깔린 구관 교사에 갇혔어요. (N키: 수집한 단서 수첩)');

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

  let flickT = 3.0;
  let batFlick = 0;
  let shadowShown = false;

  return {
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      battery = Math.max(0, battery - DRAIN * dt);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);
      if (redAlert > 0) redAlert = Math.max(0, redAlert - dt);

      // 손전등 배터리 상태 + 깜빡임
      let torchK = 1;
      if (battery <= 0) {
        torchK = 0.08;
      } else if (battery < 22) {
        batFlick -= dt;
        if (batFlick < 0) batFlick = Math.random() * 0.55;
        torchK = batFlick < 0.08 ? 0.14 : 0.55 + battery / 50;
      }
      if (blackout > 0) torchK = 0;
      torch.intensity = 50 * torchK * nearSmooth;
      ctx.setStatus(battery <= 0 ? '🔦 배터리 없음' : '🔦 손전등 ' + Math.ceil(battery) + '%');

      // 움직이는 귀신 애니메이션 (가로지르기 / 스르르 다가오기 / 코앞 돌진)
      if (ghost.visible) {
        ghost.rotation.y = Math.atan2(camera.position.x - ghost.position.x, camera.position.z - ghost.position.z);
        ghost.rotation.z = Math.sin(performance.now() / 340) * 0.04;
      }
      if (ghostMove) {
        ghostMove.t += dt;
        const p = ctx.player();
        if (ghostMove.mode === 'cross') {
          const u = Math.min(1, ghostMove.t / ghostMove.dur);
          ghost.position.x = ghostMove.x0 + (ghostMove.x1 - ghostMove.x0) * u;
          ghost.position.z = ghostMove.z0 + (ghostMove.z1 - ghostMove.z0) * u;
          if (u >= 1) {
            ghostMove = null;
            ghost.visible = false;
          }
        } else {
          const dx = p.x - ghost.position.x;
          const dz = p.z - ghost.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.72) {
            ghost.position.x += (dx / dist) * ghostMove.speed * dt;
            ghost.position.z += (dz / dist) * ghostMove.speed * dt;
          }
          if (ghostMove.t >= ghostMove.dur || dist <= 0.75) {
            const wasRush = ghostMove.mode === 'rush';
            ghostMove = null;
            ghost.visible = false;
            if (wasRush) {
              blackout = 0.45;
              sound.play('bang');
            }
          }
        }
      }

      // 공포 경보 중 화면 공포 떨림(카메라 셰이크)
      if (redAlert > 0 && ctx.scare) {
        const amp = Math.min(1, redAlert) * 0.042;
        camera.rotation.z = (Math.random() - 0.5) * amp;
      }

      // 방심할 때 아주 가끔(75~120초 간격) 움직이는 귀신 돌진/매복 발동
      if (ctx.scare && !s.exit) {
        stalkT -= dt;
        if (stalkT <= 0) {
          stalkT = 75 + Math.random() * 45;
          if (!ghost.visible && !closeFace.visible && blackout <= 0) {
            if (Math.random() < 0.55) {
              rushScare(3.2);
            } else {
              ambushScare(1.6, 650, 'bang', Math.random() < 0.5);
            }
          }
        }
      }

      // 붉은 천장등 맥동 + 깜빡임 + 깜놀 경보 광란 점멸
      const pulse = 0.86 + Math.sin(performance.now() / 700) * 0.14;
      flickT -= dt;
      if (flickT <= 0) {
        flickT = 3.2 + Math.random() * 4.8;
        const activeLamps = lamps.filter((L) => L.base > 0);
        if (activeLamps.length) {
          const L = activeLamps[Math.floor(Math.random() * activeLamps.length)];
          L.flick = 0.45 + Math.random() * 0.5;
          if (Math.random() < 0.35) sound.play('zap');
        }
      }
      lamps.forEach((L) => {
        if (L.flick > 0) L.flick = Math.max(0, L.flick - dt);
        let v = L.base > 0 ? pulse : 0;
        if (L.flick > 0) v = Math.random() < 0.45 ? 0.1 : 1.3;
        if (redAlert > 0 && L.base > 0) v = Math.random() < 0.5 ? 0.05 : 1.7;
        if (blackout > 0) v = 0;
        L.l.intensity = L.base * v;
        L.tube.material.emissiveIntensity = L.base > 0 ? 1.15 * v : 0;
      });

      // 창밖 3D 빗줄기 낙하 + 간헐적 번개 번쩍임
      const rAttr = rainGeo.attributes.position;
      for (let i = 0; i < rainCount; i++) {
        let ry = rAttr.getY(i) - dt * 6.5;
        if (ry < 0) ry = 4.2;
        rAttr.setY(i, ry);
      }
      rAttr.needsUpdate = true;

      lightningT -= dt;
      if (lightningT <= 0) {
        lightningT = 14 + Math.random() * 18;
        lightningFlash = 0.22;
      }
      if (lightningFlash > 0) {
        lightningFlash = Math.max(0, lightningFlash - dt);
        lightningLight.intensity = Math.random() < 0.7 ? 26 : 6;
      } else {
        lightningLight.intensity = 0;
      }

      // CCTV 녹화 불빛 깜빡임 + 벽시계 역회전(공포 경보 시) + 붉은 재 입자 부유
      const now = performance.now();
      cctvRecLed.visible = Math.floor(now / 600) % 2 === 0;
      if (redAlert > 0) {
        clockMin.rotation.z += dt * 11.0;
        clockHour.rotation.z += dt * 3.2;
      } else {
        clockMin.rotation.z += dt * 0.08;
      }
      const dAttr = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        let ny = dAttr.getY(i) + dt * (0.05 + (i % 5) * 0.015);
        if (ny > H - 0.2) ny = 0.2;
        dAttr.setY(i, ny);
      }
      dAttr.needsUpdate = true;

      const p = ctx.player();
      if (p) {
        camera.getWorldDirection(peekerDir);

        // 기믹·단서 확인 후 180도 가까이 뒤돌아보는 순간(dot < -0.78) 코앞에서 고속 돌진 깜놀 발동!
        if (behindTrap && ctx.scare) {
          behindTrap.life -= dt;
          const dot = peekerDir.x * behindTrap.fx + peekerDir.z * behindTrap.fz;
          if (dot < -0.78) {
            behindTrap = null;
            rushScare(2.5);
          } else if (behindTrap.life <= 0) {
            behindTrap = null;
          }
        }

        // 시선 반응 1: 1학년 교실 실사 석고상 — 안 볼 때 몰래 나를 향해 돌아서고, 뒤돌아 마주치는 순간 붉은 하부조명+고개 꺾임+충격음!
        if (p.x < 0 && p.z < 0) {
          peekerTo.set(bustGroup.position.x - p.x, 0, bustGroup.position.z - p.z).normalize();
          const bDot = peekerDir.x * peekerTo.x + peekerDir.z * peekerTo.z;
          if (bDot < 0.25) {
            bustGroup.rotation.y = Math.atan2(p.x - bustGroup.position.x, p.z - bustGroup.position.z);
          } else if (deskShifted && !bustShocked && ctx.scare && bDot > 0.72) {
            // 등 뒤로 이동한 저주받은 석고상과 정면으로 눈이 마주친 순간!
            bustShocked = true;
            redAlert = Math.max(redAlert, 1.5);
            sound.play('bang');
            sound.play('sting');
            plasterHead.rotation.z = -0.24; // 고개가 뚝 꺾여요!
            let bt = 0;
            ctx.anim((d) => {
              bt += d;
              bustLight.intensity = bt < 1.3 ? (Math.random() < 0.65 ? 9 : 1.5) : 0;
              if (bt >= 1.3) {
                bustLight.intensity = 1.6;
                return true;
              }
              return false;
            });
          }
        }

        // 시선 반응 2: 복도 문틀 빼꼼 귀신 — 손전등으로 정면으로 쳐다보는 순간 휙 벽 뒤로 숨어요!
        if (ctx.scare && peekerState === 'wait' && p.x > 0 && p.x < 3 && p.z > -1.2) {
          peekerTo.set(peeker.position.x - p.x, peeker.position.y - p.y, peeker.position.z - p.z).normalize();
          if (peekerDir.dot(peekerTo) > 0.96) {
            peekerState = 'hiding';
            sound.play('creak');
            ctx.anim((d) => {
              peeker.position.x -= d * 3.8;
              if (peeker.position.x <= -0.35) {
                peeker.visible = false;
                peekerState = 'gone';
                return true;
              }
              return false;
            });
          }
        }
        // 시선 반응 3: 창문을 쳐다볼 때 창밖에서 귀신이 스르르 올라왔다 휙 사라져요!
        if (ctx.scare && !winGhostShownF && s.facultyBox && p.x < 0 && p.z > 1.5 && peekerDir.z > 0.65) {
          winGhostShownF = true;
          triggerWindowGhost(-3.0);
        }
        if (ctx.scare && !winGhostShownR && s.power && p.x > 3 && p.z > 1.5 && peekerDir.z > 0.65) {
          winGhostShownR = true;
          triggerWindowGhost(6.0);
        }

        // 마지막 추격전: 실사 교복 귀신이 기괴하게 떨며 추격! 잡히면 직전 세이브 위치로 되돌아가요!
        if (chaseCatchCool > 0) chaseCatchCool = Math.max(0, chaseCatchCool - dt);
        if (escapeChase && ghost3D.visible && !s.exit) {
          const dx = p.x - ghost3D.position.x;
          const dz = p.z - ghost3D.position.z;
          const dist = Math.hypot(dx, dz);
          ghost3D.rotation.y = Math.atan2(dx, dz);
          const walk = performance.now() / 160;
          chaseSprite.rotation.z = Math.sin(walk * 1.4) * 0.065;
          ghost3D.position.y = Math.abs(Math.sin(walk)) * 0.045;
          chaseLight.intensity = 2.6 + Math.random() * 2.2;
          redAlert = Math.max(redAlert, 0.35);
          if (dist > 0.78) {
            ghost3D.position.x += (dx / dist) * 1.95 * dt;
            ghost3D.position.z += (dz / dist) * 1.95 * dt;
          } else if (chaseCatchCool <= 0) {
            // 잡히면 클로즈업 깜놀 + 정전 후 직전 저장 위치(checkpoint)에서 다시 시작해요!
            chaseCatchCool = 3.5;
            flashCloseFace(480);
            blackout = 0.9;
            p.x = checkpoint.x;
            p.z = checkpoint.z;
            ghost3D.position.set(1.5, 0, 4.6);
            ctx.ui.toast('붙잡혔어요… 직전 저장 위치(' + checkpoint.label + ')에서 다시 시작해요!');
          }
        }

        // 복도 진입 시 저편 붉은 어둠 속을 교복 귀신이 0.48초 만에 휙 가로질러 지나가요!
        if (!s.scareHall && p.x > 0.35 && p.x < 2.65 && p.z > 0.8 && p.z < 4.6) {
          s.scareHall = true;
          crossScare(0.45, -2.8, 2.65, -2.8, 0.48, 'creak', false);
          if (!shadowShown && ctx.scare && !doorRadio.isOpen) {
            shadowShown = true;
            let t = 0;
            ctx.anim((d) => {
              t += d;
              shadowMat.opacity = t < 0.7 ? (t / 0.7) * 0.88 : t < 2.2 ? 0.88 : Math.max(0, 0.88 - ((t - 2.2) / 0.6) * 0.88);
              radioDoorShadow.position.x = 0.5 + Math.min(t, 2.2) * 0.04;
              return t > 2.8;
            });
          }
        }
        // 어두운 방송실 진입 시에는 뻔한 깜놀 대신 조용한 속삭임만 (배전반 풀고 뒤돌아볼 때 확 돌진!)
        if (!s.scareRadio && p.x > 3.45 && p.z > 0.6 && p.z < 5.4) {
          s.scareRadio = true;
          sound.play('whisper');
        }
        // 최종 탈출 직전: 카드키를 들고 중앙 복도로 나오면 출구 앞에서 교복 귀신이 확 달려들어요!
        if (!s.scareEscape && s.gateKey && p.x > 0.3 && p.x < 2.7 && p.z < -1.8 && p.z > -4.5) {
          s.scareEscape = true;
          creepScare(1.5, -5.2, 0.38, 9.2, 'sting', false);
        }
      }
    },
    hint() {
      if (!s.facultyBox) return '교무실 책상 위 당직 인계서와 서쪽 벽 준공 기념패의 개교 연도를 조합해 철제 서류함을 열어 보세요.';
      if (!s.classKey) return '열린 교무실 철제 서류함 안에서 황동 열쇠를 챙겨 보세요.';
      if (!s.corridor) return '1학년 교실 첫 번째 학생 책상 아래에 앉아 쪽지를 읽고, 교무실 기념패와 자율학습 안내판을 합쳐 복도 번호판에 입력해 보세요.';
      if (!s.locker) return '복도 공지, 1학년 교실 자리표, 교무실 안내판 숫자를 사물함 안내 순서대로 오른쪽 숫자 바퀴에 맞춰 보세요.';
      if (!s.radioKey) return '열린 사물함 안에서 방송실 열쇠를 챙겨 보세요.';
      if (!s.power) return '교무실 점검표, 복도 공지, 방송실 메모 세 조건을 합쳐 배전반 회로 네 개를 순서대로 눌러 보세요.';
      if (!s.duty) return '방송실 벽에 새로 드러난 거울 반전 숫자와 1학년 교실 시력표의 오른쪽 눈 기준 번호를 합쳐 숙직실 번호판에 입력해 보세요.';
      if (!s.exitPower) return '1학년 교실 칠판 아래 적힌 차단기 규칙대로 숙직실 현관 전력 차단기 레버 네 개를 맞춰 보세요.';
      if (!s.bell) return '숙직실 책상 위 순찰 일지의 방 이름 순서를 남쪽 벽 배선표 번호로 바꿔 호출 벨을 눌러 보세요.';
      if (!s.gateKey) return '열린 철제 금고 안에서 현관 카드키를 챙겨 보세요.';
      return '중앙 복도 북쪽 현관 출구 옆 카드 단말기에 카드키를 대 보세요.';
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      timers.forEach(clearTimeout);
      horrorAudio.stop();
    },
  };

  // ---------- 가구·장치 도우미 ----------
  function makeDesk(x, z, w, h, d) {
    box(scene, w, 0.05, d, woodMat, x, h - 0.025, z);
    const lx = w / 2 - 0.06;
    const lz = d / 2 - 0.06;
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => {
      box(scene, 0.05, h - 0.05, 0.05, metalMat, x + a * lx, (h - 0.05) / 2, z + b * lz);
    });
    box(scene, w - 0.14, 0.14, d - 0.14, woodMat, x, h - 0.12, z, false);
    ctx.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  }

  function makeChair(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    box(g, 0.42, 0.04, 0.42, woodMat, 0, 0.44, 0);
    box(g, 0.42, 0.36, 0.04, woodMat, 0, 0.68, -0.19);
    [[-0.18, -0.18], [-0.18, 0.18], [0.18, -0.18], [0.18, 0.18]].forEach(([dx, dz]) => {
      box(g, 0.03, 0.44, 0.03, metalMat, dx, 0.22, dz);
    });
    return g;
  }

  function makeKeypadUnit(x, y, z, face) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = B.FACE[face];
    scene.add(group);
    box(group, 0.22, 0.3, 0.05, darkMat, 0, 0, 0, false);
    const faceTex = canvasTexture(128, 176, (g, w, h) => {
      g.fillStyle = '#181416';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2B2426';
      g.fillRect(14, 18, w - 28, 28);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          g.fillStyle = '#5E5658';
          g.fillRect(18 + c * 32, 60 + r * 26, 24, 18);
        }
      }
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.26),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.4 })
    );
    screen.position.z = 0.027;
    group.add(screen);
    const led = new THREE.Mesh(
      new THREE.PlaneGeometry(0.05, 0.022),
      new THREE.MeshBasicMaterial({ color: '#E02820' })
    );
    led.position.set(0.05, 0.105, 0.029);
    group.add(led);
    hitBox(group, 0.3, 0.38, 0.18);
    return { group, led };
  }
}

// =====================================================================
// 이미지 불러오기 & 캔버스 후처리
// =====================================================================
function loadImage(src, onLoad) {
  const img = new Image();
  img.onload = () => onLoad(img);
  img.src = src;
}

function photoTexture(img, w, h) {
  return canvasTexture(w, h, (g, cw, ch) => {
    g.drawImage(img, 0, 0, cw, ch);
  });
}

function chromaKeyBlackTexture(img, w, h, threshold = 24) {
  return canvasTexture(w, h, (g, cw, ch) => {
    g.drawImage(img, 0, 0, cw, ch);
    const data = g.getImageData(0, 0, cw, ch);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.max(d[i], d[i + 1], d[i + 2]);
      if (lum < threshold) {
        d[i + 3] = 0;
      } else if (lum < threshold + 26) {
        d[i + 3] = Math.round(((lum - threshold) / 26) * 255);
      }
    }
    g.putImageData(data, 0, 0);
  });
}

// 비 내리는 창밖 귀신 (창문과 얼굴·양손 부분만 깔끔하게 크롭해서 3D 창틀에 맞춰요)
function windowScareTexture(img) {
  return canvasTexture(512, 360, (g, w, h) => {
    const sx = img.width * 0.14;
    const sy = 0;
    const sw = img.width * 0.78;
    const sh = img.height * 0.84;
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    addVignette(g, w, h, 0.45);
  });
}

// 실사 고전 석고상 사진: 어두운 배경 투명화 + cursed면 두 눈이 텅 빈 검은 구멍으로 파이고 금이 가며 검은 눈물이 흘러요!
function bustPhotoTexture(img, cursed = false) {
  return canvasTexture(480, 620, (g, w, h) => {
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h);
    const d = data.data;
    const isBg = (idx) => {
      const r = d[idx], gr = d[idx + 1], b = d[idx + 2];
      return r < 86 && gr < 90 && b < 96 && b >= r - 6;
    };
    const vis = new Uint8Array(w * h);
    const stack = [];
    for (let x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
    for (let y = 0; y < h; y++) { stack.push(y * w, y * w + (w - 1)); }
    while (stack.length) {
      const p = stack.pop();
      if (vis[p]) continue;
      const idx = p * 4;
      if (!isBg(idx)) continue;
      vis[p] = 1;
      d[idx + 3] = 0;
      const x = p % w, y = (p - x) / w;
      if (x > 0) stack.push(p - 1);
      if (x < w - 1) stack.push(p + 1);
      if (y > 0) stack.push(p - w);
      if (y < h - 1) stack.push(p + w);
    }
    g.putImageData(data, 0, 0);

    if (cursed) {
      // 저주 변형: 석고상 얼굴에 금이 가고, 두 눈이 검게 파이며 바늘 같은 눈동자와 검은 눈물이 흘러내려요
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(45, 16, 16, 0.34)';
      g.fillRect(0, 0, w, h);
      // 텅 빈 검은 눈구멍 + 바늘 같은 흰 눈동자 + 흘러내리는 검은 눈물
      [[188, 160], [242, 162]].forEach(([ex, ey]) => {
        const sock = g.createRadialGradient(ex, ey, 2, ex, ey, 20);
        sock.addColorStop(0, 'rgba(0,0,0,1)');
        sock.addColorStop(0.65, 'rgba(4,2,2,0.96)');
        sock.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = sock;
        g.beginPath();
        g.ellipse(ex, ey, 19, 13, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#F2F4F0';
        g.beginPath();
        g.arc(ex, ey, 2.6, 0, Math.PI * 2);
        g.fill();
        // 검은 눈물
        g.strokeStyle = 'rgba(10,6,6,0.9)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ex, ey + 9);
        g.bezierCurveTo(ex - 4, ey + 45, ex + 3, ey + 85, ex - 2, ey + 130);
        g.stroke();
      });
      // 이마와 볼에 깊게 갈라진 균열
      g.strokeStyle = 'rgba(12,6,6,0.88)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(222, 85); g.lineTo(212, 128); g.lineTo(224, 152); g.lineTo(208, 198); g.lineTo(216, 232);
      g.moveTo(265, 175); g.lineTo(250, 210); g.lineTo(262, 245);
      g.stroke();
      g.restore();
    }
  });
}

// 문틀에서 고개만 빼꼼 내미는 귀신 (교복 귀신 이미지 상단 얼굴만 크롭 + 검은 배경 투명화)
function peekerGhostTexture(img) {
  return canvasTexture(320, 360, (g, w, h) => {
    const sx = img.width * 0.25;
    const sy = img.height * 0.04;
    const sw = img.width * 0.56;
    const sh = img.height * 0.42;
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.max(d[i], d[i + 1], d[i + 2]);
      if (lum < 22) d[i + 3] = 0;
      else if (lum < 48) d[i + 3] = Math.round(((lum - 22) / 26) * 255);
    }
    g.putImageData(data, 0, 0);
  });
}

// CRT 야간 방범 CCTV 화면 (주사선 + 녹화 HUD 오버레이)
function cctvScreenTexture(img, label) {
  return canvasTexture(512, 384, (g, w, h) => {
    g.drawImage(img, 0, 0, w, h);
    g.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let y = 0; y < h; y += 4) {
      g.fillRect(0, y, w, 1.5);
    }
    g.fillStyle = 'rgba(0, 0, 0, 0.55)';
    g.fillRect(0, 0, w, 36);
    g.fillStyle = '#E83028';
    g.beginPath();
    g.arc(22, 18, 6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#D8E6D8';
    g.font = 'bold 18px monospace';
    g.textAlign = 'left';
    g.fillText('REC  ' + label, 38, 24);
    addVignette(g, w, h, 0.58);
  });
}

// 금 간 저주받은 벽거울 (이미지 가운데 거울 부분만 깔끔하게 크롭해서 적용해요)
function mirrorTexture(img, clear) {
  return canvasTexture(400, 580, (g, w, h) => {
    const sx = img.width * 0.29;
    const sy = img.height * 0.145;
    const sw = img.width * 0.54;
    const sh = img.height * 0.67;
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    if (!clear) {
      g.fillStyle = 'rgba(12, 8, 8, 0.58)';
      g.fillRect(0, 0, w, h);
    }
    addVignette(g, w, h, clear ? 0.52 : 0.78);
    addFilmGrain(g, w, h, clear ? 16 : 24);
  });
}

// =====================================================================
// 절차적 공포 배경음 (불협화음 드론 + 차임벨 + 발소리 + 심장 박동)
// =====================================================================
function createHorrorAudio() {
  let ac = null;
  let master = null;
  const nodes = [];
  const timers = [];
  let stopped = false;

  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return { stop() {} };
    ac = new AC();
    if (ac.state === 'suspended') ac.resume().catch(() => {});

    master = ac.createGain();
    master.gain.setValueAtTime(0.0001, ac.currentTime);
    master.gain.linearRampToValueAtTime(0.32, ac.currentTime + 2.5);
    master.connect(ac.destination);

    // 1. 불협화음 다크 드론 + LFO 숨소리 변조
    const droneGain = ac.createGain();
    droneGain.gain.value = 0.34;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.17;
    lfoGain.gain.value = 0.14;
    lfo.connect(lfoGain).connect(droneGain.gain);
    lfo.start();
    nodes.push(lfo);

    const droneFilter = ac.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 175;
    droneGain.connect(droneFilter).connect(master);

    [
      [50.0, 'sine', 0.36],
      [53.0, 'triangle', 0.18],
      [70.7, 'sine', 0.16],
      [100.7, 'sine', 0.08],
    ].forEach(([freq, type, vol]) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = vol;
      o.connect(g).connect(droneGain);
      o.start();
      nodes.push(o);
    });

    // 2. 어긋난 구관 학교 차임벨
    const playEerieChime = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      [329.6, 261.6, 293.7, 196.0].forEach((f, i) => {
        const t = ac.currentTime + i * 0.92;
        const o = ac.createOscillator();
        const g = ac.createGain();
        const flt = ac.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 660;
        o.type = 'sine';
        const detuned = f * (0.98 + (i % 2) * 0.013);
        o.frequency.setValueAtTime(detuned, t);
        o.frequency.exponentialRampToValueAtTime(detuned * 0.96, t + 1.6);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
        o.connect(flt).connect(g).connect(master);
        o.start(t);
        o.stop(t + 1.8);
      });
    };

    // 3. 멀리서 들리는 복도 발소리
    const playDistantSteps = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const t = ac.currentTime + i * (0.54 + Math.random() * 0.08);
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(92, t);
        o.frequency.exponentialRampToValueAtTime(34, t + 0.14);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + 0.18);
      }
    };

    // 4. 불규칙하게 울리는 낮은 심장 박동 (두근—두근)
    const playHeartbeat = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      [0, 0.24].forEach((delay, idx) => {
        const t = ac.currentTime + delay;
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(idx === 0 ? 64 : 52, t);
        o.frequency.exponentialRampToValueAtTime(28, t + 0.16);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.22 : 0.15, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + 0.2);
      });
    };

    const schedule = (minMs, maxMs, fn) => {
      const tick = () => {
        if (stopped) return;
        fn();
        timers.push(setTimeout(tick, minMs + Math.random() * (maxMs - minMs)));
      };
      timers.push(setTimeout(tick, minMs + Math.random() * (maxMs - minMs)));
    };
    schedule(16000, 28000, playEerieChime);
    schedule(9500, 19000, playDistantSteps);
    schedule(5500, 11000, playHeartbeat);
  } catch {
    return { stop() {} };
  }

  return {
    stop() {
      stopped = true;
      timers.forEach(clearTimeout);
      if (ac) {
        try {
          if (master) master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.3);
        } catch { /* 무시 */ }
        setTimeout(() => {
          nodes.forEach((n) => {
            try { n.stop(); } catch { /* 이미 멈춤 */ }
          });
          try { ac.close(); } catch { /* 무시 */ }
        }, 350);
      }
    },
  };
}

// =====================================================================
// 어두운 그림자 복도 스타일 벽·바닥·천장·데칼 텍스처
// =====================================================================
function seeded(seed) {
  let k = seed * 7919 + 17;
  return () => (k = (k * 16807) % 2147483647) / 2147483647;
}

function addFilmGrain(g, w, h, amount) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const n = (Math.random() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

function addVignette(g, w, h, strength) {
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${strength})`);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
}

function darkSchoolWallTexture(rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(101);
    g.fillStyle = '#5C4D42';
    g.fillRect(0, 0, w, h * 0.58);
    g.fillStyle = '#2B1A14';
    g.fillRect(0, h * 0.58, w, h * 0.42);
    g.strokeStyle = 'rgba(10,4,2,0.55)';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      g.beginPath(); g.moveTo(x, h * 0.58); g.lineTo(x, h); g.stroke();
    }
    g.fillStyle = '#1C0E0A';
    g.fillRect(0, h * 0.55, w, 10);
    g.fillRect(0, 0, w, 8);
    g.fillRect(0, h - 10, w, 10);
    g.fillRect(0, 0, 14, h);
    g.fillRect(w - 14, 0, 14, h);
    for (let i = 0; i < 20; i++) {
      const x = r() * w;
      const len = 45 + r() * 130;
      const gr = g.createLinearGradient(0, 0, 0, len);
      gr.addColorStop(0, 'rgba(12,6,4,0.68)');
      gr.addColorStop(1, 'rgba(12,6,4,0)');
      g.fillStyle = gr;
      g.fillRect(x, 0, 6 + r() * 14, len);
    }
    g.strokeStyle = 'rgba(14,8,6,0.55)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      let cx = r() * w;
      let cy = r() * h * 0.6;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) {
        cx += (r() - 0.5) * 24;
        cy += 8 + r() * 18;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }
    addFilmGrain(g, w, h, 24);
  }, [rx, 1]);
}

function darkSchoolFloorTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(202);
    const tones = ['#382018', '#2E1812', '#3F241B', '#281410'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = tones[i % 4];
      g.fillRect(0, i * 32, w, 32);
      g.fillStyle = 'rgba(6,2,2,0.65)';
      g.fillRect(0, i * 32, w, 2);
      const splitX = 40 + ((i * 83) % 180);
      g.fillRect(splitX, i * 32, 2, 32);
    }
    for (let i = 0; i < 100; i++) {
      g.strokeStyle = `rgba(10,4,2,${0.18 + r() * 0.25})`;
      g.lineWidth = 1;
      const y = r() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y + (r() - 0.5) * 4);
      g.stroke();
    }
    addFilmGrain(g, w, h, 20);
  }, [12, 10]);
}

function darkCeilingTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(303);
    g.fillStyle = '#241816';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#120A08';
    g.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let i = 0; i < 20; i++) {
      g.fillStyle = 'rgba(8,4,4,0.4)';
      g.beginPath();
      g.ellipse(r() * w, r() * h, 16 + r() * 24, 12 + r() * 20, r(), 0, Math.PI * 2);
      g.fill();
    }
  }, [10, 8]);
}

function darkWoodTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(404);
    g.fillStyle = '#362016';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      g.strokeStyle = `rgba(12,4,2,${0.16 + r() * 0.24})`;
      g.lineWidth = 1 + r() * 1.5;
      const y = r() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y + (r() - 0.5) * 5);
      g.stroke();
    }
  });
}

function darkSchoolDoorTexture() {
  return canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#3D2418';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#524844';
    g.fillRect(36, 38, w - 72, 180);
    g.strokeStyle = '#22120C';
    g.lineWidth = 10;
    g.strokeRect(36, 38, w - 72, 180);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w / 2, 38); g.lineTo(w / 2, 218);
    g.moveTo(36, 128); g.lineTo(w - 36, 128);
    g.stroke();
    g.strokeStyle = '#24140C';
    g.lineWidth = 8;
    g.strokeRect(36, 250, w - 72, 224);
    addFilmGrain(g, w, h, 24);
  });
}

function nightWindowTexture() {
  return canvasTexture(384, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0C0204');
    sky.addColorStop(1, '#1A0608');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(180,40,40,0.22)';
    g.beginPath();
    g.arc(w * 0.72, h * 0.3, 34, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(180,140,140,0.18)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 45; i++) {
      const x = (i * 29) % w;
      const y = (i * 47) % h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 6, y + 24);
      g.stroke();
    }
    g.strokeStyle = '#180E0C';
    g.lineWidth = 14;
    g.strokeRect(0, 0, w, h);
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(w / 2, 0); g.lineTo(w / 2, h);
    g.moveTo(0, h / 2); g.lineTo(w, h / 2);
    g.stroke();
  });
}

function doorSilhouetteTexture() {
  return canvasTexture(256, 512, (g, w, h) => {
    g.filter = 'blur(8px)';
    g.fillStyle = 'rgba(0,0,0,0.92)';
    g.save();
    g.translate(w / 2 + 10, 110);
    g.rotate(0.28);
    g.beginPath();
    g.ellipse(0, 0, 34, 44, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-38, -8, 76, 155);
    g.restore();
    g.beginPath();
    g.moveTo(w / 2 - 48, 166);
    g.quadraticCurveTo(w / 2 - 86, 250, w / 2 - 78, 500);
    g.lineTo(w / 2 + 78, 500);
    g.quadraticCurveTo(w / 2 + 86, 250, w / 2 + 48, 166);
    g.fill();
    g.filter = 'none';
  });
}

// 컴퓨터 폰트 전혀 없이! 손으로 떨며 붉은 붓칠로 직접 휘갈겨 쓴 공포 낙서 (HELP / RUN / GET OUT / BEHIND / NO EXIT)
const SCRAWL_STROKES = {
  H: [[[0.15, 0.08], [0.18, 0.92]], [[0.82, 0.06], [0.85, 0.94]], [[0.14, 0.5], [0.84, 0.46]]],
  E: [[[0.2, 0.1], [0.22, 0.9]], [[0.18, 0.12], [0.84, 0.09]], [[0.2, 0.49], [0.74, 0.48]], [[0.2, 0.9], [0.86, 0.88]]],
  L: [[[0.22, 0.08], [0.24, 0.9]], [[0.22, 0.88], [0.84, 0.86]]],
  P: [[[0.2, 0.08], [0.22, 0.94]], [[0.2, 0.1], [0.76, 0.12], [0.82, 0.34], [0.68, 0.52], [0.2, 0.52]]],
  R: [[[0.2, 0.08], [0.22, 0.94]], [[0.2, 0.1], [0.76, 0.12], [0.8, 0.34], [0.64, 0.5], [0.2, 0.5]], [[0.46, 0.5], [0.84, 0.93]]],
  U: [[[0.18, 0.1], [0.22, 0.78], [0.48, 0.92], [0.78, 0.78], [0.82, 0.1]]],
  N: [[[0.18, 0.92], [0.2, 0.08], [0.8, 0.9], [0.82, 0.08]]],
  G: [[[0.8, 0.16], [0.45, 0.08], [0.16, 0.34], [0.18, 0.76], [0.5, 0.92], [0.82, 0.76], [0.82, 0.52], [0.52, 0.52]]],
  T: [[[0.1, 0.12], [0.9, 0.1]], [[0.5, 0.12], [0.48, 0.92]]],
  O: [[[0.5, 0.08], [0.18, 0.28], [0.16, 0.74], [0.48, 0.92], [0.82, 0.74], [0.82, 0.28], [0.5, 0.08]]],
  B: [[[0.2, 0.08], [0.22, 0.92]], [[0.2, 0.1], [0.72, 0.14], [0.76, 0.34], [0.2, 0.48]], [[0.2, 0.48], [0.78, 0.56], [0.8, 0.8], [0.22, 0.92]]],
  I: [[[0.5, 0.08], [0.52, 0.92]]],
  D: [[[0.2, 0.08], [0.22, 0.92]], [[0.2, 0.1], [0.68, 0.18], [0.84, 0.5], [0.68, 0.82], [0.22, 0.92]]],
  X: [[[0.16, 0.1], [0.84, 0.92]], [[0.84, 0.1], [0.16, 0.92]]],
};

function handScrawlTexture(word, seed = 1) {
  return canvasTexture(640, 320, (g, w, h) => {
    const r = seeded(seed * 131 + 19);
    g.clearRect(0, 0, w, h);
    const chars = [...word];
    const cw = Math.min(92, (w - 80) / Math.max(1, chars.length));
    const startX = (w - cw * chars.length) / 2;

    // 거친 붉은 붓질 한 획 그리기 (떨림 + 두께 변화 + 번짐)
    const brushStroke = (pts, ox, oy, chW, chH) => {
      for (let pass = 0; pass < 3; pass++) {
        g.strokeStyle = pass === 0 ? 'rgba(132, 12, 10, 0.94)' : `rgba(${98 + pass * 16}, 8, 8, ${0.42 + r() * 0.25})`;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i + 1];
          const segs = 6;
          for (let s = 0; s < segs; s++) {
            const t0 = s / segs;
            const t1 = (s + 1) / segs;
            const ax = ox + (x0 + (x1 - x0) * t0) * chW + (r() - 0.5) * 5;
            const ay = oy + (y0 + (y1 - y0) * t0) * chH + (r() - 0.5) * 5;
            const bx = ox + (x0 + (x1 - x0) * t1) * chW + (r() - 0.5) * 5;
            const by = oy + (y0 + (y1 - y0) * t1) * chH + (r() - 0.5) * 5;
            g.lineWidth = (pass === 0 ? 10 : 6) + r() * 6;
            g.beginPath();
            g.moveTo(ax, ay);
            g.lineTo(bx, by);
            g.stroke();
          }
        }
      }
    };

    chars.forEach((ch, idx) => {
      const strokes = SCRAWL_STROKES[ch];
      if (!strokes) return;
      const ox = startX + idx * cw + (r() - 0.5) * 8;
      const oy = 34 + (r() - 0.5) * 20;
      const chW = cw * (0.78 + r() * 0.16);
      const chH = 115 + r() * 28;
      strokes.forEach((st) => {
        brushStroke(st, ox, oy, chW, chH);
        // 획 끝이나 중간에서 자연스럽게 흘러내리는 붉은 물줄기
        if (r() < 0.72) {
          const pt = st[Math.floor(r() * st.length)];
          const dx = ox + pt[0] * chW + (r() - 0.5) * 8;
          const dy = oy + pt[1] * chH;
          const len = 40 + r() * 115;
          const lw = 2.2 + r() * 4.2;
          g.strokeStyle = 'rgba(122, 10, 8, 0.88)';
          g.lineWidth = lw;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(dx, dy);
          g.bezierCurveTo(dx + (r() - 0.5) * 6, dy + len * 0.4, dx + (r() - 0.5) * 7, dy + len * 0.8, dx + (r() - 0.5) * 4, dy + len);
          g.stroke();
          g.fillStyle = 'rgba(110, 8, 6, 0.94)';
          g.beginPath();
          g.ellipse(dx, dy + len + lw * 0.3, lw * 0.75, lw * 1.1, 0, 0, Math.PI * 2);
          g.fill();
        }
      });
    });

    // 미세하게 튄 붉은 방울
    for (let i = 0; i < 40; i++) {
      const sx = startX - 20 + r() * (cw * chars.length + 40);
      const sy = 30 + r() * 210;
      const sr = 1.2 + r() * 3.0;
      g.fillStyle = `rgba(126, 10, 8, ${0.4 + r() * 0.45})`;
      g.beginPath();
      g.ellipse(sx, sy, sr, sr * (1 + r() * 0.7), r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function scratchDecalTexture(seed) {
  return canvasTexture(360, 240, (g, w, h) => {
    const r = seeded(seed + 80);
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = 'rgba(8,4,4,0.82)';
      g.lineWidth = 4 + r() * 3.5;
      const x0 = 68 + i * 48;
      g.beginPath();
      g.moveTo(x0, 22 + r() * 20);
      g.quadraticCurveTo(x0 + (r() - 0.5) * 28, h / 2, x0 - 14 + r() * 26, h - 18 - r() * 20);
      g.stroke();
      g.strokeStyle = 'rgba(180,150,140,0.2)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x0 + 3, 22 + r() * 20);
      g.quadraticCurveTo(x0 + 3 + (r() - 0.5) * 28, h / 2, x0 - 11 + r() * 26, h - 18 - r() * 20);
      g.stroke();
    }
  });
}

function fallbackPortraitTexture() {
  return canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#1A1414';
    g.fillRect(0, 0, w, h);
  });
}

function fallbackGhostTexture() {
  return canvasTexture(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(10,8,8,0.85)';
    g.fillRect(20, 16, 24, 100);
  });
}

function fallbackFaceTexture() {
  return canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
  });
}
