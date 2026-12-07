// 마운트사이드 정신병원: 제7병동 (HARDCORE / GLB VER.) — 아웃라스트(Outlast) 스타일 최상 난이도 공포 테마
// (난이도: 최상 · 9구역 28×24m · 독창적 의료·정신병동 물리장치 20개 · GLB 3D 괴물 모델 + 추리 난이도 전면 개편)
//
// ※ 하드코어 개편 사항:
//    1. GLTFLoader로 assets/mount-asylum/monster.glb 자동 로드 (키 1.85m 자동 정규화 + 내장 애니메이션 재생, 실패 시 기존 메쉬 폴백)
//    2. 화면 밝기·안개·손전등 광량 최적화 (시야 확보 + 공포 대비 유지) & 어색한 도형 핏자국 제거
//    3. 모든 장치의 직접 정답 문구 삭제 → 다른 방 차트·수첩·공식·논리 조건을 교차 추리해야 해독 가능
//       - 로비 UV 손톱 획수: 거울 역순 판독 (2·6·3 → 362)
//       - 패딩 독방 3×3 매트: 바닥 좌표 제거, 방향 화살표로 공간 추리
//       - 알약 처방기: 정답 요약 삭제, 4개 순수 논리 조건으로 직접 배치
//       - 구속복 마네킹: 은유 지문 해독 / 로르샤흐: 미세 비대칭 판별
//       - 2중 X선: 합성 수치 연산(412 + 427 = 839) / 발전기: 안전규정(4 BAR 직전 = 3 BAR) / 제세동기: 체중 공식(80kg × 2.5J = 200J)
//    4. 오답 소음 어그로 패널티: 장치 오답 시 경보 + 순간 정전 + 3D 괴물 돌진 기습
//    5. 나이트비전 배터리 압박: 소모 속도 상향 + 충전 독 횟수 제한(각 3회, +60%)
//
// ※ 기존 20개 물리 기믹 · 오브젝트 name · 테스터 마스터 키('999' / '9999') 100% 호환

import { canvasTexture, mat, box, cylinder, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.2;
const X0 = -14.0, X1 = 14.0, Z0 = -12.0, Z1 = 12.0;

const ROOMS = [
  { name: '입원 수속 로비', x0: -14.0, x1: -4.0, z0: 4.0, z1: 12.0 },
  { name: '중앙 병동 복도', x0: -4.0, x1: 4.0, z0: -5.0, z1: 12.0 },
  { name: '기록보관 · 상담실', x0: 4.0, x1: 14.0, z0: 4.0, z1: 12.0 },
  { name: '격리 병동 · 패딩 독방', x0: -14.0, x1: -4.0, z0: -4.0, z1: 4.0 },
  { name: '조제실 · X선 판독실', x0: 4.0, x1: 14.0, z0: -4.0, z1: 4.0 },
  { name: '지하 수치료 · 발전실', x0: -14.0, x1: -4.0, z0: -12.0, z1: -4.0 },
  { name: '전기충격 치료실', x0: 4.0, x1: 14.0, z0: -12.0, z1: -4.0 },
  { name: '중앙 보안 통제실', x0: -4.0, x1: 4.0, z0: -12.0, z1: -5.0 },
];

export default {
  id: 'mount-asylum',
  level: '최상',
  name: '마운트사이드 정신병원: 제7병동',
  desc: '하드코어 공포 · 최상 · GLB 3D 괴물 · 교차 추리 · 오답 기습 패널티 · 나이트비전[F] · 9구역 · 20기믹',
  author: '제7병동 탐사 기자',
  ready: true,
  scary: true,
  goal: '캠코더 나이트비전(F키)과 흩어진 단서를 교차 추리해 20개 물리장치를 풀고 제7병동을 탈출하기',
  ambient: 'hospital',
  maxHints: 5,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -9.0, z: 9.8, yaw: 0 },
  rooms: ROOMS,
  build,
};

// =====================================================================
// 1. 공포 WAV 오디오 매니저 (BGM 자동 언락 + 점프스케어 + 캠코더 + 심장박동)
// =====================================================================
function createAsylumAudio() {
  const base = 'assets/mount-asylum/';
  const bgm = new Audio(base + 'bgm.wav');
  bgm.loop = true;
  bgm.volume = 0.65;

  const heartbeat = new Audio(base + 'heartbeat.wav');
  heartbeat.loop = true;
  heartbeat.volume = 0.92;

  const sfx = {
    scare: new Audio(base + 'scare.wav'),
    nv: new Audio(base + 'nv_on.wav'),
    gen: new Audio(base + 'gen_start.wav'),
    beep: new Audio(base + 'beep.wav'),
  };
  sfx.scare.volume = 0.98;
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
// 2. 깔끔한 절차적 폐병동 질감 텍스처 (어색한 도형 핏자국 제거 · 노이즈/균열 중심)
// =====================================================================
function makeAsylumTileTex(c1, c2, grout, rx, ry) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
        g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        // 미세한 때와 마모 노이즈
        for (let k = 0; k < 8; k++) {
          g.fillStyle = k % 2 === 0 ? 'rgba(6,10,9,0.16)' : 'rgba(130,145,140,0.06)';
          g.fillRect(
            x * 64 + 4 + ((x * 29 + y * 17 + k * 19) % 44),
            y * 64 + 4 + ((x * 13 + y * 31 + k * 23) % 44),
            12, 8
          );
        }
        if ((x * 3 + y * 7) % 5 === 0) {
          g.strokeStyle = 'rgba(0,0,0,0.42)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(x * 64 + 8, y * 64 + 12);
          g.lineTo(x * 64 + 34, y * 64 + 29);
          g.lineTo(x * 64 + 54, y * 64 + 48);
          g.stroke();
        }
      }
    }
  }, [rx, ry]);
}

function makeAsylumWallTex(topCol, botCol, stripeCol, rx) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = topCol;
    g.fillRect(0, 0, w, h);
    g.fillStyle = botCol;
    g.fillRect(0, h * 0.56, w, h * 0.44);
    g.fillStyle = stripeCol;
    g.fillRect(0, h * 0.55, w, 6);
    // 미세한 콘크리트 입자 + 하단 습기 그라데이션 (반복 패턴 티 안 나게)
    const grad = g.createLinearGradient(0, h * 0.65, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(6,10,8,0.45)');
    g.fillStyle = grad;
    g.fillRect(0, h * 0.65, w, h * 0.35);

    for (let i = 0; i < 320; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(180,195,190,0.05)';
      g.fillRect((i * 53) % w, (i * 97) % h, 4 + (i % 5), 3 + (i % 4));
    }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(10,16,14,0.18)';
      g.fillRect((i * 71) % w, (i * 43) % h, 2, 18 + (i % 4) * 10);
    }
  }, [rx, 1]);
}

function makePaddedWallTex(rx, ry) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#525A56';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#222826';
    g.lineWidth = 5;
    for (let y = 0; y < h; y += 64) {
      for (let x = 0; x < w; x += 64) {
        g.fillStyle = 'rgba(15,20,18,0.14)';
        g.fillRect(x + 6, y + 6, 52, 52);
        g.strokeRect(x + 2, y + 2, 60, 60);
        g.beginPath();
        g.moveTo(x + 2, y + 2); g.lineTo(x + 62, y + 62);
        g.moveTo(x + 62, y + 2); g.lineTo(x + 2, y + 62);
        g.stroke();
        g.fillStyle = '#181E1C';
        g.beginPath(); g.arc(x + 32, y + 32, 4.5, 0, Math.PI * 2); g.fill();
      }
    }
  }, [rx, ry]);
}

function makeConcreteTex(rx, ry) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#242A2A';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.24)' : 'rgba(130,145,142,0.08)';
      g.fillRect((i * 73) % w, (i * 139) % h, 6, 5);
    }
  }, [rx, ry]);
}

function makeWornWoodTex() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3B2B20';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = y % 6 === 0 ? 'rgba(12,8,4,0.3)' : 'rgba(95,70,50,0.12)';
      g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 36; i++) {
      g.fillStyle = 'rgba(8,6,4,0.22)';
      g.fillRect((i * 53) % w, (i * 71) % h, 26, 2);
    }
  }, [2, 2]);
}

function makeGrimeMetalTex(baseCol, rustCol) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = baseCol;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 3 === 0 ? rustCol : 'rgba(0,0,0,0.22)';
      g.fillRect((i * 67) % w, (i * 97) % h, 9 + (i % 12), 5 + (i % 8));
    }
    g.strokeStyle = 'rgba(0,0,0,0.48)';
    g.lineWidth = 4;
    g.strokeRect(4, 4, w - 8, h - 8);
  }, [2, 2]);
}

function makeWornFabricTex(baseCol = '#C2BAA8') {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = baseCol;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      g.fillStyle = 'rgba(20,18,14,0.08)';
      g.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 4) {
      g.fillStyle = 'rgba(20,18,14,0.06)';
      g.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(65,24,22,0.16)' : 'rgba(38,32,24,0.14)';
      g.beginPath();
      g.arc((i * 61) % w, (i * 89) % h, 6 + (i % 16), 0, Math.PI * 2);
      g.fill();
    }
  }, [2, 2]);
}

function makeShutterTex() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#22282A';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = '#2E363A';
      g.fillRect(0, y, w, 10);
      g.fillStyle = '#121618';
      g.fillRect(0, y + 10, w, 6);
    }
    g.fillStyle = '#B88A14';
    g.fillRect(0, h - 38, w, 30);
    g.fillStyle = '#141618';
    for (let x = -40; x < w + 40; x += 32) {
      g.beginPath();
      g.moveTo(x, h - 38); g.lineTo(x + 16, h - 38);
      g.lineTo(x - 4, h - 8); g.lineTo(x - 20, h - 8);
      g.closePath();
      g.fill();
    }
  }, [1, 1]);
}

function makePhrenologyTex() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#DCD2BC';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2A221C';
    g.lineWidth = 3;
    for (let y = 28; y < h; y += 44) {
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y - 14, w * 0.7, y + 14, w, y);
      g.stroke();
    }
    for (let x = 32; x < w; x += 52) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + ((x % 2) ? 10 : -10), h);
      g.stroke();
    }
  }, [1, 1]);
}

// =====================================================================
// 3. GLTFLoader 기반 3D 괴물(monster.glb) 로더 (경로 자동 폴백 + 키 1.85m 정규화)
// =====================================================================
let cachedGltfLoaderPromise = null;
function getGLTFLoaderClass() {
  if (!cachedGltfLoaderPromise) {
    cachedGltfLoaderPromise = import('three/addons/loaders/GLTFLoader.js')
      .then((m) => m.GLTFLoader)
      .catch(() =>
        import('https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js')
          .then((m) => m.GLTFLoader)
          .catch(() => null)
      );
  }
  return cachedGltfLoaderPromise;
}

let cachedPatientPromise = null;
function fetchPatientData() {
  if (!cachedPatientPromise) {
    cachedPatientPromise = fetch('assets/mount-asylum/patient_mesh.json')
      .then((r) => r.json())
      .catch(() => null);
  }
  return cachedPatientPromise;
}

function createReal3DPatient(THREE, atlasTex, scale = 1.0) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // 어둠 속에서도 괴물 실루엣과 질감이 또렷이 드러나는 점멸 붉은 조명
  const auraLight = new THREE.PointLight(0xcc2222, 2.2, 6.2);
  auraLight.position.set(0, 1.5, 0.55);
  root.add(auraLight);

  let mixer = null;
  let modelRoot = null;
  let prevT = 0;

  // 폴백용 기존 메쉬 로더 (monster.glb 로드 실패 시 자동 실행)
  const loadFallbackMesh = () => {
    fetchPatientData().then((data) => {
      if (!data) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(data.p), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(data.u), 2));
      geo.setIndex(data.i);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: atlasTex, roughness: 0.78, metalness: 0.08 })
      );
      mesh.raycast = () => {};
      root.add(mesh);
      modelRoot = mesh;
    });
  };

  // monster.glb 우선 로드
  getGLTFLoaderClass().then((GLTFLoader) => {
    if (!GLTFLoader) { loadFallbackMesh(); return; }
    const loader = new GLTFLoader();
    loader.load(
      'assets/mount-asylum/monster.glb',
      (gltf) => {
        const model = gltf.scene;
        // 1) 크기를 사람 키(1.85m)로 자동 정규화 + 발바닥을 바닥(y=0)에 맞춤
        const box3 = new THREE.Box3().setFromObject(model);
        const size = box3.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.y, 0.001);
        model.scale.setScalar(1.85 / maxDim);

        const boxAfter = new THREE.Box3().setFromObject(model);
        const center = boxAfter.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -boxAfter.min.y, -center.z);

        // 2) 마우스 클릭(raycast) 방해 방지
        model.traverse((obj) => {
  if (obj.isMesh) {
    obj.raycast = () => {};
    obj.frustumCulled = false; // 시야에서 투명하게 사라지는 현상 방지
  }
});

        root.add(model);
        modelRoot = model;

        // 3) GLB 내장 애니메이션 자동 재생
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          mixer.clipAction(gltf.animations[0]).play();
        }
      },
      undefined,
      () => loadFallbackMesh()
    );
  });

  function animate(t, speed = 1.0) {
    const dt = prevT ? Math.min(0.1, t - prevT) : 0.016;
    prevT = t;

    auraLight.intensity = Math.random() < 0.22 ? 0.3 : (1.8 + Math.random() * 1.5);

    if (mixer) {
      mixer.update(dt * speed);
    } else if (modelRoot) {
      // 내장 애니메이션이 없는 GLB일 경우 기괴한 경련 흔들림 연출
      const snap = Math.sin(t * 27 * speed) > 0.78 ? (Math.random() - 0.5) * 0.25 : 0;
      modelRoot.rotation.z = Math.sin(t * 13 * speed) * 0.1 + snap;
      modelRoot.position.y = Math.abs(Math.sin(t * 9.5 * speed)) * 0.07;
    }
  }

  return { group: root, light: auraLight, animate };
}

