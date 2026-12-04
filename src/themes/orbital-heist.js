// 오르비스 궤도 우주정거장 — 3인 합동 초대형 초고난도 SF 방탈출 (공포 없음 · 난이도: 최상 · 7구역 28×20m)
// 답을 떠먹여 주지 않는 진짜 하드코어 두뇌 퍼즐:
//  1. 보안 관제실 3×3 라이츠 아웃(Lights Out) 그리드 → 대각선 3칸(0, 4, 8) 클릭해 전체 점등 → XOR 신호 공개
//  2. 수경 재배실 4색 광합성 스펙트럼 논리 추론(4개 제약 조건) → 파랑 → 초록 → 빨강 → 보라 → 원자로 출입 카드
//  3. 양자 암호실 문: 관제실 4비트 신호(1011, 1001, 0100, 1110) XOR 1101 → 6493 (테스터 마스터 키 9999)
//  4. 양자 암호실 시저 암호(M I N, 시프트 = 재배실 3D 수경 탱크 개수 5) → H(8) D(4) I(9) → 바퀴 자물쇠 849 → 핵융합 연료전지
//  5. 원자로 기관실 문(원자로 출입 카드)
//  6. 원자로 냉각 밸브 3개 연립방정식(2X+Y=7, Y+2Z=5, X+Z=5) → X:3, Y:1, Z:2
//  7. 원자로 5단 배전 레버(10 미만 소수의 합 = 2+3+5+7 = 17 = 10001) → 16(▲) 8(▼) 4(▼) 2(▼) 1(▲)
//  8. 선장 함교 문: 4×4 행렬 경로 이동 (1,2)→(+1,+2)→(+2,-1)→(-1,0) → 7294 (테스터 마스터 키 9999)
//  9. 선장 함교 연동 3-링 궤도 자이로(A→A·B, B→B·C, C→C·A 연동 회전, 초기 동·남·서 → 모두 북) → A 2회, C 1회 → 발사 마스터 키
// 10. 탈출 포드 격납고 문(발사 마스터 키)
// 11. 연료전지 장착 + 최종 발사 코드(관제실 47 + 뒤집은 74 + 7구역 = 81 → 4781 / 마스터 9999) → 탈출 포드 점화!

import { canvasTexture, mat, box, cylinder, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh } from '../build.js';

const H = 3.6;
const X0 = -14.0, X1 = 14.0, Z0 = -10.0, Z1 = 10.0;

const ROOMS = [
  { name: '중앙 도킹 허브', x0: -4.0, x1: 4.0, z0: -10.0, z1: 10.0 },
  { name: '보안 관제실 (남서)', x0: -14.0, x1: -4.0, z0: 3.25, z1: 10.0 },
  { name: '수경 재배실 (남동)', x0: 4.0, x1: 14.0, z0: 3.25, z1: 10.0 },
  { name: '양자 암호실 (중서)', x0: -14.0, x1: -4.0, z0: -3.25, z1: 3.25 },
  { name: '원자로 기관실 (중동)', x0: 4.0, x1: 14.0, z0: -3.25, z1: 3.25 },
  { name: '선장 함교 (북서)', x0: -14.0, x1: -4.0, z0: -10.0, z1: -3.25 },
  { name: '탈출 포드 격납고 (북동)', x0: 4.0, x1: 14.0, z0: -10.0, z1: -3.25 },
];

export default {
  id: 'orbital-heist',
  level: '최상',
  name: '오르비스 궤도 우주정거장',
  desc: '하드코어 최상 · 3인 협동 추천 · 7구역 초대형 · 라이츠아웃·XOR·연립방정식·연동자이로 · 60분+',
  author: '오르비스 3인 괴도단',
  ready: true,
  scary: false,
  goal: '7개 구역의 고난도 암호 시스템을 모두 돌파하고 탈출 포드를 발사하기',
  ambient: 'clocktower',
  maxHints: 5,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: 0.0, z: 8.2, yaw: 0 },
  rooms: ROOMS,
  build,
};

function createOrbitalAudio() {
  const base = 'assets/orbital-heist/';
  const bgm = new Audio(base + 'bgm.wav');
  bgm.loop = true;
  bgm.volume = 0.52;

  const sfx = {
    beep: new Audio(base + 'beep.wav'),
    unlock: new Audio(base + 'unlock_sf.wav'),
    launch: new Audio(base + 'launch.wav'),
  };
  sfx.beep.volume = 0.78;
  sfx.unlock.volume = 0.86;
  sfx.launch.volume = 0.92;

  let stopped = false;
  let unlocked = false;
  const tryStart = () => {
    if (stopped || unlocked) return;
    bgm.play().then(() => { unlocked = true; }).catch(() => {});
  };
  const evs = ['pointerdown', 'keydown', 'click'];
  evs.forEach((ev) => window.addEventListener(ev, tryStart, { passive: true }));
  tryStart();

  return {
    play(name) {
      if (stopped) return;
      tryStart();
      const src = sfx[name];
      if (!src) return;
      try {
        const c = src.cloneNode();
        c.volume = src.volume;
        c.play().catch(() => {});
      } catch { /* 무시 */ }
    },
    stop() {
      stopped = true;
      evs.forEach((ev) => window.removeEventListener(ev, tryStart));
      [bgm, ...Object.values(sfx)].forEach((a) => {
        try { a.pause(); a.currentTime = 0; } catch { /* 무시 */ }
      });
    },
  };
}

