// 심해 기지 7 (최상 · 공포)
// 수심 3,200m 연구 기지. 7번 표본을 들여온 뒤 연락이 끊겼어요. 점검하러 내려온 잠수정 조종사가 되어
// 기지 끝의 탈출정을 띄워야 해요. 그림은 assets/deep-station/ (GPT로 만든 가상의 그림)이고,
// 못 불러오면 코드로 그린 그림을 써요.
//
// 흐름: 배전반(전력 3칸) → 연구동 해치(해치 전력) · 통신실 해치(진짜 통신 담당 번호) →
//   표본병 뚜껑 색 ↔ 도감 번호 → 냉동고 → 카트리지 → O₂ 재생기 /
//   불 끄고 관측창 발광 박자 ↔ 도감 → 금고 → 점화 키 /
//   배관도대로 밸브 + 펌프 → 동쪽 통로 물 빼기 → 소나 BOX 방위·거리 → 크레인 인양 → 해치 손잡이 · 상승 절차 카드 →
//   탈출정 해치 → 점화 키 + 전력(탈출정 2칸 + 소나) → 「?」가 서쪽에 있을 때 발사.
// 함정: 숙소 인터폰의 「최은호」(흉내). 번호를 넣어 열면 큰 놀래키기 + 산소 −30%.
import { canvasTexture, mat, box, cylinder, hitBox, tween } from '../kit.js';
import { builder, keyMesh } from '../build.js';

let THREE;   // build()에서 ctx.THREE를 받아요

const ASSET = 'assets/deep-station/';
const H = 2.6;            // 모듈 천장 높이
const WT = 0.14;          // 벽 두께
const HATCH_W = 1.1, HATCH_H = 1.95;

// ---------- 지도 (x 동쪽, z 남쪽) ----------
const M = {
  dock: { name: '도킹실', x0: -18, x1: -12, z0: -3, z1: 3 },
  wcor: { name: '서쪽 통로', x0: -12, x1: -4, z0: -0.8, z1: 0.8 },
  hub: { name: '중앙 허브', x0: -4, x1: 4, z0: -4, z1: 4 },
  ecor: { name: '동쪽 통로', x0: 4, x1: 12, z0: -0.8, z1: 0.8 },
  pump: { name: '펌프실', x0: 12, x1: 17, z0: -3, z1: 3 },
  pool: { name: '문풀', x0: 17, x1: 24, z0: -3.5, z1: 3.5 },
  pod: { name: '탈출정', x0: 24, x1: 28, z0: -1.4, z1: 1.4 },
  lcor: { name: '연구동 통로', x0: -2.8, x1: -1.2, z0: 4, z1: 10 },
  lab: { name: '연구실', x0: -6.5, x1: -0.5, z0: 10, z1: 16 },
  cold: { name: '표본 보관실', x0: -10.5, x1: -6.5, z0: 10, z1: 15 },
  ccor: { name: '통신동 통로', x0: 1.2, x1: 2.8, z0: 4, z1: 10 },
  comms: { name: '통신실', x0: 0.5, x1: 6.5, z0: 10, z1: 15 },
  bunk: { name: '숙소', x0: 0.5, x1: 6.5, z0: 15, z1: 20 },
};
const CORRIDORS = ['wcor', 'ecor', 'lcor', 'ccor'];
const POOL = { x: 20.5, z: 0, r: 1.5 };
const inside = (m, p, pad = 0) => p.x >= m.x0 - pad && p.x <= m.x1 + pad && p.z >= m.z0 - pad && p.z <= m.z1 + pad;

// 바깥 발광 생물 신호: 나타나는 차례대로 깜빡이는 횟수 (도감 박자 → 번호 = 금고)
const GLOW = [
  { x: -6, y: 0.5, z: -13, n: 2, color: '#7FE8FF' },
  { x: 4.5, y: 2.6, z: -18, n: 4, color: '#B7FF9E' },
  { x: -1.5, y: 3.4, z: -10, n: 1, color: '#FF9EDB' },
  { x: 7.5, y: -0.6, z: -15, n: 3, color: '#9EB8FF' },
];

