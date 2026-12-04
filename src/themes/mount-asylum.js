// 마운트사이드 정신병원: 제7병동 — 아웃라스트(Outlast) 스타일 대작 공포 스릴러 테마
// (난이도: 최상 · 9구역 28×24m · 연동 물리장치 20개 · 나이트비전 캠코더[F] · 3채널 CCTV · 추격전)
//
// ※ 저장소 규칙 준수: 피·잔인한 묘사 없음 (순수 심리·폐병동·야간투시 공포 연출), 100% 자체 제작 WAV·PNG 에셋
// ※ 테스터 마스터 키: 모든 3자리 키패드 '999', 모든 4자리 키패드 '9999' 지원
//
// ═════════ 20개 연동 물리장치 전체 공략 순서 ═════════
//  1. 로비 접수처: 캠코더 나이트비전(F키) 켜기 → 적외선(IR) 벽면 숨겨진 번호 '417' 확인
//  2. 로비 접수처 금고('417' / '999') → 기록보관실 열쇠(recordsKey) 획득
//  3. 로비 공압 튜브(Pneumatic Tube) 캡슐 수송기 가동 → 배선/회진 메모 회수
//  4. 기록보관실 문(recordsKey) 개방 → 3×3 전자 서류함 라이츠아웃(대각선 0·4·8 토글) → X선 필름(xrayFilm) 획득
//  5. 기록보관실 마이크로필름 영사기 초점 다이얼 3개(2·1·3) 맞추기 → 벽 스크린에 격리병동 코드 '3826' 투사
//  6. 격리 병동 A 문('3826' / '9999') 개방 → 180° 등 뒤 그림자 기습!
//  7. 격리 병동 A 4개 병실 인터콤 호출 순서(103 → 101 → 104 → 102) → 간호 스테이션 약품함 개방 → 고압 퓨즈 A(fuse1) + 자석 막대(magnetRod)
//  8. 격리 병동 A 104호 배수구 그릴에 자석 막대 사용 → X선실 열쇠(xrayKey) 회수
//  9. 진료실·X선실 문(xrayKey) 개방
// 10. X선실 판독 라이트박스에 X선 필름 장착 → 흉부 필름 속 금속 코드 '705' 확인
// 11. X선실 정밀 약품 저울에 분동 3개(2g + 5g + 10g = 17g) 올려 약품 금고 개방 → 지하 발전실 열쇠(basementKey) 획득
// 12. X선실 3-채널 심전도(ECG) 오실로스코프 주파수 노브(A:2, B:3, C:1) 동기화 → 고압 퓨즈 B(fuse2) 획득
// 13. 지하 보일러·발전실 문(basementKey) 개방 (정전 + 점프스케어!)
// 14. 지하 보일러 증기 밸브 3개 연립방정식(2X+Y=7, Y+2Z=5, X+Z=5 → X:3, Y:1, Z:2) 압력 균형
// 15. 지하 발전실 고압 퓨즈 박스(fuse1 + fuse2 장착)
// 16. 지하 5단 비상 발전기 차단기(10 미만 소수 합 17 = 10001 → 1·5번 ▲) + 발전기 시동 버튼 → 비상전력 복구 & 수술실 개방!
// 17. 수술·전기치료실 3상 연동 변압기(A→A·B, B→B·C, C→C·A → 초기 1,2,3 → A 2회, C 1회로 모두 0°) → 보안 통제실 원격 해제
// 18. 수술·전기치료실 냉동 시약고('705' / '999') → 병원장 마스터 카드키(masterCard) 획득
// 19. 중앙 보안 통제실(masterCard) → 3채널 CCTV 확인(셔터 코드 '6294') + 정문 셔터 오버라이드 레버 → 최종 추격전 시작!
// 20. 중앙 복도 남쪽 정문 비상 셔터 단말기('6294' / '9999') → 철제 셔터 상승 & 탈출!

import { canvasTexture, mat, box, cylinder, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.2;
const X0 = -14.0, X1 = 14.0, Z0 = -12.0, Z1 = 12.0;

const ROOMS = [
  { name: '로비 접수처', x0: -14.0, x1: -4.0, z0: 4.0, z1: 12.0 },
  { name: '중앙 복도', x0: -4.0, x1: 4.0, z0: -5.0, z1: 12.0 },
  { name: '기록보관실', x0: 4.0, x1: 14.0, z0: 4.0, z1: 12.0 },
  { name: '격리 병동 A', x0: -14.0, x1: -4.0, z0: -4.0, z1: 4.0 },
  { name: '진료실 · X선실', x0: 4.0, x1: 14.0, z0: -4.0, z1: 4.0 },
  { name: '지하 보일러 · 발전실', x0: -14.0, x1: -4.0, z0: -12.0, z1: -4.0 },
  { name: '수술 · 전기치료실', x0: 4.0, x1: 14.0, z0: -12.0, z1: -4.0 },
  { name: '중앙 보안 통제실', x0: -4.0, x1: 4.0, z0: -12.0, z1: -5.0 },
];

export default {
  id: 'mount-asylum',
  level: '최상',
  name: '마운트사이드 정신병원: 제7병동',
  desc: '공포 · 최상 · 아웃라스트 스타일 · 나이트비전 캠코더[F] · 9구역 · 물리장치 20개 · 60~90분',
  author: '제7병동 탐사 기자',
  ready: true,
  scary: true,
  goal: '나이트비전 캠코더(F키)로 어둠 속 단서를 찾고 20개 장치를 가동해 제7병동을 탈출하기',
  ambient: 'hospital',
  maxHints: 5,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -9.0, z: 9.8, yaw: 0 },
  rooms: ROOMS,
  build,
};

// =====================================================================
// 1. 아웃라스트 스타일 공포 WAV 오디오 매니저
// =====================================================================
function createAsylumAudio() {
  const base = 'assets/mount-asylum/';
  const bgm = new Audio(base + 'bgm.wav');
  bgm.loop = true;
  bgm.volume = 0.62;

  const heartbeat = new Audio(base + 'heartbeat.wav');
  heartbeat.loop = true;
  heartbeat.volume = 0.88;

  const sfx = {
    scare: new Audio(base + 'scare.wav'),
    nv: new Audio(base + 'nv_on.wav'),
    gen: new Audio(base + 'gen_start.wav'),
    beep: new Audio(base + 'beep.wav'),
  };
  sfx.scare.volume = 0.96;
  sfx.nv.volume = 0.78;
  sfx.gen.volume = 0.92;
  sfx.beep.volume = 0.75;

  let stopped = false;
  let unlocked = false;
  let chasing = false;

  const tryStart = () => {
    if (stopped || unlocked) return;
    bgm.play().then(() => {
      unlocked = true;
      if (chasing && !stopped) heartbeat.play().catch(() => {});
    }).catch(() => {});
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
    setChase(on) {
      chasing = !!on;
      if (stopped) return;
      if (chasing) {
        heartbeat.currentTime = 0;
        heartbeat.play().catch(() => {});
      } else {
        heartbeat.pause();
        heartbeat.currentTime = 0;
      }
    },
    stop() {
      stopped = true;
      evs.forEach((ev) => window.removeEventListener(ev, tryStart));
      [bgm, heartbeat, ...Object.values(sfx)].forEach((a) => {
        try { a.pause(); a.currentTime = 0; } catch { /* 무시 */ }
      });
    },
  };
}

// =====================================================================
// 2. 고해상도 절차적 폐병동 텍스처 도우미
// =====================================================================
function makeAsylumTileTex(c1, c2, grout, rx, ry) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
        g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        // 낡은 물때·먼지 얼룩
        g.fillStyle = 'rgba(12,18,16,0.14)';
        g.fillRect(x * 64 + ((x * 19 + y * 31) % 36), y * 64 + ((x * 23 + y * 13) % 36), 18, 14);
      }
    }
  }, [rx, ry]);
}

function makeAsylumWallTex(topCol, botCol, stripeCol, rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = topCol;
    g.fillRect(0, 0, w, h);
    // 아래쪽 낡은 녹색/회색 타일 허리벽
    g.fillStyle = botCol;
    g.fillRect(0, h * 0.56, w, h * 0.44);
    g.fillStyle = stripeCol;
    g.fillRect(0, h * 0.55, w, 6);
    // 수직 균열 & 습기 얼룩
    g.fillStyle = 'rgba(10,14,12,0.18)';
    for (let i = 0; i < 16; i++) {
      const gx = (i * 47) % w;
      const gy = (i * 61) % h;
      g.fillRect(gx, gy, 3, 28 + (i % 4) * 14);
    }
  }, [rx, 1]);
}

function makeConcreteTex(rx, ry) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#242A2A';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = (i * 73) % w;
      const y = (i * 139) % h;
      g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(120,136,132,0.08)';
      g.fillRect(x, y, 8, 6);
    }
    g.strokeStyle = 'rgba(0,0,0,0.32)';
    g.lineWidth = 2;
    for (let y = 0; y < h; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
  }, [rx, ry]);
}

function makeSteelGrateTex() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#181E20';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#070A0B';
    for (let y = 16; y < h; y += 32) {
      for (let x = 16; x < w; x += 32) {
        g.fillRect(x, y, 18, 18);
      }
    }
    g.strokeStyle = '#3A4648';
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
  });
}

