/**
 * ============================================================================
 * [테마 점검용 퍼즐 순서 및 정답 안내]
 * 테마 ID: school-nightmare (밤의 구관 교사)
 * 난이도: 중 | 방 개수: 5개 | 퍼즐 개수: 8개
 *
 * [로컬 이미지 경로 (escape/ 기준)]
 * - ./src/themes/assets/school-nightmare/face_jumpscare.png
 * - ./src/themes/assets/school-nightmare/ghost_hallway.png
 * - ./src/themes/assets/school-nightmare/ghost_doorway.png
 * - ./src/themes/assets/school-nightmare/ghost_corner.png
 *
 * [전체 방 구조 (단위: m)]
 * 1. 교무실     : x: -6 ~ 0, z:  0 ~ 6  (시작 지점)
 * 2. 1학년 교실 : x: -6 ~ 0, z: -6 ~ 0  (교무실 북쪽)
 * 3. 중앙 복도   : x:  0 ~ 3, z: -6 ~ 6  (중앙 통로)
 * 4. 방송실     : x:  3 ~ 9, z:  0 ~ 6  (복도 동남쪽)
 * 5. 숙직실     : x:  3 ~ 9, z: -6 ~ 0  (복도 동북쪽)
 *
 * [퍼즐 순서 및 정답]
 * 1. [1학년 교실 문 개방]
 *    - 교무실 책상 위 '교실 열쇠(class_key)' 획득 -> 1학년 교실 문(x=-3, z=0) 열기
 * 2. [중앙 복도 문 개방 - 4자리 키패드]
 *    - 단서: 1학년 교실 칠판 메모("구관 개교 월일 네 자리") + 교무실 벽면 액자("1997. 05. 12")
 *    - 정답: 0512 -> 복도 문(x=0, z=3) 개방
 * 3. [1학년 교실 사물함 자물쇠 - 3자리 숫자 바퀴]
 *    - 단서: 교무실 반 안내판(4반) + 복도 게시판(8번 사물함) + 1학년 교실 자리표(3번 분단)
 *    - 정답: [4, 8, 3] -> 사물함에서 '방송실 열쇠(radio_key)' 획득 (★ 획득 시 화면 얼굴 깜놀)
 * 4. [방송실 문 개방]
 *    - '방송실 열쇠(radio_key)' 사용 -> 방송실 문(x=3, z=3) 열기
 * 5. [방송실 음향 배전 레버 - 3단 레버]
 *    - 단서: 교무실 점검표("1번 위") + 복도 경고문("2번 아래") + 방송실 메모("3번 위")
 *    - 정답: [true, false, true] -> 방송실 보조등 점등 및 숨겨진 숫자("19") 노출
 * 6. [숙직실 문 개방 - 4자리 키패드]
 *    - 단서: 방송실 벽면 드러난 숫자("19") + 1학년 교실 벽면 표식 하단 숫자("94")
 *    - 정답: 1994 -> 숙직실 문(x=3, z=-3) 개방
 * 7. [숙직실 호출 벨 버튼 순서 입력]
 *    - 단서: 숙직실 책상 '야간 순찰 일지' ("3번 -> 1번 -> 4번 -> 2번 순으로 확인")
 *    - 정답: [2, 0, 3, 1] -> 금고 잠금 해제 (★ 완료 시 화면 얼굴 깜놀)
 * 8. [숙직실 금고 개방 및 최종 탈출]
 *    - 금고에서 '현관 카드키(gate_key)' 획득 -> 복도 북쪽 출구 단말기(x=1.5, z=-6) 작동 -> 탈출
 * ============================================================================
 */

import * as THREE from '../../vendor/three.module.js';
import { canvasTexture, mat, box, cylinder } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const ASSET_BASE = './src/themes/assets/school-nightmare';

export default {
  id: 'school-nightmare',
  level: '중',
  name: '밤의 구관 교사',
  desc: '방 5개 · 퍼즐 8개 · 학교 공포 깜놀 · 30~40분',
  author: 'Gemini',
  ready: true,
  goal: '밤의 구관 교사에서 빠져나가기',
  ambient: 'clocktower',
  maxHints: 3,
  scary: true,
  room: { minX: -6.2, maxX: 9.2, minZ: -6.2, maxZ: 6.2 },
  spawn: { x: -3.0, z: 4.5, yaw: 0 },
  rooms: [
    { name: '교무실', x0: -6, x1: 0, z0: 0, z1: 6 },
    { name: '1학년 교실', x0: -6, x1: 0, z0: -6, z1: 0 },
    { name: '중앙 복도', x0: 0, x1: 3, z0: -6, z1: 6 },
    { name: '방송실', x0: 3, x1: 9, z0: 0, z1: 6 },
    { name: '숙직실', x0: 3, x1: 9, z0: -6, z1: 0 },
  ],
  build,
};