// =====================================================================
// 4. 메인 build(ctx)
// =====================================================================
function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const asylumAudio = createAsylumAudio();

  const texLoader = new THREE.TextureLoader();
  const loadTex = (name) => {
    const t = texLoader.load(`assets/mount-asylum/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const patientAtlasTex = loadTex('patient_atlas.jpg');

  // 실제 책상 빌더 (다리·상판·서랍·손잡이)
  function buildRealDesk(x, z, w, h, d, bodyMat, trimMat) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    box(g, w + 0.08, 0.06, d + 0.08, bodyMat, 0, h - 0.03, 0);
    const lx = w / 2 - 0.07, lz = d / 2 - 0.07;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
      box(g, 0.08, h - 0.06, 0.08, trimMat, px, (h - 0.06) / 2, pz);
    });
    box(g, w - 0.14, h * 0.55, 0.04, bodyMat, 0, h * 0.62, -d / 2 + 0.08);
    [-w * 0.32, w * 0.32].forEach((dx) => {
      box(g, w * 0.28, h * 0.62, d - 0.12, bodyMat, dx, h * 0.58, 0);
      box(g, 0.14, 0.025, 0.03, trimMat, dx, h * 0.72, d / 2 - 0.04);
      box(g, 0.14, 0.025, 0.03, trimMat, dx, h * 0.48, d / 2 - 0.04);
    });
    return g;
  }

  // 20개 고유 물리장치 진행 상태 + 배터리 충전 횟수 제한
  const s = {
    nvOn: false,
    battery: 100,
    lobbyChargeLeft: 3,
    baseChargeLeft: 3,
    uvLampOn: false,
    wristbandMade: false,
    recordsOpen: false,
    tubePulled: false,
    reelSpeed: 1,   // 0:0.5x, 1:1.0x, 2:1.5x(정답), 3:2.0x
    reelFilter: 0,  // 0:LOW, 1:MID, 2:HIGH(정답)
    reelSolved: false,
    rorschachSolved: false,
    wardAOpen: false,
    padSolved: false,
    jacketSolved: false,
    xrayOpen: false,
    sheet1In: false,
    sheet2In: false,
    xrayRot: 0,     // 2(180°)에서 합성 연산 '412 + 427 = 839' 발현
    xrayAligned: false,
    pillsSolved: false,
    centSolved: false,
    basementOpen: false,
    tubDrained: false,
    tube1Fished: false,
    phrenSolved: false,
    tube1Mounted: false,
    tube2Mounted: false,
    fuelBar: 0,     // 정확히 3 BAR(4 BAR 과압 직전)에서 시동 가능
    genStarted: false,
    defibIdx: 0,    // 0:100J, 1:150J, 2:200J(80kg × 2.5J), 3:300J
    defibShocked: false,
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

  let checkpoint = { x: -9.0, z: 9.8, yaw: 0, name: '입원 수속 로비' };
  const savePoint = (x, z, name, yaw = camera.rotation.y) => {
    checkpoint = { x, z, yaw, name };
    ctx.ui.toast(`자동 저장됨 — ${name}`);
  };

  const clues = [];
  const recordClue = (title, body) => {
    if (!clues.some((c) => c.title === title)) clues.push({ title, body });
  };

  // --------------------- 5. 캠코더 HUD · 위험 비네팅 · CCTV · 점프스케어 ---------------------
  const uiRoot = document.createElement('div');
  uiRoot.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;font-family:"Gowun Dodum",monospace;';
  document.body.appendChild(uiRoot);

  const bloodVignette = document.createElement('div');
  bloodVignette.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9040;opacity:0;transition:opacity 0.12s linear;' +
    'background:radial-gradient(circle, rgba(120,0,0,0) 45%, rgba(110,0,8,0.5) 80%, rgba(60,0,4,0.88) 100%);' +
    'box-shadow:inset 0 0 110px rgba(140,0,10,0.85);';
  uiRoot.appendChild(bloodVignette);

  const nvOverlay = document.createElement('div');
  nvOverlay.style.cssText =
    'position:fixed;inset:0;display:none;pointer-events:none;z-index:9050;' +
    'background:repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 1px, transparent 1px, transparent 3px),' +
    'radial-gradient(circle, rgba(20,130,55,0.04) 36%, rgba(1,16,6,0.72) 100%);' +
    'box-shadow:inset 0 0 95px rgba(0,18,5,0.88);';
  const nvFrame = document.createElement('div');
  nvFrame.style.cssText =
    'position:absolute;inset:24px;border:2px solid rgba(120,255,155,0.45);border-radius:6px;' +
    'display:flex;flex-direction:column;justify-content:space-between;padding:14px 20px;color:#9dffb8;font-size:15px;';
  const nvTop = document.createElement('div');
  nvTop.style.cssText = 'display:flex;justify-content:space-between;align-items:center;text-shadow:0 0 8px #0f0;';
  const nvBot = document.createElement('div');
  nvBot.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:13px;opacity:0.85;';
  nvBot.innerHTML = '<span>IR NIGHT VISION [F]</span><span>MOUNT-ASYLUM // WARD 7 (HARD)</span>';
  nvFrame.append(nvTop, nvBot);
  nvOverlay.appendChild(nvFrame);
  uiRoot.appendChild(nvOverlay);

  const camBadge = document.createElement('div');
  camBadge.style.cssText =
    'position:fixed;top:16px;right:18px;padding:6px 12px;border-radius:6px;' +
    'background:rgba(12,14,14,0.82);border:1px solid rgba(140,170,150,0.48);color:#d8ece0;font-size:13px;z-index:9100;';
  uiRoot.appendChild(camBadge);

  const updateCamHud = () => {
    const pct = Math.ceil(s.battery);
    camBadge.textContent = `📹 캠코더[F]: ${s.nvOn ? 'IR 켜짐' : '꺼짐'} · 배터리 ${pct}% · 수첩[N]`;
    nvTop.innerHTML = `<span>● REC &nbsp; 03:17 AM</span><span>IR BATTERY: ${pct}%</span>`;
  };
  updateCamHud();

  const irMeshes = [];
  const refreshIrVisibility = () => {
    irMeshes.forEach(({ mesh, needUv }) => {
      mesh.visible = s.nvOn && (!needUv || s.uvLampOn);
    });
  };

  function setNightVision(on) {
    if (on && s.battery <= 1) {
      sound.play('wrong');
      ctx.ui.toast('캠코더 배터리가 방전됐어요! 충전 독을 찾아 제한된 전력으로 충전하세요.');
      return;
    }
    s.nvOn = !!on;
    asylumAudio.play('nv');
    nvOverlay.style.display = s.nvOn ? 'block' : 'none';
    refreshIrVisibility();
    scene.fog.color.set(s.nvOn ? 0x051c0c : 0x060809);
    scene.background.set(s.nvOn ? 0x051c0c : 0x060809);
    scene.fog.density = s.nvOn ? 0.045 : 0.065;
    updateCamHud();
  }

  // 전체 화면 점프스케어 (풀스크린 + 섬광·색상 반전·급줌인)
  const scareDiv = document.createElement('div');
  scareDiv.style.cssText =
    'position:fixed;inset:0;display:none;align-items:center;justify-content:center;' +
    'background:#120002;overflow:hidden;pointer-events:none;z-index:9500;';
  const scareImg = document.createElement('img');
  scareImg.src = 'assets/mount-asylum/stalker.png';
  scareImg.style.cssText =
    'width:120vw;height:120vh;object-fit:cover;filter:contrast(1.8) saturate(0.5);';
  scareDiv.appendChild(scareImg);
  uiRoot.appendChild(scareDiv);

  let scareTimer = null;
  function triggerScare(ms = 700) {
    if (!ctx.scare) return;
	asylumAudio.play('scare'); // 비명 소리만 재생하고 stalker.png는 띄우지 않음
    return;
    asylumAudio.play('scare');
    scareDiv.style.display = 'flex';
    bloodVignette.style.opacity = '0.92';
    const startAt = performance.now();
    const endAt = startAt + ms;
    if (scareTimer) clearInterval(scareTimer);
    scareTimer = setInterval(() => {
      const now = performance.now();
      if (now >= endAt) {
        clearInterval(scareTimer);
        scareTimer = null;
        scareDiv.style.display = 'none';
        scareDiv.style.background = '#120002';
        if (!escapeChase) bloodVignette.style.opacity = '0';
        return;
      }
      const prog = (now - startAt) / ms;
      const dx = (Math.random() - 0.5) * 96;
      const dy = (Math.random() - 0.5) * 82;
      const sc = 1.06 + prog * 0.52 + Math.random() * 0.2;
      const rot = (Math.random() - 0.5) * 20;
      const flash = Math.random();
      scareDiv.style.background = flash < 0.22 ? '#ffffff' : (flash < 0.55 ? '#540006' : '#000000');
      scareImg.style.filter = flash < 0.18
        ? 'invert(1) contrast(2.4)'
        : 'contrast(2.0) brightness(1.08) sepia(0.6) hue-rotate(-45deg) saturate(2.5)';
      scareImg.style.transform = `translate(${dx}px, ${dy}px) scale(${sc}) rotate(${rot}deg)`;
    }, 26);
  }

  const chaseHud = document.createElement('div');
  chaseHud.style.cssText =
    'position:fixed;top:58px;left:50%;transform:translateX(-50%);display:none;' +
    'padding:8px 18px;background:rgba(52,4,8,0.92);border:1px solid #f44;color:#ffc4c4;' +
    'font-size:15px;font-weight:bold;border-radius:6px;z-index:9200;box-shadow:0 0 18px rgba(220,20,30,0.6);';
  uiRoot.appendChild(chaseHud);

  // 3채널 보안 CCTV 모달
  const cctvModal = document.createElement('div');
  cctvModal.style.cssText =
    'position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;' +
    'background:rgba(2,10,6,0.92);pointer-events:auto;z-index:9400;color:#b8f4cc;';
  const cctvBox = document.createElement('div');
  cctvBox.style.cssText = 'width:min(90vw,680px);border:2px solid #4fa86c;background:#04120a;padding:14px;border-radius:8px;';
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
    { id: 0, label: 'CAM 01 · 로비', img: 'assets/mount-asylum/cctv_1.png', clue: 'CAM 01 정문 셔터 앞 2자리: 74' },
    { id: 1, label: 'CAM 02 · 병동 복도', img: 'assets/mount-asylum/cctv_2.png', clue: 'CAM 02 경고: 7번 환자가 탈출해 복도를 질주 중!' },
    { id: 2, label: 'CAM 03 · 정문 셔터', img: 'assets/mount-asylum/cctv_3.png', clue: 'CAM 03 정문 셔터 뒤 2자리: 19' },
  ];
  let cctvOpen = false;
  let cam2Scared = false;
  const closeCctv = () => { cctvOpen = false; cctvModal.style.display = 'none'; };
  const showCam = (idx) => {
    const c = camList[idx];
    cctvImg.src = c.img;
    cctvHead.innerHTML = `<span>● LIVE SECURITY — ${c.label}</span><span style="opacity:.75;">ESC로 닫기</span>`;
    asylumAudio.play('beep');
    recordClue(c.label, c.clue);
    if (idx === 1 && !cam2Scared) {
      cam2Scared = true;
      later(650, () => {
        if (cctvOpen) closeCctv();
        triggerScare(680);
        ctx.ui.toast('CAM 02 화면 속 7번 환자가 카메라를 노려보며 복도로 달려오고 있어요!');
      });
    }
  };
  const openCctv = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    cctvOpen = true;
    s.cctvSeen = true;
    cctvModal.style.display = 'flex';
    recordClue('보안 CCTV', '각 카메라 화면에 나뉜 정문 비상 셔터 코드를 확인하세요.');
    showCam(0);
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

  const onKeyDown = (e) => {
    if (e.code === 'Escape' && cctvOpen) { closeCctv(); return; }
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyF' && !e.repeat) {
      setNightVision(!s.nvOn);
    } else if (e.code === 'KeyN' && !e.repeat) {
      const text = clues.length
        ? '[제7병동 취재 수첩 (N키)]\n\n' + clues.map((c, i) => `${i + 1}. [${c.title}]\n   ${c.body}`).join('\n\n')
        : '[제7병동 취재 수첩 (N키)]\n\n아직 기록된 단서가 없어요. 로비 수첩과 주변 장치를 꼼꼼히 조사하세요.';
      ctx.ui.note(text);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // --------------------- 6. 밝기·안개 최적화 & 건축 구조 ---------------------
  scene.background = new THREE.Color('#060809');
  scene.fog = new THREE.FogExp2(0x060809, 0.065);
  scene.add(new THREE.HemisphereLight(0x5c7270, 0x1a1416, 0.65));

  const torch = new THREE.SpotLight(0xd8e8e2, 42, 24, Math.PI / 4.2, 0.72, 1.3);
  torch.position.set(0, -0.04, 0);
  torch.target.position.set(0, -0.05, -1);
  camera.add(torch);
  camera.add(torch.target);

  const floorTile = mat('#2E3838', { map: makeAsylumTileTex('#344040', '#263030', '#161C1C', 14, 12), roughness: 0.84 });
  const wallWard = mat('#525E5A', { map: makeAsylumWallTex('#586662', '#32423E', '#1F2B28', 6), roughness: 0.88 });
  const wallPadded = mat('#5E6662', { map: makePaddedWallTex(4, 2), roughness: 0.92 });
  const wallBase = mat('#2E3535', { map: makeConcreteTex(5, 2), roughness: 0.94 });
  const wallLab = mat('#485A5C', { map: makeAsylumWallTex('#506466', '#2F4346', '#1D2D30', 6), roughness: 0.82 });
  const darkMetal = mat('#242C2E', { map: makeGrimeMetalTex('#242C2E', 'rgba(75,48,32,0.28)'), metalness: 0.65, roughness: 0.52 });
  const rustMetal = mat('#46342A', { map: makeGrimeMetalTex('#402E24', 'rgba(115,54,26,0.42)'), metalness: 0.55, roughness: 0.7 });
  const woodDesk = mat('#4A3628', { map: makeWornWoodTex(), roughness: 0.84 });
  const brassMat = mat('#A88844', { metalness: 0.72, roughness: 0.36 });
  const wornCloth = mat('#C4BCAA', { map: makeWornFabricTex('#C4BCAA'), roughness: 0.92 });
  const leatherStrap = mat('#362318', { roughness: 0.82 });
  const shutterMat = mat('#2A3236', { map: makeShutterTex(), metalness: 0.58, roughness: 0.48 });

  // 철제 등기구 케이지 + 형광관 + 천장 배관
  const lamps = [];
  function addLamp(x, z, color, baseInt, dist = 14, emergency = false) {
    const fixture = new THREE.Group();
    fixture.position.set(x, H - 0.05, z);
    scene.add(fixture);
    box(fixture, 1.24, 0.05, 0.24, darkMetal, 0, 0.02, 0);
    [-0.58, 0.58].forEach((ex) => box(fixture, 0.05, 0.11, 0.22, rustMetal, ex, -0.04, 0));
    const tubeMat = new THREE.MeshBasicMaterial({ color });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.08, 10), tubeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, -0.05, 0);
    fixture.add(bar);
    [-0.08, 0.08].forEach((cz) => box(fixture, 1.12, 0.012, 0.012, rustMetal, 0, -0.1, cz));

    const l = new THREE.PointLight(color, baseInt, dist, 1.4);
    l.position.set(x, H - 0.3, z);
    scene.add(l);
    lamps.push({ l, tubeMat, origCol: new THREE.Color(color), base: baseInt, flick: 0, emergency });
    return l;
  }
  addLamp(-9.0, 8.0, 0x9eb8aa, 3.2, 14);
  addLamp(0.0, 8.0, 0x8aa89c, 2.6, 14);
  addLamp(0.0, 0.0, 0xb86666, 2.5, 14);
  addLamp(9.0, 8.0, 0xacb89c, 3.0, 14);
  addLamp(-9.0, 0.0, 0xa07878, 2.6, 14);
  addLamp(9.0, 0.0, 0xa2c6ca, 3.0, 14);
  addLamp(-9.0, -8.0, 0xc0744e, 2.5, 13);
  addLamp(9.0, -8.0, 0x8abcc0, 2.8, 14, true);
  addLamp(0.0, -8.5, 0x76ca9c, 2.8, 13, true);

  // 중앙 복도 천장 배관 파이프
  [-3.35, 3.35].forEach((px) => {
    const pipe = cylinder(scene, 0.055, 0.055, 16.5, rustMetal, px, H - 0.18, 3.5, 10);
    pipe.rotation.x = Math.PI / 2;
    for (let pz = -4; pz <= 11; pz += 3.5) {
      box(scene, 0.16, 0.18, 0.06, darkMetal, px, H - 0.12, pz);
    }
  });

  B.floor(X0, Z0, X1, Z1, floorTile);
  B.floor(X0, Z0, X1, Z1, mat('#161C1C', { roughness: 0.96 }), H, true);

  B.wall('x', Z1, X0, X1, wallWard, [{ at: 0, w: 2.2, h: 2.5 }]);
  B.wall('x', Z0, X0, X1, wallBase);
  B.wall('z', X0, Z0, Z1, wallPadded);
  B.wall('z', X1, Z0, Z1, wallLab);

  B.wall('z', -4, Z0, Z1, wallWard, [
    { at: 8.0, w: 1.5, h: 2.35 },
    { at: 0.0, w: 1.4, h: 2.35 },
    { at: -8.0, w: 1.4, h: 2.35 },
  ]);
  B.wall('z', 4, Z0, Z1, wallWard, [
    { at: 8.0, w: 1.4, h: 2.35 },
    { at: 0.0, w: 1.4, h: 2.35 },
    { at: -8.0, w: 1.4, h: 2.35 },
  ]);
  B.wall('x', 4.0, X0, -4, wallWard);
  B.wall('x', -4.0, X0, -4, wallBase);
  B.wall('x', 4.0, 4, X1, wallWard);
  B.wall('x', -4.0, 4, X1, wallLab);
  B.wall('x', -5.0, -4, 4, wallWard, [{ at: 0.0, w: 1.4, h: 2.35 }]);

  B.sign('입원 수속 로비', -3.86, 2.65, 8.0, '+x', 1.35, 0.24, { bg: '#1A2422', color: '#D4E4DC' });
  B.sign('격리 병동 · 독방', -3.86, 2.65, 0.0, '+x', 1.45, 0.24, { bg: '#2A1818', color: '#F0B4B4' });
  B.sign('지하 수치료 · 발전실', -3.86, 2.65, -8.0, '+x', 1.55, 0.24, { bg: '#2A1E16', color: '#E8C496' });
  B.sign('기록보관 · 상담실', 3.86, 2.65, 8.0, '-x', 1.45, 0.24, { bg: '#1E2422', color: '#D8E2D8' });
  B.sign('조제실 · X선 판독실', 3.86, 2.65, 0.0, '-x', 1.55, 0.24, { bg: '#16282A', color: '#B8E4E8' });
  B.sign('전기충격 치료실', 3.86, 2.65, -8.0, '-x', 1.45, 0.24, { bg: '#24181A', color: '#E8B2B6' });
  B.sign('중앙 보안 통제실', 0.0, 2.65, -4.86, '+z', 1.55, 0.26, { bg: '#14261E', color: '#9CE8B4' });

  // --------------------- 7. GLB 3D 괴물 인스턴스 2기 + 오답 소음 어그로 시스템 ---------------------
  const stalkerAmbush = createReal3DPatient(THREE, patientAtlasTex, 1.02);
  stalkerAmbush.group.visible = true;
stalkerAmbush.group.position.set(-9.0, 0, 7.5);
  scene.add(stalkerAmbush.group);

  const stalkerChaser = createReal3DPatient(THREE, patientAtlasTex, 1.06);
  stalkerChaser.group.visible = false;
  scene.add(stalkerChaser.group);

  let ghostMove = null;
  let blackout = 0;
  let ambushArmed = null;
  let escapeChase = false;
  let chaseCool = 0;
  let noiseCool = 0;

  function startPatientRush(spec) {
    if (!ctx.scare) return;
    stalkerAmbush.group.position.set(spec.from[0], 0, spec.from[1]);
    stalkerAmbush.group.visible = true;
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

  // 하드모드 핵심: 장치 오답 시 경보 소음으로 정전 + 괴물 돌진 기습 유발
  function triggerNoisePenalty(msg) {
    sound.play('wrong');
    if (msg) ctx.ui.toast(msg);
    if (!ctx.scare || noiseCool > 0 || ghostMove || escapeChase) return;
    noiseCool = 8.0;
    blackout = 0.75;
    const d = new THREE.Vector3();
    camera.getWorldDirection(d);
    const len = Math.hypot(d.x, d.z) || 1;
    const fx = d.x / len, fz = d.z / len;
    later(320, () => {
      startPatientRush({
        from: [camera.position.x + fx * 3.2, camera.position.z + fz * 3.2],
        to: [camera.position.x + fx * 0.82, camera.position.z + fz * 0.82],
        dur: 0.58,
        msg: '경보 소음을 듣고 어둠 속에서 7번 환자가 달려들었어요!!',
      });
      triggerScare(520);
    });
  }

  // --------------------- 8. 방 연결 문 6개 + 정문 비상 셔터 ---------------------
  const doorRecords = B.door({
    axis: 'z', at: 8.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#4A4036', { map: makeWornWoodTex(), roughness: 0.78 }), opensTo: '+x',
    lock: { when: () => s.recordsOpen, lockedText: '문 옆 바코드 스캐너에 환자 손목밴드를 먼저 찍어야 열려요.' },
    onOpen: () => savePoint(5.5, 8.0, '기록보관 · 상담실'),
  });
  doorRecords.hinge.name = 'doorRecords';

  const doorWardA = B.door({
    axis: 'z', at: 0.0, fixed: -4.0, w: 1.4, h: 2.35,
    material: mat('#4A3232', { map: makeGrimeMetalTex('#422A2A', 'rgba(90,32,26,0.38)'), metalness: 0.35, roughness: 0.65 }), opensTo: '-x',
    lock: { code: ['5184', '9999'], title: '격리 병동 보안 키패드 (4자리)' },
    onOpen: () => {
      s.wardAOpen = true;
      savePoint(-5.5, 0.0, '격리 병동 · 패딩 독방');
      armTurnAmbush({ dist: 2.2, msg: '등 뒤에서 7번 환자가 목을 꺾은 채 달려들어요!!' });
    },
  });
  doorWardA.hinge.name = 'doorWardA';

  const doorXray = B.door({
    axis: 'z', at: 0.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#34484C', { map: makeGrimeMetalTex('#304448', 'rgba(40,60,64,0.3)'), metalness: 0.45, roughness: 0.55 }), opensTo: '+x',
    lock: { key: 'pharmacyKey', lockedText: '조제·X선실 문이 잠겨 있어요. 격리 병동 구속복 마네킹을 조사해 보세요.' },
    onOpen: () => { s.xrayOpen = true; savePoint(5.5, 0.0, '조제실 · X선 판독실'); },
  });
  doorXray.hinge.name = 'doorXray';

  const doorBasement = B.door({
    axis: 'z', at: -8.0, fixed: -4.0, w: 1.4, h: 2.35,
    material: rustMetal, opensTo: '-x',
    lock: { key: 'basementKey', lockedText: '지하 수치료·발전실 철문이 잠겨 있어요. 원심분리기를 먼저 가동해 보세요.' },
    onOpen: () => {
      s.basementOpen = true;
      savePoint(-5.5, -8.0, '지하 수치료 · 발전실');
      if (ctx.scare) {
        blackout = 0.65;
        later(450, () => startPatientRush({
          from: [0.0, -10.5], to: [0.0, -3.5], dur: 1.35,
          msg: '복도 북쪽 어둠에서 7번 환자가 절뚝거리며 지나갔어요…!',
        }));
      }
    },
  });
  doorBasement.hinge.name = 'doorBasement';

  const doorLab = B.door({
    axis: 'z', at: -8.0, fixed: 4.0, w: 1.4, h: 2.35,
    material: mat('#2E4A4E', { map: makeGrimeMetalTex('#284246', 'rgba(40,70,72,0.3)'), metalness: 0.6, roughness: 0.4 }), opensTo: '+x',
    lock: { when: () => s.genStarted, lockedText: '전자기 잠금 상태예요. 지하 디젤 발전기를 시동해야 열려요.' },
    onOpen: () => savePoint(5.5, -8.0, '전기충격 치료실'),
  });
  doorLab.hinge.name = 'doorLab';

  const doorSecurity = B.door({
    axis: 'x', at: 0.0, fixed: -5.0, w: 1.4, h: 2.35,
    material: mat('#263C32', { map: makeGrimeMetalTex('#22362D', 'rgba(30,60,45,0.3)'), metalness: 0.6, roughness: 0.4 }), opensTo: '-z',
    lock: {
      when: () => s.defibShocked && ctx.inv.has('directorBadge'),
      lockedText: '전기충격실 제세동기 서지 방전과 원장 보안 배지가 모두 필요해요.',
    },
    onOpen: () => {
      if (ctx.inv.has('directorBadge')) ctx.inv.remove('directorBadge');
      s.securityOpen = true;
      savePoint(0.0, -6.4, '중앙 보안 통제실');
    },
  });
  doorSecurity.hinge.name = 'doorSecurity';

  // 장치 20: 정문 비상 탈출 셔터 ('7419' / '9999')
  const shutterMesh = box(scene, 2.2, 2.5, 0.14, shutterMat, 0.0, 1.25, 11.92);
  [-1.14, 1.14].forEach((rx) => box(scene, 0.12, 2.6, 0.22, rustMetal, rx, 1.3, 11.88));
  box(scene, 2.42, 0.26, 0.28, darkMetal, 0.0, 2.62, 11.86);
  const shutterCol = ctx.collider(-1.15, 1.15, 11.7, 12.1);

  const exitPanel = box(scene, 0.44, 0.68, 0.16, darkMetal, 1.45, 1.38, 11.82);
  exitPanel.name = 'exitPanel';
  box(exitPanel, 0.32, 0.26, 0.04, mat('#151A1C'), 0, -0.08, -0.08);
  const exitLed = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.08), new THREE.MeshBasicMaterial({ color: '#881818' }));
  exitLed.position.set(0, 0.2, -0.09);
  exitLed.rotation.y = Math.PI;
  exitPanel.add(exitLed);
  ctx.interact(exitPanel, {
    prompt: () => (s.exit ? null : '정문 비상 셔터 단말기'),
    use: () => {
      if (!s.shutterOverride) {
        sound.play('wrong');
        ctx.ui.toast('정문 셔터가 원격 봉쇄 상태예요! 중앙 보안 통제실에서 봉쇄 레버를 먼저 당기세요.');
        return;
      }
      ctx.ui.keypad({
        title: '정문 비상 탈출 셔터 코드 (4자리)',
        length: 4,
        check: (c) => c === '7419' || c === '9999',
        onSuccess: () => {
          s.exit = true;
          escapeChase = false;
          camera.rotation.z = 0;
          bloodVignette.style.opacity = '0';
          asylumAudio.setChase(false);
          chaseHud.style.display = 'none';
          stalkerChaser.group.visible = false;
          shutterCol.off = true;
          exitLed.material.color.set('#38E080');
          asylumAudio.play('gen');
          sound.play('clear');
          ctx.ui.toast('끼이이익—! 철제 셔터가 올라가며 마운트사이드 제7병동에서 탈출했어요!');
          later(1100, () => ctx.finish());
        },
      });
    },
  });

  // =========================================================================
  // 구역 1: 입원 수속 로비 (x -14~-4, z 4~12) — 장치 1 · 2 · 3
  // =========================================================================
  buildRealDesk(-9.2, 6.4, 3.4, 1.0, 0.85, woodDesk, darkMetal);
  ctx.collider(-10.95, -7.45, 5.95, 6.85);

  // 교차 단서가 담긴 로비 취재 수첩 (거울 역순 단서 + 지하 발전기 안전압 규정)
  const introNote = paperMesh('탐사 기자 수첩', -9.2, 1.01, 6.4, 0.06, '#EAE2CC', 0.34, 0.24);
  introNote.name = 'introNote';
  scene.add(introNote);
  B.readable(
    introNote,
    '탐사 기자 수첩 읽기',
    '[마운트사이드 제7병동 잠입 취재 수첩]\n\n1. 북쪽 칠판의 UV 손톱 자국은 7번 환자가 거울을 보며 긁어 놓은 것이다.\n   반드시 [오른쪽에서 왼쪽(역순)]으로 읽어야 실제 발급 코드가 된다.\n2. [시설 안전 규정] 지하 디젤 발전기는 4 BAR 도달 시 과압 안전밸브가 터진다.\n   시동 전 정확히 과압 한계치 바로 직전 단계까지만 펌핑할 것.\n3. 장치 조작을 틀리면 경보 소음에 환자가 반응하니 신중히 움직여라. (수첩: N키)',
    () => {
      recordClue('로비 칠판 판독 수칙', '7번 환자가 거울을 보고 긁음 → UV 손톱 획수를 오른쪽에서 왼쪽(역순)으로 읽을 것');
      recordClue('지하 발전기 안전 규정', '4 BAR 도달 시 과압 초기화 → 정확히 그 직전 압력(4 BAR 미만 최대치)에서 시동');
    }
  );

  // 캠코더 배터리 충전 독 (하드모드: 최대 3회, 1회당 +60%)
  const lobbyCharger = box(scene, 0.42, 0.16, 0.34, darkMetal, -10.4, 1.08, 6.4);
  lobbyCharger.name = 'lobbyCharger';
  box(lobbyCharger, 0.26, 0.12, 0.18, mat('#101618'), 0, 0.1, -0.02);
  const lcLed = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.03), new THREE.MeshBasicMaterial({ color: '#22C55E' }));
  lcLed.position.set(0, 0.02, 0.175);
  lobbyCharger.add(lcLed);
  hitBox(lobbyCharger, 0.48, 0.34, 0.4);
  ctx.interact(lobbyCharger, {
    prompt: () => (s.lobbyChargeLeft > 0 ? `캠코더 배터리 충전 (+60%, 잔여 ${s.lobbyChargeLeft}회)` : '충전 독 전력 고갈됨'),
    use: () => {
      if (s.lobbyChargeLeft <= 0) {
        sound.play('wrong');
        ctx.ui.toast('로비 충전 독의 비상 전력이 모두 고갈됐어요!');
        return;
      }
      s.lobbyChargeLeft -= 1;
      s.battery = Math.min(100, s.battery + 60);
      if (s.lobbyChargeLeft === 0) lcLed.material.color.set('#7F1D1D');
      asylumAudio.play('beep');
      updateCamHud();
      ctx.ui.toast(`배터리 +60% 충전 완료! (로비 충전 잔여 ${s.lobbyChargeLeft}회)`);
    },
  });

  // 장치 1: 벽면 UV 살균등 스위치 + 거울 역순 손톱 획수 보드 (화면에 2 · 6 · 3 표시 → 역순 362!)
  box(scene, 1.52, 0.14, 0.16, darkMetal, -9.0, 2.54, 4.1);
  const uvLightBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.38, 10), new THREE.MeshBasicMaterial({ color: '#281C38' }));
  uvLightBar.rotation.z = Math.PI / 2;
  uvLightBar.position.set(-9.0, 2.5, 4.16);
  scene.add(uvLightBar);

  const uvSwitch = box(scene, 0.22, 0.32, 0.08, darkMetal, -10.6, 1.48, 4.14);
  uvSwitch.name = 'uvLampSwitch';
  box(uvSwitch, 0.06, 0.12, 0.06, mat('#A855F7'), 0, 0, 0.05);
  ctx.interact(uvSwitch, {
    prompt: () => (s.uvLampOn ? 'UV 살균등 끄기' : 'UV 살균등 스위치 켜기'),
    use: () => {
      s.uvLampOn = !s.uvLampOn;
      uvLightBar.material.color.set(s.uvLampOn ? '#A855F7' : '#281C38');
      asylumAudio.play('beep');
      refreshIrVisibility();
      ctx.ui.toast(s.uvLampOn ? '보라빛 UV 살균등이 켜졌어요! [F] 나이트비전으로 칠판을 확인하세요.' : 'UV 살균등을 껐어요.');
    },
  });

  const scratchBoard = B.plate(
    canvasTexture(440, 240, (g, w, h) => {
      g.fillStyle = '#1E2424'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5C6C68'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#B8C8C2'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[입원 수속 칠판 — 손톱 자국 흔적]', w / 2, 52);
      g.fillStyle = '#788882'; g.font = "19px 'Gowun Dodum', sans-serif";
      g.fillText('UV 살균등 + 나이트비전[F]으로 비추면', w / 2, 134);
      g.fillText('거울을 보며 긁은 획수가 드러납니다.', w / 2, 168);
    }),
    1.5, 0.82, -9.0, 1.82, 4.12, '+z'
  );
  scratchBoard.name = 'scratchBoard';

  // 하드모드: 왼쪽부터 2획 · 6획 · 3획으로 그려둠 (역순으로 읽어야 362!)
  const tallyIrMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 0.56),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(420, 170, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.strokeStyle = '#9EFFB8'; g.lineWidth = 7; g.lineCap = 'round';
        // 왼쪽 묶음: 2획 (||)
        [62, 88].forEach((x) => { g.beginPath(); g.moveTo(x, 38); g.lineTo(x - 4, 128); g.stroke(); });
        // 가운데 묶음: 6획 (|||| + 대각선 1 + |)
        [158, 180, 202, 224].forEach((x) => { g.beginPath(); g.moveTo(x, 38); g.lineTo(x - 3, 128); g.stroke(); });
        g.beginPath(); g.moveTo(148, 112); g.lineTo(234, 52); g.stroke();
        g.beginPath(); g.moveTo(252, 38); g.lineTo(249, 128); g.stroke();
        // 오른쪽 묶음: 3획 (|||)
        [314, 338, 362].forEach((x) => { g.beginPath(); g.moveTo(x, 38); g.lineTo(x - 4, 128); g.stroke(); });
      }),
      transparent: true,
    })
  );
  tallyIrMesh.position.set(-9.0, 1.78, 4.16);
  tallyIrMesh.raycast = () => {};
  tallyIrMesh.visible = false;
  scene.add(tallyIrMesh);
  irMeshes.push({ mesh: tallyIrMesh, needUv: true });

  ctx.interact(scratchBoard, {
    prompt: () => (s.uvLampOn && s.nvOn ? '손톱 긁힘 획수 자세히 보기' : '입원 수속 칠판 살펴보기'),
    use: () => {
      if (s.uvLampOn && s.nvOn) {
        asylumAudio.play('beep');
        recordClue('칠판 손톱 획수 관측', '왼쪽부터 2획 · 6획 · 3획 (기자 수첩의 거울 판독 수칙 참고)');
        ctx.ui.toast('형광 손톱 자국이 왼쪽부터 [2획 · 6획 · 3획]으로 보여요. 기자 수첩의 판독법을 확인하세요!');
      } else {
        sound.play('click');
        ctx.ui.toast('먼저 옆의 UV 살균등 스위치를 켜고, [F] 키로 나이트비전을 켜 보세요.');
      }
    },
  });

  // 장치 2: 환자 손목밴드 타자 발급기 ('362' / '999')
  const embStand = new THREE.Group();
  embStand.position.set(-6.2, 0, 6.4);
  scene.add(embStand);
  box(embStand, 0.76, 0.05, 0.62, darkMetal, 0, 0.7, 0);
  [[-0.32, -0.25], [0.32, -0.25], [-0.32, 0.25], [0.32, 0.25]].forEach(([lx, lz]) => {
    box(embStand, 0.06, 0.7, 0.06, rustMetal, lx, 0.35, lz);
  });
  const embosser = new THREE.Group();
  embosser.position.set(-6.2, 0.72, 6.4);
  scene.add(embosser);
  box(embosser, 0.56, 0.28, 0.44, brassMat, 0, 0.14, 0);
  box(embosser, 0.48, 0.16, 0.24, darkMetal, 0, 0.32, -0.08);
  box(embosser, 0.36, 0.04, 0.04, mat('#0A0E10'), 0, 0.2, 0.22);
  const embKeyPad = box(embosser, 0.42, 0.06, 0.16, mat('#1C2224'), 0, 0.29, 0.12);
  embKeyPad.rotation.x = 0.28;
  const embHit = hitBox(embosser, 0.66, 0.52, 0.56, 0, 0.24, 0);
  embHit.name = 'wristEmbosser';
  ctx.collider(-6.62, -5.78, 6.05, 6.75);
  ctx.interact(embHit, {
    prompt: () => (s.wristbandMade ? null : '환자 손목밴드 발급기 조작'),
    use: () => {
      if (s.wristbandMade) return;
      ctx.ui.keypad({
        title: '환자 손목밴드 발급 코드 (3자리)',
        length: 3,
        check: (c) => c === '362' || c === '999',
        onSuccess: () => {
          s.wristbandMade = true;
          ctx.inv.add({ id: 'wristband', icon: '🏷️', name: '7번 환자 바코드 손목밴드' });
          asylumAudio.play('gen');
          sound.play('unlock');
          ctx.ui.toast('철컥— 지이잉! [7번 환자 바코드 손목밴드]가 출력됐어요!');
        },
      });
    },
  });

  // 장치 3-A: 로비 공압 차트 수송관 (하드모드: 정답 요약 제거, 순수 논리 조건 4개 + 테이프 복원 규격 단서!)
  const pTube = new THREE.Group();
  pTube.position.set(-5.1, 0, 4.7);
  scene.add(pTube);
  cylinder(pTube, 0.14, 0.15, 3.1, mat('#506460', { metalness: 0.6, roughness: 0.4 }), 0, 1.55, 0, 16);
  [0.95, 1.8, 2.65].forEach((ry) => {
    cylinder(pTube, 0.19, 0.19, 0.07, brassMat, 0, ry, 0, 16);
  });
  box(pTube, 0.56, 0.92, 0.56, darkMetal, 0, 0.46, 0);
  box(pTube, 0.36, 0.34, 0.06, rustMetal, 0, 0.56, 0.28);
  cylinder(pTube, 0.025, 0.025, 0.28, mat('#B91C1C'), 0.32, 0.85, 0.12, 10);
  ctx.collider(-5.45, -4.75, 4.35, 5.05);
  const pTubeHit = hitBox(pTube, 0.7, 1.5, 0.7, 0, 0.8, 0);
  pTubeHit.name = 'pneumaticTube';
  ctx.interact(pTubeHit, {
    prompt: () => (s.tubePulled ? '공압 캡슐 문서 다시 보기' : '공압 수송관 캡슐 회수하기'),
    use: () => {
      s.tubePulled = true;
      asylumAudio.play('gen');
      recordClue(
        '조제실 · 4칸 알약 투약 논리 조건',
        '① 파랑(수면제)은 가장 마지막(취침) 고정\n② 빨강(진통제)은 점심 또는 저녁에만 투약\n③ 노랑(항생제)은 반드시 빨강 바로 직전 시간대\n④ 초록(안정제)은 아침 투약 금지 (4색 모두 1회씩 배치)'
      );
      recordClue(
        '상담실 녹음기 복원 소견',
        '7번 환자 녹음본은 정상(1.0x)보다 느리게 녹음돼 1.5배속 보정이 필요하며, 저주파 잡음 제거를 위해 최고 대역 필터를 적용할 것.'
      );
      ctx.ui.note(
        '[공압 수송관 회수 문서]\n\n' +
        '■ 조제실 4칸 알약 투약 수칙 (4색 각 1회)\n' +
        '  1. 파랑(수면제)은 반드시 [취침] 칸에 배치한다.\n' +
        '  2. 빨강(진통제)은 [점심] 또는 [저녁]에만 넣을 수 있다.\n' +
        '  3. 노랑(항생제)은 반드시 빨강 바로 직전 시간대에 넣는다.\n' +
        '  4. 초록(안정제)은 [아침]에 절대 투약하지 않는다.\n\n' +
        '■ 상담실 테이프 복원 소견\n' +
        '  7번 환자 테이프는 느리게 녹음되어 [1.5배속] 보정이 필요하며,\n' +
        '  저주파 잡음 차단을 위해 [최고 대역(HIGH)] 필터를 적용할 것.'
      );
      ctx.ui.toast('슈욱— 쾅! 공압 캡슐에서 [투약 수칙]과 [테이프 복원 소견]을 회수했어요! (N키)');
    },
  });

  // 장치 3-B: 기록보관실 문 옆 바코드 스캐너
  const barcodeGate = box(scene, 0.12, 0.38, 0.26, darkMetal, 3.88, 1.38, 6.9);
  barcodeGate.name = 'barcodeGate';
  box(barcodeGate, 0.04, 0.14, 0.18, mat('#0A0E10'), -0.06, -0.06, 0);
  cylinder(scene, 0.018, 0.018, 1.38, rustMetal, 3.92, 0.69, 6.9, 8);
  const bcLed = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshBasicMaterial({ color: '#991B1B' }));
  bcLed.position.set(-0.07, 0.1, 0);
  bcLed.rotation.y = -Math.PI / 2;
  barcodeGate.add(bcLed);
  ctx.interact(barcodeGate, {
    prompt: () => (s.recordsOpen ? null : '바코드 스캐너에 손목밴드 찍기'),
    use: () => {
      if (s.recordsOpen) return;
      if (!ctx.inv.has('wristband')) {
        sound.play('wrong');
        ctx.ui.toast('로비 손목밴드 발급기에서 환자 바코드 손목밴드를 먼저 뽑아 오세요!');
        return;
      }
      ctx.inv.remove('wristband');
      s.recordsOpen = true;
      bcLed.material.color.set('#22C55E');
      asylumAudio.play('beep');
      sound.play('unlock');
      doorRecords.open();
      ctx.ui.toast('삑— 승인 완료! 기록보관·상담실 문이 열렸어요!');
    },
  });

  // =========================================================================
  // 구역 2: 기록보관 · 상담실 (x 4~14, z 4~12) — 장치 4 · 5
  // =========================================================================
  buildRealDesk(9.0, 5.0, 2.2, 0.84, 0.9, woodDesk, darkMetal);
  ctx.collider(7.85, 10.15, 4.5, 5.5);

  const reelDeck = new THREE.Group();
  reelDeck.position.set(9.0, 0.84, 4.88);
  scene.add(reelDeck);

  box(reelDeck, 0.92, 0.22, 0.56, darkMetal, 0, 0.11, 0);
  box(reelDeck, 0.84, 0.04, 0.46, rustMetal, 0, 0.23, -0.02);
  box(reelDeck, 0.22, 0.08, 0.14, brassMat, 0, 0.26, 0.14);
  box(reelDeck, 0.46, 0.015, 0.015, mat('#111111'), 0, 0.27, 0.12);
  [-0.14, 0.14].forEach((vx) => {
    const vu = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.07),
      new THREE.MeshBasicMaterial({ color: '#4ADE80' })
    );
    vu.position.set(vx, 0.12, 0.285);
    reelDeck.add(vu);
  });

  const makeSpool = (sx) => {
    const sp = new THREE.Group();
    sp.position.set(sx, 0.26, -0.04);
    reelDeck.add(sp);
    cylinder(sp, 0.18, 0.18, 0.015, brassMat, 0, 0, 0, 20);
    cylinder(sp, 0.13, 0.13, 0.025, mat('#1A1412', { roughness: 0.9 }), 0, 0.005, 0, 18);
    cylinder(sp, 0.035, 0.035, 0.045, darkMetal, 0, 0.01, 0, 12);
    return sp;
  };
  const reelL = makeSpool(-0.23);
  const reelR = makeSpool(0.23);

  const speedLabels = ['0.5x', '1.0x', '1.5x', '2.0x'];
  const filterLabels = ['LOW', 'MID', 'HIGH'];
  const reelScrMat = new THREE.MeshBasicMaterial({ map: null });
  // 하드모드: 목표 규격 직접 노출 삭제 (로비 공압 캡슐 문서 참고)
  const redrawReel = () => {
    reelScrMat.map = canvasTexture(380, 160, (g, w, h) => {
      g.fillStyle = s.reelSolved ? '#123824' : '#10181A'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#648A82'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#D8F2E8'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[7번 환자 상담 테이프 해독기]', w / 2, 38);
      g.fillStyle = '#FDE047'; g.font = 'bold 26px monospace';
      g.fillText(`SPEED: ${speedLabels[s.reelSpeed]}  |  FILTER: ${filterLabels[s.reelFilter]}`, w / 2, 88);
      g.fillStyle = '#9AC0B6'; g.font = "18px 'Gowun Dodum', sans-serif";
      g.fillText(s.reelSolved ? '음성 복원 완료 — 우측 보관함 잠금 해제!' : '상태: 잡음 심함 (로비 공압 소견서 규격으로 튜닝)', w / 2, 132);
    });
    reelScrMat.needsUpdate = true;
  };
  redrawReel();
  const reelScr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.46), reelScrMat);
  reelScr.position.set(9.0, 1.65, 4.14);
  scene.add(reelScr);

  const reelCab = B.cabinet({
    x: 11.6, z: 4.6, w: 0.74, h: 1.32, d: 0.56, face: '+z',
    shelves: [0.68], material: darkMetal,
    lock: { when: () => false, lockedText: '상담 테이프 녹음기의 음성을 정상 복원해야 열려요.' },
    prompt: '상담 증거 보관함 열기',
  });
  const xraySheet1 = new THREE.Group();
  xraySheet1.position.set(0, 0.76, 0.08);
  xraySheet1.name = 'xraySheet1';
  box(xraySheet1, 0.26, 0.32, 0.014, mat('#386878', { transparent: true, opacity: 0.8 }), 0, 0, 0, false);
  hitBox(xraySheet1, 0.34, 0.38, 0.22);
  reelCab.inside.add(xraySheet1);
  B.item(xraySheet1, { id: 'xraySheet1', name: '투명 X선 필름 A (상단부)', icon: '🩻', when: () => reelCab.isOpen });

  const checkReelSolve = () => {
    redrawReel();
    if (!s.reelSolved && s.reelSpeed === 2 && s.reelFilter === 2) {
      s.reelSolved = true;
      redrawReel();
      sound.play('unlock');
      reelCab.open();
      recordClue('상담 녹음기 · 7번 환자 증언', '"선생님… 제 머리 속 [공포]와 어둠 속 [시각] 환시만 멈추게 해 주세요…"');
      ctx.ui.toast('지지직— "내 머리 속 [공포]와 [시각] 환시만 멈춰 줘…" 보관함이 열렸어요! (N키)');
    }
  };

  const reelSpeedBtn = new THREE.Group();
  reelSpeedBtn.position.set(8.45, 0.84, 5.28);
  scene.add(reelSpeedBtn);
  box(reelSpeedBtn, 0.28, 0.06, 0.24, darkMetal, 0, 0.03, 0);
  cylinder(reelSpeedBtn, 0.075, 0.085, 0.08, brassMat, 0, 0.09, 0, 14);
  const reelSpeedHit = hitBox(reelSpeedBtn, 0.36, 0.28, 0.32, 0, 0.1, 0);
  reelSpeedHit.name = 'reelSpeedBtn';
  ctx.interact(reelSpeedHit, {
    prompt: () => (s.reelSolved ? null : '테이프 재생 속도 전환'),
    use: () => {
      if (s.reelSolved) return;
      s.reelSpeed = (s.reelSpeed + 1) % 4;
      asylumAudio.play('beep');
      checkReelSolve();
    },
  });

  const reelFilterBtn = new THREE.Group();
  reelFilterBtn.position.set(9.55, 0.84, 5.28);
  scene.add(reelFilterBtn);
  box(reelFilterBtn, 0.28, 0.06, 0.24, darkMetal, 0, 0.03, 0);
  cylinder(reelFilterBtn, 0.075, 0.085, 0.08, mat('#388898', { metalness: 0.5 }), 0, 0.09, 0, 14);
  const reelFilterHit = hitBox(reelFilterBtn, 0.36, 0.28, 0.32, 0, 0.1, 0);
  reelFilterHit.name = 'reelFilterBtn';
  ctx.interact(reelFilterHit, {
    prompt: () => (s.reelSolved ? null : '테이프 노이즈 필터 전환'),
    use: () => {
      if (s.reelSolved) return;
      s.reelFilter = (s.reelFilter + 1) % 3;
      asylumAudio.play('beep');
      checkReelSolve();
    },
  });

  // 장치 5: 로르샤흐(Rorschach) 미세 비대칭 심리검사 카드 (오답 시 소음 기습!)
  const rorBannerMat = new THREE.MeshBasicMaterial({ map: null });
  const redrawRorBanner = () => {
    rorBannerMat.map = canvasTexture(520, 130, (g, w, h) => {
      g.fillStyle = s.rorschachSolved ? '#14442A' : '#18201E'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6C847C'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#E8F2EE'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      if (s.rorschachSolved) {
        g.fillStyle = '#FDE047'; g.font = 'bold 34px monospace';
        g.fillText('미세 비대칭 판독 완료 — 격리 병동 코드: 5184', w / 2, 76);
      } else {
        g.fillText('[로르샤흐 정밀 대칭성 검사]', w / 2, 48);
        g.fillStyle = '#A8C2BA'; g.font = "20px 'Gowun Dodum', sans-serif";
        g.fillText('4장의 잉크반점 중 미세하게 대칭이 어긋난 카드 1장을 찾으세요', w / 2, 92);
      }
    });
    rorBannerMat.needsUpdate = true;
  };
  redrawRorBanner();
  const rorBanner = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.54), rorBannerMat);
  rorBanner.position.set(8.9, 2.42, 11.86);
  rorBanner.rotation.y = Math.PI;
  scene.add(rorBanner);

  const blotBlobs = [
    [[42, 75, 28], [68, 115, 34], [52, 162, 24], [85, 92, 20]],
    [[38, 95, 32], [72, 72, 26], [64, 148, 30], [88, 128, 18]],
    [[44, 82, 30], [74, 122, 32], [56, 165, 22], [86, 86, 20]],
    [[50, 70, 26], [62, 118, 36], [46, 168, 24], [84, 142, 22]],
  ];
  for (let idx = 0; idx < 4; idx++) {
    const rx = 6.8 + idx * 1.4;
    const cardTex = canvasTexture(220, 240, (g, w, h) => {
      g.fillStyle = '#DDD5C2'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#3A3228'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#141618';
      blotBlobs[idx].forEach(([dx, y, r]) => {
        g.beginPath(); g.arc(w / 2 - dx, y, r, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(w / 2 + dx, y, r, 0, Math.PI * 2); g.fill();
      });
      if (idx === 2) {
        // 하드모드: 가까이서 봐야 보이는 미세한 비대칭 돌기 + 결손
        g.beginPath(); g.arc(w / 2 + 80, 56, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#DDD5C2';
        g.beginPath(); g.arc(w / 2 - 58, 168, 9, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#2A241E'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center';
      g.fillText(`CARD ${idx + 1}`, w / 2, 222);
    });
    const cm = B.plate(cardTex, 0.82, 0.9, rx, 1.52, 11.86, '-z');
    cm.name = 'rorschach_' + (idx + 1);
    hitBox(cm, 0.9, 0.98, 0.22);
    ctx.interact(cm, {
      prompt: () => (s.rorschachSolved ? null : `로르샤흐 ${idx + 1}번 카드 판독`),
      use: () => {
        if (s.rorschachSolved) return;
        if (idx === 2) {
          s.rorschachSolved = true;
          redrawRorBanner();
          asylumAudio.play('beep');
          sound.play('unlock');
          recordClue('로르샤흐 검사 · 격리 병동 코드', '비대칭 3번 카드 판독 완료 → 격리 병동 출입 코드 5184');
          ctx.ui.toast('정확해요! 3번 카드의 미세한 비대칭을 찾아냈어요. 격리 병동 코드 [5184] 공개! (N키)');
        } else {
          triggerNoisePenalty(`오판 경보! ${idx + 1}번 카드는 완전한 좌우 대칭이에요!`);
        }
      },
    });
  }

  // =========================================================================
  // 구역 3: 격리 병동 · 패딩 독방 (x -14~-4, z -4~4) — 장치 7 · 8
  // =========================================================================
  // 하드모드: 바닥 좌표 라벨 제거 + 벽면 차트 화살표 방향 추리
  B.plate(
    canvasTexture(440, 240, (g, w, h) => {
      g.fillStyle = '#1E2422'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#788C84'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#E2ECE8'; g.font = "bold 24px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[독방 보행 경로 — 북쪽 기준]', w / 2, 48);
      g.fillStyle = '#FDE047'; g.font = "bold 23px 'Gowun Dodum', sans-serif";
      g.fillText('시작: 북쪽 줄(보관함 쪽) 정중앙 칸', w / 2, 100);
      g.fillText('경로: ↓(남)  →  ←(서)  →  ↓(남)  →  →(동)', w / 2, 150);
      g.fillStyle = '#94A3B8'; g.font = "17px 'Gowun Dodum', sans-serif";
      g.fillText('※ 잘못된 매트를 밟으면 경보가 울립니다.', w / 2, 198);
    }),
    1.45, 0.8, -13.86, 1.82, -1.3, '+x'
  );

  const cellHatch = B.cabinet({
    x: -11.3, z: -3.45, w: 0.82, h: 1.35, d: 0.56, face: '+z',
    shelves: [0.68], material: darkMetal,
    lock: { when: () => false, lockedText: '바닥 3×3 압력 매트를 보행 경로대로 밟아야 열려요.' },
    prompt: '독방 보호 보관함 열기',
  });
  const xraySheet2 = new THREE.Group();
  xraySheet2.position.set(-0.18, 0.76, 0.08);
  xraySheet2.name = 'xraySheet2';
  box(xraySheet2, 0.26, 0.32, 0.014, mat('#387868', { transparent: true, opacity: 0.8 }), 0, 0, 0, false);
  hitBox(xraySheet2, 0.28, 0.36, 0.22);
  cellHatch.inside.add(xraySheet2);
  B.item(xraySheet2, { id: 'xraySheet2', name: '투명 X선 필름 B (하단부)', icon: '🩻', when: () => cellHatch.isOpen });

  const tweezers = new THREE.Group();
  tweezers.position.set(0.18, 0.76, 0.08);
  tweezers.name = 'tweezers';
  cylinder(tweezers, 0.018, 0.012, 0.3, brassMat, 0, 0, 0, 10);
  hitBox(tweezers, 0.26, 0.36, 0.22);
  cellHatch.inside.add(tweezers);
  B.item(tweezers, { id: 'tweezers', name: '장거리 의료용 겸자(집게)', icon: '钳', when: () => cellHatch.isOpen });

  const padAnswer = [1, 4, 3, 6, 7];
  let padStep = 0;
  const padMats = [];
  const resetPads = () => {
    padStep = 0;
    padMats.forEach((m) => { m.color.set('#36403E'); m.emissive.set('#000000'); });
  };
  for (let i = 0; i < 9; i++) {
    const r = Math.floor(i / 3), c = i % 3;
    const px = -12.2 + c * 0.9;
    const pz = -2.1 + r * 0.9;
    box(scene, 0.82, 0.03, 0.82, darkMetal, px, 0.015, pz);
    const pm = new THREE.MeshStandardMaterial({ color: '#36403E', roughness: 0.78 });
    padMats.push(pm);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.72), pm);
    pad.position.set(px, 0.035, pz);
    pad.name = 'pad_' + i;
    scene.add(pad);
    // 하드모드: 바닥 좌표 라벨 제거 (직접 공간 감각으로 추리)
    hitBox(pad, 0.82, 0.22, 0.82);

    ctx.interact(pad, {
      prompt: () => (s.padSolved ? null : '바닥 압력 매트 밟기'),
      use: () => {
        if (s.padSolved) return;
        if (padAnswer[padStep] === i) {
          pm.color.set('#22C55E');
          pm.emissive.set('#14532D');
          padStep += 1;
          asylumAudio.play('beep');
          if (padStep === padAnswer.length) {
            s.padSolved = true;
            sound.play('unlock');
            cellHatch.open();
            ctx.ui.toast('보행 경로 일치! 북쪽 독방 보호 보관함이 열렸어요.');
          } else {
            ctx.ui.toast(`압력 매트 활성화 (${padStep}/5)`);
          }
        } else {
          resetPads();
          triggerNoisePenalty('경보— 잘못된 매트를 밟아 초기화됐어요!');
        }
      },
    });
  }

  // 장치 8: 구속복(Straitjacket) 마네킹 — 은유 지문 해독
  const sjGroup = new THREE.Group();
  sjGroup.position.set(-6.8, 0, 2.8);
  sjGroup.rotation.y = Math.PI;
  scene.add(sjGroup);
  cylinder(sjGroup, 0.32, 0.36, 0.08, rustMetal, 0, 0.04, 0, 14);
  cylinder(sjGroup, 0.045, 0.045, 0.56, darkMetal, 0, 0.34, 0, 10);
  cylinder(sjGroup, 0.23, 0.19, 0.78, wornCloth, 0, 0.94, 0, 14);
  const armL = cylinder(sjGroup, 0.075, 0.065, 0.56, wornCloth, -0.14, 0.96, 0.16, 10);
  armL.rotation.z = -1.15; armL.rotation.x = 0.2;
  const armR = cylinder(sjGroup, 0.075, 0.065, 0.56, wornCloth, 0.14, 0.92, 0.19, 10);
  armR.rotation.z = 1.15; armR.rotation.x = 0.2;
  [0.72, 0.98, 1.24].forEach((sy) => {
    cylinder(sjGroup, 0.245, 0.245, 0.055, leatherStrap, 0, sy, 0, 14);
  });
  const sjHeadGroup = new THREE.Group();
  sjHeadGroup.position.set(0, 1.48, 0);
  sjHeadGroup.rotation.z = 0.24;
  sjHeadGroup.rotation.x = 0.12;
  sjGroup.add(sjHeadGroup);
  cylinder(sjHeadGroup, 0.065, 0.08, 0.16, wornCloth, 0, -0.1, 0, 10);
  const sjHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), mat('#C6BFB0', { roughness: 0.9 }));
  sjHead.scale.set(0.86, 1.12, 0.94);
  sjHeadGroup.add(sjHead);
  [-0.048, 0.048].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat('#0C0E0E', { roughness: 1.0 }));
    socket.position.set(ex, 0.02, 0.125);
    sjHeadGroup.add(socket);
  });
  ctx.collider(-7.25, -6.35, 2.35, 3.25);

  // 하드모드: 직설 설명 대신 은유 지문
  B.plate(
    canvasTexture(440, 220, (g, w, h) => {
      g.fillStyle = '#241E1A'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#9C7C54'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#F2E6D0'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[구속복 해제 교본 — 은유 수칙]', w / 2, 44);
      g.font = "19px 'Gowun Dodum', sans-serif";
      g.fillText('1. 가장 낮은 곳의 결박부터 풀어 중심을 낮춰라.', w / 2, 92);
      g.fillText('2. 양팔 중 심장 반대쪽 팔을 먼저 해방하라.', w / 2, 130);
      g.fillText('3. 남은 팔을 푼 뒤, 숨통을 마지막에 열어라.', w / 2, 168);
    }),
    1.38, 0.7, -6.8, 2.15, 3.86, '-z'
  );

  const buckleDefs = [
    { id: '목', x: -6.8, y: 1.32, z: 2.52 },
    { id: '왼팔', x: -7.25, y: 1.0, z: 2.52 },
    { id: '오른팔', x: -6.35, y: 1.0, z: 2.52 },
    { id: '허리', x: -6.8, y: 0.68, z: 2.52 },
  ];
  const buckleBtns = buckleDefs.map((bd) => {
    const b = new THREE.Group();
    b.position.set(bd.x, bd.y, bd.z);
    scene.add(b);
    box(b, 0.26, 0.13, 0.08, leatherStrap, 0, 0, 0);
    box(b, 0.06, 0.14, 0.095, brassMat, -0.09, 0, 0);
    const lab = labelPlane(bd.id, 0.22, 0.1, { bg: '#2A1C12', color: '#F6E8D0', size: 54, weight: 'bold' });
    lab.position.set(0.02, 0, -0.055);
    lab.rotation.y = Math.PI;
    b.add(lab);
    const hit = hitBox(b, 0.32, 0.24, 0.24);
    hit.name = 'buckle_' + bd.id;
    return {
      obj: hit, id: bd.id, label: `구속복 ${bd.id} 버클 풀기`,
      onPress: () => { sound.play('click'); ctx.ui.toast(`구속복 [${bd.id}] 스트랩을 당겼어요.`); },
    };
  });
  B.sequence({
    buttons: buckleBtns,
    answer: ['허리', '오른팔', '왼팔', '목'],
    onSolve: () => {
      s.jacketSolved = true;
      ctx.inv.add({ id: 'pharmacyKey', icon: '🔑', name: '조제·X선실 열쇠' });
      asylumAudio.play('beep');
      sound.play('unlock');
      ctx.ui.toast('철컥! 구속복이 풀리며 품 안에서 [조제·X선실 열쇠]가 나왔어요!');
    },
  });

  // =========================================================================
  // 구역 4: 조제실 · X선 판독실 (x 4~14, z -4~4) — 장치 10 · 11 · 12
  // =========================================================================
  // 교차 단서: 전기충격실 제세동기 계산용 환자 체중/출력 공식 차트
  const ectFormulaNote = paperMesh('7번 환자 신체 차트', 10.2, 0.9, -3.35, -0.1, '#E6E2D6', 0.34, 0.24);
  ectFormulaNote.name = 'ectFormulaNote';
  scene.add(ectFormulaNote);
  B.readable(
    ectFormulaNote,
    '7번 환자 신체·제세동 차트 읽기',
    '[7번 환자 제세동(Defibrillation) 출력 계산표]\n\n• 환자 체중: 80 kg\n• 권장 초기 서지 출력 공식: 체중(kg) × 2.5 J\n\n※ 전기충격 치료실 제세동기 다이얼은 반드시 위 공식으로 계산한 출력에 맞춘 뒤 방전할 것.',
    () => recordClue('제세동기 출력 공식', '7번 환자 체중 80kg × 2.5J = 권장 방전 출력 직접 계산')
  );

  // 장치 10: 2중 X선 라이트박스 (하드모드: 839 직출 대신 합산 수치 412 + 427 표기)
  const xrayMat = new THREE.MeshStandardMaterial({ map: null, roughness: 0.35 });
  const redrawXrayOverlay = () => {
    xrayMat.map = canvasTexture(420, 480, (g, w, h) => {
      g.fillStyle = (s.sheet1In || s.sheet2In) ? '#0E242C' : '#162024';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5C8894'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#B6E4F0'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText(`[2중 X선 투시 판독기 — 필름 ${(s.sheet1In ? 1 : 0) + (s.sheet2In ? 1 : 0)}/2장]`, w / 2, 46);

      if (!s.sheet1In && !s.sheet2In) {
        g.fillStyle = '#789CA6'; g.font = "20px 'Gowun Dodum', sans-serif";
        g.fillText('투명 X선 필름 A·B 두 장을 모두 끼우고', w / 2, 220);
        g.fillText('옆 정렬 버튼으로 각도를 맞추세요.', w / 2, 256);
      } else if (s.sheet1In && s.sheet2In && s.xrayRot === 2) {
        g.strokeStyle = 'rgba(150,210,225,0.35)'; g.lineWidth = 12;
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w / 2, 160 + i * 38, 120, 0.2, Math.PI - 0.2); g.stroke(); }
        g.fillStyle = '#FDE047'; g.font = 'bold 46px monospace';
        g.fillText('FILM-A : 412', w / 2, 215);
        g.fillText('FILM-B : +427', w / 2, 285);
        g.fillStyle = '#9EFFB8'; g.font = "bold 20px 'Gowun Dodum', sans-serif";
        g.fillText('정합 완료 — 두 수치를 합산하여 냉장고에 입력', w / 2, 420);
      } else {
        g.fillStyle = '#8CD4E8'; g.font = 'bold 44px monospace';
        g.fillText(s.sheet1In && s.sheet2In ? `정렬 각도: ${s.xrayRot * 90}° (불일치)` : '필름 1장 부족', w / 2, 250);
        g.fillStyle = '#9AC4CE'; g.font = "20px 'Gowun Dodum', sans-serif";
        g.fillText('두 필름을 끼우고 선이 겹칠 때까지 회전하세요', w / 2, 415);
      }
    });
    xrayMat.emissive = new THREE.Color((s.sheet1In || s.sheet2In) ? '#1E5464' : '#0A1214');
    xrayMat.emissiveMap = xrayMat.map;
    xrayMat.emissiveIntensity = s.xrayAligned ? 0.9 : 0.45;
    xrayMat.needsUpdate = true;
  };
  redrawXrayOverlay();

  box(scene, 0.1, 1.32, 1.18, darkMetal, 13.92, 1.72, 1.65);
  [-0.32, 0.32].forEach((cz) => box(scene, 0.06, 0.08, 0.06, brassMat, 13.84, 2.34, 1.65 + cz));
  const xrayBox = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.2), xrayMat);
  xrayBox.position.set(13.85, 1.72, 1.65);
  xrayBox.rotation.y = -Math.PI / 2;
  xrayBox.name = 'xrayLightbox';
  scene.add(xrayBox);
  hitBox(xrayBox, 1.15, 1.28, 0.24);
  ctx.interact(xrayBox, {
    prompt: () => (s.sheet1In && s.sheet2In ? 'X선 판독기 확인' : 'X선 라이트박스에 투명 필름 겹쳐 끼우기'),
    use: () => {
      let added = false;
      if (ctx.inv.has('xraySheet1') && !s.sheet1In) { ctx.inv.remove('xraySheet1'); s.sheet1In = true; added = true; }
      if (ctx.inv.has('xraySheet2') && !s.sheet2In) { ctx.inv.remove('xraySheet2'); s.sheet2In = true; added = true; }
      if (added) {
        asylumAudio.play('beep');
        redrawXrayOverlay();
        ctx.ui.toast(s.sheet1In && s.sheet2In ? '필름 A·B 2장을 모두 겹쳤어요! 옆 회전 정렬 버튼을 눌러 각도를 맞추세요.' : '투명 X선 필름 1장을 끼웠어요. 나머지 1장도 찾아 겹치세요.');
      } else if (!s.sheet1In || !s.sheet2In) {
        sound.play('click');
        ctx.ui.toast('상담실(필름 A)과 패딩 독방(필름 B)에서 투명 X선 필름 2장을 모아 오세요.');
      } else {
        ctx.ui.toast(s.xrayAligned ? '필름 A(412) + 필름 B(427) 합산 값을 냉장고에 입력하세요!' : '옆 회전 정렬 버튼으로 정합 각도를 맞추세요.');
      }
    },
  });

  const xrayAlignBtn = box(scene, 0.14, 0.34, 0.34, darkMetal, 13.86, 1.35, 0.65);
  const alignKnob = cylinder(xrayAlignBtn, 0.08, 0.1, 0.08, brassMat, -0.09, 0, 0, 12);
  alignKnob.rotation.z = Math.PI / 2;
  xrayAlignBtn.name = 'xrayAlignBtn';
  hitBox(xrayAlignBtn, 0.28, 0.44, 0.44);
  ctx.interact(xrayAlignBtn, {
    prompt: () => (s.xrayAligned ? null : 'X선 필름 회전 정렬 (90° 회전)'),
    use: () => {
      if (s.xrayAligned) return;
      if (!s.sheet1In || !s.sheet2In) {
        sound.play('wrong');
        ctx.ui.toast('먼저 투명 X선 필름 A·B 두 장을 라이트박스에 모두 끼워 주세요!');
        return;
      }
      s.xrayRot = (s.xrayRot + 1) % 4;
      asylumAudio.play('beep');
      if (s.xrayRot === 2) {
        s.xrayAligned = true;
        sound.play('unlock');
        recordClue('2중 X선 정합 수치', '필름 A(412) + 필름 B(427) 합산 → 전기충격실 시약 냉장고 코드');
        ctx.ui.toast('찰칵! 필름 A(412)와 필름 B(+427)가 겹쳐졌어요! 두 수를 합산해 보세요. (N키)');
      }
      redrawXrayOverlay();
    },
  });

  // 장치 11: 4칸 요일 알약(Pill) 처방 투약기
  buildRealDesk(8.9, -3.35, 2.6, 0.88, 0.78, woodDesk, darkMetal);
  ctx.collider(7.55, 10.25, -3.8, -2.9);

  const pillSafe = B.cabinet({
    x: 11.6, z: -3.35, w: 0.74, h: 1.28, d: 0.56, face: '+z',
    shelves: [0.64], material: darkMetal,
    lock: { when: () => false, lockedText: '옆의 4칸 알약 투약기를 처방 수칙대로 맞춰야 열려요.' },
    prompt: '약제 보관함 열기',
  });
  const centrifugeVials = new THREE.Group();
  centrifugeVials.position.set(0, 0.72, 0.08);
  centrifugeVials.name = 'centrifugeVials';
  cylinder(centrifugeVials, 0.04, 0.04, 0.2, mat('#38BDF8'), -0.06, 0, 0, 12);
  cylinder(centrifugeVials, 0.04, 0.04, 0.2, mat('#38BDF8'), 0.06, 0, 0, 12);
  hitBox(centrifugeVials, 0.3, 0.32, 0.24);
  pillSafe.inside.add(centrifugeVials);
  B.item(centrifugeVials, { id: 'centrifugeVials', name: '원심분리 시료병 (2개 세트)', icon: '🧪', when: () => pillSafe.isOpen });

  const pillColors = [
    { name: '비어 있음', hex: '#263032' },
    { name: '노랑(항생제)', hex: '#FACC15' },
    { name: '빨강(진통제)', hex: '#EF4444' },
    { name: '초록(안정제)', hex: '#22C55E' },
    { name: '파랑(수면제)', hex: '#3B82F6' },
  ];
  const pillSlots = [0, 0, 0, 0];
  const slotTitles = ['아침', '점심', '저녁', '취침'];
  slotTitles.forEach((st, idx) => {
    const px = 7.9 + idx * 0.66;
    const pg = new THREE.Group();
    pg.position.set(px, 0.92, -3.28);
    scene.add(pg);
    box(pg, 0.5, 0.08, 0.42, darkMetal, 0, 0, 0);
    box(pg, 0.38, 0.04, 0.3, mat('#11181A'), 0, 0.05, 0);
    const capMat = new THREE.MeshStandardMaterial({ color: '#263032', roughness: 0.3 });
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 8, 12), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.y = 0.11;
    pg.add(cap);
    const lab = labelPlane(st, 0.38, 0.14, { bg: '#142022', color: '#E2F0EC', size: 58, weight: 'bold' });
    lab.position.set(0, 0.24, 0.16);
    pg.add(lab);
    const hit = hitBox(pg, 0.54, 0.4, 0.48);
    hit.name = 'pill_' + idx;
    ctx.interact(hit, {
      prompt: () => (s.pillsSolved ? null : `${st} 투약칸 알약 바꾸기`),
      use: () => {
        if (s.pillsSolved) return;
        pillSlots[idx] = (pillSlots[idx] + 1) % 5;
        capMat.color.set(pillColors[pillSlots[idx]].hex);
        asylumAudio.play('beep');
        ctx.ui.toast(`${st} 투약칸: ${pillColors[pillSlots[idx]].name}`);
        if (pillSlots[0] === 1 && pillSlots[1] === 2 && pillSlots[2] === 3 && pillSlots[3] === 4) {
          s.pillsSolved = true;
          sound.play('unlock');
          pillSafe.open();
          ctx.ui.toast('처방전 논리 일치! 약제 보관함이 열려 원심분리 시료병이 나왔어요!');
        }
      },
    });
  });

  // 장치 12: 6슬롯 화학 원심분리기 (오답 가동 시 소음 어그로!)
  buildRealDesk(8.8, 3.35, 2.8, 0.88, 0.78, darkMetal, rustMetal);
  ctx.collider(7.35, 10.25, 2.9, 3.8);

  const centHousing = new THREE.Group();
  centHousing.position.set(7.85, 0.88, 3.35);
  scene.add(centHousing);
  cylinder(centHousing, 0.42, 0.46, 0.22, rustMetal, 0, 0.11, 0, 18);
  const centRotor = new THREE.Group();
  centRotor.position.set(7.85, 1.12, 3.35);
  centRotor.name = 'centRotor';
  scene.add(centRotor);
  cylinder(centRotor, 0.34, 0.36, 0.08, brassMat, 0, 0, 0, 18);
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2;
    cylinder(centRotor, 0.045, 0.045, 0.09, mat('#10181C'), Math.cos(ang) * 0.21, 0.015, Math.sin(ang) * 0.21, 10);
  }

  B.plate(
    canvasTexture(440, 170, (g, w, h) => {
      g.fillStyle = '#102024'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#38BDF8'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#BAE6FD'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[6슬롯 원심분리기 — 회전 균형 필수]', w / 2, 46);
      g.fillStyle = '#E2E8F0'; g.font = "19px 'Gowun Dodum', sans-serif";
      g.fillText('1번 홀에 기본 시료가 고정되어 있습니다.', w / 2, 92);
      g.fillText('시료병 2개를 균형 맞게 배치한 뒤 가동하세요!', w / 2, 128);
    }),
    1.55, 0.6, 8.8, 1.92, 3.86, '-z'
  );

  const centOccupied = [true, false, false, false, false, false];
  let vialsInserted = 0;
  for (let i = 1; i < 6; i++) {
    const sx = 8.45 + (i - 1) * 0.34;
    const slotBtn = cylinder(scene, 0.08, 0.08, 0.14, mat('#334155'), sx, 0.95, 3.25, 12);
    const lab = labelPlane(`${i + 1}번`, 0.22, 0.1, { bg: '#0F172A', color: '#E2E8F0', size: 54, weight: 'bold' });
    lab.position.set(0, 0.16, -0.1);
    lab.rotation.y = Math.PI;
    slotBtn.add(lab);
    const hit = hitBox(slotBtn, 0.28, 0.34, 0.3);
    hit.name = 'centSlot_' + (i + 1);
    ctx.interact(hit, {
      prompt: () => (s.centSolved ? null : `원심분리기 ${i + 1}번 홀 시료 ${centOccupied[i] ? '빼기' : '꽂기'}`),
      use: () => {
        if (s.centSolved) return;
        if (!ctx.inv.has('centrifugeVials') && vialsInserted === 0 && !centOccupied[i]) {
          sound.play('wrong');
          ctx.ui.toast('먼저 약제 보관함에서 [원심분리 시료병 2개 세트]를 챙겨 오세요!');
          return;
        }
        if (centOccupied[i]) {
          centOccupied[i] = false;
          vialsInserted -= 1;
          slotBtn.material.color.set('#334155');
        } else {
          if (vialsInserted >= 2) {
            sound.play('wrong');
            ctx.ui.toast('추가 시료병은 2개뿐이에요! 다른 홀에서 먼저 하나를 빼세요.');
            return;
          }
          if (ctx.inv.has('centrifugeVials')) ctx.inv.remove('centrifugeVials');
          centOccupied[i] = true;
          vialsInserted += 1;
          slotBtn.material.color.set('#38BDF8');
        }
        asylumAudio.play('beep');
      },
    });
  }

  const centSpinBtn = box(scene, 0.28, 0.12, 0.24, darkMetal, 10.1, 0.94, 3.25);
  cylinder(centSpinBtn, 0.075, 0.075, 0.08, mat('#16A34A'), 0, 0.09, 0, 12);
  centSpinBtn.name = 'centSpinBtn';
  hitBox(centSpinBtn, 0.36, 0.34, 0.34);
  ctx.interact(centSpinBtn, {
    prompt: () => (s.centSolved ? null : '원심분리기 고속 회전 가동'),
    use: () => {
      if (s.centSolved) return;
      if (centOccupied[0] && centOccupied[2] && centOccupied[4] && !centOccupied[1] && !centOccupied[3] && !centOccupied[5]) {
        s.centSolved = true;
        ctx.inv.add({ id: 'basementKey', icon: '🔑', name: '지하 수치료실 열쇠' });
        asylumAudio.play('gen');
        sound.play('unlock');
        ctx.ui.toast('우우웅— 띠링! 정삼각형 균형 회전 성공! [지하 수치료실 열쇠]가 배출됐어요!');
      } else {
        triggerNoisePenalty('덜컹덜컹—! 무게중심이 어긋나 굉음을 내며 급정지했어요!');
      }
    },
  });

  // =========================================================================
  // 구역 5: 지하 수치료 · 발전실 (x -14~-4, z -12~-4) — 장치 14 · 15 · 16
  // =========================================================================
  const baseCharger = box(scene, 0.42, 0.9, 0.36, darkMetal, -5.0, 0.45, -11.3);
  baseCharger.name = 'baseCharger';
  const bcChargeLed = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.04), new THREE.MeshBasicMaterial({ color: '#22C55E' }));
  bcChargeLed.position.set(0, 0.32, 0.185);
  baseCharger.add(bcChargeLed);
  ctx.interact(baseCharger, {
    prompt: () => (s.baseChargeLeft > 0 ? `지하 충전 독 충전 (+60%, 잔여 ${s.baseChargeLeft}회)` : '지하 충전 독 고갈됨'),
    use: () => {
      if (s.baseChargeLeft <= 0) {
        sound.play('wrong');
        ctx.ui.toast('지하 충전 독의 전력이 모두 고갈됐어요!');
        return;
      }
      s.baseChargeLeft -= 1;
      s.battery = Math.min(100, s.battery + 60);
      if (s.baseChargeLeft === 0) bcChargeLed.material.color.set('#7F1D1D');
      asylumAudio.play('beep');
      updateCamHud();
      ctx.ui.toast(`배터리 +60% 충전 완료! (지하 충전 잔여 ${s.baseChargeLeft}회)`);
    },
  });

  // 장치 14: 속이 파인 녹슨 수치료 철제 욕조 + 배수 밸브
  const tubGroup = new THREE.Group();
  tubGroup.position.set(-9.6, 0, -5.3);
  scene.add(tubGroup);
  box(tubGroup, 2.2, 0.12, 1.05, rustMetal, 0, 0.06, 0);
  box(tubGroup, 2.2, 0.66, 0.1, rustMetal, 0, 0.39, 0.475);
  box(tubGroup, 2.2, 0.66, 0.1, rustMetal, 0, 0.39, -0.475);
  box(tubGroup, 0.1, 0.66, 0.85, rustMetal, -1.05, 0.39, 0);
  box(tubGroup, 0.1, 0.66, 0.85, rustMetal, 1.05, 0.39, 0);
  cylinder(tubGroup, 0.09, 0.09, 0.02, darkMetal, 0, 0.13, 0, 12);
  cylinder(tubGroup, 0.035, 0.035, 0.9, darkMetal, -1.08, 0.85, 0, 10);
  const faucetSpout = cylinder(tubGroup, 0.025, 0.025, 0.28, brassMat, -0.94, 1.24, 0, 10);
  faucetSpout.rotation.z = Math.PI / 2;
  [[-0.65, 0.54], [0.65, 0.54], [-0.65, -0.54], [0.65, -0.54]].forEach(([rx, rz]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 12), darkMetal);
    ring.position.set(rx, 0.56, rz);
    tubGroup.add(ring);
  });
  const murkyWater = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 0.84),
    mat('#1E362C', { roughness: 0.18, transparent: true, opacity: 0.9 })
  );
  murkyWater.rotation.x = -Math.PI / 2;
  murkyWater.position.y = 0.64;
  tubGroup.add(murkyWater);
  ctx.collider(-10.75, -8.45, -5.88, -4.72);

  cylinder(scene, 0.04, 0.04, 0.95, darkMetal, -8.2, 0.475, -5.3, 10);
  const tubValve = new THREE.Group();
  tubValve.position.set(-8.2, 0.95, -5.3);
  tubValve.name = 'tubValve';
  scene.add(tubValve);
  const valveRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 10, 18), mat('#991B1B', { metalness: 0.6, roughness: 0.45 }));
  tubValve.add(valveRim);
  box(tubValve, 0.38, 0.03, 0.03, mat('#991B1B', { metalness: 0.6 }), 0, 0, 0);
  box(tubValve, 0.03, 0.38, 0.03, mat('#991B1B', { metalness: 0.6 }), 0, 0, 0);
  hitBox(tubValve, 0.52, 0.52, 0.42);
  ctx.interact(tubValve, {
    prompt: () => (s.tubDrained ? null : '수치료 욕조 배수 밸브 돌리기'),
    use: () => {
      if (s.tubDrained) return;
      s.tubDrained = true;
      tubValve.rotation.z -= Math.PI;
      murkyWater.position.y = 0.14;
      murkyWater.material.opacity = 0.28;
      asylumAudio.play('gen');
      ctx.ui.toast('꾸르르륵— 욕조의 탁한 물이 모두 빠지며 바닥 배수구 속 진공관이 드러났어요!');
    },
  });

  const tubDrainHit = box(scene, 0.36, 0.12, 0.36, darkMetal, -9.6, 0.73, -5.3);
  tubDrainHit.material.visible = false;
  tubDrainHit.name = 'tubDrain';
  ctx.interact(tubDrainHit, {
    prompt: () => (s.tube1Fished ? null : '수치료 욕조 내부 살펴보기'),
    use: () => {
      if (s.tube1Fished) return;
      if (!s.tubDrained) {
        sound.play('click');
        ctx.ui.toast('차갑고 탁한 물이 가득 차 있어요. 먼저 옆의 배수 밸브를 돌려 물을 빼세요!');
        return;
      }
      if (!ctx.inv.has('tweezers')) {
        sound.play('wrong');
        ctx.ui.toast('좁은 배수구 틈에 진공관이 끼어 있어요! 패딩 독방의 [장거리 의료용 겸자]가 필요해요.');
        return;
      }
      ctx.inv.remove('tweezers');
      s.tube1Fished = true;
      ctx.inv.add({ id: 'vacuumTube1', icon: '💡', name: '발전기 진공관 릴레이 1' });
      asylumAudio.play('beep');
      sound.play('unlock');
      ctx.ui.toast('딸깍! 의료용 겸자로 욕조 배수구에서 [발전기 진공관 릴레이 1]을 건져냈어요!');
    },
  });

  // 장치 15: 골상학 두상 모형 (하드모드: 정답 부위 직접 표기 삭제 → 상담 녹음 테이프 증언 참고)
  B.plate(
    canvasTexture(440, 200, (g, w, h) => {
      g.fillStyle = '#1E1A16'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#A88844'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#F2E6CE'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[골상학 신경 진정 모형 — 7번 환자]', w / 2, 46);
      g.font = "19px 'Gowun Dodum', sans-serif";
      g.fillText('상담실 테이프에서 환자가 호소한', w / 2, 102);
      g.fillText('과활성 뇌 부위 [두 곳]에만 핀을 꽂으세요.', w / 2, 142);
      g.fillStyle = '#94A3B8'; g.font = "17px 'Gowun Dodum', sans-serif";
      g.fillText('(기록된 증언은 N키 수첩에서 확인)', w / 2, 178);
    }),
    1.5, 0.68, -9.2, 2.08, -11.86, '+z'
  );

  const phrenDrawer = B.cabinet({
    x: -6.5, z: -11.35, w: 0.72, h: 1.18, d: 0.54, face: '+z',
    shelves: [0.58], material: darkMetal,
    lock: { when: () => false, lockedText: '골상학 두상에서 환자가 호소한 과활성 부위 두 곳에만 핀을 꽂아야 열려요.' },
    prompt: '신경 연구 보관함 열기',
  });
  const vacuumTube2 = new THREE.Group();
  vacuumTube2.position.set(0, 0.66, 0.08);
  vacuumTube2.name = 'vacuumTube2';
  cylinder(vacuumTube2, 0.045, 0.045, 0.22, mat('#F59E0B', { emissive: new THREE.Color('#B45309'), emissiveIntensity: 0.5 }), 0, 0, 0, 12);
  hitBox(vacuumTube2, 0.26, 0.3, 0.24);
  phrenDrawer.inside.add(vacuumTube2);
  B.item(vacuumTube2, { id: 'vacuumTube2', name: '발전기 진공관 릴레이 2', icon: '💡', when: () => phrenDrawer.isOpen });

  buildRealDesk(-9.2, -11.35, 2.6, 0.85, 0.7, woodDesk, darkMetal);
  ctx.collider(-10.55, -7.85, -11.75, -10.95);

  const bustGroup = new THREE.Group();
  bustGroup.position.set(-9.2, 0.85, -11.42);
  scene.add(bustGroup);
  cylinder(bustGroup, 0.16, 0.19, 0.08, woodDesk, 0, 0.04, 0, 16);
  cylinder(bustGroup, 0.075, 0.11, 0.18, mat('#DCD2BC', { roughness: 0.5 }), 0, 0.16, 0, 14);
  const bustHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 18, 16),
    mat('#E2D9C5', { map: makePhrenologyTex(), roughness: 0.45 })
  );
  bustHead.scale.set(0.86, 1.12, 0.94);
  bustHead.position.set(0, 0.38, 0);
  bustGroup.add(bustHead);
  [-0.06, 0.06].forEach((ex) => {
    const eyeHollow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mat('#181412'));
    eyeHollow.position.set(ex, 0.4, 0.16);
    bustGroup.add(eyeHollow);
  });

  const phrenZones = ['기억', '공포', '언어', '시각', '균형'];
  const phrenState = [false, false, false, false, false];
  phrenZones.forEach((zn, idx) => {
    const px = -10.3 + idx * 0.55;
    const pinGroup = new THREE.Group();
    pinGroup.position.set(px, 0.94, -11.15);
    scene.add(pinGroup);
    const pinMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.4 });
    const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.008, 0.16, 10), pinMat);
    const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), pinMat);
    pinHead.position.y = 0.08;
    pinGroup.add(pinShaft, pinHead);
    const lab = labelPlane(zn, 0.26, 0.11, { bg: '#1C1917', color: '#F5F5F4', size: 54, weight: 'bold' });
    lab.position.set(0, 0.17, 0.1);
    pinGroup.add(lab);
    const hit = hitBox(pinGroup, 0.32, 0.34, 0.32);
    hit.name = 'phren_' + idx;
    ctx.interact(hit, {
      prompt: () => (s.phrenSolved ? null : `골상학 [${zn}] 구역 핀 ${phrenState[idx] ? '뽑기' : '꽂기'}`),
      use: () => {
        if (s.phrenSolved) return;
        phrenState[idx] = !phrenState[idx];
        pinMat.color.set(phrenState[idx] ? '#EAB308' : '#475569');
        pinGroup.position.y = phrenState[idx] ? 0.89 : 0.94;
        asylumAudio.play('beep');
        if (!phrenState[0] && phrenState[1] && !phrenState[2] && phrenState[3] && !phrenState[4]) {
          s.phrenSolved = true;
          sound.play('unlock');
          phrenDrawer.open();
          ctx.ui.toast('딸깍! [공포]와 [시각] 진정 회로가 맞물리며 옆 연구 보관함이 열렸어요!');
        }
      },
    });
  });

  // 장치 16: 디젤 발전기 (하드모드: 목표 3 BAR 표기 삭제 + 과압 4 BAR 시 소음 어그로!)
  const genGroup = new THREE.Group();
  genGroup.position.set(-13.25, 0, -8.8);
  scene.add(genGroup);
  box(genGroup, 1.05, 0.14, 2.9, darkMetal, 0, 0.07, 0);
  box(genGroup, 0.88, 1.15, 2.55, rustMetal, 0, 0.72, 0);
  cylinder(genGroup, 0.12, 0.12, 0.65, darkMetal, 0, 1.55, -0.5, 12);
  cylinder(genGroup, 0.06, 0.06, 1.45, darkMetal, 0, 2.5, -0.5, 10);
  for (let gz = -0.9; gz <= 0.9; gz += 0.18) {
    box(genGroup, 0.04, 0.62, 0.05, darkMetal, 0.45, 0.78, gz);
  }
  const genFlywheel = new THREE.Group();
  genFlywheel.position.set(0.47, 0.68, 0.92);
  genGroup.add(genFlywheel);
  const fwRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 18), brassMat);
  fwRim.rotation.y = Math.PI / 2;
  genFlywheel.add(fwRim);
  box(genFlywheel, 0.04, 0.44, 0.04, darkMetal, 0, 0, 0);
  box(genFlywheel, 0.04, 0.04, 0.44, darkMetal, 0, 0, 0);
  ctx.collider(-13.85, -12.65, -10.3, -7.3);

  const tubeSocket = box(scene, 0.24, 0.42, 0.56, darkMetal, -12.68, 1.15, -7.8);
  tubeSocket.name = 'tubeSocket';
  [-0.14, 0.14].forEach((tz) => cylinder(tubeSocket, 0.045, 0.045, 0.08, brassMat, 0.13, 0, tz, 10));
  hitBox(tubeSocket, 0.38, 0.52, 0.66);
  ctx.interact(tubeSocket, {
    prompt: () => (s.tube1Mounted && s.tube2Mounted ? null : '발전기 진공관 소켓에 릴레이 장착'),
    use: () => {
      let ok = false;
      if (ctx.inv.has('vacuumTube1') && !s.tube1Mounted) { ctx.inv.remove('vacuumTube1'); s.tube1Mounted = true; ok = true; }
      if (ctx.inv.has('vacuumTube2') && !s.tube2Mounted) { ctx.inv.remove('vacuumTube2'); s.tube2Mounted = true; ok = true; }
      if (ok) {
        asylumAudio.play('beep');
        ctx.ui.toast(s.tube1Mounted && s.tube2Mounted ? '진공관 릴레이 1·2 장착 완료! 이제 규정 연료압에 맞춰 펌핑하세요.' : '진공관 1개 장착 완료! 나머지 진공관도 찾아 끼우세요.');
      } else {
        sound.play('wrong');
        ctx.ui.toast('수치료 욕조(진공관 1)와 골상학 보관함(진공관 2)에서 진공관을 모아 오세요!');
      }
    },
  });

  const fuelGaugeMat = new THREE.MeshBasicMaterial({ map: null });
  const redrawFuel = () => {
    fuelGaugeMat.map = canvasTexture(260, 100, (g, w, h) => {
      g.fillStyle = '#1E1B18'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#D97706'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#FEF3C7'; g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`연료압: ${s.fuelBar} BAR`, w / 2, h / 2);
    });
    fuelGaugeMat.needsUpdate = true;
  };
  redrawFuel();
  const fuelGauge = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), fuelGaugeMat);
  fuelGauge.position.set(-12.72, 1.65, -8.8);
  fuelGauge.rotation.y = Math.PI / 2;
  scene.add(fuelGauge);

  const fuelPump = new THREE.Group();
  fuelPump.position.set(-12.65, 1.15, -8.8);
  fuelPump.name = 'fuelPump';
  scene.add(fuelPump);
  const pumpShaft = cylinder(fuelPump, 0.04, 0.04, 0.28, darkMetal, 0, 0, 0, 10);
  pumpShaft.rotation.z = -Math.PI / 2;
  cylinder(fuelPump, 0.035, 0.035, 0.24, mat('#DC2626'), 0.14, 0, 0, 12);
  hitBox(fuelPump, 0.42, 0.42, 0.42);
  ctx.interact(fuelPump, {
    prompt: () => (s.genStarted ? null : '연료 프라이머 펌프 펌핑'),
    use: () => {
      if (s.genStarted) return;
      s.fuelBar = (s.fuelBar + 1) % 5;
      if (s.fuelBar === 4) {
        s.fuelBar = 0;
        triggerNoisePenalty('푸슈우—! 과압(4 BAR)으로 안전밸브가 터지며 굉음이 울렸어요! (0 BAR 초기화)');
      } else {
        asylumAudio.play('beep');
        ctx.ui.toast(`현재 연료 압력: ${s.fuelBar} BAR`);
      }
      redrawFuel();
    },
  });

  const genStartBtn = box(scene, 0.24, 0.42, 0.42, darkMetal, -12.68, 1.15, -9.85);
  genStartBtn.name = 'genStartBtn';
  const genLever = box(genStartBtn, 0.26, 0.06, 0.06, brassMat, 0.18, 0.06, 0);
  genLever.rotation.z = 0.45;
  hitBox(genStartBtn, 0.38, 0.52, 0.52);
  ctx.interact(genStartBtn, {
    prompt: () => (s.genStarted ? null : '디젤 발전기 시동 핸들 당기기'),
    use: () => {
      if (s.genStarted) return;
      if (!s.tube1Mounted || !s.tube2Mounted) {
        sound.play('wrong');
        return ctx.ui.toast('먼저 진공관 소켓에 릴레이 1·2 두 개를 모두 장착하세요!');
      }
      if (s.fuelBar !== 3) {
        triggerNoisePenalty(`시동 실패! 현재 연료압(${s.fuelBar} BAR)이 로비 안전 규정에 맞지 않아요.`);
        return;
      }
      s.genStarted = true;
      genLever.rotation.z = -0.55;
      asylumAudio.play('gen');
      sound.play('unlock');
      doorLab.open();
      ctx.ui.toast('우우우웅—!! 디젤 발전기가 가동되며 전기충격 치료실 전자기 문이 열렸어요!');
    },
  });

  // =========================================================================
  // 구역 6: 전기충격 치료실 (x 4~14, z -12~-4) — 장치 17 · 18
  // =========================================================================
  const ectBed = new THREE.Group();
  ectBed.position.set(9.2, 0, -8.5);
  scene.add(ectBed);
  [[-0.92, -0.38], [0.92, -0.38], [-0.92, 0.38], [0.92, 0.38]].forEach(([lx, lz]) => {
    cylinder(ectBed, 0.035, 0.035, 0.72, rustMetal, lx, 0.36, lz, 10);
  });
  box(ectBed, 2.04, 0.08, 0.92, darkMetal, 0, 0.72, 0);
  box(ectBed, 1.92, 0.14, 0.84, wornCloth, 0, 0.82, 0);
  box(ectBed, 0.34, 0.12, 0.64, mat('#302A24', { roughness: 0.9 }), -0.72, 0.92, 0);
  [-0.25, 0.2, 0.65].forEach((sx) => {
    box(ectBed, 0.09, 0.17, 0.88, leatherStrap, sx, 0.83, 0);
    box(ectBed, 0.11, 0.04, 0.12, brassMat, sx, 0.91, 0.32);
  });
  const headArch = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 16, Math.PI), brassMat);
  headArch.position.set(-0.75, 0.92, 0);
  headArch.rotation.y = Math.PI / 2;
  ectBed.add(headArch);
  ctx.collider(8.15, 10.25, -9.0, -8.0);

  // 장치 17: 구형 제세동기 (하드모드: 200J 표기 삭제 → 조제실 체중 공식 80kg × 2.5J 직접 계산 + 오답 어그로)
  buildRealDesk(8.4, -5.0, 1.5, 0.9, 0.72, darkMetal, rustMetal);
  ctx.collider(7.6, 9.2, -5.42, -4.58);

  const defibLevels = ['100J', '150J', '200J', '300J'];
  const defibMat = new THREE.MeshBasicMaterial({ map: null });
  const redrawDefib = () => {
    defibMat.map = canvasTexture(360, 150, (g, w, h) => {
      g.fillStyle = s.defibShocked ? '#14532D' : '#101C20'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#38BDF8'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#E0F2FE'; g.font = "bold 22px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
      g.fillText('[제세동기 서지 발생기]', w / 2, 38);
      g.fillStyle = '#FDE047'; g.font = 'bold 34px monospace';
      g.fillText(s.defibShocked ? 'EM LOCK OVERRIDDEN' : `CHARGE : ${defibLevels[s.defibIdx]}`, w / 2, 92);
      g.fillStyle = '#94A3B8'; g.font = "17px 'Gowun Dodum', sans-serif";
      g.fillText('조제실 환자 체중 공식에 맞춰 출력 설정 후 방전', w / 2, 130);
    });
    defibMat.needsUpdate = true;
  };
  redrawDefib();
  const defibScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.44), defibMat);
  defibScreen.position.set(8.4, 1.62, -4.14);
  defibScreen.rotation.y = Math.PI;
  scene.add(defibScreen);

  const defibDial = cylinder(scene, 0.12, 0.14, 0.14, brassMat, 7.95, 0.98, -5.0, 14);
  defibDial.name = 'defibDial';
  hitBox(defibDial, 0.36, 0.34, 0.36);
  ctx.interact(defibDial, {
    prompt: () => (s.defibShocked ? null : '제세동기 전압 다이얼 돌리기'),
    use: () => {
      if (s.defibShocked) return;
      s.defibIdx = (s.defibIdx + 1) % 4;
      asylumAudio.play('beep');
      redrawDefib();
    },
  });

  const defibShock = new THREE.Group();
  defibShock.position.set(8.85, 0.9, -5.0);
  scene.add(defibShock);
  [-0.09, 0.09].forEach((px) => {
    box(defibShock, 0.13, 0.04, 0.22, brassMat, px, 0.03, 0);
    box(defibShock, 0.06, 0.12, 0.16, mat('#DC2626'), px, 0.11, 0);
  });
  const defibShockHit = hitBox(defibShock, 0.42, 0.34, 0.38, 0, 0.1, 0);
  defibShockHit.name = 'defibShock';
  ctx.interact(defibShockHit, {
    prompt: () => (s.defibShocked ? null : '제세동기 패들 방전(SHOCK) 실행'),
    use: () => {
      if (s.defibShocked) return;
      if (s.defibIdx !== 2) {
        triggerNoisePenalty(`출력 오류(${defibLevels[s.defibIdx]})! 스파크와 경보음이 울렸어요. 조제실 체중 공식을 확인하세요!`);
        return;
      }
      s.defibShocked = true;
      redrawDefib();
      asylumAudio.play('nv');
      sound.play('unlock');
      ctx.ui.toast('퍽— 삐이이—! 정확한 서지 방전으로 중앙 보안 통제실 전자기 락이 해제됐어요!');
    },
  });

  // 장치 18: 시약 냉장고 ('839' / '999')
  const cryoSafe = B.cabinet({
    x: 13.2, z: -8.0, w: 0.78, h: 1.45, d: 0.58, face: '-x',
    shelves: [0.75], material: mat('#3B5864', { map: makeGrimeMetalTex('#324C56', 'rgba(20,50,60,0.3)'), metalness: 0.55, roughness: 0.35 }),
    lock: { code: ['839', '999'], title: '시약 냉장고 잠금 코드 (3자리)' },
    prompt: '시약 냉장고 열기',
    onOpen: () => {
      s.cryoOpen = true;
      asylumAudio.play('beep');
      ctx.ui.toast('시약 냉장고가 열렸어요! 안에 원장 보안 배지가 있어요.');
    },
  });
  cryoSafe.door.name = 'cryoSafeDoor';
  const directorBadge = keyMesh('#38E080', 1.3);
  directorBadge.name = 'directorBadge';
  directorBadge.position.set(0, 0.82, 0.08);
  cryoSafe.inside.add(directorBadge);
  B.item(directorBadge, { id: 'directorBadge', name: '원장 보안 배지', icon: '🪪', when: () => cryoSafe.isOpen });

  // =========================================================================
  // 구역 7: 중앙 보안 통제실 (x -4~4, z -12~-5) — 장치 19
  // =========================================================================
  buildRealDesk(0.0, -10.6, 3.8, 0.92, 0.85, darkMetal, rustMetal);
  ctx.collider(-1.95, 1.95, -11.08, -10.12);

  const cctvMon = new THREE.Group();
  cctvMon.position.set(-0.9, 1.24, -10.55);
  scene.add(cctvMon);
  const monSpecs = [
    { x: -0.66, ry: 0.24, tex: 'cctv_1.png' },
    { x: 0.0, ry: 0.0, tex: 'cctv_2.png' },
    { x: 0.66, ry: -0.24, tex: 'cctv_3.png' },
  ];
  monSpecs.forEach((ms) => {
    const unit = new THREE.Group();
    unit.position.set(ms.x, 0, ms.x === 0 ? -0.05 : 0.04);
    unit.rotation.y = ms.ry;
    cctvMon.add(unit);
    box(unit, 0.62, 0.48, 0.36, darkMetal, 0, 0, 0);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.36), new THREE.MeshBasicMaterial({ map: loadTex(ms.tex) }));
    face.position.set(0, 0.02, 0.185);
    unit.add(face);
  });
  const cctvHit = hitBox(cctvMon, 1.9, 0.68, 0.56);
  cctvHit.name = 'securityCctv';
  ctx.interact(cctvHit, {
    prompt: () => '보안 통제실 3채널 CCTV 보기',
    use: () => openCctv(),
  });

  const overrideStand = new THREE.Group();
  overrideStand.position.set(1.2, 0.92, -10.42);
  scene.add(overrideStand);
  box(overrideStand, 0.46, 0.38, 0.36, darkMetal, 0, 0.19, 0);
  const overrideArm = new THREE.Group();
  overrideArm.position.set(0, 0.38, 0);
  overrideArm.rotation.x = -0.5;
  overrideStand.add(overrideArm);
  cylinder(overrideArm, 0.025, 0.025, 0.28, rustMetal, 0, 0.14, 0, 10);
  const ovHandle = cylinder(overrideArm, 0.04, 0.04, 0.22, mat('#DC2626'), 0, 0.28, 0, 12);
  ovHandle.rotation.z = Math.PI / 2;
  const overrideHit = hitBox(overrideStand, 0.56, 0.72, 0.46, 0, 0.32, 0);
  overrideHit.name = 'shutterOverride';
  ctx.interact(overrideHit, {
    prompt: () => (s.shutterOverride ? null : '정문 비상 셔터 봉쇄 해제 레버'),
    use: () => {
      if (s.shutterOverride) return;
      s.shutterOverride = true;
      overrideArm.rotation.x = 0.65;
      exitLed.material.color.set('#EAB308');
      asylumAudio.play('gen');
      sound.play('unlock');
      ctx.ui.toast('정문 봉쇄 해제! 남쪽 정문 단말기에 CCTV 코드를 입력해 탈출하세요!');
      if (ctx.scare) {
        blackout = 0.65;
        later(550, () => {
          triggerScare(680);
          escapeChase = true;
          asylumAudio.setChase(true);
          stalkerChaser.group.position.set(0.0, 0, -2.2);
          stalkerChaser.group.visible = true;
          chaseHud.style.display = 'block';
          ctx.ui.toast('경보— 7번 환자가 중앙 복도에서 달려와요! 남쪽 정문까지 뛰세요!!');
        });
      }
    },
  });

  ctx.setGoal('흩어진 단서를 교차 추리해 20개 장치를 풀고 제7병동을 탈출하세요! (F: 나이트비전 · N: 수첩)');

  // 손전등 근거리 자동 밝기 보정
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
      near = Math.min(1, Math.max(0.24, (d / 2.2) * (d / 2.2)));
    }
    return near;
  }

  let flickT = 3.5;
  let hudTick = 0;
  let animClock = 0;
  const camDir = new THREE.Vector3();

  return {
    hint() {
      if (!s.wristbandMade) return '로비 칠판의 UV 손톱 획수(2·6·3)를 기자 수첩의 거울 규칙에 따라 역순으로 읽어 손목밴드 발급기에 입력하세요.';
      if (!s.recordsOpen) return '출력된 손목밴드를 중앙 복도 동쪽 기록실 바코드 스캐너에 찍고, 로비 공압 캡슐 문서도 꼭 회수하세요.';
      if (!s.reelSolved) return '로비 공압 캡슐 문서의 소견대로 상담실 녹음기를 1.5x + HIGH로 맞추세요.';
      if (!s.rorschachSolved) return '상담실 남쪽 벽 로르샤흐 4장 중 미세하게 비대칭인 3번 카드를 찾으세요.';
      if (!s.padSolved) return '격리 병동 패딩 독방 3×3 매트를 북쪽(보관함 쪽) 정중앙에서 시작해 ↓ → ← → ↓ → → 순서로 밟으세요.';
      if (!s.jacketSolved) return '구속복 은유 수칙: 가장 아래(허리) → 심장 반대쪽(오른팔) → 남은 팔(왼팔) → 숨통(목) 순서로 푸세요.';
      if (!s.xrayAligned) return 'X선 라이트박스에 필름 A·B를 끼우고 회전 정렬 후 나오는 두 수치(412 + 427)를 합산하세요.';
      if (!s.pillsSolved) return '공압 문서의 4개 논리 조건을 만족하는 배치는 아침:노랑 · 점심:빨강 · 저녁:초록 · 취침:파랑입니다.';
      if (!s.centSolved) return '6슬롯 원심분리기의 1번 고정 시료와 정삼각형 대칭이 되도록 3번·5번 홀에 시료를 꽂고 가동하세요.';
      if (!s.tube1Fished) return '지하 수치료실 욕조 배수 밸브를 돌려 물을 빼고, 의료용 겸자로 진공관 1을 건지세요.';
      if (!s.phrenSolved) return '상담 녹음기 증언(N키)에서 환자가 호소한 과활성 부위 [공포]와 [시각] 두 핀만 꽂으세요.';
      if (!s.genStarted) return '로비 수첩 규정(4 BAR 과압 직전 = 3 BAR)에 맞춰 펌핑하고 진공관 1·2 장착 후 시동을 거세요.';
      if (!s.defibShocked) return '조제실 환자 차트 공식(80kg × 2.5J = 200J)에 맞춰 제세동기 다이얼을 돌린 뒤 방전하세요.';
      if (!s.cryoOpen) return '전기충격실 시약 냉장고에 X선 합산 코드(412 + 427 = 839)를 입력하세요.';
      if (!s.shutterOverride) return '중앙 보안 통제실 CCTV(CAM 1 + CAM 3) 코드를 확인하고 정문 봉쇄 레버를 당기세요.';
      return '남쪽 정문 비상 셔터 단말기에 CCTV 4자리 코드를 입력해 탈출하세요!';
    },
    update(dt) {
      animClock += dt;
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);
      if (chaseCool > 0) chaseCool = Math.max(0, chaseCool - dt);
      if (noiseCool > 0) noiseCool = Math.max(0, noiseCool - dt);

      const rSpd = [1.2, 2.4, 4.2, 6.5][s.reelSpeed] || 2.4;
      reelL.rotation.y += dt * rSpd;
      reelR.rotation.y += dt * rSpd;
      if (s.centSolved) centRotor.rotation.y += dt * 14.0;
      if (s.genStarted) genFlywheel.rotation.x += dt * 12.0;

      // 하드모드: 나이트비전 배터리 소모 가속 (초당 1.15%)
      if (s.nvOn) {
        s.battery = Math.max(0, s.battery - dt * 1.15);
        if (s.battery <= 0) {
          setNightVision(false);
          ctx.ui.toast('캠코더 배터리가 모두 방전됐어요! 충전 독을 찾으세요.');
        }
      }
      hudTick += dt;
      if (hudTick > 0.35) { hudTick = 0; updateCamHud(); }

      // 밝기 최적화 반영
      if (s.nvOn) {
        torch.color.set(0x62d882);
        torch.angle = Math.PI / 3.2;
        torch.penumbra = 0.75;
        torch.intensity = (blackout > 0 ? 4 : 52) * nearSmooth;
      } else {
        torch.color.set(0xd8e8e2);
        torch.angle = Math.PI / 4.2;
        torch.penumbra = 0.72;
        torch.intensity = (blackout > 0 ? 0 : 42) * nearSmooth;
      }

      // 형광등 깜빡임
      flickT -= dt;
      if (flickT <= 0) {
        flickT = 2.8 + Math.random() * 4.2;
        const L = lamps[Math.floor(Math.random() * lamps.length)];
        L.flick = 0.45 + Math.random() * 0.55;
      }
      lamps.forEach((L) => {
        if (L.flick > 0) L.flick = Math.max(0, L.flick - dt);
        const drop = L.flick > 0 && Math.random() < 0.55 ? 0.12 : 1;
        const powerMult = L.emergency && !s.genStarted ? 0.3 : 1.0;
        const mult = blackout > 0 ? 0 : drop * powerMult;
        L.l.intensity = L.base * mult;
        L.tubeMat.color.copy(L.origCol).multiplyScalar(Math.max(0.15, mult));
      });

      if (s.exit && shutterMesh.position.y < 3.6) {
        shutterMesh.position.y += dt * 2.1;
      }

      // 180도 뒤돌아보기 3D 괴물 돌진 기습
      if (ambushArmed && performance.now() - ambushArmed.armedAt > 350) {
        camera.getWorldDirection(camDir);
        const dot = camDir.x * ambushArmed.initX + camDir.z * ambushArmed.initZ;
        if (dot < -0.5) {
          const cfg = ambushArmed;
          ambushArmed = null;
          const len = Math.hypot(camDir.x, camDir.z) || 1;
          const fx = camDir.x / len, fz = camDir.z / len;
          startPatientRush({
            from: [camera.position.x + fx * cfg.dist, camera.position.z + fz * cfg.dist],
            to: [camera.position.x + fx * 0.78, camera.position.z + fz * 0.78],
            dur: 0.55,
            msg: cfg.msg,
          });
          triggerScare(580);
        }
      }

      // 3D 괴물 기습 돌진 애니메이션
      if (ghostMove) {
        ghostMove.elapsed += dt;
        const rawP = Math.min(1, ghostMove.elapsed / ghostMove.dur);
        const p = rawP * rawP;
        stalkerAmbush.group.position.x = ghostMove.from[0] + (ghostMove.to[0] - ghostMove.from[0]) * p;
        stalkerAmbush.group.position.z = ghostMove.from[1] + (ghostMove.to[1] - ghostMove.from[1]) * p;
        stalkerAmbush.group.lookAt(camera.position.x, 0, camera.position.z);
        stalkerAmbush.animate(animClock, 1.85);

        torch.intensity *= Math.random() < 0.35 ? 0.15 : 1.0;
        camera.rotation.z = (Math.random() - 0.5) * 0.065 * rawP;
        bloodVignette.style.opacity = String(0.3 + rawP * 0.55);

        if (rawP >= 1) {
          stalkerAmbush.group.visible = false;
          camera.rotation.z = 0;
          if (!escapeChase && !scareTimer) bloodVignette.style.opacity = '0';
          ghostMove = null;
        }
      }

      // 최종 3D 괴물 실시간 추격전
      if (escapeChase && !s.exit) {
        const dx = camera.position.x - stalkerChaser.group.position.x;
        const dz = camera.position.z - stalkerChaser.group.position.z;
        const dist = Math.hypot(dx, dz) || 1;

        const burst = Math.sin(animClock * 3.2) > 0.62 ? 2.55 : 1.82;
        stalkerChaser.group.position.x += (dx / dist) * burst * dt;
        stalkerChaser.group.position.z += (dz / dist) * burst * dt;
        stalkerChaser.group.lookAt(camera.position.x, 0, camera.position.z);
        stalkerChaser.animate(animClock, burst > 2.0 ? 1.85 : 1.15);

        if (dist < 6.0) {
          const danger = 1 - dist / 6.0;
          const pulse = 0.5 + 0.5 * Math.sin(animClock * (8 + danger * 10));
          bloodVignette.style.opacity = String(Math.min(0.9, danger * 0.68 + pulse * danger * 0.24));
          if (Math.random() < danger * 0.45) torch.intensity *= 0.18;
          camera.rotation.z = (Math.random() - 0.5) * 0.045 * danger;
        } else {
          camera.rotation.z = 0;
          bloodVignette.style.opacity = '0.1';
        }

        chaseHud.textContent = `⚠️ 7번 환자 추격 중 — 거리: ${dist.toFixed(1)}m (남쪽 정문 탈출!)`;
        if (dist < 1.15 && chaseCool <= 0) {
          chaseCool = 2.6;
          camera.rotation.z = 0;
          triggerScare(760);
          camera.position.set(checkpoint.x, 1.6, checkpoint.z);
          camera.rotation.y = checkpoint.yaw;
          stalkerChaser.group.position.set(0.0, 0, -2.2);
          ctx.ui.toast(`7번 환자에게 붙잡혔어요! (${checkpoint.name} 체크포인트로 복귀)`);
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
