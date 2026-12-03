// 난이도 중 — 밤의 구관 교사 (공포 · 붉은 그림자 복도 분위기 · 손전등 · 방 5개 · 퍼즐 8개)
// 교무실(시작) · 1학년 교실 · 중앙 복도 · 방송실 · 숙직실, 출구는 중앙 복도 북쪽 현관 출구예요.
//
// 퍼즐 순서와 정답:
//  1. 교무실: 책상 위 황동 열쇠 줍기 + 방송 점검표(1번 회로를 먼저 켬) + 기념패(1997. 05. 12) + 야간 자율학습 안내(4반)
//  2. 1학년 교실 문: 황동 열쇠로 열기
//  3. 중앙 복도 문(0512): 1학년 교실 칠판 메모("구관 개교 월·일 네 자리") + 교무실 기념패(05.12) → 복도 키패드 또는 문에 0512
//  4. 1학년 교실 사물함(483): 사물함 안내("학급 · 사물함 · 분단 순") + 교무실 안내판(4반) + 복도 공지(8번) + 1학년 교실 자리표(3번 분단) → 방송실 열쇠
//  5. 방송실 문: 방송실 열쇠로 열기
//  6. 방송실 배전반(1 → 3 → 2): 교무실 점검표(1번 먼저) + 방송실 메모(1번 다음 3번) + 복도 공지(2번 마지막) → 보조등 점등 & 벽면 표식(19) 드러남
//  7. 숙직실 문(1994): 방송실 벽면 표식(앞자리 19) + 1학년 교실 시력 측정표(94) → 숙직실 키패드 또는 문에 1994
//  8. 숙직실 호출 벨(3 → 1 → 4 → 2): 야간 순찰 일지 순서대로 호출 벨 누르기 → 철제 금고 열림 → 현관 카드키 → 중앙 복도 북쪽 현관 출구 단말기
import { canvasTexture, mat, box, cylinder, tween, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.0;
const X0 = -6, X1 = 9, Z0 = -6, Z1 = 6;

const ROOMS = [
  { name: '교무실', x0: -6, x1: 0, z0: 0, z1: 6 },
  { name: '1학년 교실', x0: -6, x1: 0, z0: -6, z1: 0 },
  { name: '중앙 복도', x0: 0, x1: 3, z0: -6, z1: 6 },
  { name: '방송실', x0: 3, x1: 9, z0: 0, z1: 6 },
  { name: '숙직실', x0: 3, x1: 9, z0: -6, z1: 0 },
];

export default {
  id: 'school-nightmare',
  level: '중',
  name: '밤의 구관 교사',
  desc: '공포 · 붉은 어둠 · 손전등 · 방 5개 · 퍼즐 8개 · 30~40분',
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
    classKey: false,
    corridor: false,
    locker: false,
    radioKey: false,
    power: false,
    duty: false,
    bell: false,
    gateKey: false,
    exit: false,
    scareHall: false,
    scareRadio: false,
  };
  let blackout = 0;
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  // 공포 배경음 레이어 (공용 audio.js를 건드리지 않고 테마 내부에서 절차적으로 생성해요)
  const horrorAudio = createHorrorAudio();

  // ---------- 그림자 복도 스타일 짙은 검붉은 어둠 & 안개 ----------
  scene.background = new THREE.Color('#090102');
  scene.fog = new THREE.FogExp2(0x160204, 0.11);

  scene.add(new THREE.HemisphereLight(0x6e1418, 0x0d0203, 0.18));

  // 따뜻한 호박색 손전등(그림자 1개) — 붉은 어둠을 가르는 등불 느낌이에요
  const torch = new THREE.SpotLight(0xffc478, 48, 18, 0.46, 0.56, 2);
  torch.position.set(0.12, -0.12, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(512, 512);
  torch.shadow.bias = -0.002;
  const torchTarget = new THREE.Object3D();
  torchTarget.position.set(0, -0.1, -4);
  camera.add(torch, torchTarget);
  torch.target = torchTarget;

  // 방마다 붉게 깜빡이는 천장등 (그림자 복도 스타일 붉은 비상등/저주받은 불빛)
  const lamps = [];
  function addRedLamp(x, z, base = 3.2, alongZ = false, tint = 0xe01c22) {
    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#4A1818',
      emissive: new THREE.Color(tint),
      emissiveIntensity: base > 0 ? 1.1 : 0,
    });
    const tube = box(scene, alongZ ? 0.14 : 1.0, 0.05, alongZ ? 1.0 : 0.14, tubeMat, x, H - 0.04, z, false);
    const l = new THREE.PointLight(tint, base, 9.5, 2);
    l.position.set(x, H - 0.25, z);
    scene.add(l);
    const L = { tube, l, base, flick: 0 };
    lamps.push(L);
    return L;
  }
  addRedLamp(-3.0, 3.0, 3.2, false, 0xd8221e);      // 교무실
  addRedLamp(-3.0, -3.0, 2.8, false, 0xc8161a);     // 1학년 교실
  addRedLamp(1.5, 2.5, 3.6, true, 0xe8141c);        // 중앙 복도 남쪽
  addRedLamp(1.5, -3.2, 4.4, true, 0xf01820);       // 중앙 복도 북쪽(출구 앞 강한 붉은 빛)
  const lampRadio = addRedLamp(6.0, 3.0, 0.0, false, 0xff5a48); // 방송실 (배전반을 풀면 켜져요)
  addRedLamp(6.0, -3.0, 3.0, false, 0xd82c20);      // 숙직실

  // ---------- 낡고 어두운 구관 목재·벽지 텍스처 ----------
  const floorTex = darkSchoolFloorTexture();
  const ceilTex = darkCeilingTexture();
  const wallMat = (len) => mat(0xffffff, { map: darkSchoolWallTexture(Math.max(1, len / 2.4)), roughness: 0.92 });
  const woodMat = mat(0xffffff, { map: darkWoodTexture(), roughness: 0.8 });
  const metalMat = mat('#3A3E42', { metalness: 0.55, roughness: 0.5 });
  const darkMat = mat('#161416', { metalness: 0.65, roughness: 0.45 });
  const doorTex = darkSchoolDoorTexture();
  const doorMat = mat(0xffffff, { map: doorTex, roughness: 0.75 });

  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: floorTex, roughness: 0.82 }));
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: ceilTex, roughness: 0.95 }), H, true);

  // ---------- 외벽 & 내벽 ----------
  B.wall('x', Z1, X0, X1, wallMat);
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

  // 방 명패
  B.sign('1학년 교실', -3, 2.38, 0.08, '+z', 0.72, 0.18, { bg: '#C8BEB0', color: '#1A1210' });
  B.sign('교무실', -3, 2.38, -0.08, '-z', 0.6, 0.18, { bg: '#C8BEB0', color: '#1A1210' });
  B.sign('중앙 복도', -0.08, 2.38, 3, '-x', 0.68, 0.18, { bg: '#C8BEB0', color: '#1A1210' });
  B.sign('교무실', 0.08, 2.38, 3, '+x', 0.6, 0.18, { bg: '#C8BEB0', color: '#1A1210' });
  B.sign('방송실', 2.92, 2.38, 3, '-x', 0.6, 0.18, { bg: '#C8BEB0', color: '#1A1210' });
  B.sign('숙직실', 2.92, 2.38, -3, '-x', 0.6, 0.18, { bg: '#C8BEB0', color: '#1A1210' });

  // 밤창문 장식
  const winTex = nightWindowTexture();
  B.plate(winTex, 1.8, 1.3, -3.0, 1.65, 5.93, '-z', darkMat);
  B.plate(winTex, 1.8, 1.3, 6.0, 1.65, 5.93, '-z', darkMat);

  // ---------- AI 생성 공포 이미지 기반 귀신·클로즈업·복도 가면 ----------
  // 1) 구관 교복 귀신 전신 빌보드 (assets/school-nightmare/ghost.jpg, 불러오기 전에는 폴백 사용)
  const ghostMat = new THREE.MeshStandardMaterial({
    map: fallbackGhostTexture(),
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    roughness: 0.9,
    emissive: new THREE.Color('#D8A8A8'),
    emissiveMap: fallbackGhostTexture(),
    emissiveIntensity: 0.28,
  });
  const ghostGeo = new THREE.PlaneGeometry(1.15, 1.92);
  ghostGeo.translate(0, 0.96, 0);
  const ghost = new THREE.Mesh(ghostGeo, ghostMat);
  ghost.visible = false;
  ghost.name = 'ghost';
  scene.add(ghost);

  loadImage('assets/school-nightmare/ghost.jpg', (img) => {
    const tex = chromaKeyBlackTexture(img, 512, 768);
    ghostMat.map = tex;
    ghostMat.emissiveMap = tex;
    ghostMat.needsUpdate = true;
  });

  function showGhost(x, z, ms = 850, snd = 'bang') {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    ghost.position.set(x, 0, z);
    const p = ctx.player();
    ghost.rotation.y = Math.atan2(p.x - x, p.z - z);
    ghost.visible = true;
    if (snd) sound.play(snd);
    later(ms, () => {
      ghost.visible = false;
    });
  }

  // 2) 클라이맥스 화면 가득 클로즈업 얼굴 + 복도 끝 그림자 복도 스타일 공포 얼굴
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
  camera.add(closeFace);

  // 중앙 복도 끝(현관 출구 위쪽)에 어둠 속에서 내려다보는 붉은 공포 얼굴
  const hallMaskMat = new THREE.MeshStandardMaterial({
    map: fallbackFaceTexture(),
    transparent: true,
    alphaTest: 0.12,
    roughness: 0.7,
    emissive: new THREE.Color('#A81818'),
    emissiveMap: fallbackFaceTexture(),
    emissiveIntensity: 0.75,
  });
  const hallMask = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), hallMaskMat);
  hallMask.position.set(1.5, 2.02, -5.8);
  hallMask.visible = ctx.scare;
  hallMask.raycast = () => {};
  scene.add(hallMask);

  loadImage('assets/school-nightmare/face.jpg', (img) => {
    const fullTex = photoTexture(img, 512, 512);
    faceMat.map = fullTex;
    faceMat.needsUpdate = true;
    const maskTex = chromaKeyBlackTexture(img, 512, 512, 30);
    hallMaskMat.map = maskTex;
    hallMaskMat.emissiveMap = maskTex;
    hallMaskMat.needsUpdate = true;
  });

  function climaxScare() {
    if (!ctx.scare) {
      sound.play('whisper');
      ctx.ui.toast('등 뒤에서 차가운 숨결이 스쳐 지나갔어요…');
      return;
    }
    blackout = 1.25;
    sound.play('whisper');
    later(1250, () => {
      closeFace.visible = true;
      sound.play('sting');
      sound.play('bang');
      later(550, () => {
        closeFace.visible = false;
      });
    });
  }

  // ---------- 공포 데칼 (피 없이 손톱 긁힌 자국·목탄 경고 문구) ----------
  const addDecal = (tex, w, hgt, x, y, z, face, rot = 0, parent = scene) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, hgt),
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        roughness: 0.9,
      })
    );
    m.position.set(x, y, z);
    m.rotation.y = B.FACE[face];
    m.rotation.z = rot;
    m.raycast = () => {};
    parent.add(m);
    return m;
  };

  // 벽에 거칠게 휘갈겨 쓴 경고 문구
  addDecal(warningTextTexture('아직 종이 안 쳤어'), 1.65, 0.45, -4.55, 2.1, 0.075, '+z', -0.04);
  addDecal(warningTextTexture('뒤돌아보지 마'), 1.5, 0.48, -1.2, 2.1, -0.075, '-z', 0.05);
  addDecal(warningTextTexture('복도 끝에 누가 서 있어'), 1.85, 0.48, 0.075, 2.08, -3.4, '+x', -0.03);
  addDecal(warningTextTexture('불이 꺼지면 움직이지 마'), 1.85, 0.45, 2.925, 2.05, 0.4, '-x', 0.04);
  addDecal(warningTextTexture('그 애 목소리가 들려'), 1.65, 0.46, 4.4, 2.1, 5.925, '-z', -0.05);
  addDecal(warningTextTexture('나가고 싶어'), 1.25, 0.42, 1.5, 1.52, -5.85, '+z', 0.03);

  // 벽을 깊게 긁은 손톱 자국들
  addDecal(scratchDecalTexture(11), 0.95, 0.72, -5.925, 1.35, -4.4, '+x', 0.05);
  addDecal(scratchDecalTexture(15), 0.85, 0.65, -0.075, 1.38, 1.2, '-x', -0.08);
  addDecal(scratchDecalTexture(19), 0.9, 0.68, 0.075, 1.32, -3.6, '+x', 0.1);
  addDecal(scratchDecalTexture(22), 0.95, 0.7, 8.925, 1.25, -2.0, '-x', -0.08);

  // ---------- 문 & 키패드 ----------
  const doorClass = B.door({
    axis: 'x',
    at: -3,
    fixed: 0,
    h: 2.2,
    material: doorMat,
    opensTo: '-z',
    lock: { key: 'classKey', lockedText: '열쇠로 잠겨 있어요.' },
  });
  doorClass.hinge.name = 'doorClass';

  let portraitNormal = fallbackPortraitTexture();
  let portraitCursed = fallbackPortraitTexture();

  const cursePortrait = () => {
    if (ctx.scare) {
      founderPortrait.material.map = portraitCursed;
      founderPortrait.material.needsUpdate = true;
    }
  };

  const unlockCorridor = () => {
    s.corridor = true;
    padHallLed.material.color.set('#3FBF6F');
    sound.play('unlock');
    ctx.ui.toast('철컥— 중앙 복도 문 잠금이 풀렸어요.');
    doorHall.open();
    cursePortrait();
  };

  const openHallKeypad = () => {
    ctx.ui.keypad({
      title: '구관 복도 출입 번호',
      length: 4,
      check: (code) => code === '0512',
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
    lock: { code: ['0512'], title: '구관 복도 출입 번호' },
    onOpen: () => {
      if (!s.corridor) {
        s.corridor = true;
        padHallLed.material.color.set('#3FBF6F');
        cursePortrait();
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

  // 방송실 문 간유리 너머 그림자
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

  const unlockDuty = () => {
    s.duty = true;
    padDutyLed.material.color.set('#3FBF6F');
    sound.play('unlock');
    ctx.ui.toast('숙직실 문 잠금이 풀렸어요.');
    doorDuty.open();
    later(650, () => showGhost(7.3, -3.1, 820, 'bang'));
  };

  const openDutyKeypad = () => {
    ctx.ui.keypad({
      title: '숙직실 출입 번호',
      length: 4,
      check: (code) => code === '1994',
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
    lock: { code: ['1994'], title: '숙직실 출입 번호' },
    onOpen: () => {
      if (!s.duty) {
        s.duty = true;
        padDutyLed.material.color.set('#3FBF6F');
        later(650, () => showGhost(7.3, -3.1, 820, 'bang'));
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
  makeChair(-4.2, 1.65, 0);
  box(scene, 0.45, 2.1, 1.8, woodMat, -5.7, 1.05, 1.2);
  ctx.collider(-5.94, -5.45, 0.3, 2.1);

  const classKey = keyMesh('#D4AF37', 0.95);
  classKey.position.set(-4.5, 0.85, 2.45);
  classKey.name = 'classKey';
  scene.add(classKey);
  B.item(classKey, {
    id: 'classKey',
    name: '황동 열쇠',
    icon: '🔑',
    onTake: () => {
      s.classKey = true;
    },
  });

  const noteFaculty = paperMesh('방송 점검표', -3.6, 0.835, 2.5, -Math.PI / 2, '#E4DCC8', 0.28, 0.2);
  noteFaculty.name = 'noteFaculty';
  scene.add(noteFaculty);
  B.readable(
    noteFaculty,
    '점검표 읽기',
    '[교내 방송 설비 점검표]\n\n1번 회로는 야간 안내 송출을 위해\n가장 먼저 켜 두어야 해요.\n\n나머지 회로 순서는 복도 공지와\n방송실 메모를 확인해 주세요.'
  );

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
  B.look(plaque, '기념패 보기', '구관 교사가 지어진 날짜가 새겨져 있어요.');

  const classNo = B.plate(
    canvasTexture(384, 256, (g, w, h) => {
      g.fillStyle = '#D2CCC0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2B221E';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#181412';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('야간 자율학습 안내', w / 2, 88);
      g.font = "bold 40px 'Gowun Dodum', sans-serif";
      g.fillText('대상 학급 : 4반', w / 2, 168);
      addFilmGrain(g, w, h, 18);
    }),
    0.9,
    0.58,
    -1.2,
    1.72,
    5.92,
    '-z',
    darkMat
  );
  classNo.name = 'classNo';
  B.look(classNo, '안내판 보기', '야간 자율학습 대상 학급이 적혀 있어요.');

  // 진짜 AI 생성 흑백 영정/교장 사진 (assets/school-nightmare/portrait.jpg)
  const founderPortrait = B.plate(portraitNormal, 0.56, 0.74, -1.2, 1.72, 0.08, '+z', mat('#140E0C'));
  founderPortrait.name = 'founderPortrait';
  B.look(founderPortrait, '초상화 보기', () =>
    s.corridor && ctx.scare
      ? '방금 전과 달라요… 두 눈이 텅 빈 검은 구멍으로 변해 이쪽을 노려보고 있어요.'
      : '오래된 초대 교장의 흑백 사진이에요. 눈빛이 묘하게 이쪽을 따라오는 것 같아요.'
  );
  loadImage('assets/school-nightmare/portrait.jpg', (img) => {
    portraitNormal = photoPortraitTexture(img, false);
    portraitCursed = photoPortraitTexture(img, true);
    founderPortrait.material.map = s.corridor && ctx.scare ? portraitCursed : portraitNormal;
    founderPortrait.material.needsUpdate = true;
  });

  // ====================== 2. 1학년 교실 (x -6~0, z -6~0) ======================
  const board = B.plate(
    canvasTexture(720, 340, (g, w, h) => {
      g.fillStyle = '#14241C';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(210,215,205,${0.03 + (i % 4) * 0.015})`;
        g.fillRect(30 + (i * 39) % (w - 120), 25 + (i * 53) % (h - 70), 90, 26);
      }
      g.fillStyle = '#E2E4DC';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('출입 비밀번호 안내 메모', w / 2, 84);
      g.fillText('구관 개교 월·일 네 자리로 설정해 둠', w / 2, 154);
      g.fillStyle = '#B8C0B6';
      g.font = "26px 'Gowun Dodum', sans-serif";
      g.fillText('(교무실 벽면 기념패 확인)', w / 2, 224);
      g.fillStyle = 'rgba(220,210,200,0.45)';
      g.font = "22px 'Gowun Dodum', sans-serif";
      g.fillText('나가지 마…', 110, 305);
      addFilmGrain(g, w, h, 18);
    }),
    2.1,
    1.0,
    -3.2,
    1.62,
    -5.92,
    '+z',
    woodMat
  );
  board.name = 'board';
  B.look(board, '칠판 보기', '칠판에 출입 번호 안내가 분필로 적혀 있어요.');
  box(scene, 2.14, 0.05, 0.1, woodMat, -3.2, 1.09, -5.88);

  makeDesk(-4.6, -3.4, 0.85, 0.76, 0.56);
  makeChair(-4.6, -2.85, 0.18);
  makeDesk(-2.4, -3.4, 0.85, 0.76, 0.56);
  const fallenChair = makeChair(-2.3, -2.55, -0.4);
  fallenChair.rotation.x = Math.PI / 2 - 0.15;
  fallenChair.position.y = 0.24;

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
  B.look(seatSign, '자리표 보기', '분단 좌석 배정표가 붙어 있어요.');

  const eyeChart = B.plate(
    canvasTexture(320, 512, (g, w, h) => {
      g.fillStyle = '#DFDCD0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2B2624';
      g.lineWidth = 6;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#141212';
      g.font = "bold 34px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('시력 측정표', w / 2, 74);
      g.font = 'bold 72px sans-serif';
      g.fillText('C  E', w / 2, 168);
      g.font = 'bold 48px sans-serif';
      g.fillText('3  8  5', w / 2, 240);
      g.font = 'bold 30px sans-serif';
      g.fillText('E  C  U  M', w / 2, 305);
      g.fillStyle = '#2A2624';
      g.fillRect(40, 345, w - 80, 3);
      g.font = "bold 32px 'Gowun Dodum', sans-serif";
      g.fillText('기준 판독 번호', w / 2, 404);
      g.font = 'bold 54px Georgia, serif';
      g.fillText('94', w / 2, 468);
      addFilmGrain(g, w, h, 18);
    }),
    0.66,
    1.04,
    -5.92,
    1.62,
    -1.8,
    '+x'
  );
  eyeChart.name = 'eyeChart';
  B.look(eyeChart, '시력표 보기', '벽에 오래된 시력 측정표가 붙어 있어요.');

  // 진짜 AI 생성 저주받은 학급 단체사진 (assets/school-nightmare/class-photo.jpg)
  let classPhotoNormal = fallbackPortraitTexture();
  let classPhotoCursed = fallbackPortraitTexture();
  const classPhoto = B.plate(classPhotoNormal, 0.94, 0.7, -0.08, 1.68, -3.2, '-x', mat('#140E0C'));
  classPhoto.name = 'classPhoto';
  B.look(classPhoto, '단체 사진 보기', () =>
    s.locker && ctx.scare
      ? '사진 전체가 검붉게 변해 있고, 가운데 학생이 다가오는 것 같은 기분이 들어요…'
      : '빛바랜 학급 단체 사진이에요. 가운데 학생 얼굴만 검게 긁혀 지워져 있어요.'
  );
  loadImage('assets/school-nightmare/class-photo.jpg', (img) => {
    classPhotoNormal = photoClassTexture(img, false);
    classPhotoCursed = photoClassTexture(img, true);
    classPhoto.material.map = s.locker && ctx.scare ? classPhotoCursed : classPhotoNormal;
    classPhoto.material.needsUpdate = true;
  });

  // 철제 사물함 (내부에 방송실 열쇠)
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
    lock: { code: ['483'], title: '사물함 자물쇠' },
    prompt: '사물함 열기',
    onOpen: () => {
      s.locker = true;
      ctx.ui.toast('덜컥— 사물함 문이 열렸어요.');
      if (ctx.scare) {
        classPhoto.material.map = classPhotoCursed;
        classPhoto.material.needsUpdate = true;
      }
    },
  });
  lockerCab.door.name = 'lockerDoor';
  const lockerNote = labelPlane('잠금 순서\n학급·사물함·분단', 0.44, 0.18, {
    bg: '#DDD5BE',
    color: '#1A1614',
    size: 46,
    weight: 'bold',
  });
  lockerNote.position.set(0.36, 1.38, 0.03);
  lockerCab.door.add(lockerNote);

  const radioKey = keyMesh('#8CB4CC', 0.95);
  radioKey.position.set(0, 0.93, 0.02);
  radioKey.name = 'radioKey';
  lockerCab.inside.add(radioKey);
  B.item(radioKey, {
    id: 'radioKey',
    name: '방송실 열쇠',
    icon: '🗝️',
    when: () => lockerCab.isOpen,
    onTake: () => {
      s.radioKey = true;
      if (ctx.scare) {
        blackout = 0.65;
        later(650, () => showGhost(-3.3, -3.8, 820, 'bang'));
      } else {
        sound.play('creak');
      }
    },
  });

  // ====================== 3. 중앙 복도 (x 0~3, z -6~6) ======================
  const hallNotice = B.plate(
    canvasTexture(512, 384, (g, w, h) => {
      g.fillStyle = '#261E1C';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5A3A28';
      g.lineWidth = 14;
      g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#E8DFD6';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[복도 사물함·회로 공지]', w / 2, 74);
      g.fillText('지정 사물함 번호 : 8번', w / 2, 148);
      g.fillStyle = '#D6C8BE';
      g.fillText('2번 회로는 가장 마지막에', w / 2, 232);
      g.fillText('조작하도록 주의하세요.', w / 2, 286);
      addFilmGrain(g, w, h, 18);
    }),
    1.22,
    0.88,
    0.08,
    1.62,
    -1.2,
    '+x'
  );
  hallNotice.name = 'hallNotice';
  B.look(hallNotice, '복도 공지 보기', '사물함 번호와 회로 조작 주의사항이 적혀 있어요.');

  box(scene, 0.95, 1.75, 0.45, metalMat, 1.5, 0.875, 5.45);
  ctx.collider(1.02, 1.98, 5.2, 5.7);

  // 북쪽 현관 출구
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
    new THREE.MeshBasicMaterial({ color: '#D02820' })
  );
  gateLed.position.set(0, 0.09, 0.038);
  gateReader.add(gateLed);
  ctx.interact(gateReader, {
    prompt: () => (s.exit ? null : '카드 단말기 확인'),
    use: () => {
      if (!ctx.inv.has('gateKey')) {
        sound.play('wrong');
        ctx.ui.toast('빨간 불이 깜빡여요. 현관 카드키가 필요해요.');
        return;
      }
      s.exit = true;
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

  const radioNote = B.plate(
    canvasTexture(440, 260, (g, w, h) => {
      g.fillStyle = '#CFC8BE';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1E1616';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('불이 꺼져서 아무것도 안 보여요…', w / 2, 68);
      g.fillText('1번 다음에는 3번 회로를', w / 2, 134);
      g.fillText('바로 켜 주셔야 해요.', w / 2, 192);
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
  B.look(radioNote, '방송실 메모 보기', '벽에 급하게 적어 둔 메모가 붙어 있어요.');

  const breakerPanel = new THREE.Group();
  breakerPanel.position.set(5.8, 1.42, 0.08);
  breakerPanel.name = 'breakerPanel';
  scene.add(breakerPanel);
  box(breakerPanel, 0.96, 0.46, 0.08, metalMat, 0, 0, 0, false);
  const brTitle = labelPlane('⚡ 방송실 배전반', 0.48, 0.1, {
    bg: '#D8B638',
    color: '#181818',
    size: 56,
    weight: 'bold',
  });
  brTitle.position.set(0, 0.16, 0.045);
  breakerPanel.add(brTitle);

  const breakerButtons = ['1', '2', '3'].map((num, i) => {
    const bgp = new THREE.Group();
    bgp.position.set(-0.26 + i * 0.26, -0.05, 0.05);
    bgp.name = 'breaker' + num;
    breakerPanel.add(bgp);
    const btnMesh = box(bgp, 0.14, 0.14, 0.05, mat('#2C282A', { metalness: 0.5 }), 0, 0, 0, false);
    const lab = labelPlane(num + '번', 0.13, 0.09, { bg: '#E6DDD0', color: '#181414', size: 76, weight: 'bold' });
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
    answer: ['1', '3', '2'],
    onSolve: () => {
      s.power = true;
      lampRadio.base = 5.4;
      lampRadio.l.intensity = 5.4;
      lampRadio.tube.material.emissiveIntensity = 1.2;
      hiddenPlate.visible = true;
      sound.play('zap');
      sound.play('unlock');
      ctx.ui.toast('지직— 붉은 비상등이 켜지며 벽면 표식이 드러났어요.');
      later(450, () => showGhost(7.6, 2.2, 820, 'sting'));
    },
  });

  const hiddenPlate = B.plate(
    canvasTexture(400, 220, (g, w, h) => {
      g.fillStyle = '#DBD2C8';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6E1E1E';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#381010';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[조명 반사 표식]', w / 2, 74);
      g.font = "bold 36px 'Gowun Dodum', sans-serif";
      g.fillText('숙직실 앞자리 : 19', w / 2, 152);
      addFilmGrain(g, w, h, 14);
    }),
    0.94,
    0.52,
    6.0,
    1.72,
    5.92,
    '-z'
  );
  hiddenPlate.name = 'hiddenPlate';
  hiddenPlate.visible = false;
  B.look(hiddenPlate, '벽면 표식 보기', '붉은 조명에 반사되어 숫자가 뚜렷하게 보여요.');

  // ====================== 5. 숙직실 (x 3~9, z -6~0) ======================
  makeDesk(5.8, -4.4, 1.7, 0.78, 0.85);
  box(scene, 1.0, 0.45, 2.0, woodMat, 8.2, 0.225, -1.6);
  box(scene, 0.94, 0.14, 1.92, mat('#7A7066'), 8.2, 0.52, -1.6);
  box(scene, 0.55, 0.1, 0.34, mat('#B8AFA2'), 8.2, 0.62, -0.9);
  ctx.collider(7.68, 8.75, -2.65, -0.58);

  const noteDuty = paperMesh('야간 순찰 일지', 5.7, 0.795, -4.4, -Math.PI / 2, '#E4DCC8', 0.28, 0.2);
  noteDuty.name = 'noteDuty';
  scene.add(noteDuty);
  B.readable(
    noteDuty,
    '순찰 일지 읽기',
    '[숙직실 야간 순찰 일지]\n\n철제 금고를 열기 전에\n호출 벨을 아래 순서대로 눌러 확인해요.\n\n1단계 : 3번 벨\n2단계 : 1번 벨\n3단계 : 4번 벨\n4단계 : 2번 벨'
  );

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
    answer: ['3', '1', '4', '2'],
    onSolve: () => {
      s.bell = true;
      sound.play('chime');
      ctx.ui.toast('딩동— 철제 금고 잠금이 풀렸어요.');
      dutySafe.open();
    },
  });

  ctx.setGoal('붉은 어둠이 깔린 구관 교사에 갇혔어요. 현관으로 빠져나가요.');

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

  let flickT = 3.2;
  let shadowShown = false;

  return {
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);

      const torchK = blackout > 0 ? 0 : 1;
      torch.intensity = 48 * torchK * nearSmooth;

      // 귀신은 항상 플레이어를 바라보며 미세하게 떨려요
      if (ghost.visible) {
        ghost.rotation.y = Math.atan2(camera.position.x - ghost.position.x, camera.position.z - ghost.position.z);
        ghost.rotation.z = Math.sin(performance.now() / 500) * 0.02;
      }

      // 복도 끝 붉은 공포 얼굴이 미세하게 숨 쉬듯 흔들려요
      if (hallMask.visible) {
        hallMask.position.y = 2.02 + Math.sin(performance.now() / 900) * 0.03;
      }

      // 붉은 천장등 깜빡임 + 맥동
      const pulse = 0.88 + Math.sin(performance.now() / 750) * 0.12;
      flickT -= dt;
      if (flickT <= 0) {
        flickT = 3.8 + Math.random() * 5.5;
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
        if (L.flick > 0) v = Math.random() < 0.45 ? 0.12 : 1.25;
        if (blackout > 0) v = 0;
        L.l.intensity = L.base * v;
        L.tube.material.emissiveIntensity = L.base > 0 ? 1.1 * v : 0;
      });

      const p = ctx.player();
      if (p) {
        // 중앙 복도 진입 시 저편 붉은 어둠 속에 교복 귀신 출현 + 방송실 문 간유리 그림자
        if (!s.scareHall && p.x > 0.35 && p.x < 2.65 && p.z > 0.8 && p.z < 4.6) {
          s.scareHall = true;
          showGhost(1.5, -2.5, 900, 'creak');
          if (!shadowShown && ctx.scare && !doorRadio.isOpen) {
            shadowShown = true;
            let t = 0;
            ctx.anim((d) => {
              t += d;
              shadowMat.opacity = t < 0.7 ? (t / 0.7) * 0.85 : t < 2.2 ? 0.85 : Math.max(0, 0.85 - ((t - 2.2) / 0.6) * 0.85);
              radioDoorShadow.position.x = 0.5 + Math.min(t, 2.2) * 0.04;
              return t > 2.8;
            });
          }
        }
        // 어두운 방송실 진입 시 속삭임 + 귀신
        if (!s.scareRadio && p.x > 3.45 && p.z > 0.6 && p.z < 5.4) {
          s.scareRadio = true;
          sound.play('whisper');
          later(350, () => showGhost(6.8, 2.4, 720, 'creak'));
        }
      }
    },
    hint() {
      if (!s.classKey) return '교무실 책상 위에서 황동 열쇠와 방송 점검표를 살펴보세요.';
      if (!s.corridor) return '1학년 교실 칠판 메모를 보고 교무실 벽면 기념패 날짜로 복도 출입 번호를 맞춰 보세요.';
      if (!s.locker) return '교무실 안내판, 복도 공지, 1학년 교실 자리표 숫자를 사물함 안내 순서대로 눌러 보세요.';
      if (!s.radioKey) return '열린 사물함 안에서 방송실 열쇠를 챙겨 보세요.';
      if (!s.power) return '교무실 점검표, 복도 공지, 방송실 메모를 합쳐 배전반 회로 세 개를 순서대로 눌러 보세요.';
      if (!s.duty) return '방송실 벽에 새로 드러난 숫자와 1학년 교실 시력 측정표 번호를 합쳐 숙직실 번호판에 입력해 보세요.';
      if (!s.bell) return '숙직실 책상 위 순찰 일지 순서대로 벽면 호출 벨을 눌러 보세요.';
      if (!s.gateKey) return '열린 철제 금고 안에서 현관 카드키를 챙겨 보세요.';
      return '중앙 복도 북쪽 현관 출구 옆 카드 단말기에 카드키를 대 보세요.';
    },
    dispose() {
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
// 이미지 불러오기 & 캔버스 후처리 (크로마키 투명화 + 저주받은 영정사진 변형)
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

// 순수 검은 배경(#000)을 부드럽게 투명 처리해서 3D 공간에 자연스럽게 세워요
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

// 교장 영정 사진: cursed면 두 눈이 텅 빈 검은 구멍이 되고 검은 눈물이 흘러요
function photoPortraitTexture(img, cursed) {
  return canvasTexture(512, 686, (g, w, h) => {
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = cursed ? 'rgba(135,105,105,1)' : 'rgba(205,190,170,1)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    if (cursed) {
      // 눈 위치(좌·우)에 텅 빈 검은 구멍과 흘러내리는 검은 눈물
      [[216, 244], [302, 244]].forEach(([x, y]) => {
        const e = g.createRadialGradient(x, y, 2, x, y, 30);
        e.addColorStop(0, 'rgba(0,0,0,1)');
        e.addColorStop(0.55, 'rgba(0,0,0,0.96)');
        e.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = e;
        g.beginPath();
        g.ellipse(x, y, 30, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(6,4,4,0.92)';
        g.lineCap = 'round';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(x - 2, y + 14);
        g.bezierCurveTo(x - 5, y + 60, x + 4, y + 115, x - 3, y + 175);
        g.stroke();
      });
      // 벌어진 검은 입
      const m = g.createRadialGradient(258, 344, 2, 258, 344, 34);
      m.addColorStop(0, 'rgba(0,0,0,1)');
      m.addColorStop(0.7, 'rgba(0,0,0,0.9)');
      m.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = m;
      g.beginPath();
      g.ellipse(258, 344, 20, 30, 0, 0, Math.PI * 2);
      g.fill();
      addVignette(g, w, h, 0.82);
    } else {
      addVignette(g, w, h, 0.55);
    }
    addFilmGrain(g, w, h, 18);
  });
}

function photoClassTexture(img, cursed) {
  return canvasTexture(640, 480, (g, w, h) => {
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = cursed ? 'rgba(130,65,65,1)' : 'rgba(200,188,172,1)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    addVignette(g, w, h, cursed ? 0.85 : 0.52);
    addFilmGrain(g, w, h, cursed ? 28 : 16);
  });
}

// =====================================================================
// 절차적 공포 배경음 (공용 audio.js 수정 없이 테마 내부에서 합성해요)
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
    master.gain.linearRampToValueAtTime(0.3, ac.currentTime + 2.8);
    master.connect(ac.destination);

    const droneGain = ac.createGain();
    droneGain.gain.value = 0.34;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 0.13;
    lfo.connect(lfoGain).connect(droneGain.gain);
    lfo.start();
    nodes.push(lfo);

    const droneFilter = ac.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 180;
    droneGain.connect(droneFilter).connect(master);

    [
      [52.0, 'sine', 0.36],
      [55.1, 'triangle', 0.18],
      [73.4, 'sine', 0.15],
      [104.6, 'sine', 0.08],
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

    const playEerieChime = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      const notes = [329.6, 261.6, 293.7, 196.0];
      notes.forEach((f, i) => {
        const t = ac.currentTime + i * 0.92;
        const o = ac.createOscillator();
        const g = ac.createGain();
        const flt = ac.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 680;
        o.type = 'sine';
        const detuned = f * (0.982 + (i % 2) * 0.012);
        o.frequency.setValueAtTime(detuned, t);
        o.frequency.exponentialRampToValueAtTime(detuned * 0.965, t + 1.6);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
        o.connect(flt).connect(g).connect(master);
        o.start(t);
        o.stop(t + 1.8);
      });
    };

    const playDistantSteps = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      const count = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        const t = ac.currentTime + i * (0.56 + Math.random() * 0.08);
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(90, t);
        o.frequency.exponentialRampToValueAtTime(34, t + 0.14);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.15, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + 0.18);
      }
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
    schedule(10000, 20000, playDistantSteps);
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

// 그림자 복도 느낌의 어두운 낡은 회벽 + 목재 기둥/패널
function darkSchoolWallTexture(rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(101);
    // 위쪽: 어둡게 그을린 황토/회색 벽
    g.fillStyle = '#5C4D42';
    g.fillRect(0, 0, w, h * 0.58);
    // 아래쪽: 썩어가는 어두운 목재 허리벽
    g.fillStyle = '#2B1A14';
    g.fillRect(0, h * 0.58, w, h * 0.42);
    // 목재 세로 판자선
    g.strokeStyle = 'rgba(10,4,2,0.55)';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      g.beginPath(); g.moveTo(x, h * 0.58); g.lineTo(x, h); g.stroke();
    }
    // 어두운 나무 기둥 & 가로 몰딩
    g.fillStyle = '#1C0E0A';
    g.fillRect(0, h * 0.55, w, 10);
    g.fillRect(0, 0, w, 8);
    g.fillRect(0, h - 10, w, 10);
    g.fillRect(0, 0, 14, h);
    g.fillRect(w - 14, 0, 14, h);
    // 천장에서 흘러내리는 짙은 검은 얼룩과 습기
    for (let i = 0; i < 20; i++) {
      const x = r() * w;
      const len = 45 + r() * 130;
      const gr = g.createLinearGradient(0, 0, 0, len);
      gr.addColorStop(0, 'rgba(12,6,4,0.68)');
      gr.addColorStop(1, 'rgba(12,6,4,0)');
      g.fillStyle = gr;
      g.fillRect(x, 0, 6 + r() * 14, len);
    }
    // 낡은 벽 균열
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
    // 붉은 어둠이 비치는 흐린 간유리 창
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
    // 붉은 달빛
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

function warningTextTexture(text) {
  return canvasTexture(512, 150, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(10, 6, 6, 0.88)';
    g.font = "bold 54px 'Gowun Dodum', serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2);
    g.fillStyle = 'rgba(10, 6, 6, 0.42)';
    g.fillText(text, w / 2 + 2, h / 2 + 2);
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

// 이미지 로딩 전 폴백(오류 없이 자연스럽게 대기해요)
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
