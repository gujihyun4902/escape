// 심해의 비키니 시티 — 아날로그 호러 테마 (난이도: 최상 · 5구역 · 색다른 퍼즐 9개 · 힌트 3개)
// 직접 제작한 공포 WAV BGM/점프스케어 사운드 + 아날로그 호러 PNG 이미지 +
// 뱃고동 시계(315) · 심해 수압 밸브 3개(A:2, B:1, C:3) · FNAF식 CCTV(973) ·
// 모아이 집 초상화 3점 회전 · 집게리아 게살버거 조리(빵→패티→치즈→피클→양상추) · 소나 추격전!

import { canvasTexture, mat, box, cylinder, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.2;
const X0 = -9.5, X1 = 9.5, Z0 = -7.0, Z1 = 7.0;

const ROOMS = [
  { name: '파인애플 집', x0: -9.5, x1: -3.0, z0: 1.0, z1: 7.0 },
  { name: '비키니 시티 거리', x0: -3.0, x1: 3.0, z0: -7.0, z1: 7.0 },
  { name: '집게리아 홀', x0: 3.0, x1: 9.5, z0: 1.0, z1: 7.0 },
  { name: '모아이 집', x0: -9.5, x1: -3.0, z0: -7.0, z1: -1.0 },
  { name: '집게리아 주방', x0: 3.0, x1: 9.5, z0: -7.0, z1: -1.0 },
];

export default {
  id: 'bikini-abyss',
  level: '최상',
  name: '심해의 비키니 시티',
  desc: '공포 · 최상 · 공포 BGM·CCTV·게살버거 조리 · 방 5개 · 퍼즐 9개 · 35~50분',
  author: '심해 야간 경비',
  ready: true,
  scary: true,
  goal: '어둑한 심해 비키니 시티에서 탈출하기',
  ambient: 'hospital',
  maxHints: 3,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -6.4, z: 5.2, yaw: 0 },
  rooms: ROOMS,
  build,
};