function build(ctx) {
  THREE = ctx.THREE;
  const { scene, camera } = ctx;
  const B = builder(ctx, { H, T: WT });
  const owned = [];            // dispose()에서 지울 텍스처
  const timers = [];
  const later = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  const s = {
    power: { light: false, doors: false, pump: false, sonar: false, crane: false, pod: false },
    tripped: true, everPowered: false, o2: 72, fainting: false, drained: false, water: 0.62,
    windowSeen: false, glowWatch: 0, poolSeen: false, poolLook: 0,
    stalker: { on: false, cool: 25, flick: 3, hidden: true },
    valves: { red: false, blue: true, yellow: false },   // 정답: 빨강 열기 · 파랑 닫기 · 노랑 열기
    hubFlood: 0, regen: false, keyIn: false, craneBusy: false, crateUp: false, crateOpen: false,
    launching: false, podCool: 0, bunkOpen: false,
  };
  const WEIGHT = { pod: 2 };   // 탈출정은 전력 2칸
  const powerCount = () => Object.entries(s.power).reduce((a, [k, on]) => a + (on ? WEIGHT[k] || 1 : 0), 0);
  const valvesOk = () => s.valves.red && !s.valves.blue && s.valves.yellow;
  // 정답 (도감 번호: 1 유리오징어 · 2 풍선장어 · 3 흑룡어 · 4 검은초롱아귀 · 5 초롱아귀 · 6 흡혈오징어)
  const CODE = {
    comms: '3920',      // 진짜 통신 담당 강도윤 (최은호 8814는 흉내)
    bunk: '8814',       // 함정
    freezer: '5421',    // 뚜껑 빨·파·노·초 → 초롱아귀 5 · 검은초롱아귀 4 · 풍선장어 2 · 유리오징어 1
    safe: '2145',       // 창밖 발광 2·4·1·3번 → 풍선장어 2 · 유리오징어 1 · 검은초롱아귀 4 · 초롱아귀 5
    crane: '12020',     // 소나 BOX: 방위 120 · 거리 20m
  };

  // ═════════ 그림 불러오기 ═════════
  const loader = new THREE.TextureLoader();
  // 반복 무늬 재질: 처음엔 코드 그림, 사진이 오면 바꿔 끼워요. 사진에서 울퉁불퉁한 면(normal)도 만들어요.
  function tiledSet(file, fallbackDraw, { color = '#ffffff', roughness = 0.75, metalness = 0.2, bump = 1.2 } = {}) {
    const fb = canvasTexture(256, 256, fallbackDraw); owned.push(fb);
    fb.wrapS = fb.wrapT = THREE.RepeatWrapping;
    const made = new Map();
    let base = null, nbase = null;
    const apply = (m, rx, ry) => {
      const t = base.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; owned.push(t);
      m.map = t;
      if (nbase) { const n = nbase.clone(); n.repeat.set(rx, ry); n.needsUpdate = true; owned.push(n); m.normalMap = n; m.normalScale.set(bump, bump); }
      m.needsUpdate = true;
    };
    loader.load(ASSET + file, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      base = t; owned.push(t);
      nbase = normalFromImage(t.image); if (nbase) owned.push(nbase);
      made.forEach((m, k) => { const [rx, ry] = k.split(',').map(Number); apply(m, rx, ry); });
    });
    return (rx = 1, ry = 1, side = THREE.FrontSide) => {
      rx = Math.max(0.2, Math.round(rx * 10) / 10); ry = Math.max(0.2, Math.round(ry * 10) / 10);
      const k = rx + ',' + ry + ',' + side;
      if (made.has(k)) return made.get(k);
      const t = fb.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; owned.push(t);
      const m = new THREE.MeshStandardMaterial({ map: t, color, roughness, metalness, side });
      made.set(k, m);
      if (base) apply(m, rx, ry);
      return m;
    };
  }
  // 사진의 밝기로 울퉁불퉁한 면을 만들어요 (손전등에 리벳·홈이 살아나요)
  function normalFromImage(img) {
    try {
      const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, N, N);
      const src = g.getImageData(0, 0, N, N), d = src.data, L = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
      const out = g.createImageData(N, N), o = out.data;
      const at = (x, y) => L[((y + N) % N) * N + ((x + N) % N)];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = (at(x + 1, y) - at(x - 1, y)) * 3.2, dy = (at(x, y + 1) - at(x, y - 1)) * 3.2;
        const len = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
        o[i] = (-dx / len * 0.5 + 0.5) * 255; o[i + 1] = (dy / len * 0.5 + 0.5) * 255; o[i + 2] = (1 / len * 0.5 + 0.5) * 255; o[i + 3] = 255;
      }
      g.putImageData(out, 0, 0);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    } catch (e) { return null; }
  }
  // 한 장짜리 사진 재질 (못 불러오면 코드 그림)
  function photoMat(file, fallbackDraw, w, h, opts = {}, Kind = THREE.MeshBasicMaterial) {
    const fb = canvasTexture(w, h, fallbackDraw); owned.push(fb);
    const m = new Kind({ map: fb, ...opts });
    if (file) loader.load(ASSET + file, (t) => { t.colorSpace = THREE.SRGBColorSpace; owned.push(t); m.map = t; m.needsUpdate = true; });
    return m;
  }
  // 기계 앞면 사진 (사진 밝기로 요철도 넣어요)
  function frontMat(file, { roughness = 0.6, metalness = 0.25, bump = 0.9, color = '#ffffff', fallback = '#4a5052', ...rest } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: fallback, roughness, metalness, ...rest });
    loader.load(ASSET + file, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t);
      m.map = t; m.color.set(color);
      const n = normalFromImage(t.image);
      if (n) { owned.push(n); m.normalMap = n; m.normalScale.set(bump, bump); }
      m.needsUpdate = true;
    });
    return m;
  }
  // 앞(+z)만 사진, 나머지 면은 side 재질인 상자
  function photoBox(parent, w, h, d, front, side, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  // 얼룩 (흰 바탕 사진을 곱하기로 겹쳐요: 흰 곳은 그대로, 얼룩만 어두워져요)
  const FACE = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
  const decalMats = {};
  function decal(file, x, y, z, face, w, h, rot = 0) {
    if (!decalMats[file]) {
      decalMats[file] = photoMat(file, (g, W, Hh) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); }, 8, 8, {
        blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false,
        toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
    }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), decalMats[file]);
    p.position.set(x, y, z); p.renderOrder = 1;
    if (face === 'up') p.rotation.x = -Math.PI / 2; else if (face === 'down') p.rotation.x = Math.PI / 2; else p.rotation.y = FACE[face];
    p.rotation.z = rot;
    scene.add(p);
    return p;
  }
  // 캔버스에 겹칠 사진 (한 번만 불러서 같이 써요)
  const imgs = {};
  function withImage(file, fn) {
    let e = imgs[file];
    if (!e) {
      e = imgs[file] = { img: new Image(), ok: false, q: [] };
      e.img.onload = () => { e.ok = true; e.q.splice(0).forEach((f) => f(e.img)); };
      e.img.src = ASSET + file;
    }
    if (e.ok) fn(e.img); else e.q.push(fn);
  }
  // 낡은 종이 위에 글씨 (종이 사진이 오면 다시 그려요)
  function paperTex(w, h, draw) {
    const t = canvasTexture(w, h, (g, W, Hh) => { g.fillStyle = '#d6cfb6'; g.fillRect(0, 0, W, Hh); draw(g, W, Hh); });
    owned.push(t);
    withImage('paper.jpg', (img) => { const g = t.image.getContext('2d'); g.drawImage(img, 0, 0, w, h); draw(g, w, h); t.needsUpdate = true; });
    return t;
  }
  // 새긴 금속 명판 (결·때·나사)
  function tagPlane(text, w, h, { bg = '#8d979a', fg = '#141618' } = {}) {
    const px = 160, W = Math.round(px * w / h);
    const tex = canvasTexture(W, px, (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.07})`; g.fillRect(0, rnd() * ch, cw, 1); }
      for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(50,30,10,${rnd() * 0.3})`; g.beginPath(); g.arc(rnd() * cw, rnd() * ch, 1 + rnd() * 5, 0, 7); g.fill(); }
      g.font = `${Math.round(ch * 0.5)}px 'Jua', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillText(text, cw / 2 + 1.5, ch / 2 + 2);
      g.fillStyle = fg; g.fillText(text, cw / 2, ch / 2);
      g.fillStyle = 'rgba(0,0,0,0.55)'; [[12, 12], [cw - 12, 12], [12, ch - 12], [cw - 12, ch - 12]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); });
    });
    owned.push(tex);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.3 }));
  }
  // 손글씨처럼: 줄마다 살짝 기울고 흔들려요
  function inkLines(g, lines, x, y, size, gap, color = '#1f2633', maxW = 9999) {
    g.fillStyle = color; g.font = size + "px 'Gowun Dodum', sans-serif"; g.textBaseline = 'alphabetic';
    const j = (k) => { const v = Math.sin(k * 127.1 + y * 0.37) * 43758.5453; return v - Math.floor(v) - 0.5; };   // 다시 그려도 같은 흔들림
    lines.forEach((l, i) => {
      g.save(); g.translate(x + j(i) * 4, y + i * gap); g.rotate(j(i + 50) * 0.03);
      g.fillText(l, 0, 0, maxW); g.restore();
    });
  }

  // ═════════ 재질 ═════════
  const wallMat = tiledSet('wall.jpg', (g, w, h) => {
    g.fillStyle = '#7E8C80'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4A5249'; g.lineWidth = 3;
    for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(i * w / 3, 0); g.lineTo(i * w / 3, h); g.moveTo(0, i * h / 3); g.lineTo(w, i * h / 3); g.stroke(); }
    g.fillStyle = '#8A5A34'; for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, rnd() * h, 2, 2 + rnd() * 8);
  }, { roughness: 0.7, metalness: 0.35, bump: 1.4 });
  const wallFor = (len, hh) => wallMat(len / 2.4, hh / 2.4);
  const floorMat = tiledSet('floor.jpg', (g, w, h) => {
    g.fillStyle = '#4E5556'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3A4041'; g.lineWidth = 6;
    for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32) { g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 12, y + 20); g.stroke(); }
  }, { roughness: 0.55, metalness: 0.55, bump: 2.0 });
  const flat = (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const ceilMat = tiledSet('ceiling.jpg', flat('#3B423D'), { color: '#9aa39e', roughness: 0.75, metalness: 0.3, bump: 1.6 });
  const tubeMat = tiledSet('wall-tube.jpg', flat('#59625C'), { roughness: 0.7, metalness: 0.3, bump: 1.5 });
  const steelDarkSet = tiledSet('steel-dark.jpg', flat('#2A2F33'), { roughness: 0.55, metalness: 0.4, bump: 0.8 });
  const steelSet = tiledSet('steel-bare.jpg', flat('#5B6266'), { roughness: 0.45, metalness: 0.45, bump: 0.6 });
  const yellowSet = tiledSet('yellow-paint.jpg', flat('#B8962A'), { roughness: 0.6, metalness: 0.2, bump: 0.8 });
  const sideSet = tiledSet('metal-side.jpg', flat('#6E7A7C'), { roughness: 0.6, metalness: 0.25, bump: 0.7 });
  const steel = steelSet(1, 1);
  const darkSteel = steelDarkSet(1, 1);
  const yellow = yellowSet(1, 1);
  const metalSide = sideSet(1, 1);
  const rubber = mat('#1C1E1F', { roughness: 0.95 });
  // 배관: 같은 사진에 색만 달리 (빨강·노랑·파랑·흰색)
  const pipeSets = ['#C4705F', '#D2C27A', '#8FA5BA', '#ffffff'].map((c) => tiledSet('pipe.jpg', flat('#8a8a84'), { color: c, roughness: 0.55, metalness: 0.3, bump: 0.9 }));
  const hazard = canvasTexture(256, 32, (g, w, h) => {
    g.fillStyle = '#C9A227'; g.fillRect(0, 0, w, h); g.fillStyle = '#151515';
    for (let x = -h; x < w + h; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h); g.fill(); }
  }); hazard.wrapS = THREE.RepeatWrapping; owned.push(hazard);
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.7, metalness: 0.2 });

  // ═════════ 빛 ═════════
  scene.background = new THREE.Color('#010203');
  scene.fog = new THREE.FogExp2('#02070A', 0.055);
  const hemi = new THREE.HemisphereLight(0x5a7380, 0x0b0d0e, 0.05);
  scene.add(hemi);
  // 손전등 (카메라에 붙여요)
  // 거리에 따라 덜 줄어들게(decay 1): 벽에 바짝 대도 하얗게 타지 않고, 멀리는 전과 비슷하게 보여요
  const TORCH = 9;
  const torch = new THREE.SpotLight(0xe8f0ff, TORCH, 16, 0.44, 0.6, 1);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.camera.near = 0.1; torch.shadow.camera.far = 16;
  torch.shadow.bias = -0.0008;
  torch.position.set(0.18, -0.2, 0.1);
  camera.add(torch);
  const torchTarget = new THREE.Object3D(); torchTarget.position.set(0, -0.12, -1); camera.add(torchTarget); torch.target = torchTarget;
  const torchFill = new THREE.PointLight(0xcfe0ff, 0.25, 3, 2); camera.add(torchFill);   // 손전등이 주변에 번지는 빛

  // 모듈 조명: 전기가 있으면 형광등, 없으면 붉은 비상등이 숨 쉬듯 깜빡여요
  const lamps = [];
  const stripMat = new THREE.MeshStandardMaterial({ color: '#dfe9ef', emissive: '#d8ecff', emissiveIntensity: 0 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#3a0a08', emissive: '#ff2a1a', emissiveIntensity: 0 });
  function lamp(x, z, { len = 1.3, along = 'x', power = 5.5, dist = 7, y = H - 0.04, bad = false } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    if (along === 'z') g.rotation.y = Math.PI / 2;
    box(g, len + 0.1, 0.06, 0.2, darkSteel, 0, 0, 0, false);
    box(g, len, 0.03, 0.12, stripMat, 0, -0.04, 0, false);
    box(g, 0.14, 0.05, 0.08, redMat, len / 2 + 0.16, -0.02, 0, false);
    const l = new THREE.PointLight(0xdcefff, 0, dist, 2);
    l.position.set(x, y - 0.35, z);
    scene.add(l);
    const L = { l, base: power, phase: rnd() * 6, cur: 0, bad };
    lamps.push(L);
    return L;
  }

  // ═════════ 지도 짓기 ═════════
  // 벽 (gaps: 해치 자리). 해치 자리는 둥근 해치 틀로 채워요.
  const hatches = [];
  let pumpMachine = null;
  const emergency = [];
  const hatchMat = frontMat('hatch-oval.jpg', { roughness: 0.55, metalness: 0.35, bump: 1.1, fallback: '#55605e' });
  function wallX(z, x0, x1, gaps = []) { B.wall('x', z, x0, x1, wallFor, gaps.map((at) => ({ at, w: HATCH_W, h: HATCH_H }))); }
  function wallZ(x, z0, z1, gaps = []) { B.wall('z', x, z0, z1, wallFor, gaps.map((at) => ({ at, w: HATCH_W, h: HATCH_H }))); }
  function floorCeil(m, ceil = true) {
    B.floor(m.x0, m.z0, m.x1, m.z1, floorMat((m.x1 - m.x0) / 1.6, (m.z1 - m.z0) / 1.6));
    if (ceil) B.floor(m.x0, m.z0, m.x1, m.z1, ceilMat((m.x1 - m.x0) / 2.4, (m.z1 - m.z0) / 2.4), H, true);
  }
  // 천장 대들보와 벽을 따라 도는 배관
  function ribsAndPipes(m, axis = 'x', step = 1.6) {
    const len = axis === 'x' ? m.x1 - m.x0 : m.z1 - m.z0;
    for (let a = (axis === 'x' ? m.x0 : m.z0) + step / 2; a < (axis === 'x' ? m.x1 : m.z1); a += step) {
      if (axis === 'x') box(scene, 0.16, 0.18, m.z1 - m.z0, darkSteel, a, H - 0.09, (m.z0 + m.z1) / 2, false);
      else box(scene, m.x1 - m.x0, 0.18, 0.16, darkSteel, (m.x0 + m.x1) / 2, H - 0.09, a, false);
    }
    [0, 1, 2].forEach((i) => {
      const set = pipeSets[(i + Math.round(len)) % pipeSets.length], r = 0.045 + i * 0.012, y = H - 0.32 - i * 0.13;
      if (axis === 'x') { pipe(m.x0, m.z0 + 0.2 + i * 0.12, m.x1, m.z0 + 0.2 + i * 0.12, y, r, set); }
      else { pipe(m.x0 + 0.2 + i * 0.12, m.z0, m.x0 + 0.2 + i * 0.12, m.z1, y, r, set); }
    });
    return len;
  }
  function pipe(x0, z0, x1, z1, y, r, set) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), set(0.5, len / 1.4));
    p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    p.rotation.z = Math.PI / 2;
    p.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    p.castShadow = false; p.receiveShadow = true;
    scene.add(p);
    for (let t = 0.6; t < len; t += 1.8) {   // 이음매 + 벽에 거는 고리
      const at = new THREE.Vector3(x0 + (x1 - x0) * t / len, y, z0 + (z1 - z0) * t / len);
      const k = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.06, 12), darkSteel);
      k.position.copy(at); k.rotation.copy(p.rotation);
      scene.add(k);
      const cl = new THREE.Mesh(new THREE.TorusGeometry(r * 1.25, 0.008, 5, 14), steel);
      cl.position.copy(at); cl.position.x += (x1 - x0) / len * 0.12; cl.position.z += (z1 - z0) / len * 0.12;
      cl.rotation.y = -Math.atan2(z1 - z0, x1 - x0) + Math.PI / 2;
      scene.add(cl);
    }
  }
  // 둥근 통로: 아치 천장 + 갈비뼈 테
  function tube(m, axis) {
    const len = axis === 'x' ? m.x1 - m.x0 : m.z1 - m.z0;
    const r = axis === 'x' ? (m.z1 - m.z0) / 2 : (m.x1 - m.x0) / 2;
    const cy = 1.72;
    const geo = new THREE.CylinderGeometry(r, r, len, 20, 1, true, 0, Math.PI);
    geo.rotateZ(Math.PI / 2);
    if (axis === 'z') geo.rotateY(Math.PI / 2);
    const arch = new THREE.Mesh(geo, tubeMat(len / 2.4, 1, THREE.DoubleSide));
    arch.position.set((m.x0 + m.x1) / 2, cy, (m.z0 + m.z1) / 2);
    arch.receiveShadow = true;
    scene.add(arch);
    B.floor(m.x0, m.z0, m.x1, m.z1, floorMat(axis === 'x' ? len / 1.6 : 1, axis === 'x' ? 1 : len / 1.6));
    if (axis === 'x') { wallX(m.z0, m.x0, m.x1); wallX(m.z1, m.x0, m.x1); }
    else { wallZ(m.x0, m.z0, m.z1); wallZ(m.x1, m.z0, m.z1); }
    for (let a = 0.6; a < len; a += 1.2) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.03, 0.05, 6, 18, Math.PI), darkSteel);
      const c = (axis === 'x' ? m.x0 : m.z0) + a;
      if (axis === 'x') { ring.rotation.y = Math.PI / 2; ring.position.set(c, cy, 0 + (m.z0 + m.z1) / 2); }
      else ring.position.set((m.x0 + m.x1) / 2, cy, c);
      scene.add(ring);
      [-1, 1].forEach((sd) => {
        if (axis === 'x') box(scene, 0.1, cy, 0.06, darkSteel, c, cy / 2, (m.z0 + m.z1) / 2 + sd * (r - 0.06), false);
        else box(scene, 0.06, cy, 0.1, darkSteel, (m.x0 + m.x1) / 2 + sd * (r - 0.06), cy / 2, c, false);
      });
    }
    // 통로 바닥 가운데 배수 홈
    if (axis === 'x') box(scene, len, 0.01, 0.22, rubber, (m.x0 + m.x1) / 2, 0.006, (m.z0 + m.z1) / 2, false);
    else box(scene, 0.22, 0.01, len, rubber, (m.x0 + m.x1) / 2, 0.006, (m.z0 + m.z1) / 2, false);
  }

  // 둥근 해치: 벽의 네모난 자리를 타원 구멍 틀로 채우고, 손잡이 바퀴 달린 문짝이 열려요
  function hatch({ axis, at, fixed, lock = null, title = '해치', startOpen = 1, label = null, prompt = '해치 열기', lockedText, onOpen, noWheel = false, name = null }) {
    const rx = 0.5, ry = 0.9, cy = 0.98;
    const shape = new THREE.Shape();
    shape.moveTo(-HATCH_W / 2, 0); shape.lineTo(HATCH_W / 2, 0); shape.lineTo(HATCH_W / 2, HATCH_H); shape.lineTo(-HATCH_W / 2, HATCH_H); shape.lineTo(-HATCH_W / 2, 0);
    const hole = new THREE.Path(); hole.absellipse(0, cy, rx, ry, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const fg = new THREE.ExtrudeGeometry(shape, { depth: WT + 0.04, bevelEnabled: false, curveSegments: 28 });
    fg.translate(0, 0, -(WT + 0.04) / 2);
    const frame = new THREE.Mesh(fg, wallFor(1, 2));
    const g = new THREE.Group(); scene.add(g);
    if (axis === 'x') g.position.set(at, 0, fixed); else { g.position.set(fixed, 0, at); g.rotation.y = Math.PI / 2; }
    g.add(frame);
    // 두꺼운 테두리 (양쪽)
    [-1, 1].forEach((sd) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), darkSteel);
      rim.scale.set(rx + 0.03, ry + 0.03, 1); rim.position.set(0, cy, sd * (WT / 2 + 0.03));
      g.add(rim);
      for (let i = 0; i < 12; i++) {   // 볼트
        const a = i / 12 * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), darkSteel);
        b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * (rx + 0.12), cy + Math.sin(a) * (ry + 0.1), sd * (WT / 2 + 0.03)); g.add(b);
      }
    });
    // 문짝
    const hinge = new THREE.Group(); hinge.position.set(-rx, 0, WT / 2 + 0.05); g.add(hinge);
    const leafShape = new THREE.Shape(); leafShape.absellipse(0, 0, rx + 0.05, ry + 0.05, 0, Math.PI * 2);
    const lg = new THREE.ExtrudeGeometry(leafShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 28 });
    {   // 앞뒤 면에 해치 사진을 타원 그대로 펴서 붙여요 (사진은 테 포함 0.565 × 0.965)
      const pos = lg.attributes.position, uv = lg.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 0.565) / 1.13, (pos.getY(i) + 0.965) / 1.93);
      uv.needsUpdate = true;
    }
    const leaf = new THREE.Mesh(lg, [hatchMat, darkSteel]); leaf.position.set(rx, cy, 0); leaf.castShadow = true; hinge.add(leaf);
    if (name) leaf.name = name;   // 점검에서 찾을 이름
    const wheelG = new THREE.Group(); wheelG.position.set(rx, cy, 0); hinge.add(wheelG);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 24), darkSteel); wheel.position.set(0, 0, 0.12); wheelG.add(wheel);
    for (let i = 0; i < 3; i++) { const sp = box(wheelG, 0.34, 0.025, 0.025, darkSteel, 0, 0, 0.12, false); sp.rotation.z = i * Math.PI / 3; }
    cylinder(hinge, 0.04, 0.04, 0.1, darkSteel, rx, cy, 0.09, 10).rotation.x = Math.PI / 2;
    if (noWheel) wheelG.visible = false;   // 손잡이 바퀴가 빠진 해치
    if (label) { const p = tagPlane(label, 0.36, 0.11, { bg: '#C9A227' }); p.position.set(rx, cy + 0.55, 0.115); hinge.add(p); }
    const half = HATCH_W / 2;
    const col = axis === 'x' ? ctx.collider(at - half, at + half, fixed - WT / 2, fixed + WT / 2) : ctx.collider(fixed - WT / 2, fixed + WT / 2, at - half, at + half);
    const d = { hinge, isOpen: false, open, group: g, wheel: wheelG };
    function open() {
      if (d.isOpen) return;
      d.isOpen = true; col.off = true;
      wheelG.visible = true;
      ctx.sound.play('door'); sfx.clank();
      // 바퀴를 돌려 잠금을 풀고 나서 열려요
      let t = 0;
      ctx.anim((dt) => { t += dt; wheelG.rotation.z = -Math.min(t, 0.6) * 5; if (t > 0.6) { hinge.rotation.y = Math.max(-1.75, hinge.rotation.y - dt * 1.1); } return hinge.rotation.y <= -1.75; });
      if (onOpen) onOpen();
    }
    ctx.interact(leaf, { prompt: () => d.isOpen ? null : prompt, use: () => B.tryUnlock(lock ? { ...lock, lockedText } : null, title, open) });
    if (startOpen) { d.isOpen = true; col.off = true; hinge.rotation.y = -1.75 * startOpen; }
    hatches.push(d);
    return d;
  }

  // ── 바깥 벽: 모듈마다 ──
  // 도킹실
  floorCeil(M.dock); ribsAndPipes(M.dock, 'x');
  wallX(M.dock.z0, M.dock.x0, M.dock.x1); wallX(M.dock.z1, M.dock.x0, M.dock.x1);
  wallZ(M.dock.x1, M.dock.z0, M.dock.z1, [0]);
  // 서쪽 벽: 둥근 창(z −1.0) + 도킹 해치(z +1.3, 잠수정이 떨어져 나가서 열 수 없어요)
  windowWall('z', M.dock.x0, M.dock.z0, M.dock.z1, [{ at: -1.0, w: 1.2, y0: 0.95, y1: 2.15 }]);
  porthole('z', M.dock.x0, -1.0, 1.55, 0.5, '+x');
  const dockSeal = hatch({ axis: 'z', at: 1.3, fixed: M.dock.x0 + 0.02, startOpen: 0, prompt: '도킹 해치 열기', lock: { when: () => false }, lockedText: '잠수정이 떨어져 나갔어요. 이 해치 너머는 바다예요.' });
  dockSeal.group.position.x += 0.0;
  hatch({ axis: 'z', at: 0, fixed: M.dock.x1, startOpen: 0.9 });
  lamp(-15, 0, { len: 1.6, power: 4.5 });

  // 서쪽 통로
  tube(M.wcor, 'x'); lamp(-8, 0, { len: 0.9, power: 2.6, dist: 6, y: 2.42, bad: true });

  // 허브 (북쪽 벽에 큰 관측창)
  floorCeil(M.hub); ribsAndPipes(M.hub, 'z', 2);
  windowWall('x', M.hub.z0, M.hub.x0, M.hub.x1, [{ at: 0, w: 4.6, y0: 0.75, y1: 2.25 }]);
  wallZ(M.hub.x0, M.hub.z0, M.hub.z1, [0]);
  wallZ(M.hub.x1, M.hub.z0, M.hub.z1, [0]);
  wallX(M.hub.z1, M.hub.x0, M.hub.x1, [-2, 2]);
  hatch({ axis: 'z', at: 0, fixed: M.hub.x0, startOpen: 0.9 });
  hatch({ axis: 'z', at: 0, fixed: M.hub.x1, startOpen: 0.9 });
  const labHatch = hatch({ name: 'labHatch', axis: 'x', at: -2, fixed: M.hub.z1, startOpen: 0, label: '연구동', lock: { when: () => s.power.doors }, lockedText: '꿈쩍도 안 해요. 해치에 전기가 안 들어와요.' });
  hatch({ axis: 'x', at: 2, fixed: M.hub.z1, startOpen: 0.9, label: '통신동' });
  lamp(-1.8, -1.2, { len: 1.6 }); lamp(1.8, 1.8, { len: 1.6, bad: true });
  // 모서리를 비스듬한 판으로 (둥근 모듈 느낌)
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const p = box(scene, 1.4, H, 0.12, wallFor(1.4, H), sx * 3.5, H / 2, sz * 3.5, false);
    p.rotation.y = sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4;
    ctx.collider(sx * 3.5 - 0.5, sx * 3.5 + 0.5, sz * 3.5 - 0.5, sz * 3.5 + 0.5);
  });

  // 동쪽 통로 (물이 차 있어요)
  tube(M.ecor, 'x'); lamp(8, 0, { len: 0.9, power: 2.6, dist: 6, y: 2.42 });
  // 펌프실
  floorCeil(M.pump); ribsAndPipes(M.pump, 'x');
  wallX(M.pump.z0, M.pump.x0, M.pump.x1); wallX(M.pump.z1, M.pump.x0, M.pump.x1);
  wallZ(M.pump.x0, M.pump.z0, M.pump.z1, [0]); wallZ(M.pump.x1, M.pump.z0, M.pump.z1, [0]);
  hatch({ axis: 'z', at: 0, fixed: M.pump.x0, startOpen: 0.9 });
  hatch({ axis: 'z', at: 0, fixed: M.pump.x1, startOpen: 0.9 });
  lamp(14.5, 0, { len: 1.4, power: 4 });
  // 펌프실 기계: 배수 펌프(오려 낸 사진) · 배관 벽 · 배전함
  const WIN = WT / 2 + 0.01;   // 벽 안쪽 면 바로 앞
  function cutStand(file, w, h, x, y, z, face, { roughness = 0.6, metalness = 0.3, emissive = null } = {}) {
    const m = new THREE.MeshStandardMaterial({ alphaTest: 0.45, roughness, metalness, side: THREE.DoubleSide, visible: false });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = 0; }
    loader.load(ASSET + file, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t); m.map = t; if (emissive) m.emissiveMap = t; m.visible = true; m.needsUpdate = true; });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y + h / 2, z); p.rotation.y = FACE[face]; scene.add(p);
    return p;
  }
  pumpMachine = cutStand('pump.webp', 1.75, 1.4, 14.5, 0, M.pump.z0 + 0.75, '+z', { roughness: 0.55, metalness: 0.4 });
  ctx.collider(13.6, 15.4, M.pump.z0, M.pump.z0 + 1.15);
  photoBox(scene, 2.8, 1.4, 0.14, frontMat('pipe-wall.jpg', { bump: 1.3 }), darkSteel, 14.5, 1.15, M.pump.z1 - WIN - 0.07).rotation.y = Math.PI;
  photoBox(scene, 0.42, 0.56, 0.16, frontMat('junction-box.jpg'), darkSteel, 12.75, 1.45, M.pump.z0 + WIN + 0.08);
  // 붉은 비상등 (벽에 달린 사진 등): 전기가 없으면 숨 쉬듯 켜져요
  [[M.pump.x1 - WIN, 1.7, 1.7, '-x'], [-13.2, 1.7, M.dock.z0 + WIN, '+z'], [M.hub.x1 - WIN, 1.7, -2.6, '-x'],
    [21.8, 1.9, M.pool.z0 + WIN, '+z'], [-4.8, 1.7, M.lab.z0 + WIN, '+z'], [4.6, 1.7, M.comms.z0 + WIN, '+z']].forEach(([x, y, z, f]) => {
    const p = cutStand('emergency-light.webp', 0.26, 0.36, x, y, z, f, { roughness: 0.5, metalness: 0.2, emissive: '#ff4a38' });
    p.position.add(new THREE.Vector3(Math.sin(FACE[f]) * 0.1, 0, Math.cos(FACE[f]) * 0.1));
    emergency.push(p.material);
  });
  // 문풀
  poolFloor(); B.floor(M.pool.x0, M.pool.z0, M.pool.x1, M.pool.z1, ceilMat(3, 3), H + 0.6, true);
  wallX(M.pool.z0, M.pool.x0, M.pool.x1); wallX(M.pool.z1, M.pool.x0, M.pool.x1);
  wallZ(M.pool.x1, M.pool.z0, M.pool.z1, [0]);
  // 문풀 천장은 더 높아요 (크레인)
  box(scene, M.pool.x1 - M.pool.x0, 0.6, WT, wallFor(7, 0.6), (M.pool.x0 + M.pool.x1) / 2, H + 0.3, M.pool.z0, false);
  box(scene, M.pool.x1 - M.pool.x0, 0.6, WT, wallFor(7, 0.6), (M.pool.x0 + M.pool.x1) / 2, H + 0.3, M.pool.z1, false);
  box(scene, WT, 0.6, M.pool.z1 - M.pool.z0, wallFor(7, 0.6), M.pool.x1, H + 0.3, 0, false);
  box(scene, WT, 0.6, M.pool.z1 - M.pool.z0, wallFor(7, 0.6), M.pool.x0, H + 0.3, 0, false);
  const podHatch = hatch({ name: 'podHatch', axis: 'z', at: 0, fixed: M.pool.x1, startOpen: 0, label: '탈출정', prompt: '탈출정 해치 열기', noWheel: true, lock: { key: 'handle' }, lockedText: '손잡이 바퀴가 빠져 있어요. 끼울 손잡이가 있어야 열 수 있어요.' });
  lamp(19.2, -2.2, { len: 1.4, power: 4, y: H + 0.55 }); lamp(22, 2.2, { len: 1.4, power: 4, y: H + 0.55 });
  // 탈출정
  floorCeil(M.pod, false);
  wallX(M.pod.z0, M.pod.x0, M.pod.x1); wallX(M.pod.z1, M.pod.x0, M.pod.x1); wallZ(M.pod.x1, M.pod.z0, M.pod.z1);
  {
    const geo = new THREE.CylinderGeometry(1.4, 1.4, 4, 24, 1, true, 0, Math.PI); geo.rotateZ(Math.PI / 2);
    const arch = new THREE.Mesh(geo, steelDarkSet(3, 2, THREE.DoubleSide)); arch.position.set(26, 1.4, 0); scene.add(arch);
    box(scene, WT, 0.3, 2.8, darkSteel, M.pod.x1, H + 0.14, 0, false);
  }
  lamp(26, 0, { len: 1.0, power: 2.2, y: 2.7 });

  // 연구동 통로 · 연구실 · 표본 보관실
  tube(M.lcor, 'z'); lamp(-2, 7, { len: 0.9, along: 'z', power: 2.6, dist: 6, y: 2.42 });
  floorCeil(M.lab); ribsAndPipes(M.lab, 'x');
  wallX(M.lab.z0, M.lab.x0, M.lab.x1, [-2]); wallX(M.lab.z1, M.lab.x0, M.lab.x1);
  wallZ(M.lab.x1, M.lab.z0, M.lab.z1); wallZ(M.lab.x0, M.lab.z0, M.lab.z1, [12.5]);
  hatch({ axis: 'x', at: -2, fixed: M.lab.z0, startOpen: 0.9 });
  hatch({ axis: 'z', at: 12.5, fixed: M.lab.x0, startOpen: 0.9, label: '표본실' });
  lamp(-3.5, 12, { len: 1.6 }); lamp(-3.5, 14.5, { len: 1.6 });
  floorCeil(M.cold); ribsAndPipes(M.cold, 'z', 1.5);
  wallX(M.cold.z0, M.cold.x0, M.cold.x1); wallX(M.cold.z1, M.cold.x0, M.cold.x1); wallZ(M.cold.x0, M.cold.z0, M.cold.z1);
  lamp(-8.5, 12.5, { len: 1.2, power: 3.2, bad: true });

  // 통신동 통로 · 통신실 · 숙소(잠김)
  tube(M.ccor, 'z'); lamp(2, 7, { len: 0.9, along: 'z', power: 2.6, dist: 6, y: 2.42 });
  floorCeil(M.comms); ribsAndPipes(M.comms, 'x');
  wallX(M.comms.z0, M.comms.x0, M.comms.x1, [2]); wallX(M.comms.z1, M.comms.x0, M.comms.x1, [3.5]);
  wallZ(M.comms.x0, M.comms.z0, M.comms.z1); wallZ(M.comms.x1, M.comms.z0, M.comms.z1);
  const commsHatch = hatch({ name: 'commsHatch', axis: 'x', at: 2, fixed: M.comms.z0, startOpen: 0, label: '통신실', title: '통신실 해치', prompt: '해치 번호 누르기', lock: { code: [CODE.comms], title: '통신실 해치 — 승무원 번호 4자리' } });
  const bunkHatch = hatch({ name: 'bunkHatch', axis: 'x', at: 3.5, fixed: M.comms.z1, startOpen: 0, label: '숙소', title: '숙소 해치', prompt: '해치 번호 누르기', lock: { code: [CODE.bunk], title: '숙소 해치 — 승무원 번호 4자리' }, onOpen: () => bunkTrap() });
  lamp(3.5, 12.5, { len: 1.6 });
  floorCeil(M.bunk); wallX(M.bunk.z1, M.bunk.x0, M.bunk.x1); wallZ(M.bunk.x0, M.bunk.z0, M.bunk.z1); wallZ(M.bunk.x1, M.bunk.z0, M.bunk.z1);
  // 숙소 이층 침대 두 개 (불이 없어요)
  [M.bunk.x0 + 0.55, M.bunk.x1 - 0.55].forEach((x) => {
    [0.42, 1.38].forEach((y) => { box(scene, 0.95, 0.06, 2.0, metalSide, x, y, 17.8); box(scene, 0.88, 0.12, 1.92, mat('#3e4a52', { roughness: 0.95 }), x, y + 0.09, 17.8); });
    [[-0.45, 16.82], [0.45, 16.82], [-0.45, 18.78], [0.45, 18.78]].forEach(([dx, z]) => box(scene, 0.04, 1.8, 0.04, steel, x + dx, 0.9, z, false));
    ctx.collider(x - 0.5, x + 0.5, 16.8, 18.8);
  });

  // ── 창이 있는 벽 (holes: { at, w, y0, y1 }) ──
  function windowWall(axis, fixed, from, to, holes) {
    let cur = from;
    const piece = (a, b, y0, y1) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const len = b - a, mid = (a + b) / 2;
      if (axis === 'x') box(scene, len, y1 - y0, WT, wallFor(len, y1 - y0), mid, (y0 + y1) / 2, fixed, false);
      else box(scene, WT, y1 - y0, len, wallFor(len, y1 - y0), fixed, (y0 + y1) / 2, mid, false);
    };
    holes.forEach((h) => {
      const a = h.at - h.w / 2, b = h.at + h.w / 2;
      piece(cur, a, 0, H); piece(a, b, 0, h.y0); piece(a, b, h.y1, H);
      cur = b;
    });
    piece(cur, to, 0, H);
    if (axis === 'x') ctx.collider(from, to, fixed - WT / 2, fixed + WT / 2); else ctx.collider(fixed - WT / 2, fixed + WT / 2, from, to);
  }

  // 작은 둥근 창 (도킹실)
  function porthole(axis, fixed, at, y, r, faceIn) {
    const g = new THREE.Group(); scene.add(g);
    if (axis === 'z') { g.position.set(fixed, y, at); g.rotation.y = faceIn === '+x' ? Math.PI / 2 : -Math.PI / 2; }
    const sq = new THREE.Shape(); sq.moveTo(-0.6, -0.6); sq.lineTo(0.6, -0.6); sq.lineTo(0.6, 0.6); sq.lineTo(-0.6, 0.6); sq.lineTo(-0.6, -0.6);
    const ho = new THREE.Path(); ho.absarc(0, 0, r, 0, Math.PI * 2, true); sq.holes.push(ho);
    const pg = new THREE.ExtrudeGeometry(sq, { depth: WT + 0.02, bevelEnabled: false, curveSegments: 32 }); pg.translate(0, 0, -(WT + 0.02) / 2);
    g.add(new THREE.Mesh(pg, wallFor(1.2, 1.2)));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.04, 0.07, 10, 40), steel); rim.position.z = WT / 2 + 0.03; g.add(rim);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), steel); b.position.set(Math.cos(a) * (r + 0.13), Math.sin(a) * (r + 0.13), WT / 2 + 0.05); g.add(b); }
    const glass = new THREE.Mesh(new THREE.CircleGeometry(r, 40), glassMat());
    glass.position.z = -0.01; g.add(glass);
    return g;
  }
  function glassMat() {
    const drops = canvasTexture(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * 3.5;
        g.fillStyle = `rgba(210,230,240,${0.12 + rnd() * 0.25})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        if (rnd() < 0.15) { g.fillStyle = 'rgba(210,230,240,0.08)'; g.fillRect(x - 0.6, y, 1.2, 20 + rnd() * 60); }
      }
    }); owned.push(drops);
    return new THREE.MeshStandardMaterial({ color: '#9fb6c0', map: drops, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.6, depthWrite: false });
  }

  // ═════════ 바깥 바다 ═════════
  // 허브 관측창: 창틀 + 유리 + 멀리 둥글게 두른 심해 사진
  {
    const W = 4.6, Hh = 1.5, cy = 1.5;
    const g = new THREE.Group(); g.position.set(0, cy, M.hub.z0); scene.add(g);
    const sq = new THREE.Shape(); sq.moveTo(-W / 2, -Hh / 2); sq.lineTo(W / 2, -Hh / 2); sq.lineTo(W / 2, Hh / 2); sq.lineTo(-W / 2, Hh / 2); sq.lineTo(-W / 2, -Hh / 2);
    const ho = new THREE.Path(); const r = 0.5, w2 = W / 2 - 0.12, h2 = Hh / 2 - 0.08;
    ho.moveTo(-w2 + r, -h2); ho.lineTo(w2 - r, -h2); ho.absarc(w2 - r, -h2 + r, r, -Math.PI / 2, 0); ho.lineTo(w2, h2 - r); ho.absarc(w2 - r, h2 - r, r, 0, Math.PI / 2);
    ho.lineTo(-w2 + r, h2); ho.absarc(-w2 + r, h2 - r, r, Math.PI / 2, Math.PI); ho.lineTo(-w2, -h2 + r); ho.absarc(-w2 + r, -h2 + r, r, Math.PI, Math.PI * 1.5);
    sq.holes.push(ho);
    const fg = new THREE.ExtrudeGeometry(sq, { depth: 0.3, bevelEnabled: false, curveSegments: 16 }); fg.translate(0, 0, -0.15);
    g.add(new THREE.Mesh(fg, steel));
    // 창살 두 줄 + 볼트
    [-0.78, 0.78].forEach((x) => box(g, 0.08, Hh - 0.1, 0.1, darkSteel, x, 0, 0.02, false));
    for (let i = 0; i < 22; i++) { const x = -W / 2 + 0.1 + i * (W - 0.2) / 21; [-1, 1].forEach((sy) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), steel); b.position.set(x, sy * (Hh / 2 - 0.035), 0.16); g.add(b); }); }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, Hh - 0.12), glassMat()); glass.position.z = -0.06; g.add(glass);
    // 창 아래 난간과 계기
    box(scene, 4.8, 0.08, 0.35, steel, 0, 0.72, M.hub.z0 + 0.25, false);
    ctx.collider(-2.4, 2.4, M.hub.z0, M.hub.z0 + 0.45);
  }
  // 멀리 둘러싼 심해 사진 (북쪽)
  const abyssMat = photoMat('abyss.jpg', (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#010305'); gr.addColorStop(0.6, '#03080c'); gr.addColorStop(1, '#0b1418');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, 512, 170, { side: THREE.BackSide, fog: false, color: '#b8c6cc' });
  {
    const geo = new THREE.CylinderGeometry(24, 24, 15, 48, 1, true, Math.PI - 1.25, 2.5);
    const pano = new THREE.Mesh(geo, abyssMat);
    pano.position.set(0, 1.2, M.hub.z0);
    // 안쪽에서 보면 좌우가 뒤집혀서 다시 뒤집어요
    pano.scale.x = -1;
    scene.add(pano);
  }
  // 바다눈: 창밖에 천천히 떨어지는 알갱이 (가까운 것이 움직여서 깊이감이 생겨요)
  const snowTex = canvasTexture(32, 32, (g, w, h) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(220,235,240,1)'); gr.addColorStop(1, 'rgba(220,235,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(snowTex);
  function snowField(n, x0, x1, y0, y1, z0, z1) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = x0 + rnd() * (x1 - x0); pos[i * 3 + 1] = y0 + rnd() * (y1 - y0); pos[i * 3 + 2] = z0 + rnd() * (z1 - z0); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.06, map: snowTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false, color: '#9fb4bd' }));
    p.raycast = () => {};   // 장식: 조준 광선이 1m 안의 알갱이에 걸려 멈추지 않게
    scene.add(p);
    return { p, pos, x0, x1, y0, y1, z0, z1 };
  }
  const snows = [snowField(420, -12, 12, -3, 6, -22, -4.4), snowField(120, -30, -18.3, -1, 4, -4, 3)];
  // 발광 생물 (불을 꺼야 보여요)
  const glowTex = canvasTexture(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(glowTex);
  const glows = GLOW.map((q) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: q.color, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    sp.position.set(q.x, q.y, q.z); sp.scale.setScalar(0.9);
    scene.add(sp);
    return { ...q, sp };
  });
  // 관측창에 붙는 것 (놀래키기 ①)
  const windowThing = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), photoMat('window-thing.jpg', (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }, 64, 64, { transparent: true, opacity: 0, fog: false, depthWrite: false }));
  windowThing.position.set(0.6, 1.5, M.hub.z0 - 0.12); windowThing.visible = false; windowThing.name = 'windowThing';
  scene.add(windowThing);
  // 도킹실 창밖: 떨어져 나간 잠수정이 멀어져요
  const subMat = photoMat('sub.jpg', (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9b45a'; g.fillRect(w * 0.4, h * 0.45, w * 0.2, h * 0.1); }, 64, 40, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), subMat);
  sub.position.set(-24, 1.4, -1.0); sub.rotation.y = Math.PI / 2; scene.add(sub);
  let subT = 0;

  // ═════════ 물 ═════════
  const waterNormal = canvasTexture(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) + Math.sin(y * 0.13 + x * 0.03) + Math.sin((x + y) * 0.05);
      const b = Math.cos(y * 0.1 + Math.sin(x * 0.06) * 2) + Math.cos(x * 0.12 - y * 0.04);
      const i = (y * w + x) * 4; d[i] = 128 + a * 28; d[i + 1] = 128 + b * 28; d[i + 2] = 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }); waterNormal.wrapS = waterNormal.wrapT = THREE.RepeatWrapping; waterNormal.colorSpace = THREE.NoColorSpace; owned.push(waterNormal);
  const waterMat = new THREE.MeshStandardMaterial({ color: '#06171b', roughness: 0.06, metalness: 0.4, normalMap: waterNormal, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity: 0.9 });
  // 동쪽 통로에 찬 물
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(M.ecor.x1 - M.ecor.x0 - 0.1, 1.58), waterMat);
  flood.rotation.x = -Math.PI / 2; flood.position.set((M.ecor.x0 + M.ecor.x1) / 2, s.water, 0); scene.add(flood);
  const floodWall = ctx.collider(4.2, 4.45, -0.8, 0.8);
  const floodSign = tagPlane('침수 구역', 0.5, 0.14, { bg: '#C9A227' }); floodSign.position.set(4.12, 1.35, -0.55); floodSign.rotation.y = -Math.PI / 2; scene.add(floodSign);
  // 밸브를 틀리게 두고 펌프를 돌리면 허브 바닥에 물이 넘쳐요
  const hubWater = new THREE.Mesh(new THREE.PlaneGeometry(M.hub.x1 - M.hub.x0 - 0.2, M.hub.z1 - M.hub.z0 - 0.2), waterMat.clone());
  hubWater.material.opacity = 0.7; hubWater.rotation.x = -Math.PI / 2; hubWater.position.set(0, 0.012, 0); hubWater.visible = false; scene.add(hubWater);
  {
    const hb = hitBox(scene, 0.15, 1.0, 1.5, 4.35, 0.5, 0);
    ctx.interact(hb, { prompt: () => s.drained ? null : '물 살펴보기', use: () => ctx.ui.toast('검은 물이 허리까지 차 있어요. 바닥이 안 보여요. 펌프를 돌려야 해요.') });
  }

  // ═════════ 문풀 ═════════
  function poolFloor() {
    const m = M.pool;
    const sh = new THREE.Shape();
    sh.moveTo(m.x0, -m.z0); sh.lineTo(m.x1, -m.z0); sh.lineTo(m.x1, -m.z1); sh.lineTo(m.x0, -m.z1); sh.lineTo(m.x0, -m.z0);
    const ho = new THREE.Path(); ho.absarc(POOL.x, -POOL.z, POOL.r, 0, Math.PI * 2, true); sh.holes.push(ho);
    const geo = new THREE.ShapeGeometry(sh, 48);
    const fm = floorMat(1 / 1.6, 1 / 1.6);
    const f = new THREE.Mesh(geo, fm); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
  }
  {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(POOL.r, POOL.r, 3.2, 40, 1, true), wallMat(4, 1.3, THREE.BackSide));
    shaft.material.color.set('#3b4a47');
    shaft.position.set(POOL.x, -1.6, POOL.z); scene.add(shaft);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(POOL.r + 0.05, 0.07, 8, 48), hazardMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(POOL.x, 0.03, POOL.z); scene.add(rim);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(POOL.r + 0.35, 0.03, 6, 48), steel);
    rail.rotation.x = Math.PI / 2; rail.position.set(POOL.x, 1.0, POOL.z); scene.add(rail);
    const rail2 = rail.clone(); rail2.position.y = 0.55; scene.add(rail2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cylinder(scene, 0.025, 0.025, 1.0, steel, POOL.x + Math.cos(a) * (POOL.r + 0.35), 0.5, POOL.z + Math.sin(a) * (POOL.r + 0.35), 8); }
    const R = POOL.r + 0.3;
    ctx.collider(POOL.x - R, POOL.x + R, POOL.z - R * 0.72, POOL.z + R * 0.72);
    ctx.collider(POOL.x - R * 0.72, POOL.x + R * 0.72, POOL.z - R, POOL.z + R);
  }
  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(POOL.r, 48), waterMat.clone());
  poolWater.material.opacity = 0.82; poolWater.material.color.set('#041013');
  poolWater.rotation.x = -Math.PI / 2; poolWater.position.set(POOL.x, -0.55, POOL.z); scene.add(poolWater);
  const underLight = new THREE.PointLight(0x2fb0b8, 2.2, 4.5, 2); underLight.position.set(POOL.x, -1.8, POOL.z); scene.add(underLight);
  // 수면 아래 얼굴 (놀래키기 ③)
  const roundMask = canvasTexture(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.5); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(roundMask);
  const poolFace = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), photoMat('pool-face.jpg', (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }, 32, 32, { transparent: true, opacity: 0, depthWrite: false, fog: false, alphaMap: roundMask }));
  poolFace.rotation.x = -Math.PI / 2; poolFace.rotation.z = Math.PI / 2; poolFace.position.set(POOL.x, -0.535, POOL.z + 0.1); poolFace.visible = false; poolFace.renderOrder = 3;
  scene.add(poolFace);
  // 크레인
  {
    [[18.2, -2.6], [18.2, 2.6], [22.8, -2.6], [22.8, 2.6]].forEach(([x, z]) => box(scene, 0.16, H + 0.5, 0.16, yellow, x, (H + 0.5) / 2, z));
    box(scene, 4.9, 0.22, 0.22, yellow, 20.5, H + 0.4, -2.6); box(scene, 4.9, 0.22, 0.22, yellow, 20.5, H + 0.4, 2.6);
    box(scene, 0.3, 0.26, 5.4, yellow, 20.5, H + 0.42, 0);
    [[18.2, -2.6], [18.2, 2.6], [22.8, -2.6], [22.8, 2.6]].forEach(([x, z]) => ctx.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12));
    // 크레인 조작반
    const panel = new THREE.Group(); panel.position.set(23.6, 0, -1.5); panel.rotation.y = -Math.PI / 2; scene.add(panel);
    // 받침대 위에 비스듬히 누운 조작판 (조이스틱 두 개 + 비상 정지)
    box(panel, 0.8, 0.72, 0.42, yellow, 0, 0.36, 0);
    const face = photoBox(panel, 1.0, 0.68, 0.14, frontMat('crane-panel.jpg'), yellow, 0, 0.98, 0.02);
    face.rotation.x = -0.55; face.name = 'cranePanel';
    const scr = tagPlane('크레인', 0.3, 0.085, { bg: '#C9A227' }); scr.position.set(0, 0.69, 0.212); panel.add(scr);
    ctx.collider(23.35, 23.9, -2.0, -1.0);   // 크레인 다리(22.8, -2.6) 뒤에 숨지 않게 가운데 쪽으로
    ctx.interact(panel, {
      prompt: () => s.crateUp || s.craneBusy ? null : '크레인 조작반',
      use: () => {
        if (!s.power.crane) { ctx.sound.play('click'); return ctx.ui.toast('조작반 화면이 꺼져 있어요. 크레인에 전기가 안 들어와요.'); }
        ctx.ui.keypad({ title: '크레인 — 방위 3자리 + 거리 2자리', length: 5, check: (c) => c === CODE.crane, onSuccess: runCrane });
      },
    });
  }
  // 트롤리(다리 위를 남북으로) + 줄 + 갈고리. 물속에 노란 방수 상자가 가라앉아 있어요
  const trolley = new THREE.Group(); trolley.position.set(POOL.x, H + 0.2, 0); scene.add(trolley);
  box(trolley, 0.5, 0.3, 0.5, darkSteel, 0, 0, 0);
  const cable = cylinder(trolley, 0.012, 0.012, 1, darkSteel, 0, 0, 0, 6); cable.castShadow = false;
  const hookG = new THREE.Group(); trolley.add(hookG);
  box(hookG, 0.12, 0.1, 0.07, yellow, 0, 0.05, 0);
  { const hk = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 16, Math.PI * 1.4), steel); hk.position.y = -0.06; hk.rotation.z = Math.PI * 0.8; hookG.add(hk); }
  let cableLen = 0;
  const setCable = (L) => { cableLen = L; cable.scale.y = L; cable.position.y = -0.15 - L / 2; hookG.position.y = -0.15 - L; };
  setCable(1.1);
  const crate = new THREE.Group(); crate.position.set(POOL.x, -2.3, 0); scene.add(crate);
  const caseMat = yellowSet(0.6, 0.4);
  box(crate, 0.7, 0.03, 0.48, caseMat, 0, 0.015, 0);
  [-1, 1].forEach((sd) => { box(crate, 0.7, 0.36, 0.03, caseMat, 0, 0.18, sd * 0.225); box(crate, 0.03, 0.36, 0.42, caseMat, sd * 0.335, 0.18, 0); });
  box(crate, 0.64, 0.01, 0.42, mat('#1a1a14', { roughness: 1 }), 0, 0.031, 0, false);
  const lid = new THREE.Group(); lid.position.set(0, 0.36, 0.24); crate.add(lid);   // 경첩은 안쪽(+z): 열린 뚜껑이 안을 가리지 않게
  box(lid, 0.72, 0.07, 0.5, caseMat, 0, 0.035, -0.25);
  [-0.22, 0.22].forEach((x) => box(crate, 0.06, 0.06, 0.03, darkSteel, x, 0.32, -0.245, false));
  const crateCol = ctx.collider(POOL.x - 0.38, POOL.x + 0.38, 2.49, 3.01); crateCol.off = true;
  const crateHit = hitBox(crate, 0.76, 0.46, 0.54, 0, 0.22, 0); crateHit.name = 'crate';
  ctx.interact(crate, { prompt: () => s.crateUp && !s.crateOpen ? '상자 열기' : null, use: () => {
    s.crateOpen = true; crateHit.visible = false;   // 연 뒤엔 안쪽 물건을 겨눌 수 있게
    ctx.sound.play('creak'); ctx.anim(tween(lid, 'rotation', 'x', 1.9, 3));
    handle.visible = true; card.visible = true;
  } });
  // 안: 해치 손잡이 바퀴 + 상승 절차 카드 (카드는 그 자리에서 읽어요)
  const handle = new THREE.Group(); handle.name = 'handle'; handle.position.set(-0.15, 0.07, 0); crate.add(handle);
  {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 24), darkSteel); w.rotation.x = Math.PI / 2; handle.add(w);
    for (let i = 0; i < 3; i++) { const sp = box(handle, 0.22, 0.014, 0.014, darkSteel, 0, 0, 0, false); sp.rotation.y = i * Math.PI / 3; }
    hitBox(handle, 0.26, 0.12, 0.26);
  }
  handle.visible = false;
  B.item(handle, { id: 'handle', name: '해치 손잡이', icon: '☸️', when: () => s.crateOpen });
  const ASCENT = '상승 절차 (탈출정)\n\n1. 점화 키를 꽂는다.\n2. 배전반: 탈출정(2칸) + 소나(1칸). 조명과 해치는 꺼야 한다.\n3. 탈출정 화면의 소나를 본다. 「?」는 기지 둘레를 천천히 돈다.\n4. 「?」가 기지 서쪽(방위 230~310)에 있을 때만 레버를 당긴다.\n   가까이 있을 때 띄우면 붙잡힌다.\n\n뒷면에 손글씨: 두드려도 멈추지 마.';
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.17), new THREE.MeshStandardMaterial({ roughness: 0.9, map: paperTex(400, 284, (g, W) => {
    g.fillStyle = '#1b2232'; g.font = "30px 'Jua', sans-serif"; g.textBaseline = 'alphabetic'; g.fillText('상승 절차', 24, 50);
    inkLines(g, ['1. 점화 키', '2. 탈출정 2칸 + 소나', '3. 「?」가 서쪽일 때만', '   레버!'], 24, 100, 26, 44, '#1f2633', W - 40);
  }) }));
  card.name = 'ascentCard'; card.rotation.x = -Math.PI / 2; card.rotation.z = 0.2; card.position.set(0.15, 0.05, 0); card.visible = false; crate.add(card);
  B.readable(card, '상승 절차 카드 읽기', ASCENT);
  function runCrane() {
    if (s.craneBusy || s.crateUp) return;
    s.craneBusy = true; sfx.pump();
    ctx.ui.toast('크레인이 움직여요. 줄이 물속으로 내려가요…');
    const TOP = H + 0.2 - 0.15;
    const DOWN = TOP - (-2.3 + 0.38), HANG = 0.95, LAND = TOP - 0.38;
    const hang = () => { crate.position.y = TOP - cableLen - 0.38; };
    let phase = 0, t = 0;
    ctx.anim((dt) => {
      if (!s.power.crane) return false;   // 전기가 끊기면 그 자리에 멈춰요
      t += dt;
      if (phase === 0) { setCable(Math.min(DOWN, cableLen + dt * 1.1)); if (cableLen >= DOWN) { phase = 1; t = 0; sfx.knock(2, 0.6); } }
      else if (phase === 1) {   // 물속에서 걸리는 동안 수면 아래 얼굴이 다시 떠요
        if (t > 0.5 && !s.craneFace) { s.craneFace = true; showPoolFace(); }
        if (t > 3.0) { phase = 2; ctx.sound.play('clank'); ctx.ui.toast('무언가 걸렸어요. 끌어올려요.'); }
      } else if (phase === 2) { setCable(Math.max(HANG, cableLen - dt * 0.8)); hang(); if (cableLen <= HANG) phase = 3; }
      else if (phase === 3) { trolley.position.z = Math.min(2.75, trolley.position.z + dt * 0.7); crate.position.z = trolley.position.z; if (trolley.position.z >= 2.75) phase = 4; }
      else if (phase === 4) { setCable(Math.min(LAND, cableLen + dt * 0.8)); hang(); if (cableLen >= LAND) { phase = 5; crate.position.y = 0; crateCol.off = false; ctx.sound.play('bang'); puddle(POOL.x, 2.75, 0.6); } }
      else if (phase === 5) { setCable(Math.max(1.1, cableLen - dt * 1.2)); if (cableLen <= 1.1) { s.craneBusy = false; s.crateUp = true; ctx.ui.toast('물을 뚝뚝 흘리는 노란 상자를 건졌어요.'); return true; } }
      return false;
    });
  }

  // ═════════ 배전반 (허브 서쪽 벽) ═════════
  const panelG = new THREE.Group(); panelG.position.set(M.hub.x0 + 0.08, 0, -1.95); panelG.rotation.y = Math.PI / 2; scene.add(panelG);
  photoBox(panelG, 1.5, 1.4, 0.16, frontMat('panel-front.jpg', { bump: 1.1 }), darkSteel, 0, 1.25, 0);
  // 가운데 스위치 판 (긁힌 철판) + 위쪽 전력 칸 표시등
  box(panelG, 1.46, 0.7, 0.012, steelDarkSet(1.2, 0.6), 0.02, 1.25, 0.086, false);
  box(panelG, 0.62, 0.15, 0.012, steelDarkSet(0.6, 0.15), -0.05, 1.72, 0.086, false);
  const capTag = tagPlane('전력', 0.13, 0.07); capTag.position.set(-0.27, 1.72, 0.094); panelG.add(capTag);
  const domeGeo = new THREE.SphereGeometry(0.03, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); domeGeo.rotateX(Math.PI / 2);
  const capLamps = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(domeGeo, new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: '#ffb020', emissiveIntensity: 0, roughness: 0.2 }));
    m.position.set(-0.08 + i * 0.1, 1.72, 0.093); panelG.add(m);
    cylinder(panelG, 0.04, 0.04, 0.012, steel, -0.08 + i * 0.1, 1.72, 0.093, 16).rotation.x = Math.PI / 2;
    return m;
  });
  const SW = [['light', '조명'], ['doors', '해치'], ['pump', '펌프'], ['sonar', '소나'], ['crane', '크레인'], ['pod', '탈출정 ×2']];
  const rubberRed = mat('#8E1F17', { roughness: 0.75 });
  const switches = SW.map(([key, name], i) => {
    const x = -0.62 + i * 0.2;
    const lab = tagPlane(name, 0.17, 0.065, key === 'pod' ? { bg: '#b8946a' } : {}); lab.position.set(x, 1.5, 0.094); panelG.add(lab);
    box(panelG, 0.09, 0.17, 0.025, darkSteel, x, 1.24, 0.1, false);
    cylinder(panelG, 0.028, 0.032, 0.03, steel, x, 1.24, 0.12, 14).rotation.x = Math.PI / 2;
    const arm = new THREE.Group(); arm.position.set(x, 1.24, 0.13); panelG.add(arm);
    cylinder(arm, 0.009, 0.013, 0.15, steel, 0, 0.075, 0, 10);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), rubberRed); tip.scale.set(1, 1.3, 1); tip.position.y = 0.155; arm.add(tip);
    arm.rotation.x = 0.7;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshStandardMaterial({ color: '#0d2a12', emissive: '#40ff60', emissiveIntensity: 0, roughness: 0.15 }));
    led.position.set(x, 1.03, 0.095); panelG.add(led);
    const hb = hitBox(panelG, 0.17, 0.42, 0.12, x, 1.24, 0.12); hb.name = 'sw-' + key;
    const short = name.split(' ')[0];
    ctx.interact(hb, { prompt: () => short + (s.power[key] ? ' 끄기' : ' 켜기'), use: () => flip(key) });
    return { key, arm, led };
  });
  // 차단기 (과부하면 내려가요)
  const breaker = new THREE.Group(); breaker.position.set(0.64, 1.12, 0.1); panelG.add(breaker);
  box(breaker, 0.12, 0.3, 0.05, darkSteel, 0, 0, 0, false);
  const bArm = new THREE.Group(); breaker.add(bArm);
  cylinder(bArm, 0.014, 0.014, 0.2, yellow, 0, 0.1, 0.04, 10);
  box(bArm, 0.09, 0.045, 0.045, rubber, 0, 0.2, 0.04, false);
  bArm.rotation.x = 2.2;
  const bLab = tagPlane('차단기', 0.16, 0.065, { bg: '#C9A227' }); bLab.position.set(0.64, 1.5, 0.094); panelG.add(bLab);
  const bHit = hitBox(panelG, 0.18, 0.46, 0.12, 0.64, 1.16, 0.12); bHit.name = 'breaker';
  ctx.interact(bHit, { prompt: () => s.tripped ? '차단기 올리기' : null, use: () => { s.tripped = false; s.everPowered = true; sfx.clank(); ctx.sound.play('click'); bArm.rotation.x = 0; ctx.ui.toast('차단기를 올렸어요. 전력은 세 곳까지 쓸 수 있어요.'); } });
  ctx.collider(M.hub.x0, M.hub.x0 + 0.25, -2.75, -1.15);
  function flip(key) {
    if (s.tripped) { ctx.sound.play('click'); return ctx.ui.toast('차단기가 내려가 있어요.'); }
    s.power[key] = !s.power[key];
    sfx.clank();
    if (powerCount() > 3) {   // 과부하: 다 꺼지고 차단기가 내려가요
      Object.keys(s.power).forEach((k) => { s.power[k] = false; });
      s.tripped = true; bArm.rotation.x = 2.2;
      ctx.sound.play('zap'); sfx.groan(0.9);
      ctx.ui.toast('펑! 과부하로 차단기가 내려갔어요.');
      flickerAll(1.2);
    }
    if (key === 'pump' && s.power.pump && !s.drained) { sfx.pump(); ctx.ui.toast('어디선가 펌프가 웅웅 돌기 시작했어요.'); }
    if (key === 'pod' && s.power.pod) { sfx.hum(); ctx.ui.toast('멀리서 탈출정 전원이 웅 하고 들어왔어요.'); }
  }

  // ═════════ 허브 소품 ═════════
  // 산소 재생기 (동쪽 벽): 카트리지를 끼우면 앞에 서 있는 동안 산소가 차요
  const regenTex = canvasTexture(256, 112, () => {}); owned.push(regenTex);
  function drawRegen() {
    const c = regenTex.image, g = c.getContext('2d');
    g.fillStyle = '#031208'; g.fillRect(0, 0, c.width, c.height);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!s.regen) { if (Math.floor(performance.now() / 600) % 2) { g.fillStyle = '#ff5a40'; g.font = "30px 'Jua', sans-serif"; g.fillText('카트리지 없음', 128, 56); } }
    else { g.fillStyle = '#6dff9a'; g.font = "28px 'Jua', sans-serif"; g.fillText('O₂ 재생 중', 128, 36); g.font = '30px monospace'; g.fillText(Math.ceil(s.o2) + '%', 128, 82); }
    regenTex.needsUpdate = true;
  }
  const REGEN = { x: M.hub.x1 - 0.7, z: -2.3 };
  {
    const g = new THREE.Group(); g.position.set(M.hub.x1 - 0.3, 0, -2.3); g.rotation.y = -Math.PI / 2; scene.add(g);
    photoBox(g, 1.1, 1.9, 0.5, frontMat('o2-front.jpg'), metalSide, 0, 0.95, 0).name = 'regen';
    // 사진 속 작은 초록 화면 자리 (재서 맞춘 값)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.1), new THREE.MeshBasicMaterial({ map: regenTex })); scr.position.set(0.29, 1.49, 0.252); g.add(scr);
    const lab = tagPlane('O₂ 재생기', 0.4, 0.1, { bg: '#2c6b50', fg: '#e8f5ee' }); lab.position.set(0, 1.97, 0.12); lab.rotation.x = -0.25; g.add(lab);
    // 벽으로 들어가는 굵은 호스 두 줄
    [-0.38, 0.38].forEach((x) => { const h = cylinder(g, 0.045, 0.045, 0.9, rubber, x, 2.05, -0.1, 10); h.rotation.x = Math.PI / 2.4; });
    ctx.collider(M.hub.x1 - 0.6, M.hub.x1, -2.9, -1.7);
    ctx.interact(g, {
      prompt: () => s.regen ? null : ctx.inv.has('cartridge') ? '카트리지 끼우기' : '산소 재생기 살펴보기',
      use: () => {
        if (ctx.inv.has('cartridge')) {
          ctx.inv.remove('cartridge'); s.regen = true; sfx.hiss(); ctx.sound.play('unlock');
          return ctx.ui.toast('카트리지를 끼웠어요. 재생기가 돌아요. 앞에 서 있으면 산소가 차요.');
        }
        ctx.ui.note('산소 재생기\n\n작은 화면에 빨간 글씨가 깜빡여요: 「카트리지 없음」\n\n옆에 붙은 쪽지:\n"예비 정화 카트리지는 표본실 냉동고에. 얼지 않게. — 윤"');
      },
    });
  }
  // 선원 신분증 게시판 (남쪽 벽 가운데): 여섯 장. 승선 인원은 다섯 명
  const crew = [
    { name: '윤서하', role: '해양생물', id: '7142', file: 'id-1.jpg' },
    { name: '강도윤', role: '통신', id: '3920', file: 'id-2.jpg' },
    { name: '박지후', role: '기관', id: '5086', file: 'id-3.jpg' },
    { name: '이수안', role: '잠수', id: '6631', file: 'id-4.jpg' },
    { name: '한민재', role: '대장', id: '2207', file: 'id-5.jpg' },
    { name: '최은호', role: '통신', id: '8814', file: 'id-2b.jpg', mimic: true },
  ];
  {
    const board = new THREE.Group(); board.position.set(0, 0, M.hub.z1 - 0.09); board.rotation.y = Math.PI; scene.add(board);
    photoBox(board, 1.9, 1.05, 0.04, frontMat('corkboard.jpg', { roughness: 0.95, metalness: 0, bump: 1.4 }), mat('#2a2219'), 0, 1.55, 0).name = 'badges';
    const t = tagPlane('승무원', 0.42, 0.1); t.position.set(0, 2.17, 0.03); board.add(t);
    crew.forEach((c, i) => {
      const card = badgeMesh(c);
      card.position.set(-0.6 + (i % 3) * 0.6, 1.8 - Math.floor(i / 3) * 0.5, 0.03);
      card.rotation.z = (rnd() - 0.5) * 0.09;
      board.add(card);
    });
    ctx.interact(board, { prompt: () => '신분증 살펴보기', use: () => ctx.ui.note('승무원 신분증 여섯 장\n\n윤서하 · 해양생물 · 7142\n강도윤 · 통신 · 3920\n박지후 · 기관 · 5086\n이수안 · 잠수 · 6631\n한민재 · 대장 · 2207\n최은호 · 통신 · 8814') });
  }
  // 신분증: 카드·사진·글씨를 한 장에 그리고, 긁힌 비닐 코팅 사진을 곱해서 겹쳐요
  function badgeMesh(c) {
    const g = new THREE.Group();
    const W = 256, Hh = 340;
    let photo = null, wear = null;
    const draw = (x) => {
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#E4E9EA'; x.fillRect(0, 0, W, Hh);
      x.fillStyle = '#1E3A5A'; x.fillRect(0, 0, W, 44);
      x.fillStyle = '#fff'; x.font = "bold 22px 'Jua', sans-serif"; x.fillText('심해 기지 7', 14, 30);
      if (photo) x.drawImage(photo, 48, 58, 160, 190);
      else {
        x.fillStyle = '#8D979C'; x.fillRect(48, 58, 160, 190); x.fillStyle = '#5E676B';
        x.beginPath(); x.arc(128, 138, 34, 0, Math.PI * 2); x.fill(); x.fillRect(80, 186, 96, 62);
      }
      x.fillStyle = '#111'; x.font = "26px 'Jua', sans-serif"; x.fillText(c.name, 18, 284);
      x.font = "20px 'Gowun Dodum', sans-serif"; x.fillText(c.role + ' · ' + c.id, 18, 318);
      if (wear) { x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.45; x.drawImage(wear, 0, 0, W, Hh); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    };
    const tex = canvasTexture(W, Hh, draw); owned.push(tex);
    const redo = () => { draw(tex.image.getContext('2d')); tex.needsUpdate = true; };
    if (c.file) withImage(c.file, (im) => { photo = im; redo(); });
    withImage('plastic-wear.jpg', (im) => { wear = im; redo(); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.53), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0 }));
    g.add(m);
    // 위쪽 집게
    box(g, 0.07, 0.04, 0.012, steel, 0, 0.27, 0.006, false);
    return g;
  }
  // 화면 모서리를 둥글게 (사진 속 화면 틀과 맞게)
  const screenMask = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    const r = 16; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
  }); screenMask.colorSpace = THREE.NoColorSpace; owned.push(screenMask);
  // 인터폰 (통신실): 잠긴 숙소에서 글이 와요
  const intercomTex = canvasTexture(512, 256, () => {}); owned.push(intercomTex);
  const icLines = ['…거기 누구 있어요?', '숙소에 갇혔어요', '열어 줘', '숨이 차요 제발', '내 번호 대면 열려요', '최은호예요', '열어 줘', '열어 줘', '왜 안 열어'];
  let icT = 0, icN = 0;
  {
    const g = new THREE.Group(); g.position.set(M.comms.x1 - 0.1, 0, 13.6); g.rotation.y = -Math.PI / 2; scene.add(g);
    photoBox(g, 0.72, 0.405, 0.08, frontMat('intercom.jpg'), darkSteel, 0, 1.5, 0);
    // 사진 속 검은 화면 자리(재서 맞춘 값)에 글자 화면을 겹쳐요 (+ 화면 유리 반사)
    const IC = { x: -0.097, y: 1.561, w: 0.4, h: 0.2 };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(IC.w, IC.h), new THREE.MeshBasicMaterial({ map: intercomTex, alphaMap: screenMask, transparent: true })); scr.position.set(IC.x, IC.y, 0.042); g.add(scr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(IC.w, IC.h), new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.25 })); gl.position.set(IC.x, IC.y, 0.044); g.add(gl);
    const lab = tagPlane('인터폰 · 숙소', 0.34, 0.075); lab.position.set(0, 1.77, 0.04); g.add(lab);
    ctx.interact(g, { prompt: () => '인터폰 보기', use: () => ctx.ui.note('숙소 인터폰\n\n잠긴 숙소에서 글자가 계속 와요.\n\n' + (icN ? icLines.slice(0, icN).map((l) => '> ' + l).join('\n') : '> …') ) });
  }
  function drawIntercom() {
    const c = intercomTex.image, g = c.getContext('2d');
    g.fillStyle = '#031008'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#5dff8c'; g.font = "28px 'Gowun Dodum', monospace";
    const shown = icLines.slice(Math.max(0, icN - 5), icN);
    shown.forEach((t, i) => g.fillText('> ' + t, 18, 46 + i * 44));
    if (Math.floor(performance.now() / 500) % 2) g.fillRect(18, 46 + shown.length * 44 - 22, 14, 26);
    intercomTex.needsUpdate = true;
  }
  // 소나 화면 (통신실)
  const sonarTex = canvasTexture(512, 512, () => {}); owned.push(sonarTex);
  {
    const g = new THREE.Group(); g.position.set(1.55, 0, M.comms.z1 - 0.45); g.rotation.y = Math.PI; scene.add(g);
    photoBox(g, 1.6, 0.85, 0.7, frontMat('console-front.jpg'), darkSteel, 0, 0.42, 0);
    const mon = new THREE.Group(); mon.position.set(0, 1.35, -0.1); mon.rotation.x = -0.12; g.add(mon);
    photoBox(mon, 0.86, 0.8, 0.1, frontMat('monitor.jpg'), darkSteel, 0, 0, 0);
    box(mon, 0.7, 0.5, 0.3, darkSteel, 0, 0, -0.2);   // 브라운관 뒤통수
    const SON = { x: 0, y: 0.055, s: 0.54 };   // 사진 속 브라운관 자리 (재서 맞춘 값)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(SON.s, SON.s), new THREE.MeshBasicMaterial({ map: sonarTex, alphaMap: screenMask, transparent: true })); scr.position.set(SON.x, SON.y, 0.052); mon.add(scr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(SON.s, SON.s), new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.06, metalness: 0.9, transparent: true, opacity: 0.22 })); gl.position.set(SON.x, SON.y, 0.054); mon.add(gl);
    ctx.collider(0.75, 2.35, M.comms.z1 - 0.8, M.comms.z1);
    ctx.interact(mon, { prompt: () => s.power.sonar ? '소나 보기' : '꺼진 화면', use: () => ctx.ui.note(s.power.sonar ? '소나\n\n가운데가 기지, 위가 북쪽(N)이에요. 고리 하나가 10m.\n바늘이 점을 지나가면 화면 아래에 방위와 거리가 떠요.\n\n초록 「BOX」: 움직이지 않아요.\n빨간 「?」: 기지 둘레를 천천히 돌면서 조금씩 가까워져요.' : '화면이 꺼져 있어요. 소나에 전기가 안 들어와요.') });
  }
  let sweep = 0;
  const thing = { a: 2.2, d: 0.92 }, sonarSeen = { box: 0, q: 0 };
  function drawSonar(dt) {
    const c = sonarTex.image, g = c.getContext('2d'), W = c.width, cx = W / 2;
    if (!s.power.sonar) { g.fillStyle = '#020403'; g.fillRect(0, 0, W, W); sonarTex.needsUpdate = true; return false; }
    const prev = sweep;
    sweep = (sweep + dt * 1.4) % (Math.PI * 2);
    g.fillStyle = 'rgba(2,14,8,0.22)'; g.fillRect(0, 0, W, W);
    g.strokeStyle = 'rgba(60,255,140,0.35)'; g.lineWidth = 1;
    [0.25, 0.5, 0.75, 1].forEach((r) => { g.beginPath(); g.arc(cx, cx, r * cx * 0.92, 0, Math.PI * 2); g.stroke(); });
    g.beginPath(); g.moveTo(cx, 10); g.lineTo(cx, W - 10); g.moveTo(10, cx); g.lineTo(W - 10, cx); g.stroke();
    g.strokeStyle = 'rgba(90,255,160,0.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx, cx); g.lineTo(cx + Math.sin(sweep) * cx * 0.92, cx - Math.cos(sweep) * cx * 0.92); g.stroke();
    const blip = (a, d, label, col) => {
      const diff = ((sweep - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (diff > 0.5) return;
      const x = cx + Math.sin(a) * d * cx * 0.92, y = cx - Math.cos(a) * d * cx * 0.92;
      g.fillStyle = col; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
      g.font = "20px monospace"; g.fillText(label, x + 10, y - 8);
    };
    // 방위 눈금 (30°마다) · 거리 고리 (10m마다)
    g.save(); g.fillStyle = 'rgba(110,255,170,0.8)'; g.font = '15px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 30) {
      const a = d * Math.PI / 180, r = cx * 0.92 - 16;
      g.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] || String(d).padStart(3, '0'), cx + Math.sin(a) * r, cx - Math.cos(a) * r);
    }
    [10, 20, 30].forEach((m, i) => g.fillText(m + 'm', cx + Math.sin(0.42) * (i + 1) * 0.25 * cx * 0.92, cx - Math.cos(0.42) * (i + 1) * 0.25 * cx * 0.92));
    g.restore();
    const BOX_A = 120 * Math.PI / 180, BOX_D = 0.5;
    blip(BOX_A, BOX_D, 'BOX', '#7dffb0');
    blip(4.4, 0.7, '', '#3aa86a'); blip(0.6, 0.83, '', '#3aa86a');
    blip(thing.a, thing.d, '?', '#ff6a5a');
    // 바늘이 지나간 점은 아래에 방위·거리가 잠깐 떠요
    const near = (a) => { const df = ((sweep - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return df < 0.12; };
    const now = performance.now();
    if (near(BOX_A)) sonarSeen.box = now;
    if (near(thing.a)) sonarSeen.q = now;
    // 동그라미 바깥 위쪽 두 귀퉁이에 (왼쪽 BOX, 오른쪽 ?)
    const deg = (a) => String(Math.round(((a * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0');
    const readout = (x, align, col, lines) => {
      g.fillStyle = '#020e08'; g.fillRect(align === 'left' ? 0 : W - 96, 0, 96, 72);
      g.fillStyle = col; g.font = '17px monospace'; g.textAlign = align; g.textBaseline = 'middle';
      lines.forEach((l, i) => g.fillText(l, x, 16 + i * 20));
    };
    if (now - sonarSeen.box < 3500) readout(8, 'left', '#7dffb0', ['BOX', '방위 120', '거리 20m']);
    if (now - sonarSeen.q < 3500) readout(W - 8, 'right', '#ff7a6a', ['?', '방위 ' + deg(thing.a), '거리 ' + Math.round(thing.d * 40) + 'm']);
    sonarTex.needsUpdate = true;
    return sweep < prev;
  }

  // ═════════ 각 방 소품 ═════════
  // 쪽지: 낡은 종이에 손글씨, 테이프로 붙였어요
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#d9d1ad', roughness: 0.6, transparent: true, opacity: 0.75 });
  function noteMesh(title, text, w = 0.36, h = 0.48) {
    const PX = 420, PH = Math.round(PX * h / w);
    const lines = text.split('\n').slice(0, 9);
    const tex = paperTex(PX, PH, (g, W) => {
      g.fillStyle = '#1b2232'; g.font = "32px 'Jua', sans-serif"; g.textBaseline = 'alphabetic'; g.fillText(title, 32, 72, W - 64);
      g.fillRect(32, 86, Math.min(W - 64, title.length * 30), 2);
      inkLines(g, lines, 32, 140, 25, 42, '#1f2633', W - 56);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }));
    p.receiveShadow = true;
    [-1, 1].forEach((sd) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.09, w * 0.3), 0.028), tapeMat); t.position.set(sd * (w / 2 - 0.025), h / 2 - 0.012, 0.002); t.rotation.z = -sd * 0.6; p.add(t); });
    B.readable(p, title + ' 보기', title + '\n\n' + text);
    return p;
  }
  function stub(x, y, z, face, title, text, w, h) {
    const p = noteMesh(title, text, w, h);
    p.position.set(x, y, z); p.rotation.y = FACE[face]; p.rotation.z = (rnd() - 0.5) * 0.07;
    scene.add(p);
    return p;
  }
  // 도킹실
  stub(-15, 1.55, M.dock.z0 + 0.08, '+z', '승선 명부', '승선 인원 5명\n윤서하 7142 해양생물\n강도윤 3920 통신\n박지후 5086 기관\n이수안 6631 잠수\n한민재 2207 대장');
  stub(-16.4, 1.55, M.dock.z1 - 0.08, '-z', '배관도', '동쪽 통로 배수\n(밸브는 통신실 벽)\n빨강 — 열기\n파랑 — 닫기\n노랑 — 열기\n펌프 전기는 허브 배전반.\n틀리면 물이 거꾸로\n허브로 넘친다!');
  for (let i = 0; i < 3; i++) {   // 사물함 (사진 문짝)
    const x = -13.3 - i * 0.74;
    const g = new THREE.Group(); g.position.set(x, 0, M.dock.z1 - 0.3); g.rotation.y = Math.PI; scene.add(g);
    photoBox(g, 0.72, 1.9, 0.45, frontMat('locker.jpg', { color: i === 1 ? '#c9d0d6' : '#ffffff', metalness: 0.3, roughness: 0.5 }), metalSide, 0, 0.95, 0);
  }
  ctx.collider(-15.15, -12.9, M.dock.z1 - 0.55, M.dock.z1);
  // 잠수복 (벽에 걸려 있어요): 오려 낸 사진 + 손전등 그림자
  const suitMat = new THREE.MeshStandardMaterial({ alphaTest: 0.45, roughness: 0.65, side: THREE.DoubleSide, visible: false });
  loader.load(ASSET + 'divesuit.webp', (t) => {
    t.colorSpace = THREE.SRGBColorSpace; owned.push(t);
    suitMat.map = t; suitMat.visible = true;
    const n = normalFromImage(t.image); if (n) { owned.push(n); suitMat.normalMap = n; suitMat.normalScale.set(0.8, 0.8); }
    suitMat.needsUpdate = true;
  });
  [[-17.3, 1], [-16.35, -1]].forEach(([x, flip]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.0), suitMat);
    p.position.set(x, 1.04, M.dock.z0 + 0.22); p.scale.x = flip; p.castShadow = true; p.receiveShadow = true;
    scene.add(p);
    box(scene, 0.03, 0.03, 0.18, steel, x, 2.06, M.dock.z0 + 0.15, false);   // 고리
    ctx.collider(x - 0.32, x + 0.32, M.dock.z0, M.dock.z0 + 0.45);
  });
  // 산소통 (쓰면 산소 +35)
  const canMat = frontMat('o2-wrap.jpg', { roughness: 0.4, metalness: 0.3, fallback: '#2E7A4E', bump: 0.6 });
  const canTop = mat('#24553a', { roughness: 0.45, metalness: 0.3 });
  function o2Can(x, z, y = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const body = cylinder(g, 0.09, 0.09, 0.5, [canMat, canTop, canTop], 0, 0.25, 0, 24); body.rotation.y = Math.PI + rnd() * 0.8 - 0.4;
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), canTop); sh.position.y = 0.5; sh.castShadow = true; g.add(sh);
    cylinder(g, 0.025, 0.03, 0.08, steel, 0, 0.61, 0, 12);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 16), darkSteel); wheel.rotation.x = Math.PI / 2; wheel.position.y = 0.66; g.add(wheel);
    hitBox(g, 0.3, 0.7, 0.3, 0, 0.32, 0);
    let used = false;
    ctx.interact(g, { prompt: () => used ? null : '산소통 쓰기', use: () => { used = true; g.visible = false; s.o2 = Math.min(100, s.o2 + 35); sfx.hiss(); ctx.ui.toast('산소를 채웠어요. (+35%)'); } });
  }
  o2Can(-12.6, -2.6); o2Can(3.3, 3.2); o2Can(16.4, -2.5); o2Can(-1.0, 15.5);
  // 연구실
  // 심해 생물 도감 (연구실 남쪽 벽 포스터): 생물 사진 · 도감 번호 · 발광 박자
  const GUIDE = [
    { n: 1, name: '유리오징어', file: 'sp-3.webp', beat: 4, note: '몸이 투명, 몸통에 작은 빛 점' },
    { n: 2, name: '풍선장어', file: 'sp-4.webp', beat: 2, note: '몸만 한 입, 꼬리 끝 분홍 빛' },
    { n: 3, name: '흑룡어', file: 'sp-5.webp', beat: 5, note: '턱수염 끝 빛, 눈 밑 붉은 빛' },
    { n: 4, name: '검은초롱아귀', file: 'sp-2.webp', beat: 1, note: '머리 위 빛 미끼 두 개' },
    { n: 5, name: '초롱아귀', file: 'sp-1.webp', beat: 3, note: '머리 위 빛 미끼 한 개' },
    { n: 6, name: '흡혈오징어', file: 'sp-6.webp', beat: 6, note: '붉은 몸, 파란 눈, 팔 사이 막' },
  ];
  {
    const W = 1200, Hh = 820, pics = {};
    const draw = (g) => {
      g.fillStyle = '#1b2232'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.font = "46px 'Jua', sans-serif"; g.fillText('심해 생물 도감 — 기지 7 둘레', 40, 72);
      g.font = "25px 'Gowun Dodum', sans-serif"; g.fillText('발광 박자 = 신호 한 번에 깜빡이는 횟수', 40, 112);
      GUIDE.forEach((e, i) => {
        const x = 40 + (i % 3) * 380, y = 140 + Math.floor(i / 3) * 336;
        g.fillStyle = '#0b0d0e'; g.fillRect(x, y, 350, 205);
        if (pics[e.file]) { g.save(); g.beginPath(); g.rect(x, y, 350, 205); g.clip(); g.drawImage(pics[e.file], x + 30, y - 45, 295, 295); g.restore(); }
        g.fillStyle = '#1b2232'; g.font = "44px 'Jua', sans-serif"; g.fillText(String(e.n), x, y + 254);
        g.font = "31px 'Jua', sans-serif"; g.fillText(e.name, x + 40, y + 252);
        g.font = "25px 'Gowun Dodum', sans-serif"; g.fillText('발광 ' + '●'.repeat(e.beat) + '  (' + e.beat + ')', x, y + 290);
        g.font = "21px 'Gowun Dodum', sans-serif"; g.fillText(e.note, x, y + 320);
      });
    };
    const tex = paperTex(W, Hh, draw);
    GUIDE.forEach((e) => withImage(e.file, (img) => {
      pics[e.file] = img;
      withImage('paper.jpg', (pimg) => { const g = tex.image.getContext('2d'); g.drawImage(pimg, 0, 0, W, Hh); draw(g); tex.needsUpdate = true; });
    }));
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.89), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    poster.name = 'guide'; poster.position.set(-3.9, 1.55, M.lab.z1 - 0.08); poster.rotation.y = Math.PI; poster.receiveShadow = true; scene.add(poster);
    [[-0.62, 0.42], [0.62, 0.42], [-0.62, -0.42], [0.62, -0.42]].forEach(([x, y]) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.03), tapeMat); t.position.set(x, y, 0.002); t.rotation.z = x * y > 0 ? -0.6 : 0.6; poster.add(t); });
    B.readable(poster, '도감 보기', '심해 생물 도감 — 발광 박자 = 신호 한 번에 깜빡이는 횟수\n\n' + GUIDE.map((e) => e.n + '  ' + e.name + '  ·  박자 ' + e.beat + '  ·  ' + e.note).join('\n'));
  }
  stub(-0.6, 1.5, 12.5, '-x', '연구 일지', '7번 표본: 「흉내」\n사람 얼굴, 목소리,\n이름까지 따라 한다.\n표본병이 깨졌다.\n승무원은 다섯 명.\n컵은 여섯 개.\n금고 번호는 창밖이\n알려 준다. 불을 끄고.');
  {
    // 실험대: 위는 어질러진 책상 사진, 앞은 서랍 사진 (입구 쪽을 봐요)
    const desk = new THREE.Group(); desk.position.set(-3.5, 0, 13.2); desk.rotation.y = Math.PI; scene.add(desk);
    box(desk, 2.2, 0.05, 0.9, steel, 0, 0.875, 0);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 0.86), frontMat('desk-top.jpg', { roughness: 0.7, metalness: 0.05, bump: 0.6 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.902; top.receiveShadow = true; desk.add(top);
    photoBox(desk, 2.1, 0.85, 0.8, frontMat('desk-front.jpg'), metalSide, 0, 0.425, 0);
    ctx.collider(-4.65, -2.35, 12.7, 13.7);
  }
  // 금고 (남쪽 벽, 낮은 수납장 위): 창밖 발광 박자 → 도감 번호. 안에 점화 키
  let safeOpen = false;
  const safeApi = {}, freezerApi = {}, valveHandles = {};
  {
    const g = new THREE.Group(); g.position.set(-5.7, 0, M.lab.z1 - 0.34); g.rotation.y = Math.PI; scene.add(g);
    {   // 받침: 낮은 철제 수납장 (사진 가운데 띠를 잘라 앞면에)
      const cab = frontMat('cabinet-steel.jpg', { roughness: 0.6, metalness: 0.3 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.55), [darkSteel, darkSteel, darkSteel, darkSteel, cab, darkSteel]);
      const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.3 + uv.getY(i) * 0.42); uv.needsUpdate = true;
      m.position.y = 0.275; m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    const sg = new THREE.Group(); sg.position.set(0, 0.55, 0); g.add(sg);
    const S2 = 0.6, D3 = 0.5, t = 0.05;
    box(sg, S2, S2, t, darkSteel, 0, S2 / 2, -D3 / 2 + t / 2);
    box(sg, t, S2, D3, darkSteel, -S2 / 2 + t / 2, S2 / 2, 0); box(sg, t, S2, D3, darkSteel, S2 / 2 - t / 2, S2 / 2, 0);
    box(sg, S2, t, D3, darkSteel, 0, S2 - t / 2, 0); box(sg, S2, t, D3, darkSteel, 0, t / 2, 0);
    box(sg, S2 - 2 * t, S2 - 2 * t, 0.01, mat('#141618', { roughness: 0.9 }), 0, S2 / 2, -D3 / 2 + t + 0.006, false);
    const hingeS = new THREE.Group(); hingeS.position.set(-S2 / 2, 0, D3 / 2); sg.add(hingeS);
    photoBox(hingeS, S2, S2, 0.06, frontMat('safe.jpg', { metalness: 0.35 }), darkSteel, S2 / 2, S2 / 2, 0.03);
    const sticky = noteMesh('금고', '창밖 신호 → 도감 번호\n(불 꺼야 보임)', 0.13, 0.1);
    sticky.position.set(S2 * 0.78, S2 * 0.82, 0.062); sticky.rotation.z = 0.12; hingeS.add(sticky);
    const k = keyMesh('#C9A227', 1.3); k.position.set(-0.08, t + 0.01, 0); sg.add(k);
    hitBox(k, 0.2, 0.06, 0.1, 0.07, 0, 0);
    B.item(k, { id: 'ignition', name: '점화 키', icon: '🔑', when: () => safeOpen });
    const hb = hitBox(hingeS, S2, S2, 0.1, S2 / 2, S2 / 2, 0.05); hb.name = 'safeDoor'; k.name = 'ignition';
    ctx.interact(hb, { prompt: () => safeOpen ? null : '금고 번호 누르기', use: () => ctx.ui.keypad({ title: '연구실 금고 — 4자리', length: 4, check: (c) => c === CODE.safe, onSuccess: openSafe }) });
    ctx.collider(-6.1, -5.3, M.lab.z1 - 0.62, M.lab.z1);
    function openSafe() { if (safeOpen) return; safeOpen = true; ctx.sound.play('creak'); hb.visible = false; ctx.anim(tween(hingeS, 'rotation', 'y', -1.9, 2.2)); }
    g.userData.open = openSafe;
    safeApi.open = openSafe;
  }
  // 표본 보관실: 표본병 일곱 개 (7번은 깨져서 비어 있어요)
  //   유리는 얇게 비치고, 안의 누런 포르말린은 빛이 굴절돼 보여요 (투과 재질)
  const jarGlass = new THREE.MeshPhysicalMaterial({ color: '#e6f0ec', transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, side: THREE.DoubleSide });
  const liquid = new THREE.MeshPhysicalMaterial({ color: '#f6efc8', transmission: 1, thickness: 0.12, ior: 1.33, roughness: 0.02, metalness: 0, attenuationColor: new THREE.Color('#c4ad5a'), attenuationDistance: 1.1 });
  const sediment = mat('#2e2614', { roughness: 1 });
  const capCols = ['#C0392B', '#2E86C1', '#7a7a7a', '#D4AC0D', '#7a7a7a', '#27AE60', '#7a7a7a'];
  const lidMats = capCols.map((c) => frontMat('steel-bare.jpg', { color: c, fallback: c, metalness: 0.4, roughness: 0.45, bump: 0.5 }));
  // 뚜껑: 빨강 초롱아귀 · 파랑 검은초롱아귀 · 노랑 풍선장어 · 초록 유리오징어 (회색은 미끼)
  const specimenFiles = ['sp-1.webp', 'sp-2.webp', 'sp-3.webp', 'sp-4.webp', 'sp-2.webp', 'sp-3.webp', null];
  // 선반: 뒤판 + 판자 세 장 (병이 선반 위에 놓여요)
  const shelfMat = steelDarkSet(2, 0.4);
  box(scene, 0.04, 1.75, 3.6, shelfMat, M.cold.x0 + 0.09, 0.88, 12.5);
  [0.28, 0.98, 1.72].forEach((y) => box(scene, 0.52, 0.04, 3.6, shelfMat, M.cold.x0 + 0.34, y, 12.5));
  [10.7, 14.3].forEach((z) => box(scene, 0.52, 1.75, 0.04, shelfMat, M.cold.x0 + 0.34, 0.88, z));
  ctx.collider(M.cold.x0, M.cold.x0 + 0.6, 10.7, 14.3);
  for (let i = 0; i < 7; i++) {
    const y = i < 4 ? 1.0 : 0.3, z = 11.2 + (i % 4) * 0.85 + (i >= 4 ? 0.42 : 0);
    const g = new THREE.Group(); g.position.set(M.cold.x0 + 0.36, y, z); g.rotation.y = Math.PI / 2; scene.add(g);
    if (i < 6) {
      cylinder(g, 0.17, 0.17, 0.5, jarGlass, 0, 0.25, 0, 32).castShadow = false;
      cylinder(g, 0.158, 0.158, 0.42, liquid, 0, 0.23, 0, 32).castShadow = false;
      cylinder(g, 0.15, 0.15, 0.025, sediment, 0, 0.022, 0, 20);
      cylinder(g, 0.182, 0.182, 0.065, lidMats[i], 0, 0.53, 0, 32);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.008, 6, 32), darkSteel); ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; g.add(ring);
      const spMat = photoMat(specimenFiles[i], (x, w, h) => { x.fillStyle = '#c8b89a'; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.35, h * 0.16, 0, 0, Math.PI * 2); x.fill(); }, 64, 64,
        { alphaTest: 0.3, color: '#cfd2b0', side: THREE.DoubleSide, roughness: 0.6 }, THREE.MeshStandardMaterial);
      // 사진 두 장을 십자로: 옆에서 봐도 납작하지 않게
      [0, Math.PI / 2].forEach((ry, k) => {
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), spMat);
        sp.position.set(0, 0.24, 0); sp.rotation.y = ry + (rnd() - 0.5) * 0.4; if (k) sp.scale.x = 0.5;
        g.add(sp);
      });
    } else {   // 깨진 7번 병: 밑동만 남고 유리 조각, 선반에 마른 얼룩
      cylinder(g, 0.17, 0.17, 0.16, jarGlass, 0, 0.08, 0, 32).castShadow = false;
      for (let k = 0; k < 7; k++) { const sh = box(g, 0.04 + rnd() * 0.06, 0.004, 0.03 + rnd() * 0.04, jarGlass, (rnd() - 0.5) * 0.5, 0.004, (rnd() - 0.5) * 0.4, false); sh.rotation.y = rnd() * 3; }
    }
    const lt = paperTex(128, 96, (x, w, h) => { x.fillStyle = '#1f2633'; x.font = "bold 56px 'Gowun Dodum', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), w / 2, h / 2 + 4); });
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.068), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.9 }));
    tag.position.set(0, i < 6 ? 0.12 : 0.07, 0.173); tag.rotation.z = (rnd() - 0.5) * 0.15; g.add(tag);
  }
  // 표본 냉동고 (남쪽 벽): 번호를 맞추면 문이 열리고, 산소 정화 카트리지와 쪽지
  let freezerOpen = false;
  {
    const fx = M.cold.x1 - 0.9, fz = M.cold.z1 - 0.4;
    const g = new THREE.Group(); g.position.set(fx, 0, fz); g.rotation.y = Math.PI; scene.add(g);
    const W2 = 1.2, H2 = 1.9, D2 = 0.66, t = 0.04;
    box(g, W2, H2, t, steel, 0, H2 / 2, -D2 / 2 + t / 2);
    box(g, t, H2, D2, steel, -W2 / 2 + t / 2, H2 / 2, 0); box(g, t, H2, D2, steel, W2 / 2 - t / 2, H2 / 2, 0);
    box(g, W2, t, D2, steel, 0, H2 - t / 2, 0); box(g, W2, 0.1, D2, steel, 0, 0.05, 0);
    box(g, W2 - 2 * t, H2 - 0.14, 0.01, mat('#c9d4d8', { roughness: 0.7 }), 0, H2 / 2, -D2 / 2 + t + 0.006, false);   // 서리 낀 안쪽
    [0.62, 1.2].forEach((y) => box(g, W2 - 2 * t, 0.02, D2 - t, steel, 0, y, 0, false));
    const coldLight = new THREE.PointLight(0xbfe6ff, 0, 1.8, 2); coldLight.position.set(0, 1.5, 0.1); g.add(coldLight);
    const hingeF = new THREE.Group(); hingeF.position.set(-W2 / 2, 0, D2 / 2); g.add(hingeF);
    photoBox(hingeF, W2, H2, 0.05, frontMat('freezer.jpg', { metalness: 0.4, roughness: 0.38 }), steel, W2 / 2, H2 / 2, 0.025);
    const sticky = noteMesh('번호', '빨 · 파 · 노 · 초\n병 속 녀석들\n도감 번호 차례!', 0.16, 0.13);
    sticky.position.set(0.25, 1.42, 0.052); sticky.rotation.z = -0.08; hingeF.add(sticky);
    // 안: 카트리지 (윗칸) · 쪽지 (아랫칸)
    const cart = new THREE.Group(); cart.name = 'cartridge'; cart.position.set(0.12, 1.28, 0.02); g.add(cart);
    { const c = cylinder(cart, 0.06, 0.06, 0.32, mat('#e8ecea', { roughness: 0.4 }), 0, 0, 0, 16); c.rotation.z = Math.PI / 2; const b = cylinder(cart, 0.062, 0.062, 0.06, mat('#d4a62a', { roughness: 0.5 }), 0, 0, 0, 16); b.rotation.z = Math.PI / 2; hitBox(cart, 0.36, 0.16, 0.16); }
    B.item(cart, { id: 'cartridge', name: '산소 정화 카트리지', icon: '🧪', when: () => freezerOpen });
    const memo = noteMesh('쪽지', '7번은 사람을 흉내 낸다.\n처음엔 목소리,\n다음엔 얼굴.\n은호라는 사람은 없다.\n문 열어 달라고 해도\n절대 열지 마.\n— 윤서하', 0.2, 0.26);
    memo.rotation.x = -Math.PI / 2; memo.rotation.z = 0.3; memo.position.set(-0.2, 0.64, 0.02); g.add(memo);
    const hb = hitBox(hingeF, W2, H2, 0.1, W2 / 2, H2 / 2, 0.05); hb.name = 'freezerDoor';
    ctx.interact(hb, { prompt: () => freezerOpen ? null : '냉동고 번호 누르기', use: () => ctx.ui.keypad({ title: '표본 냉동고 — 4자리', length: 4, check: (c) => c === CODE.freezer, onSuccess: openFreezer }) });
    ctx.collider(fx - 0.62, fx + 0.62, fz - 0.37, fz + 0.37);
    function openFreezer() {
      if (freezerOpen) return;
      freezerOpen = true; hb.visible = false; sfx.hiss(); ctx.sound.play('creak');
      coldLight.intensity = 0.9;
      ctx.anim(tween(hingeF, 'rotation', 'y', -1.9, 2));
    }
    freezerApi.open = openFreezer;
  }
  // 통신실
  stub(M.comms.x0 + 0.08, 1.5, 12.5, '+x', '통신 일지', '「박지후 사망. 문풀에서\n크레인으로 건지던 중.」\n「숙소에서 누가 문을\n두드린다. 최은호라고.」\n그런 승무원은 없다.\n「상자는 다시 물속에.\n손잡이도 같이.」');
  // 배수 밸브 세 개 (통신실 동쪽 벽): 손잡이가 관과 나란하면 열림, 가로로 누우면 닫힘
  {
    const vx = M.comms.x1 - 0.2;
    const NAME = { red: '빨강', blue: '파랑', yellow: '노랑' };
    const tag = tagPlane('동쪽 통로 배수 밸브', 0.62, 0.09); tag.position.set(M.comms.x1 - 0.076, 2.02, 11.5); tag.rotation.y = -Math.PI / 2; scene.add(tag);
    const tag2 = tagPlane('↕ 열림   ↔ 닫힘', 0.44, 0.07, { bg: '#6f7a7d' }); tag2.position.set(M.comms.x1 - 0.076, 1.86, 11.5); tag2.rotation.y = -Math.PI / 2; scene.add(tag2);
    const paint = { red: pipeSets[0](0.4, 1), blue: pipeSets[2](0.4, 1), yellow: pipeSets[1](0.4, 1) };
    [['red', '#B03A2E', 10.95], ['blue', '#2E6DB0', 11.5], ['yellow', '#C9A227', 12.05]].forEach(([k, col, z]) => {
      cylinder(scene, 0.05, 0.05, H, pipeSets[3](0.5, 2), vx, H / 2, z, 12);
      cylinder(scene, 0.085, 0.085, 0.07, darkSteel, vx, 1.2, z, 14);
      const hg = new THREE.Group(); hg.position.set(vx - 0.1, 1.2, z); scene.add(hg);
      box(hg, 0.035, 0.36, 0.04, paint[k], 0, 0, 0);
      [-1, 1].forEach((sd) => box(hg, 0.04, 0.06, 0.045, rubber, 0, sd * 0.16, 0, false));   // 손잡이 끝 고무
      cylinder(hg, 0.03, 0.03, 0.05, steel, 0.03, 0, 0, 10).rotation.z = Math.PI / 2;
      hitBox(hg, 0.14, 0.42, 0.42);
      hg.rotation.x = s.valves[k] ? 0 : Math.PI / 2;
      valveHandles[k] = hg; hg.name = 'valve-' + k;
      ctx.interact(hg, {
        prompt: () => NAME[k] + ' 밸브 ' + (s.valves[k] ? '잠그기' : '열기'),
        use: () => {
          s.valves[k] = !s.valves[k]; sfx.clank(); ctx.sound.play('creak');
          ctx.anim(tween(hg, 'rotation', 'x', s.valves[k] ? 0 : Math.PI / 2, 5));
          ctx.ui.toast(NAME[k] + ' 밸브를 ' + (s.valves[k] ? '열었어요.' : '잠갔어요.'));
        },
      });
    });
    ctx.collider(vx - 0.14, M.comms.x1, 10.8, 12.2);
  }
  // 탈출정
  {
    const c = new THREE.Group(); c.position.set(27.3, 0, 0); c.rotation.y = -Math.PI / 2; scene.add(c);
    photoBox(c, 1.6, 0.9, 0.5, frontMat('pod-console.jpg'), darkSteel, 0, 0.45, 0);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: sonarTex, alphaMap: screenMask, transparent: true })); scr.position.set(-0.4, 1.263, 0.085); c.add(scr);
    photoBox(c, 0.62, 0.62, 0.14, frontMat('monitor.jpg'), darkSteel, -0.4, 1.22, 0.01);
    const lever = new THREE.Group(); lever.position.set(0.45, 0.92, 0.1); c.add(lever);
    {   // 사진 레버 (받침 + 빨간 손잡이)
      const lm = new THREE.MeshStandardMaterial({ alphaTest: 0.45, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide, visible: false });
      loader.load(ASSET + 'lever.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; owned.push(t); lm.map = t; lm.visible = true; lm.needsUpdate = true; });
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.66), lm); lp.position.set(0, 0.31, 0); lever.add(lp);
    }
    hitBox(lever, 0.16, 0.5, 0.16, 0, 0.22, 0).name = 'podLever';
    ctx.collider(27.0, 28, -0.8, 0.8);
    // 점화 키 구멍 (사진 가운데 빨간 구멍 자리)
    const podKey = keyMesh('#C9A227', 1.3); podKey.rotation.set(Math.PI / 2, Math.PI / 2, 0); podKey.position.set(0, 0.41, 0.27); podKey.visible = false; c.add(podKey);
    const slot = hitBox(c, 0.22, 0.2, 0.1, 0, 0.41, 0.27); slot.name = 'podSlot';
    ctx.interact(slot, {
      prompt: () => s.keyIn ? null : ctx.inv.has('ignition') ? '점화 키 꽂기' : '빨간 열쇠 구멍',
      use: () => {
        if (!ctx.inv.has('ignition')) { ctx.sound.play('click'); return ctx.ui.toast('빨간 열쇠 구멍이 있어요. 점화 키가 필요해요.'); }
        ctx.inv.remove('ignition'); s.keyIn = true; podKey.visible = true; ctx.sound.play('unlock');
        ctx.ui.toast('점화 키를 꽂고 돌렸어요. 계기판이 기다리고 있어요.');
      },
    });
    ctx.interact(lever, {
      prompt: () => s.launching ? null : '발사 레버 당기기',
      use: () => {
        if (s.launching || s.podCool > 0) return;
        let t = 0; ctx.anim((dt) => { t += dt; lever.rotation.x = Math.sin(Math.min(1, t / 0.5) * Math.PI) * 0.8; return t >= 0.5; });
        sfx.clank();
        if (!s.keyIn) return ctx.ui.toast('레버가 잠겨 있어요. 점화 키부터 꽂아야 해요.');
        if (!s.power.pod) return ctx.ui.toast('계기판이 죽어 있어요. 탈출정에 전력 2칸이 필요해요.');
        const a = ((thing.a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (a > 230 * Math.PI / 180 && a < 310 * Math.PI / 180) launch(); else failLaunch();
      },
    });
    [-0.9, 0.9].forEach((z) => { box(scene, 0.6, 0.5, 0.5, metalSide, 25.2, 0.25, z); ctx.collider(24.9, 25.5, z - 0.25, z + 0.25); });
  }

  // ═════════ 때·녹물·얼룩·물 ═════════
  const IN = WT / 2 + 0.003;   // 벽 안쪽 면에서 살짝 띄워요
  // 녹물 자국: 천장 이음매에서 흘러내려요
  [
    [-2.65, 2.05, M.hub.z0 + IN, '+z'], [2.7, 2.05, M.hub.z0 + IN, '+z'], [M.hub.x0 + IN, 2.05, 1.6, '+x'], [M.hub.x1 - IN, 2.05, 1.2, '-x'],
    [-15.9, 2.05, M.dock.z0 + IN, '+z'], [-13.9, 2.05, M.dock.z1 - IN, '-z'],
    [13.2, 2.05, M.pump.z0 + IN, '+z'], [15.8, 2.05, M.pump.z1 - IN, '-z'],
    [19.4, 2.6, M.pool.z0 + IN, '+z'], [22.6, 2.6, M.pool.z1 - IN, '-z'],
    [-1.3, 2.05, M.lab.z1 - IN, '-z'], [M.lab.x0 + IN, 2.05, 14.9, '+x'],
    [-9.2, 2.05, M.cold.z1 - IN, '-z'], [-9.6, 2.05, M.cold.z0 + IN, '+z'],
    [1.3, 2.05, M.comms.z1 - IN, '-z'], [M.comms.x1 - IN, 2.05, 11.0, '-x'],
  ].forEach(([x, y, z, f], i) => decal('rust-streak.jpg', x, y, z, f, 0.45 + (i % 3) * 0.08, 1.0));
  // 바닥과 만나는 곳의 때
  [
    [0, M.hub.z0 + IN, '+z', 4.4], [-0, M.hub.z1 - IN, '-z', 2.6], [M.hub.x0 + IN, 1.8, '+x', 2.2], [M.hub.x1 - IN, 1.8, '-x', 2.2],
    [-15, M.dock.z0 + IN, '+z', 5.6], [-15, M.dock.z1 - IN, '-z', 5.6],
    [-8, M.wcor.z0 + IN, '+z', 7.6], [-8, M.wcor.z1 - IN, '-z', 7.6],
    [14.5, M.pump.z0 + IN, '+z', 4.6], [14.5, M.pump.z1 - IN, '-z', 4.6],
    [-3.5, M.lab.z1 - IN, '-z', 5.6], [-8.5, M.cold.z1 - IN, '-z', 3.6], [3.5, M.comms.z0 + IN, '+z', 2.4],
  ].forEach(([a, b, f, w]) => {
    if (f === '+z' || f === '-z') decal('grime-edge.jpg', a, 0.24, b, f, w, 0.5); else decal('grime-edge.jpg', a, 0.24, b, f, w, 0.5);
  });
  [[M.lcor.x0 + IN, 7, '+x'], [M.lcor.x1 - IN, 7, '-x'], [M.ccor.x0 + IN, 7, '+x'], [M.ccor.x1 - IN, 7, '-x']].forEach(([x, z, f]) => decal('grime-edge.jpg', x, 0.24, z, f, 5.6, 0.5));
  // 물 얼룩 (벽 아래쪽, 천장)
  [
    [M.hub.x0 + IN, 0.9, 2.6, '+x', 0.9], [M.dock.x1 - IN, 1.0, -2.0, '-x', 0.9], [M.pump.x1 - IN, 0.8, -1.8, '-x', 1.0],
    [M.lab.x1 - IN, 0.7, 14.8, '-x', 0.8], [M.comms.x0 + IN, 0.9, 14.1, '+x', 0.8],
  ].forEach(([x, y, z, f, sz]) => decal('water-stain.jpg', x, y, z, f, sz, sz));
  [[0.6, 0.4, 1.3], [-3, 11.4, 1.1], [14.5, 1.5, 1.4], [-8.6, 12.0, 1.0]].forEach(([x, z, sz]) => decal('water-stain.jpg', x, H - 0.004, z, 'down', sz, sz));
  decal('water-stain.jpg', M.cold.x0 + 0.36, 0.302, 13.32, 'up', 0.55, 0.45);   // 깨진 7번 병 아래 마른 얼룩
  // 핏자국 손바닥: 숙소 해치 옆, 서쪽 통로, 탈출정 해치 옆
  decal('handprint.jpg', 2.62, 1.12, M.comms.z1 - IN, '-z', 0.42, 0.66, 0.08);
  decal('handprint.jpg', 4.4, 0.95, M.comms.z1 - IN, '-z', 0.36, 0.56, -0.12);
  decal('handprint.jpg', -6.2, 1.05, M.wcor.z1 - IN, '-z', 0.4, 0.62, 0.05);
  decal('handprint.jpg', M.pool.x1 - IN, 1.1, -0.95, '-x', 0.42, 0.66, -0.06);
  // 고인 물: 손전등이 비치면 번들거려요. 위에서 물방울이 떨어져요
  const puddleMask = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      const x = w / 2 + (rnd() - 0.5) * w * 0.45, y = h / 2 + (rnd() - 0.5) * h * 0.45, r = w * (0.12 + rnd() * 0.18);
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  }); puddleMask.colorSpace = THREE.NoColorSpace; owned.push(puddleMask);
  const puddleMat = new THREE.MeshStandardMaterial({ color: '#06090a', roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.85, alphaMap: puddleMask, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, normalMap: waterNormal, normalScale: new THREE.Vector2(0.12, 0.12) });
  // 물에 젖어 흩어진 서류 (오려 낸 사진): 웅덩이 옆
  {
    const pm = new THREE.MeshStandardMaterial({ alphaTest: 0.45, roughness: 0.6, visible: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    loader.load(ASSET + 'papers-wet.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t); pm.map = t; pm.visible = true; pm.needsUpdate = true; });
    [[1.4, 1.0, 0.7, 0.4], [-2.2, 11.1, 0.62, 2.2], [4.1, 13.5, 0.55, -1.0]].forEach(([x, z, w, r]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 768 / 747), pm);
      m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 0.004, z); m.receiveShadow = true; m.raycast = () => {}; scene.add(m);
    });
  }
  const drips = [];
  function puddle(x, z, r) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(r, 28), puddleMat);
    p.rotation.x = -Math.PI / 2; p.rotation.z = rnd() * 6; p.position.set(x, 0.006, z); p.renderOrder = 1;
    scene.add(p);
    return p;
  }
  [[0.6, 0.4, 0.75], [-6.5, 0.1, 0.5], [14.5, 1.5, 0.8], [-3, 11.4, 0.6], [-9.75, 13.3, 0.45], [-14.2, -1.2, 0.6]].forEach(([x, z, r], i) => {
    puddle(x, z, r);
    if (i < 4) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: '#cfe0e6', roughness: 0.02, metalness: 0.3, transparent: true, opacity: 0.8 }));
      d.scale.y = 2.4; d.position.set(x, H - 0.05, z); scene.add(d);
      drips.push({ d, x, z, v: 0, wait: rnd() * 3, top: i === 1 ? 2.5 : H - 0.05 });
    }
  });

  // ═════════ 놀래키기 화면 (카메라에 붙인 판) ═════════
  const overlayGeo = new THREE.PlaneGeometry(1, 1);
  function hudPlane(material, order) {
    const m = new THREE.Mesh(overlayGeo, material);
    m.position.set(0, 0, -0.2); m.renderOrder = order; m.frustumCulled = false; m.visible = false;
    m.raycast = () => {};   // 화면에 붙인 판: 조준 광선을 막지 않게
    material.depthTest = false; material.depthWrite = false; material.fog = false; material.transparent = true;
    camera.add(m);
    return m;
  }
  const vignetteTex = canvasTexture(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(vignetteTex);
  const vignette = hudPlane(new THREE.MeshBasicMaterial({ map: vignetteTex, opacity: 0 }), 997);
  const blackout = hudPlane(new THREE.MeshBasicMaterial({ color: '#000', opacity: 0 }), 998);
  const lunge = hudPlane(photoMat('lunge.jpg', (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.2, h * 0.4, 0, 0, Math.PI * 2); g.fill(); }, 64, 36, {}), 999);
  // 필름 잡티: 밝은 곳에만 보이게 곱하기로 살짝 어둡게 찍어요 (어두운 곳은 그대로 검정)
  const grainTex = canvasTexture(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h), d = img.data;
    for (let i = 0; i < w * h; i++) { const v = 255 - Math.pow(Math.random(), 3) * 70; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  }); grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.repeat.set(4, 3); owned.push(grainTex);
  const grain = hudPlane(new THREE.MeshBasicMaterial({ map: grainTex, blending: THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false }), 996);
  grain.visible = true;
  // 손전등 빛 속에 떠다니는 먼지 (빛 원뿔 안에 들어온 알갱이만 밝아져요)
  const DUST = 320;
  const dustPos = new Float32Array(DUST * 3), dustCol = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) { dustPos[i * 3] = (rnd() - 0.5) * 7; dustPos[i * 3 + 1] = rnd() * H; dustPos[i * 3 + 2] = (rnd() - 0.5) * 7; }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.014, map: snowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  dust.frustumCulled = false; dust.raycast = () => {}; scene.add(dust);   // 장식: 조준에 안 걸리게
  function fitHud() {
    const h = 2 * 0.2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.08, w = h * camera.aspect;
    [vignette, blackout, grain].forEach((m) => m.scale.set(w, h, 1));
    lunge.scale.set(Math.max(w, h * 16 / 9), Math.max(h, w * 9 / 16), 1);
  }
  let lungeT = 0;
  function scareLunge() {
    if (!ctx.scare) { sfx.knock(3, 0.5); return; }
    lungeT = 0.6; lunge.visible = true;
    sfx.scream(); ctx.sound.play('bang');
  }

  // 복도 끝에 서 있는 것 (놀래키기 ②)
  const stalkerMat = new THREE.MeshStandardMaterial({ map: null, transparent: true, alphaTest: 0.35, roughness: 0.55, color: '#b9b3ad', side: THREE.DoubleSide });
  loader.load(ASSET + 'stalker.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; owned.push(t); stalkerMat.map = t; stalkerMat.needsUpdate = true; });
  const stalker = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.2), stalkerMat);
  stalker.visible = false; stalker.name = 'stalker'; scene.add(stalker);

  // ═════════ 소리 (파일 없이 만들어요) ═════════
  const sfx = makeSfx();
  function makeSfx() {
    let ac = null, out = null, drone = null, mus = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ac = new AC(); out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination);
    } catch (e) { ac = null; }
    const noiseBuf = (sec) => { const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; } return b; };
    const whiteBuf = (sec) => { const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    function hit(freq, dur, vol, type = 'sine', t0 = 0, to = null) {
      if (!ac) return;
      const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, vol, f, type = 'lowpass', t0 = 0, white = false, q = 1) {
      if (!ac) return;
      const t = ac.currentTime + t0, src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = white ? whiteBuf(dur + 0.1) : noiseBuf(dur + 0.1); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(g); g.connect(out); src.start(t); src.stop(t + dur + 0.1);
    }
    // ── 배경 음악 (파일 없이 만들어요) ──
    //   낮은 현악 같은 불협화음이 천천히 미끄러지며 바뀌고, 멀리서 고래 울음 같은 소리가 가끔 나요.
    //   조명을 끄면 더 낮고 조용해지고, 어둠 · 산소 부족 · 복도의 그것이 가까울수록 심장 소리가 커지고 빨라져요.
    const CHORDS = [[55, 82.41, 87.31, 130.81], [49, 73.42, 77.78, 116.54], [58.27, 87.31, 92.5, 138.59], [41.2, 61.74, 65.41, 98]];
    const TEN = [1480, 1527, 2093];
    function buildMusic() {
      const bus = ac.createGain(); bus.gain.value = 0.0001; bus.connect(out);
      bus.gain.setTargetAtTime(0.55, ac.currentTime + 1, 4);   // 천천히 들어와요
      // 넓은 울림: 피드백 메아리
      const dl = ac.createDelay(2), fb = ac.createGain(), df = ac.createBiquadFilter();
      dl.delayTime.value = 0.83; fb.gain.value = 0.42; df.type = 'lowpass'; df.frequency.value = 800;
      bus.connect(dl); dl.connect(df); df.connect(fb); fb.connect(dl); df.connect(out);
      // 바탕 화음: 목소리 넷, 목소리마다 톱니파 두 개를 살짝 어긋나게
      const padF = ac.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 480; padF.Q.value = 0.8;
      const padG = ac.createGain(); padG.gain.value = 0.6; padF.connect(padG); padG.connect(bus);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.045; lg.gain.value = 160; lfo.connect(lg); lg.connect(padF.frequency); lfo.start();
      const voices = CHORDS[0].map((f, i) => {
        const g = ac.createGain(); g.gain.value = i === 0 ? 0.07 : 0.045; g.connect(padF);
        const os = [-6, 6].map((c) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(g); o.start(); return o; });
        const tl = ac.createOscillator(), tg = ac.createGain(); tl.frequency.value = 0.06 + i * 0.023; tg.gain.value = 0.02; tl.connect(tg); tg.connect(g.gain); tl.start();   // 숨 쉬듯 커졌다 작아졌다
        return { g, os };
      });
      // 긁는 높은 소리 (그것이 가까울수록 커지고 올라가요)
      const tenG = ac.createGain(); tenG.gain.value = 0; tenG.connect(bus);
      const tenF = ac.createBiquadFilter(); tenF.type = 'bandpass'; tenF.frequency.value = 1800; tenF.Q.value = 2; tenF.connect(tenG);
      const ten = TEN.map((f) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = ac.createGain(); g.gain.value = 0.25; o.connect(g); g.connect(tenF); o.start(); return o; });
      return { bus, padF, padG, voices, tenG, ten, chord: 0, chordT: 24, whaleT: 14, heartT: 0, slow: 0, launch: false };
    }
    function whale(vol) {   // 멀리서 길게 끄는 울음
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), vib = ac.createOscillator(), vg = ac.createGain();
      const base = 140 + Math.random() * 80;
      o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 3;
      o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 1.5, t + 2.2); o.frequency.linearRampToValueAtTime(base * 0.8, t + 5);
      vib.frequency.value = 5; vg.gain.value = 4; vib.connect(vg); vg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 1.2); g.gain.setValueAtTime(vol, t + 3.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
      o.connect(f); f.connect(g); g.connect(mus.bus); o.start(t); vib.start(t); o.stop(t + 5.2); vib.stop(t + 5.2);
    }
    function thump(vol, t0) { hit(58, 0.22, 0.32 * vol, 'sine', t0, 36); noise(0.12, 0.25 * vol, 140, 'lowpass', t0); }
    return {
      start() {
        if (!ac || drone) return;
        if (ac.state === 'suspended') ac.resume();
        // 깊은 웅웅거림 (선체가 물에 눌리는 소리)
        const src = ac.createBufferSource(); src.buffer = noiseBuf(4); src.loop = true;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 110;
        const g = ac.createGain(); g.gain.value = 0.35;
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.15; lfo.connect(lg); lg.connect(g.gain); lfo.start();
        src.connect(lp); lp.connect(g); g.connect(out); src.start();
        const hum = ac.createOscillator(), hg = ac.createGain(); hum.frequency.value = 49; hg.gain.value = 0.02; hum.connect(hg); hg.connect(out); hum.start();
        drone = { src, lfo, hum };
        mus = buildMusic();
      },
      suspend() { if (ac && ac.state === 'running') ac.suspend(); },
      resume() { if (ac && ac.state === 'suspended') ac.resume(); },
      close() { if (ac) { try { ac.close(); } catch (e) {} } },
      knock(n = 3, vol = 0.9) { for (let i = 0; i < n; i++) { noise(0.25, vol, 180, 'lowpass', i * 0.42); hit(62, 0.35, vol * 0.6, 'sine', i * 0.42, 40); } },
      groan(vol = 0.5) { hit(70, 3.2, vol * 0.3, 'sawtooth', 0, 38); noise(3, vol * 0.4, 260, 'bandpass', 0, false, 6); },
      ping() { hit(1250, 1.4, 0.12, 'sine'); hit(1250, 1.2, 0.04, 'sine', 0.45); },
      clank() { noise(0.18, 0.5, 1400, 'bandpass', 0, true, 3); hit(240, 0.25, 0.08, 'square', 0, 120); },
      hiss() { noise(1.1, 0.25, 3500, 'highpass', 0, true); },
      breath() { noise(0.9, 0.18, 700, 'bandpass', 0, true, 1.5); noise(1.1, 0.12, 500, 'bandpass', 1.2, true, 1.5); },
      pump() { hit(55, 6, 0.15, 'sawtooth', 0, 50); noise(6, 0.25, 160, 'lowpass'); },
      drip() { hit(1700 + Math.random() * 600, 0.09, 0.08, 'sine', 0, 700); },
      hum() { hit(80, 2.5, 0.12, 'sawtooth', 0, 120); hit(160, 2.5, 0.05, 'sine', 0, 240); },
      // 매 프레임: st = { dark, low(산소 부족 0~1), near(그것이 가까움 0~1) }
      music(dt, st) {
        if (!ac || !mus || mus.launch) return;
        const t = ac.currentTime;
        mus.chordT -= dt;
        if (mus.chordT <= 0) {   // 화음이 미끄러지듯 바뀌어요
          mus.chord = (mus.chord + 1 + Math.floor(Math.random() * (CHORDS.length - 1))) % CHORDS.length;
          mus.voices.forEach((v, i) => v.os.forEach((o) => o.frequency.setTargetAtTime(CHORDS[mus.chord][i], t, 3.5)));
          mus.chordT = 22 + Math.random() * 18;
        }
        mus.whaleT -= dt;
        if (mus.whaleT <= 0) { whale(st.dark ? 0.05 : 0.08); mus.whaleT = 28 + Math.random() * 30; }
        mus.slow -= dt;
        if (mus.slow <= 0) {
          mus.slow = 0.25;
          mus.padF.frequency.setTargetAtTime(st.dark ? 260 : 480, t, 1.5);
          mus.padG.gain.setTargetAtTime(st.dark ? 0.4 : 0.6, t, 1.5);
          mus.tenG.gain.setTargetAtTime(st.near * 0.07, t, 0.4);
          mus.ten.forEach((o, i) => o.frequency.setTargetAtTime(TEN[i] * (1 + st.near * 0.08), t, 0.5));
        }
        const heart = Math.min(1, (st.dark ? 0.35 : 0) + st.low * 0.8 + st.near * 0.9);
        mus.heartT -= dt;
        if (heart > 0.05 && mus.heartT <= 0) { thump(heart, 0); thump(heart * 0.7, 0.26); mus.heartT = 60 / (58 + st.low * 50 + st.near * 70); }
      },
      // 상승: 'rise' 화음이 한 옥타브 치솟고 심장이 빨라져요 → 'surface' 뚝 끊기고 맑은 화음
      launchMusic(phase) {
        if (!ac || !mus) return;
        const t = ac.currentTime;
        if (phase === 'rise') {
          mus.launch = true;
          mus.bus.gain.setTargetAtTime(0.9, t, 2);
          mus.padF.frequency.setTargetAtTime(1600, t, 2.5);
          mus.padG.gain.setTargetAtTime(0.75, t, 2);
          mus.voices.forEach((v, i) => v.os.forEach((o) => o.frequency.setTargetAtTime(CHORDS[mus.chord][i] * 2, t, 2.8)));
          mus.tenG.gain.setTargetAtTime(0.05, t, 2);
          mus.ten.forEach((o, i) => o.frequency.setTargetAtTime(TEN[i] * 1.25, t, 3));
          let tt = 0; for (let k = 0; k < 12; k++) { thump(0.6, tt); thump(0.42, tt + 0.22); tt += Math.max(0.36, 0.9 - k * 0.06); }
        } else {
          const gp = mus.bus.gain; gp.cancelScheduledValues(t); gp.setValueAtTime(gp.value, t); gp.linearRampToValueAtTime(0.0001, t + 0.08);
          if (drone) { try { drone.src.stop(t + 0.08); drone.hum.stop(t + 0.08); drone.lfo.stop(t + 0.08); } catch (e) { /* 이미 멈춤 */ } }
          [440, 554.37, 659.25, 880].forEach((f, i) => {
            const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t + 0.6); g.gain.linearRampToValueAtTime(i === 3 ? 0.02 : 0.04, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 7);
            o.connect(g); g.connect(out); o.start(t + 0.6); o.stop(t + 7.2);
          });
        }
      },
      scream() { noise(0.7, 0.9, 1800, 'bandpass', 0, true, 2); hit(420, 0.7, 0.25, 'sawtooth', 0, 900); hit(97, 0.8, 0.4, 'square', 0, 50); },
      growl() { hit(48, 1.6, 0.3, 'sawtooth', 0, 36); noise(1.6, 0.3, 120, 'lowpass'); },
    };
  }
  // 멈춤(Esc) 동안은 소리도 멈춰요: update가 안 불리면 잠시 뒤 끄기
  let lastUpdate = performance.now();
  const pauseWatch = setInterval(() => { if (performance.now() - lastUpdate > 700) sfx.suspend(); }, 400);

  // ═════════ 조명·깜빡임 ═════════
  let flickT = 0;
  function flickerAll(sec) { flickT = Math.max(flickT, sec); }
  const lampLevel = (L, t) => {
    if (flickT > 0) return Math.random() < 0.5 ? 0 : (s.power.light ? L.base : 0.4);
    if (s.power.light) {
      // 고장 난 형광등: 가끔 지직거리며 꺼졌다 켜져요
      if (L.bad && Math.sin(t * 2.3 + L.phase) * Math.sin(t * 5.7 + L.phase * 2) > 0.55) return (Math.random() < 0.55 ? 0.04 : 0.7) * L.base;
      return L.base * (0.94 + 0.06 * Math.sin(t * 13 + L.phase) * Math.sin(t * 3.1 + L.phase));
    }
    return 0.32 + 0.22 * Math.sin(t * 1.3 + L.phase);   // 붉은 비상등
  };

  // ═════════ 상태 줄 · 힌트 ═════════
  const status = () => ctx.setStatus(`🫧 산소 ${Math.max(0, Math.ceil(s.o2))}%  ·  ⚡ 전력 ${s.tripped ? '차단' : powerCount() + '/3'}`);

  ctx.setGoal('탈출정을 띄워 수면으로 올라가기');
  status();
  sfx.start();
  later(1800, () => sfx.groan(0.6));
  later(4200, () => ctx.ui.toast('잠수정이 떨어져 나갔어요. 기지 끝의 탈출정을 찾아야 해요.'));

  const roomOf = (p) => Object.keys(M).find((k) => inside(M[k], p));
  let time = 0, knockT = 14, dripT = 3, breathT = 0, glowClock = 0, faint = 0, lastRoom = 'dock';
  const v = new THREE.Vector3(), dir = new THREE.Vector3();
  const startPos = { x: -16.2, z: -0.6 };

  // 문풀 수면 아래 얼굴 (난간에서 내려다볼 때, 크레인이 물속에 있을 때)
  function showPoolFace() {
    poolFace.visible = true;
    let t = 0;
    ctx.anim((d) => {
      t += d;
      const peak = ctx.scare ? 0.95 : 0.35;
      poolFace.material.opacity = t < 1.2 ? peak * (t / 1.2) : t < 2.6 ? peak : Math.max(0, peak - (t - 2.6) * 3);
      if (t > 2.6 && t - d <= 2.6) { sfx.knock(1, 0.7); underLight.intensity = 6; }
      if (t > 3.0) { poolFace.visible = false; underLight.intensity = 2.2; return true; }
      return false;
    });
  }
  // 숙소 함정: 열면 안에 서 있던 것이 덮쳐요 (산소 −30%)
  function bunkTrap() {
    s.bunkOpen = true;
    later(600, () => {
      s.o2 = Math.max(1, s.o2 - 30);
      if (ctx.scare) {
        const p = ctx.player();
        stalker.position.set(3.5, 1.1, 16.3); stalker.lookAt(p.x, 1.1, p.z); stalker.visible = true; sfx.growl();
        later(850, () => { stalker.visible = false; scareLunge(); ctx.ui.toast('안에 서 있던 것이 덮쳐 왔어요! 숨이 턱 막혀요. (산소 −30%)'); });
      } else { sfx.knock(4, 1); ctx.ui.toast('안에서 무언가가 튀어나와 부딪혔어요! 숨이 턱 막혀요. (산소 −30%)'); }
    });
  }
  // 발사 실패: 「?」가 가까이 있으면 붙잡혀 끌려 내려와요
  function failLaunch() {
    s.podCool = 9;
    sfx.groan(0.9); ctx.sound.play('clank');
    ctx.ui.toast('탈출정이 떠오르다가 덜컹 멈췄어요…');
    later(1300, () => { sfx.knock(3, 1.1); later(900, () => { scareLunge(); s.o2 = Math.max(1, s.o2 - 10); ctx.ui.toast('무언가가 탈출정을 붙잡아 끌어내렸어요! 「?」가 너무 가까이 있었어요. (산소 −10%)'); }); });
  }
  // 발사 성공: 떠오르는 동안 바깥에서 두드려요 → 수면
  function launch() {
    s.launching = true;
    ctx.sound.play('clank'); sfx.pump(); sfx.groan(0.6);
    ctx.ui.toast('쿵 — 탈출정이 기지에서 떨어져 나갔어요. 올라가요…');
    sfx.launchMusic('rise');
    blackout.visible = true; blackout.material.color.set('#000');
    let t = 0, step = 0;
    ctx.anim((dt) => {
      t += dt;
      if (step === 0 && t > 2.4) { step = 1; sfx.knock(3, 0.9); ctx.ui.toast('…바깥에서 누가 두드려요.'); }
      if (step === 1 && t > 4.4) { step = 2; sfx.knock(4, 1.1); flickerAll(1.2); }
      if (step === 2 && t > 6.0) { step = 3; ctx.sound.play('bang'); if (ctx.scare) sfx.scream(); sfx.knock(1, 1.3); }
      if (step === 3 && t > 7.2) { step = 4; sfx.launchMusic('surface'); blackout.material.color.set('#d8eef2'); ctx.ui.toast('두드림이 멀어져요… 위가 밝아져요.'); }
      blackout.material.opacity = step < 4 ? Math.min(0.6, t / 8) : Math.min(1, (t - 7.2) / 2.2);
      if (t > 9.8) { ctx.finish(); return true; }
      return false;
    });
  }

  if (new URLSearchParams(location.search).has('test')) {
    window.__deep = { s, CODE, cam: ctx.camera, pos: () => { const p = ctx.player(); return [p.x, p.z]; }, thing, power(k, on) { s.tripped = false; s.power[k] = on; }, o2(v) { s.o2 = v; }, scare: () => scareLunge(), cool() { s.stalker.cool = 0; }, watch(v) { s.glowWatch = v; }, poolLook(v) { s.poolLook = v; }, lungeHold() { lungeT = 0.59; }, thingA(a) { thing.a = a; }, crane: () => runCrane(), safe: () => safeApi.open(), freezer: () => freezerApi.open(), valves(r, b, y) { Object.assign(s.valves, { red: r, blue: b, yellow: y }); Object.entries(valveHandles).forEach(([k, h]) => { h.rotation.x = s.valves[k] ? 0 : Math.PI / 2; }); }, give(id, name) { ctx.inv.add({ id, name: name || id, icon: '•' }); }, hatchOpen: (n) => ({ lab: labHatch, comms: commsHatch, bunk: bunkHatch, pod: podHatch })[n].isOpen };
  }

  return {
    hint() {
      if (!s.everPowered) return '허브 서쪽 벽의 배전반. 차단기부터 올려 보세요.';
      if (!labHatch.isOpen) return '연구동 해치는 전기로 움직여요. 배전반에서 「해치」를 켜 보세요.';
      if (!commsHatch.isOpen) return '통신실 해치 번호는 승무원 번호예요. 허브 신분증과 도킹실 승선 명부를 맞대 보세요.';
      if (!s.regen) return '표본실의 색 뚜껑 병 속 생물을 연구실 도감에서 찾아 번호로 바꿔 보세요. 냉동고 → O₂ 재생기.';
      if (!safeOpen) return '연구실 금고 번호는 창밖에 있어요. 허브 조명을 끄고 관측창 밖 빛의 박자를 세어 보세요.';
      if (!s.drained) return '도킹실 배관도대로 통신실 밸브를 맞추고, 펌프에 전기를 주세요.';
      if (!s.crateUp) return '문풀 크레인 값은 통신실 소나의 「BOX」 점이에요. 방위 3자리 + 거리 2자리.';
      if (!podHatch.isOpen) return '건진 상자 안의 손잡이로 탈출정 해치를 열어요.';
      return '상승 절차 카드를 다시 읽어 보세요. 소나의 「?」가 어디 있는지가 중요해요.';
    },
    update(dt, cam) {
      lastUpdate = performance.now();
      sfx.resume();
      time += dt;
      fitHud();
      const p = ctx.player();
      cam.getWorldDirection(dir);
      const room = roomOf(p) || lastRoom;
      lastRoom = room;

      // 조명
      if (flickT > 0) flickT -= dt;
      const on = s.power.light && flickT <= 0;
      lamps.forEach((L) => {
        const lv = lampLevel(L, time);
        L.cur += (lv - L.cur) * Math.min(1, dt * (flickT > 0 ? 30 : 6));
        L.l.intensity = L.cur;
        L.l.color.setHex(s.power.light ? 0xdcefff : 0xff2a1a);
      });
      stripMat.emissiveIntensity = on ? 1.6 : 0.02;
      redMat.emissiveIntensity = s.power.light ? 0.2 : 1.4 + Math.sin(time * 1.3) * 0.6;
      emergency.forEach((m) => { m.emissiveIntensity = redMat.emissiveIntensity * 0.7; });
      // 펌프가 돌면 기계가 살짝 떨려요
      if (pumpMachine) pumpMachine.position.x = 14.5 + (s.power.pump ? Math.sin(time * 90) * 0.0025 : 0);
      hemi.intensity = s.power.light ? 0.09 : 0.035;
      capLamps.forEach((m, i) => { m.material.emissiveIntensity = !s.tripped && i < powerCount() ? 1.8 : 0; });
      switches.forEach((w) => { w.arm.rotation.x += ((s.power[w.key] ? -0.7 : 0.7) - w.arm.rotation.x) * Math.min(1, dt * 10); w.led.material.emissiveIntensity = s.power[w.key] ? 2 : 0; });

      // 산소
      if (s.regen && !s.fainting && Math.hypot(p.x - REGEN.x, p.z - REGEN.z) < 1.8) s.o2 = Math.min(100, s.o2 + dt * 6);   // 재생기 앞
      if (room === 'hub') drawRegen();
      if (s.podCool > 0) s.podCool -= dt;
      if (s.launching) { /* 떠오르는 중엔 산소가 안 줄어요 */ }
      else if (!s.fainting) {
        s.o2 -= dt * 0.07;
        if (s.o2 <= 0) {
          s.fainting = true; faint = 0; sfx.breath();
          ctx.ui.toast('숨이… 막혀요…');
        }
      } else {
        faint += dt;
        blackout.visible = true; blackout.material.opacity = Math.min(1, faint / 1.5);
        if (faint > 2.2 && faint - dt <= 2.2) { cam.position.set(startPos.x, 1.6, startPos.z); s.o2 = 35; }
        if (faint > 3.5) { s.fainting = false; blackout.material.opacity = 0; blackout.visible = false; ctx.ui.toast('도킹실 바닥에서 깨어났어요. 산소 35%.'); }
      }
      const low = Math.max(0, (25 - s.o2) / 25);
      vignette.visible = low > 0.01; vignette.material.opacity = Math.min(0.92, low * 0.95 + Math.sin(time * 2.2) * 0.05 * low);
      if (low > 0) { breathT -= dt; if (breathT <= 0) { sfx.breath(); breathT = 3.6 - low * 1.6; } }
      status();

      // 물 빼기 (펌프에 전기)
      //   밸브가 배관도대로가 아니면 물이 거꾸로 밀려 허브로 넘치고 펌프가 멈춰요
      if (s.power.pump && !s.drained) {
        if (valvesOk()) {
          s.badPump = 0;
          s.water = Math.max(0.01, s.water - dt * 0.07);
          if (s.water < 0.25 && !floodWall.off) { floodWall.off = true; }
          if (s.water <= 0.01) { s.drained = true; flood.visible = false; floodSign.visible = false; ctx.ui.toast('동쪽 통로의 물이 다 빠졌어요.'); }
        } else if ((s.badPump = (s.badPump || 0) + dt) > 1.8) {
          s.badPump = 0; s.power.pump = false; s.hubFlood = Math.min(1, s.hubFlood + 0.5);
          sfx.groan(0.8); ctx.sound.play('zap');
          ctx.ui.toast('콸콸… 물이 거꾸로 밀려 허브 바닥으로 넘쳤어요! 펌프가 멈췄어요. 밸브가 틀렸나 봐요.');
        }
      }
      if (s.drained && s.hubFlood > 0) s.hubFlood = Math.max(0, s.hubFlood - dt * 0.05);
      hubWater.visible = s.hubFlood > 0.01; hubWater.position.y = 0.012 + s.hubFlood * 0.09;
      flood.position.y = s.water;
      waterNormal.offset.x += dt * 0.012; waterNormal.offset.y += dt * 0.007;

      // 화면 잡티 · 먼지 · 물방울
      grainTex.offset.set(Math.random(), Math.random());
      {
        const pa = dustPos, ca = dustCol, cp = cam.position, lit = torch.intensity > 1 ? 1 : 0;
        for (let i = 0; i < DUST; i++) {
          const k = i * 3;
          pa[k] += Math.sin(time * 0.2 + i) * dt * 0.03; pa[k + 1] += Math.sin(time * 0.13 + i * 1.7) * dt * 0.02 - dt * 0.004; pa[k + 2] += Math.cos(time * 0.17 + i) * dt * 0.03;
          // 내 둘레 7m 상자 안에서 돌아요
          if (pa[k] - cp.x > 3.5) pa[k] -= 7; else if (pa[k] - cp.x < -3.5) pa[k] += 7;
          if (pa[k + 2] - cp.z > 3.5) pa[k + 2] -= 7; else if (pa[k + 2] - cp.z < -3.5) pa[k + 2] += 7;
          if (pa[k + 1] < 0) pa[k + 1] += H; else if (pa[k + 1] > H) pa[k + 1] -= H;
          const dx = pa[k] - cp.x, dy = pa[k + 1] - cp.y, dz = pa[k + 2] - cp.z, d = Math.hypot(dx, dy, dz) || 1;
          const c = (dx * dir.x + dy * dir.y + dz * dir.z) / d;
          const b = c > 0.93 && d < 4.5 ? lit * ((c - 0.93) / 0.07) * (1 - d / 4.5) * 0.9 : 0;
          ca[k] = b; ca[k + 1] = b; ca[k + 2] = b * 1.05;
        }
        dustGeo.attributes.position.needsUpdate = true; dustGeo.attributes.color.needsUpdate = true;
      }
      drips.forEach((q) => {
        if (q.wait > 0) { q.wait -= dt; q.d.visible = q.wait < 0.6; q.d.position.y = q.top; return; }
        q.v += dt * 9.8; q.d.position.y -= q.v * dt;
        if (q.d.position.y <= 0.01) {
          q.v = 0; q.wait = 1.5 + rnd() * 3.5; q.d.position.y = q.top;
          if (Math.hypot(p.x - q.x, p.z - q.z) < 4) sfx.drip();
        }
      });

      // 바깥: 바다눈, 잠수정, 발광 신호
      snows.forEach((f) => {
        const a = f.p.geometry.attributes.position, pa = a.array;
        for (let i = 0; i < pa.length; i += 3) {
          pa[i + 1] -= dt * (0.05 + (i % 7) * 0.006); pa[i] += Math.sin(time * 0.3 + i) * dt * 0.02;
          if (pa[i + 1] < f.y0) pa[i + 1] = f.y1;
        }
        a.needsUpdate = true;
      });
      if (subT < 60) { subT += dt; sub.position.x = -24 - subT * 0.35; sub.position.y = 1.4 - subT * 0.04; sub.rotation.x = subT * 0.03; subMat.opacity = Math.max(0, 1 - subT / 60); }
      const glowOn = !s.power.light && room === 'hub';
      glowClock += dt;
      const cyc = GLOW.reduce((a, q) => a + q.n * 0.7 + 1.6, 0) + 3;
      let tc = glowClock % cyc;
      glows.forEach((q) => {
        const span = q.n * 0.7 + 1.6;
        let o = 0;
        if (tc >= 0 && tc < q.n * 0.7) o = (tc % 0.7) < 0.35 ? 1 : 0;
        tc -= span;
        q.sp.material.opacity += ((glowOn ? o : 0) - q.sp.material.opacity) * Math.min(1, dt * 18);
        q.sp.scale.setScalar(0.7 + q.sp.material.opacity * 0.5);
      });

      // 놀래키기 ① 관측창: 불 끄고 발광 신호를 8초쯤 보고 있으면, 창에 그것이 붙어 있어요
      if (glowOn && dir.z < -0.75 && !s.windowSeen) {
        s.glowWatch += dt;
        if (s.glowWatch > 8) {
          s.windowSeen = true;
          windowThing.visible = true; windowThing.material.opacity = ctx.scare ? 1 : 0.35;
          windowThing.position.y = 1.5; ctx.sound.play('bang'); sfx.knock(1, 1); sfx.scream();
          let t = 0;
          ctx.anim((d) => { t += d; windowThing.position.y -= d * (t > 0.8 ? 0.7 : 0.05); windowThing.material.opacity = Math.max(0, (ctx.scare ? 1 : 0.35) - Math.max(0, t - 0.8) * 0.4); if (t > 3.2) { windowThing.visible = false; return true; } return false; });
        }
      }
      // 놀래키기 ③ 문풀: 난간에서 수면을 3초 내려다보면 얼굴이 떠올라요
      if (!s.poolSeen && Math.hypot(p.x - POOL.x, p.z - POOL.z) < 2.7 && dir.y < -0.45) {
        s.poolLook += dt;
        if (s.poolLook > 3) { s.poolSeen = true; showPoolFace(); }
      } else if (Math.hypot(p.x - POOL.x, p.z - POOL.z) >= 2.7) s.poolLook = 0;
      poolWater.material.normalMap.offset.x = waterNormal.offset.x * -1.3;

      // 놀래키기 ② 복도 끝에 서 있는 것: 불이 꺼진 통로에서, 손전등이 깜빡일 때마다 다가와요.
      //   정면으로 비추고 있으면 움직이지 않아요. 너무 가까이 오면 달려들어요.
      const st = s.stalker;
      st.cool -= dt;
      const corr = CORRIDORS.find((k) => inside(M[k], p, 0.2)) || null;
      const corrOk = corr && (corr !== 'ecor' || s.drained) && !s.power.light && ctx.scare;
      if (!st.on && corrOk && st.cool <= 0) {
        const m = M[corr], along = corr === 'wcor' || corr === 'ecor' ? 'x' : 'z';
        const a0 = along === 'x' ? m.x0 : m.z0, a1 = along === 'x' ? m.x1 : m.z1, pa = along === 'x' ? p.x : p.z;
        const far = Math.abs(pa - a0) > Math.abs(pa - a1) ? a0 + 0.6 : a1 - 0.6;
        if (Math.abs(far - pa) > 4) {
          st.on = true; st.flick = 2 + rnd() * 2; st.corr = corr;
          if (along === 'x') stalker.position.set(far, 1.1, (m.z0 + m.z1) / 2); else stalker.position.set((m.x0 + m.x1) / 2, 1.1, far);
          stalker.visible = true; sfx.groan(0.4);
        }
      }
      if (st.on) {
        stalker.lookAt(p.x, 1.1, p.z);
        const dist = Math.hypot(stalker.position.x - p.x, stalker.position.z - p.z);
        v.set(stalker.position.x - p.x, 0, stalker.position.z - p.z).normalize();
        const looking = dir.x * v.x + dir.z * v.z > 0.94;
        st.flick -= dt;
        if (st.flick <= 0) {
          torch.intensity = 0; flickerAll(0);
          later(130, () => { torch.intensity = TORCH; });
          st.flick = 2.2 + rnd() * 2.4;
          if (!looking) { stalker.position.x -= v.x * 1.7; stalker.position.z -= v.z * 1.7; sfx.knock(1, 0.35); }
          else sfx.growl();
        }
        if (dist < 1.7) { st.on = false; stalker.visible = false; st.cool = 70; s.o2 = Math.max(1, s.o2 - 8); scareLunge(); }
        else if (!corrOk || corr !== st.corr) { st.on = false; stalker.visible = false; st.cool = 20; }
      }
      if (lungeT > 0) {
        lungeT -= dt;
        lunge.visible = lungeT > 0;
        lunge.position.set((Math.random() - 0.5) * 0.012, (Math.random() - 0.5) * 0.012, -0.2);
        const k = 1 + (0.6 - lungeT) * 0.5; lunge.scale.multiplyScalar(k);
      }

      // 배경 음악: 어둠 · 산소 · 그것과의 거리
      const near = s.stalker.on ? Math.max(0, Math.min(1, 1 - (Math.hypot(stalker.position.x - p.x, stalker.position.z - p.z) - 1.7) / 7)) : 0;
      sfx.music(dt, { dark: !s.power.light, low: Math.max(0, (30 - s.o2) / 30), near });

      // 소리: 선체를 두드리는 소리가 내가 있는 쪽에서 나요, 물방울, 소나
      knockT -= dt;
      if (knockT <= 0) { if (rnd() < 0.6) sfx.knock(2 + Math.floor(rnd() * 3), 0.55); else sfx.groan(0.5); knockT = 18 + rnd() * 26; }
      dripT -= dt;
      if (dripT <= 0) { sfx.drip(); dripT = 2 + rnd() * 5; }
      // 「?」는 기지 둘레를 천천히 돌면서 조금씩 다가와요 (한 바퀴 약 2분 40초)
      thing.d = Math.max(0.3, 0.92 - time / 1500); if (!s.launching) thing.a = (thing.a + dt * 0.04) % (Math.PI * 2);
      if ((room === 'comms' || room === 'pod' || room === 'ccor') && drawSonar(dt) && room !== 'ccor') sfx.ping();
      icT += dt;
      if (icT > 2.6 && icN < icLines.length && (room === 'comms' || room === 'ccor')) { icT = 0; icN++; ctx.sound.play('tick'); }
      if (room === 'comms') drawIntercom();
    },
    dispose() {
      timers.forEach(clearTimeout);
      clearInterval(pauseWatch);
      sfx.close();
      owned.forEach((t) => t.dispose && t.dispose());
      delete window.__deep;
    },
  };
}

export default {
  id: 'deep-station',
  level: '최상',
  name: '심해 기지 7',
  desc: '공포 · 산소 · 전력 3칸 · 모듈 8개 · 퍼즐 12개 · 80분+ · 힌트 1번',
  ready: true,
  scary: true,
  goal: '탈출정을 띄워 수면으로',
  maxHints: 1,
  room: { minX: -18, maxX: 28, minZ: -4, maxZ: 20 },
  spawn: { x: -16.2, z: -0.6, yaw: Math.PI / 2 },
  rooms: Object.values(M).map((m) => ({ name: m.name, x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 })),
  build,
};