function makeTextTex(w, h, bg, fg, lines, fontSize = 36) {
  return canvasTexture(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 6;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = fg;
    c.font = `bold ${fontSize}px sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const step = h / (lines.length + 1);
    lines.forEach((line, i) => {
      c.fillText(line, w / 2, step * (i + 1));
    });
  });
}

function makeSchoolDesk(x, z, woodMat, metalMat) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(box(0.85, 0.05, 0.55, woodMat, 0, 0.74, 0));
  for (const dx of [-0.38, 0.38]) {
    for (const dz of [-0.23, 0.23]) {
      g.add(box(0.04, 0.74, 0.04, metalMat, dx, 0.37, dz));
    }
  }
  return g;
}

function makeLockerCabinet(x, z, metalMat, darkMat) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(box(0.9, 1.75, 0.45, metalMat, 0, 0.875, 0));
  g.add(box(0.03, 1.65, 0.03, darkMat, 0, 0.875, 0.23));
  return g;
}

// 화이트데이 느낌의 서늘한 밤 학교 오르골/드론 배경음 합성기 (외부 파일 없이 Web Audio 사용)
function createNightSchoolAmbience() {
  const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioCtx) {
    return {
      pulseScareSound() {},
      dispose() {},
    };
  }

  let ac = null;
  let masterGain = null;
  let droneOsc = null;
  let noteTimer = null;
  let closed = false;

  const ensureContext = () => {
    if (closed) return null;
    if (!ac) {
      ac = new AudioCtx();
      masterGain = ac.createGain();
      masterGain.gain.value = 0.08;
      masterGain.connect(ac.destination);

      // 서늘한 저음 드론
      droneOsc = ac.createOscillator();
      const droneGain = ac.createGain();
      droneOsc.type = 'sine';
      droneOsc.frequency.value = 65.41; // C2
      droneGain.gain.value = 0.35;
      droneOsc.connect(droneGain);
      droneGain.connect(masterGain);
      droneOsc.start();

      // 느린 오르골 멜로디 단편 (화이트데이 학교 분위기 차용)
      const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25];
      let idx = 0;
      noteTimer = setInterval(() => {
        if (closed || !ac || ac.state !== 'running') return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[idx % notes.length], now);
        idx += 1;

        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.28, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 1.5);
      }, 1750);
    }
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    return ac;
  };

  if (typeof window !== 'undefined') {
    const unlockAudio = () => {
      ensureContext();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
  }

  return {
    pulseScareSound(intense = true) {
      const ctxAudio = ensureContext();
      if (!ctxAudio || !masterGain) return;
      const now = ctxAudio.currentTime;
      const osc = ctxAudio.createOscillator();
      const g = ctxAudio.createGain();
      osc.type = intense ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(intense ? 190 : 120, now);
      osc.frequency.exponentialRampToValueAtTime(intense ? 52 : 70, now + 0.45);

      g.gain.setValueAtTime(intense ? 0.65 : 0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.5);
    },
    dispose() {
      closed = true;
      if (noteTimer) clearInterval(noteTimer);
      try {
        if (droneOsc) droneOsc.stop();
      } catch (_) {}
      if (ac && typeof ac.close === 'function') {
        ac.close().catch(() => {});
      }
    },
  };
}

function build(ctx) {
  const H = 3.0;
  const B = builder(ctx, { H });

  const wallMat = mat(0xc4cbc5, { roughness: 0.9 });
  const floorMat = mat(0x7d7468, { roughness: 0.85 });
  const ceilMat = mat(0xadb4ae, { roughness: 0.95 });
  const woodMat = mat(0x5a3e28, { roughness: 0.72 });
  const metalMat = mat(0x4f585e, { roughness: 0.45, metalness: 0.6 });
  const darkMetal = mat(0x1f2326, { roughness: 0.5, metalness: 0.7 });

  const ambience = createNightSchoolAmbience();

  const state = {
    corridorUnlocked: false,
    lockerSolved: false,
    leversSolved: false,
    dutyUnlocked: false,
    seqSolved: false,
    scareHallwayEnter: false,
    scareRadioEnter: false,
    scareKeyGrab: false,
    shakeTime: 0,
    shakePower: 0,
  };

  const timers = [];
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  // --------------------------------------------------------------------------
  // 1. 풀스크린 귀신 얼굴 깜놀 오버레이 (로컬 PNG 경로 사용)
  // --------------------------------------------------------------------------
  let scareOverlay = null;
  let scareImg = null;
  let scareStyle = null;

  if (typeof document !== 'undefined') {
    scareStyle = document.createElement('style');
    scareStyle.textContent = `
      @keyframes schoolFaceFlash {
        0%   { opacity: 0; transform: scale(0.84); filter: contrast(1.8) brightness(1.25); }
        12%  { opacity: 1; transform: scale(1.08); filter: contrast(2.2) brightness(1.45); }
        25%  { opacity: 0.12; transform: scale(1.02); }
        38%  { opacity: 1; transform: scale(1.16); filter: contrast(2.4) brightness(1.2); }
        75%  { opacity: 0.95; transform: scale(1.24); }
        100% { opacity: 0; transform: scale(1.32); }
      }
      .school-face-active {
        display: flex !important;
        animation: schoolFaceFlash 0.54s cubic-bezier(0.15, 0.9, 0.25, 1) forwards;
      }
    `;
    document.head.appendChild(scareStyle);

    scareOverlay = document.createElement('div');
    Object.assign(scareOverlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '99999',
      backgroundColor: '#000000',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'none',
      overflow: 'hidden',
    });

    scareImg = document.createElement('img');
    scareImg.src = `${ASSET_BASE}/face_jumpscare.png`;
    scareImg.alt = '';
    Object.assign(scareImg.style, {
      width: '100vw',
      height: '100vh',
      objectFit: 'cover',
    });
    scareImg.onerror = () => {
      scareImg.style.display = 'none';
    };

    scareOverlay.appendChild(scareImg);
    document.body.appendChild(scareOverlay);
  }

  function showFaceJumpScare(targetLight, baseIntensity, ghostPlate = null) {
    ctx.sound.play('creak');
    ambience.pulseScareSound(Boolean(ctx.scare));
    if (!ctx.scare) return;

    ctx.sound.play('wrong');
    later(() => ctx.sound.play('wrong'), 110);
    later(() => ctx.sound.play('creak'), 220);

    state.shakeTime = 0.55;
    state.shakePower = 0.055;

    if (scareOverlay) {
      scareOverlay.classList.remove('school-face-active');
      void scareOverlay.offsetWidth;
      scareOverlay.classList.add('school-face-active');
      later(() => {
        if (scareOverlay) {
          scareOverlay.classList.remove('school-face-active');
          scareOverlay.style.display = 'none';
        }
      }, 560);
    }

    if (ghostPlate) {
      ghostPlate.visible = true;
      later(() => {
        ghostPlate.visible = false;
      }, 950);
    }

    if (targetLight) {
      targetLight.intensity = 0.01;
      later(() => { targetLight.intensity = baseIntensity * 2.0; }, 120);
      later(() => { targetLight.intensity = 0.01; }, 260);
      later(() => { targetLight.intensity = baseIntensity; }, 560);
    }
  }

  // --------------------------------------------------------------------------
  // 2. 바닥·천장·벽체
  // --------------------------------------------------------------------------
  B.floor(-6, -6, 9, 6, floorMat);
  B.floor(-6, -6, 9, 6, ceilMat, H, true);

  B.wall('x', 6, -6, 9, wallMat);
  B.wall('x', -6, -6, 9, wallMat);
  B.wall('z', -6, -6, 6, wallMat);
  B.wall('z', 9, -6, 6, wallMat);

  B.wall('x', 0, -6, 0, wallMat, [{ at: -3, w: 1.0, h: 2.2 }]);
  B.wall('z', 0, -6, 6, wallMat, [{ at: 3, w: 1.0, h: 2.2 }]);
  B.wall('z', 3, -6, 6, wallMat, [
    { at: 3, w: 1.0, h: 2.2 },
    { at: -3, w: 1.0, h: 2.2 },
  ]);
  B.wall('x', 0, 3, 9, wallMat);

  // --------------------------------------------------------------------------
  // 3. 조명 (방마다 1개, 그림자 1개만 사용)
  // --------------------------------------------------------------------------
  const addLight = (x, z, intensity = 1.1, shadow = false) => {
    const light = new THREE.PointLight(0xd4e0e6, intensity, 10.5, 1.55);
    light.position.set(x, H - 0.25, z);
    if (shadow) {
      light.castShadow = true;
      light.shadow.mapSize.set(512, 512);
    }
    ctx.scene.add(light);
    return light;
  };

  const lightFaculty = addLight(-3, 3, 1.15, true);
  const lightClass = addLight(-3, -3, 0.95, false);
  const lightHall = addLight(1.5, 0, 0.7, false);
  const lightRadio = addLight(6, 3, 0.18, false);
  const lightDuty = addLight(6, -3, 1.05, false);

  // --------------------------------------------------------------------------
  // 4. 3D 공간 귀신 실루엣 판 (로컬 PNG 텍스처)
  // --------------------------------------------------------------------------
  const texLoader = new THREE.TextureLoader();
  const loadGhostTex = (filename) => {
    const tex = texLoader.load(`${ASSET_BASE}/${filename}`);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const ghostHallway = B.plate(loadGhostTex('ghost_hallway.png'), 1.25, 2.1, 1.5, 1.05, -5.8, '+z');
  ghostHallway.visible = false;

  const ghostDoorway = B.plate(loadGhostTex('ghost_doorway.png'), 1.15, 2.0, 3.22, 1.0, 3.0, '+x');
  ghostDoorway.visible = false;

  const ghostCorner = B.plate(loadGhostTex('ghost_corner.png'), 1.2, 2.05, 8.8, 1.02, -0.4, '-x');
  ghostCorner.visible = false;

  // --------------------------------------------------------------------------
  // 5. 문 및 키패드
  // --------------------------------------------------------------------------
  const doorClass = B.door({
    axis: 'x',
    at: -3,
    fixed: 0,
    opensTo: -1,
    lock: { key: 'class_key' },
  });
  doorClass.name = '교실_문';
  B.sign('1학년 교실', -3, 2.38, 0.07, '+z');

  const doorHall = B.door({
    axis: 'z',
    at: 3,
    fixed: 0,
    opensTo: 1,
    lock: { when: () => state.corridorUnlocked },
  });
  doorHall.name = '복도_문';
  B.sign('중앙 복도', -0.07, 2.38, 3, '-x');

  const padHall = box(0.06, 0.28, 0.2, darkMetal, -0.09, 1.35, 2.2);
  padHall.name = '복도_키패드';
  ctx.scene.add(padHall);
  ctx.interact(padHall, {
    prompt: () => (state.corridorUnlocked ? null : '잠금장치 조작'),
    use: () => {
      ctx.ui.keypad({
        title: '구관 출입 키패드',
        length: 4,
        check: (code) => code === '0512',
        onSuccess: () => {
          state.corridorUnlocked = true;
          ctx.sound.play('unlock');
          ctx.ui.toast('잠금이 해제되었습니다.');
          ghostHallway.visible = true;
          later(() => { ghostHallway.visible = false; }, 1400);
        },
      });
    },
  });

  const doorRadio = B.door({
    axis: 'z',
    at: 3,
    fixed: 3,
    opensTo: 1,
    lock: { key: 'radio_key' },
  });
  doorRadio.name = '방송실_문';
  B.sign('방 송 실', 2.93, 2.38, 3, '-x');

  const doorDuty = B.door({
    axis: 'z',
    at: -3,
    fixed: 3,
    opensTo: 1,
    lock: { when: () => state.dutyUnlocked },
  });
  doorDuty.name = '숙직실_문';
  B.sign('숙 직 실', 2.93, 2.38, -3, '-x');

  const padDuty = box(0.06, 0.28, 0.2, darkMetal, 2.91, 1.35, -2.2);
  padDuty.name = '숙직실_키패드';
  ctx.scene.add(padDuty);
  ctx.interact(padDuty, {
    prompt: () => (state.dutyUnlocked ? null : '잠금장치 조작'),
    use: () => {
      ctx.ui.keypad({
        title: '숙직실 잠금장치',
        length: 4,
        check: (code) => code === '1994',
        onSuccess: () => {
          state.dutyUnlocked = true;
          ctx.sound.play('unlock');
          ctx.ui.toast('잠금이 해제되었습니다.');
          ghostCorner.visible = true;
          later(() => { ghostCorner.visible = false; }, 1200);
        },
      });
    },
  });

  // --------------------------------------------------------------------------
  // 6. 방별 학교 가구 및 퍼즐
  // --------------------------------------------------------------------------

  // === [방 1: 교무실] ===
  ctx.scene.add(box(2.2, 0.85, 0.85, woodMat, -4.2, 0.425, 2.5));
  ctx.collider(-5.3, -3.1, 2.075, 2.925);

  const classKey = keyMesh(0xd4af37);
  classKey.position.set(-4.4, 0.88, 2.45);
  classKey.name = '교실_열쇠';
  ctx.scene.add(classKey);
  B.item(classKey, { id: 'class_key', name: '황동 열쇠', icon: '🔑' });

  const noteFaculty = paperMesh('방송 점검표', -3.5, 0.86, 2.5);
  noteFaculty.name = '교무실_점검표';
  ctx.scene.add(noteFaculty);
  B.readable(
    noteFaculty,
    '서류 읽기',
    '[교내 방송 설비 점검표]\n\n1번 회로는 야간 안내 송출을 위해\n항상 위(가동) 위치에 고정할 것.\n나머지 회로는 복도 및 방송실 기록 확인.'
  );

  const plaqueTex = makeTextTex(512, 256, '#f2efe6', '#222222', [
    '구관 교사 준공 기념패',
    '1997. 05. 12',
  ], 34);
  B.plate(plaqueTex, 1.1, 0.55, -5.93, 1.75, 3.8, '+x');

  const classNoTex = makeTextTex(384, 256, '#e7ece8', '#1b3629', [
    '야간 자율학습 안내',
    '대상 학급 : 4반',
  ], 32);
  B.plate(classNoTex, 0.85, 0.55, -1.5, 1.75, 5.93, '-z');

  // === [방 2: 1학년 교실] ===
  const boardTex = makeTextTex(640, 320, '#233d30', '#eef4ee', [
    '출입 비밀번호 안내 메모',
    '구관 개교 월일 네 자리로 설정해 둠',
    '(교무실 벽면 기념패 확인)',
  ], 30);
  B.plate(boardTex, 1.8, 0.9, -3.0, 1.65, -5.93, '+z');

  ctx.scene.add(makeSchoolDesk(-4.6, -3.5, woodMat, metalMat));
  ctx.collider(-5.025, -4.175, -3.775, -3.225);

  const seatTex = makeTextTex(256, 128, '#ffffff', '#222222', ['좌석 배정 : 3번 분단'], 24);
  B.plate(seatTex, 0.6, 0.3, -4.6, 1.1, -5.93, '+z');

  const codeTailTex = makeTextTex(320, 512, '#f7f7f2', '#111111', [
    '시력 측정표',
    '기준 판독값',
    '번호 : 94',
  ], 34);
  B.plate(codeTailTex, 0.65, 1.0, -5.93, 1.65, -1.8, '+x');

  const lockerCab = B.cabinet({
    x: -1.4,
    z: -5.65,
    w: 1.0,
    h: 1.65,
    d: 0.45,
    face: '+z',
    glass: false,
    shelves: 2,
    lock: { when: () => state.lockerSolved },
  });
  lockerCab.name = '교실_사물함';
  ctx.collider(-1.9, -0.9, -5.9, -5.4);

  const wheelBox = box(0.36, 0.22, 0.08, darkMetal, -0.7, 1.25, -5.93);
  ctx.scene.add(wheelBox);
  const wheels = B.wheels({
    parent: wheelBox,
    n: 3,
    answer: [4, 8, 3],
    labels: ['학급', '사물함', '분단'],
    onSolve: () => {
      state.lockerSolved = true;
      ctx.sound.play('unlock');
      ctx.ui.toast('사물함 잠금이 풀렸습니다.');
    },
  });
  wheels.name = '사물함_자물쇠';

  const radioKey = keyMesh(0x8aa8bd);
  radioKey.position.set(0, 0.15, 0);
  radioKey.name = '방송실_열쇠';
  lockerCab.inside.add(radioKey);
  B.item(radioKey, {
    id: 'radio_key',
    name: '방송실 열쇠',
    icon: '🗝️',
    when: () => state.lockerSolved,
  });

  // === [방 3: 중앙 복도] ===
  const hallBoardTex = makeTextTex(512, 384, '#36433b', '#eef3ef', [
    '[복도 사물함 공지]',
    '지정 사물함 번호 : 8번',
    '2번 회로는 과열 방지를 위해',
    '항상 아래(차단) 상태로 둘 것.',
  ], 26);
  B.plate(hallBoardTex, 1.2, 0.85, 0.07, 1.65, -1.2, '+x');

  ctx.scene.add(makeLockerCabinet(1.5, 5.4, metalMat, darkMetal));
  ctx.collider(1.05, 1.95, 5.175, 5.625);

  ctx.scene.add(box(1.2, 2.3, 0.12, mat(0x2d5a3c), 1.5, 1.15, -5.92));
  B.sign('현 관 출 구', 1.5, 2.48, -5.93, '+z');

  const gateReader = box(0.18, 0.26, 0.06, darkMetal, 2.3, 1.3, -5.93);
  gateReader.name = '출구_단말기';
  ctx.scene.add(gateReader);
  ctx.interact(gateReader, {
    prompt: () => '카드 단말기 확인',
    use: () => {
      if (ctx.inv.has('gate_key')) {
        ctx.sound.play('unlock');
        ctx.ui.toast('출구 잠금이 해제되었습니다. 밖으로 나갑니다.');
        later(() => ctx.finish(), 900);
      } else {
        ctx.ui.toast('출입 카드키가 필요합니다.');
      }
    },
  });

  // === [방 4: 방송실] ===
  ctx.scene.add(box(1.8, 0.8, 0.75, woodMat, 7.2, 0.4, 4.2));
  ctx.collider(6.3, 8.1, 3.825, 4.575);

  const radioNoteTex = makeTextTex(420, 260, '#cfd4ce', '#2b1d1d', [
    '불이 꺼져서 아무것도 안 보여...',
    '3번 회로를 다시 위(가동)로',
    '올려 주면 좋겠어.',
  ], 26);
  B.plate(radioNoteTex, 0.95, 0.6, 8.93, 1.55, 2.2, '-x');

  const panelBox = box(0.6, 0.5, 0.12, metalMat, 5.8, 1.4, 0.08);
  ctx.scene.add(panelBox);
  const levers = B.levers({
    parent: panelBox,
    answer: [true, false, true],
    onSolve: () => {
      if (state.leversSolved) return;
      state.leversSolved = true;
      ctx.sound.play('unlock');
      lightRadio.intensity = 1.4;
      hiddenPlate.visible = true;
      ctx.ui.toast('방송실 보조등이 켜지며 벽면 글씨가 드러납니다.');
    },
  });
  levers.name = '방송실_레버';

  const hiddenTex = makeTextTex(380, 220, '#d8ddd6', '#1e3f66', [
    '[조명 반사 표식]',
    '숙직실 앞자리 : 19',
  ], 30);
  const hiddenPlate = B.plate(hiddenTex, 0.9, 0.5, 6.0, 1.75, 5.93, '-z');
  hiddenPlate.visible = false;

  // === [방 5: 숙직실] ===
  ctx.scene.add(box(2.0, 0.78, 0.9, woodMat, 6.5, 0.39, -4.5));
  ctx.collider(5.5, 7.5, -4.95, -4.05);

  const noteDuty = paperMesh('야간 순찰 일지', 6.1, 0.80, -4.4);
  noteDuty.name = '숙직실_일지';
  ctx.scene.add(noteDuty);
  B.readable(
    noteDuty,
    '일지 읽기',
    '[숙직실 야간 순찰 일지]\n\n금고 해제 전 호출 벨 버튼을\n아래 순서대로 눌러 확인할 것.\n\n1단계 : 3번 버튼\n2단계 : 1번 버튼\n3단계 : 4번 버튼\n4단계 : 2번 버튼'
  );

  const btnPanel = box(1.2, 0.45, 0.1, darkMetal, 6.5, 1.45, -5.93);
  ctx.scene.add(btnPanel);
  const buttons = [];
  for (let i = 0; i < 4; i++) {
    const btn = box(0.16, 0.16, 0.08, mat(0x9e3b33), -0.39 + i * 0.26, 0, 0.06);
    btn.name = `호출벨_${i + 1}`;
    btnPanel.add(btn);
    buttons.push(btn);
  }

  B.sequence({
    buttons,
    answer: [2, 0, 3, 1],
    onSolve: () => {
      if (state.seqSolved) return;
      state.seqSolved = true;
      ctx.sound.play('unlock');
      ctx.ui.toast('숙직실 금고가 열렸습니다.');
      showFaceJumpScare(lightDuty, 1.05, ghostCorner);
    },
  });

  const safeCab = B.cabinet({
    x: 8.3,
    z: -4.5,
    w: 0.8,
    h: 0.9,
    d: 0.7,
    face: '-x',
    glass: false,
    shelves: 1,
    lock: { when: () => state.seqSolved },
  });
  safeCab.name = '숙직실_금고';
  ctx.collider(7.95, 8.65, -4.85, -4.15);

  const gateKey = box(0.18, 0.015, 0.12, mat(0x2a6fdb), 0, 0.05, 0);
  gateKey.name = '현관_카드키';
  safeCab.inside.add(gateKey);
  B.item(gateKey, {
    id: 'gate_key',
    name: '현관 카드키',
    icon: '💳',
    when: () => state.seqSolved,
  });

  // --------------------------------------------------------------------------
  // 7. 힌트, 위치/획득 기반 깜놀 트리거 및 정리
  // --------------------------------------------------------------------------
  return {
    hint() {
      if (!ctx.inv.has('class_key') && !state.corridorUnlocked) {
        return '교무실 책상 위에서 열쇠와 방송 점검표를 먼저 확인해 보세요.';
      }
      if (!state.corridorUnlocked) {
        return '1학년 교실 칠판 메모와 교무실 기념패 날짜를 합쳐 복도 키패드를 풀어 보세요.';
      }
      if (!state.lockerSolved && !ctx.inv.has('radio_key')) {
        return '교무실 반 번호, 복도 사물함 번호, 1학년 교실 분단 번호를 사물함 자물쇠에 맞춰 보세요.';
      }
      if (!ctx.inv.has('radio_key') && !state.leversSolved) {
        return '사물함에서 방송실 열쇠를 챙겨 복도 동남쪽 방송실로 이동하세요.';
      }
      if (!state.leversSolved) {
        return '교무실 점검표, 복도 공지사항, 방송실 메모에 적힌 각 회로의 방향대로 레버를 조작하세요.';
      }
      if (!state.dutyUnlocked) {
        return '방송실 벽면에 드러난 숫자와 1학년 교실 시력 측정표 번호를 합쳐 숙직실 문을 여세요.';
      }
      if (!state.seqSolved) {
        return '숙직실 책상 위 야간 순찰 일지에 적힌 순서대로 호출 벨 버튼을 누르세요.';
      }
      if (!ctx.inv.has('gate_key')) {
        return '잠금이 풀린 숙직실 금고 안에서 현관 카드키를 꺼내세요.';
      }
      return '중앙 복도 북쪽 끝에 있는 현관 출구 단말기를 작동시켜 탈출하세요.';
    },

    update(dt) {
      if (!state.scareKeyGrab && ctx.inv.has('radio_key')) {
        state.scareKeyGrab = true;
        showFaceJumpScare(lightClass, 0.95, null);
      }

      if (ctx.player) {
        const px = ctx.player.position.x;
        const pz = ctx.player.position.z;

        if (!state.scareHallwayEnter && px > 0.3 && px < 2.7 && pz > 1.2 && pz < 4.5) {
          state.scareHallwayEnter = true;
          showFaceJumpScare(lightHall, 0.7, ghostHallway);
        }

        if (!state.scareRadioEnter && px > 3.4 && pz > 0.5 && pz < 5.5) {
          state.scareRadioEnter = true;
          showFaceJumpScare(lightRadio, state.leversSolved ? 1.4 : 0.18, ghostDoorway);
        }
      }

      if (state.shakeTime > 0 && ctx.camera) {
        state.shakeTime = Math.max(0, state.shakeTime - dt);
        ctx.camera.position.x += (Math.random() - 0.5) * state.shakePower;
        ctx.camera.position.y += (Math.random() - 0.5) * state.shakePower;
      }
    },

    dispose() {
      ambience.dispose();
      timers.forEach((id) => clearTimeout(id));
      if (scareOverlay && scareOverlay.parentNode) {
        scareOverlay.parentNode.removeChild(scareOverlay);
      }
      if (scareStyle && scareStyle.parentNode) {
        scareStyle.parentNode.removeChild(scareStyle);
      }
    },
  };
}