// =====================================================================
// 공포 WAV 오디오 매니저 (BGM 자동 언락 + 점프스케어 + 심장박동 + 소나)
// =====================================================================
function createAbyssAudio() {
  const base = 'assets/bikini-abyss/';
  const bgm = new Audio(base + 'bgm.wav');
  bgm.loop = true;
  bgm.volume = 0.68;

  const heartbeat = new Audio(base + 'heartbeat.wav');
  heartbeat.loop = true;
  heartbeat.volume = 0.88;

  const sfxPool = {
    shriek: new Audio(base + 'scare_shriek.wav'),
    slam: new Audio(base + 'scare_slam.wav'),
    sonar: new Audio(base + 'sonar.wav'),
    sizzle: new Audio(base + 'sizzle.wav'),
  };
  sfxPool.shriek.volume = 0.96;
  sfxPool.slam.volume = 0.92;
  sfxPool.sonar.volume = 0.72;
  sfxPool.sizzle.volume = 0.78;

  let stopped = false;
  let unlocked = false;
  let chasing = false;

  const tryStartBgm = () => {
    if (stopped || unlocked) return;
    bgm.play().then(() => {
      unlocked = true;
      if (chasing && !stopped) heartbeat.play().catch(() => {});
    }).catch(() => {});
  };

  // 브라우저 자동재생 제한을 피하기 위해 첫 클릭/키 입력 즉시 BGM 시작
  const unlockEvents = ['pointerdown', 'keydown', 'click'];
  unlockEvents.forEach((ev) => window.addEventListener(ev, tryStartBgm, { passive: true }));
  tryStartBgm();

  return {
    play(name) {
      if (stopped) return;
      tryStartBgm();
      const src = sfxPool[name];
      if (!src) return;
      try {
        const clone = src.cloneNode();
        clone.volume = src.volume;
        clone.play().catch(() => {});
      } catch {
        /* 무시 */
      }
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
      unlockEvents.forEach((ev) => window.removeEventListener(ev, tryStartBgm));
      [bgm, heartbeat, ...Object.values(sfxPool)].forEach((a) => {
        try {
          a.pause();
          a.currentTime = 0;
        } catch {
          /* 무시 */
        }
      });
    },
  };
}

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });

  const texLoader = new THREE.TextureLoader();
  function loadTex(name) {
    const t = texLoader.load(`assets/bikini-abyss/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const s = {
    pineChest: false,
    krustyDoor: false,
    cctvChecked: false,
    moaiDoor: false,
    portraitsDone: false,
    burgerDone: false,
    busToken: false,
    exit: false,
  };

  const timers = [];
  const later = (ms, fn) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  const abyssAudio = createAbyssAudio();

  // --------------------- 0. 전용 UI 오버레이 (점프스케어 · CCTV · 소나) ---------------------
  const overlayRoot = document.createElement('div');
  overlayRoot.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;font-family:"Gowun Dodum",sans-serif;';
  document.body.appendChild(overlayRoot);

  // (A) 전체 화면 아날로그 호러 점프스케어 오버레이 (실제 sponge_horror_face.png)
  const scareDiv = document.createElement('div');
  scareDiv.style.cssText =
    'position:fixed;inset:0;display:none;align-items:center;justify-content:center;' +
    'background:radial-gradient(circle, rgba(8,14,12,0.88), #000);overflow:hidden;pointer-events:none;z-index:9500;';
  const scareImg = document.createElement('img');
  scareImg.src = 'assets/bikini-abyss/sponge_horror_face.png';
  scareImg.style.cssText = 'width:82vmin;height:82vmin;object-fit:contain;filter:contrast(1.35) brightness(1.05);';
  scareDiv.appendChild(scareImg);
  overlayRoot.appendChild(scareDiv);

  let scareShakeTimer = null;
  function triggerFullScare(ms = 620, soundType = 'shriek') {
    if (!ctx.scare) return;
    abyssAudio.play(soundType);
    scareDiv.style.display = 'flex';
    const endAt = performance.now() + ms;
    if (scareShakeTimer) clearInterval(scareShakeTimer);
    scareShakeTimer = setInterval(() => {
      const rem = endAt - performance.now();
      if (rem <= 0) {
        clearInterval(scareShakeTimer);
        scareShakeTimer = null;
        scareDiv.style.display = 'none';
        return;
      }
      const dx = (Math.random() - 0.5) * 48;
      const dy = (Math.random() - 0.5) * 48;
      const sc = 1.05 + Math.random() * 0.28;
      const rot = (Math.random() - 0.5) * 14;
      scareImg.style.transform = `translate(${dx}px, ${dy}px) scale(${sc}) rotate(${rot}deg)`;
      scareDiv.style.opacity = Math.random() < 0.2 ? '0.65' : '1';
    }, 35);
  }

  // (B) 추격전 심해 소나 HUD
  const sonarHud = document.createElement('div');
  sonarHud.style.cssText =
    'position:fixed;top:64px;left:50%;transform:translateX(-50%);display:none;' +
    'padding:8px 18px;border:1px solid #d44;background:rgba(24,4,6,0.84);color:#ff9c9c;' +
    'font-size:15px;font-weight:bold;letter-spacing:1px;border-radius:6px;z-index:9200;';
  overlayRoot.appendChild(sonarHud);

  // (C) FNAF 스타일 CCTV 감시 모니터 뷰어
  const cctvModal = document.createElement('div');
  cctvModal.style.cssText =
    'position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;' +
    'background:rgba(2,10,8,0.92);pointer-events:auto;z-index:9400;color:#b8f0d0;';
  const cctvBox = document.createElement('div');
  cctvBox.style.cssText =
    'width:min(90vw,680px);border:2px solid #5aa882;background:#04120e;padding:14px;border-radius:8px;' +
    'box-shadow:0 0 36px rgba(40,140,100,0.35);';
  const cctvHeader = document.createElement('div');
  cctvHeader.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:15px;';
  const cctvImg = document.createElement('img');
  cctvImg.style.cssText = 'width:100%;aspect-ratio:16/10;object-fit:cover;border:1px solid #356e54;display:block;';
  const cctvBtns = document.createElement('div');
  cctvBtns.style.cssText = 'display:flex;gap:8px;margin-top:10px;justify-content:center;flex-wrap:wrap;';
  cctvBox.append(cctvHeader, cctvImg, cctvBtns);
  cctvModal.appendChild(cctvBox);
  overlayRoot.appendChild(cctvModal);

  const camFeeds = [
    { id: 0, label: 'CAM 01 · 거리', img: 'assets/bikini-abyss/cctv_cam1.png', clue: 'CAM 01(거리) 벽 숫자: 9' },
    { id: 1, label: 'CAM 02 · 주방', img: 'assets/bikini-abyss/cctv_cam2.png', clue: 'CAM 02(주방) 벽 숫자: 7' },
    { id: 2, label: 'CAM 03 · 모아이 집', img: 'assets/bikini-abyss/cctv_cam3.png', clue: 'CAM 03(모아이 집) 벽 숫자: 3' },
  ];
  let cctvOpen = false;
  let cam3Scared = false;
  const visitedCams = new Set();

  function selectCam(idx) {
    const cam = camFeeds[idx];
    cctvImg.src = cam.img;
    cctvHeader.innerHTML = `<span>● LIVE CCTV — ${cam.label}</span><span style="opacity:.75;">ESC 또는 닫기 버튼으로 종료</span>`;
    abyssAudio.play('sonar');
    visitedCams.add(idx);
    recordClue(cam.label, cam.clue);
    if (visitedCams.size === 3) {
      s.cctvChecked = true;
      recordClue('모아이 집 보안 번호', 'CAM 1·2·3 순서대로 조합 → 973');
    }
    if (idx === 2 && !cam3Scared) {
      cam3Scared = true;
      later(650, () => {
        if (cctvOpen) closeCctv();
        triggerFullScare(680, 'shriek');
        ctx.ui.toast('방금 CAM 03 렌즈 앞으로 무언가 얼굴을 들이밀었어요…!');
      });
    }
  }

  function openCctv() {
    if (document.pointerLockElement) document.exitPointerLock?.();
    cctvOpen = true;
    cctvModal.style.display = 'flex';
    selectCam(0);
  }

  function closeCctv() {
    cctvOpen = false;
    cctvModal.style.display = 'none';
  }

  camFeeds.forEach((c) => {
    const btn = document.createElement('button');
    btn.textContent = c.label;
    btn.style.cssText =
      'padding:8px 14px;background:#102b22;color:#cff5df;border:1px solid #4e9a78;border-radius:4px;cursor:pointer;font-family:inherit;';
    btn.onclick = () => selectCam(c.id);
    cctvBtns.appendChild(btn);
  });
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '모니터 끄기';
  closeBtn.style.cssText =
    'padding:8px 14px;background:#3a1618;color:#ffd2d2;border:1px solid #a44;border-radius:4px;cursor:pointer;font-family:inherit;';
  closeBtn.onclick = closeCctv;
  cctvBtns.appendChild(closeBtn);

  // --------------------- 1. 수집한 단서 수첩 (N키) ---------------------
  const clues = [];
  function recordClue(title, body) {
    if (clues.some((c) => c.title === title)) return;
    clues.push({ title, body });
  }
  const onKeyDown = (e) => {
    if (e.code === 'Escape' && cctvOpen) {
      closeCctv();
      return;
    }
    if (e.code === 'KeyN' && !e.repeat) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const text = clues.length
        ? '[수집한 단서 수첩]\n\n' + clues.map((c, i) => `${i + 1}. [${c.title}]\n   ${c.body}`).join('\n\n')
        : '[수집한 단서 수첩]\n\n아직 수집한 단서가 없어요.\n방 안의 메모, 시계, CCTV를 살펴보면 자동으로 기록돼요.';
      ctx.ui.note(text);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // --------------------- 2. 자동 저장 체크포인트 ---------------------
  let checkpoint = { x: -6.4, z: 5.2, yaw: 0, name: '파인애플 집' };
  function savePoint(x, z, name, yaw = camera.rotation.y) {
    checkpoint = { x, z, yaw, name };
    ctx.ui.toast(`자동 저장됨 — ${name}`);
  }

  // --------------------- 3. 어둑한 심해 비키니 시티 조명 & 재질 ---------------------
  scene.background = new THREE.Color('#02090A');
  scene.fog = new THREE.FogExp2(0x02090a, 0.21);

  const floorTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#132022';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0D1719';
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 30, 30);
      }
    }
  }, [12, 10]);

  const makePanelTex = (c1, c2) => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = c1;
    g.fillRect(0, 0, w, h);
    g.fillStyle = c2;
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);
    g.fillRect(0, h - 22, w, 22);
  }, [3, 1]);

  const woodMat = mat('#4E3724', { roughness: 0.85 });
  const darkMat = mat('#1C2426', { roughness: 0.8 });
  const metalMat = mat('#526062', { metalness: 0.65, roughness: 0.4 });
  const brassMat = mat('#9B7C38', { metalness: 0.75, roughness: 0.35 });

  scene.add(new THREE.HemisphereLight(0x28585e, 0x050b0c, 0.38));
  const torch = new THREE.SpotLight(0xc2ece4, 48, 22, Math.PI / 4.2, 0.65, 1.3);
  torch.position.set(0, -0.04, 0);
  torch.target.position.set(0, -0.05, -1);
  camera.add(torch);
  camera.add(torch.target);

  const lamps = [];
  function addLamp(x, z, color, baseInt, dist = 10) {
    const bulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.12, 10),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.set(x, H - 0.12, z);
    scene.add(bulb);
    const l = new THREE.PointLight(color, baseInt, dist, 1.5);
    l.position.set(x, H - 0.3, z);
    scene.add(l);
    lamps.push({ l, base: baseInt, flick: 0 });
    return l;
  }
  addLamp(-6.0, 4.0, 0x98b472, 2.5, 9);
  addLamp(0.0, 3.8, 0x4ca2a8, 2.2, 11);
  addLamp(0.0, -3.5, 0x448d94, 2.1, 11);
  addLamp(6.0, 4.0, 0xa89262, 2.5, 9);
  addLamp(-6.0, -4.0, 0x5d889a, 2.2, 9);
  addLamp(6.0, -4.0, 0x6ea88e, 2.4, 9);

  // --------------------- 4. 전체 구조 (5구역: 19m x 14m) ---------------------
  B.floor(X0, Z0, X1, Z1, mat('#1A282A', { map: floorTex, roughness: 0.92 }));
  B.floor(X0, Z0, X1, Z1, mat('#040D10', { roughness: 1.0 }), H, true);

  // 어둑한 심해 꽃구름 천장 실루엣
  const flowerTex = canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(40, 102, 104, 0.22)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.beginPath();
      g.arc(w / 2 + Math.cos(a) * 52, h / 2 + Math.sin(a) * 52, 42, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
    g.fill();
  });
  const flowerMat = new THREE.MeshBasicMaterial({ map: flowerTex, transparent: true, depthWrite: false });
  [[-1.1, 2.0], [1.2, -1.5], [-0.4, -5.2]].forEach(([fx, fz]) => {
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), flowerMat);
    fm.rotation.x = Math.PI / 2;
    fm.position.set(fx, H - 0.03, fz);
    scene.add(fm);
  });

  // 수중 기포 파티클 (raycast 비활성화로 클릭 방해 방지)
  const bubbleCount = 80;
  const bubblePos = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    bubblePos[i * 3] = (Math.random() - 0.5) * 18;
    bubblePos[i * 3 + 1] = Math.random() * H;
    bubblePos[i * 3 + 2] = (Math.random() - 0.5) * 13;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubblePoints = new THREE.Points(
    bubbleGeo,
    new THREE.PointsMaterial({ color: 0x76c2c6, size: 0.055, transparent: true, opacity: 0.38 })
  );
  bubblePoints.raycast = () => {};
  scene.add(bubblePoints);

  // 외벽 & 방 칸막이
  const wallStreet = mat('#132226', { map: makePanelTex('#112024', '#081214'), roughness: 0.92 });
  const wallPine = mat('#3B321C', { map: makePanelTex('#3D341C', '#241E0F'), roughness: 0.9 });
  const wallKrusty = mat('#36261B', { map: makePanelTex('#38281D', '#21160F'), roughness: 0.88 });
  const wallMoai = mat('#1C272D', { map: makePanelTex('#1D282E', '#10181C'), roughness: 0.92 });

  B.wall('x', Z1, X0, X1, wallStreet);
  B.wall('x', Z0, X0, X1, wallStreet);
  B.wall('z', X0, Z0, Z1, wallPine);
  B.wall('z', X1, Z0, Z1, wallKrusty);

  // 서쪽 칸막이 (파인애플 집 / 모아이 집)
  B.wall('x', 1, X0, -3, wallPine);
  B.wall('x', -1, X0, -3, wallMoai);
  B.wall('z', -3, 1, Z1, wallPine, [{ at: 4, w: 1.15, h: 2.25 }]);
  B.wall('z', -3, Z0, -1, wallMoai, [{ at: -4, w: 1.15, h: 2.25 }]);

  // 동쪽 칸막이 (집게리아 홀 / 집게리아 주방)
  B.wall('x', 1, 3, X1, wallKrusty);
  B.wall('x', -1, 3, X1, wallKrusty);
  B.wall('z', 3, 1, Z1, wallKrusty, [{ at: 4, w: 1.15, h: 2.25 }]);
  B.wall('z', 3, Z0, -1, wallKrusty, [{ at: -4, w: 1.15, h: 2.25 }]);

  // --------------------- 5. 실사풍 3D 렌더링 공포 스펀지 귀신 & 추격자 ---------------------
  const horrorFaceTex = loadTex('sponge_horror_face.png');
  const ghostFullTex = loadTex('sponge_ghost_full.png');

  function createSculptedHorrorSponge(scale = 1.0) {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // 블렌더 3D 렌더링 투명 PNG (비율 447x512 → 폭 1.66m, 높이 1.90m)
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 1.90),
      new THREE.MeshStandardMaterial({
        map: ghostFullTex,
        emissive: new THREE.Color('#3a0808'),
        emissiveMap: ghostFullTex,
        emissiveIntensity: 0.55,
        transparent: true,
        alphaTest: 0.18,
        roughness: 0.55,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    );
    mesh.position.y = 0.96;
    bodyPivot.add(mesh);

    // 붉은 눈빛이 어둠 속에서 번득이는 공포 조명
    const eyeGlow = new THREE.PointLight(0xff2820, 2.8, 5.8);
    eyeGlow.position.set(0, 1.38, 0.52);
    root.add(eyeGlow);

    root.traverse((o) => {
      o.raycast = () => {};
    });

    root.scale.setScalar(scale);
    root.userData = { bodyPivot, eyeGlow };
    return root;
  }

  function animateSponge(model, t, speed = 1) {
    const { bodyPivot } = model.userData;
    bodyPivot.rotation.z = Math.sin(t * 11 * speed) * 0.1;
    bodyPivot.position.x = Math.sin(t * 24 * speed) * 0.035;
    const pulse = 1 + Math.sin(t * 16 * speed) * 0.04;
    bodyPivot.scale.set(pulse, 1 / Math.sqrt(pulse), 1);
  }

  const ghost = createSculptedHorrorSponge(1.05);
  ghost.visible = false;
  scene.add(ghost);
  const ghostLight = ghost.userData.eyeGlow;

  let ghostMove = null;
  let blackout = 0;

  function startGhostMove(spec) {
    if (!ctx.scare) return;
    ghost.position.set(spec.from[0], 0, spec.from[1]);
    ghost.visible = true;
    ghostLight.intensity = 2.8;
    ghostMove = { ...spec, elapsed: 0 };
    abyssAudio.play(spec.mode === 'rush' ? 'shriek' : 'slam');
    if (spec.msg) ctx.ui.toast(spec.msg);
  }

  let ambushArmed = null;
  function armTurnAmbush(config) {
    if (!ctx.scare) return;
    const d = new THREE.Vector3();
    camera.getWorldDirection(d);
    ambushArmed = {
      ...config,
      initX: d.x,
      initZ: d.z,
      armedAt: performance.now(),
    };
  }

  // 최종 추격자 (동일한 고디테일 3D 스컬핑 스펀지!)
  const chaseGroup = createSculptedHorrorSponge(1.12);
  chaseGroup.visible = false;
  scene.add(chaseGroup);

  let escapeChase = false;
  let chaseCool = 0;
  let sonarTick = 0;

  // --------------------- 6. 방 연결 문 4개 ---------------------
  const doorPine = B.door({
    axis: 'z',
    at: 4,
    fixed: -3,
    h: 2.2,
    material: mat('#6B5A2C', { roughness: 0.78 }),
    opensTo: '-x',
    lock: { key: 'pineappleKey', lockedText: '파인애플 집 현관문이 잠겨 있어요.' },
    onOpen: () => {
      savePoint(-1.8, 4.0, '비키니 시티 거리');
      later(700, () => {
        startGhostMove({
          from: [1.8, 0.2],
          to: [-1.8, 0.2],
          dur: 1.5,
          mode: 'cross',
          msg: '저 앞 안개 사이로 누군가 스쳐 지나갔어요…',
        });
      });
    },
  });
  doorPine.hinge.name = 'doorPine';

  // 집게리아 정문: 수압 밸브 3개로 해제!
  const doorKrusty = B.door({
    axis: 'z',
    at: 4,
    fixed: 3,
    h: 2.2,
    material: mat('#5A3A24', { roughness: 0.75 }),
    opensTo: '+x',
    lock: {
      when: () => s.krustyDoor,
      lockedText: '심해 수압 잠금장치가 걸려 있어요. 거리의 수압 밸브 3개를 먼저 맞춰야 해요.',
    },
    onOpen: () => {
      savePoint(4.5, 4.0, '집게리아 홀');
    },
  });
  doorKrusty.hinge.name = 'doorKrusty';

  // 모아이 집 문: CCTV 3대에서 모은 비밀번호 973
  const doorMoai = B.door({
    axis: 'z',
    at: -4,
    fixed: -3,
    h: 2.2,
    material: mat('#2C3B44', { roughness: 0.82 }),
    opensTo: '-x',
    lock: { code: ['973', '999'], title: '모아이 집 보안 잠금장치' },
    onOpen: () => {
      s.moaiDoor = true;
      savePoint(-4.5, -4.0, '모아이 집');
    },
  });
  doorMoai.hinge.name = 'doorMoai';

  // 집게리아 주방 문: 모아이 집 초상화 퍼즐 보상 열쇠
  const doorKitchen = B.door({
    axis: 'z',
    at: -4,
    fixed: 3,
    h: 2.2,
    material: mat('#445450', { metalness: 0.55, roughness: 0.45 }),
    opensTo: '+x',
    lock: { key: 'kitchenKey', lockedText: '집게리아 주방 문이 잠겨 있어요.' },
    onOpen: () => {
      savePoint(4.5, -4.0, '집게리아 주방');
    },
  });
  doorKitchen.hinge.name = 'doorKitchen';

  // ====================== 1. 파인애플 집 (x -9.5~-3, z 1~7) ======================
  box(scene, 1.4, 0.45, 2.0, mat('#3A4C48'), -8.0, 0.225, 5.6);
  box(scene, 1.32, 0.14, 1.9, mat('#7A8652'), -8.0, 0.52, 5.6);
  ctx.collider(-8.75, -7.25, 4.55, 6.65);

  // 핑핑이 사료통 + 메모
  cylinder(scene, 0.18, 0.22, 0.12, mat('#6E3832'), -7.2, 0.06, 3.8, 16);
  const snailNote = paperMesh('핑핑이 메모', -6.8, 0.015, 3.8, 0.3, '#DDD6BC', 0.28, 0.2);
  snailNote.name = 'snailNote';
  scene.add(snailNote);
  B.readable(
    snailNote,
    '메모 읽기',
    '[핑핑이 밥 주는 시간]\n\n보물상자 비밀번호는\n벽에 걸린 황동 뱃고동 시계 시각에서\n정확히 1시간 전 시각(세 자리)이에요.\n\n(출근 시간 메모랑 헷갈리지 말 것!)',
    () => recordClue('핑핑이 메모', '보물상자 번호: 뱃고동 시계 시각에서 1시간 전 (세 자리)')
  );

  // 미끼 출근 메모 (8:30)
  box(scene, 1.2, 0.72, 0.65, woodMat, -6.0, 0.36, 2.0);
  ctx.collider(-6.62, -5.38, 1.65, 2.35);
  const decoyWork = paperMesh('출근 메모', -6.0, 0.726, 2.0, -0.2, '#D8D2BE', 0.24, 0.18);
  scene.add(decoyWork);
  B.readable(decoyWork, '출근 메모 읽기', '집게리아 출근 시간 : 오전 8시 30분\n지각하면 집게사장님이 화내요.');

  // 진짜 뱃고동 시계 (고해상도 foghorn_clock.png + 3D 쌍둥이 황동 나팔!)
  const foghornGroup = new THREE.Group();
  foghornGroup.position.set(-5.6, 1.85, 1.12);
  scene.add(foghornGroup);
  const foghornFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.76),
    new THREE.MeshStandardMaterial({ map: loadTex('foghorn_clock.png'), roughness: 0.6, metalness: 0.25 })
  );
  foghornFace.name = 'pineClock';
  foghornGroup.add(foghornFace);
  [-0.22, 0.22].forEach((hx, i) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 14, 1, true), brassMat);
    horn.position.set(hx, 0.38, 0.08);
    horn.rotation.z = i === 0 ? 0.55 : -0.55;
    horn.rotation.x = 0.25;
    foghornGroup.add(horn);
  });
  hitBox(foghornFace, 0.85, 0.85, 0.25);
  ctx.interact(foghornFace, {
    prompt: () => '뱃고동 시계 보기',
    use: () => {
      recordClue('황동 뱃고동 시계', '4시 15분에 멈춰 있음');
      ctx.ui.toast('쌍둥이 나팔이 달린 황동 뱃고동 시계가 4시 15분에 멈춰 있어요. (단서 수첩 기록됨)');
    },
  });

  // 구형 브라운관 TV (보물상자를 열면 저주받은 얼굴로 켜지며 전체 화면 점프스케어!)
  const tvGroup = new THREE.Group();
  tvGroup.position.set(-4.3, 0.45, 5.9);
  tvGroup.rotation.y = -Math.PI * 0.78;
  scene.add(tvGroup);
  box(tvGroup, 0.9, 0.68, 0.56, mat('#2C3434', { roughness: 0.7 }), 0, 0.34, 0);
  const tvScreenMat = new THREE.MeshBasicMaterial({ color: 0x0a1212 });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.48), tvScreenMat);
  tvScreen.position.set(0, 0.36, 0.286);
  tvGroup.add(tvScreen);
  ctx.collider(-4.85, -3.75, 5.4, 6.4);

  // 퍼즐 1: 보물상자 (315 → 파인애플 집 열쇠)
  const pineChest = B.cabinet({
    x: -7.8,
    z: 1.85,
    w: 0.72,
    h: 0.76,
    d: 0.52,
    face: '+z',
    shelves: [0.36],
    material: mat('#5A3D22', { roughness: 0.82 }),
    lock: { code: ['315', '999'], title: '보물상자 자물쇠' },
    prompt: '보물상자 열기',
    onOpen: () => {
      s.pineChest = true;
      if (ctx.scare) {
        tvScreenMat.color.set(0xffffff);
        tvScreenMat.map = horrorFaceTex;
        tvScreenMat.needsUpdate = true;
        later(260, () => {
          triggerFullScare(620, 'shriek');
          ctx.ui.toast('치직— 꺼져 있던 TV 화면에 기괴한 얼굴이 켜졌어요…!');
        });
      }
    },
  });
  pineChest.door.name = 'pineChestDoor';
  const pineKey = keyMesh('#D8B24A', 1.25);
  pineKey.name = 'pineappleKey';
  pineKey.position.set(0, 0.42, 0.12);
  pineChest.inside.add(pineKey);
  B.item(pineKey, { id: 'pineappleKey', name: '파인애플 집 열쇠', icon: '🔑', when: () => pineChest.isOpen });

  // ====================== 2. 어둑한 비키니 시티 거리 (x -3~3, z -7~7) ======================
  const valveNote = B.plate(
    canvasTexture(440, 280, (g, w, h) => {
      g.fillStyle = '#1E2C2E';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6C8A88';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#E0ECE8';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[집게리아 수압 잠금 해제표]', w / 2, 54);
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.fillStyle = '#E6CA70';
      g.fillText('밸브 A : 2바퀴', w / 2, 118);
      g.fillText('밸브 B : 1바퀴', w / 2, 166);
      g.fillText('밸브 C : 3바퀴', w / 2, 214);
      g.fillStyle = '#9AC0BC';
      g.font = "20px 'Gowun Dodum', sans-serif";
      g.fillText('(세 밸브를 맞추면 정문이 자동으로 열림)', w / 2, 254);
    }),
    1.15,
    0.72,
    2.92,
    1.62,
    2.2,
    '-x'
  );
  valveNote.name = 'valveNote';
  ctx.interact(valveNote, {
    prompt: () => '수압 점검표 보기',
    use: () => {
      recordClue('수압 점검표', '밸브 A: 2바퀴 · 밸브 B: 1바퀴 · 밸브 C: 3바퀴');
      ctx.ui.toast('집게리아 수압 밸브 눈금이 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // 퍼즐 3: 심해 수압 밸브 3개 (신규 기믹!)
  const valveTargets = [2, 1, 3];
  const valveVals = [0, 0, 0];
  const valveSpecs = [
    { name: 'valveA', label: 'A', x: -2.75, z: 1.8, face: '+x' },
    { name: 'valveB', label: 'B', x: 2.75, z: 5.8, face: '-x' },
    { name: 'valveC', label: 'C', x: -2.75, z: -1.6, face: '+x' },
  ];

  valveSpecs.forEach((vs, idx) => {
    const vg = new THREE.Group();
    vg.position.set(vs.x, 1.32, vs.z);
    vg.rotation.y = vs.face === '+x' ? Math.PI / 2 : -Math.PI / 2;
    scene.add(vg);

    cylinder(vg, 0.14, 0.16, 0.2, metalMat, 0, 0, 0, 12);
    const wheel = new THREE.Group();
    wheel.position.set(0, 0, 0.14);
    vg.add(wheel);
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.036, 10, 20),
      mat('#8C3028', { metalness: 0.55, roughness: 0.5 })
    );
    wheel.add(torus);
    box(wheel, 0.46, 0.045, 0.045, mat('#782822', { metalness: 0.5 }), 0, 0, 0, false);
    box(wheel, 0.045, 0.46, 0.045, mat('#782822', { metalness: 0.5 }), 0, 0, 0, false);

    const gaugeMat = new THREE.MeshBasicMaterial({ map: null });
    const updateGauge = () => {
      const val = valveVals[idx];
      gaugeMat.map = canvasTexture(220, 96, (g, w, h) => {
        g.fillStyle = val === valveTargets[idx] && s.krustyDoor ? '#1A3A2A' : '#162224';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#78A09E';
        g.lineWidth = 6;
        g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#E6F0EC';
        g.font = "bold 36px 'Gowun Dodum', sans-serif";
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`${vs.label} : ${val}바퀴`, w / 2, h / 2);
      });
      gaugeMat.needsUpdate = true;
    };
    updateGauge();
    const gaugePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), gaugeMat);
    gaugePlane.position.set(0, 0.38, 0.04);
    vg.add(gaugePlane);

    const hit = hitBox(vg, 0.65, 0.85, 0.42);
    hit.name = vs.name;
    ctx.interact(hit, {
      prompt: () => (s.krustyDoor ? null : `수압 밸브 ${vs.label} 돌리기`),
      use: () => {
        if (s.krustyDoor) return;
        valveVals[idx] = (valveVals[idx] + 1) % 4;
        wheel.rotation.z -= Math.PI / 2;
        updateGauge();
        sound.play('click');
        abyssAudio.play('sonar');
        ctx.ui.toast(`수압 밸브 ${vs.label} — ${valveVals[idx]}바퀴`);

        if (valveVals.every((v, i) => v === valveTargets[i])) {
          s.krustyDoor = true;
          updateGauge();
          abyssAudio.play('slam');
          sound.play('unlock');
          doorKrusty.open();
          ctx.ui.toast('치이이익—! 수압이 풀리며 집게리아 정문이 열렸어요!');
          later(550, () => {
            startGhostMove({
              from: [0.0, -5.8],
              to: [0.0, 2.2],
              dur: 0.95,
              mode: 'rush',
              msg: '정문 너머 어둠에서 무언가 달려와요!',
            });
          });
        }
      },
    });
  });

  // 북쪽 출구: 메롱시티행 심해 버스 정류장
  cylinder(scene, 0.05, 0.05, 2.5, metalMat, -1.2, 1.25, -6.3, 10);
  const busSign = B.plate(
    canvasTexture(360, 220, (g, w, h) => {
      g.fillStyle = '#14323A';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#78B0B8';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#E4F4F0';
      g.font = "bold 30px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('심해 버스 정류장', w / 2, 74);
      g.fillStyle = '#E6D068';
      g.font = "bold 40px 'Gowun Dodum', sans-serif";
      g.fillText('8번 · 메롱시티행', w / 2, 148);
    }),
    0.95,
    0.58,
    -1.2,
    2.1,
    -6.24,
    '+z'
  );
  busSign.name = 'busSign';

  const busTerminal = box(scene, 0.38, 1.35, 0.28, darkMat, 1.1, 0.675, -6.35);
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
      if (!s.burgerDone || !ctx.inv.has('busToken')) {
        sound.play('wrong');
        ctx.ui.toast('심해 버스 토큰이 필요해요. 집게리아 주방 비밀 금고를 먼저 열어 보세요.');
        return;
      }
      s.exit = true;
      escapeChase = false;
      abyssAudio.setChase(false);
      sonarHud.style.display = 'none';
      chaseGroup.visible = false;
      ctx.inv.remove('busToken');
      busLed.material.color.set('#38E080');
      sound.play('clear');
      ctx.ui.toast('뿌우우—! 어둠 속에서 8번 심해 버스의 전조등이 켜졌어요!');
      later(700, () => ctx.finish());
    },
  });

  // ====================== 3. 집게리아 홀 · FNAF 야간 경비실 (x 3~9.5, z 1~7) ======================
  box(scene, 0.9, 1.0, 2.2, woodMat, 6.0, 0.5, 4.2);
  ctx.collider(5.5, 6.5, 3.0, 5.4);

  // 퍼즐 4: FNAF 스타일 보안 CCTV 모니터 (클릭 시 3채널 실시간 전환!)
  const cctvDesk = new THREE.Group();
  cctvDesk.position.set(5.95, 1.24, 4.15);
  cctvDesk.rotation.y = -Math.PI / 2;
  scene.add(cctvDesk);
  box(cctvDesk, 0.72, 0.48, 0.36, darkMat, 0, 0, 0);
  const cctvMiniScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.36),
    new THREE.MeshBasicMaterial({ map: loadTex('cctv_cam1.png') })
  );
  cctvMiniScreen.position.set(0, 0.02, 0.186);
  cctvDesk.add(cctvMiniScreen);
  const cctvHit = hitBox(cctvDesk, 0.85, 0.65, 0.5);
  cctvHit.name = 'cctvMonitor';
  ctx.interact(cctvHit, {
    prompt: () => '보안 CCTV 모니터 보기',
    use: () => {
      openCctv();
    },
  });

  const guardNote = paperMesh('경비실 메모', 5.85, 1.01, 5.0, 0.15, '#D8D2BA', 0.28, 0.2);
  scene.add(guardNote);
  B.readable(
    guardNote,
    '경비실 메모 읽기',
    '[야간 경비 지침]\n\n1. CCTV 1·2·3번 화면에 흩어진 숫자를\n   순서대로 조합하면 모아이 집 문이 열려요.\n2. CAM 03에 무언가 가까이 붙어 있더라도\n   절대 당황하지 마세요.',
    () => recordClue('야간 경비 지침', 'CCTV 1·2·3 화면 속 숫자 조합 → 모아이 집 비밀번호')
  );

  [[8.1, 2.3], [8.1, 5.7]].forEach(([tx, tz]) => {
    cylinder(scene, 0.44, 0.44, 0.08, woodMat, tx, 0.72, tz, 14);
    cylinder(scene, 0.07, 0.12, 0.72, metalMat, tx, 0.36, tz, 10);
    ctx.collider(tx - 0.52, tx + 0.52, tz - 0.52, tz + 0.52);
  });

  // ====================== 4. 모아이 집 · 저주받은 화랑 (x -9.5~-3, z -7~-1) ======================
  const artCab = B.cabinet({
    x: -4.2,
    z: -6.58,
    w: 0.72,
    h: 1.5,
    d: 0.52,
    face: '+z',
    material: mat('#2C3B42', { roughness: 0.75 }),
    shelves: [0.8],
    lock: { when: () => false, lockedText: '벽의 저주받은 초상화 3점을 모두 똑바로 맞춰야 열려요.' },
    prompt: '화랑 진열장 열기',
  });
  artCab.door.name = 'artCabDoor';
  const kitchenKey = keyMesh('#D6A448', 1.2);
  kitchenKey.name = 'kitchenKey';
  kitchenKey.position.set(0, 0.84, 0.02);
  artCab.inside.add(kitchenKey);
  B.item(kitchenKey, { id: 'kitchenKey', name: '집게리아 주방 열쇠', icon: '🔑', when: () => artCab.isOpen });

  // 퍼즐 6: 저주받은 초상화 3점 회전 맞추기 (1:3회, 2:2회, 3:1회 → 모두 0도 정위치!)
  const portraitRots = [1, 2, 3];
  const portraitFiles = ['portrait_1.png', 'portrait_2.png', 'portrait_3.png'];

  portraitFiles.forEach((pf, idx) => {
    const px = -7.8 + idx * 1.6;
    const pz = -1.12;
    const pg = new THREE.Group();
    pg.position.set(px, 1.65, pz);
    pg.rotation.y = Math.PI;
    scene.add(pg);

    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.24),
      new THREE.MeshStandardMaterial({ map: loadTex(pf), roughness: 0.65 })
    );
    frame.rotation.z = -(portraitRots[idx] * Math.PI) / 2;
    pg.add(frame);

    const hit = hitBox(pg, 1.05, 1.32, 0.22);
    hit.name = 'portrait_' + (idx + 1);
    ctx.interact(hit, {
      prompt: () => (s.portraitsDone ? null : `초상화 ${idx + 1} 똑바로 돌리기`),
      use: () => {
        if (s.portraitsDone) return;
        portraitRots[idx] = (portraitRots[idx] + 1) % 4;
        frame.rotation.z = -(portraitRots[idx] * Math.PI) / 2;
        sound.play('click');
        ctx.ui.toast(`초상화 ${idx + 1}번을 시계방향으로 돌렸어요.`);

        if (portraitRots.every((r) => r === 0)) {
          s.portraitsDone = true;
          sound.play('unlock');
          abyssAudio.play('slam');
          artCab.open();
          ctx.ui.toast('초상화 세 점의 시선이 일제히 당신을 향해요… 뒤쪽 진열장이 열렸어요!');
          armTurnAmbush({
            dist: 1.85,
            msg: '뒤돌아본 순간 등 바로 뒤에 그것이 서 있어요!!',
            onTrigger: () => triggerFullScare(580, 'shriek'),
          });
        }
      },
    });
  });

  const galleryNote = B.plate(
    canvasTexture(420, 220, (g, w, h) => {
      g.fillStyle = '#D4CEC0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1C1E1E';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[모아이 화랑 안내]', w / 2, 62);
      g.fillText('벽의 초상화 3점을 모두 돌려', w / 2, 122);
      g.fillText('황금 삼각형이 위를 향하게 하라.', w / 2, 168);
    }),
    1.0,
    0.52,
    -9.42,
    1.62,
    -4.0,
    '+x'
  );
  ctx.interact(galleryNote, {
    prompt: () => '화랑 안내문 보기',
    use: () => {
      recordClue('모아이 화랑 안내', '초상화 3점의 황금 삼각형을 모두 위로 맞추기');
      ctx.ui.toast('초상화를 똑바로 세우라고 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  // ====================== 5. 집게리아 주방 · 게살버거 조리 퍼즐 (x 3~9.5, z -7~-1) ======================
  box(scene, 4.6, 0.92, 0.95, metalMat, 6.2, 0.46, -6.25);
  ctx.collider(3.85, 8.55, -6.78, -5.72);

  const recipePlate = B.plate(
    canvasTexture(460, 250, (g, w, h) => {
      g.fillStyle = '#261D14';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#9C7A3C';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#F0DCA6';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('★ 집게사장 게살버거 비법서 ★', w / 2, 54);
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.fillStyle = '#E8F2E4';
      g.fillText('1. 빵  →  2. 패티  →  3. 치즈', w / 2, 124);
      g.fillText('→  4. 피클  →  5. 양상추', w / 2, 174);
      g.fillStyle = '#B8A27A';
      g.font = "20px 'Gowun Dodum', sans-serif";
      g.fillText('(순서대로 조리하면 비밀 금고가 열림)', w / 2, 222);
    }),
    1.35,
    0.72,
    6.2,
    1.78,
    -6.92,
    '+z'
  );
  recipePlate.name = 'recipePlate';
  ctx.interact(recipePlate, {
    prompt: () => '게살버거 비법서 보기',
    use: () => {
      recordClue('게살버거 비법서', '순서: 빵 → 패티 → 치즈 → 피클 → 양상추');
      ctx.ui.toast('게살버거 조리 순서가 적혀 있어요. (단서 수첩 기록됨)');
    },
  });

  const secretSafe = B.cabinet({
    x: 9.0,
    z: -3.8,
    w: 0.72,
    h: 0.92,
    d: 0.62,
    face: '-x',
    material: mat('#24302E', { metalness: 0.65, roughness: 0.45 }),
    shelves: [0.46],
    lock: { when: () => false, lockedText: '게살버거를 비법서 순서대로 완성해야 열려요.' },
    prompt: '비밀 금고 열기',
  });
  secretSafe.door.name = 'secretSafeDoor';

  const busToken = new THREE.Group();
  busToken.position.set(0, 0.5, 0.02);
  busToken.name = 'busToken';
  cylinder(busToken, 0.075, 0.075, 0.018, mat('#E8C642', { metalness: 0.85, roughness: 0.25 }), 0, 0, 0, 18);
  hitBox(busToken, 0.26, 0.16, 0.26);
  secretSafe.inside.add(busToken);
  B.item(busToken, {
    id: 'busToken',
    name: '심해 버스 토큰',
    icon: '🪙',
    when: () => secretSafe.isOpen,
    onTake: () => {
      s.busToken = true;
      if (ctx.scare) {
        blackout = 0.85;
        later(420, () => {
          triggerFullScare(720, 'shriek');
          escapeChase = true;
          abyssAudio.setChase(true);
          chaseGroup.position.set(0.0, 0, 4.4);
          chaseGroup.visible = true;
          sonarHud.style.display = 'block';
          ctx.ui.toast('경보— 괴생물체가 쫓아와요! 북쪽 심해 버스 정류장까지 전력으로 뛰세요!');
        });
      }
    },
  });

  // 퍼즐 8: 3D 게살버거 조리대 (빵 → 패티 → 치즈 → 피클 → 양상추)
  const plateGroup = new THREE.Group();
  plateGroup.position.set(4.55, 0.93, -6.15);
  scene.add(plateGroup);
  cylinder(plateGroup, 0.24, 0.2, 0.03, mat('#D8DCE0', { roughness: 0.3 }), 0, 0.015, 0, 20);
  const stackedLayers = [];

  const recipeOrder = ['빵', '패티', '치즈', '피클', '양상추'];
  const ingSpecs = [
    { id: '치즈', color: '#E2B834', x: 5.35, h: 0.025, r: 0.14 },
    { id: '빵', color: '#C68C48', x: 5.95, h: 0.06, r: 0.15 },
    { id: '양상추', color: '#4E9A48', x: 6.55, h: 0.03, r: 0.15 },
    { id: '패티', color: '#5A301C', x: 7.15, h: 0.05, r: 0.145 },
    { id: '피클', color: '#386E34', x: 7.75, h: 0.025, r: 0.11 },
  ];
  let burgerStep = 0;

  function resetBurger() {
    burgerStep = 0;
    stackedLayers.forEach((m) => plateGroup.remove(m));
    stackedLayers.length = 0;
  }

  ingSpecs.forEach((ing) => {
    const g = new THREE.Group();
    g.position.set(ing.x, 0.96, -6.15);
    scene.add(g);
    cylinder(g, ing.r, ing.r, ing.h, mat(ing.color, { roughness: 0.72 }), 0, 0, 0, 16);
    const lab = labelPlane(ing.id, 0.34, 0.14, { bg: '#162022', color: '#E8F2EC', size: 64, weight: 'bold' });
    lab.position.set(0, 0.16, 0.18);
    g.add(lab);
    const hit = hitBox(g, 0.38, 0.34, 0.38);
    hit.name = 'ing_' + ing.id;

    ctx.interact(hit, {
      prompt: () => (s.burgerDone ? null : `${ing.id} 올리기`),
      use: () => {
        if (s.burgerDone) return;
        if (recipeOrder[burgerStep] === ing.id) {
          const layer = new THREE.Mesh(
            new THREE.CylinderGeometry(ing.r, ing.r, ing.h, 16),
            mat(ing.color, { roughness: 0.72 })
          );
          layer.position.y = 0.045 + burgerStep * 0.048;
          plateGroup.add(layer);
          stackedLayers.push(layer);
          burgerStep += 1;
          abyssAudio.play('sizzle');
          ctx.ui.toast(`지글지글— ${ing.id}을(를) 올렸어요! (${burgerStep}/5)`);

          if (burgerStep === recipeOrder.length) {
            const topBun = new THREE.Mesh(
              new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
              mat('#C68C48', { roughness: 0.72 })
            );
            topBun.position.y = 0.045 + burgerStep * 0.048;
            plateGroup.add(topBun);
            stackedLayers.push(topBun);

            s.burgerDone = true;
            busLed.material.color.set('#E0A020');
            sound.play('unlock');
            secretSafe.open();
            ctx.ui.toast('게살버거 완성! 주방 비밀 금고가 열리고 버스 호출기에 불이 들어왔어요!');
          }
        } else {
          resetBurger();
          sound.play('wrong');
          abyssAudio.play('slam');
          blackout = 0.45;
          ctx.ui.toast('순서가 틀렸어요! 그릴 불꽃이 튀며 재료가 초기화됐어요.');
        }
      },
    });
  });

  ctx.setGoal('심해 비키니 시티에서 탈출하세요. (N키: 수집한 단서 수첩)');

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

  let flickT = 3.8;
  const camDir = new THREE.Vector3();

  return {
    hint() {
      if (!s.pineChest) return '파인애플 집 핑핑이 메모와 황동 뱃고동 시계(4시 15분)를 보고 1시간 전 시각(315)을 보물상자에 입력해 보세요.';
      if (!s.krustyDoor) return '비키니 시티 거리 수압 점검표를 보고 A(2바퀴)·B(1바퀴)·C(3바퀴) 수압 밸브를 돌리면 집게리아 정문이 열려요.';
      if (!s.moaiDoor) return '집게리아 홀 보안 CCTV 모니터를 켜서 CAM 1·2·3 숫자를 모으면 모아이 집 비밀번호(973)를 알 수 있어요.';
      if (!s.portraitsDone) return '모아이 집 벽의 저주받은 초상화 3점을 눌러 황금 삼각형이 모두 위를 향하게 맞춰 보세요.';
      if (!s.burgerDone) return '집게리아 주방 조리대에서 비법서 순서(빵 → 패티 → 치즈 → 피클 → 양상추)대로 재료를 올려 보세요.';
      return '주방 비밀 금고에서 심해 버스 토큰을 챙긴 뒤, 괴생물체를 피해 북쪽 심해 버스 호출기로 뛰어가세요!';
    },
    update(dt) {
      nearSmooth += (nearFactor(dt) - nearSmooth) * Math.min(1, dt * 8);
      if (blackout > 0) blackout = Math.max(0, blackout - dt);
      if (chaseCool > 0) chaseCool = Math.max(0, chaseCool - dt);

      torch.intensity = (blackout > 0 ? 0 : 48) * nearSmooth;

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
        flickT = 3.6 + Math.random() * 5.0;
        const L = lamps[Math.floor(Math.random() * lamps.length)];
        L.flick = 0.45 + Math.random() * 0.45;
      }
      lamps.forEach((L) => {
        if (L.flick > 0) L.flick = Math.max(0, L.flick - dt);
        const drop = L.flick > 0 && Math.random() < 0.55 ? 0.1 : 1;
        L.l.intensity = blackout > 0 ? 0 : L.base * drop;
      });

      // 180도 뒤돌아보기 기습 감지
      if (ambushArmed && performance.now() - ambushArmed.armedAt > 350) {
        camera.getWorldDirection(camDir);
        const dot = camDir.x * ambushArmed.initX + camDir.z * ambushArmed.initZ;
        if (dot < -0.5) {
          const cfg = ambushArmed;
          ambushArmed = null;
          const len = Math.hypot(camDir.x, camDir.z) || 1;
          const fx = camDir.x / len;
          const fz = camDir.z / len;
          startGhostMove({
            from: [camera.position.x + fx * cfg.dist, camera.position.z + fz * cfg.dist],
            to: [camera.position.x + fx * 0.55, camera.position.z + fz * 0.55],
            dur: 0.46,
            mode: 'rush',
            msg: cfg.msg,
          });
          if (cfg.onTrigger) cfg.onTrigger();
        }
      }

      // 귀신 이동 애니메이션 (3D 팔·다리·고개 떨림 포함)
      if (ghostMove) {
        ghostMove.elapsed += dt;
        const p = Math.min(1, ghostMove.elapsed / ghostMove.dur);
        ghost.position.x = ghostMove.from[0] + (ghostMove.to[0] - ghostMove.from[0]) * p;
        ghost.position.z = ghostMove.from[1] + (ghostMove.to[1] - ghostMove.from[1]) * p;
        ghost.position.y = Math.abs(Math.sin(ghostMove.elapsed * 14)) * 0.06;
        ghost.lookAt(camera.position.x, 0, camera.position.z);
        animateSponge(ghost, ghostMove.elapsed, 1.4);
        if (p >= 1) {
          ghost.visible = false;
          ghostLight.intensity = 0;
          ghostMove = null;
        }
      }

      // 최종 소나 추격전
      if (escapeChase && !s.exit) {
        const dx = camera.position.x - chaseGroup.position.x;
        const dz = camera.position.z - chaseGroup.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        const speed = 2.05;
        chaseGroup.position.x += (dx / dist) * speed * dt;
        chaseGroup.position.z += (dz / dist) * speed * dt;
        const nowSec = performance.now() * 0.001;
        chaseGroup.position.y = Math.abs(Math.sin(nowSec * 12)) * 0.06;
        chaseGroup.lookAt(camera.position.x, 0, camera.position.z);
        animateSponge(chaseGroup, nowSec, 1.25);

        sonarHud.textContent = `⚠️ 심해 괴생물체 접근 중 — 거리: ${dist.toFixed(1)}m`;
        sonarTick -= dt;
        if (sonarTick <= 0) {
          sonarTick = Math.max(0.45, Math.min(1.6, dist * 0.22));
          abyssAudio.play('sonar');
        }

        if (dist < 1.15 && chaseCool <= 0) {
          chaseCool = 2.6;
          triggerFullScare(750, 'shriek');
          camera.position.set(checkpoint.x, 1.6, checkpoint.z);
          camera.rotation.y = checkpoint.yaw;
          chaseGroup.position.set(0.0, 0, 5.4);
          ctx.ui.toast(`심해의 괴생물체에게 붙잡혔어요! (${checkpoint.name} 체크포인트로 복귀)`);
        }
      }
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      if (scareShakeTimer) clearInterval(scareShakeTimer);
      timers.forEach(clearTimeout);
      abyssAudio.stop();
      overlayRoot.remove();
    },
  };
}