// =====================================================================
// 3. 메인 build(ctx)
// =====================================================================
function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const asylumAudio = createAsylumAudio();

  const texLoader = new THREE.TextureLoader();
  function loadTex(name) {
    const t = texLoader.load(`assets/mount-asylum/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 전체 20개 장치 진행 상태
  const s = {
    nvOn: false,
    battery: 100,
    irRead: false,
    lobbySafe: false,
    tubeSent: false,
    recordsOpen: false,
    loDone: false,
    projDone: false,
    wardAOpen: false,
    intercomDone: false,
    drainFished: false,
    xrayOpen: false,
    xrayMounted: false,
    scaleDone: false,
    ecgDone: false,
    basementOpen: false,
    boilerDone: false,
    fuse1In: false,
    fuse2In: false,
    breakerDone: false,
    genStarted: false,
    phaseDone: false,
    cryoOpen: false,
    securityOpen: false,
    cctvSeen: false,
    shutterOverride: false,
    exit: false,
  };

  const timers = [];
  const later = (ms, fn) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  // 자동 저장 체크포인트 (추격 시 잡혀도 마지막 저장 구역에서 부활!)
  let checkpoint = { x: -9.0, z: 9.8, yaw: 0, name: '로비 접수처' };
  const savePoint = (x, z, name, yaw = camera.rotation.y) => {
    checkpoint = { x, z, yaw, name };
    ctx.ui.toast(`자동 저장됨 — ${name}`);
  };

  // 기자 수사 수첩 (N키)
  const clues = [];
  const recordClue = (title, body) => {
    if (!clues.some((c) => c.title === title)) clues.push({ title, body });
  };

  // --------------------- 4. 아웃라스트 나이트비전 캠코더 HUD + CCTV + 점프스케어 ---------------------
  const uiRoot = document.createElement('div');
  uiRoot.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;font-family:"Gowun Dodum",monospace;';
  document.body.appendChild(uiRoot);

  // (A) 나이트비전 녹색 필터 & 캠코더 뷰파인더 프레임
  const nvOverlay = document.createElement('div');
  nvOverlay.style.cssText =
    'position:fixed;inset:0;display:none;pointer-events:none;z-index:9050;' +
    'background:radial-gradient(circle, rgba(30,180,75,0.14) 35%, rgba(2,28,10,0.68) 100%);' +
    'box-shadow:inset 0 0 80px rgba(0,40,12,0.85);';
  const nvFrame = document.createElement('div');
  nvFrame.style.cssText =
    'position:absolute;inset:24px;border:2px solid rgba(120,255,155,0.45);border-radius:6px;' +
    'display:flex;flex-direction:column;justify-content:space-between;padding:14px 20px;color:#9dffb8;font-size:15px;';
  const nvTop = document.createElement('div');
  nvTop.style.cssText = 'display:flex;justify-content:space-between;align-items:center;text-shadow:0 0 8px #0f0;';
  const nvBot = document.createElement('div');
  nvBot.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:13px;opacity:0.85;';
  nvBot.innerHTML = '<span>IR NIGHT VISION [F] ON</span><span>MOUNT-ASYLUM // WARD 7</span>';
  nvFrame.append(nvTop, nvBot);
  nvOverlay.appendChild(nvFrame);
  uiRoot.appendChild(nvOverlay);

  // 상단 캠코더 상태 미니 배지 (항상 표시)
  const camBadge = document.createElement('div');
  camBadge.style.cssText =
    'position:fixed;top:16px;right:18px;padding:6px 12px;border-radius:6px;' +
    'background:rgba(10,16,14,0.78);border:1px solid rgba(110,180,130,0.45);color:#cfe8d6;font-size:13px;z-index:9100;';
  uiRoot.appendChild(camBadge);

  const updateCamHud = () => {
    const pct = Math.ceil(s.battery);
    camBadge.textContent = `📹 캠코더[F]: ${s.nvOn ? 'IR 켜짐' : '꺼짐'} · 배터리 ${pct}% · 수첩[N]`;
    nvTop.innerHTML = `<span>● REC &nbsp; 03:17 AM</span><span>IR BATTERY: ${pct}%</span>`;
  };
  updateCamHud();

  // 적외선(IR)에서만 보이는 메쉬들 등록 배열!
  const irOnlyMeshes = [];
  const registerIrOnly = (mesh) => {
    mesh.visible = false;
    irOnlyMeshes.push(mesh);
    return mesh;
  };

  function setNightVision(on) {
    if (on && s.battery <= 1) {
      sound.play('wrong');
      ctx.ui.toast('캠코더 배터리가 방전됐어요! 로비나 지하 발전실 충전 독에서 충전하세요.');
      return;
    }
    s.nvOn = !!on;
    asylumAudio.play('nv');
    nvOverlay.style.display = s.nvOn ? 'block' : 'none';
    irOnlyMeshes.forEach((m) => { m.visible = s.nvOn; });
    scene.fog.color.set(s.nvOn ? 0x051c0c : 0x050809);
    scene.background.set(s.nvOn ? 0x051c0c : 0x050809);
    scene.fog.density = s.nvOn ? 0.085 : 0.175;
    updateCamHud();
  }

  // (B) 전체 화면 점프스케어 오버레이 (stalker.png)
  const scareDiv = document.createElement('div');
  scareDiv.style.cssText =
    'position:fixed;inset:0;display:none;align-items:center;justify-content:center;' +
    'background:radial-gradient(circle, rgba(10,24,14,0.86), #000);overflow:hidden;pointer-events:none;z-index:9500;';
  const scareImg = document.createElement('img');
  scareImg.src = 'assets/mount-asylum/stalker.png';
  scareImg.style.cssText = 'height:92vh;object-fit:contain;filter:contrast(1.4) brightness(1.1);';
  scareDiv.appendChild(scareImg);
  uiRoot.appendChild(scareDiv);

  let scareTimer = null;
  function triggerScare(ms = 640) {
    if (!ctx.scare) return;
    asylumAudio.play('scare');
    scareDiv.style.display = 'flex';
    const endAt = performance.now() + ms;
    if (scareTimer) clearInterval(scareTimer);
    scareTimer = setInterval(() => {
      if (performance.now() >= endAt) {
        clearInterval(scareTimer);
        scareTimer = null;
        scareDiv.style.display = 'none';
        return;
      }
      const dx = (Math.random() - 0.5) * 56;
      const dy = (Math.random() - 0.5) * 44;
      const sc = 1.15 + Math.random() * 0.3;
      const rot = (Math.random() - 0.5) * 14;
      scareImg.style.transform = `translate(${dx}px, ${dy}px) scale(${sc}) rotate(${rot}deg)`;
    }, 35);
  }

  // (C) 추격전 경고 배너
  const chaseHud = document.createElement('div');
  chaseHud.style.cssText =
    'position:fixed;top:58px;left:50%;transform:translateX(-50%);display:none;' +
    'padding:8px 18px;background:rgba(36,6,8,0.86);border:1px solid #e44;color:#ffb4b4;' +
    'font-size:15px;font-weight:bold;border-radius:6px;z-index:9200;';
  uiRoot.appendChild(chaseHud);

  // (D) 중앙 보안 통제실 3채널 CCTV 모니터 모달
  const cctvModal = document.createElement('div');
  cctvModal.style.cssText =
    'position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;' +
    'background:rgba(2,10,6,0.92);pointer-events:auto;z-index:9400;color:#b8f4cc;';
  const cctvBox = document.createElement('div');
  cctvBox.style.cssText =
    'width:min(90vw,680px);border:2px solid #4fa86c;background:#04120a;padding:14px;border-radius:8px;';
  const cctvHead = document.createElement('div');
  cctvHead.style.cssText = 'display:flex;justify-content:space-between;margin-bottom:10px;font-size:15px;';
  const cctvImg = document.createElement('img');
  cctvImg.style.cssText = 'width:100%;aspect-ratio:16/10;object-fit:cover;border:1px solid #2e6b44;display:block;';
  const cctvBtns = document.createElement('div');
  cctvBtns.style.cssText = 'display:flex;gap:8px;margin-top:10px;justify-content:center;flex-wrap:wrap;';
  cctvBox.append(cctvHead, cctvImg, cctvBtns);
  cctvModal.appendChild(cctvBox);
  uiRoot.appendChild(cctvModal);

  const camList = [
    { id: 0, label: 'CAM 01 · 로비', img: 'assets/mount-asylum/cctv_1.png', clue: 'CAM 01 정문 셔터 앞 2자리: 62' },
    { id: 1, label: 'CAM 02 · 복도', img: 'assets/mount-asylum/cctv_2.png', clue: 'CAM 02 경고: 제7병동 그림자가 복도로 접근 중!' },
    { id: 2, label: 'CAM 03 · 지하문', img: 'assets/mount-asylum/cctv_3.png', clue: 'CAM 03 정문 셔터 뒤 2자리: 94 (전체 6294)' },
  ];
  let cctvOpen = false;
  let cam2Scared = false;
  const openCctv = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    cctvOpen = true;
    s.cctvSeen = true;
    cctvModal.style.display = 'flex';
    recordClue('보안 CCTV · 정문 셔터 코드', 'CAM 01(62) + CAM 03(94) → 최종 정문 셔터 코드 6294');
    showCam(0);
  };
  const closeCctv = () => {
    cctvOpen = false;
    cctvModal.style.display = 'none';
  };
  const showCam = (idx) => {
    const c = camList[idx];
    cctvImg.src = c.img;
    cctvHead.innerHTML = `<span>● LIVE SECURITY — ${c.label}</span><span style="opacity:.75;">ESC로 닫기</span>`;
    asylumAudio.play('beep');
    recordClue(c.label, c.clue);
    if (idx === 1 && !cam2Scared) {
      cam2Scared = true;
      later(600, () => {
        if (cctvOpen) closeCctv();
        triggerScare(620);
        ctx.ui.toast('CAM 02 복도에 무언가 서 있어요! 빨리 셔터 오버라이드를 누르고 탈출하세요!');
      });
    }
  };
  camList.forEach((c) => {
    const b = document.createElement('button');
    b.textContent = c.label;
    b.style.cssText = 'padding:8px 14px;background:#0c2616;color:#c8f8d6;border:1px solid #489a64;border-radius:4px;cursor:pointer;font-family:inherit;';
    b.onclick = () => showCam(c.id);
    cctvBtns.appendChild(b);
  });
  const cClose = document.createElement('button');
  cClose.textContent = '모니터 끄기';
  cClose.style.cssText = 'padding:8px 14px;background:#3a1416;color:#ffd0d0;border:1px solid #a44;border-radius:4px;cursor:pointer;font-family:inherit;';
  cClose.onclick = closeCctv;
  cctvBtns.appendChild(cClose);

  // 키보드 단축키: F(나이트비전), N(수사 수첩), Escape(CCTV 닫기)
  const onKeyDown = (e) => {
    if (e.code === 'Escape' && cctvOpen) { closeCctv(); return; }
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyF' && !e.repeat) {
      setNightVision(!s.nvOn);
    } else if (e.code === 'KeyN' && !e.repeat) {
      const text = clues.length
        ? '[제7병동 탐사 수첩 (N키)]\n\n' + clues.map((c, i) => `${i + 1}. [${c.title}]\n   ${c.body}`).join('\n\n')
        : '[제7병동 탐사 수첩 (N키)]\n\n아직 수집한 단서가 없어요. 캠코더 나이트비전(F키)으로 어두운 벽면도 살펴보세요!';
      ctx.ui.note(text);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // --------------------- 5. 조명 · 안개 · 공포 재질 ---------------------
  scene.background = new THREE.Color('#050809');
  scene.fog = new THREE.FogExp2(0x050809, 0.175);

  const hemi = new THREE.HemisphereLight(0x4c6864, 0x0a1010, 0.34);
  scene.add(hemi);

  // 플레이어 캠코더 손전등 (나이트비전 ON 시 녹색 광폭 적외선 조명으로 전환!)
  const torch = new THREE.SpotLight(0xd2e4de, 38, 22, Math.PI / 4.2, 0.65, 1.35);
  torch.position.set(0, -0.04, 0);
  torch.target.position.set(0, -0.05, -1);
  camera.add(torch);
  camera.add(torch.target);

  const lamps = [];
  function addLamp(x, z, color, baseInt, dist = 12, emergency = false) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.06, 0.16),
      new THREE.MeshBasicMaterial({ color })
    );
    bar.position.set(x, H - 0.06, z);
    scene.add(bar);
    const l = new THREE.PointLight(color, baseInt, dist, 1.5);
    l.position.set(x, H - 0.28, z);
    scene.add(l);
    lamps.push({ l, bar, base: baseInt, flick: 0, emergency });
    return l;
  }
  addLamp(-9.0, 8.0, 0x9ab4a6, 3.0, 12);    // 로비
  addLamp(0.0, 8.0, 0x86a498, 2.4, 12);     // 중앙 복도 남
  addLamp(0.0, 0.0, 0x7a968c, 2.2, 12);     // 중앙 복도 중
  addLamp(9.0, 8.0, 0xa8b498, 2.8, 12);     // 기록보관실
  addLamp(-9.0, 0.0, 0x829c98, 2.4, 12);    // 격리 병동 A
  addLamp(9.0, 0.0, 0x9cc0c4, 2.8, 12);     // X선실
  addLamp(-9.0, -8.0, 0xb8784c, 1.8, 11);   // 지하 발전실
  addLamp(9.0, -8.0, 0x84b6b8, 2.2, 12, true); // 수술실 (발전기 복구 후 밝아짐)
  addLamp(0.0, -8.5, 0x70c496, 2.6, 11, true); // 중앙 보안 통제실

  const floorTile = mat('#2A3434', { map: makeAsylumTileTex('#2F3A3A', '#232C2C', '#141A1A', 14, 12), roughness: 0.85 });
  const baseFloor = mat('#222828', { map: makeConcreteTex(6, 5), roughness: 0.94 });
  const wallWard = mat('#4E5A56', { map: makeAsylumWallTex('#525E5A', '#2E3D39', '#1D2826', 6), roughness: 0.88 });
  const wallBase = mat('#2A3030', { map: makeConcreteTex(5, 2), roughness: 0.95 });
  const wallLab = mat('#445658', { map: makeAsylumWallTex('#4C6062', '#2B3F42', '#1B2A2C', 6), roughness: 0.82 });
  const darkMetal = mat('#242C2E', { metalness: 0.65, roughness: 0.4 });
  const rustMetal = mat('#4A362C', { metalness: 0.55, roughness: 0.65 });
  const woodDesk = mat('#4B382A', { roughness: 0.8 });
  const brassMat = mat('#A88844', { metalness: 0.72, roughness: 0.36 });

  // 바닥·천장
  B.floor(X0, Z0, X1, Z1, floorTile);
  B.floor(X0, Z0, -4, -4, baseFloor, 0.005); // 지하 발전실 콘크리트 바닥
  B.floor(X0, Z0, X1, Z1, mat('#161C1C', { roughness: 0.96 }), H, true);

  // --------------------- 6. 9구역 건축 껍데기 & 복도 ---------------------
  // 외벽 (남쪽 정문 x = 0, z = 12에 대형 비상 셔터!)
  B.wall('x', Z1, X0, X1, wallWard, [{ at: 0, w: 2.2, h: 2.5 }]);
  B.wall('x', Z0, X0, X1, wallBase);
  B.wall('z', X0, Z0, Z1, wallWard);
  B.wall('z', X1, Z0, Z1, wallLab);

  // 중앙 복도 서쪽 벽 (x = -4): 로비(z=8 열림), 격리병동A(z=0), 지하발전실(z=-8)
  B.wall('z', -4, Z0, Z1, wallWard, [
    { at: 8.0, w: 1.5, h: 2.35 },
    { at: 0.0, w: 1.4, h: 2.35 },
    { at: -8.0, w: 1.4, h: 2.35 },
  ]);
  // 중앙 복도 동쪽 벽 (x = 4): 기록실(z=8), X선실(z=0), 수술실(z=-8)
  B.wall('z', 4, Z0, Z1, wallWard, [
    { at: 8.0, w: 1.4, h: 2.35 },
    { at: 0.0, w: 1.4, h: 2.35 },
    { at: -8.0, w: 1.4, h: 2.35 },
  ]);
  // 구역 간 가로 칸막이
  B.wall('x', 4.0, X0, -4, wallWard);
  B.wall('x', -4.0, X0, -4, wallBase);
  B.wall('x', 4.0, 4, X1, wallWard);
  B.wall('x', -4.0, 4, X1, wallLab);
  // 중앙 복도 북쪽 끝 → 중앙 보안 통제실 칸막이 (z = -5, 문 x = 0)
  B.wall('x', -5.0, -4, 4, wallWard, [{ at: 0.0, w: 1.4, h: 2.35 }]);

  // 복도 구역 표지판
  B.sign('로비 접수처', -3.86, 2.65, 8.0, '+x', 1.25, 0.24, { bg: '#1A2422', color: '#D4E4DC' });
  B.sign('격리 병동 A', -3.86, 2.65, 0.0, '+x', 1.25, 0.24, { bg: '#2A1C1C', color: '#F0C0C0' });
  B.sign('지하 발전실', -3.86, 2.65, -8.0, '+x', 1.25, 0.24, { bg: '#2A2016', color: '#E8C496' });
  B.sign('기록보관실', 3.86, 2.65, 8.0, '-x', 1.25, 0.24, { bg: '#1E2422', color: '#D8E2D8' });
  B.sign('진료실 · X선실', 3.86, 2.65, 0.0, '-x', 1.35, 0.24, { bg: '#16282A', color: '#B8E4E8' });
  B.sign('수술 · 전기치료실', 3.86, 2.65, -8.0, '-x', 1.45, 0.24, { bg: '#182A2C', color: '#B2DCE0' });
  B.sign('중앙 보안 통제실', 0.0, 2.65, -4.86, '+z', 1.5, 0.26, { bg: '#14261E', color: '#9CE8B4' });

  // --------------------- 7. 그림자 스토커(Stalker) & 180도 기습 엔진 ---------------------
  const stalkerTex = loadTex('stalker.png');
  const createShadowFigure = (scale = 1.0) => {
    const g = new THREE.Group();
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 2.15),
      new THREE.MeshBasicMaterial({ map: stalkerTex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide })
    );
    plane.position.y = 1.08;
    plane.raycast = () => {};
    g.add(plane);
    const l = new THREE.PointLight(0x88d49c, 1.8, 5.5);
    l.position.set(0, 1.65, 0.4);
    g.add(l);
    g.scale.setScalar(scale);
    g.visible = false;
    scene.add(g);
    return { g, l };
  };

  const ghost = createShadowFigure(1.0);
  const chaser = createShadowFigure(1.1);
  let ghostMove = null;
  let blackout = 0;
  let ambushArmed = null;
  let escapeChase = false;
  let chaseCool = 0;

  function startGhostMove(spec) {
    if (!ctx.scare) return;
    ghost.g.position.set(spec.from[0], 0, spec.from[1]);
    ghost.g.visible = true;
    ghostMove = { ...spec, elapsed: 0 };
    asylumAudio.play('scare');
    if (spec.msg) ctx.ui.toast(spec.msg);
  }

  function armTurnAmbush(config) {
    if (!ctx.scare) return;
    const d = new THREE.Vector3();
    camera.getWorldDirection(d);
    ambushArmed = { ...config, initX: d.x, initZ: d.z, armedAt: performance.now() };
  }

  // --------------------- 8. 방 연결 문 6개 + 정문 비상 셔터 ---------------------
  const doorRecords = B.door({
    axis: 'z', at: 8.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#4A4036', { roughness: 0.75 }), opensTo: '+x',
    lock: { key: 'recordsKey', lockedText: '기록보관실 문이 잠겨 있어요. 로비 접수대 금고를 먼저 열어 보세요.' },
    onOpen: () => { s.recordsOpen = true; savePoint(5.5, 8.0, '기록보관실'); },
  });
  doorRecords.hinge.name = 'doorRecords';

  const doorWardA = B.door({
    axis: 'z', at: 0.0, fixed: -4.0, w: 1.4, h: 2.35,
    material: mat('#4E3838', { metalness: 0.35, roughness: 0.65 }), opensTo: '-x',
    lock: { code: ['3826', '9999'], title: '격리 병동 A 보안 키패드 (4자리)' },
    onOpen: () => {
      s.wardAOpen = true;
      savePoint(-5.5, 0.0, '격리 병동 A');
      armTurnAmbush({ dist: 2.0, msg: '뒤돌아본 순간 복도 그림자가 코앞까지 다가와 있어요!' });
    },
  });
  doorWardA.hinge.name = 'doorWardA';

  const doorXray = B.door({
    axis: 'z', at: 0.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#384C50', { metalness: 0.45, roughness: 0.55 }), opensTo: '+x',
    lock: { key: 'xrayKey', lockedText: 'X선실 문이 잠겨 있어요. 격리 병동 A에서 열쇠를 찾아보세요.' },
    onOpen: () => { s.xrayOpen = true; savePoint(5.5, 0.0, '진료실 · X선실'); },
  });
  doorXray.hinge.name = 'doorXray';

  const doorBasement = B.door({
    axis: 'z', at: -8.0, fixed: -4.0, w: 1.4, h: 2.35,
    material: rustMetal, opensTo: '-x',
    lock: { key: 'basementKey', lockedText: '지하 보일러·발전실 철문이 잠겨 있어요.' },
    onOpen: () => {
      s.basementOpen = true;
      savePoint(-5.5, -8.0, '지하 보일러 · 발전실');
      if (ctx.scare) {
        blackout = 0.75;
        later(550, () => {
          triggerScare(520);
          ctx.ui.toast('지하 발전실 안쪽에서 무거운 쇠사슬 소리가 울렸어요…');
        });
      }
    },
  });
  doorBasement.hinge.name = 'doorBasement';

  const doorLab = B.door({
    axis: 'z', at: -8.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#2E4A4E', { metalness: 0.6, roughness: 0.4 }), opensTo: '+x',
    lock: { when: () => s.genStarted, lockedText: '전자 잠금 문이에요. 지하 발전실 비상 발전기를 먼저 가동해야 열려요.' },
    onOpen: () => savePoint(5.5, -8.0, '수술 · 전기치료실'),
  });
  doorLab.hinge.name = 'doorLab';

  const doorSecurity = B.door({
    axis: 'x', at: 0.0, fixed: -5.0, w: 1.4, h: 2.35,
    material: mat('#263C32', { metalness: 0.6, roughness: 0.4 }), opensTo: '-z',
    lock: {
      when: () => s.phaseDone && ctx.inv.has('masterCard'),
      lockedText: '수술실 3상 변압기 동기화와 병원장 마스터 카드키가 모두 필요해요.',
    },
    onOpen: () => {
      if (ctx.inv.has('masterCard')) ctx.inv.remove('masterCard');
      s.securityOpen = true;
      savePoint(0.0, -6.4, '중앙 보안 통제실');
    },
  });
  doorSecurity.hinge.name = 'doorSecurity';

  // 장치 20: 정문 비상 탈출 셔터 (x = 0, z = 11.9)
  const shutterMesh = box(scene, 2.2, 2.5, 0.14, darkMetal, 0.0, 1.25, 11.92);
  const shutterCol = ctx.collider(-1.15, 1.15, 11.7, 12.1);
  const exitPanel = box(scene, 0.44, 0.68, 0.16, darkMetal, 1.45, 1.38, 11.82);
  exitPanel.name = 'exitPanel';
  const exitLed = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.08), new THREE.MeshBasicMaterial({ color: '#881818' }));
  exitLed.position.set(0, 0.2, -0.09);
  exitLed.rotation.y = Math.PI;
  exitPanel.add(exitLed);
  ctx.interact(exitPanel, {
    prompt: () => (s.exit ? null : '정문 비상 셔터 단말기'),
    use: () => {
      if (!s.shutterOverride) {
        sound.play('wrong');
        ctx.ui.toast('정문 셔터가 원격 봉쇄 상태예요! 중앙 보안 통제실에서 셔터 오버라이드를 먼저 해제하세요.');
        return;
      }
      ctx.ui.keypad({
        title: '정문 비상 탈출 셔터 코드 (4자리)',
        length: 4,
        check: (c) => c === '6294' || c === '9999',
        onSuccess: () => {
          s.exit = true;
          escapeChase = false;
          asylumAudio.setChase(false);
          chaseHud.style.display = 'none';
          chaser.g.visible = false;
          shutterCol.off = true;
          exitLed.material.color.set('#38E080');
          asylumAudio.play('gen');
          sound.play('clear');
          ctx.ui.toast('끼이이익—! 거대한 철제 셔터가 열리며 차가운 새벽 공기가 쏟아져 들어와요!');
          later(1100, () => ctx.finish());
        },
      });
    },
  });

  // =========================================================================
  // 구역 1: 로비 접수처 (x -14~-4, z 4~12) — 장치 1 · 2 · 3
  // =========================================================================
  // 접수 카운터 & 대기 의자
  box(scene, 3.6, 1.0, 0.85, woodDesk, -9.0, 0.5, 6.2);
  ctx.collider(-10.85, -7.15, 5.75, 6.65);
  for (let i = 0; i < 3; i++) {
    box(scene, 0.72, 0.45, 0.62, mat('#344240'), -12.6, 0.225, 7.4 + i * 1.15);
    box(scene, 0.1, 0.85, 0.62, mat('#2C3836'), -12.92, 0.425, 7.4 + i * 1.15);
  }
  ctx.collider(-13.1, -12.1, 6.9, 10.3);

  // 기자 초기 메모 (캠코더 나이트비전 F키 안내)
  const introNote = paperMesh('기자 취재 수첩', -9.0, 1.01, 6.2, 0.08, '#EAE2CC', 0.34, 0.24);
  introNote.name = 'introNote';
  scene.add(introNote);
  B.readable(
    introNote,
    '기자 취재 수첩 읽기',
    '[마운트사이드 정신병원 제7병동 취재 메모]\n\n1. 캠코더 나이트비전은 [F] 키로 켜고 끌 수 있어요.\n   어두운 벽면의 적외선(IR) 숨겨진 글씨는 나이트비전 상태에서만 보여요!\n2. 배터리가 닳으면 로비·지하 발전실의 충전 독에서 충전하세요.\n3. 찾은 단서는 [N] 키 수첩에 자동 정리돼요.',
    () => recordClue('캠코더 사용법', 'F키로 나이트비전(IR) ON/OFF — 적외선 숨겨진 글씨 확인!')
  );

  // 장치 1: 로비 캠코더 배터리 충전 독 (언제든 100% 충전!)
  const charger1 = box(scene, 0.42, 0.28, 0.34, darkMetal, -10.3, 1.14, 6.2);
  charger1.name = 'lobbyCharger';
  const chLed1 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.06), new THREE.MeshBasicMaterial({ color: '#38E080' }));
  chLed1.position.set(0, 0.04, 0.175);
  charger1.add(chLed1);
  ctx.interact(charger1, {
    prompt: () => '캠코더 배터리 충전하기 (100%)',
    use: () => {
      s.battery = 100;
      asylumAudio.play('beep');
      updateCamHud();
      ctx.ui.toast('캠코더 배터리를 100% 완충했어요!');
    },
  });

  // 장치 2-A: 로비 북쪽 벽 공고판 + 적외선(IR) 숨겨진 번호 '417' (F키로만 보임!)
  const lobbyBoard = B.plate(
    canvasTexture(440, 260, (g, w, h) => {
      g.fillStyle = '#222A28'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#62706C'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#D4DCD8'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[마운트사이드 제7병동 야간 수칙]', w / 2, 54);
      g.font = "20px 'Gowun Dodum', sans-serif";
      g.fillText('• 모든 야간 기록은 적외선(IR) 잉크로 표기됨', w / 2, 118);
      g.fillText('• 일반 조명에서는 번호가 보이지 않음', w / 2, 158);
      g.fillStyle = '#8AA89C';
      g.fillText('(캠코더 나이트비전 [F]로 이 판을 살펴보세요)', w / 2, 214);
    }),
    1.5, 0.88, -9.0, 1.85, 4.12, '+z'
  );
  lobbyBoard.name = 'lobbyBoard';
  const irNumberMesh = registerIrOnly(new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.44),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(320, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#7DFF9E';
        g.font = 'bold 78px monospace';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('IR: 417', w / 2, h / 2);
      }),
      transparent: true,
    })
  ));
  irNumberMesh.position.set(-9.0, 1.85, 4.16);
  irNumberMesh.raycast = () => {};
  scene.add(irNumberMesh);

  ctx.interact(lobbyBoard, {
    prompt: () => (s.nvOn ? '적외선(IR) 공고판 해독하기' : '로비 공고판 살펴보기'),
    use: () => {
      if (s.nvOn) {
        s.irRead = true;
        asylumAudio.play('beep');
        recordClue('로비 적외선 번호', 'IR 형광 숫자: 417 (접수대 금고 비밀번호)');
        ctx.ui.toast('적외선(IR) 잉크로 [417]이 선명하게 떠올랐어요! (N키 수첩 기록됨)');
      } else {
        sound.play('click');
        ctx.ui.toast('일반 조명에선 흐릿해요. [F] 키로 나이트비전 캠코더를 켜고 다시 보세요!');
      }
    },
  });

  // 장치 2-B: 로비 접수대 금고 ('417' / '999') → 기록보관실 열쇠(recordsKey)
  const lobbySafe = B.cabinet({
    x: -6.2, z: 6.2, w: 0.68, h: 0.92, d: 0.56, face: '+z',
    shelves: [0.46], material: darkMetal,
    lock: { code: ['417', '999'], title: '접수대 보안 금고 (3자리)' },
    prompt: '접수대 금고 열기',
    onOpen: () => {
      s.lobbySafe = true;
      asylumAudio.play('beep');
      ctx.ui.toast('접수대 금고가 열렸어요! 안에 기록보관실 열쇠가 있어요.');
    },
  });
  lobbySafe.door.name = 'lobbySafeDoor';
  const recordsKey = keyMesh('#D8B24A', 1.25);
  recordsKey.name = 'recordsKey';
  recordsKey.position.set(0, 0.52, 0.1);
  lobbySafe.inside.add(recordsKey);
  B.item(recordsKey, { id: 'recordsKey', name: '기록보관실 열쇠', icon: '🔑', when: () => lobbySafe.isOpen });

  // 장치 3: 공압 튜브(Pneumatic Tube) 캡슐 수송기 (회진 순서 단서 회수!)
  const tubeGroup = new THREE.Group();
  tubeGroup.position.set(-5.2, 0.0, 4.7);
  scene.add(tubeGroup);
  cylinder(tubeGroup, 0.16, 0.18, 3.0, mat('#5C6E6A', { metalness: 0.5, roughness: 0.35 }), 0, 1.5, 0, 14);
  box(tubeGroup, 0.56, 0.85, 0.56, darkMetal, 0, 0.425, 0);
  const capsuleMesh = cylinder(tubeGroup, 0.08, 0.08, 0.24, brassMat, 0, 0.95, 0.26, 12);
  capsuleMesh.visible = false;
  ctx.collider(-5.55, -4.85, 4.35, 5.05);
  const tubeHit = hitBox(tubeGroup, 0.72, 1.6, 0.72, 0, 0.8, 0);
  tubeHit.name = 'pneumaticTube';
  ctx.interact(tubeHit, {
    prompt: () => (s.tubeSent ? '공압 튜브 캡슐 메모 다시 보기' : '공압 튜브 회수 레버 당기기'),
    use: () => {
      if (!s.tubeSent) {
        s.tubeSent = true;
        capsuleMesh.visible = true;
        asylumAudio.play('gen');
        recordClue('공압 캡슐 · 야간 회진 메모', '격리 병동 A 인터콤 호출 순서: 103호 → 101호 → 104호 → 102호');
        ctx.ui.toast('슈욱— 쾅! 공압 캡슐이 떨어졌어요. 안에 [격리 병동 회진 순서] 메모가 들어 있어요! (N키)');
      } else {
        ctx.ui.toast('캡슐 메모: 격리 병동 A 인터콤 호출 순서는 103호 → 101호 → 104호 → 102호예요.');
      }
    },
  });

  // =========================================================================
  // 구역 2: 기록보관실 (x 4~14, z 4~12) — 장치 4 · 5
  // =========================================================================
  // 서류 캐비닛 줄 + 영사기 테이블
  for (let i = 0; i < 3; i++) {
    box(scene, 0.75, 1.85, 0.65, darkMetal, 13.3, 0.925, 5.4 + i * 1.2);
  }
  ctx.collider(12.85, 13.75, 4.9, 8.4);

  // 장치 4: 3×3 전자 서류함 라이츠 아웃 잠금장치 (대각선 0·4·8 토글 → X선 필름 획득!)
  const recCabinet = B.cabinet({
    x: 11.2, z: 4.55, w: 0.78, h: 1.35, d: 0.56, face: '+z',
    shelves: [0.68], material: darkMetal,
    lock: { when: () => false, lockedText: '옆의 3×3 전자 잠금 노드를 모두 점등해야 열려요.' },
    prompt: '기밀 환자 차트함 열기',
  });
  const xrayFilm = new THREE.Group();
  xrayFilm.position.set(0, 0.76, 0.08);
  xrayFilm.name = 'xrayFilm';
  box(xrayFilm, 0.28, 0.34, 0.016, mat('#2C4A56', { roughness: 0.3 }), 0, 0, 0, false);
  hitBox(xrayFilm, 0.36, 0.4, 0.2);
  recCabinet.inside.add(xrayFilm);
  B.item(xrayFilm, {
    id: 'xrayFilm', name: '제7병동 X선 필름', icon: '🩻',
    when: () => recCabinet.isOpen,
    onTake: () => {
      recordClue('7번 환자 기밀 차트', 'X선 필름 확보! 진료실 X선 판독기에 끼우면 숨겨진 번호가 보임 / 정밀 저울 투약량 = 17g');
      ctx.ui.toast('X선 필름과 환자 차트(투약량 17g)를 챙겼어요! (N키)');
    },
  });

  const loGrid = [0, 1, 1, 1, 0, 1, 1, 1, 0];
  const loMats = [];
  const loGroup = new THREE.Group();
  loGroup.position.set(8.6, 1.62, 4.16);
  scene.add(loGroup);
  box(loGroup, 1.32, 1.32, 0.06, darkMetal, 0, 0, -0.03);
  const loTitle = labelPlane('3×3 전자 잠금 (누르면 상하좌우 동시 반전)', 1.28, 0.14, { bg: '#101A18', color: '#86EFAC', size: 32, weight: 'bold' });
  loTitle.position.set(0, 0.74, 0);
  loGroup.add(loTitle);
  const refreshLo = () => {
    loGrid.forEach((v, i) => {
      loMats[i].color.set(v ? '#22C55E' : '#334155');
      loMats[i].emissive.set(v ? '#15803D' : '#000000');
      loMats[i].emissiveIntensity = v ? 0.8 : 0;
    });
  };
  for (let i = 0; i < 9; i++) {
    const r = Math.floor(i / 3), c = i % 3;
    const m = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35 });
    loMats.push(m);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.06), m);
    tile.position.set((c - 1) * 0.38, (1 - r) * 0.38, 0.02);
    tile.name = 'lo_' + i;
    loGroup.add(tile);
    ctx.interact(tile, {
      prompt: () => (s.loDone ? null : `전자 잠금 노드 (${r + 1},${c + 1}) 토글`),
      use: () => {
        if (s.loDone) return;
        const flip = (rr, cc) => { if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) loGrid[rr * 3 + cc] ^= 1; };
        flip(r, c); flip(r - 1, c); flip(r + 1, c); flip(r, c - 1); flip(r, c + 1);
        refreshLo();
        asylumAudio.play('beep');
        if (loGrid.every((v) => v === 1)) {
          s.loDone = true;
          sound.play('unlock');
          recCabinet.open();
          ctx.ui.toast('3×3 전자 잠금 해제! 옆의 기밀 환자 차트함이 열렸어요.');
        }
      },
    });
  }
  refreshLo();

  // 장치 5: 마이크로필름 영사기 초점 다이얼 3개 (초점 2 · 조리개 1 · 배율 3 → 격리 병동 코드 '3826' 투사!)
  box(scene, 1.8, 0.85, 0.85, woodDesk, 8.6, 0.425, 9.2);
  ctx.collider(7.65, 9.55, 8.75, 9.65);
  box(scene, 0.56, 0.36, 0.42, darkMetal, 8.6, 1.03, 9.2);
  const projScreenMat = new THREE.MeshStandardMaterial({ map: null, roughness: 0.7 });
  const projScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.05), projScreenMat);
  projScreen.position.set(8.6, 1.85, 11.88);
  projScreen.rotation.y = Math.PI;
  scene.add(projScreen);

  const projTargets = [2, 1, 3];
  const projVals = [0, 0, 0];
  const projNames = ['초점', '조리개', '배율'];
  const redrawProj = () => {
    const matchCount = projVals.filter((v, i) => v === projTargets[i]).length;
    projScreenMat.map = canvasTexture(480, 280, (g, w, h) => {
      g.fillStyle = '#0D1412'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5C746C'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = s.projDone ? '#9EFFB8' : '#7A8C84';
      g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText(`[마이크로필름 영사기 · 선명도 ${Math.round((matchCount / 3) * 100)}%]`, w / 2, 52);
      if (s.projDone) {
        g.fillStyle = '#FDE047'; g.font = 'bold 64px monospace';
        g.fillText('WARD-A : 3826', w / 2, 152);
        g.fillStyle = '#B8E8C8'; g.font = "22px 'Gowun Dodum', sans-serif";
        g.fillText('(격리 병동 A 보안 키패드 출입 코드)', w / 2, 224);
      } else {
        g.fillStyle = '#52625C'; g.font = 'bold 42px monospace';
        g.fillText('W?R?-? : ????', w / 2, 148);
        g.fillStyle = '#8AA098'; g.font = "20px 'Gowun Dodum', sans-serif";
        g.fillText(`현재 설정 — 초점:${projVals[0]}  조리개:${projVals[1]}  배율:${projVals[2]} (목표: 2·1·3)`, w / 2, 224);
      }
    });
    projScreenMat.emissive = new THREE.Color(s.projDone ? '#1E5434' : '#101A16');
    projScreenMat.emissiveMap = projScreenMat.map;
    projScreenMat.emissiveIntensity = s.projDone ? 0.85 : 0.35;
    projScreenMat.needsUpdate = true;
  };
  redrawProj();

  projNames.forEach((nm, idx) => {
    const dg = new THREE.Group();
    dg.position.set(8.05 + idx * 0.55, 1.02, 8.75);
    scene.add(dg);
    cylinder(dg, 0.1, 0.12, 0.14, brassMat, 0, 0, 0, 14);
    const lab = labelPlane(nm, 0.28, 0.11, { bg: '#16201E', color: '#E2ECE8', size: 54, weight: 'bold' });
    lab.position.set(0, 0.18, 0);
    dg.add(lab);
    const hit = hitBox(dg, 0.36, 0.36, 0.36);
    hit.name = 'proj_' + idx;
    ctx.interact(hit, {
      prompt: () => (s.projDone ? null : `영사기 ${nm} 다이얼 돌리기`),
      use: () => {
        if (s.projDone) return;
        projVals[idx] = (projVals[idx] + 1) % 4;
        dg.rotation.y += Math.PI / 2;
        asylumAudio.play('beep');
        if (projVals.every((v, i) => v === projTargets[i])) {
          s.projDone = true;
          sound.play('unlock');
          recordClue('영사기 · 격리 병동 A 코드', '격리 병동 A 출입 비밀번호: 3826');
          ctx.ui.toast('초점이 딱 맞았어요! 벽 스크린에 격리 병동 A 코드 [3826]이 나타났어요! (N키)');
        }
        redrawProj();
      },
    });
  });

  // =========================================================================
  // 구역 3: 격리 병동 A (x -14~-4, z -4~4) — 장치 7 · 8
  // =========================================================================
  // 4개 격리실 침대 & 칸막이 장식
  for (let i = 0; i < 4; i++) {
    const bx = -12.6 + (i % 2) * 5.2;
    const bz = i < 2 ? 2.4 : -2.4;
    box(scene, 1.8, 0.45, 0.9, mat('#485452'), bx, 0.225, bz);
    ctx.collider(bx - 0.95, bx + 0.95, bz - 0.5, bz + 0.5);
  }

  // 간호 스테이션 약품함 (인터콤 103→101→104→102 완료 시 개방 → 고압 퓨즈 A + 자석 막대!)
  const nurseCab = B.cabinet({
    x: -13.3, z: 0.0, w: 0.78, h: 1.45, d: 0.58, face: '+x',
    shelves: [0.72], material: darkMetal,
    lock: { when: () => false, lockedText: '병실 인터콤 4개를 회진 순서(103→101→104→102)대로 호출해야 열려요.' },
    prompt: '간호 스테이션 약품함 열기',
  });
  const fuse1 = new THREE.Group();
  fuse1.position.set(-0.18, 0.8, 0.08);
  fuse1.name = 'fuse1';
  cylinder(fuse1, 0.055, 0.055, 0.24, mat('#E8A430', { metalness: 0.7 }), 0, 0, 0, 12);
  hitBox(fuse1, 0.24, 0.3, 0.24);
  nurseCab.inside.add(fuse1);
  B.item(fuse1, { id: 'fuse1', name: '고압 퓨즈 A', icon: '⚡', when: () => nurseCab.isOpen });

  const magnetRod = new THREE.Group();
  magnetRod.position.set(0.18, 0.8, 0.08);
  magnetRod.name = 'magnetRod';
  cylinder(magnetRod, 0.025, 0.025, 0.32, mat('#D84040', { metalness: 0.6 }), 0, 0, 0, 10);
  hitBox(magnetRod, 0.24, 0.34, 0.24);
  nurseCab.inside.add(magnetRod);
  B.item(magnetRod, { id: 'magnetRod', name: '자석 회수 막대', icon: '🧲', when: () => nurseCab.isOpen });

  // 장치 7: 4개 격리실 인터콤 패널 (103 → 101 → 104 → 102)
  const icRooms = [
    { id: '101', x: -11.4, z: 3.86, rot: 0 },
    { id: '102', x: -7.2, z: 3.86, rot: 0 },
    { id: '103', x: -11.4, z: -3.86, rot: Math.PI },
    { id: '104', x: -7.2, z: -3.86, rot: Math.PI },
  ];
  const icBtns = icRooms.map((rm) => {
    const g = new THREE.Group();
    g.position.set(rm.x, 1.42, rm.z);
    g.rotation.y = rm.rot;
    scene.add(g);
    box(g, 0.32, 0.44, 0.08, darkMetal, 0, 0, 0);
    const lab = labelPlane(`${rm.id}호 인터콤`, 0.28, 0.14, { bg: '#162220', color: '#D4EAE0', size: 46, weight: 'bold' });
    lab.position.set(0, 0.1, 0.045);
    g.add(lab);
    const hit = hitBox(g, 0.4, 0.52, 0.2);
    hit.name = 'ic_' + rm.id;
    return {
      obj: hit, id: rm.id, label: `${rm.id}호 인터콤 호출`,
      onPress: () => { asylumAudio.play('beep'); ctx.ui.toast(`치직— ${rm.id}호 인터콤을 호출했어요.`); },
    };
  });
  B.sequence({
    buttons: icBtns,
    answer: ['103', '101', '104', '102'],
    onSolve: () => {
      s.intercomDone = true;
      sound.play('unlock');
      nurseCab.open();
      ctx.ui.toast('회진 호출 확인 완료! 서쪽 간호 스테이션 약품함이 열렸어요.');
    },
  });

  // 장치 8: 104호 바닥 철제 배수구 그릴 + 자석 낚시 (X선실 열쇠 회수!)
  const drainMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.75),
    new THREE.MeshStandardMaterial({ map: makeSteelGrateTex(), roughness: 0.6, metalness: 0.6 })
  );
  drainMesh.rotation.x = -Math.PI / 2;
  drainMesh.position.set(-5.8, 0.015, -2.5);
  drainMesh.name = 'floorDrain';
  scene.add(drainMesh);
  hitBox(drainMesh, 0.85, 0.25, 0.85);
  ctx.interact(drainMesh, {
    prompt: () => (s.drainFished ? null : '배수구 그릴 아래 살펴보기'),
    use: () => {
      if (s.drainFished) return;
      if (!ctx.inv.has('magnetRod')) {
        sound.play('click');
        ctx.ui.toast('철제 배수구 깊은 틈에 금속 열쇠가 반짝여요! 손이 닿지 않으니 자석 막대가 필요해요.');
        return;
      }
      ctx.inv.remove('magnetRod');
      s.drainFished = true;
      ctx.inv.add({ id: 'xrayKey', icon: '🔑', name: 'X선실 열쇠' });
      asylumAudio.play('beep');
      sound.play('unlock');
      ctx.ui.toast('딸깍! 자석 막대로 배수구 틈에서 [X선실 열쇠]를 끌어올렸어요!');
    },
  });

  // =========================================================================
  // 구역 4: 진료실 · X선실 (x 4~14, z -4~4) — 장치 10 · 11 · 12
  // =========================================================================
  // 진찰대 & 의료 선반
  box(scene, 2.0, 0.78, 0.85, mat('#526264'), 6.2, 0.39, -2.5);
  ctx.collider(5.15, 7.25, -2.98, -2.02);

  // 장치 10: X선 판독 라이트박스 (xrayFilm 장착 → 흉부 필름 속 금속 코드 '705' 표시!)
  const xrayBlankTex = canvasTexture(360, 440, (g, w, h) => {
    g.fillStyle = '#182428'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#587880'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#8CB0B8'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    g.fillText('[X선 판독 라이트박스]', w / 2, 190);
    g.font = "20px 'Gowun Dodum', sans-serif";
    g.fillText('필름을 장착하면 백라이트가 켜집니다', w / 2, 236);
  });
  const xrayScanTex = loadTex('xray_scan.png');
  const xrayMat = new THREE.MeshStandardMaterial({ map: xrayBlankTex, roughness: 0.4 });
  const xrayBox = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.18), xrayMat);
  xrayBox.position.set(13.88, 1.72, 1.4);
  xrayBox.rotation.y = -Math.PI / 2;
  xrayBox.name = 'xrayLightbox';
  scene.add(xrayBox);
  hitBox(xrayBox, 1.05, 1.25, 0.25);
  ctx.interact(xrayBox, {
    prompt: () => (s.xrayMounted ? 'X선 필름 다시 보기' : 'X선 라이트박스에 필름 장착하기'),
    use: () => {
      if (!s.xrayMounted) {
        if (!ctx.inv.has('xrayFilm')) {
          sound.play('click');
          ctx.ui.toast('기록보관실 기밀 환자 차트함에서 X선 필름을 먼저 챙겨 오세요!');
          return;
        }
        ctx.inv.remove('xrayFilm');
        s.xrayMounted = true;
        xrayMat.map = xrayScanTex;
        xrayMat.emissive = new THREE.Color('#48889A');
        xrayMat.emissiveMap = xrayScanTex;
        xrayMat.emissiveIntensity = 0.85;
        xrayMat.needsUpdate = true;
        asylumAudio.play('beep');
        recordClue('X선 판독 결과', '흉부 X선 필름 속 금속 코드: 705 (수술실 냉동 시약고 비밀번호)');
        ctx.ui.toast('백라이트가 켜지며 흉부 X선 필름 속 금속 코드 [705]가 선명하게 드러났어요! (N키)');
      } else {
        ctx.ui.toast('X선 필름 속 금속 코드는 [705]예요. 수술실 냉동 시약고에 쓰일 것 같아요.');
      }
    },
  });

  // 장치 11: 정밀 약품 저울 (분동 4개: 2g · 5g · 10g · 15g 중 정확히 17g = 2+5+10 맞추기 → 지하 발전실 열쇠!)
  const pharmSafe = B.cabinet({
    x: 13.2, z: -2.4, w: 0.72, h: 1.25, d: 0.56, face: '-x',
    shelves: [0.62], material: darkMetal,
    lock: { when: () => false, lockedText: '옆의 정밀 약품 저울을 정확히 17g으로 맞춰야 열려요.' },
    prompt: '약품 금고 열기',
  });
  const basementKey = keyMesh('#C87840', 1.25);
  basementKey.name = 'basementKey';
  basementKey.position.set(0, 0.7, 0.08);
  pharmSafe.inside.add(basementKey);
  B.item(basementKey, { id: 'basementKey', name: '지하 발전실 열쇠', icon: '🔑', when: () => pharmSafe.isOpen });

  box(scene, 2.2, 0.88, 0.75, woodDesk, 9.6, 0.44, -3.4);
  ctx.collider(8.45, 10.75, -3.82, -2.98);
  const scaleWeights = [
    { id: 'w2', g: 2, x: 8.85 },
    { id: 'w5', g: 5, x: 9.35 },
    { id: 'w10', g: 10, x: 9.85 },
    { id: 'w15', g: 15, x: 10.35 },
  ];
  const scaleOn = [false, false, false, false];
  const scaleDispMat = new THREE.MeshBasicMaterial({ map: null });
  const redrawScale = () => {
    const sum = scaleWeights.reduce((acc, w, i) => acc + (scaleOn[i] ? w.g : 0), 0);
    scaleDispMat.map = canvasTexture(300, 110, (g, w, h) => {
      g.fillStyle = s.scaleDone ? '#14532D' : '#10181C'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6898A4'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#E2F4F8'; g.font = "bold 34px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`저울: ${sum}g / 목표 17g`, w / 2, h / 2);
    });
    scaleDispMat.needsUpdate = true;
  };
  redrawScale();
  const scaleDisp = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.28), scaleDispMat);
  scaleDisp.position.set(9.6, 1.48, -3.84);
  scene.add(scaleDisp);

  scaleWeights.forEach((wt, idx) => {
    const wg = new THREE.Group();
    wg.position.set(wt.x, 0.94, -3.35);
    scene.add(wg);
    const cyl = cylinder(wg, 0.08, 0.1, 0.14, brassMat, 0, 0.07, 0, 14);
    const lab = labelPlane(`${wt.g}g`, 0.24, 0.11, { bg: '#162022', color: '#F2E6C8', size: 64, weight: 'bold' });
    lab.position.set(0, 0.22, 0.12);
    wg.add(lab);
    const hit = hitBox(wg, 0.32, 0.34, 0.32);
    hit.name = wt.id;
    ctx.interact(hit, {
      prompt: () => (s.scaleDone ? null : `${wt.g}g 분동 ${scaleOn[idx] ? '내리기' : '올리기'}`),
      use: () => {
        if (s.scaleDone) return;
        scaleOn[idx] = !scaleOn[idx];
        cyl.position.y = scaleOn[idx] ? 0.14 : 0.07;
        asylumAudio.play('beep');
        const sum = scaleWeights.reduce((acc, w, i) => acc + (scaleOn[i] ? w.g : 0), 0);
        if (sum === 17) {
          s.scaleDone = true;
          sound.play('unlock');
          pharmSafe.open();
          ctx.ui.toast('정확히 17g! 옆의 약품 금고가 열리며 지하 발전실 열쇠가 드러났어요.');
        }
        redrawScale();
      },
    });
  });

  // 장치 12: 3-채널 심전도(ECG) 오실로스코프 주파수 동기화 (A:2, B:3, C:1 → 고압 퓨즈 B 획득!)
  const ecgCab = B.cabinet({
    x: 6.2, z: 3.42, w: 0.72, h: 1.25, d: 0.54, face: '-z',
    shelves: [0.62], material: darkMetal,
    lock: { when: () => false, lockedText: '옆의 심전도(ECG) 주파수 3채널을 목표 파형(2·3·1)에 맞춰야 열려요.' },
    prompt: '의료 장비함 열기',
  });
  const fuse2 = new THREE.Group();
  fuse2.position.set(0, 0.7, 0.06);
  fuse2.name = 'fuse2';
  cylinder(fuse2, 0.055, 0.055, 0.24, mat('#38BDF8', { metalness: 0.7 }), 0, 0, 0, 12);
  hitBox(fuse2, 0.24, 0.3, 0.24);
  ecgCab.inside.add(fuse2);
  B.item(fuse2, { id: 'fuse2', name: '고압 퓨즈 B', icon: '⚡', when: () => ecgCab.isOpen });

  const ecgTargets = [2, 3, 1];
  const ecgVals = [0, 0, 0];
  const ecgScrMat = new THREE.MeshBasicMaterial({ map: null });
  const redrawEcg = () => {
    ecgScrMat.map = canvasTexture(420, 200, (g, w, h) => {
      g.fillStyle = '#071410'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1E4A38'; g.lineWidth = 2;
      for (let x = 0; x < w; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      // 목표 파형(회색 점선) & 현재 파형(초록 실선)
      g.strokeStyle = s.ecgDone ? '#4ADE80' : '#FDE047';
      g.lineWidth = 4;
      g.beginPath();
      for (let x = 10; x < w - 10; x += 4) {
        const t = x / w * Math.PI * 6;
        const amp = 14 + ecgVals[0] * 10;
        const y = h / 2 + Math.sin(t * (1 + ecgVals[1] * 0.4) + ecgVals[2]) * amp;
        if (x === 10) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#9EFFB8'; g.font = "bold 20px 'Gowun Dodum', sans-serif";
      g.fillText(`ECG 동기화 — A:${ecgVals[0]} B:${ecgVals[1]} C:${ecgVals[2]} (목표 2·3·1)`, 16, 30);
    });
    ecgScrMat.needsUpdate = true;
  };
  redrawEcg();
  const ecgScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.56), ecgScrMat);
  ecgScreen.position.set(9.2, 1.72, 3.86);
  ecgScreen.rotation.y = Math.PI;
  scene.add(ecgScreen);

  ['A', 'B', 'C'].forEach((ch, idx) => {
    const kg = new THREE.Group();
    kg.position.set(8.6 + idx * 0.6, 1.2, 3.82);
    kg.rotation.y = Math.PI;
    scene.add(kg);
    cylinder(kg, 0.085, 0.095, 0.1, darkMetal, 0, 0, 0, 14).rotation.x = Math.PI / 2;
    const lab = labelPlane(`ECG ${ch}`, 0.24, 0.1, { bg: '#0E1C18', color: '#9EFFB8', size: 48, weight: 'bold' });
    lab.position.set(0, -0.16, 0.02);
    kg.add(lab);
    const hit = hitBox(kg, 0.32, 0.36, 0.24);
    hit.name = 'ecg_' + ch;
    ctx.interact(hit, {
      prompt: () => (s.ecgDone ? null : `심전도 채널 ${ch} 노브 돌리기`),
      use: () => {
        if (s.ecgDone) return;
        ecgVals[idx] = (ecgVals[idx] + 1) % 4;
        asylumAudio.play('beep');
        if (ecgVals.every((v, i) => v === ecgTargets[i])) {
          s.ecgDone = true;
          sound.play('unlock');
          ecgCab.open();
          ctx.ui.toast('심전도 3채널 파형 동기화 완료! 의료 장비함이 열리며 고압 퓨즈 B가 나왔어요.');
        }
        redrawEcg();
      },
    });
  });

  // =========================================================================
  // 구역 5: 지하 보일러 · 발전실 (x -14~-4, z -12~-4) — 장치 14 · 15 · 16
  // =========================================================================
  // 지하 캠코더 비상 충전 독
  const charger2 = box(scene, 0.42, 0.9, 0.36, darkMetal, -5.0, 0.45, -11.3);
  charger2.name = 'baseCharger';
  ctx.interact(charger2, {
    prompt: () => '지하 충전 독에서 캠코더 충전 (100%)',
    use: () => {
      s.battery = 100;
      asylumAudio.play('beep');
      updateCamHud();
      ctx.ui.toast('지하 충전 독에서 캠코더 배터리를 100% 완충했어요!');
    },
  });

  // 거대 보일러 탱크 & 증기 배관
  cylinder(scene, 0.85, 0.85, 2.4, rustMetal, -12.6, 1.2, -10.4, 18);
  ctx.collider(-13.6, -11.6, -11.4, -9.4);

  // 보일러 압력 연립방정식 안내판 + 5단 차단기 소수 합 안내판
  const boilerSign = B.plate(
    canvasTexture(480, 260, (g, w, h) => {
      g.fillStyle = '#24160E'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#D97706'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#FDE68A'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[지하 보일러 증기압 & 발전기 매뉴얼]', w / 2, 44);
      g.fillStyle = '#F8FAFC'; g.font = "bold 22px monospace";
      g.fillText('2X + Y = 7  |  Y + 2Z = 5  |  X + Z = 5', w / 2, 102);
      g.fillStyle = '#FDBA74'; g.font = "bold 20px 'Gowun Dodum', sans-serif";
      g.fillText('• 고압 퓨즈 A·B 두 개를 모두 장착하세요', w / 2, 158);
      g.fillText('• 5단 차단기: 10 미만 소수의 합(2진수) 입력', w / 2, 198);
    }),
    1.6, 0.88, -13.88, 1.85, -7.2, '+x'
  );
  ctx.interact(boilerSign, {
    prompt: () => '지하 발전실 매뉴얼 보기',
    use: () => {
      recordClue('지하 보일러 & 발전기', '증기 밸브: 2X+Y=7, Y+2Z=5, X+Z=5 (X=3,Y=1,Z=2) / 5단 차단기: 10미만 소수합 17(10001)');
      ctx.ui.toast('보일러 압력식과 발전기 차단기 규칙을 수첩에 기록했어요! (N키)');
    },
  });

  // 장치 14: 보일러 증기 밸브 3개 연립방정식 (X:3, Y:1, Z:2)
  const bTargets = [3, 1, 2];
  const bVals = [0, 0, 0];
  ['X', 'Y', 'Z'].forEach((lbl, idx) => {
    const vx = -11.4 + idx * 1.65;
    const vg = new THREE.Group();
    vg.position.set(vx, 1.35, -4.18);
    scene.add(vg);
    const wheel = new THREE.Group();
    vg.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 18), mat('#B91C1C', { metalness: 0.55 })));
    box(wheel, 0.44, 0.04, 0.04, mat('#991B1B'), 0, 0, 0, false);
    const gMat = new THREE.MeshBasicMaterial({ map: null });
    const redraw = () => {
      gMat.map = canvasTexture(200, 90, (g, w, h) => {
        g.fillStyle = s.boilerDone ? '#14532D' : '#1E2426'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#F8FAFC'; g.font = "bold 36px 'Gowun Dodum', sans-serif";
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${lbl} : ${bVals[idx]}`, w / 2, h / 2);
      });
      gMat.needsUpdate = true;
    };
    redraw();
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.2), gMat);
    gp.position.set(0, 0.36, 0.04);
    vg.add(gp);
    const hit = hitBox(vg, 0.65, 0.85, 0.42);
    hit.name = 'bvalve_' + lbl;
    ctx.interact(hit, {
      prompt: () => (s.boilerDone ? null : `증기 밸브 ${lbl} 돌리기`),
      use: () => {
        if (s.boilerDone) return;
        bVals[idx] = (bVals[idx] + 1) % 4;
        wheel.rotation.z -= Math.PI / 2;
        redraw();
        asylumAudio.play('beep');
        if (bVals.every((v, i) => v === bTargets[i])) {
          s.boilerDone = true;
          redraw();
          sound.play('unlock');
          ctx.ui.toast('쉬이이익—! 보일러 증기압(3,1,2) 균형이 맞춰졌어요!');
        }
      },
    });
  });

  // 장치 15: 고압 퓨즈 박스 (fuse1 + fuse2 장착)
  const fuseBox = box(scene, 0.72, 0.9, 0.24, darkMetal, -10.8, 1.4, -11.84);
  fuseBox.name = 'fuseBox';
  const fLed1 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.08), new THREE.MeshBasicMaterial({ color: '#7F1D1D' }));
  fLed1.position.set(-0.16, 0.22, 0.13);
  const fLed2 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.08), new THREE.MeshBasicMaterial({ color: '#7F1D1D' }));
  fLed2.position.set(0.16, 0.22, 0.13);
  fuseBox.add(fLed1, fLed2);
  ctx.interact(fuseBox, {
    prompt: () => (s.fuse1In && s.fuse2In ? null : '고압 퓨즈 박스 확인 / 퓨즈 장착'),
    use: () => {
      let placed = false;
      if (ctx.inv.has('fuse1') && !s.fuse1In) {
        ctx.inv.remove('fuse1'); s.fuse1In = true; fLed1.material.color.set('#22C55E'); placed = true;
      }
      if (ctx.inv.has('fuse2') && !s.fuse2In) {
        ctx.inv.remove('fuse2'); s.fuse2In = true; fLed2.material.color.set('#22C55E'); placed = true;
      }
      if (placed) {
        asylumAudio.play('beep');
        ctx.ui.toast(s.fuse1In && s.fuse2In ? '고압 퓨즈 A·B 모두 장착 완료!' : '퓨즈 1개를 장착했어요. 나머지 퓨즈도 찾아 끼우세요!');
      } else {
        sound.play('wrong');
        ctx.ui.toast('격리 병동 A(퓨즈 A)와 X선실(퓨즈 B)에서 고압 퓨즈 2개를 찾아와야 해요.');
      }
    },
  });

  // 장치 16: 5단 비상 발전기 차단기 (소수 합 17 = 10001) + 시동 버튼
  const genPanel = new THREE.Group();
  genPanel.position.set(-8.4, 1.4, -11.86);
  scene.add(genPanel);
  box(genPanel, 1.38, 0.62, 0.05, darkMetal, 0, 0, -0.02);
  const gpTitle = labelPlane('5단 발전기 차단기 (10 미만 소수의 합)', 1.15, 0.12, { bg: '#D97706', color: '#111', size: 36, weight: 'bold' });
  gpTitle.position.set(0, 0.24, 0.02);
  genPanel.add(gpTitle);
  B.levers({
    parent: genPanel, z: 0.02,
    answer: [true, false, false, false, true],
    labels: ['16', '8', '4', '2', '1'],
    onSolve: () => {
      s.breakerDone = true;
      asylumAudio.play('beep');
      ctx.ui.toast('차단기 10001(17) 설정 완료! 이제 옆의 빨간 발전기 시동 버튼을 누르세요!');
    },
  });

  const genStartBtn = box(scene, 0.44, 1.05, 0.42, rustMetal, -6.6, 0.525, -11.4);
  genStartBtn.name = 'genStartBtn';
  cylinder(scene, 0.11, 0.11, 0.08, mat('#DC2626'), -6.6, 1.09, -11.4, 14);
  ctx.collider(-6.9, -6.3, -11.7, -11.1);
  ctx.interact(genStartBtn, {
    prompt: () => (s.genStarted ? null : '비상 발전기 시동 걸기'),
    use: () => {
      if (s.genStarted) return;
      if (!s.boilerDone) { sound.play('wrong'); return ctx.ui.toast('먼저 보일러 증기 밸브(X, Y, Z) 압력을 맞춰야 해요!'); }
      if (!s.fuse1In || !s.fuse2In) { sound.play('wrong'); return ctx.ui.toast('먼저 고압 퓨즈 A·B를 모두 장착해야 해요!'); }
      if (!s.breakerDone) { sound.play('wrong'); return ctx.ui.toast('먼저 5단 발전기 차단기를 맞춰야 해요!'); }
      s.genStarted = true;
      asylumAudio.play('gen');
      sound.play('unlock');
      doorLab.open();
      ctx.ui.toast('우우우웅—!! 비상 발전기가 가동되며 수술·전기치료실 전자문이 열렸어요!');
    },
  });

  // =========================================================================
  // 구역 6: 수술 · 전기치료실 (x 4~14, z -12~-4) — 장치 17 · 18
  // =========================================================================
  // 수술대
  box(scene, 2.2, 0.85, 0.9, mat('#647678', { metalness: 0.5 }), 9.0, 0.425, -8.0);
  ctx.collider(7.85, 10.15, -8.5, -7.5);

  // 3상 변압기 설명판
  B.plate(
    canvasTexture(460, 220, (g, w, h) => {
      g.fillStyle = '#0D1E22'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#38BDF8'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#BAE6FD'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[3상 연동 변압기 동기화]', w / 2, 48);
      g.fillStyle = '#E2E8F0'; g.font = "20px 'Gowun Dodum', sans-serif";
      g.fillText('A·B·C 3개 위상을 모두 0°로 맞추면', w / 2, 106);
      g.fillText('중앙 보안 통제실 원격 잠금이 해제됩니다.', w / 2, 142);
      g.fillStyle = '#FDE047';
      g.fillText('(연동 규칙: A→A·B / B→B·C / C→C·A 동시 +90°)', w / 2, 186);
    }),
    1.55, 0.74, 9.0, 1.95, -4.12, '-z'
  );

  // 장치 17: 3상 연동 변압기 (초기 90°, 180°, 270° → A 2회, C 1회로 모두 0°!)
  const pAngles = ['0°', '90°', '180°', '270°'];
  const pVals = [1, 2, 3];
  const pMats = [];
  const redrawPhases = () => {
    ['A', 'B', 'C'].forEach((lbl, i) => {
      pMats[i].map = canvasTexture(220, 96, (g, w, h) => {
        g.fillStyle = pVals[i] === 0 ? '#14532D' : '#101C22'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#38BDF8'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#F8FAFC'; g.font = "bold 34px 'Gowun Dodum', sans-serif";
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${lbl}: ${pAngles[pVals[i]]}`, w / 2, h / 2);
      });
      pMats[i].needsUpdate = true;
    });
  };
  ['A', 'B', 'C'].forEach((lbl, idx) => {
    const px = 7.2 + idx * 1.8;
    const pg = new THREE.Group();
    pg.position.set(px, 1.15, -4.45);
    pg.rotation.y = Math.PI;
    scene.add(pg);
    cylinder(pg, 0.28, 0.32, 0.9, darkMetal, 0, -0.45, 0, 14);
    const pm = new THREE.MeshBasicMaterial({ map: null });
    pMats.push(pm);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), pm);
    pl.position.set(0, 0.28, 0.04);
    pg.add(pl);
    const hit = hitBox(pg, 0.72, 1.15, 0.65);
    hit.name = 'phase_' + lbl;
    ctx.interact(hit, {
      prompt: () => (s.phaseDone ? null : `3상 변압기 ${lbl} 위상 돌리기`),
      use: () => {
        if (s.phaseDone) return;
        pVals[idx] = (pVals[idx] + 1) % 4;
        pVals[(idx + 1) % 3] = (pVals[(idx + 1) % 3] + 1) % 4;
        redrawPhases();
        asylumAudio.play('beep');
        if (pVals.every((v) => v === 0)) {
          s.phaseDone = true;
          sound.play('unlock');
          ctx.ui.toast('3상 변압기 0° 동기화 완료! 중앙 보안 통제실 원격 잠금이 해제됐어요!');
        }
      },
    });
  });
  redrawPhases();

  // 장치 18: 냉동 시약고 ('705' / '999') → 병원장 마스터 카드키(masterCard)
  const cryoSafe = B.cabinet({
    x: 13.2, z: -8.0, w: 0.78, h: 1.45, d: 0.58, face: '-x',
    shelves: [0.75], material: mat('#3B5864', { metalness: 0.55, roughness: 0.35 }),
    lock: { code: ['705', '999'], title: '냉동 시약고 해동 코드 (3자리)' },
    prompt: '냉동 시약고 열기',
    onOpen: () => {
      s.cryoOpen = true;
      asylumAudio.play('beep');
      ctx.ui.toast('냉동 시약고가 열렸어요! 안에서 병원장 마스터 카드키가 나왔어요.');
    },
  });
  cryoSafe.door.name = 'cryoSafeDoor';
  const masterCard = keyMesh('#38E080', 1.3);
  masterCard.name = 'masterCard';
  masterCard.position.set(0, 0.82, 0.08);
  cryoSafe.inside.add(masterCard);
  B.item(masterCard, { id: 'masterCard', name: '병원장 마스터 카드키', icon: '💳', when: () => cryoSafe.isOpen });

  // =========================================================================
  // 구역 7: 중앙 보안 통제실 (x -4~4, z -12~-5) — 장치 19 (CCTV + 오버라이드 → 최종 추격!)
  // =========================================================================
  box(scene, 3.8, 0.92, 0.85, darkMetal, 0.0, 0.46, -10.6);
  ctx.collider(-1.95, 1.95, -11.08, -10.12);

  // 장치 19-A: 3채널 보안 CCTV 모니터
  const cctvMon = new THREE.Group();
  cctvMon.position.set(-0.9, 1.24, -10.55);
  scene.add(cctvMon);
  box(cctvMon, 0.84, 0.52, 0.34, darkMetal, 0, 0, 0);
  const monFace = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), new THREE.MeshBasicMaterial({ map: loadTex('cctv_1.png') }));
  monFace.position.set(0, 0.02, 0.175);
  cctvMon.add(monFace);
  const cctvHit = hitBox(cctvMon, 0.95, 0.68, 0.5);
  cctvHit.name = 'securityCctv';
  ctx.interact(cctvHit, {
    prompt: () => '보안 통제실 3채널 CCTV 보기',
    use: () => openCctv(),
  });

  // 장치 19-B: 정문 셔터 오버라이드 레버 (책상 위 우측 배치) → 최종 아웃라스트 추격전 발동!
  const overrideStand = box(scene, 0.46, 0.42, 0.36, darkMetal, 1.2, 1.13, -10.42);
  overrideStand.name = 'shutterOverride';
  cylinder(scene, 0.11, 0.11, 0.08, mat('#EF4444'), 1.2, 1.38, -10.42, 14);
  hitBox(overrideStand, 0.56, 0.56, 0.46);
  ctx.interact(overrideStand, {
    prompt: () => (s.shutterOverride ? null : '정문 비상 셔터 오버라이드 해제'),
    use: () => {
      if (s.shutterOverride) return;
      s.shutterOverride = true;
      exitLed.material.color.set('#EAB308');
      asylumAudio.play('gen');
      sound.play('unlock');
      ctx.ui.toast('정문 비상 셔터 오버라이드 해제! 남쪽 정문 단말기에 CCTV 코드(6294)를 입력해 탈출하세요!');
      if (ctx.scare) {
        blackout = 0.7;
        later(600, () => {
          triggerScare(620);
          escapeChase = true;
          asylumAudio.setChase(true);
          chaser.g.position.set(0.0, 0, -2.5);
          chaser.g.visible = true;
          chaseHud.style.display = 'block';
          ctx.ui.toast('경보— 제7병동 그림자가 복도에서 쫓아와요! 남쪽 정문 셔터까지 전력으로 뛰세요!');
        });
      }
    },
  });

  // 복도 공포 장식 (쓰러진 링거대 & 적외선 낙서)
  cylinder(scene, 0.02, 0.02, 1.6, darkMetal, -2.6, 0.15, 3.2, 8).rotation.z = Math.PI / 2;
  const irWarn = registerIrOnly(new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.48),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(420, 110, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#7DFF9E';
        g.font = "bold 46px 'Gowun Dodum', sans-serif";
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('DON\'T LOOK BACK', w / 2, h / 2);
      }),
      transparent: true,
    })
  ));
  irWarn.position.set(-3.88, 1.75, 4.2);
  irWarn.rotation.y = Math.PI / 2;
  scene.add(irWarn);

  ctx.setGoal('캠코더 나이트비전(F키)으로 단서를 찾고 20개 장치를 가동해 제7병동을 탈출하세요. (N키: 수첩)');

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
      near = Math.min(1, Math.max(0.16, (d / 2.3) * (d / 2.3)));
    }
    return near;
  }

  let flickT = 3.5;
  let hudTick = 0;
  const camDir = new THREE.Vector3();

  return {
    hint() {
      if (!s.lobbySafe) return '로비에서 [F] 키로 나이트비전을 켜면 북쪽 공고판에 숨겨진 숫자 417이 보여요. 접수대 금고에 입력하세요.';
      if (!s.tubeSent) return '로비 북동쪽 공압 튜브 레버를 당겨 격리 병동 회진 순서(103→101→104→102)를 확인하세요.';
      if (!s.loDone) return '기록보관실 3×3 전자 잠금: 꺼진 대각선 3칸(1,1 · 2,2 · 3,3)을 누르면 X선 필름이 나와요.';
      if (!s.projDone) return '기록보관실 마이크로필름 영사기 다이얼을 초점:2, 조리개:1, 배율:3으로 맞추면 코드 3826이 나와요.';
      if (!s.intercomDone) return '격리 병동 A(3826)의 인터콤 4개를 103호→101호→104호→102호 순으로 호출하세요.';
      if (!s.drainFished) return '간호 스테이션 약품함에서 자석 막대를 챙겨 104호 바닥 배수구에서 X선실 열쇠를 꺼내세요.';
      if (!s.xrayMounted) return 'X선실 라이트박스에 X선 필름을 끼우면 냉동 시약고 코드 705가 보여요.';
      if (!s.scaleDone) return 'X선실 정밀 약품 저울에 2g + 5g + 10g 분동을 올려 17g을 맞추면 지하 발전실 열쇠가 나와요.';
      if (!s.ecgDone) return 'X선실 심전도(ECG) 노브를 A:2, B:3, C:1로 맞추면 고압 퓨즈 B가 나와요.';
      if (!s.boilerDone) return '지하 발전실 증기 밸브 연립방정식(2X+Y=7, Y+2Z=5, X+Z=5)의 해는 X:3, Y:1, Z:2예요.';
      if (!s.genStarted) return '지하 퓨즈 박스에 퓨즈 A·B를 끼우고, 5단 차단기를 10001(16▲, 1▲)로 맞춘 뒤 시동 버튼을 누르세요.';
      if (!s.phaseDone) return '수술실 3상 연동 변압기(초기 90·180·270°): A를 2번, C를 1번 돌리면 모두 0°가 돼요!';
      if (!s.cryoOpen) return '수술실 냉동 시약고에 X선 코드 705를 입력해 병원장 마스터 카드키를 챙기세요.';
      if (!s.shutterOverride) return '중앙 보안 통제실에서 CCTV(코드 6294)를 확인하고 정문 셔터 오버라이드를 해제하세요.';
      return '남쪽 정문 비상 셔터 단말기에 6294를 입력해 탈출하세요!';
    },
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);
      if (chaseCool > 0) chaseCool = Math.max(0, chaseCool - dt);

      // 나이트비전 배터리 소모 (초당 0.45%)
      if (s.nvOn) {
        s.battery = Math.max(0, s.battery - dt * 0.45);
        if (s.battery <= 0) {
          setNightVision(false);
          ctx.ui.toast('캠코더 배터리가 모두 방전됐어요! 충전 독에서 충전하세요.');
        }
      }
      hudTick += dt;
      if (hudTick > 0.4) { hudTick = 0; updateCamHud(); }

      // 손전등 / 나이트비전 조명 전환
      if (s.nvOn) {
        torch.color.set(0x78ff98);
        torch.angle = Math.PI / 2.6;
        torch.intensity = (blackout > 0 ? 4 : 68) * nearSmooth;
      } else {
        torch.color.set(0xd2e4de);
        torch.angle = Math.PI / 4.2;
        torch.intensity = (blackout > 0 ? 0 : 38) * nearSmooth;
      }

      // 형광등 깜빡임
      flickT -= dt;
      if (flickT <= 0) {
        flickT = 3.2 + Math.random() * 4.8;
        const L = lamps[Math.floor(Math.random() * lamps.length)];
        L.flick = 0.4 + Math.random() * 0.5;
      }
      lamps.forEach((L) => {
        if (L.flick > 0) L.flick = Math.max(0, L.flick - dt);
        const drop = L.flick > 0 && Math.random() < 0.55 ? 0.12 : 1;
        const powerMult = L.emergency && !s.genStarted ? 0.25 : 1.0;
        L.l.intensity = blackout > 0 ? 0 : L.base * drop * powerMult;
      });

      // 탈출 셔터 상승 애니메이션
      if (s.exit && shutterMesh.position.y < 3.6) {
        shutterMesh.position.y += dt * 2.1;
      }

      // 180도 뒤돌아보기 기습
      if (ambushArmed && performance.now() - ambushArmed.armedAt > 350) {
        camera.getWorldDirection(camDir);
        const dot = camDir.x * ambushArmed.initX + camDir.z * ambushArmed.initZ;
        if (dot < -0.5) {
          const cfg = ambushArmed;
          ambushArmed = null;
          const len = Math.hypot(camDir.x, camDir.z) || 1;
          const fx = camDir.x / len, fz = camDir.z / len;
          startGhostMove({
            from: [camera.position.x + fx * cfg.dist, camera.position.z + fz * cfg.dist],
            to: [camera.position.x + fx * 0.65, camera.position.z + fz * 0.65],
            dur: 0.48,
            msg: cfg.msg,
          });
          triggerScare(520);
        }
      }

      if (ghostMove) {
        ghostMove.elapsed += dt;
        const p = Math.min(1, ghostMove.elapsed / ghostMove.dur);
        ghost.g.position.x = ghostMove.from[0] + (ghostMove.to[0] - ghostMove.from[0]) * p;
        ghost.g.position.z = ghostMove.from[1] + (ghostMove.to[1] - ghostMove.from[1]) * p;
        ghost.g.lookAt(camera.position.x, 0, camera.position.z);
        if (p >= 1) { ghost.g.visible = false; ghostMove = null; }
      }

      // 최종 아웃라스트 추격전
      if (escapeChase && !s.exit) {
        const dx = camera.position.x - chaser.g.position.x;
        const dz = camera.position.z - chaser.g.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        const speed = 1.95;
        chaser.g.position.x += (dx / dist) * speed * dt;
        chaser.g.position.z += (dz / dist) * speed * dt;
        chaser.g.lookAt(camera.position.x, 0, camera.position.z);
        chaseHud.textContent = `⚠️ 제7병동 그림자 추격 중 — 거리: ${dist.toFixed(1)}m (남쪽 정문 셔터로 뛰세요!)`;
        if (dist < 1.15 && chaseCool <= 0) {
          chaseCool = 2.6;
          triggerScare(720);
          camera.position.set(checkpoint.x, 1.6, checkpoint.z);
          camera.rotation.y = checkpoint.yaw;
          chaser.g.position.set(0.0, 0, -2.5);
          ctx.ui.toast(`그림자에게 붙잡혔어요! (${checkpoint.name} 체크포인트로 복귀)`);
        }
      }
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      if (scareTimer) clearInterval(scareTimer);
      timers.forEach(clearTimeout);
      asylumAudio.stop();
      uiRoot.remove();
    },
  };
}