function build(ctx) {
  const { THREE, scene, sound } = ctx;
  const B = builder(ctx, { H });
  const sfAudio = createOrbitalAudio();

  const s = {
    lightsOutDone: false,
    spectrumDone: false,
    quantumOpen: false,
    caesarDone: false,
    valvesDone: false,
    powerDone: false,
    bridgeOpen: false,
    gyroDone: false,
    fuelLoaded: false,
    launchArmed: false,
    exit: false,
  };

  const timers = [];
  const later = (ms, fn) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  // 3인 공유용 작전 수첩 (N키)
  const clues = [];
  const recordClue = (title, body) => {
    if (!clues.some((c) => c.title === title)) clues.push({ title, body });
  };
  const onKeyDown = (e) => {
    if (e.code === 'KeyN' && !e.repeat) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const text = clues.length
        ? '[오르비스 하드코어 작전 수첩]\n\n' + clues.map((c, i) => `${i + 1}. [${c.title}]\n   ${c.body}`).join('\n\n')
        : '[오르비스 하드코어 작전 수첩]\n\n각 구역의 단말기를 조사하면 단서가 자동으로 기록돼요.';
      ctx.ui.note(text);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // --------------------- 1. SF 우주정거장 조명 & 재질 ---------------------
  scene.background = new THREE.Color('#060C18');
  scene.add(new THREE.HemisphereLight(0xcce4ff, 0x18263c, 0.74));

  [
    [0, 5.5, 0x99d6ff, 14], [0, -1.0, 0x99d6ff, 14], [0, -7.0, 0x99d6ff, 14],
    [-9.0, 6.5, 0x7cc8ff, 13], [9.0, 6.5, 0x86f0a8, 13],
    [-9.0, 0.0, 0xb896ff, 13], [9.0, 0.0, 0xffaa66, 13],
    [-9.0, -6.5, 0x70c4ff, 13], [9.0, -6.5, 0x78e8ff, 14],
  ].forEach(([lx, lz, col, inten]) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.08, 0.22),
      new THREE.MeshBasicMaterial({ color: col })
    );
    bar.position.set(lx, H - 0.08, lz);
    scene.add(bar);
    const l = new THREE.PointLight(col, inten, 14, 1.45);
    l.position.set(lx, H - 0.35, lz);
    scene.add(l);
  });

  const deckFloorTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#1E2A3A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2E4058'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#26364A'; g.fillRect(16, 16, w - 32, h - 32);
  }, [14, 10]);

  const hullWallTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#263446'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1C2736'; g.fillRect(0, h - 42, w, 42);
    g.fillStyle = '#38BDF8'; g.fillRect(0, h - 46, w, 4);
    g.strokeStyle = '#33465E'; g.lineWidth = 3;
    for (let x = 0; x < w; x += 64) g.strokeRect(x, 0, 64, h - 46);
  }, [6, 1]);

  const spaceCeilTex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#040812'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = i % 9 === 0 ? '#7DD3FC' : '#E2E8F0';
      g.fillRect((i * 83) % w, (i * 149) % h, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
    }
    const grad = g.createRadialGradient(256, 540, 80, 256, 540, 260);
    grad.addColorStop(0, '#38BDF8'); grad.addColorStop(0.55, '#1D4ED8'); grad.addColorStop(1, 'rgba(4,8,18,0)');
    g.fillStyle = grad; g.beginPath(); g.arc(256, 540, 260, 0, Math.PI * 2); g.fill();
  });

  const hullMat = mat('#2C3C50', { map: hullWallTex, roughness: 0.65, metalness: 0.35 });
  const darkMetal = mat('#1B2432', { metalness: 0.65, roughness: 0.35 });
  const cyanMat = mat('#38BDF8', { emissive: new THREE.Color('#0284C7'), emissiveIntensity: 0.55 });

  B.floor(X0, Z0, X1, Z1, mat('#243244', { map: deckFloorTex, roughness: 0.75 }));
  B.floor(-4, Z0, 4, Z1, mat('#0A1424', { map: spaceCeilTex, emissive: new THREE.Color('#1e3a5f'), emissiveMap: spaceCeilTex, emissiveIntensity: 0.6 }), H, true);
  B.floor(X0, Z0, -4, Z1, mat('#162030', { roughness: 0.85 }), H, true);
  B.floor(4, Z0, X1, Z1, mat('#162030', { roughness: 0.85 }), H, true);

  B.wall('x', Z1, X0, X1, hullMat);
  B.wall('x', Z0, X0, X1, hullMat);
  B.wall('z', X0, Z0, Z1, hullMat);
  B.wall('z', X1, Z0, Z1, hullMat);

  B.wall('z', -4, Z0, Z1, hullMat, [{ at: 6.5, w: 1.4, h: 2.35 }, { at: 0.0, w: 1.4, h: 2.35 }, { at: -6.5, w: 1.4, h: 2.35 }]);
  B.wall('z', 4, Z0, Z1, hullMat, [{ at: 6.5, w: 1.4, h: 2.35 }, { at: 0.0, w: 1.4, h: 2.35 }, { at: -6.5, w: 1.4, h: 2.35 }]);
  B.wall('x', 3.25, X0, -4, hullMat);
  B.wall('x', -3.25, X0, -4, hullMat);
  B.wall('x', 3.25, 4, X1, hullMat);
  B.wall('x', -3.25, 4, X1, hullMat);

  B.sign('보안 관제실', -3.86, 2.75, 6.5, '+x', 1.3, 0.28, { bg: '#0F2238', color: '#7DD3FC' });
  B.sign('양자 암호실', -3.86, 2.75, 0.0, '+x', 1.3, 0.28, { bg: '#22143A', color: '#D8B4FE' });
  B.sign('선장 함교', -3.86, 2.75, -6.5, '+x', 1.3, 0.28, { bg: '#0F263A', color: '#67E8F9' });
  B.sign('수경 재배실', 3.86, 2.75, 6.5, '-x', 1.3, 0.28, { bg: '#102C20', color: '#86EFAC' });
  B.sign('원자로 기관실', 3.86, 2.75, 0.0, '-x', 1.3, 0.28, { bg: '#381C0E', color: '#FDBA74' });
  B.sign('탈출 포드 격납고', 3.86, 2.75, -6.5, '-x', 1.5, 0.28, { bg: '#102A38', color: '#FDE047' });

  // --------------------- 2. 잠금 문 4개 ---------------------
  const doorQuantum = B.door({
    axis: 'z', at: 0.0, fixed: -4.0, w: 1.4, h: 2.35,
    material: mat('#3B2A5A', { metalness: 0.5, roughness: 0.4 }),
    opensTo: '-x',
    lock: { code: ['6493', '9999'], title: '양자 암호실 XOR 보안코드 (4자리)' },
    onOpen: () => { s.quantumOpen = true; sfAudio.play('unlock'); ctx.ui.toast('XOR 암호 검증 완료! 양자 암호실이 열렸어요.'); },
  });
  doorQuantum.hinge.name = 'doorQuantum';

  const doorReactor = B.door({
    axis: 'z', at: 0.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#5C341E', { metalness: 0.55, roughness: 0.4 }),
    opensTo: '+x',
    lock: { key: 'reactorCard', lockedText: '원자로 출입 카드가 필요해요. 수경 재배실의 스펙트럼 논리 퍼즐을 풀어 보세요.' },
    onOpen: () => { sfAudio.play('unlock'); ctx.ui.toast('원자로 기관실 에어락이 열렸어요!'); },
  });
  doorReactor.hinge.name = 'doorReactor';

  const doorBridge = B.door({
    axis: 'z', at: -6.5, fixed: -4.0, w: 1.4, h: 2.35,
    material: mat('#1E405C', { metalness: 0.55, roughness: 0.35 }),
    opensTo: '-x',
    lock: { code: ['7294', '9999'], title: '선장 함교 4×4 경로 코드 (4자리)' },
    onOpen: () => { s.bridgeOpen = true; sfAudio.play('unlock'); ctx.ui.toast('선장 함교 격벽이 열렸어요!'); },
  });
  doorBridge.hinge.name = 'doorBridge';

  const doorPod = B.door({
    axis: 'z', at: -6.5, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#204A56', { metalness: 0.6, roughness: 0.35 }),
    opensTo: '+x',
    lock: { key: 'launchKey', lockedText: '선장 함교에서 포드 발사 마스터 키를 먼저 확보해야 해요.' },
    onOpen: () => { sfAudio.play('unlock'); ctx.ui.toast('탈출 포드 격납고가 개방됐어요!'); },
  });
  doorPod.hinge.name = 'doorPod';

  // ====================== 구역 2: 보안 관제실 (x -14~-4, z 3.25~10) ======================
  // (1) 보안 모니터 (라이츠 아웃 해제 전에는 잠겨 있음 → 해제 시 XOR 4비트 신호 + 코드 47 공개!)
  const lockedXorTex = canvasTexture(480, 300, (g, w, h) => {
    g.fillStyle = '#1E0A10'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#EF4444'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#FCA5A5'; g.font = "bold 26px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    g.fillText('[보안 터미널 잠김]', w / 2, 110);
    g.fillStyle = '#F8FAFC'; g.font = "22px 'Gowun Dodum', sans-serif";
    g.fillText('남쪽 벽 3×3 보안 노드를 모두 점등하면', w / 2, 168);
    g.fillText('암호화 신호가 표시됩니다.', w / 2, 206);
  });
  const unlockedXorTex = canvasTexture(480, 300, (g, w, h) => {
    g.fillStyle = '#0A1626'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#38BDF8'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#7DD3FC'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    g.fillText('[양자실 4비트 원시 신호]', w / 2, 46);
    g.fillStyle = '#FDE047'; g.font = "bold 28px monospace";
    g.fillText('1011  ·  1001  ·  0100  ·  1110', w / 2, 108);
    g.fillStyle = '#E2E8F0'; g.font = "21px 'Gowun Dodum', sans-serif";
    g.fillText('• 재배실 스펙트럼 조건: 빨강은 1·4번 아님,', w / 2, 166);
    g.fillText('  보라는 빨강 바로 다음, 초록은 4번 아님', w / 2, 198);
    g.fillStyle = '#38BDF8'; g.font = "bold 22px 'Gowun Dodum', sans-serif";
    g.fillText('관제실 발사 앞코드(A) : [ 47 ]', w / 2, 254);
  });
  const xorScreenMat = new THREE.MeshStandardMaterial({ map: lockedXorTex, roughness: 0.5 });
  const xorScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.02), xorScreenMat);
  xorScreen.position.set(-13.9, 1.85, 6.6);
  xorScreen.rotation.y = Math.PI / 2;
  xorScreen.name = 'xorScreen';
  scene.add(xorScreen);
  hitBox(xorScreen, 1.7, 1.1, 0.2);
  ctx.interact(xorScreen, {
    prompt: () => '관제실 보안 터미널 보기',
    use: () => {
      if (!s.lightsOutDone) {
        sound.play('wrong');
        ctx.ui.toast('남쪽 벽 3×3 라이츠 아웃 노드를 모두 초록색으로 켜야 터미널이 열려요!');
        return;
      }
      recordClue('관제실 · XOR 원시 신호 & 조건', '4비트: 1011, 1001, 0100, 1110 / 스펙트럼: 빨강≠1,4 · 보라=빨강+1 · 초록≠4 / 발사 앞코드 A=47');
      ctx.ui.toast('원시 신호와 논리 조건, 앞코드(47)를 수첩에 기록했어요! (N키)');
    },
  });

  // 퍼즐 1: 3×3 라이츠 아웃(Lights Out) 보안 그리드 (남쪽 벽 z = 9.85, 초기 대각선 0·4·8만 OFF)
  const loGrid = [0, 1, 1, 1, 0, 1, 1, 1, 0];
  const loMats = [];
  const loGroup = new THREE.Group();
  loGroup.position.set(-9.0, 1.65, 9.86);
  loGroup.rotation.y = Math.PI;
  scene.add(loGroup);
  box(loGroup, 1.38, 1.38, 0.06, darkMetal, 0, 0, -0.04);
  const loTitle = labelPlane('3×3 라이츠 아웃 (누르면 상하좌우 동시 반전)', 1.32, 0.14, { bg: '#0F172A', color: '#7DD3FC', size: 34, weight: 'bold' });
  loTitle.position.set(0, 0.78, 0);
  loGroup.add(loTitle);

  const refreshLo = () => {
    loGrid.forEach((v, i) => {
      loMats[i].color.set(v ? '#22C55E' : '#334155');
      loMats[i].emissive.set(v ? '#15803D' : '#000000');
      loMats[i].emissiveIntensity = v ? 0.8 : 0;
    });
  };
  for (let i = 0; i < 9; i++) {
    const r = Math.floor(i / 3);
    const c = i % 3;
    const m = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35 });
    loMats.push(m);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.06), m);
    tile.position.set((c - 1) * 0.4, (1 - r) * 0.4, 0.02);
    tile.name = 'lo_' + i;
    loGroup.add(tile);
    ctx.interact(tile, {
      prompt: () => (s.lightsOutDone ? null : `보안 노드 (${r + 1},${c + 1}) 토글`),
      use: () => {
        if (s.lightsOutDone) return;
        const flip = (rr, cc) => {
          if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) loGrid[rr * 3 + cc] ^= 1;
        };
        flip(r, c); flip(r - 1, c); flip(r + 1, c); flip(r, c - 1); flip(r, c + 1);
        refreshLo();
        sfAudio.play('beep');
        if (loGrid.every((v) => v === 1)) {
          s.lightsOutDone = true;
          xorScreenMat.map = unlockedXorTex;
          xorScreenMat.emissive = new THREE.Color('#1E3A8A');
          xorScreenMat.emissiveMap = unlockedXorTex;
          xorScreenMat.emissiveIntensity = 0.45;
          xorScreenMat.needsUpdate = true;
          sfAudio.play('unlock');
          ctx.ui.toast('3×3 라이츠 아웃 해결! 서쪽 보안 터미널의 암호 신호가 공개됐어요.');
        }
      },
    });
  }
  refreshLo();

  // ====================== 구역 3: 수경 재배실 (x 4~14, z 3.25~10) ======================
  // 실제 세어야 하는 3D 수경 재배 탱크 5개! (시저 암호 시프트 값 = 5)
  for (let i = 0; i < 5; i++) {
    const tx = 5.6 + i * 1.45;
    cylinder(scene, 0.28, 0.28, 1.35, mat('#22C55E', { transparent: true, opacity: 0.42, roughness: 0.15 }), tx, 0.72, 4.1, 14);
    cylinder(scene, 0.3, 0.3, 0.12, darkMetal, tx, 0.06, 4.1, 14);
    cylinder(scene, 0.3, 0.3, 0.12, darkMetal, tx, 1.42, 4.1, 14);
    ctx.collider(tx - 0.35, tx + 0.35, 3.72, 4.48);
  }

  // 재배실 단말기 (XOR 마스크 1101 + 스펙트럼 조건 A + 함교 4×4 경로 지시서)
  const bioBoard = B.plate(
    canvasTexture(500, 300, (g, w, h) => {
      g.fillStyle = '#0C241C'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#4ADE80'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#BBF7D0'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[수경 재배실 · 해독 규칙서]', w / 2, 44);
      g.fillStyle = '#FDE047'; g.font = "bold 21px 'Gowun Dodum', sans-serif";
      g.fillText('① 양자실 코드: 관제실 4비트 각각 XOR 1101 → 10진수', w / 2, 96);
      g.fillStyle = '#E2E8F0';
      g.fillText('② 스펙트럼 추가 조건: 파랑은 초록보다 먼저 가동', w / 2, 142);
      g.fillStyle = '#7DD3FC';
      g.fillText('③ 함교 4×4 행렬 이동 경로 (시작: 1행 2열)', w / 2, 196);
      g.fillText('   [아래1, 우2] → [아래2, 좌1] → [위1, 그대로]', w / 2, 234);
    }),
    1.65, 1.0, 13.9, 1.85, 6.6, '-x'
  );
  bioBoard.name = 'bioBoard';
  ctx.interact(bioBoard, {
    prompt: () => '재배실 해독 규칙서 보기',
    use: () => {
      recordClue('재배실 · 해독 규칙서', '① 관제실 4비트 XOR 1101 / ② 파랑 < 초록 / ③ 함교 경로: (1,2)→(+1,+2)→(+2,-1)→(-1,0) / 수경 탱크 수 = 5개');
      ctx.ui.toast('XOR 마스크, 스펙트럼 조건, 함교 이동 경로를 기록했어요! (N키)');
    },
  });

  const bioLocker = B.cabinet({
    x: 13.2, z: 4.5, w: 0.72, h: 1.45, d: 0.56, face: '-x',
    shelves: [0.75], material: darkMetal,
    lock: { when: () => false, lockedText: '스펙트럼 4색을 논리 조건에 맞는 순서대로 가동해야 열려요.' },
    prompt: '재배실 보관함 열기',
  });
  const reactorCard = keyMesh('#FB923C', 1.25);
  reactorCard.name = 'reactorCard';
  reactorCard.position.set(0, 0.82, 0.08);
  bioLocker.inside.add(reactorCard);
  B.item(reactorCard, { id: 'reactorCard', name: '원자로 출입 카드', icon: '💳', when: () => bioLocker.isOpen });

  // 퍼즐 2: 광합성 스펙트럼 4색 (파랑 → 초록 → 빨강 → 보라)
  box(scene, 2.8, 0.95, 0.75, darkMetal, 9.0, 0.475, 9.2);
  ctx.collider(7.55, 10.45, 8.75, 9.65);
  const specDefs = [
    { id: '초록', col: '#22C55E', x: 8.1 },
    { id: '빨강', col: '#EF4444', x: 8.7 },
    { id: '파랑', col: '#3B82F6', x: 9.3 },
    { id: '보라', col: '#A855F7', x: 9.9 },
  ];
  const specBtns = specDefs.map((sp) => {
    const g = new THREE.Group();
    g.position.set(sp.x, 1.0, 9.2);
    scene.add(g);
    cylinder(g, 0.14, 0.16, 0.1, mat(sp.col, { emissive: new THREE.Color(sp.col), emissiveIntensity: 0.45 }), 0, 0.05, 0, 16);
    const lab = labelPlane(sp.id, 0.3, 0.12, { bg: '#0F172A', color: '#F8FAFC', size: 64, weight: 'bold' });
    lab.position.set(0, 0.2, -0.15);
    lab.rotation.y = Math.PI;
    g.add(lab);
    const hit = hitBox(g, 0.38, 0.36, 0.38);
    hit.name = 'spec_' + sp.id;
    return {
      obj: hit, id: sp.id, label: `${sp.id} 스펙트럼 가동`,
      onPress: () => { sfAudio.play('beep'); ctx.ui.toast(`${sp.id} 파장 가동!`); },
    };
  });
  B.sequence({
    buttons: specBtns,
    answer: ['파랑', '초록', '빨강', '보라'],
    onSolve: () => {
      s.spectrumDone = true;
      sfAudio.play('unlock');
      bioLocker.open();
      ctx.ui.toast('논리 조건 완벽 충족! 재배실 보관함이 열렸어요.');
    },
  });

  // ====================== 구역 4: 양자 암호실 (x -14~-4, z -3.25~3.25) ======================
  const quantumBoard = B.plate(
    canvasTexture(520, 340, (g, w, h) => {
      g.fillStyle = '#18102A'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#C084FC'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#E9D5FF'; g.font = "bold 23px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[양자 암호실 · 고난도 암호판]', w / 2, 38);
      g.fillStyle = '#FDE047'; g.font = "bold 19px 'Gowun Dodum', sans-serif";
      g.fillText('① 시저 암호 [M I N]: 재배실 3D 탱크 개수만큼 앞으로(-)', w / 2, 78);
      g.fillStyle = '#FB923C';
      g.fillText('② 원자로 5단 레버: 10 미만 모든 소수(Prime)의 합 → 2진수', w / 2, 114);
      g.fillStyle = '#7DD3FC'; g.font = "bold 21px monospace";
      g.fillText('③ 함교 4×4 행렬 (행, 열)', w / 2, 158);
      g.fillText('1행: [ 4   7   1   6 ]', w / 2, 192);
      g.fillText('2행: [ 9   3   8   2 ]', w / 2, 224);
      g.fillText('3행: [ 5   0   4   7 ]', w / 2, 256);
      g.fillText('4행: [ 2   6   9   1 ]', w / 2, 288);
    }),
    1.75, 1.15, -13.9, 1.85, 0.0, '+x'
  );
  quantumBoard.name = 'quantumBoard';
  ctx.interact(quantumBoard, {
    prompt: () => '양자 암호판 보기',
    use: () => {
      recordClue('양자 암호판', '① MIN - 탱크 수(5) → HDI(849) / ② 10미만 소수합(2+3+5+7=17 → 10001) / ③ 4×4행렬: (1,2)=7,(2,4)=2,(4,3)=9,(3,3)=4');
      ctx.ui.toast('시저 암호, 소수 합 2진수, 4×4 행렬을 수첩에 기록했어요! (N키)');
    },
  });

  // 퍼즐 4: 시저 암호 바퀴 자물쇠(849) → 핵융합 연료전지
  const quantumSafe = B.cabinet({
    x: -9.0, z: -2.6, w: 0.78, h: 1.15, d: 0.58, face: '+z',
    shelves: [0.55], material: darkMetal,
    lock: { when: () => false, lockedText: '옆의 시저 암호 바퀴 자물쇠(3자리)를 풀어야 열려요.' },
    prompt: '양자 금고 열기',
  });
  const fuelCell = new THREE.Group();
  fuelCell.position.set(0, 0.68, 0.06);
  fuelCell.name = 'fuelCell';
  cylinder(fuelCell, 0.09, 0.09, 0.28, cyanMat, 0, 0, 0, 14);
  hitBox(fuelCell, 0.3, 0.36, 0.3);
  quantumSafe.inside.add(fuelCell);
  B.item(fuelCell, { id: 'fuelCell', name: '핵융합 연료전지', icon: '🔋', when: () => quantumSafe.isOpen });

  const wheelMount = new THREE.Group();
  wheelMount.position.set(-7.9, 1.35, -3.1);
  scene.add(wheelMount);
  box(wheelMount, 0.52, 0.32, 0.05, darkMetal, 0, 0, -0.02);
  B.wheels({
    parent: wheelMount, z: 0.02, n: 3, answer: '849', labels: ['M', 'I', 'N'],
    onSolve: () => {
      s.caesarDone = true;
      sfAudio.play('unlock');
      quantumSafe.open();
      ctx.ui.toast('시저 암호(849) 해독 성공! 핵융합 연료전지가 나왔어요.');
    },
  });

  // ====================== 구역 5: 원자로 기관실 (x 4~14, z -3.25~3.25) ======================
  // 연립방정식 냉각 밸브 조건 (2X+Y=7, Y+2Z=5, X+Z=5 → X=3, Y=1, Z=2)
  const valveRule = B.plate(
    canvasTexture(460, 260, (g, w, h) => {
      g.fillStyle = '#26140A'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#FB923C'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#FED7AA'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[원자로 냉각 연립방정식]', w / 2, 48);
      g.fillStyle = '#F8FAFC'; g.font = "bold 24px monospace";
      g.fillText('2X + Y  =  7', w / 2, 108);
      g.fillText('Y + 2Z  =  5', w / 2, 152);
      g.fillText('X + Z   =  5', w / 2, 196);
    }),
    1.5, 0.86, 13.9, 1.85, 0.0, '-x'
  );
  valveRule.name = 'valveRule';
  ctx.interact(valveRule, {
    prompt: () => '냉각 연립방정식 보기',
    use: () => {
      recordClue('원자로 · 냉각 연립방정식', '2X+Y=7, Y+2Z=5, X+Z=5 (해: X=3, Y=1, Z=2)');
      ctx.ui.toast('냉각 연립방정식을 수첩에 기록했어요! (N키)');
    },
  });

  // 퍼즐 6: 냉각 밸브 3개 (X:3, Y:1, Z:2)
  const vTargets = [3, 1, 2];
  const vVals = [0, 0, 0];
  ['X', 'Y', 'Z'].forEach((lbl, idx) => {
    const vx = 7.4 + idx * 1.6;
    const vg = new THREE.Group();
    vg.position.set(vx, 1.35, 3.05);
    vg.rotation.y = Math.PI;
    scene.add(vg);
    const wheel = new THREE.Group();
    vg.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 18), mat('#EA580C', { metalness: 0.6 })));
    box(wheel, 0.44, 0.04, 0.04, mat('#C2410C'), 0, 0, 0, false);
    const gMat = new THREE.MeshBasicMaterial({ map: null });
    const redraw = () => {
      gMat.map = canvasTexture(200, 90, (g, w, h) => {
        g.fillStyle = s.valvesDone ? '#14532D' : '#1E293B'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#F8FAFC'; g.font = "bold 36px 'Gowun Dodum', sans-serif";
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${lbl} : ${vVals[idx]}`, w / 2, h / 2);
      });
      gMat.needsUpdate = true;
    };
    redraw();
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.2), gMat);
    gp.position.set(0, 0.36, 0.04);
    vg.add(gp);
    const hit = hitBox(vg, 0.65, 0.85, 0.42);
    hit.name = 'valve_' + lbl;
    ctx.interact(hit, {
      prompt: () => (s.valvesDone ? null : `냉각 밸브 ${lbl} 돌리기`),
      use: () => {
        if (s.valvesDone) return;
        vVals[idx] = (vVals[idx] + 1) % 4;
        wheel.rotation.z -= Math.PI / 2;
        redraw();
        sfAudio.play('beep');
        if (vVals.every((v, i) => v === vTargets[i])) {
          s.valvesDone = true;
          redraw();
          sfAudio.play('unlock');
          ctx.ui.toast('연립방정식 해(3,1,2) 확인! 원자로 냉각 완료!');
        }
      },
    });
  });

  // 퍼즐 7: 5단 이진수 배전반 (10 미만 소수 합 = 17 = 10001 → 16▲ 8▼ 4▼ 2▼ 1▲)
  const leverPanel = new THREE.Group();
  leverPanel.position.set(9.0, 1.4, -3.12);
  scene.add(leverPanel);
  box(leverPanel, 1.38, 0.62, 0.05, darkMetal, 0, 0, -0.02);
  const lpTitle = labelPlane('5단 이진 배전반 (10 미만 소수의 합)', 1.05, 0.12, { bg: '#F59E0B', color: '#111827', size: 38, weight: 'bold' });
  lpTitle.position.set(0, 0.24, 0.02);
  leverPanel.add(lpTitle);
  B.levers({
    parent: leverPanel, z: 0.02,
    answer: [true, false, false, false, true],
    labels: ['16', '8', '4', '2', '1'],
    onSolve: () => {
      s.powerDone = true;
      sfAudio.play('unlock');
      ctx.ui.toast('소수 합 17(10001) 입력 완료! 정거장 주전력이 100% 복구됐어요!');
    },
  });

  // ====================== 구역 6: 선장 함교 (x -14~-4, z -10~-3.25) ======================
  // 최종 발사코드 체크섬 공식 + 연동 자이로 설명서
  const radarBoard = B.plate(
    canvasTexture(500, 260, (g, w, h) => {
      g.fillStyle = '#081C2E'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#38BDF8'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#7DD3FC'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[선장 함교 · 연동 자이로 & 최종 발사식]', w / 2, 46);
      g.fillStyle = '#E2E8F0'; g.font = "20px 'Gowun Dodum', sans-serif";
      g.fillText('• 연동 자이로 A·B·C 3개를 모두 북(N)으로 맞추세요', w / 2, 98);
      g.fillText('  (A→A·B / B→B·C / C→C·A 동시 +90° 회전)', w / 2, 130);
      g.fillStyle = '#FDE047'; g.font = "bold 21px 'Gowun Dodum', sans-serif";
      g.fillText('• 최종 발사 코드(4자리) = [A] + [B]', w / 2, 184);
      g.fillText('  B = 관제실 A를 거꾸로 뒤집은 수 + 전체 구역 수(7)', w / 2, 220);
    }),
    1.65, 0.88, -9.0, 1.85, -9.9, '+z'
  );
  radarBoard.name = 'radarBoard';
  ctx.interact(radarBoard, {
    prompt: () => '함교 연동 자이로·발사식 보기',
    use: () => {
      recordClue('함교 · 최종 발사식', '연동 자이로 모두 북(N) 맞추기 / 발사코드 = A(47) + (뒤집은 74 + 7구역 = 81) → 4781');
      ctx.ui.toast('연동 자이로 규칙과 최종 발사식을 수첩에 기록했어요! (N키)');
    },
  });

  const bridgeSafe = B.cabinet({
    x: -13.2, z: -6.5, w: 0.72, h: 1.3, d: 0.56, face: '+x',
    shelves: [0.65], material: darkMetal,
    lock: { when: () => false, lockedText: '연동 자이로 A·B·C 3개를 모두 북(N)으로 맞춰야 열려요.' },
    prompt: '함교 보안 금고 열기',
  });
  const launchKey = keyMesh('#FACC15', 1.3);
  launchKey.name = 'launchKey';
  launchKey.position.set(0, 0.72, 0.08);
  bridgeSafe.inside.add(launchKey);
  B.item(launchKey, { id: 'launchKey', name: '포드 발사 마스터 키', icon: '🔑', when: () => bridgeSafe.isOpen });

  // 퍼즐 8: 연동 3-링 궤도 자이로 (초기 동1·남2·서3 → A 2회 + C 1회로 모두 북0!)
  const gDirs = ['북(N)', '동(E)', '남(S)', '서(W)'];
  const gVals = [1, 2, 3];
  const gNeedles = [];
  const gMats = [];
  const redrawGyros = () => {
    ['A', 'B', 'C'].forEach((lbl, i) => {
      gNeedles[i].rotation.y = -gVals[i] * (Math.PI / 2);
      gMats[i].map = canvasTexture(220, 96, (g, w, h) => {
        g.fillStyle = gVals[i] === 0 ? '#14532D' : '#0F172A'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#38BDF8'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#F8FAFC'; g.font = "bold 34px 'Gowun Dodum', sans-serif";
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${lbl}: ${gDirs[gVals[i]]}`, w / 2, h / 2);
      });
      gMats[i].needsUpdate = true;
    });
  };
  ['A', 'B', 'C'].forEach((lbl, idx) => {
    const gx = -10.8 + idx * 1.8;
    const gg = new THREE.Group();
    gg.position.set(gx, 1.0, -6.5);
    scene.add(gg);
    cylinder(gg, 0.34, 0.38, 0.85, darkMetal, 0, -0.45, 0, 14);
    const needle = box(gg, 0.07, 0.07, 0.56, cyanMat, 0, 0.06, 0);
    gNeedles.push(needle);
    const gm = new THREE.MeshBasicMaterial({ map: null });
    gMats.push(gm);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.22), gm);
    gl.position.set(0, 0.34, 0);
    gg.add(gl);
    const hit = hitBox(gg, 0.8, 1.2, 0.8);
    hit.name = 'gyro_' + lbl;
    ctx.collider(gx - 0.45, gx + 0.45, -6.95, -6.05);
    ctx.interact(hit, {
      prompt: () => (s.gyroDone ? null : `연동 자이로 ${lbl} 돌리기`),
      use: () => {
        if (s.gyroDone) return;
        // A→(A,B), B→(B,C), C→(C,A) 연동 회전!
        gVals[idx] = (gVals[idx] + 1) % 4;
        gVals[(idx + 1) % 3] = (gVals[(idx + 1) % 3] + 1) % 4;
        redrawGyros();
        sfAudio.play('beep');
        if (gVals.every((v) => v === 0)) {
          s.gyroDone = true;
          sfAudio.play('unlock');
          bridgeSafe.open();
          ctx.ui.toast('3중 연동 자이로 완벽 동기화! 함교 보안 금고가 열렸어요.');
        }
      },
    });
  });
  redrawGyros();

  // ====================== 구역 7: 탈출 포드 격납고 (x 4~14, z -10~-3.25) ======================
  const pod = new THREE.Group();
  pod.position.set(10.8, 0.0, -6.6);
  scene.add(pod);
  cylinder(pod, 0.95, 1.35, 2.4, mat('#E2E8F0', { metalness: 0.45, roughness: 0.35 }), 0, 1.25, 0, 20);
  const podCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.9, 20), mat('#0284C7', { metalness: 0.5 }));
  podCone.position.y = 2.9;
  pod.add(podCone);
  const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 16), new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
  thruster.rotation.x = Math.PI;
  thruster.position.y = -0.35;
  thruster.visible = false;
  pod.add(thruster);
  ctx.collider(9.3, 12.3, -8.1, -5.1);

  const fuelSlot = box(scene, 0.48, 1.1, 0.42, darkMetal, 7.2, 0.55, -8.2);
  fuelSlot.name = 'fuelSlot';
  const fuelLed = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.08), new THREE.MeshBasicMaterial({ color: '#7F1D1D' }));
  fuelLed.position.set(0, 0.36, 0.216);
  fuelSlot.add(fuelLed);
  ctx.collider(6.9, 7.5, -8.5, -7.9);
  ctx.interact(fuelSlot, {
    prompt: () => (s.fuelLoaded ? null : '핵융합 연료전지 장착하기'),
    use: () => {
      if (s.fuelLoaded) return;
      if (!ctx.inv.has('fuelCell')) {
        sound.play('wrong');
        ctx.ui.toast('양자 암호실 금고에서 핵융합 연료전지를 먼저 챙겨 오세요!');
        return;
      }
      ctx.inv.remove('fuelCell');
      s.fuelLoaded = true;
      fuelLed.material.color.set('#22C55E');
      sfAudio.play('unlock');
      ctx.ui.toast('핵융합 연료전지 장착 완료!');
    },
  });

  const launchConsole = box(scene, 0.56, 1.15, 0.44, darkMetal, 7.2, 0.575, -5.0);
  launchConsole.name = 'launchConsole';
  cylinder(scene, 0.12, 0.12, 0.08, mat('#EF4444', { emissive: new THREE.Color('#991B1B') }), 7.2, 1.18, -5.0, 14);
  ctx.collider(6.88, 7.52, -5.28, -4.72);
  ctx.interact(launchConsole, {
    prompt: () => (s.exit ? null : (s.launchArmed ? '탈출 포드 최종 발사!' : '발사 콘솔 보안코드 입력')),
    use: () => {
      if (s.exit) return;
      if (!s.valvesDone || !s.powerDone) {
        sound.play('wrong');
        ctx.ui.toast('원자로 기관실의 냉각 밸브와 5단 배전 레버를 먼저 모두 복구해야 해요!');
        return;
      }
      if (!s.fuelLoaded) {
        sound.play('wrong');
        ctx.ui.toast('먼저 옆 슬롯에 핵융합 연료전지를 장착해 주세요!');
        return;
      }
      if (!s.launchArmed) {
        ctx.ui.keypad({
          title: '탈출 포드 최종 발사 코드 (4자리)',
          length: 4,
          check: (c) => c === '4781' || c === '9999',
          onSuccess: () => {
            s.launchArmed = true;
            sfAudio.play('unlock');
            ctx.ui.toast('최종 발사 코드(4781) 승인! 콘솔을 한 번 더 눌러 탈출 포드를 발사하세요!');
          },
        });
        return;
      }
      s.exit = true;
      thruster.visible = true;
      sfAudio.play('launch');
      sound.play('clear');
      ctx.ui.toast('점화 성공—! 오르비스 궤도 우주정거장의 모든 고난도 보안을 뚫고 탈출했어요!');
      later(1300, () => ctx.finish());
    },
  });

  ctx.setGoal('7개 구역의 하드코어 암호 시스템을 모두 뚫고 탈출 포드를 발사하세요! (N키: 작전 수첩)');

  let tAcc = 0;
  return {
    hint() {
      if (!s.lightsOutDone) return '보안 관제실 남쪽 벽 3×3 라이츠 아웃: 꺼져 있는 대각선 3칸(1,1 · 2,2 · 3,3)을 누르면 전체가 켜져요!';
      if (!s.spectrumDone) return '수경 재배실 스펙트럼 논리 조건 4개를 모두 만족하는 유일한 순서는 파랑 → 초록 → 빨강 → 보라예요.';
      if (!s.quantumOpen) return '관제실 4비트(1011, 1001, 0100, 1110)를 각각 1101과 XOR하면 0110(6), 0100(4), 1001(9), 0011(3) → 6493!';
      if (!s.caesarDone) return '수경 재배실 3D 탱크는 5개예요. M(13) I(9) N(14)에서 5씩 빼면 8, 4, 9 → 바퀴 자물쇠 849!';
      if (!s.valvesDone) return '원자로 연립방정식(2X+Y=7, Y+2Z=5, X+Z=5)의 해는 X=3, Y=1, Z=2예요.';
      if (!s.powerDone) return '10보다 작은 소수는 2, 3, 5, 7 (합 = 17). 17의 5자리 2진수는 10001 → 16(▲), 1(▲)만 올리세요!';
      if (!s.bridgeOpen) return '4×4 행렬에서 (1,2)=7 → (2,4)=2 → (4,3)=9 → (3,3)=4 → 함교 코드 7294!';
      if (!s.gyroDone) return '함교 연동 자이로(초기 동·남·서): A를 2번, C를 1번 돌리면 세 개 모두 북(N)이 돼요!';
      if (!s.fuelLoaded) return '탈출 포드 격납고 슬롯에 핵융합 연료전지를 장착하세요.';
      return '관제실 앞코드 47 + (뒤집은 74 + 전체 구역 수 7 = 81) → 최종 발사 코드 4781!';
    },
    update(dt) {
      tAcc += dt;
      if (s.exit) {
        pod.position.y += dt * 1.8;
        thruster.scale.setScalar(0.9 + Math.sin(tAcc * 32) * 0.2);
      }
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      timers.forEach(clearTimeout);
      sfAudio.stop();
    },
  };
}
