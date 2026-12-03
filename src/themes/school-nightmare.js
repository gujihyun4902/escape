// 난이도 중 — 밤의 구관 교사 (공포 · 손전등 · 방 5개 · 퍼즐 8개)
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
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';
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
  desc: '공포 · 손전등 · 방 5개 · 퍼즐 8개 · 30~40분',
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

  // 공포 배경음 레이어 (공용 audio.js를 건드리지 않고 테마 안에서 절차적으로 생성해요)
  const horrorAudio = createHorrorAudio();

  scene.background = new THREE.Color('#030406');
  scene.fog = new THREE.FogExp2(0x030406, 0.085);

  // ---------- 조명: 어두운 구관 + 손전등(그림자 1개) + 깜빡이는 형광등 ----------
  scene.add(new THREE.HemisphereLight(0x7c8fa0, 0x0b0c0e, 0.16));

  // 플레이어 손전등 (가까운 벽이 하얗게 날아가지 않게 거리 보정해요)
  const torch = new THREE.SpotLight(0xfff1d6, 42, 18, 0.5, 0.52, 2);
  torch.position.set(0.12, -0.12, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(512, 512);
  torch.shadow.bias = -0.002;
  const torchTarget = new THREE.Object3D();
  torchTarget.position.set(0, -0.1, -4);
  camera.add(torch, torchTarget);
  torch.target = torchTarget;

  // 방마다 천장 형광등 1개씩 (가끔 지직거리며 깜빡여요)
  const lamps = [];
  function addFluorescent(x, z, base = 3.2, alongZ = false, tint = 0xcfe0ec) {
    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#B8C0B8',
      emissive: new THREE.Color(tint),
      emissiveIntensity: base > 0 ? 0.65 : 0,
    });
    const tube = box(scene, alongZ ? 0.14 : 1.05, 0.05, alongZ ? 1.05 : 0.14, tubeMat, x, H - 0.04, z, false);
    const l = new THREE.PointLight(tint, base, 8.5, 2);
    l.position.set(x, H - 0.25, z);
    scene.add(l);
    const L = { tube, l, base, flick: 0 };
    lamps.push(L);
    return L;
  }
  const lampFaculty = addFluorescent(-3.0, 3.0, 3.4, false);
  const lampClass = addFluorescent(-3.0, -3.0, 2.8, false);
  const lampHallS = addFluorescent(1.5, 2.5, 2.2, true, 0xbfd4e0);
  const lampHallN = addFluorescent(1.5, -3.0, 1.8, true, 0xbfd4e0);
  const lampRadio = addFluorescent(6.0, 3.0, 0.0, false, 0xdceeff); // 배전반을 풀면 켜져요
  const lampDuty = addFluorescent(6.0, -3.0, 2.6, false, 0xffe4b8);

  // ---------- 텍스처 (낡은 학교 마루, 벗겨진 회벽+초록 몰딩, 석고 천장, 간유리 문) ----------
  const floorTex = schoolFloorTexture();
  const ceilTex = schoolCeilingTexture();
  const wallMat = (len) => mat(0xffffff, { map: schoolWallTexture(Math.max(1, len / 2.4)), roughness: 0.92 });
  const woodMat = mat(0xffffff, { map: darkWoodTexture(), roughness: 0.78 });
  const metalMat = mat('#4E565C', { metalness: 0.55, roughness: 0.48 });
  const darkMat = mat('#1C2024', { metalness: 0.65, roughness: 0.45 });
  const doorTex = schoolDoorTexture();
  const doorMat = mat(0xffffff, { map: doorTex, roughness: 0.72 });

  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: floorTex, roughness: 0.85 }));
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: ceilTex, roughness: 0.95 }), H, true);

  // ---------- 외벽 & 내벽 ----------
  B.wall('x', Z1, X0, X1, wallMat);
  B.wall('x', Z0, X0, X1, wallMat);
  B.wall('z', X0, Z0, Z1, wallMat);
  B.wall('z', X1, Z0, Z1, wallMat);

  // 교무실 ↔ 1학년 교실 (z = 0, 문 at x = -3)
  B.wall('x', 0, -6, 0, wallMat, [{ at: -3, w: 1.0, h: 2.2 }]);
  // 교무실/교실 ↔ 중앙 복도 (x = 0, 문 at z = 3)
  B.wall('z', 0, -6, 6, wallMat, [{ at: 3, w: 1.0, h: 2.2 }]);
  // 중앙 복도 ↔ 방송실/숙직실 (x = 3, 문 at z = 3, -3)
  B.wall('z', 3, -6, 6, wallMat, [
    { at: 3, w: 1.0, h: 2.2 },
    { at: -3, w: 1.0, h: 2.2 },
  ]);
  // 방송실 ↔ 숙직실 (z = 0)
  B.wall('x', 0, 3, 9, wallMat);

  // 방 명패
  B.sign('1학년 교실', -3, 2.38, 0.08, '+z', 0.72, 0.18, { bg: '#D6D4C4', color: '#1E2420' });
  B.sign('교무실', -3, 2.38, -0.08, '-z', 0.6, 0.18, { bg: '#D6D4C4', color: '#1E2420' });
  B.sign('중앙 복도', -0.08, 2.38, 3, '-x', 0.68, 0.18, { bg: '#D6D4C4', color: '#1E2420' });
  B.sign('교무실', 0.08, 2.38, 3, '+x', 0.6, 0.18, { bg: '#D6D4C4', color: '#1E2420' });
  B.sign('방송실', 2.92, 2.38, 3, '-x', 0.6, 0.18, { bg: '#D6D4C4', color: '#1E2420' });
  B.sign('숙직실', 2.92, 2.38, -3, '-x', 0.6, 0.18, { bg: '#D6D4C4', color: '#1E2420' });

  // 복도 남쪽·서쪽 창문 장식 (밤하늘과 어두운 창살)
  const winTex = nightWindowTexture();
  B.plate(winTex, 1.8, 1.3, -3.0, 1.65, 5.93, '-z', darkMat);
  B.plate(winTex, 1.8, 1.3, 6.0, 1.65, 5.93, '-z', darkMat);

  // ---------- 공포 연출용 귀신(교복 귀신 빌보드 + 화면 클로즈업 얼굴 + 문 그림자) ----------
  const ghostTexA = schoolGhostTexture(0.32);
  const ghostTexB = schoolGhostTexture(-0.28);
  const ghostMat = new THREE.MeshStandardMaterial({
    map: ghostTexA,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.95,
    emissive: new THREE.Color('#DCE8E4'),
    emissiveMap: ghostTexA,
    emissiveIntensity: 0.14,
  });
  const ghostGeo = new THREE.PlaneGeometry(0.95, 1.92);
  ghostGeo.translate(0, 0.96, 0);
  const ghost = new THREE.Mesh(ghostGeo, ghostMat);
  ghost.visible = false;
  ghost.name = 'ghost';
  scene.add(ghost);

  function showGhost(x, z, ms = 750, snd = 'bang') {
    if (!ctx.scare) {
      sound.play('whisper');
      return;
    }
    const t = Math.random() < 0.5 ? ghostTexA : ghostTexB;
    ghostMat.map = t;
    ghostMat.emissiveMap = t;
    ghostMat.needsUpdate = true;
    ghost.position.set(x, 0, z);
    const p = ctx.player();
    ghost.rotation.y = Math.atan2(p.x - x, p.z - z);
    ghost.visible = true;
    if (snd) sound.play(snd);
    later(ms, () => {
      ghost.visible = false;
    });
  }

  // 클라이맥스용 화면 가득 클로즈업 얼굴
  const closeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.68),
    new THREE.MeshBasicMaterial({ map: closeFaceTexture(), depthTest: false, depthWrite: false })
  );
  closeFace.position.set(0, -0.02, -0.42);
  closeFace.renderOrder = 999;
  closeFace.visible = false;
  closeFace.name = 'closeFace';
  camera.add(closeFace);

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
      later(520, () => {
        closeFace.visible = false;
      });
    });
  }

  // ---------- 공포 데칼 (규칙 준수: 피 없이 검은 그을음 손자국·손톱 긁힌 자국·기괴한 경고 문구) ----------
  const addDecal = (tex, w, hgt, x, y, z, face, rot = 0, parent = scene) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, hgt),
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        roughness: 0.85,
      })
    );
    m.position.set(x, y, z);
    m.rotation.y = B.FACE[face];
    m.rotation.z = rot;
    m.raycast = () => {};
    parent.add(m);
    return m;
  };

  // 검은 그을음 손자국들
  addDecal(sootHandTexture(1), 0.42, 0.78, -0.075, 1.35, 1.3, '-x', 0.18);
  addDecal(sootHandTexture(2), 0.45, 0.82, 0.075, 1.25, -3.5, '+x', -0.22);
  addDecal(sootHandTexture(3), 0.4, 0.74, 2.925, 1.4, -0.5, '-x', 0.14);
  addDecal(sootHandTexture(4), 0.46, 0.84, 8.925, 1.3, 4.6, '-x', -0.28);
  addDecal(sootHandTexture(5), 0.42, 0.78, 5.0, 1.3, -0.075, '-z', 0.12);

  // 벽에 휘갈겨 쓴 경고 문구 (목탄/분필 느낌, 피 아님)
  addDecal(warningTextTexture('아직 종이 안 쳤어'), 1.6, 0.45, -4.6, 2.15, 0.075, '+z', -0.04);
  addDecal(warningTextTexture('뒤돌아보지 마'), 1.5, 0.48, -1.2, 2.1, -0.075, '-z', 0.05);
  addDecal(warningTextTexture('복도 끝에 누가 서 있어'), 1.8, 0.48, 0.075, 2.1, -3.4, '+x', -0.03);
  addDecal(warningTextTexture('불이 꺼지면 움직이지 마'), 1.8, 0.45, 2.925, 2.05, 0.4, '-x', 0.04);
  addDecal(warningTextTexture('그 애 목소리가 들려'), 1.6, 0.46, 4.4, 2.1, 5.925, '-z', -0.05);
  addDecal(warningTextTexture('나가고 싶어'), 1.2, 0.42, 1.5, 1.9, -5.85, '+z', 0.03);

  // 손톱으로 긁은 자국
  addDecal(scratchDecalTexture(11), 0.9, 0.6, -5.925, 1.25, -4.4, '+x', 0.05);
  addDecal(scratchDecalTexture(22), 0.9, 0.6, 8.925, 1.25, -2.0, '-x', -0.08);

  // ---------- 문 & 키패드 (버그 수정: 교무실 쪽에 키패드 배치 + 문에서도 바로 입력 가능) ----------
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

  const unlockCorridor = () => {
    s.corridor = true;
    padHallLed.material.color.set('#3FBF6F');
    sound.play('unlock');
    ctx.ui.toast('철컥— 중앙 복도 문 잠금이 풀렸어요.');
    doorHall.open();
    if (ctx.scare) {
      // 교무실 설립자 사진이 저주받은 버전으로 바뀌어요
      founderPortrait.material.map = founderCursed;
      founderPortrait.material.needsUpdate = true;
    }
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
        if (ctx.scare) {
          founderPortrait.material.map = founderCursed;
          founderPortrait.material.needsUpdate = true;
        }
      }
    },
  });
  doorHall.hinge.name = 'doorHall';

  // 교무실 쪽 벽(x = -0.08)에 눈에 띄는 키패드 장치 설치!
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

  // 방송실 문 간유리 너머로 비치는 그림자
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
    later(650, () => showGhost(7.3, -3.1, 720, 'bang'));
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
        later(650, () => showGhost(7.3, -3.1, 720, 'bang'));
      }
    },
  });
  doorDuty.hinge.name = 'doorDuty';

  // 복도 쪽 벽(x = 2.91)에 숙직실 키패드 설치
  const padDuty = makeKeypadUnit(2.91, 1.35, -2.2, '-x');
  const padDutyLed = padDuty.led;
  padDuty.group.name = 'padDuty';
  ctx.interact(padDuty.group, {
    prompt: () => (s.duty ? null : '번호판 누르기'),
    use: openDutyKeypad,
  });

  // ====================== 1. 교무실 (x -6~0, z 0~6) ======================
  // 교사 책상 (다리 + 상판 + 서랍통)
  makeDesk(-4.2, 2.5, 2.0, 0.82, 0.85);
  // 의자
  makeChair(-4.2, 1.65, 0);
  // 교무실 책장 (장식)
  box(scene, 0.45, 2.1, 1.8, woodMat, -5.7, 1.05, 1.2);
  ctx.collider(-5.94, -5.45, 0.3, 2.1);

  // 책상 위 황동 열쇠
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

  // 책상 위 방송 점검표
  const noteFaculty = paperMesh('방송 점검표', -3.6, 0.835, 2.5, -Math.PI / 2, '#ECE6D2', 0.28, 0.2);
  noteFaculty.name = 'noteFaculty';
  scene.add(noteFaculty);
  B.readable(
    noteFaculty,
    '점검표 읽기',
    '[교내 방송 설비 점검표]\n\n1번 회로는 야간 안내 송출을 위해\n가장 먼저 켜 두어야 해요.\n\n나머지 회로 순서는 복도 공지와\n방송실 메모를 확인해 주세요.'
  );

  // 구관 준공 기념패 (서쪽 벽)
  const plaque = B.plate(
    canvasTexture(512, 256, (g, w, h) => {
      g.fillStyle = '#2B241C';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#9C7E46';
      g.lineWidth = 10;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#E6D6AE';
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
    mat('#4A3620')
  );
  plaque.name = 'plaque';
  B.look(plaque, '기념패 보기', '구관 교사가 지어진 날짜가 새겨져 있어요.');

  // 야간 자율학습 안내판 (남쪽 벽)
  const classNo = B.plate(
    canvasTexture(384, 256, (g, w, h) => {
      g.fillStyle = '#D9DFD8';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2B3F33';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#182C22';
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

  // 저주받은 초대 교장 흑백 초상화 (북쪽 벽)
  const founderNormal = founderPortraitTexture(false);
  const founderCursed = founderPortraitTexture(true);
  const founderPortrait = B.plate(founderNormal, 0.56, 0.72, -1.2, 1.72, 0.08, '+z', mat('#1A1410'));
  founderPortrait.name = 'founderPortrait';
  B.look(founderPortrait, '초상화 보기', () =>
    s.corridor && ctx.scare
      ? '방금 전과 달라요… 두 눈이 텅 비어 있고 검은 눈물이 흐르고 있어요.'
      : '오래된 흑백 초상화예요. 눈빛이 묘하게 이쪽을 따라오는 것 같아요.'
  );

  // ====================== 2. 1학년 교실 (x -6~0, z -6~0) ======================
  // 대형 학교 칠판 (북쪽 벽)
  const board = B.plate(
    canvasTexture(720, 340, (g, w, h) => {
      g.fillStyle = '#1B3026';
      g.fillRect(0, 0, w, h);
      // 분필 지우개 흔적
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(220,230,220,${0.03 + (i % 4) * 0.015})`;
        g.fillRect(30 + (i * 39) % (w - 120), 25 + (i * 53) % (h - 70), 90, 26);
      }
      g.fillStyle = '#E6ECE6';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('출입 비밀번호 안내 메모', w / 2, 84);
      g.fillText('구관 개교 월·일 네 자리로 설정해 둠', w / 2, 154);
      g.fillStyle = '#C4D0C4';
      g.font = "26px 'Gowun Dodum', sans-serif";
      g.fillText('(교무실 벽면 기념패 확인)', w / 2, 224);
      // 구석에 휘갈긴 불길한 분필 낙서
      g.fillStyle = 'rgba(235,235,225,0.45)';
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
  // 칠판 받침대
  box(scene, 2.14, 0.05, 0.1, woodMat, -3.2, 1.09, -5.88);

  // 학생 책상과 의자 (일부 의자는 넘어져 있어 음산한 분위기 연출)
  makeDesk(-4.6, -3.4, 0.85, 0.76, 0.56);
  makeChair(-4.6, -2.85, 0.18);
  makeDesk(-2.4, -3.4, 0.85, 0.76, 0.56);
  const fallenChair = makeChair(-2.3, -2.55, -0.4);
  fallenChair.rotation.x = Math.PI / 2 - 0.15;
  fallenChair.position.y = 0.24;

  // 좌석 배정표 (북쪽 벽 왼쪽)
  const seatSign = B.plate(
    canvasTexture(300, 150, (g, w, h) => {
      g.fillStyle = '#E6E2D4';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#3A3A36';
      g.lineWidth = 6;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#1E1E1C';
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

  // 시력 측정표 (서쪽 벽)
  const eyeChart = B.plate(
    canvasTexture(320, 512, (g, w, h) => {
      g.fillStyle = '#E8E6DC';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#333';
      g.lineWidth = 6;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#141414';
      g.font = "bold 34px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('시력 측정표', w / 2, 74);
      g.font = 'bold 72px sans-serif';
      g.fillText('C  E', w / 2, 168);
      g.font = 'bold 48px sans-serif';
      g.fillText('3  8  5', w / 2, 240);
      g.font = 'bold 30px sans-serif';
      g.fillText('E  C  U  M', w / 2, 305);
      g.fillStyle = '#2A2A2A';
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

  // 저주받은 학급 단체 사진 (동쪽 벽)
  const classPhotoNormal = classPhotoTexture(false);
  const classPhotoCursed = classPhotoTexture(true);
  const classPhoto = B.plate(classPhotoNormal, 0.86, 0.62, -0.08, 1.68, -3.2, '-x', mat('#1A1816'));
  classPhoto.name = 'classPhoto';
  B.look(classPhoto, '단체 사진 보기', () =>
    s.locker && ctx.scare
      ? '사진 속 학생들 눈이 전부 검게 변해 있어요…'
      : '빛바랜 학급 단체 사진이에요. 가운데 학생 얼굴만 검게 뭉개져 있어요.'
  );

  // 버그 수정: 진짜 철제 사물함(B.cabinet) 안에 방송실 열쇠(radioKey) 숨기기!
  const lockerCab = B.cabinet({
    x: -1.1,
    z: -5.64,
    w: 0.72,
    h: 1.72,
    d: 0.56,
    face: '+z',
    material: mat('#4A555C', { metalness: 0.5, roughness: 0.5 }),
    doorMaterial: mat('#58656D', { metalness: 0.45, roughness: 0.5 }),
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
  // 사물함 앞 안내 스티커 (조합 순서를 알려줘요)
  const lockerNote = labelPlane('잠금 순서\n학급·사물함·분단', 0.44, 0.18, {
    bg: '#E8E0C8',
    color: '#202020',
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
      // 열쇠를 집는 순간 1학년 교실 정전 후 귀신 출현!
      if (ctx.scare) {
        blackout = 0.65;
        later(650, () => showGhost(-3.3, -3.8, 700, 'bang'));
      } else {
        sound.play('creak');
      }
    },
  });

  // ====================== 3. 중앙 복도 (x 0~3, z -6~6) ======================
  // 복도 공지 게시판 (서쪽 벽)
  const hallNotice = B.plate(
    canvasTexture(512, 384, (g, w, h) => {
      g.fillStyle = '#2B3831';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6B5236';
      g.lineWidth = 14;
      g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#E8EFE9';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[복도 사물함·회로 공지]', w / 2, 74);
      g.fillText('지정 사물함 번호 : 8번', w / 2, 148);
      g.fillStyle = '#D8E2D8';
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

  // 복도 남쪽 끝 철제 캐비닛 (장식)
  box(scene, 0.95, 1.75, 0.45, metalMat, 1.5, 0.875, 5.45);
  ctx.collider(1.02, 1.98, 5.2, 5.7);

  // 중앙 복도 북쪽 현관 출구 (양개문 + 비상구 표시 + 카드 단말기)
  const exitSign = labelPlane('현관 출구', 0.8, 0.24, {
    bg: '#166838',
    color: '#ECFFEC',
    size: 92,
    basic: true,
  });
  exitSign.position.set(1.5, 2.48, -5.91);
  scene.add(exitSign);

  const exitL = new THREE.Group();
  exitL.position.set(0.85, 0, -5.92);
  scene.add(exitL);
  const exitR = new THREE.Group();
  exitR.position.set(2.15, 0, -5.92);
  scene.add(exitR);
  const exitDoorMat = mat('#274734', { roughness: 0.65, metalness: 0.25 });
  box(exitL, 0.65, 2.25, 0.08, exitDoorMat, 0.325, 1.125, 0);
  box(exitR, 0.65, 2.25, 0.08, exitDoorMat, -0.325, 1.125, 0);
  // 출구 문 안쪽의 검은 손자국들 (나가기 위해 두드린 흔적)
  addDecal(sootHandTexture(31), 0.34, 0.6, 0.32, 1.35, 0.05, '+z', 0.15, exitL);
  addDecal(sootHandTexture(32), 0.34, 0.6, -0.32, 1.15, 0.05, '+z', -0.2, exitR);

  const gateReader = box(scene, 0.2, 0.28, 0.07, darkMat, 2.42, 1.32, -5.91);
  gateReader.name = 'gateReader';
  const gateLed = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.035),
    new THREE.MeshBasicMaterial({ color: '#B83028' })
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
  // 방송실 믹싱 데스크 & 마이크
  makeDesk(7.2, 4.2, 1.9, 0.8, 0.78);
  box(scene, 0.9, 0.1, 0.42, darkMat, 7.1, 0.86, 4.2);
  cylinder(scene, 0.015, 0.015, 0.26, metalMat, 7.7, 0.93, 4.25, 10);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), darkMat);
  micHead.position.set(7.7, 1.08, 4.25);
  scene.add(micHead);

  // 방송실 벽면 메모 (동쪽 벽)
  const radioNote = B.plate(
    canvasTexture(440, 260, (g, w, h) => {
      g.fillStyle = '#CFD2C8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1E1A1A';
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

  // 버그 수정: 진짜 순서 버튼(B.sequence: 1 → 3 → 2) 배전반!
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
    const btnMesh = box(bgp, 0.14, 0.14, 0.05, mat('#2C343A', { metalness: 0.5 }), 0, 0, 0, false);
    const lab = labelPlane(num + '번', 0.13, 0.09, { bg: '#E6E2D4', color: '#181818', size: 76, weight: 'bold' });
    lab.position.set(0, 0, 0.028);
    bgp.add(lab);
    hitBox(bgp, 0.18, 0.2, 0.14);
    return {
      obj: bgp,
      id: num,
      label: num + '번 회로 누르기',
      sound: 'click',
      onPress: () => {
        btnMesh.material.emissive.set('#446688');
        later(220, () => btnMesh.material.emissive.set('#000000'));
      },
    };
  });

  B.sequence({
    buttons: breakerButtons,
    answer: ['1', '3', '2'],
    onSolve: () => {
      s.power = true;
      lampRadio.base = 5.5;
      lampRadio.l.intensity = 5.5;
      lampRadio.tube.material.emissiveIntensity = 0.95;
      hiddenPlate.visible = true;
      sound.play('zap');
      sound.play('unlock');
      ctx.ui.toast('지직— 방송실 보조등이 켜지며 벽면 표식이 드러났어요.');
      later(450, () => showGhost(7.6, 2.2, 720, 'sting'));
    },
  });

  // 보조등이 켜지면 보이는 숨겨진 벽면 표식 (남쪽 벽)
  const hiddenPlate = B.plate(
    canvasTexture(400, 220, (g, w, h) => {
      g.fillStyle = '#D6DCD4';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1E3F66';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#143356';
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
  B.look(hiddenPlate, '벽면 표식 보기', '조명에 반사되어 숫자가 뚜렷하게 보여요.');

  // ====================== 5. 숙직실 (x 3~9, z -6~0) ======================
  // 숙직실 책상
  makeDesk(5.8, -4.4, 1.7, 0.78, 0.85);
  // 숙직실 간이침대 (동쪽 벽)
  box(scene, 1.0, 0.45, 2.0, woodMat, 8.2, 0.225, -1.6);
  box(scene, 0.94, 0.14, 1.92, mat('#9A988A'), 8.2, 0.52, -1.6);
  box(scene, 0.55, 0.1, 0.34, mat('#CFCBC0'), 8.2, 0.62, -0.9);
  ctx.collider(7.68, 8.75, -2.65, -0.58);

  // 야간 순찰 일지 (책상 위)
  const noteDuty = paperMesh('야간 순찰 일지', 5.7, 0.795, -4.4, -Math.PI / 2, '#ECE6D2', 0.28, 0.2);
  noteDuty.name = 'noteDuty';
  scene.add(noteDuty);
  B.readable(
    noteDuty,
    '순찰 일지 읽기',
    '[숙직실 야간 순찰 일지]\n\n철제 금고를 열기 전에\n호출 벨을 아래 순서대로 눌러 확인해요.\n\n1단계 : 3번 벨\n2단계 : 1번 벨\n3단계 : 4번 벨\n4단계 : 2번 벨'
  );

  // 버그 수정: 진짜 철제 금고(B.cabinet) 안에 현관 카드키 숨기기!
  const dutySafe = B.cabinet({
    x: 8.35,
    z: -4.6,
    w: 0.72,
    h: 0.82,
    d: 0.62,
    face: '-x',
    material: mat('#2C3236', { metalness: 0.65, roughness: 0.45 }),
    doorMaterial: mat('#3A4248', { metalness: 0.7, roughness: 0.4 }),
    shelves: [0.42],
    lock: { when: () => false, lockedText: '호출 벨 연동 잠금이 걸려 있어요.' },
    prompt: '금고 열기',
  });
  dutySafe.door.name = 'dutySafeDoor';
  const safeLabel = labelPlane('비상 열쇠 금고', 0.42, 0.11, {
    bg: '#2A3036',
    color: '#D8D4C4',
    size: 48,
    weight: 'bold',
  });
  safeLabel.position.set(0.36, 0.66, 0.03);
  dutySafe.door.add(safeLabel);

  // 현관 카드키 (카드 모양 메시)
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

  // 버그 수정: 진짜 호출 벨 순서 퍼즐(B.sequence: 3 → 1 → 4 → 2)!
  const bellPanel = new THREE.Group();
  bellPanel.position.set(6.0, 1.44, -5.92);
  bellPanel.name = 'bellPanel';
  scene.add(bellPanel);
  box(bellPanel, 1.12, 0.42, 0.06, darkMat, 0, 0, 0, false);
  const bellTitle = labelPlane('숙직실 호출 벨', 0.44, 0.09, {
    bg: '#D8D4C4',
    color: '#1A1A1A',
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
    cylinder(bgp, 0.055, 0.055, 0.035, mat('#8C2824', { metalness: 0.3 }), 0, 0, 0, 14).rotation.x = Math.PI / 2;
    const lab = labelPlane(num + '번', 0.12, 0.06, { bg: '#E6E2D4', color: '#181818', size: 70, weight: 'bold' });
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

  ctx.setGoal('밤의 구관 교사에 갇혔어요. 단서를 모아 현관으로 빠져나가요.');

  // 손전등 근거리 밝기 자동 보정 (가까운 메모·벽이 하얗게 날아가지 않게)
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

  let flickT = 3.5;
  let shadowShown = false;

  return {
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);

      // 손전등 밝기 (정전 시 꺼져요)
      const torchK = blackout > 0 ? 0 : 1;
      torch.intensity = 42 * torchK * nearSmooth;

      // 귀신은 항상 플레이어를 바라보며 미세하게 떨려요
      if (ghost.visible) {
        ghost.rotation.y = Math.atan2(camera.position.x - ghost.position.x, camera.position.z - ghost.position.z);
        ghost.rotation.z = Math.sin(performance.now() / 550) * 0.018;
      }

      // 형광등 깜빡임 연출
      flickT -= dt;
      if (flickT <= 0) {
        flickT = 4.5 + Math.random() * 6.5;
        const activeLamps = lamps.filter((L) => L.base > 0);
        if (activeLamps.length) {
          const L = activeLamps[Math.floor(Math.random() * activeLamps.length)];
          L.flick = 0.45 + Math.random() * 0.45;
          if (Math.random() < 0.35) sound.play('zap');
        }
      }
      lamps.forEach((L) => {
        if (L.flick > 0) L.flick = Math.max(0, L.flick - dt);
        let v = L.base > 0 ? 1 : 0;
        if (L.flick > 0) v = Math.random() < 0.45 ? 0.15 : 1.15;
        if (blackout > 0) v = 0;
        L.l.intensity = L.base * v;
        L.tube.material.emissiveIntensity = L.base > 0 ? 0.65 * v : 0;
      });

      const p = ctx.player();
      if (p) {
        // 연출 ① 중앙 복도 진입 시 저편 출구 쪽에 귀신 출현 + 방송실 문 간유리 그림자
        if (!s.scareHall && p.x > 0.35 && p.x < 2.65 && p.z > 0.8 && p.z < 4.6) {
          s.scareHall = true;
          showGhost(1.5, -2.6, 780, 'creak');
          if (!shadowShown && ctx.scare && !doorRadio.isOpen) {
            shadowShown = true;
            let t = 0;
            ctx.anim((d) => {
              t += d;
              shadowMat.opacity = t < 0.7 ? (t / 0.7) * 0.8 : t < 2.2 ? 0.8 : Math.max(0, 0.8 - ((t - 2.2) / 0.6) * 0.8);
              radioDoorShadow.position.x = 0.5 + Math.min(t, 2.2) * 0.04;
              return t > 2.8;
            });
          }
        }
        // 연출 ③ 어두운 방송실에 처음 들어갔을 때 속삭임 + 귀신 스쳐감
        if (!s.scareRadio && p.x > 3.45 && p.z > 0.6 && p.z < 5.4) {
          s.scareRadio = true;
          sound.play('whisper');
          later(350, () => showGhost(6.8, 2.4, 620, 'creak'));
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
      g.fillStyle = '#181C20';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2B353E';
      g.fillRect(14, 18, w - 28, 28);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          g.fillStyle = '#5C6872';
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
      new THREE.MeshBasicMaterial({ color: '#C83228' })
    );
    led.position.set(0.05, 0.105, 0.029);
    group.add(led);
    hitBox(group, 0.3, 0.38, 0.18);
    return { group, led };
  }
}

// =====================================================================
// 절차적 공포 배경음 (공용 audio.js를 수정하지 않고 테마 내부에서만 동작해요)
// 불협화음 드론 + 멀리서 울리는 음정 틀어진 학교 차임벨 + 간헐적 발소리/노이즈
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
    master.gain.linearRampToValueAtTime(0.28, ac.currentTime + 3.0);
    master.connect(ac.destination);

    // 1. 불길한 단2도/감5도 저주파 드론 + 느린 LFO 숨소리 진폭 변조
    const droneGain = ac.createGain();
    droneGain.gain.value = 0.32;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain).connect(droneGain.gain);
    lfo.start();
    nodes.push(lfo);

    const droneFilter = ac.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 190;
    droneGain.connect(droneFilter).connect(master);

    [
      [55.0, 'sine', 0.35],
      [58.27, 'triangle', 0.16], // 불협화음 단2도 맥놀이
      [77.78, 'sine', 0.14],     // 감5도(트라이톤) 긴장감
      [110.4, 'sine', 0.07],     // 미세하게 어긋난 배음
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

    // 2. 아주 멀리서 들리는 음정 어긋난 구관 학교 차임벨
    const playEerieChime = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      const notes = [329.6, 261.6, 293.7, 196.0]; // E4 → C4 → D4 → G3 (약간 디튠)
      notes.forEach((f, i) => {
        const t = ac.currentTime + i * 0.92;
        const o = ac.createOscillator();
        const g = ac.createGain();
        const flt = ac.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 720;
        o.type = 'sine';
        const detuned = f * (0.985 + (i % 2) * 0.012);
        o.frequency.setValueAtTime(detuned, t);
        o.frequency.exponentialRampToValueAtTime(detuned * 0.97, t + 1.6);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.085, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
        o.connect(flt).connect(g).connect(master);
        o.start(t);
        o.stop(t + 1.8);
      });
    };

    // 3. 멀리서 들리는 둔탁한 복도 발소리 (3~4걸음)
    const playDistantSteps = () => {
      if (stopped || !ac || ac.state !== 'running') return;
      const count = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        const t = ac.currentTime + i * (0.58 + Math.random() * 0.08);
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(92, t);
        o.frequency.exponentialRampToValueAtTime(36, t + 0.14);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.14, t + 0.01);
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
    schedule(18000, 32000, playEerieChime);
    schedule(11000, 22000, playDistantSteps);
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
// 고디테일 절차적 캔버스 텍스처 (피 없이 극한의 공포 분위기 구현)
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
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.22, w / 2, h / 2, Math.max(w, h) * 0.7);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${strength})`);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
}

function hairStrands(g, cx, top, spread, len, count, seed) {
  const r = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x0 = cx + (r() - 0.5) * spread;
    const y0 = top + r() * 24;
    const l = len * (0.6 + r() * 0.5);
    const sway = (r() - 0.5) * 44;
    g.strokeStyle = `rgba(${4 + r() * 10},${5 + r() * 8},${7 + r() * 10},${0.55 + r() * 0.42})`;
    g.lineWidth = 0.8 + r() * 2.3;
    g.beginPath();
    g.moveTo(x0, y0);
    g.bezierCurveTo(
      x0 + sway * 0.3,
      y0 + l * 0.35,
      x0 + sway,
      y0 + l * 0.7,
      x0 + sway * 0.6 + (r() - 0.5) * 20,
      y0 + l
    );
    g.stroke();
  }
}

function schoolWallTexture(rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(101);
    // 위쪽: 낡고 얼룩진 회벽
    g.fillStyle = '#7E867E';
    g.fillRect(0, 0, w, h * 0.56);
    // 아래쪽: 구관 학교 특유의 칙칙한 청록색 몰딩 벽
    g.fillStyle = '#475A50';
    g.fillRect(0, h * 0.56, w, h * 0.44);
    g.fillStyle = '#2B352F';
    g.fillRect(0, h * 0.54, w, 7);
    g.fillRect(0, h - 10, w, 10);
    // 천장에서 흘러내리는 검은 습기·곰팡이 얼룩
    for (let i = 0; i < 16; i++) {
      const x = r() * w;
      const len = 35 + r() * 110;
      const gr = g.createLinearGradient(0, 0, 0, len);
      gr.addColorStop(0, 'rgba(26,30,24,0.52)');
      gr.addColorStop(1, 'rgba(26,30,24,0)');
      g.fillStyle = gr;
      g.fillRect(x, 0, 5 + r() * 10, len);
    }
    // 벗겨진 페인트와 미세한 균열
    g.strokeStyle = 'rgba(22,26,22,0.42)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      let cx = r() * w;
      let cy = r() * h;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) {
        cx += (r() - 0.5) * 24;
        cy += 8 + r() * 18;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }
    addFilmGrain(g, w, h, 18);
  }, [rx, 1]);
}

function schoolFloorTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(202);
    const tones = ['#4C3B2B', '#433426', '#544130', '#3D2F22'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = tones[i % 4];
      g.fillRect(0, i * 32, w, 32);
      g.fillStyle = 'rgba(12,8,4,0.45)';
      g.fillRect(0, i * 32, w, 2);
      const splitX = 40 + ((i * 83) % 180);
      g.fillRect(splitX, i * 32, 2, 32);
    }
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(18,12,6,${0.12 + r() * 0.2})`;
      g.lineWidth = 1;
      const y = r() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y + (r() - 0.5) * 4);
      g.stroke();
    }
    addFilmGrain(g, w, h, 16);
  }, [12, 10]);
}

function schoolCeilingTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(303);
    g.fillStyle = '#505652';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#363C38';
    g.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = 'rgba(24,26,22,0.28)';
      g.beginPath();
      g.ellipse(r() * w, r() * h, 14 + r() * 24, 10 + r() * 20, r(), 0, Math.PI * 2);
      g.fill();
    }
  }, [10, 8]);
}

function darkWoodTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = seeded(404);
    g.fillStyle = '#4B3220';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      g.strokeStyle = `rgba(20,10,4,${0.12 + r() * 0.22})`;
      g.lineWidth = 1 + r() * 1.5;
      const y = r() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y + (r() - 0.5) * 5);
      g.stroke();
    }
  });
}

function schoolDoorTexture() {
  return canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#5C3D24';
    g.fillRect(0, 0, w, h);
    // 위쪽 불투명 간유리 창
    g.fillStyle = '#8FA09A';
    g.fillRect(36, 38, w - 72, 180);
    g.strokeStyle = '#3A2616';
    g.lineWidth = 10;
    g.strokeRect(36, 38, w - 72, 180);
    // 유리창 격자
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w / 2, 38); g.lineTo(w / 2, 218);
    g.moveTo(36, 128); g.lineTo(w - 36, 128);
    g.stroke();
    // 아래쪽 나무 패널
    g.strokeStyle = '#3E2817';
    g.lineWidth = 8;
    g.strokeRect(36, 250, w - 72, 224);
    addFilmGrain(g, w, h, 20);
  });
}

function nightWindowTexture() {
  return canvasTexture(384, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#070D18');
    sky.addColorStop(1, '#121E2C');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // 희미한 달빛 구름
    g.fillStyle = 'rgba(180,200,220,0.12)';
    g.beginPath();
    g.arc(w * 0.72, h * 0.3, 36, 0, Math.PI * 2);
    g.fill();
    // 빗줄기
    g.strokeStyle = 'rgba(180,200,220,0.22)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 45; i++) {
      const x = (i * 29) % w;
      const y = (i * 47) % h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 6, y + 24);
      g.stroke();
    }
    // 창틀
    g.strokeStyle = '#20262A';
    g.lineWidth = 14;
    g.strokeRect(0, 0, w, h);
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(w / 2, 0); g.lineTo(w / 2, h);
    g.moveTo(0, h / 2); g.lineTo(w, h / 2);
    g.stroke();
  });
}

// 구관 교복 귀신 전신 (배경 투명, 피 대신 검은 그을음/얼룩 + 창백한 피부 + 긴 젖은 머리카락)
function schoolGhostTexture(tilt) {
  return canvasTexture(512, 1024, (g, w, h) => {
    const cx = w / 2;
    const r = seeded(Math.round((tilt + 2) * 100));

    // 길게 늘어진 창백한 팔과 손가락
    [[-1, 166], [1, 346]].forEach(([sd, ax]) => {
      const handY = 695 + sd * 10;
      const arm = g.createLinearGradient(ax, 300, ax, handY);
      arm.addColorStop(0, '#AEB8B4');
      arm.addColorStop(1, '#8D9894');
      g.strokeStyle = arm;
      g.lineCap = 'round';
      g.lineWidth = 20;
      g.beginPath();
      g.moveTo(ax, 330);
      g.quadraticCurveTo(ax + sd * 12, 520, ax + sd * 5, handY);
      g.stroke();
      g.fillStyle = '#9BA4A0';
      g.beginPath();
      g.ellipse(ax + sd * 5, handY + 18, 15, 25, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#8C9692';
      g.lineWidth = 4.5;
      for (let f = 0; f < 4; f++) {
        const fx = ax + sd * 5 - 12 + f * 8;
        g.beginPath();
        g.moveTo(fx, handY + 34);
        g.quadraticCurveTo(fx + sd * 3, handY + 72, fx + (f - 1.5) * 3, handY + 98 + (f % 2) * 8);
        g.stroke();
      }
    });

    // 옛날 어두운 남색/검은 교복 상의 + 주름 치마
    g.beginPath();
    g.moveTo(cx - 72, 255);
    g.quadraticCurveTo(cx - 118, 305, cx - 135, 530);
    g.lineTo(cx - 160, 885);
    for (let x = cx - 160; x <= cx + 160; x += 14) {
      g.lineTo(x, 885 + r() * 44 - (r() < 0.2 ? 32 : 0));
    }
    g.lineTo(cx + 135, 530);
    g.quadraticCurveTo(cx + 118, 305, cx + 72, 255);
    g.closePath();
    const uniform = g.createLinearGradient(0, 255, 0, 930);
    uniform.addColorStop(0, '#1C222B');
    uniform.addColorStop(0.5, '#141820');
    uniform.addColorStop(1, '#0B0D12');
    g.fillStyle = uniform;
    g.fill();

    // 세일러 칼라 & 희미한 명찰
    g.fillStyle = '#C8CCC6';
    g.beginPath();
    g.moveTo(cx - 72, 260);
    g.lineTo(cx, 378);
    g.lineTo(cx + 72, 260);
    g.lineTo(cx + 42, 252);
    g.lineTo(cx, 326);
    g.lineTo(cx - 42, 252);
    g.closePath();
    g.fill();
    g.fillStyle = '#0D1014';
    g.beginPath();
    g.moveTo(cx - 14, 342);
    g.lineTo(cx + 14, 342);
    g.lineTo(cx + 22, 412);
    g.lineTo(cx, 396);
    g.lineTo(cx - 22, 412);
    g.closePath();
    g.fill();

    // 치마 주름선
    g.strokeStyle = 'rgba(180,190,195,0.09)';
    g.lineWidth = 3;
    for (let i = -5; i <= 5; i++) {
      g.beginPath();
      g.moveTo(cx + i * 20, 535);
      g.lineTo(cx + i * 28, 885);
      g.stroke();
    }

    // 창백한 다리 (치마 아래)
    [cx - 34, cx + 34].forEach((lx) => {
      g.fillStyle = '#9EA6A2';
      g.fillRect(lx - 11, 880, 22, 128);
    });

    // 목과 비정상적으로 꺾인 고개
    const hx = cx + Math.sin(tilt) * 44;
    const hy = 166 + Math.abs(tilt) * 20;
    g.strokeStyle = '#9EA6A2';
    g.lineWidth = 28;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, 258);
    g.quadraticCurveTo(cx + Math.sin(tilt) * 10, 222, hx, hy + 40);
    g.stroke();

    g.save();
    g.translate(hx, hy);
    g.rotate(tilt);
    const skin = g.createRadialGradient(-10, -10, 8, 0, 0, 88);
    skin.addColorStop(0, '#C4CCC8');
    skin.addColorStop(1, '#78827E');
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(0, 0, 56, 74, 0, 0, Math.PI * 2);
    g.fill();

    // 머리카락 틈으로 번뜩이는 눈 하나
    g.fillStyle = '#060608';
    g.beginPath();
    g.ellipse(16, 2, 18, 12, 0.1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#D6DCD6';
    g.beginPath();
    g.ellipse(16, 2, 11, 5.5, 0.1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#050505';
    g.beginPath();
    g.arc(19, 2, 3, 0, Math.PI * 2);
    g.fill();

    // 얼굴을 덮은 젖은 검은 머리카락
    hairStrands(g, -26, -86, 110, 310, 520, 17);
    hairStrands(g, 38, -86, 42, 230, 95, 29);
    g.fillStyle = 'rgba(5,6,8,0.96)';
    g.beginPath();
    g.ellipse(0, -46, 62, 42, 0, Math.PI, 0);
    g.fill();
    g.restore();

    // 어깨 아래로 길게 늘어진 머리카락
    hairStrands(g, hx, hy + 28, 148, 410, 420, 41);
    addFilmGrain(g, w, h, 24);
  });
}

// 화면 가득 클로즈업 얼굴 (피 없이 창백한 얼굴 + 텅 빈 검은 눈 + 검은 눈물 + 벌어진 입)
function closeFaceTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    const skin = g.createRadialGradient(w / 2, 250, 28, w / 2, 280, 258);
    skin.addColorStop(0, '#C4CCC6');
    skin.addColorStop(0.7, '#76807A');
    skin.addColorStop(1, '#222624');
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(w / 2, 288, 178, 248, 0, 0, Math.PI * 2);
    g.fill();

    // 어두운 핏줄/그늘
    const r = seeded(77);
    g.strokeStyle = 'rgba(42,52,58,0.38)';
    g.lineWidth = 1.6;
    for (let i = 0; i < 28; i++) {
      const x = 120 + r() * 270;
      const y = 140 + r() * 270;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 52, y + (r() - 0.5) * 40);
      g.stroke();
    }

    // 텅 빈 검은 눈구멍 + 바늘 같은 흰 눈동자 + 검은 눈물
    [[176, 248], [336, 244]].forEach(([x, y], i) => {
      const sock = g.createRadialGradient(x, y, 4, x, y, 72);
      sock.addColorStop(0, 'rgba(0,0,0,1)');
      sock.addColorStop(0.55, 'rgba(0,0,0,0.96)');
      sock.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sock;
      g.beginPath();
      g.ellipse(x, y, 74, 56, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ECECE4';
      g.beginPath();
      g.arc(x + (i ? -5 : 5), y + 2, 4.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(6,6,8,0.85)';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 6, y + 40);
      g.bezierCurveTo(x - 10, y + 100, x - 2, y + 150, x - 8, y + 225);
      g.stroke();
    });

    // 크게 벌어진 입
    const m = g.createRadialGradient(w / 2, 430, 4, w / 2, 430, 74);
    m.addColorStop(0, '#000');
    m.addColorStop(0.7, '#050505');
    m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m;
    g.beginPath();
    g.ellipse(w / 2, 430, 48, 76, 0, 0, Math.PI * 2);
    g.fill();

    // 얼굴 위로 흘러내린 머리카락
    hairStrands(g, w / 2, -20, 420, 360, 680, 3);
    hairStrands(g, 72, 60, 120, 460, 150, 5);
    hairStrands(g, 440, 60, 120, 460, 150, 9);
    addFilmGrain(g, w, h, 42);
    addVignette(g, w, h, 0.94);
  });
}

// 초대 교장 흑백 초상화 (cursed면 눈이 텅 빈 검은 구멍으로 변해요)
function founderPortraitTexture(cursed) {
  return canvasTexture(384, 496, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#7E7A70');
    bg.addColorStop(1, '#48453E');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const cx = w / 2;

    // 정장 어깨와 넥타이
    g.fillStyle = '#1E1D1B';
    g.beginPath();
    g.moveTo(cx - 58, 298);
    g.quadraticCurveTo(cx - 165, 340, cx - 185, h);
    g.lineTo(cx + 185, h);
    g.quadraticCurveTo(cx + 165, 340, cx + 58, 298);
    g.fill();
    g.fillStyle = '#D4D0C4';
    g.beginPath();
    g.moveTo(cx - 32, 304); g.lineTo(cx, 388); g.lineTo(cx + 32, 304); g.closePath();
    g.fill();
    g.fillStyle = '#222';
    g.fillRect(cx - 7, 326, 14, 80);

    // 얼굴
    const face = g.createRadialGradient(cx - 12, 190, 10, cx, 210, 108);
    face.addColorStop(0, '#CCC4B4');
    face.addColorStop(0.75, '#968E7E');
    face.addColorStop(1, '#666056');
    g.fillStyle = face;
    g.beginPath();
    g.ellipse(cx, 208, 74, 96, 0, 0, Math.PI * 2);
    g.fill();

    // 빗어 넘긴 머리
    g.fillStyle = '#282624';
    g.beginPath();
    g.ellipse(cx, 142, 78, 48, 0, Math.PI, 0);
    g.fill();

    // 안경테
    g.strokeStyle = '#22201E';
    g.lineWidth = 3.5;
    g.strokeRect(cx - 52, 186, 40, 26);
    g.strokeRect(cx + 12, 186, 40, 26);
    g.beginPath(); g.moveTo(cx - 12, 198); g.lineTo(cx + 12, 198); g.stroke();

    if (!cursed) {
      [cx - 32, cx + 32].forEach((ex) => {
        g.fillStyle = '#DDD8CC';
        g.beginPath(); g.ellipse(ex, 199, 11, 5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#141414';
        g.beginPath(); g.arc(ex, 199, 4, 0, Math.PI * 2); g.fill();
      });
      g.strokeStyle = '#383028';
      g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(cx - 22, 262); g.lineTo(cx + 22, 262); g.stroke();
    } else {
      [cx - 32, cx + 32].forEach((ex) => {
        const e = g.createRadialGradient(ex, 200, 2, ex, 200, 26);
        e.addColorStop(0, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = e;
        g.beginPath(); g.ellipse(ex, 200, 24, 18, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(8,8,8,0.9)';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(ex, 214);
        g.bezierCurveTo(ex - 4, 260, ex + 4, 295, ex - 2, 340);
        g.stroke();
      });
      g.fillStyle = '#080808';
      g.beginPath(); g.ellipse(cx, 266, 15, 24, 0, 0, Math.PI * 2); g.fill();
    }

    addFilmGrain(g, w, h, 30);
    addVignette(g, w, h, 0.72);
  });
}

// 빛바랜 학급 단체 사진 (가운데 학생 얼굴이 검게 뭉개져 있고, cursed면 전원 검은 눈)
function classPhotoTexture(cursed) {
  return canvasTexture(440, 310, (g, w, h) => {
    g.fillStyle = '#8C8678';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6A655A';
    g.fillRect(0, 0, w, h * 0.48);

    const rows = [
      { y: 120, n: 6 },
      { y: 205, n: 5 },
    ];
    rows.forEach((row, ri) => {
      for (let i = 0; i < row.n; i++) {
        const x = 58 + (i + (ri ? 0.5 : 0)) * 64;
        const y = row.y;
        g.fillStyle = '#1E1F22';
        g.beginPath();
        g.ellipse(x, y + 52, 26, 40, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#C8C2B4';
        g.beginPath();
        g.ellipse(x, y, 17, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#181818';
        g.beginPath();
        g.ellipse(x, y - 10, 18, 12, 0, Math.PI, 0);
        g.fill();

        const isCenter = ri === 1 && i === 2;
        if (isCenter) {
          g.fillStyle = 'rgba(6,6,8,0.92)';
          g.beginPath();
          g.ellipse(x, y + 2, 16, 20, 0, 0, Math.PI * 2);
          g.fill();
        } else if (cursed) {
          g.fillStyle = '#050505';
          g.beginPath(); g.arc(x - 6, y, 4.2, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x + 6, y, 4.2, 0, Math.PI * 2); g.fill();
        } else {
          g.fillStyle = '#222';
          g.fillRect(x - 7, y - 2, 3, 2);
          g.fillRect(x + 4, y - 2, 3, 2);
        }
      }
    });
    g.fillStyle = '#D8D2C0';
    g.font = "bold 18px 'Gowun Dodum', serif";
    g.textAlign = 'center';
    g.fillText('1994년 구관 1학년 4반', w / 2, h - 14);
    addFilmGrain(g, w, h, 32);
    addVignette(g, w, h, 0.72);
  });
}

// 문 간유리 너머 사람 그림자
function doorSilhouetteTexture() {
  return canvasTexture(256, 512, (g, w, h) => {
    g.filter = 'blur(8px)';
    g.fillStyle = 'rgba(0,0,0,0.9)';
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

// 검은 그을음/먹물 손자국 데칼 (피 없음!)
function sootHandTexture(seed) {
  return canvasTexture(256, 480, (g, w, h) => {
    const r = seeded(seed + 50);
    const cx = w / 2;
    const cy = 155;
    g.save();
    g.translate(cx, cy);
    g.rotate((r() - 0.5) * 0.45);
    // 아래로 미끄러진 그을음 자국
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(16,18,18,${0.08 + r() * 0.08})`;
      g.fillRect(-44 + r() * 8, 10 + i * 10, 88 - r() * 14, 15);
    }
    // 손바닥
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      g.fillStyle = `rgba(14,16,16,${0.48 + r() * 0.35})`;
      g.beginPath();
      g.ellipse(Math.cos(a) * 32 * d, 10 + Math.sin(a) * 36 * d, 14 + r() * 16, 14 + r() * 18, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // 다섯 손가락
    [[-36, -46, 9, 32, -0.3], [-15, -76, 10, 40, -0.1], [8, -82, 10, 42, 0.05], [30, -68, 9, 36, 0.2], [50, -12, 9, 26, 0.85]].forEach(([fx, fy, fw, fh, rot]) => {
      g.save();
      g.translate(fx, fy);
      g.rotate(rot);
      g.fillStyle = 'rgba(14,16,16,0.78)';
      g.beginPath();
      g.ellipse(0, 0, fw, fh * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
    g.restore();
  });
}

// 벽에 목탄/분필로 급하게 휘갈겨 쓴 경고 문구 (피 없음!)
function warningTextTexture(text) {
  return canvasTexture(512, 150, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(18, 20, 20, 0.84)';
    g.font = "bold 54px 'Gowun Dodum', serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2);
    // 거칠게 덧그려진 느낌
    g.fillStyle = 'rgba(18, 20, 20, 0.35)';
    g.fillText(text, w / 2 + 2, h / 2 + 2);
  });
}

// 벽에 손톱으로 긁은 자국
function scratchDecalTexture(seed) {
  return canvasTexture(360, 240, (g, w, h) => {
    const r = seeded(seed + 80);
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = 'rgba(20,22,20,0.72)';
      g.lineWidth = 4 + r() * 3;
      const x0 = 70 + i * 48;
      g.beginPath();
      g.moveTo(x0, 28 + r() * 20);
      g.quadraticCurveTo(x0 + (r() - 0.5) * 26, h / 2, x0 - 12 + r() * 24, h - 24 - r() * 20);
      g.stroke();
      g.strokeStyle = 'rgba(210,214,208,0.22)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x0 + 3, 28 + r() * 20);
      g.quadraticCurveTo(x0 + 3 + (r() - 0.5) * 26, h / 2, x0 - 9 + r() * 24, h - 24 - r() * 20);
      g.stroke();
    }
  });
}
