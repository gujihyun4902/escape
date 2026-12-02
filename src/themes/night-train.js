// 난이도 상 — 한밤의 침대열차 (열차 6칸 · 방 9개 · 퍼즐 10개 · 공포 아님)
// 지도: x 열차 뒤(−24, 전망칸) → 앞(+24, 기관실) · z 북(−, 달려가는 쪽을 보고 왼쪽 창) ↔ 남(+, 오른쪽 창)
// 칸: 전망칸 −24~−17 · 침대칸 −16.1~−6.1(남쪽에 1·2·3호실) · 식당칸 −5.2~3.8 · 짐칸 4.7~11.7 · 승무원칸 12.6~18.6 · 기관실 19.5~24
// 열차는 가만히 있고 창밖이 뒤로 흘러가요. 같은 밤을 한 바퀴(2km, 약 2분)씩 돌아요:
//   터널(0~240m, 그 칸은 불이 꺼져요) → 은하역(420) → 솔숲역(720) → 새벽역(1020, 혼자 불 켜진 역) → 갈대역(1320)
//   → 신호등 다섯(1700~1940) → 다시 터널
//
// ⓪ 2호실(시작): 베개 밑 승차권 조각 "제 12…" + 침대 밑 조각 "…07 열차 · 도착 새벽"(앉아야 보여요) → 문 1207
//    (창턱의 지난 승차권 0912는 미끼)
// 갈래 A — 기관실 열쇠
// ① 식당칸 2번 탁자 밑 영수증(00:40 · 커피×2 · 케이크×1 · 홍차는 지움, 앉아야 보여요) + 칠판 메뉴(커피 1,200 · 케이크 2,300,
//    자정이 지나면 음료 한 잔에 +500) → 금전등록기 5700 → 짐칸 열쇠 (4700·7100은 틀림)
// ② 짐칸 문패 "출입 번호는 터널 뒤에 오는 역 차례대로" + 창밖 역 이름판(은하·솔숲·새벽·갈대) + 터널 속에서만 빛나는
//    상자 숫자(은하 6 · 솔숲 3 · 새벽 8 · 갈대 1, 물안개 4 · 달맞이 9는 미끼) → 차장실 문 6381
// ③ 승무원칸 무전기 빨간 불 모스 부호(····· / ··−−− / −−−−·) + 전망칸 전신 부호표 → 열쇠함 529 → 기관실 열쇠
// 갈래 B — 비상 제동 준비
// ④ 침대칸 예약표(1번 23:30 · 2번 00:10 · 3번 00:30 취소 · 4번 01:20) + 바 안내판 "밤 열두 시 지난 예약 자리에만 등"
//    → 식당칸 탁자등 2·4번만 켜기(처음엔 1번만 켜져 있어요) → 찬장 → 1호실 열쇠
// ⑤ 1호실 별자리 도감(번호) + 손님 메모(달려가는 쪽을 보고 왼쪽 먼저, 몸을 낮춰서 봄) + 창밖 하늘
//    → 북쪽(왼쪽) 사슴자리 7 · 남쪽(오른쪽) 고래자리 5 → 트렁크 75 → 3호실 열쇠
// ⑥ 3호실 기관사 제복 주머니 안전핀 + 운전 수첩(제동 레버 = 터널 앞 신호등 차례, 초록 올림 · 빨강 내림 · 노랑 빼기)
// 합류 — 기관실
// ⑦ 기관실 문(기관실 열쇠) → 비상 제동에 안전핀 꽂기
// ⑧ 신호등 초록·빨강·노랑·빨강·초록 → 제동 레버 ▲▼▼▲. 맞았는지는 비상 제동을 당겨야 알아요(틀리면 압력이 빠져 약 18초 기다려요).
// ⑨ 새벽역 승강장이 앞에 보일 때(역 가운데가 열차 가운데보다 6~135m 앞) 비상 제동 → 새벽역에 서고 하늘이 밝아지며 탈출.
//    다른 곳에서 당기면 섰다가 다시 달려요(한 바퀴 기다리기).
import { canvasTexture, mat, box, cylinder, hitBox, labelPlane, tween, slide } from '../kit.js';
import { builder, keyMesh } from '../build.js';

let THREE;   // build()에서 ctx.THREE를 받아요

// ---------- 열차 크기 ----------
const HS = 2.45;          // 옆벽 높이 (여기서부터 둥근 천장)
const ARCH = 0.42;        // 천장 가운데가 더 올라가는 높이
const PEAK = HS + ARCH;
const HW = 1.45;          // 옆벽 가운데 줄 (안쪽 폭 2.8m)
const WT = 0.1;           // 옆벽 두께
const IN = HW - WT / 2;   // 옆벽 안쪽 면
const DZ = -0.8;          // 칸 사이 문이 있는 줄 (북쪽 복도 쪽)

const CARS = [
  { id: 'obs', name: '전망칸', x0: -24, x1: -17 },
  { id: 'sleeper', name: '침대칸', x0: -16.1, x1: -6.1 },
  { id: 'dining', name: '식당칸', x0: -5.2, x1: 3.8 },
  { id: 'baggage', name: '짐칸', x0: 4.7, x1: 11.7 },
  { id: 'crew', name: '승무원칸', x0: 12.6, x1: 18.6 },
  { id: 'cab', name: '기관실', x0: 19.5, x1: 24 },
];

// ---------- 창밖 ----------
const LOOP = 2000;                        // 한 바퀴 (m)
const TUNNEL = { from: 0, to: 240 };
const STATIONS = [
  { name: '은하', en: 'EUNHA', at: 420, prev: '물안개', next: '솔숲' },
  { name: '솔숲', en: 'SOLSUP', at: 720, prev: '은하', next: '새벽' },
  { name: '새벽', en: 'SAEBYEOK', at: 1020, prev: '솔숲', next: '갈대', open: true },
  { name: '갈대', en: 'GALDAE', at: 1320, prev: '새벽', next: '달맞이' },
];
const SIGNALS = [{ at: 1700, c: 'g' }, { at: 1760, c: 'r' }, { at: 1820, c: 'y' }, { at: 1880, c: 'r' }, { at: 1940, c: 'g' }];
const DAWN_AT = 1020;
const START_TP = 330;                     // 처음엔 은하역에 다가가고 있어요
const GY = -1.1;                          // 땅 높이 (열차 바닥이 0)
const LEVERS = [true, false, false, true];
// 창밖 별자리 (보이는 그대로의 모양, 오른쪽 +, 위 +, 단위: 도). 도감 그림도 같은 점을 써요.
const SKY = {
  north: { u: 0.75, el: 17, pts: [[-7, -2], [-4, 0], [-1, -1], [2, 1], [3.5, 4.5], [1.5, 7], [5.5, 7.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]] },
  south: { u: 0.25, el: 16, pts: [[-8, 1], [-5, -1.5], [-1, -2.2], [3, -1], [5.5, 1.5], [7.5, 4], [4.5, 3.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]] },
};

const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const seeded = (seed) => { let v = seed; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
let rnd = seeded(7);
// 선로 위치 p에 있는 물건이 지금(tp) 열차 기준 어디에 있는지 (−1000 ~ 1000)
function wrap(p, tp) { let x = ((p - tp) % LOOP + LOOP) % LOOP; if (x > LOOP / 2) x -= LOOP; return x; }
// 역 근처에서는 천천히 지나가요 (이름판을 읽을 수 있게)
function speedAt(tp) {
  let v = 24;
  for (const st of STATIONS) { const d = Math.abs(wrap(st.at, tp)); if (d < 170) v = Math.min(v, 7 + 17 * smooth((d - 35) / 135)); }
  return v;
}

export default {
  id: 'night-train',
  level: '상',
  name: '한밤의 침대열차',
  desc: '열차 6칸 · 방 9개 · 퍼즐 10개 · 창밖이 단서 · 70~100분',
  ready: true,
  goal: '새벽역에서 내리기',
  ambient: 'clocktower',
  maxHints: 1,
  room: { minX: -24, maxX: 24, minZ: -HW, maxZ: HW },
  spawn: { x: -12.5, z: 0.15, yaw: Math.PI },
  rooms: [
    { name: '1호실', x0: -16.1, x1: -13.7, z0: -0.3, z1: HW },
    { name: '2호실', x0: -13.7, x1: -11.3, z0: -0.3, z1: HW },
    { name: '3호실', x0: -11.3, x1: -8.9, z0: -0.3, z1: HW },
    { name: '침대칸 복도', x0: -16.1, x1: -6.1, z0: -HW, z1: HW },
    ...CARS.map((c) => ({ name: c.name, x0: c.x0, x1: c.x1, z0: -HW, z1: HW })),
    { name: '연결 통로', x0: -24, x1: 24, z0: -HW, z1: HW },
  ],
  build,
};

// ---------- 무늬 ----------
function grain(g, w, h, base, line, n = 70, vertical = false) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    g.strokeStyle = line.replace('A', (0.05 + rnd() * 0.18).toFixed(2));
    g.lineWidth = 0.6 + rnd() * 1.6;
    g.beginPath();
    const o = rnd() * (vertical ? w : h), amp = 1 + rnd() * 4, fr = 0.01 + rnd() * 0.03, ph = rnd() * 6;
    for (let t = 0; t <= (vertical ? h : w); t += 6) {
      const d = o + Math.sin(t * fr + ph) * amp;
      if (vertical) { if (t === 0) g.moveTo(d, t); else g.lineTo(d, t); } else { if (t === 0) g.moveTo(t, d); else g.lineTo(t, d); }
    }
    g.stroke();
  }
}

function makeTextures() {
  const T = {};
  // 마호가니 판벽 (아래 벽)
  T.panel = canvasTexture(256, 218, (g, w, h) => {
    grain(g, w, h, '#4A1C0E', 'rgba(20,6,2,A)', 60);
    g.fillStyle = 'rgba(120,48,22,.25)'; g.fillRect(22, 26, w - 44, h - 48);
    g.strokeStyle = 'rgba(255,190,140,.16)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(22, h - 22); g.lineTo(22, 26); g.lineTo(w - 22, 26); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.45)';
    g.beginPath(); g.moveTo(w - 22, 26); g.lineTo(w - 22, h - 22); g.lineTo(22, h - 22); g.stroke();
    g.fillStyle = '#B48A45'; g.fillRect(0, 6, w, 4);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 10, w, 10);
  });
  T.wood = canvasTexture(256, 256, (g, w, h) => grain(g, w, h, '#561F10', 'rgba(25,8,3,A)', 80, true));
  T.woodH = canvasTexture(256, 256, (g, w, h) => grain(g, w, h, '#5A2412', 'rgba(25,8,3,A)', 80));
  // 창 위 크림색 벽지
  T.cream = canvasTexture(256, 160, (g, w, h) => {
    g.fillStyle = '#D9C7A2'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(150,110,60,.13)';
    for (let y = 18; y < h - 20; y += 40) for (let x = (y / 40) % 2 ? 0 : 32; x < w + 32; x += 64) {
      g.beginPath(); g.ellipse(x, y, 7, 13, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x - 10, y + 6, 5, 8, -0.7, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x + 10, y + 6, 5, 8, 0.7, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#B48A45'; g.fillRect(0, h - 9, w, 3);
  });
  T.ceiling = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#D6C5A2'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,90,50,.08)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h, 2, 2);
  });
  T.carpet = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#4E0F18'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6E2026'; g.lineWidth = 6;
    for (let i = -w; i < w * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
    g.fillStyle = '#A07A38';
    for (let x = 0; x <= w; x += 64) for (let y = 0; y <= h; y += 64) { g.beginPath(); g.arc(x + 32, y, 4, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  });
  T.green = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#26402F'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 1, 2); }
  });
  T.velvet = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#5C1620'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
  });
  T.plank = canvasTexture(256, 256, (g, w, h) => {
    const cols = ['#5E4329', '#664A2E', '#573D25', '#6B4E31'];
    for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.fillRect(0, i * 32, w, 32); }
    for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(30,18,8,${0.1 + rnd() * 0.2})`; g.lineWidth = 1; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd() * 4 - 2); g.stroke(); }
    g.fillStyle = '#21160C'; for (let i = 0; i <= 8; i++) g.fillRect(0, i * 32 - 1, w, 2);
    g.fillStyle = '#2A2A2A'; for (let i = 0; i < 8; i++) { g.fillRect(12, i * 32 + 14, 3, 3); g.fillRect(w - 16, i * 32 + 14, 3, 3); }
  });
  T.lino = canvasTexture(128, 128, (g, w, h) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#24392F' : '#C9BFA3'; g.fillRect(x * 32, y * 32, 32, 32); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  });
  T.crewWall = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#D7CFB6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#35503F'; g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#B48A45'; g.fillRect(0, h * 0.62 - 3, w, 3);
  });
  T.plate = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#34373B'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) {
      g.fillStyle = 'rgba(255,255,255,.12)'; g.save(); g.translate(x + 4, y + 8); g.rotate(0.7); g.fillRect(-5, -1.5, 10, 3); g.restore();
    }
  });
  T.bellows = canvasTexture(128, 64, (g, w, h) => {
    for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#0C0B0A'); gr.addColorStop(0.5, '#2A2623'); gr.addColorStop(1, '#0C0B0A'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
  });
  T.linen = canvasTexture(64, 64, (g, w, h) => { g.fillStyle = '#EFEBE2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.04})`; g.fillRect(rnd() * w, rnd() * h, 2, 1); } });
  T.blanket = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#6A1B22'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#B48A45'; g.fillRect(0, 18, w, 4); g.fillRect(0, 26, w, 2);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  });
  T.cabWall = canvasTexture(64, 64, (g, w, h) => { g.fillStyle = '#2C3034'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, w, 2); });
  return T;
}

// 종이에 쓴 글 (승차권, 메모, 수첩 …) 텍스처
function paperTex(w, h, bg, draw) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2B1D14'; g.textBaseline = 'alphabetic';
    draw(g, w, h);
  });
}

// 별자리 그리기 (도감 그림). cx, cy: 가운데, k: 1도에 몇 픽셀
function drawConstellation(g, c, cx, cy, k) {
  const P = c.pts.map(([x, y]) => [cx + x * k, cy - y * k]);
  g.strokeStyle = 'rgba(200,215,255,.55)'; g.lineWidth = 2;
  c.lines.forEach(([a, b]) => { g.beginPath(); g.moveTo(...P[a]); g.lineTo(...P[b]); g.stroke(); });
  P.forEach(([x, y]) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, 10); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(220,230,255,.8)'); rg.addColorStop(1, 'rgba(160,190,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
  });
}

function build(ctx) {
  THREE = ctx.THREE;
  const { scene, sound } = ctx;
  rnd = seeded(7);
  const T = makeTextures();
  const B = builder(ctx, { H: PEAK + 0.05, T: 0.08 });

  // ---------- 퍼즐 상태 ----------
  const s = {
    pillow: false, room2: false, register: false, lamps: false, trunk: false, pinGot: false,
    pin: false, brake: 'idle', pressure: 6.2, decel: 0.9, stopT: 0, done: false,
  };
  let tp = START_TP, speed = speedAt(START_TP), time = 0, dawnT = 0;
  let timeScale = 1;   // 자동 점검에서만 열차를 빨리 돌려요
  const waits = [];   // 게임 시간으로 재는 타이머 (멈추면 같이 멈춰요)
  const after = (sec, fn) => waits.push({ t: sec, fn });
  let lastStatus = '';

  // 크기에 맞춰 무늬를 반복하는 재질 (같은 크기는 같이 써요)
  const matCache = new Map();
  function tm(name, rx, ry, opts = {}) {
    const key = name + '|' + rx.toFixed(2) + '|' + ry.toFixed(2) + '|' + JSON.stringify(opts);
    if (matCache.has(key)) return matCache.get(key);
    const t = T[name].clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, ...opts });
    matCache.set(key, m);
    return m;
  }

  const lamps = [];       // { car, light | glows, base } 터널에서 꺼지는 등
  const glowPaint = [];   // 터널에서만 보이는 야광 숫자
  const swing = [];       // 흔들리는 물건
  const blinkers = [];    // 깜빡이는 불빛
  const gauges = [];

  const brass = mat('#C49A52', { metalness: 0.85, roughness: 0.32 });
  const darkMetal = mat('#2A2C30', { metalness: 0.6, roughness: 0.45 });
  const blackMetal = mat('#151618', { metalness: 0.5, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#8FA8C0', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const lampShade = (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, roughness: 0.6, side: THREE.DoubleSide });

  // 둥근 천장 (안쪽에서 보여요)
  const archR = (HW * HW + ARCH * ARCH) / (2 * ARCH);
  const archA = Math.asin(HW / archR);
  const archY = PEAK - archR;
  function arch(x0, x1, material, r = archR) {
    const g = new THREE.CylinderGeometry(r, r, x1 - x0, 28, 1, true, Math.PI / 2 - archA, archA * 2);
    g.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(g, material);
    m.position.set((x0 + x1) / 2, archY, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  // 옆벽 + 창. side −1 = 북쪽(왼쪽) 벽, +1 = 남쪽(오른쪽) 벽. wins: [{ at, w, y0, y1 }]
  function sideWall(x0, x1, side, wins, look = {}) {
    const zc = side * HW;
    const lower = look.lower || 'panel', upper = look.upper || 'cream', pier = look.pier || 'wood';
    const tile = look.tile || 1;
    const piece = (a, b, y0, y1, name) => {
      if (b - a < 0.005 || y1 - y0 < 0.005) return;
      box(scene, b - a, y1 - y0, WT, tm(name, (b - a) / tile, name === 'plank' || name === 'crewWall' ? (y1 - y0) / HS : 1), (a + b) / 2, (y0 + y1) / 2, zc);
    };
    let cur = x0;
    wins.slice().sort((p, q) => p.at - q.at).forEach((w) => {
      const a = w.at - w.w / 2, b = w.at + w.w / 2, y0 = w.y0 ?? 0.85, y1 = w.y1 ?? 1.85;
      piece(cur, a, 0, HS, pier);
      piece(a, b, 0, y0, lower);
      piece(a, b, y1, HS, upper);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w.w, y1 - y0), glassMat);
      gl.position.set(w.at, (y0 + y1) / 2, zc);
      scene.add(gl);
      const fz = side * (IN - 0.012);
      const fm = look.frame || brass;
      box(scene, w.w + 0.06, 0.04, 0.03, fm, w.at, y1 + 0.01, fz, false);
      box(scene, 0.04, y1 - y0, 0.03, fm, a - 0.01, (y0 + y1) / 2, fz, false);
      box(scene, 0.04, y1 - y0, 0.03, fm, b + 0.01, (y0 + y1) / 2, fz, false);
      box(scene, 0.03, y1 - y0, 0.02, fm, w.at, (y0 + y1) / 2, side * HW, false);   // 가운데 창살
      if (!look.noSill) box(scene, w.w + 0.12, 0.035, 0.16, tm('woodH', 1, 0.2), w.at, y0 - 0.017, side * (IN - 0.08));
      cur = b;
    });
    piece(cur, x1, 0, HS, pier);
    ctx.collider(x0, x1, zc - WT / 2 - 0.02, zc + WT / 2 + 0.02);
    if (!look.plain) {
      box(scene, x1 - x0, 0.1, 0.02, tm('woodH', (x1 - x0) / 2, 0.2), (x0 + x1) / 2, 0.05, side * (IN - 0.01), false);
      box(scene, x1 - x0, 0.05, 0.04, brass, (x0 + x1) / 2, HS - 0.03, side * (IN - 0.02), false);
    }
  }

  // 창 양옆에 묶어 둔 커튼
  function curtain(x, side, h = 1.25, color = 'velvet', top = 1.92) {
    box(scene, 0.16, h, 0.06, tm(color, 0.6, 1), x, top - h / 2, side * (IN - 0.06), false);
    box(scene, 0.18, 0.03, 0.08, brass, x, top - h * 0.55, side * (IN - 0.06), false);
  }

  // 벽등 (튤립 모양 갓)
  function sconce(x, y, side, car) {
    const z = side * (IN - 0.02);
    box(scene, 0.07, 0.14, 0.02, brass, x, y, z, false);
    const arm = cylinder(scene, 0.008, 0.008, 0.16, brass, x, y + 0.03, z - side * 0.08, 8);
    arm.rotation.x = Math.PI / 2;
    const shadeM = lampShade('#F6D9A8');
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, 0.11, 16, 1, true), shadeM);
    sh.position.set(x, y + 0.09, z - side * 0.16);
    scene.add(sh);
    lamps.push({ car, glows: [shadeM], base: 1.2 });
  }

  // 천장 둥근 등
  function domeLamp(x, car, color = '#FFF0D0') {
    const m = new THREE.MeshStandardMaterial({ color, emissive: '#FFD49A', emissiveIntensity: 1.3, roughness: 0.4 });
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m);
    d.position.set(x, PEAK - 0.02, 0);
    scene.add(d);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 6, 24), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, PEAK - 0.025, 0);
    scene.add(ring);
    lamps.push({ car, glows: [m], base: 1.3 });
  }

  function carLight(x, z, car, intensity = 8, color = 0xffc890, dist = 7.5) {
    const l = new THREE.PointLight(color, intensity, dist, 1.7);
    l.position.set(x, PEAK - 0.35, z);
    scene.add(l);
    lamps.push({ car, light: l, base: intensity });
    return l;
  }

  // 칸 사이 연결 통로 (주름막). 몸 반지름이 0.3m라 문(DW)과 통로(GW)를 넉넉히 둬요
  const DW = 1.0, GW = 0.6;
  function gangway(x0, x1) {
    B.floor(x0, DZ - GW - 0.02, x1, DZ + GW + 0.02, mat('#1B1A19', { roughness: 0.9 }));
    box(scene, x1 - x0, 0.06, GW * 2 + 0.04, mat('#1B1A19'), (x0 + x1) / 2, 2.12, DZ, false);
    box(scene, x1 - x0, 2.1, 0.06, tm('bellows', 1, 1), (x0 + x1) / 2, 1.05, DZ - GW, false);
    box(scene, x1 - x0, 2.1, 0.06, tm('bellows', 1, 1), (x0 + x1) / 2, 1.05, DZ + GW, false);
    ctx.collider(x0 - 0.05, x1 + 0.05, DZ - GW - 0.06, DZ - GW + 0.03);
    ctx.collider(x0 - 0.05, x1 + 0.05, DZ + GW - 0.03, DZ + GW + 0.06);
    box(scene, x1 - x0 + 0.2, 0.015, DW - 0.1, mat('#4A4A48', { metalness: 0.7, roughness: 0.4 }), (x0 + x1) / 2, 0.008, DZ, false);
  }

  // 칸 끝벽 (북쪽 복도 줄에 문). label: 잠긴 문 앞(−x 쪽)에 붙이는 이름
  function endWall(x, material, open = 1, lock = null, label = null) {
    B.wall('z', x, -HW, HW, material, [{ at: DZ, w: DW, h: 2.05 }]);
    const d = B.door({ axis: 'z', at: DZ, fixed: x, w: DW, h: 2.05, material: tm('wood', DW, 1), opensTo: '+x', startOpen: open, lock, title: lock && lock.title });
    box(scene, 0.06, 0.05, DW + 0.1, brass, x - 0.05, 2.07, DZ, false);
    if (label) {
      const p = labelPlane(label, 0.34, 0.12, { bg: '#C49A52', color: '#2A1A0A', size: 70, font: "'Jua'" });
      p.position.set(DW / 2, 1.72, 0.03);
      d.hinge.add(p);
    }
    return d;
  }

  // 바닥, 천장, 천장 갈비대
  function carBase(c, floorName, ceilName = 'ceiling', ribMat = brass) {
    const len = c.x1 - c.x0;
    const fm = floorName === 'carpet' ? tm('carpet', len, 2.9) : floorName === 'plank' ? tm('plank', len / 2, 1.45) : floorName === 'lino' ? tm('lino', len / 1.2, 2.4) : tm('plate', len, 2.9, { metalness: 0.6, roughness: 0.5 });
    B.floor(c.x0, -HW, c.x1, HW, fm);
    arch(c.x0, c.x1, tm(ceilName, len / 2, 1, { side: THREE.DoubleSide }));
    for (let x = c.x0 + 0.5; x < c.x1 - 0.3; x += 1.1) arch(x - 0.025, x + 0.025, ribMat, archR - 0.02).castShadow = false;
  }

  // 벽에 거는 판 + 읽기
  function wallNote(tex, w, h, x, y, z, face, frame, name, label, text) {
    const p = B.plate(tex, w, h, x, y, z, face, frame);
    p.name = name;
    B.readable(p, label, text);
    return p;
  }

  // 눕혀 둔 종이 (탁자·바닥·창턱 위)
  function flatPaper(tex, w, h, x, y, z, rot, name) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    p.rotation.x = -Math.PI / 2; p.rotation.z = rot;
    p.position.set(x, y, z);
    p.name = name;
    scene.add(p);
    hitBox(p, w + 0.04, h + 0.04, 0.03);
    return p;
  }

  // 객실 미닫이문 (복도 쪽, 열리면 서쪽으로 밀려요)
  function compDoor(at, lock, title) {
    const g = new THREE.Group(); g.position.set(at, 0, -0.36); scene.add(g);
    box(g, 0.72, 2.0, 0.04, tm('wood', 0.7, 2), 0, 1.0, 0);
    box(g, 0.5, 0.6, 0.045, new THREE.MeshStandardMaterial({ color: '#E8DCC0', emissive: '#7A5A30', emissiveIntensity: 0.25, roughness: 0.3 }), 0, 1.45, 0);
    box(g, 0.56, 0.66, 0.05, brass, 0, 1.45, -0.003).scale.set(1, 1, 0.5);
    box(g, 0.03, 0.22, 0.06, brass, 0.3, 1.05, 0);
    [0.35, 0.45, 0.55, 0.65].forEach((y) => box(g, 0.5, 0.025, 0.05, tm('woodH', 0.5, 0.1), 0, y, -0.005));
    const col = ctx.collider(at - 0.36, at + 0.36, -0.38, -0.24);
    const d = { isOpen: false, group: g };
    function open() {
      if (d.isOpen) return;
      d.isOpen = true;
      col.off = true;
      sound.play('door');
      ctx.anim(slide(g.position, 'x', at - 0.74, 0.9));
    }
    d.open = open;
    ctx.interact(g, { prompt: () => d.isOpen ? null : '문 열기', use: () => B.tryUnlock(lock, title, open) });
    return d;
  }

  const locked = {};   // 칸 끝 잠긴 문 (짐칸, 차장실, 기관실)

  // ═════════ 전망칸 (맨 뒤) ═════════
  {
    const c = CARS[0], car = 'obs';
    carBase(c, 'carpet');
    sideWall(c.x0, c.x1, -1, [{ at: -22.4, w: 1.6, y0: 0.7, y1: 2.05 }, { at: -20.3, w: 1.6, y0: 0.7, y1: 2.05 }, { at: -18.4, w: 1.1, y0: 0.7, y1: 2.05 }]);
    sideWall(c.x0, c.x1, 1, [{ at: -22.4, w: 1.6, y0: 0.7, y1: 2.05 }, { at: -20.3, w: 1.6, y0: 0.7, y1: 2.05 }]);
    // 뒷벽: 커다란 전망창
    B.wall('z', c.x0, -HW, HW, tm('wood', 3, 3), [{ at: 0, w: 2.3, h: 2.2 }]);
    box(scene, 0.1, 0.62, 2.3, tm('panel', 2.3, 1), c.x0, 0.31, 0);
    ctx.collider(c.x0 - 0.06, c.x0 + 0.06, -1.2, 1.2);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.58), glassMat);
    back.rotation.y = Math.PI / 2; back.position.set(c.x0, 1.41, 0); scene.add(back);
    [-0.77, 0, 0.77].forEach((z) => box(scene, 0.04, 1.6, 0.035, brass, c.x0 + 0.07, 1.41, z, false));
    box(scene, 0.04, 0.035, 2.34, brass, c.x0 + 0.07, 2.2, 0, false);
    box(scene, 0.04, 0.035, 2.34, brass, c.x0 + 0.07, 0.62, 0, false);
    box(scene, 0.18, 0.04, 2.4, tm('woodH', 1, 0.3), c.x0 + 0.1, 0.6, 0);
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#F2C97A', emissive: '#C88A3A', emissiveIntensity: 0.5, transparent: true, opacity: 0.55 }));
    fan.rotation.y = Math.PI / 2; fan.position.set(c.x0 + 0.06, 2.25, 0); scene.add(fan);
    lamps.push({ car, glows: [fan.material], base: 0.5 });
    endWall(c.x1, tm('wood', 3, 3));
    // 둥근 깔개
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshStandardMaterial({ map: canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#1E2A44'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#B48A45'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#B48A45';
      for (let i = 0; i < 8; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -80); g.lineTo(10, -50); g.lineTo(0, -20); g.lineTo(-10, -50); g.fill(); g.restore(); }
      g.beginPath(); g.arc(128, 128, 12, 0, Math.PI * 2); g.fill();
    }), roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(-21.4, 0.005, 0); rug.receiveShadow = true; scene.add(rug);
    // 안락의자 두 개 (뒷창을 봐요)
    const chair = (x, z, rot) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
      const v = tm('velvet', 1, 1);
      box(g, 0.72, 0.42, 0.7, v, 0, 0.21, 0);
      box(g, 0.72, 0.62, 0.16, v, 0, 0.62, 0.3);
      box(g, 0.14, 0.24, 0.7, v, -0.33, 0.52, 0); box(g, 0.14, 0.24, 0.7, v, 0.33, 0.52, 0);
      box(g, 0.66, 0.08, 0.6, v, 0, 0.46, -0.04);
      [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(([a, b]) => cylinder(g, 0.02, 0.015, 0.06, brass, a, 0.03, b, 8));
      ctx.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
    };
    chair(-22.5, -0.65, Math.PI / 2 + 0.25);
    chair(-22.5, 0.65, Math.PI / 2 - 0.25);
    // 둥근 탁자 + 탁자등
    const tg = new THREE.Group(); tg.position.set(-23.25, 0, 0); scene.add(tg);
    cylinder(tg, 0.28, 0.28, 0.03, tm('woodH', 1, 1), 0, 0.6, 0, 28);
    cylinder(tg, 0.03, 0.05, 0.58, brass, 0, 0.3, 0, 10);
    cylinder(tg, 0.18, 0.2, 0.02, brass, 0, 0.01, 0, 20);
    ctx.collider(-23.55, -22.95, -0.3, 0.3);
    const tl = lampShade('#F3C98C');
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.14, 20, 1, true), tl); shade.position.set(-23.25, 0.88, 0); scene.add(shade);
    cylinder(scene, 0.008, 0.008, 0.2, brass, -23.25, 0.72, 0, 8);
    cylinder(scene, 0.05, 0.06, 0.02, brass, -23.25, 0.625, 0, 14);
    lamps.push({ car, glows: [tl], base: 1.4 });
    // 남쪽 긴 소파
    const v2 = tm('green', 2, 1);
    box(scene, 2.0, 0.42, 0.62, v2, -19.6, 0.21, 1.05); box(scene, 2.0, 0.5, 0.14, v2, -19.6, 0.66, 1.32);
    box(scene, 2.0, 0.05, 0.66, tm('woodH', 2, 0.2), -19.6, 0.02, 1.05);
    ctx.collider(-20.6, -18.6, 0.72, HW);
    // 책장 (앞쪽 벽, 남쪽)
    const shelf = new THREE.Group(); shelf.position.set(c.x1 - 0.2, 0, 0.75); shelf.rotation.y = -Math.PI / 2; scene.add(shelf);
    const sw = tm('wood', 1, 1);
    box(shelf, 1.2, 1.5, 0.04, sw, 0, 0.75, -0.16); box(shelf, 0.04, 1.5, 0.36, sw, -0.6, 0.75, 0); box(shelf, 0.04, 1.5, 0.36, sw, 0.6, 0.75, 0);
    [0.02, 0.4, 0.78, 1.16, 1.5].forEach((y) => box(shelf, 1.2, 0.03, 0.36, sw, 0, y, 0));
    const bookCols = ['#6B1E1E', '#1F3A5A', '#2E4A2E', '#7A5A2A', '#3A2A4A', '#8A6A3A', '#2A2A2A'];
    [0.05, 0.43, 0.81].forEach((y, row) => {
      let x = -0.56;
      while (x < 0.5) { const w = 0.03 + rnd() * 0.04, h = 0.24 + rnd() * 0.1; box(shelf, w, h, 0.22, mat(bookCols[Math.floor(rnd() * 7)], { roughness: 0.8 }), x + w / 2, y + h / 2, 0.02, false); x += w + 0.004; if (row === 1 && x > 0.05 && x < 0.1) x += 0.2; }
    });
    ctx.collider(c.x1 - 0.42, c.x1, 0.12, 1.38);
    // 축음기 (책장 위)
    const gram = new THREE.Group(); gram.position.set(c.x1 - 0.22, 1.53, 1.05); scene.add(gram);
    box(gram, 0.32, 0.14, 0.32, tm('woodH', 1, 1), 0, 0.07, 0);
    cylinder(gram, 0.13, 0.13, 0.01, mat('#111'), 0, 0.145, 0, 24);
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.015, 0.42, 24, 1, true), mat('#B88A3E', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }));
    horn.position.set(-0.08, 0.38, -0.12); horn.rotation.set(-0.5, 0, 0.6); gram.add(horn);
    // ③ 전신 부호표 (책장 위 벽) — 무전기 불빛을 읽는 표
    const codes = ['·−−−−', '··−−−', '···−−', '····−', '·····', '−····', '−−···', '−−−··', '−−−−·', '−−−−−'];
    wallNote(canvasTexture(400, 520, (g, w, h) => {
      g.fillStyle = '#EFE4C8'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5A3A1A'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#3A2410'; g.font = "40px 'Jua'"; g.textAlign = 'center'; g.fillText('전신 숫자 부호', w / 2, 66);
      g.font = "34px 'Jua'";
      codes.forEach((cd, i) => {
        const y = 118 + i * 40;
        g.textAlign = 'left'; g.fillText(String((i + 1) % 10), 60, y);
        let x = 130;
        [...cd].forEach((t) => { if (t === '·') { g.beginPath(); g.arc(x + 6, y - 11, 7, 0, Math.PI * 2); g.fill(); x += 24; } else { g.fillRect(x, y - 16, 34, 10); x += 46; } });
      });
    }), 0.5, 0.65, c.x1 - 0.07, 1.95, 0.62, '-x', tm('wood', 0.5, 0.5), 'morseChart', '부호표 보기',
    '전신 숫자 부호  (· 짧게  − 길게)\n\n1  · − − − −\n2  · · − − −\n3  · · · − −\n4  · · · · −\n5  · · · · ·\n6  − · · · ·\n7  − − · · ·\n8  − − − · ·\n9  − − − − ·\n0  − − − − −');
    // 망원경 (뒷창 북쪽) — 렌즈가 깨져 있어요
    const tel = new THREE.Group(); tel.position.set(-23.3, 0, -1.0); scene.add(tel);
    [0, 2.1, 4.2].forEach((a) => { const leg = cylinder(tel, 0.012, 0.012, 1.25, mat('#3A2A1A'), Math.cos(a) * 0.18, 0.6, Math.sin(a) * 0.18, 6); leg.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28); });
    const tube = cylinder(tel, 0.045, 0.06, 0.75, brass, 0, 1.3, 0, 18); tube.rotation.z = Math.PI / 2 + 0.2;
    hitBox(tel, 0.5, 0.5, 0.5, 0, 1.3, 0);
    B.look(tel, '망원경 보기', '렌즈에 금이 가서 아무것도 안 보여요. 별은 맨눈으로 봐야겠어요.');
    carLight(-20.5, 0, car, 6);
    sconce(-21.35, 1.75, -1, car); sconce(-19.25, 1.75, -1, car); sconce(-21.35, 1.75, 1, car);
    [-23.29, -21.51, -21.19, -19.41, -19.04, -17.76].forEach((x) => curtain(x, -1, 1.5, 'velvet', 2.1));
    [-23.29, -21.51, -21.19, -19.41].forEach((x) => curtain(x, 1, 1.5, 'velvet', 2.1));
  }

  // ═════════ 침대칸 (1·2·3호실 + 복도) ═════════
  const compDoors = [];
  {
    const c = CARS[1], car = 'sleeper';
    carBase(c, 'carpet');
    sideWall(c.x0, c.x1, -1, [-15.2, -13.0, -10.8, -8.6, -6.9].map((at) => ({ at, w: 0.95 })));
    sideWall(c.x0, c.x1, 1, [{ at: -14.9, w: 1.15 }, { at: -12.5, w: 1.15 }, { at: -10.1, w: 1.15 }, { at: -7.3, w: 0.6, y0: 1.2, y1: 1.85 }]);
    endWall(c.x0, tm('wood', 3, 3));
    endWall(c.x1, tm('wood', 3, 3));
    // 객실 칸막이 (복도 쪽 벽, 미닫이문 자리)
    const doorsAt = [-14.15, -11.75, -9.35];
    B.wall('x', -0.3, c.x0, -8.9, (len) => tm('panel', len, 3.4), doorsAt.map((at) => ({ at, w: 0.72, h: 2.02 })));
    [-13.7, -11.3, -8.9].forEach((x) => B.wall('z', x, -0.3, HW, tm('wood', 2, 3)));
    compDoors.push(compDoor(doorsAt[0], { key: 'room1Key' }, '1호실 문'));
    compDoors.push(compDoor(doorsAt[1], { code: ['1207'], title: '2호실 문' }, '2호실 문'));
    compDoors.push(compDoor(doorsAt[2], { key: 'room3Key' }, '3호실 문'));
    compDoors[1].group.name = 'door2';
    ['1호실', '2호실', '3호실'].forEach((t, i) => B.sign(t, doorsAt[i], 2.2, -0.39, '-z', 0.34, 0.12, { bg: '#C49A52', color: '#2A1A0A', size: 70 }));
    // 객실마다: 다리 달린 침대(밑이 비어 있어요), 벽등, 짐 선반
    const rooms = [-14.9, -12.5, -10.1];
    const pillows = [];
    rooms.forEach((cx, i) => {
      const bed = new THREE.Group(); bed.position.set(cx, 0, 1.0); scene.add(bed);
      const wood = tm('wood', 2, 0.4);
      box(bed, 1.95, 0.1, 0.78, wood, 0, 0.37, 0);
      [[-0.94, -0.36], [0.94, -0.36], [-0.94, 0.36], [0.94, 0.36]].forEach(([a, b]) => box(bed, 0.06, 0.32, 0.06, wood, a, 0.16, b));
      box(bed, 1.95, 0.08, 0.03, wood, 0, 0.36, -0.385, false);
      box(bed, 1.9, 0.16, 0.72, tm('linen', 2, 1), 0, 0.5, 0);
      box(bed, 1.3, 0.06, 0.74, tm('blanket', 1.5, 1), 0.28, 0.59, 0);
      const pillow = new THREE.Group(); pillow.position.set(cx - 0.68, 0.62, 1.02); scene.add(pillow);
      box(pillow, 0.42, 0.12, 0.5, tm('linen', 1, 1), 0, 0, 0);
      pillows.push(pillow);
      ctx.collider(cx - 1.0, cx + 1.0, 0.62, HW);
      sconce(cx - 0.95, 1.6, 1, car);
      const rack = new THREE.Group(); rack.position.set(cx, 2.2, -0.05); scene.add(rack);
      box(rack, 1.6, 0.02, 0.38, brass, 0, 0, 0.15);
      for (let k = -0.7; k <= 0.71; k += 0.14) box(rack, 0.01, 0.01, 0.38, brass, k, -0.01, 0.15, false);
    });

    // ── 2호실: 내 가방, 승차권 두 조각, 지난 승차권(미끼), 문 안내판 ──
    {
      const cx = rooms[1];
      const bag = new THREE.Group(); bag.position.set(cx + 0.2, 2.21, 0.12); scene.add(bag);
      box(bag, 0.55, 0.3, 0.3, mat('#6A4A2A', { roughness: 0.7 }), 0, 0.15, 0);
      box(bag, 0.56, 0.05, 0.31, mat('#3A2414'), 0, 0.2, 0);
      cylinder(bag, 0.012, 0.012, 0.2, brass, 0, 0.33, 0, 6).rotation.z = Math.PI / 2;
      const ticketTex = (left) => paperTex(240, 160, '#E9D9A8', (g, w, h) => {
        g.fillStyle = '#7A1E1E'; g.fillRect(0, 0, w, 30);
        g.fillStyle = '#F4ECDA'; g.font = "22px 'Jua'";
        if (left) g.fillText('침대 승차권', 12, 22);
        g.fillStyle = '#2B1D14'; g.font = "30px 'Jua'";
        if (left) { g.fillText('제 12', 14, 78); g.font = "18px 'Gowun Dodum'"; g.fillText('밤 열차', 14, 116); }
        else { g.fillText('07 열차', 10, 70); g.font = "20px 'Gowun Dodum'"; g.fillText('2호실 · 아래칸', 10, 104); g.fillText('도착 · 새벽', 10, 136); }
        // 찢긴 가장자리
        g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out';
        g.beginPath();
        const ex = left ? w : 0;
        g.moveTo(ex, 0);
        for (let y = 0; y <= h; y += 10) g.lineTo(ex + (left ? -1 : 1) * (6 + rnd() * 12), y);
        g.lineTo(ex, h); g.fill();
        g.globalCompositeOperation = 'source-over';
      });
      // 베개 밑 조각 (베개를 들춰야 보여요)
      const halfA = flatPaper(ticketTex(true), 0.15, 0.1, cx - 0.68, 0.585, 0.95, 0.25, 'ticketA');
      halfA.material.transparent = true;
      halfA.visible = false;
      B.readable(halfA, '승차권 조각 보기', '찢어진 승차권 조각\n\n침대 승차권\n제 12…\n밤 열차\n\n(오른쪽 반이 찢겨 나갔어요)');
      const pillow = pillows[1];
      pillow.name = 'pillow2';
      ctx.interact(pillow, {
        prompt: () => s.pillow ? null : '베개 들추기',
        use: () => {
          s.pillow = true;
          sound.play('click');
          halfA.visible = true;
          ctx.anim(tween(pillow, 'position', 'z', 1.22, 0.8));
          ctx.anim(tween(pillow, 'position', 'y', 0.7, 0.3));
          ctx.anim(tween(pillow, 'rotation', 'x', -0.6, 2));
        },
      });
      // 침대 밑 조각 (앉아야 보여요)
      const halfB = flatPaper(ticketTex(false), 0.15, 0.1, cx + 0.25, 0.004, 0.74, -0.4, 'ticketB');
      halfB.material.transparent = true;
      B.readable(halfB, '승차권 조각 보기', '찢어진 승차권 조각\n\n…07 열차\n2호실 · 아래칸\n도착 · 새벽\n\n(왼쪽 반이 찢겨 나갔어요)');
      // 창턱의 지난 승차권 (미끼)
      const old = flatPaper(paperTex(240, 160, '#D8D0BE', (g, w, h) => {
        g.fillStyle = '#4A5568'; g.fillRect(0, 0, w, 30);
        g.fillStyle = '#F4ECDA'; g.font = "22px 'Jua'"; g.fillText('침대 승차권', 12, 22);
        g.fillStyle = '#2B1D14'; g.font = "28px 'Jua'"; g.fillText('제 0912 열차', 14, 70);
        g.font = "19px 'Gowun Dodum'"; g.fillText('3호실 · 위칸 · 도착 갈대', 14, 104); g.fillText('11월 2일', 14, 134);
        g.strokeStyle = 'rgba(160,30,30,.75)'; g.lineWidth = 4; g.beginPath(); g.arc(196, 112, 32, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(160,30,30,.85)'; g.font = "20px 'Jua'"; g.textAlign = 'center'; g.fillText('사용함', 196, 119);
      }), 0.15, 0.1, cx + 0.3, 0.856, 1.3, 0.15, 'oldTicket');
      B.readable(old, '승차권 보기', '침대 승차권\n\n제 0912 열차\n3호실 · 위칸 · 도착 갈대\n11월 2일\n\n(빨간 "사용함" 도장이 찍혀 있어요)');
      // 문 안쪽 안내판
      wallNote(canvasTexture(320, 190, (g, w, h) => {
        g.fillStyle = '#2B2220'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#B48A45'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#F2D68A'; g.font = "28px 'Jua'"; g.textAlign = 'center'; g.fillText('객실 문 안내', w / 2, 52);
        g.fillStyle = '#F4ECDA'; g.font = "21px 'Gowun Dodum'";
        g.fillText('밤에는 밖에서 잠가 둡니다.', w / 2, 100); g.fillText('안에서 열 때는', w / 2, 132); g.fillText('열차 번호 네 자리', w / 2, 162);
      }), 0.24, 0.14, -12.4, 1.35, -0.25, '+z', brass, 'doorPlate', '안내판 읽기', '객실 문 안내\n\n밤에는 밖에서 잠가 둡니다.\n안에서 열 때는 문 옆 숫자판에 열차 번호 네 자리를 누르세요.');
    }

    // ── 1호실: 별 보는 손님 (별자리 도감, 메모, 트렁크) ──
    {
      const cx = rooms[0];
      const atlas = [
        { name: '왕관자리', n: 3, pts: [[-6, 0], [-4, 4], [-2, 1], [0, 5], [2, 1], [4, 4], [6, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
        { name: '사슴자리', n: 7, ...SKY.north },
        { name: '물병자리', n: 4, pts: [[-3, -5], [3, -5], [3, 2], [1.5, 4], [1.5, 6.5], [-1.5, 6.5], [-1.5, 4], [-3, 2]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
        { name: '고래자리', n: 5, ...SKY.south },
        { name: '활자리', n: 9, pts: [[-1, -6.5], [2, -4], [3, 0], [2, 4], [-1, 6.5], [-6, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [5, 2]] },
        { name: '등잔자리', n: 2, pts: [[-3, -4], [3, -4], [4.5, -0.5], [0, 1.5], [-4.5, -0.5], [0, 6]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5]] },
      ];
      const poster = B.plate(canvasTexture(1200, 840, (g, w, h) => {
        g.fillStyle = '#121A30'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(200,215,255,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
        g.strokeStyle = '#B48A45'; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24);
        g.fillStyle = '#F2D68A'; g.font = "56px 'Jua'"; g.textAlign = 'center'; g.fillText('별자리 도감', w / 2, 86);
        atlas.forEach((a, i) => {
          const col = i % 3, row = Math.floor(i / 3);
          const cx2 = 210 + col * 390, cy2 = 290 + row * 360;
          drawConstellation(g, a, cx2, cy2, 15);
          g.fillStyle = '#E8E2D0'; g.font = "34px 'Jua'"; g.textAlign = 'center'; g.fillText(a.name, cx2, cy2 + 150);
          g.fillStyle = '#B48A45'; g.beginPath(); g.arc(cx2 - 150, cy2 - 120, 30, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#121A30'; g.font = "40px 'Jua'"; g.fillText(String(a.n), cx2 - 150, cy2 - 106);
        });
      }), 0.9, 0.63, c.x0 + 0.05, 1.5, 0.5, '+x', tm('wood', 0.5, 0.5));
      poster.name = 'atlas';
      B.look(poster, '도감 보기', '별자리 그림마다 번호가 적혀 있어요.');
      // 손님 메모 (침대 위)
      const memo = flatPaper(paperTex(240, 300, '#F4EEDC', (g) => {
        g.font = "22px 'Gowun Dodum'";
        ['오늘 밤 창밖에', '도감 속 별자리 둘.', '', '달려가는 쪽을 보고', '왼쪽 창에 하나,', '오른쪽 창에 하나.', '', '트렁크는 왼쪽 먼저.'].forEach((l, i) => g.fillText(l, 18, 40 + i * 32));
      }), 0.16, 0.2, cx + 0.15, 0.625, 0.8, 0.4, 'starMemo');
      B.readable(memo, '메모 읽기', '별 보는 손님의 메모\n\n오늘 밤 창밖에 도감 속 별자리가 둘 떴다.\n달려가는 쪽을 보고 왼쪽 창에 하나, 오른쪽 창에 하나.\n서서 보면 창틀에 가려서, 몸을 낮추고 올려다봐야 보였다.\n\n트렁크 번호는 왼쪽 별자리 번호 먼저.');
      // 트렁크 (서쪽 벽 앞, 뚜껑이 열려요)
      const tx = c.x0 + 0.29, tz = 0.15;
      const trunk = new THREE.Group(); trunk.position.set(tx, 0, tz); scene.add(trunk);
      const leather = mat('#4A2E1E', { roughness: 0.65 });
      const strap = mat('#2A1A10');
      box(trunk, 0.5, 0.03, 0.7, leather, 0, 0.05, 0);
      box(trunk, 0.03, 0.4, 0.7, leather, -0.235, 0.23, 0); box(trunk, 0.03, 0.4, 0.7, leather, 0.235, 0.23, 0);
      box(trunk, 0.5, 0.4, 0.03, leather, 0, 0.23, -0.335); box(trunk, 0.5, 0.4, 0.03, leather, 0, 0.23, 0.335);
      [-0.2, 0.2].forEach((z) => box(trunk, 0.51, 0.41, 0.04, strap, 0, 0.23, z, false));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(trunk, 0.05, 0.05, 0.05, brass, a * 0.23, 0.05, b * 0.33, false));
      const lid = new THREE.Group(); lid.position.set(-0.25, 0.43, 0); trunk.add(lid);
      box(lid, 0.5, 0.06, 0.7, leather, 0.25, 0.03, 0);
      [-0.2, 0.2].forEach((z) => box(lid, 0.51, 0.065, 0.04, strap, 0.25, 0.03, z, false));
      box(lid, 0.02, 0.08, 0.1, brass, 0.505, -0.02, 0, false);   // 자물쇠
      ctx.collider(tx - 0.25, tx + 0.25, tz - 0.35, tz + 0.35);
      hitBox(lid, 0.5, 0.2, 0.7, 0.25, 0, 0);
      lid.name = 'trunkLid';
      const key3 = keyMesh('#9AA0A8', 0.9); key3.position.set(0.02, 0.08, 0.05); key3.rotation.y = 0.6; trunk.add(key3); key3.name = 'room3Key';
      key3.visible = false;
      B.item(key3, { id: 'room3Key', name: '3호실 열쇠', icon: '🗝️' });
      ctx.interact(lid, {
        prompt: () => s.trunk ? null : '열기',
        use: () => B.tryUnlock({ code: ['75'], title: '트렁크' }, '트렁크', () => {
          s.trunk = true; key3.visible = true; sound.play('creak');
          ctx.anim(tween(lid, 'rotation', 'z', 1.35, 1.6));
          lid.children.forEach((o) => { if (o.material && o.material.visible === false) o.visible = false; });
        }),
      });
    }

    // ── 3호실: 기관사의 방 (제복, 운전 수첩) ──
    {
      const cx = rooms[2];
      const ux = -11.3 + 0.2, uz = 0.2;
      const uni = new THREE.Group(); uni.position.set(ux, 0, uz); scene.add(uni);
      box(uni, 0.04, 0.04, 0.12, brass, -0.16, 1.9, 0, false);
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 0.95, 12), mat('#1E2A3E', { roughness: 0.9 }));
      coat.position.set(0, 1.35, 0); coat.castShadow = true; uni.add(coat);
      box(uni, 0.36, 0.05, 0.05, mat('#1E2A3E'), 0, 1.82, 0, false);
      [0.0, 0.2, 0.4].forEach((y) => cylinder(uni, 0.012, 0.012, 0.01, brass, 0.2, 1.1 + y, 0, 8).rotation.z = Math.PI / 2);
      box(uni, 0.02, 0.12, 0.16, mat('#16202E'), 0.19, 1.05, 0.06, false);   // 주머니
      const cap = cylinder(uni, 0.13, 0.12, 0.08, mat('#1E2A3E'), 0, 1.93, 0, 18); cap.castShadow = false;
      box(uni, 0.005, 0.02, 0.08, brass, 0.125, 1.93, 0, false);
      hitBox(uni, 0.45, 1.0, 0.45, 0, 1.35, 0);
      ctx.collider(ux - 0.2, ux + 0.22, uz - 0.18, uz + 0.18);
      uni.name = 'uniform';
      ctx.interact(uni, {
        prompt: () => s.pinGot ? null : '주머니 뒤지기',
        use: () => { s.pinGot = true; ctx.inv.add({ id: 'pin', name: '안전핀', icon: '📍' }); },
      });
      const book = flatPaper(paperTex(260, 180, '#2A3A30', (g, w) => {
        g.strokeStyle = '#C49A52'; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, 160);
        g.fillStyle = '#E8D9A8'; g.font = "30px 'Jua'"; g.textAlign = 'center'; g.fillText('운전 수첩', w / 2, 80); g.font = "18px 'Gowun Dodum'"; g.fillText('기관사', w / 2, 118);
      }), 0.2, 0.14, cx + 0.15, 0.625, 0.82, -0.3, 'handbook');
      B.readable(book, '수첩 읽기', '기관사 운전 수첩\n\n· 제동 레버 1~4번은 터널 바로 앞 신호등을 지나는 차례대로 맞춘다.\n  초록은 올리고, 빨강은 내린다. 노랑은 세지 않는다.\n· 비상 제동은 안전핀을 꽂아야 걸린다. 한 번 당기면 압력이 다시 찰 때까지 기다린다.\n· 서지 않는 역에 세우려면, 그 역 승강장이 앞에 보이자마자 비상 제동. 늦으면 지나친다.');
    }

    // 복도: 손잡이 막대, 접이 의자, 벽등, 커튼
    const rail = cylinder(scene, 0.015, 0.015, c.x1 - c.x0 - 0.4, brass, (c.x0 + c.x1) / 2, 1.05, -(IN - 0.1), 8);
    rail.rotation.z = Math.PI / 2;
    [-15.2, -13.0, -10.8, -8.6].forEach((x) => { box(scene, 0.36, 0.04, 0.26, tm('velvet', 0.5, 0.5), x + 1.1, 0.5, -1.22); box(scene, 0.3, 0.3, 0.02, brass, x + 1.1, 0.35, -IN + 0.01, false); });
    [-14.1, -11.9, -9.7].forEach((x) => sconce(x, 1.75, -1, car));
    [-15.2, -13.0, -10.8, -8.6, -6.9].forEach((x) => { curtain(x - 0.58, -1, 1.1); curtain(x + 0.58, -1, 1.1); });
    rooms.forEach((x) => { curtain(x - 0.66, 1, 1.15); curtain(x + 0.66, 1, 1.15); });
    // 세면 공간 (동쪽 끝): 세면대, 노선도, 예약표
    box(scene, 1.0, 0.85, 0.45, tm('wood', 1, 1), -7.55, 0.425, 1.2);
    box(scene, 1.04, 0.04, 0.5, mat('#D8D2C4', { roughness: 0.25 }), -7.55, 0.87, 1.2);
    cylinder(scene, 0.16, 0.12, 0.08, mat('#E8E4DA', { roughness: 0.2 }), -7.55, 0.86, 1.2, 20);
    cylinder(scene, 0.012, 0.012, 0.2, brass, -7.55, 1.0, 1.36, 8);
    ctx.collider(-8.1, -7.0, 0.95, HW);
    wallNote(canvasTexture(640, 320, (g, w, h) => {
      g.fillStyle = '#F1E6CC'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5A3A1A'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#2B1D14'; g.font = "38px 'Jua'"; g.textAlign = 'center'; g.fillText('밤 열차 노선도', w / 2, 56);
      const st = ['물안개', '은하', '솔숲', '새벽', '갈대', '달맞이'];
      g.strokeStyle = '#7A1E1E'; g.lineWidth = 10; g.beginPath(); g.moveTo(60, 170); g.lineTo(w - 60, 170); g.stroke();
      g.setLineDash([10, 8]); g.strokeStyle = '#2B1D14'; g.lineWidth = 4; g.beginPath(); g.moveTo(100, 150); g.lineTo(190, 150); g.stroke(); g.setLineDash([]);
      g.font = "16px 'Gowun Dodum'"; g.fillText('터널', 145, 140);
      st.forEach((n, i) => {
        const x = 70 + i * ((w - 140) / 5);
        g.fillStyle = n === '달맞이' ? '#7A1E1E' : '#F1E6CC'; g.beginPath(); g.arc(x, 170, 13, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#7A1E1E'; g.lineWidth = 5; g.stroke();
        g.fillStyle = '#2B1D14'; g.font = "26px 'Jua'"; g.fillText(n, x, 222);
      });
      g.font = "18px 'Gowun Dodum'"; g.fillText('종착 · 달맞이', w - 110, 266);
    }), 0.9, 0.45, -8.85, 1.7, 0.55, '+x', tm('wood', 0.5, 0.5), 'routeMap', '노선도 보기', '밤 열차 노선도\n\n물안개 ─ (터널) ─ 은하 ─ 솔숲 ─ 새벽 ─ 갈대 ─ 달맞이\n\n종착 · 달맞이');
    wallNote(canvasTexture(360, 440, (g, w) => {
      g.fillStyle = '#2B2220'; g.fillRect(0, 0, w, 440);
      g.strokeStyle = '#B48A45'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, 420);
      g.fillStyle = '#F2D68A'; g.font = "34px 'Jua'"; g.textAlign = 'center'; g.fillText('식당칸 예약', w / 2, 62);
      g.font = "24px 'Gowun Dodum'"; g.fillStyle = '#F4ECDA'; g.textAlign = 'left';
      [['1번', '23:30', '1호실'], ['2번', '00:10', '3호실'], ['3번', '00:30', '2호실'], ['4번', '01:20', '1호실']].forEach(([t, tm2, r], i) => {
        const y = 130 + i * 70;
        g.fillText(t + '  ' + tm2 + '  ' + r, 40, y);
        if (i === 2) { g.strokeStyle = '#E57A6E'; g.lineWidth = 3; g.beginPath(); g.moveTo(34, y - 8); g.lineTo(w - 40, y - 8); g.stroke(); g.fillStyle = '#E57A6E'; g.font = "20px 'Jua'"; g.fillText('취소', w - 90, y + 24); g.fillStyle = '#F4ECDA'; g.font = "24px 'Gowun Dodum'"; }
      });
    }), 0.36, 0.44, -6.15, 1.55, -0.1, '-x', brass, 'reserve', '예약표 보기', '식당칸 예약 (탁자 번호 · 시각 · 객실)\n\n1번  23:30  1호실\n2번  00:10  3호실\n3번  00:30  2호실   ← 줄로 지우고 "취소"\n4번  01:20  1호실');
    carLight(-13.0, -0.85, car, 5.5); carLight(-9.6, 0.6, car, 4.5, 0xffc890, 6.5);
    domeLamp(-14.6, car); domeLamp(-11.0, car); domeLamp(-7.4, car);
  }

  // ═════════ 식당칸 ═════════
  const tableLamps = [];
  let cupboard;
  {
    const c = CARS[2], car = 'dining';
    carBase(c, 'carpet');
    // 탁자는 칸 앞쪽 문에서 띄워 둬요 (문으로 들어와 바로 돌아설 자리)
    const T1 = -3.35, T2 = -0.95;
    const wins = [T1, T2, 1.1];
    sideWall(c.x0, c.x1, -1, wins.map((at) => ({ at, w: 1.2 })));
    sideWall(c.x0, c.x1, 1, [{ at: T1, w: 1.2 }, { at: T2, w: 1.2 }]);
    endWall(c.x0, tm('wood', 3, 3));
    endWall(c.x1, tm('wood', 3, 3));
    wins.forEach((x) => { curtain(x - 0.66, -1); curtain(x + 0.66, -1); });
    [T1, T2].forEach((x) => { curtain(x - 0.66, 1); curtain(x + 0.66, 1); });
    // ④ 탁자 4개 (번호패, 탁자등). 처음엔 1번 등만 켜져 있어요
    const tables = [{ n: 1, x: T1, side: -1 }, { n: 2, x: T2, side: -1 }, { n: 3, x: T1, side: 1 }, { n: 4, x: T2, side: 1 }];
    tables.forEach(({ n, x, side }) => {
      const z = side * 0.98;
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      box(g, 0.95, 0.03, 0.75, tm('linen', 1, 1), 0, 0.74, 0);
      box(g, 0.97, 0.1, 0.77, tm('linen', 1, 0.3), 0, 0.69, 0, false);
      cylinder(g, 0.05, 0.08, 0.6, brass, 0, 0.32, 0, 12);
      cylinder(g, 0.24, 0.26, 0.03, brass, 0, 0.015, 0, 20);
      [-0.25, 0.25].forEach((dx) => {
        cylinder(g, 0.11, 0.09, 0.015, mat('#F4F1EA', { roughness: 0.2 }), dx, 0.763, -side * 0.08, 24);
        const gl = cylinder(g, 0.03, 0.024, 0.1, new THREE.MeshStandardMaterial({ color: '#CFE0EA', transparent: true, opacity: 0.35, roughness: 0.05 }), dx + 0.1, 0.81, side * 0.15, 14); gl.castShadow = false;
        box(g, 0.02, 0.005, 0.16, brass, dx - 0.15, 0.758, -side * 0.08, false);
      });
      const card = labelPlane(String(n), 0.08, 0.06, { bg: '#F7EED8', color: '#7A1E1E', size: 150, weight: 'bold', font: "'Jua'" });
      card.position.set(0.32, 0.79, -side * 0.28); card.rotation.y = side > 0 ? Math.PI : 0; g.add(card);
      const lampG = new THREE.Group(); lampG.position.set(0, 0.755, side * 0.24); g.add(lampG);
      cylinder(lampG, 0.05, 0.06, 0.02, brass, 0, 0.01, 0, 14);
      cylinder(lampG, 0.008, 0.008, 0.24, brass, 0, 0.13, 0, 8);
      const sm = lampShade('#F2B48A');
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 0.12, 20, 1, true), sm);
      shade.position.y = 0.3; lampG.add(shade);
      hitBox(lampG, 0.24, 0.42, 0.24, 0, 0.2, 0);
      const st = { on: n === 1, sm, n };
      const apply = () => { sm.emissiveIntensity = st.on ? 1.3 : 0.02; sm.color.set(st.on ? '#F2B48A' : '#8A6A5A'); };
      apply();
      lampG.name = 'lamp' + n;
      ctx.interact(lampG, {
        prompt: () => st.on ? '등 끄기' : '등 켜기',
        use: () => {
          st.on = !st.on; apply(); sound.play('click');
          if (!s.lamps && tableLamps.every((t) => t.on === (t.n === 2 || t.n === 4))) {
            s.lamps = true;
            after(0.6, () => { sound.play('unlock'); ctx.ui.toast('찬장 쪽에서 딸깍 소리가 났어요.'); });
          }
        },
      });
      tableLamps.push(st);
      [-1, 1].forEach((d) => {
        const ch = new THREE.Group(); ch.position.set(x + d * 0.72, 0, z); ch.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(ch);
        const v = tm('green', 1, 1);
        box(ch, 0.5, 0.08, 0.48, v, 0, 0.46, 0);
        box(ch, 0.5, 0.62, 0.08, v, 0, 0.8, 0.24);
        box(ch, 0.52, 0.06, 0.1, tm('woodH', 0.5, 0.1), 0, 1.13, 0.24);
        [[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]].forEach(([a, b]) => box(ch, 0.04, 0.44, 0.04, tm('wood', 0.1, 0.5), a, 0.22, b));
      });
      ctx.collider(x - 1.0, x + 1.0, side > 0 ? 0.55 : -HW, side > 0 ? HW : -0.55);
    });
    // ① 떨어진 영수증 (2번 탁자 밑, 앉아야 보여요)
    const receipt = flatPaper(paperTex(200, 320, '#F7F2E4', (g, w, h) => {
      g.font = "20px 'Gowun Dodum'"; g.textAlign = 'center';
      g.fillText('밤 열차 식당칸', w / 2, 34); g.fillText('00:40', w / 2, 62);
      g.textAlign = 'left'; g.fillText('커피 × 2', 20, 110); g.fillText('케이크 × 1', 20, 146); g.fillText('홍차 × 1', 20, 182);
      g.strokeStyle = '#2B1D14'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 176); g.lineTo(w - 16, 176); g.stroke();
      g.fillText('합계', 20, 236);
      g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 14) g.lineTo(x, 250 + (x / 14 % 2) * 14); g.lineTo(w, h); g.fill();
      g.globalCompositeOperation = 'source-over';
    }), 0.1, 0.16, T2 + 0.35, 0.004, -1.2, 0.7, 'receipt');
    receipt.material.transparent = true;
    B.readable(receipt, '영수증 보기', '밤 열차 식당칸 · 00:40\n\n커피 × 2\n케이크 × 1\n홍차 × 1   (줄로 지웠어요)\n\n합계 …… (찢겨 나갔어요)');
    // 바: 카운터, 의자, 술병 선반
    const bar = new THREE.Group(); bar.position.set(1.7, 0, 0.95); scene.add(bar);
    box(bar, 2.6, 1.0, 0.5, tm('panel', 2.6, 1.15), 0, 0.5, 0);
    box(bar, 2.7, 0.05, 0.6, mat('#2A1208', { roughness: 0.3 }), 0, 1.02, -0.02);
    box(bar, 2.7, 0.03, 0.03, brass, 0, 0.12, -0.27, false);
    ctx.collider(0.35, 3.05, 0.68, HW);
    for (let i = 0; i < 3; i++) {
      const sx = 0.8 + i * 0.85;
      cylinder(scene, 0.17, 0.17, 0.07, tm('velvet', 1, 1), sx, 0.72, 0.42, 18);
      cylinder(scene, 0.025, 0.025, 0.68, brass, sx, 0.35, 0.42, 8);
      cylinder(scene, 0.16, 0.18, 0.02, brass, sx, 0.01, 0.42, 16);
    }
    const shelfM = tm('woodH', 1, 0.2);
    [1.35, 1.75].forEach((y) => box(scene, 2.4, 0.03, 0.2, shelfM, 1.8, y, IN - 0.1));
    box(scene, 2.4, 0.9, 0.02, mat('#1A1410', { metalness: 0.6, roughness: 0.15 }), 1.8, 1.6, IN - 0.005, false);
    const bottleCols = ['#3E6A3A', '#7A2A1A', '#C49A40', '#2A3A6A', '#5A1A3A', '#D8C8A0'];
    [1.365, 1.765].forEach((y) => { for (let x = 0.7; x < 2.95; x += 0.17 + rnd() * 0.06) { const h = 0.2 + rnd() * 0.1; const bm = new THREE.MeshStandardMaterial({ color: bottleCols[Math.floor(rnd() * 6)], transparent: true, opacity: 0.8, roughness: 0.08, metalness: 0.1 }); cylinder(scene, 0.035, 0.035, h, bm, x, y + h / 2 + 0.015, IN - 0.1, 12); cylinder(scene, 0.012, 0.02, 0.06, bm, x, y + h + 0.045, IN - 0.1, 8); } });
    // ① 금전등록기 (5700이면 서랍이 열려요)
    const reg = new THREE.Group(); reg.position.set(2.65, 1.115, 0.95); reg.rotation.y = Math.PI; scene.add(reg);
    const regM = mat('#B8893E', { metalness: 0.85, roughness: 0.3 });
    box(reg, 0.36, 0.2, 0.3, regM, 0, 0.1, 0);
    const kb = box(reg, 0.36, 0.12, 0.16, regM, 0, 0.06, 0.2); kb.rotation.x = 0.45;
    box(reg, 0.3, 0.14, 0.05, regM, 0, 0.28, -0.08);
    const disp = labelPlane('00', 0.22, 0.08, { bg: '#1A1208', color: '#F2D68A', size: 70, font: "'Jua'" }); disp.position.set(0, 0.29, -0.054); reg.add(disp);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) cylinder(reg, 0.016, 0.016, 0.02, mat('#F4ECDA'), -0.12 + k * 0.08, 0.1 + r * 0.03, 0.16 + r * 0.05, 10).rotation.x = 0.45 + Math.PI / 2;
    // 서랍 받침 (양옆과 뒤) + 서랍
    box(reg, 0.02, 0.07, 0.32, regM, -0.18, -0.035, 0); box(reg, 0.02, 0.07, 0.32, regM, 0.18, -0.035, 0); box(reg, 0.36, 0.07, 0.02, regM, 0, -0.035, -0.15);
    const drawer = new THREE.Group(); reg.add(drawer);
    box(drawer, 0.33, 0.01, 0.3, mat('#5A4020'), 0, -0.065, 0, false);
    box(drawer, 0.34, 0.07, 0.02, regM, 0, -0.035, 0.16);
    box(drawer, 0.01, 0.05, 0.3, mat('#5A4020'), -0.16, -0.04, 0, false); box(drawer, 0.01, 0.05, 0.3, mat('#5A4020'), 0.16, -0.04, 0, false);
    box(drawer, 0.06, 0.015, 0.03, brass, 0, -0.03, 0.175, false);
    const bKey = keyMesh('#B08A3A', 0.8); bKey.position.set(-0.05, -0.05, 0.06); bKey.rotation.y = 0.4; drawer.add(bKey); bKey.name = 'baggageKey';
    bKey.visible = false;
    B.item(bKey, { id: 'baggageKey', name: '짐칸 열쇠', icon: '🔑' });
    const regHit = hitBox(reg, 0.4, 0.4, 0.5, 0, 0.12, 0.05);
    reg.name = 'register';
    ctx.interact(reg, {
      prompt: () => s.register ? null : '숫자판 누르기',
      use: () => ctx.ui.keypad({
        title: '금전등록기', length: 4, check: (code) => code === '5700',
        onSuccess: () => {
          s.register = true; regHit.visible = false; bKey.visible = true;
          sound.play('chime');
          disp.material.map = canvasTexture(176, 64, (g, w, h) => { g.fillStyle = '#1A1208'; g.fillRect(0, 0, w, h); g.fillStyle = '#F2D68A'; g.font = "44px 'Jua'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('5700', w / 2, h / 2 + 2); });
          disp.material.needsUpdate = true;
          ctx.anim(slide(drawer.position, 'z', 0.24, 0.6));
        },
      }),
    });
    // ④ 바 안내판
    const rule = wallNote(canvasTexture(400, 150, (g, w, h) => {
      g.fillStyle = '#F7EED8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#B48A45'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#2B1D14'; g.font = "24px 'Gowun Dodum'"; g.textAlign = 'center';
      g.fillText('밤 열두 시가 지난 예약 자리에만', w / 2, 62); g.fillText('등을 켜 둡니다.', w / 2, 100);
    }), 0.4, 0.15, 1.0, 1.12, 0.72, '-z', null, 'barRule', '안내판 읽기', '밤 열두 시가 지난 예약 자리에만 등을 켜 둡니다.\n— 식당칸 지배인');
    rule.rotation.x = 0.25;
    // ① 칠판 메뉴판 (동쪽 끝벽)
    wallNote(canvasTexture(480, 600, (g, w, h) => {
      g.fillStyle = '#1C2620'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.03})`; g.fillRect(rnd() * w, rnd() * h, 6, 2); }
      g.fillStyle = '#F4F0E6'; g.font = "52px 'Jua'"; g.textAlign = 'center'; g.fillText('메 뉴', w / 2, 80);
      g.strokeStyle = 'rgba(244,240,230,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 104); g.lineTo(w - 80, 104); g.stroke();
      g.font = "34px 'Jua'";
      [['커피', '1,200'], ['홍차', '900'], ['코코아', '1,500'], ['케이크', '2,300'], ['샌드위치', '3,100']].forEach(([a, b], i) => {
        g.textAlign = 'left'; g.fillText(a, 70, 170 + i * 62); g.textAlign = 'right'; g.fillText(b, w - 70, 170 + i * 62);
      });
      g.font = "20px 'Gowun Dodum'"; g.textAlign = 'center'; g.fillStyle = '#D8D0BC';
      g.fillText('자정이 지나면 음료는', w / 2, 520); g.fillText('한 잔에 500원씩 더 받아요', w / 2, 548);
    }), 0.8, 1.0, c.x1 - 0.05, 1.55, 0.55, '-x', tm('wood', 0.5, 0.5), 'menu', '메뉴판 보기', '메 뉴\n\n커피 1,200\n홍차 900\n코코아 1,500\n케이크 2,300\n샌드위치 3,100\n\n(아래 작은 글씨) 자정이 지나면 음료는 한 잔에 500원씩 더 받아요');
    // ④ 찬장 (북쪽 동편, 유리문) — 등을 맞추면 열려요. 안에 1호실 열쇠
    cupboard = B.cabinet({ x: 2.6, z: -1.18, w: 1.0, h: 1.0, d: 0.42, face: '+z', material: tm('wood', 1, 1), glass: true, shelves: [0.5], lock: { when: () => s.lamps, lockedText: '잠겨 있어요. 열쇠 구멍이 안 보여요.' } });
    cupboard.door.name = 'cupboardDoor';
    [0.08, 0.55].forEach((y) => { for (let i = 0; i < 5; i++) { if (y > 0.5 && i === 2) continue; const cup = cylinder(cupboard.inside, 0.04, 0.035, 0.08, mat('#F4F1EA', { roughness: 0.25 }), -0.36 + i * 0.18, y + 0.04, 0, 14); cup.castShadow = false; } });
    const key1 = keyMesh('#C9A54A', 0.8); key1.position.set(-0.06, 0.53, 0.05); key1.rotation.y = 0.5; cupboard.inside.add(key1); key1.name = 'room1Key';
    B.item(key1, { id: 'room1Key', name: '1호실 열쇠', icon: '🗝️', when: () => cupboard.isOpen });
    carLight(-2.5, 0, car, 6); carLight(1.8, 0, car, 5);
    domeLamp(-4.3, car); domeLamp(-2.5, car); domeLamp(-0.7, car); domeLamp(1.2, car); domeLamp(3.0, car);
    [-2.5, -0.1].forEach((x) => { sconce(x, 1.75, -1, car); });
    sconce(-2.5, 1.75, 1, car);
  }

  // ═════════ 짐칸 ═════════
  {
    const c = CARS[3], car = 'baggage';
    carBase(c, 'plank', 'plank', tm('wood', 1, 1));
    const look = { lower: 'plank', upper: 'plank', pier: 'plank', tile: 1.5, frame: darkMetal, plain: true, noSill: true };
    sideWall(c.x0, c.x1, -1, [6.0, 8.2, 10.4].map((at) => ({ at, w: 0.6, y0: 1.55, y1: 2.0 })), look);
    sideWall(c.x0, c.x1, 1, [6.0, 10.4].map((at) => ({ at, w: 0.6, y0: 1.55, y1: 2.0 })), look);
    box(scene, 1.6, 2.0, 0.06, tm('plank', 1.2, 1.4), 8.2, 1.0, IN - 0.03);
    box(scene, 1.8, 0.06, 0.08, darkMetal, 8.2, 2.05, IN - 0.05);
    [7.5, 8.9].forEach((x) => box(scene, 0.04, 1.9, 0.08, darkMetal, x, 1.0, IN - 0.07));
    locked.baggage = endWall(c.x0, tm('plank', 2, 2), 0, { key: 'baggageKey' }, '짐칸');
    endWall(c.x1, tm('plank', 2, 2));
    // ② 상자들 (역 이름, 터널 속에서만 보이는 야광 숫자)
    const crateTex = (name) => canvasTexture(256, 256, (g, w, h) => {
      grain(g, w, h, '#8A6A42', 'rgba(60,35,15,A)', 40);
      g.strokeStyle = '#5A3E20'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
      g.beginPath(); g.moveTo(14, 14); g.lineTo(w - 14, h - 14); g.stroke();
      g.fillStyle = 'rgba(30,20,10,.85)'; g.font = "64px 'Jua'"; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillRect(40, 92, w - 80, 74); g.fillStyle = '#D9C49A'; g.fillText(name, w / 2, 130);
    });
    const glowTex = (d) => canvasTexture(256, 256, (g, w, h) => {
      g.shadowColor = '#9CFF9C'; g.shadowBlur = 30; g.fillStyle = '#B8FFB0';
      g.font = "150px 'Jua'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d, w / 2, h / 2 + 8);
    });
    const crates = [
      { name: '은하', d: '6', x: 5.6, z: 0.95, s: 0.7, y: 0 },
      { name: '물안개', d: '4', x: 6.35, z: 1.0, s: 0.62, y: 0 },
      { name: '솔숲', d: '3', x: 5.6, z: 1.0, s: 0.55, y: 0.7 },
      { name: '달맞이', d: '9', x: 10.9, z: 0.9, s: 0.72, y: 0 },
      { name: '새벽', d: '8', x: 10.45, z: -1.02, s: 0.6, y: 0 },
      { name: '갈대', d: '1', x: 10.95, z: 0.95, s: 0.5, y: 0.72 },
    ];
    crates.forEach((k) => {
      const g = new THREE.Group(); g.position.set(k.x, k.y, k.z); scene.add(g);
      box(g, k.s, k.s, k.s, new THREE.MeshStandardMaterial({ map: crateTex(k.name), roughness: 0.85 }), 0, k.s / 2, 0);
      const face = k.z > 0 ? -1 : 1;
      const gm = new THREE.MeshBasicMaterial({ map: glowTex(k.d), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(k.s * 0.55, k.s * 0.55), gm);
      p.position.set(0, k.s * 0.42, face * (k.s / 2 + 0.004)); if (face < 0) p.rotation.y = Math.PI;
      g.add(p);
      glowPaint.push({ mat: gm, car });
      if (k.y === 0) ctx.collider(k.x - k.s / 2, k.x + k.s / 2, k.z - k.s / 2, k.z + k.s / 2);
      g.name = 'crate_' + k.name;
      B.look(g, '상자 살펴보기', k.name + '행 짐 상자예요. 겉면에 희미한 야광 칠 자국이 있어요.');
    });
    // 트렁크, 우편 자루, 빈 새장, 흔들리는 랜턴
    const trunk = (x, z, w, h, d, col) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      box(g, w, h, d, mat(col, { roughness: 0.6 }), 0, h / 2, 0);
      [-w * 0.3, w * 0.3].forEach((sx) => box(g, 0.05, h + 0.01, d + 0.01, mat('#3A2414'), sx, h / 2, 0));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.06, 0.06, 0.06, brass, a * (w / 2 - 0.02), h - 0.02, b * (d / 2 - 0.02), false));
      box(g, 0.08, 0.06, 0.02, brass, 0, h - 0.06, d / 2 + 0.005, false);
      ctx.collider(x - w / 2 - 0.02, x + w / 2 + 0.02, z - d / 2 - 0.02, z + d / 2 + 0.02);
      return g;
    };
    trunk(7.2, -1.05, 0.9, 0.5, 0.55, '#3A4A5A');
    trunk(7.2, -1.05, 0.75, 0.38, 0.48, '#6A2A22').position.y = 0.5;
    trunk(9.4, -1.1, 0.8, 0.55, 0.5, '#5A4426');
    [[9.1, 1.1], [9.55, 1.15], [9.3, 0.75]].forEach(([x, z], i) => {
      const sk = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 6, 12), mat(i === 1 ? '#5A4A32' : '#64553A', { roughness: 1 }));
      sk.position.set(x, 0.28, z); sk.rotation.z = i === 2 ? 1.3 : 0.1; sk.castShadow = true; scene.add(sk);
    });
    ctx.collider(8.85, 9.8, 0.5, HW);
    const cage = new THREE.Group(); cage.position.set(7.2, 0.88, -1.05); scene.add(cage);
    cylinder(cage, 0.16, 0.16, 0.02, brass, 0, 0.01, 0, 20);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cylinder(cage, 0.004, 0.004, 0.36, brass, Math.cos(a) * 0.15, 0.19, Math.sin(a) * 0.15, 4); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#C49A52', metalness: 0.8, roughness: 0.3, wireframe: true }));
    dome.position.y = 0.37; cage.add(dome);
    const pivot = new THREE.Group(); pivot.position.set(8.2, PEAK - 0.05, 0); scene.add(pivot);
    cylinder(pivot, 0.006, 0.006, 0.6, darkMetal, 0, -0.3, 0, 6);
    const lan = new THREE.Group(); lan.position.y = -0.72; pivot.add(lan);
    box(lan, 0.16, 0.02, 0.16, darkMetal, 0, 0.12, 0); box(lan, 0.18, 0.02, 0.18, darkMetal, 0, -0.12, 0);
    const lgm = new THREE.MeshStandardMaterial({ color: '#FFD08A', emissive: '#FFA040', emissiveIntensity: 1.6, transparent: true, opacity: 0.9 });
    box(lan, 0.12, 0.22, 0.12, lgm, 0, 0, 0, false);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(lan, 0.015, 0.24, 0.015, darkMetal, a * 0.07, 0, b * 0.07, false));
    const ll = new THREE.PointLight(0xffa860, 7, 7, 1.6); lan.add(ll);
    lamps.push({ car, light: ll, base: 7 }); lamps.push({ car, glows: [lgm], base: 1.6 });
    swing.push({ obj: pivot, amp: 0.09, speed: 1.3 });
    // ② 차장실 문패 (짐칸 앞쪽 벽)
    wallNote(canvasTexture(360, 200, (g, w) => {
      g.fillStyle = '#2E3A33'; g.fillRect(0, 0, w, 200); g.strokeStyle = '#C49A52'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, 188);
      g.fillStyle = '#F2D68A'; g.font = "40px 'Jua'"; g.textAlign = 'center'; g.fillText('차장실', w / 2, 58);
      g.fillStyle = '#E8E2D0'; g.font = "22px 'Gowun Dodum'"; g.fillText('출입 번호는', w / 2, 110); g.fillText('터널 뒤에 오는 역 차례대로', w / 2, 146);
    }), 0.42, 0.24, c.x1 - 0.05, 1.55, 0.05, '-x', brass, 'crewSign', '문패 읽기', '차장실\n\n출입 번호는 터널 뒤에 오는 역 차례대로');
  }

  // ═════════ 승무원칸 (차장실) ═════════
  let keyBox;
  {
    const c = CARS[4], car = 'crew';
    carBase(c, 'lino', 'ceiling', darkMetal);
    const look = { lower: 'crewWall', upper: 'crewWall', pier: 'crewWall', tile: 1.2, frame: darkMetal, plain: true };
    sideWall(c.x0, c.x1, -1, [{ at: 14.3, w: 1.0 }, { at: 16.6, w: 1.0 }], look);
    sideWall(c.x0, c.x1, 1, [{ at: 14.0, w: 1.0 }], look);
    locked.crew = endWall(c.x0, tm('crewWall', 2.4, 1.2), 0, { code: ['6381'], title: '차장실 문' }, '차장실');
    endWall(c.x1, tm('crewWall', 2.4, 1.2));
    // 책상 + 초록 갓 등 + 무전기 (북쪽 창 아래). 문으로 들어와 돌아설 자리를 비워 둬요
    const desk = new THREE.Group(); desk.position.set(14.3, 0, -1.08); scene.add(desk);
    box(desk, 1.4, 0.04, 0.6, tm('woodH', 1.4, 0.4), 0, 0.76, 0);
    box(desk, 0.45, 0.74, 0.56, tm('wood', 0.5, 0.8), -0.45, 0.37, 0); box(desk, 0.04, 0.74, 0.56, tm('wood', 0.1, 0.8), 0.66, 0.37, 0);
    [0.2, 0.45, 0.62].forEach((y) => box(desk, 0.1, 0.02, 0.02, brass, -0.45, y, 0.29, false));
    ctx.collider(13.55, 15.05, -HW, -0.76);
    const bl = new THREE.Group(); bl.position.set(-0.45, 0.78, -0.1); desk.add(bl);
    cylinder(bl, 0.07, 0.08, 0.02, brass, 0, 0.01, 0, 14); cylinder(bl, 0.008, 0.008, 0.28, brass, 0, 0.15, 0, 8);
    const gsm = new THREE.MeshStandardMaterial({ color: '#2E6A44', emissive: '#7AD08A', emissiveIntensity: 0.35, roughness: 0.25, side: THREE.DoubleSide });
    const gsg = new THREE.CylinderGeometry(0.06, 0.06, 0.26, 20, 1, false, 0, Math.PI); gsg.rotateZ(Math.PI / 2);
    const gs = new THREE.Mesh(gsg, gsm); gs.position.set(0, 0.29, 0.03); bl.add(gs);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), new THREE.MeshBasicMaterial({ color: '#FFE6B0' })); bulb.rotation.z = Math.PI / 2; bulb.position.set(0, 0.28, 0.03); bl.add(bulb);
    // ③ 무전기: 5 · 2 · 9 를 모스 부호로 되풀이해서 깜빡여요
    const radio = new THREE.Group(); radio.position.set(0.25, 0.78, -0.08); desk.add(radio);
    box(radio, 0.5, 0.3, 0.3, mat('#4A4A3E', { roughness: 0.6 }), 0, 0.15, 0);
    const grille = labelPlane('', 0.2, 0.18, { bg: '#2A2A24' }); grille.position.set(-0.12, 0.15, 0.152); radio.add(grille);
    for (let i = 0; i < 6; i++) box(radio, 0.18, 0.006, 0.004, mat('#111'), -0.12, 0.08 + i * 0.026, 0.153, false);
    [0.05, 0.15].forEach((x) => { cylinder(radio, 0.028, 0.028, 0.025, mat('#1A1A1A'), x, 0.12, 0.16, 16).rotation.x = Math.PI / 2; });
    const mlm = new THREE.MeshStandardMaterial({ color: '#5A1010', emissive: '#FF3A2A', emissiveIntensity: 0 });
    const mlamp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), mlm); mlamp.position.set(0.17, 0.23, 0.15); radio.add(mlamp);
    cylinder(radio, 0.004, 0.004, 0.5, darkMetal, 0.2, 0.55, -0.1, 6);
    radio.name = 'radio';
    B.look(radio, '무전기 살펴보기', '빨간 불이 짧게, 길게 깜빡여요. 같은 신호를 되풀이하는 것 같아요.');
    const seq = [];
    ['·····', '··−−−', '−−−−·'].forEach((d) => { [...d].forEach((t) => { seq.push([1, t === '·' ? 0.28 : 0.85]); seq.push([0, 0.3]); }); seq[seq.length - 1][1] = 1.5; });
    seq[seq.length - 1][1] = 3.5;
    blinkers.push({ seq, i: 0, t: 0, set: (on) => { mlm.emissiveIntensity = on ? 4 : 0; } });
    // ③ 열쇠함 (동쪽 끝벽 남쪽, 유리문) — 529. 빨간 꼬리표 열쇠가 기관실 열쇠
    keyBox = B.cabinet({ x: c.x1 - 0.14, y: 1.2, z: 0.65, w: 0.5, h: 0.6, d: 0.16, face: '-x', material: tm('wood', 0.5, 0.5), glass: true, collide: false, lock: { code: ['529'], title: '열쇠함' } });
    keyBox.door.name = 'keyBoxDoor';
    for (let i = 0; i < 6; i++) {
      const kx = -0.18 + (i % 3) * 0.18, ky = 0.42 - Math.floor(i / 3) * 0.22;
      cylinder(keyBox.inside, 0.006, 0.006, 0.04, brass, kx, ky, -0.02, 6).rotation.x = Math.PI / 2;
      if (i === 4) continue;
      const k = keyMesh(i === 0 ? '#C0392B' : '#B08A3A', 0.6); k.rotation.set(0, Math.PI / 2, Math.PI / 2); k.position.set(kx, ky - 0.07, 0.0); keyBox.inside.add(k);
      if (i === 0) {
        k.name = 'cabKey';
        B.item(k, { id: 'cabKey', name: '기관실 열쇠', icon: '🔑', when: () => keyBox.isOpen });
      } else {
        B.look(k, '열쇠 보기', ['짐칸 예비 열쇠', '화장실 열쇠', '창고 열쇠', '', '식당칸 열쇠', '침대칸 예비 열쇠'][i] + '라고 적혀 있어요. 지금은 필요 없어 보여요.');
      }
    }
    const tag = labelPlane('기관실', 0.12, 0.05, { bg: '#C0392B', color: '#FFF', size: 70, font: "'Jua'" }); tag.position.set(-0.18, 0.5, -0.05); keyBox.inside.add(tag);
    // 사물함 3개 (남쪽)
    [16.2, 16.75, 17.3].forEach((x, i) => {
      const g = new THREE.Group(); g.position.set(x, 0, IN - 0.25); scene.add(g);
      box(g, 0.52, 1.85, 0.48, mat('#3F5A4A', { metalness: 0.4, roughness: 0.5 }), 0, 0.925, 0);
      for (let k = 0; k < 5; k++) box(g, 0.3, 0.015, 0.01, mat('#22322A'), 0, 1.55 + k * 0.04, -0.245, false);
      box(g, 0.03, 0.12, 0.03, brass, 0.18, 1.0, -0.25, false);
      const lab = labelPlane(String(i + 1), 0.1, 0.07, { bg: '#E8E2D0', size: 120, font: "'Jua'" }); lab.position.set(0, 1.75, -0.242); lab.rotation.y = Math.PI; g.add(lab);
      B.look(g, '사물함 열기', '비어 있어요.');
    });
    ctx.collider(15.9, 17.6, IN - 0.5, HW);
    // 옷걸이 + 차장 외투·모자
    const rack = new THREE.Group(); rack.position.set(18.25, 0, 1.12); scene.add(rack);
    cylinder(rack, 0.02, 0.02, 1.8, mat('#2A1A10'), 0, 0.9, 0, 8);
    cylinder(rack, 0.18, 0.2, 0.03, mat('#2A1A10'), 0, 0.015, 0, 14);
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.95, 12), mat('#1E2A3E', { roughness: 0.9 })); coat.position.set(0, 1.25, 0.12); coat.castShadow = true; rack.add(coat);
    [0.05, 0.25, 0.45].forEach((y) => { cylinder(rack, 0.012, 0.012, 0.01, brass, 0, 1.0 + y, 0.33, 8).rotation.x = Math.PI / 2; });
    cylinder(rack, 0.13, 0.12, 0.08, mat('#1E2A3E'), 0, 1.84, 0, 18); cylinder(rack, 0.11, 0.11, 0.01, mat('#111'), 0.06, 1.8, 0, 18);
    box(rack, 0.08, 0.02, 0.005, brass, 0, 1.85, 0.125, false);
    ctx.collider(18.0, 18.5, 0.88, HW);
    // 시간표 (북쪽 벽)
    wallNote(canvasTexture(320, 420, (g, w, h) => {
      g.fillStyle = '#F4ECDA'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2E3A33'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#2E3A33'; g.fillRect(4, 4, w - 8, 60); g.fillStyle = '#F2D68A'; g.font = "32px 'Jua'"; g.textAlign = 'center'; g.fillText('운행 시간표', w / 2, 46);
      g.fillStyle = '#2B1D14'; g.font = "24px 'Gowun Dodum'";
      [['물안개', '01:52'], ['은하', '02:20'], ['솔숲', '02:41'], ['새벽', '—'], ['갈대', '03:30'], ['달맞이', '04:05']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 36, 112 + i * 48); g.textAlign = 'right'; g.fillText(b, w - 36, 112 + i * 48); });
      g.font = "18px 'Gowun Dodum'"; g.textAlign = 'center'; g.fillStyle = '#7A1E1E'; g.fillText('새벽역은 서지 않음', w / 2, 400);
    }), 0.32, 0.42, 15.3, 1.5, -IN + 0.012, '+z', darkMetal, 'timetable', '시간표 보기', '운행 시간표\n\n물안개 01:52\n은하 02:20\n솔숲 02:41\n새벽 —\n갈대 03:30\n달맞이 04:05\n\n새벽역은 서지 않음');
    carLight(15.6, 0, car, 7.5, 0xffe0b0, 7.5);
    domeLamp(13.9, car, '#F4F0E0'); domeLamp(17.0, car, '#F4F0E0');
  }

  // ═════════ 기관실 ═════════
  const ups = [false, false, false, false];
  let handle, pinMesh;
  {
    const c = CARS[5], car = 'cab';
    carBase(c, 'plate', 'ceiling', darkMetal);
    const cabLook = { lower: 'cabWall', upper: 'cabWall', pier: 'cabWall', frame: darkMetal, plain: true, noSill: true };
    sideWall(c.x0, c.x1, -1, [{ at: 20.6, w: 0.8, y0: 1.0, y1: 1.95 }, { at: 22.6, w: 0.8, y0: 1.0, y1: 1.95 }], cabLook);
    sideWall(c.x0, c.x1, 1, [{ at: 20.6, w: 0.8, y0: 1.0, y1: 1.95 }, { at: 22.6, w: 0.8, y0: 1.0, y1: 1.95 }], cabLook);
    locked.cab = endWall(c.x0, tm('cabWall', 3, 3), 0, { key: 'cabKey' }, '기관실');
    // 앞벽: 창 두 개
    const fx = c.x1;
    const cw = tm('cabWall', 3, 3);
    box(scene, 0.1, 1.05, 2.9, cw, fx, 0.525, 0);
    box(scene, 0.1, PEAK - 2.0, 2.9, cw, fx, (2.0 + PEAK) / 2, 0);
    box(scene, 0.1, 0.95, 0.3, cw, fx, 1.525, 0);
    box(scene, 0.1, 0.95, 0.2, cw, fx, 1.525, -1.35); box(scene, 0.1, 0.95, 0.2, cw, fx, 1.525, 1.35);
    ctx.collider(fx - 0.06, fx + 0.06, -HW, HW);
    [-0.7, 0.7].forEach((z) => { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.95), glassMat); gl.rotation.y = -Math.PI / 2; gl.position.set(fx, 1.525, z); scene.add(gl); });
    [-0.7, 0.7].forEach((z) => { const w = box(scene, 0.01, 0.6, 0.012, blackMetal, fx - 0.07, 1.3, z - 0.3, false); w.rotation.x = 0.9; });
    // 조종대 (비스듬한 계기판)
    const desk = new THREE.Group(); desk.position.set(fx - 0.55, 0, 0); scene.add(desk);
    box(desk, 0.8, 0.9, 2.6, mat('#202326', { metalness: 0.5, roughness: 0.5 }), 0, 0.45, 0);
    const top = new THREE.Group(); top.position.set(0, 0.95, 0); top.rotation.z = 0.35; desk.add(top);
    box(top, 0.8, 0.06, 2.6, mat('#2A2E33', { metalness: 0.5, roughness: 0.45 }), 0, 0, 0);
    ctx.collider(fx - 1.0, fx, -HW, HW);
    // 계기 (속도계 + 제동 압력계)
    const dialTex = (label, max, red) => canvasTexture(256, 256, (g) => {
      g.fillStyle = '#E9E2CC'; g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2A2A2A'; g.lineWidth = 6; g.stroke();
      g.save(); g.translate(128, 128);
      for (let i = 0; i <= 10; i++) { const a = -Math.PI * 0.75 + i / 10 * Math.PI * 1.5; g.strokeStyle = red && i >= 8 ? '#B02A2A' : '#2A2A2A'; g.lineWidth = i % 2 ? 3 : 6; g.beginPath(); g.moveTo(Math.sin(a) * 92, -Math.cos(a) * 92); g.lineTo(Math.sin(a) * 110, -Math.cos(a) * 110); g.stroke(); if (i % 2 === 0) { g.fillStyle = '#2A2A2A'; g.font = "22px 'Jua'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i / 10 * max), Math.sin(a) * 70, -Math.cos(a) * 70); } }
      g.restore();
      g.fillStyle = '#2A2A2A'; g.font = "22px 'Jua'"; g.textAlign = 'center'; g.fillText(label, 128, 190);
    });
    const dial = (z, label, max, red, getV) => {
      const g = new THREE.Group(); g.position.set(0.02, 0.035, z); g.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); top.add(g);
      cylinder(g, 0.15, 0.15, 0.04, brass, 0, 0, -0.01, 24).rotation.x = Math.PI / 2;
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshStandardMaterial({ map: dialTex(label, max, red), emissive: '#FFF0C8', emissiveIntensity: 0.12, roughness: 0.4 }));
      face.position.z = 0.012; g.add(face);
      const needle = new THREE.Group(); needle.position.z = 0.016; g.add(needle);
      box(needle, 0.008, 0.1, 0.004, mat('#B02A2A'), 0, 0.045, 0, false);
      gauges.push({ needle, max, getV });
      return g;
    };
    dial(-0.35, 'km/h', 100, true, (st) => st.kmh);
    const pDial = dial(0.05, '제동 압력', 10, false, () => s.pressure);
    hitBox(pDial, 0.32, 0.32, 0.08);
    pDial.name = 'pressureDial';
    B.look(pDial, '압력계 보기', () => s.pressure >= 6 ? '제동 압력이 가득 찼어요.' : '제동 압력이 다시 차오르는 중이에요.');
    // ⑧ 제동 레버 4개 (1번이 왼쪽). 맞았는지는 비상 제동을 당겨야 알아요
    const lv = new THREE.Group(); lv.position.set(fx - 0.62, 1.12, 0.65); lv.rotation.y = -Math.PI / 2; lv.scale.setScalar(0.85); scene.add(lv);
    const UP = 0.6, DOWN = 2.5;
    ups.forEach((_, i) => {
      const lg = new THREE.Group(); lg.position.set((i - 1.5) * 0.16, 0, 0); lv.add(lg);
      box(lg, 0.12, 0.3, 0.04, mat('#3A3A40', { metalness: 0.5 }), 0, 0, 0, false);
      const arm = new THREE.Group(); lg.add(arm);
      cylinder(arm, 0.015, 0.015, 0.2, mat('#8A8A92', { metalness: 0.7 }), 0, 0.1, 0.04);
      cylinder(arm, 0.035, 0.035, 0.05, mat('#B03030'), 0, 0.2, 0.04).rotation.x = Math.PI / 2;
      arm.rotation.x = DOWN;
      const lab = labelPlane(String(i + 1), 0.1, 0.06, { bg: '#E8E2D0', size: 150, weight: 'bold' }); lab.position.set(0, -0.2, 0.021); lg.add(lab);
      hitBox(lg, 0.14, 0.4, 0.14, 0, 0.05, 0.04);
      lg.name = 'lever' + (i + 1);
      ctx.interact(lg, {
        prompt: () => s.done ? null : '레버 당기기',
        use: () => { ups[i] = !ups[i]; sound.play('clank'); ctx.anim(tween(arm, 'rotation', 'x', ups[i] ? UP : DOWN, 6)); },
      });
    });
    const lvSign = labelPlane('제동 레버   ▲ 올림 · ▼ 내림', 0.6, 0.07, { bg: '#2A2E33', color: '#E8E2D0', size: 52, font: "'Jua'" });
    lvSign.position.set(0, 0.27, 0.0); lv.add(lvSign);
    // ⑦⑨ 비상 제동 (빨간 손잡이, 안전핀 구멍)
    const eb = new THREE.Group(); eb.position.set(fx - 1.1, 0.9, -0.95); scene.add(eb);
    box(eb, 0.16, 0.9, 0.16, mat('#202326', { metalness: 0.5 }), 0, -0.45, 0);
    ctx.collider(fx - 1.2, fx - 1.0, -1.05, -0.85);
    handle = new THREE.Group(); handle.position.y = 0.06; eb.add(handle);
    cylinder(handle, 0.02, 0.02, 0.42, mat('#9A9A9A', { metalness: 0.8, roughness: 0.3 }), 0, 0.2, 0, 10);
    const knob = cylinder(handle, 0.05, 0.05, 0.16, mat('#B01E1E', { roughness: 0.35 }), 0, 0.42, 0, 16); knob.rotation.z = Math.PI / 2;
    handle.rotation.z = 0.35;
    const ebSign = labelPlane('비상 제동', 0.22, 0.07, { bg: '#B01E1E', color: '#FFF', size: 60, font: "'Jua'" }); ebSign.position.set(0, -0.08, 0.082); eb.add(ebSign);
    box(eb, 0.06, 0.04, 0.06, brass, 0.06, 0.02, 0.06, false);
    pinMesh = new THREE.Group(); pinMesh.position.set(0.06, 0.06, 0.06); eb.add(pinMesh);
    cylinder(pinMesh, 0.008, 0.008, 0.1, mat('#C8C8C8', { metalness: 0.8 }), 0, 0, 0, 8);
    box(pinMesh, 0.05, 0.03, 0.005, mat('#D02A2A'), 0, 0.06, 0.03, false);
    pinMesh.visible = false;
    hitBox(eb, 0.32, 0.62, 0.32, 0, 0.28, 0);
    eb.name = 'brake';
    ctx.interact(eb, {
      prompt: () => s.done || s.brake !== 'idle' ? null : (!s.pin && ctx.inv.has('pin') ? '안전핀 꽂기' : '비상 제동 당기기'),
      use: () => {
        if (!s.pin) {
          if (ctx.inv.has('pin')) { ctx.inv.remove('pin'); s.pin = true; pinMesh.visible = true; sound.play('clank'); ctx.ui.toast('안전핀을 꽂았어요. 손잡이가 단단히 걸려요.'); }
          else { sound.play('click'); ctx.ui.toast('손잡이를 붙잡아 줄 안전핀이 빠져 있어서 헛돌아요.'); }
          return;
        }
        pullBrake();
      },
    });
    // 기적 줄, 기관사 의자
    cylinder(scene, 0.006, 0.006, 0.6, mat('#D8C8A0'), fx - 0.9, PEAK - 0.4, 0.3, 6);
    cylinder(scene, 0.02, 0.02, 0.07, mat('#3A2A1A'), fx - 0.9, PEAK - 0.73, 0.3, 10);
    const seat = new THREE.Group(); seat.position.set(fx - 1.45, 0, -0.35); scene.add(seat);
    cylinder(seat, 0.04, 0.04, 0.5, darkMetal, 0, 0.25, 0, 10);
    box(seat, 0.45, 0.08, 0.42, mat('#3A2A20', { roughness: 0.7 }), 0, 0.54, 0);
    box(seat, 0.45, 0.5, 0.07, mat('#3A2A20', { roughness: 0.7 }), -0.2, 0.82, 0).rotation.y = Math.PI / 2;
    ctx.collider(fx - 1.7, fx - 1.2, -0.6, -0.1);
    carLight(21.4, 0, car, 4, 0xffc8a0, 5.5);
    domeLamp(21.4, car, '#F0E8D8');
    const glowStrip = new THREE.MeshStandardMaterial({ color: '#203828', emissive: '#4AD07A', emissiveIntensity: 0.6 });
    for (let i = 0; i < 6; i++) box(top, 0.05, 0.012, 0.05, glowStrip, 0.15, 0.035, -1.1 + i * 0.1, false);
    // 앞 전조등 (선로를 비춰요)
    const head = new THREE.SpotLight(0xfff1d0, 420, 95, 0.3, 0.55, 1.2);
    head.position.set(fx + 0.6, 0.9, 0);
    const ht = new THREE.Object3D(); ht.position.set(fx + 40, -1.2, 0); scene.add(ht);
    head.target = ht; scene.add(head);
  }

  for (let i = 0; i < CARS.length - 1; i++) gangway(CARS[i].x1, CARS[i + 1].x0);

  // ═════════ 창밖 ═════════
  const world = buildWorld(ctx);

  // ---------- 빛: 달빛(그림자 하나) + 하늘빛 ----------
  const hemi = new THREE.HemisphereLight(0x3a4a78, 0x1a120c, 0.55);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xa8bcff, 1.4);
  moonLight.position.copy(world.moonDir).multiplyScalar(30);
  moonLight.target.position.set(0, 0, 0);
  scene.add(moonLight, moonLight.target);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 1024);
  Object.assign(moonLight.shadow.camera, { left: -30, right: 30, top: 12, bottom: -12, near: 1, far: 70 });
  moonLight.shadow.bias = -0.0004;
  moonLight.shadow.normalBias = 0.02;
  const hemiNight = new THREE.Color(0x3a4a78), hemiDawn = new THREE.Color(0xffc8a0);

  ctx.setGoal('아무도 없는 열차가 같은 밤을 돌고 있어요. 새벽역에 열차를 세우고 내려요.');

  // ---------- 비상 제동 ----------
  const leversOk = () => ups.every((v, i) => v === LEVERS[i]);
  function pullBrake() {
    if (s.brake !== 'idle' || s.done) return;
    if (s.pressure < 6) { sound.play('click'); ctx.ui.toast('제동 압력이 모자라요. 압력계 바늘이 다시 오를 때까지 기다려요.'); return; }
    s.pressure = 0;
    sound.play('clank');
    ctx.anim(tween(handle, 'rotation', 'z', 1.05, 5));
    if (!leversOk()) {
      after(0.4, () => { sound.play('wrong'); ctx.ui.toast('치익— 제동 레버가 맞지 않아서 브레이크가 풀려 버렸어요.'); ctx.anim(tween(handle, 'rotation', 'z', 0.35, 3)); });
      return;
    }
    sound.play('creak');
    ctx.ui.toast('끼이익— 열차가 속도를 줄여요.');
    const rem = ((DAWN_AT - tp) % LOOP + LOOP) % LOOP;
    if (rem >= 6 && rem <= 135) { s.brake = 'arrive'; s.decel = Math.max(0.9, speed * speed / (2 * rem)); }
    else { s.brake = 'stop'; s.stopT = 0; }
  }
  function restart() {
    const near = STATIONS.find((st) => Math.abs(wrap(st.at, tp)) < 60);
    ctx.ui.toast(near && near.open ? '새벽역을 지나쳐 버렸어요. 열차가 다시 달려요.'
      : near ? '불 꺼진 ' + near.name + '역이에요. 아무도 문을 열어 주지 않아요. 열차가 다시 달려요.'
        : '승강장이 없는 곳이에요. 열차가 다시 달려요.');
    s.brake = 'idle';
    ctx.anim(tween(handle, 'rotation', 'z', 0.35, 2));
  }

  // ---------- 칸마다 불 (터널에 들어가면 지직거리다 꺼져요) ----------
  const carLevel = Object.fromEntries(CARS.map((c) => [c.id, { v: 1, inT: false, flick: 0 }]));
  const levels = {};
  function setLight() {
    lamps.forEach((l) => {
      const v = levels[l.car] ?? 1;
      if (l.light) l.light.intensity = l.base * v;
      if (l.glows) l.glows.forEach((m) => { m.emissiveIntensity = l.base * v; });
    });
    glowPaint.forEach((gp) => { gp.mat.opacity = Math.max(0, Math.min(1, (0.6 - (levels[gp.car] ?? 1)) / 0.5)); });
  }

  // 자동 점검용: 열차 위치를 바로 옮겨요 (주소에 ?test가 있을 때만)
  const TEST = typeof location !== 'undefined' && /[?&]test\b/.test(location.search);
  if (TEST) window.__nightTrain = { track(v) { tp = ((v % LOOP) + LOOP) % LOOP; }, fast(k) { timeScale = k; }, light: () => ({ ...levels }), pos: () => { const p = ctx.player(); return [p.x, p.z]; }, tp: () => tp, speed: () => speed, state: () => ({ ...s, ups: ups.slice() }) };

  return {
    update(rdt, camera) {
      const dt = rdt * timeScale;   // 열차 움직임 (점검에서만 빨라지거나 멈춰요)
      time += rdt;
      for (let i = waits.length - 1; i >= 0; i--) { waits[i].t -= rdt; if (waits[i].t <= 0) { const w = waits.splice(i, 1)[0]; w.fn(); } }
      if (s.pressure < 6.2) s.pressure = Math.min(6.2, s.pressure + dt * 0.35);
      // 속도와 달린 거리
      if (s.brake === 'arrive') {
        const rem = ((DAWN_AT - tp) % LOOP + LOOP) % LOOP;
        speed = Math.min(Math.max(speed, 4), Math.sqrt(2 * s.decel * rem));
        const step = Math.min(speed * dt, rem);
        tp += step;
        if (rem - step < 0.05) {
          tp = DAWN_AT; speed = 0; s.brake = 'arrived';
          sound.play('chime');
          ctx.ui.toast('새벽역에 섰어요. 승강장 너머로 하늘이 밝아져요.');
        }
      } else if (s.brake === 'stop') {
        speed = Math.max(0, speed - 2.2 * dt);
        tp += speed * dt;
        if (speed === 0) { s.stopT += dt; if (s.stopT > 2.5) restart(); }
      } else if (s.brake === 'arrived') {
        dawnT = Math.min(1, dawnT + dt / 6);
        if (dawnT >= 1 && !s.done) { s.done = true; ctx.finish(); }
      } else {
        speed += (speedAt(tp) - speed) * Math.min(1, dt * 1.5);
        tp += speed * dt;
      }
      tp = ((tp % LOOP) + LOOP) % LOOP;
      const w = world.update(tp, time, camera.position.x, dawnT);
      // 칸마다 터널 속이면 불이 꺼져요
      let inCount = 0;
      CARS.forEach((c) => {
        const L = carLevel[c.id];
        const inT = w.inTunnel((c.x0 + c.x1) / 2);
        if (inT) inCount++;
        if (inT !== L.inT) { L.inT = inT; L.flick = time + 0.9; }
        if (time < L.flick) L.v = Math.random() < 0.45 ? 0.1 : 0.9; else L.v = inT ? 0.05 : 1;
        levels[c.id] = L.v;
      });
      setLight();
      const out = 1 - inCount / CARS.length;
      moonLight.intensity = 1.4 * out * (1 - dawnT * 0.3);
      hemi.intensity = 0.15 + 0.4 * out + dawnT * 0.8;
      hemi.color.copy(hemiNight).lerp(hemiDawn, dawnT);
      swing.forEach((o) => { o.obj.rotation.z = Math.sin(time * o.speed) * o.amp * (0.6 + 0.4 * Math.sin(time * 0.37)); o.obj.rotation.x = Math.sin(time * o.speed * 0.7) * o.amp * 0.4; });
      blinkers.forEach((b) => {
        b.t -= rdt;
        while (b.t <= 0) { b.i = (b.i + 1) % b.seq.length; b.t += b.seq[b.i][1]; b.set(b.seq[b.i][0] === 1); }
      });
      const st = { kmh: speed * 3.6 };
      gauges.forEach((g) => { const v = Math.min(1, g.getV(st) / g.max); g.needle.rotation.z = -(-Math.PI * 0.75 + v * Math.PI * 1.5); });
      const status = s.brake === 'arrived' ? '🚉 새벽역' : '🚂 시속 ' + Math.round(speed * 3.6) + 'km' + (inCount ? ' · 터널' : '');
      if (status !== lastStatus) { lastStatus = status; ctx.setStatus(status); }
    },
    hint() {
      if (!compDoors[1].isOpen) return s.pillow ? '앉아서(C) 침대 밑도 봐요. 승차권 두 조각을 이으면 열차 번호 1207이에요. 창턱 승차권은 지난번 거예요.' : '베개를 들춰 보고, 앉아서(C) 침대 밑도 봐요. 승차권 두 조각을 이으면 열차 번호예요.';
      const a = !s.register ? '식당칸 2번 탁자 밑 영수증(앉아서) + 메뉴판: 00:40이라 커피는 한 잔 1,700원. 커피 둘 + 케이크 = 5700을 금전등록기에.'
        : !locked.crew.isOpen ? '짐칸 상자 숫자는 터널에서 불이 꺼질 때만 보여요. 터널 뒤 역 차례 은하·솔숲·새벽·갈대 = 6381.'
          : !keyBox.isOpen ? '무전기 빨간 불은 모스 부호예요. 전망칸 부호표로 읽으면 5 · 2 · 9.'
            : null;
      const b = !s.lamps ? '자정 지난 예약은 2·3·4번인데 3번은 취소예요. 식당칸 등은 2·4번만 켜고 1·3번은 꺼요.'
        : !compDoors[0].isOpen ? '찬장에서 꺼낸 1호실 열쇠로 1호실 문을 열어요.'
          : !s.trunk ? '앉아서 왼쪽(북쪽) 창 하늘엔 사슴자리 7, 오른쪽(남쪽) 창엔 고래자리 5. 트렁크 75.'
            : !s.pinGot ? '3호실 기관사 제복 주머니를 뒤지고, 침대 위 운전 수첩을 읽어요.'
              : null;
      if (a || b) return [a && '갈래 A — ' + a, b && '갈래 B — ' + b].filter(Boolean).join('  /  ');
      if (!s.pin) return '기관실 비상 제동 장치에 안전핀을 꽂아요.';
      if (!leversOk()) return '터널 바로 앞 신호등은 초록·빨강·노랑·빨강·초록. 노랑은 빼고 초록은 올림, 빨강은 내림 → 레버 ▲▼▼▲.';
      return '혼자 불 켜진 새벽역 승강장이 앞창에 보이기 시작하면 바로 비상 제동을 당겨요. 놓치면 한 바퀴 기다려요.';
    },
    dispose() { if (TEST) delete window.__nightTrain; },
  };
}

// ═════════ 창밖 세계: 열차는 가만히 있고 바깥이 뒤로(−x) 흘러가요 ═════════
// 엔진 카메라는 100m까지만 그려서, 먼 산·하늘은 모두 95m 안에 두고 느리게 흘려서 멀어 보이게 해요.
function buildWorld(ctx) {
  const { scene } = ctx;
  const wr = seeded(11);
  const movers = [];   // { obj, at } 선로 위치에 붙은 물건
  scene.background = new THREE.Color('#05070D');
  scene.fog = new THREE.Fog(0x0b1222, 22, 96);

  // ---------- 하늘: 별, 은하수, 별자리 ----------
  const W = 2048, Hh = 1024;
  const skyTex = canvasTexture(W, Hh, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, Hh);
    gr.addColorStop(0, '#010208'); gr.addColorStop(0.3, '#050B1E'); gr.addColorStop(0.46, '#0E1A3A'); gr.addColorStop(0.5, '#1A2950');
    gr.addColorStop(0.505, '#0B1222'); gr.addColorStop(1, '#04060B');
    g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 2600; i++) {
      const t = wr(), x = t * W, y = Hh * 0.18 + Math.sin(t * Math.PI * 2 + 1) * Hh * 0.12 + (wr() - 0.5) * 90;
      g.fillStyle = `rgba(170,190,255,${wr() * 0.05})`; g.beginPath(); g.arc(x, y, 6 + wr() * 18, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 3200; i++) {
      const y = Math.pow(wr(), 1.4) * Hh * 0.495, r = wr() < 0.04 ? 1.6 : wr() * 1.1 + 0.3;
      g.fillStyle = `rgba(${220 + wr() * 35},${225 + wr() * 30},255,${0.25 + wr() * 0.75})`;
      g.beginPath(); g.arc(wr() * W, y, r, 0, Math.PI * 2); g.fill();
    }
    // 별자리 (구 안쪽에서 보면 좌우가 뒤집혀서, 거꾸로 그려요)
    Object.values(SKY).forEach((c) => {
      const P = c.pts.map(([dx, dy]) => [(c.u - dx / 360) * W, (90 - (c.el + dy)) / 180 * Hh]);
      g.strokeStyle = 'rgba(160,190,255,.16)'; g.lineWidth = 1.2;
      c.lines.forEach(([a, b]) => { g.beginPath(); g.moveTo(...P[a]); g.lineTo(...P[b]); g.stroke(); });
      P.forEach(([x, y]) => {
        const rg = g.createRadialGradient(x, y, 0, x, y, 9); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.3, 'rgba(210,225,255,.7)'); rg.addColorStop(1, 'rgba(160,190,255,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
      });
    });
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);
  // 새벽 하늘 (마지막 장면에서 서서히 밝아져요)
  const dawnMat = new THREE.MeshBasicMaterial({ map: canvasTexture(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1B2A55'); gr.addColorStop(0.3, '#3C4F86'); gr.addColorStop(0.44, '#C98B8A'); gr.addColorStop(0.5, '#FFC48A'); gr.addColorStop(0.52, '#3A2A2A'); gr.addColorStop(1, '#1A1410');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }), side: THREE.BackSide, fog: false, depthWrite: false, transparent: true, opacity: 0 });
  const dawn = new THREE.Mesh(new THREE.SphereGeometry(94, 32, 16), dawnMat);
  dawn.renderOrder = -9;
  scene.add(dawn);
  // 달 (북서쪽 하늘)
  const moonDir = new THREE.Vector3(-0.55, 0.42, -0.72).normalize();
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: canvasTexture(256, 256, (g, w, h) => {
    const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, 'rgba(255,250,232,1)'); rg.addColorStop(0.17, 'rgba(255,246,220,1)'); rg.addColorStop(0.2, 'rgba(200,215,255,.35)'); rg.addColorStop(0.45, 'rgba(140,170,255,.08)'); rg.addColorStop(1, 'rgba(120,150,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(190,180,160,.35)'; [[118, 116, 7], [140, 134, 5], [124, 142, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
  }), transparent: true, fog: false, depthWrite: false }));
  moon.position.copy(moonDir).multiplyScalar(88);
  moon.lookAt(0, 0, 0);
  moon.renderOrder = -8;
  scene.add(moon);

  // ---------- 먼 산 (북쪽·남쪽 반원 띠, 각자 뒤로 흘러가요) ----------
  const ridge = (seed, far) => canvasTexture(2048, 256, (g, w, h) => {
    const layers = far ? [['#121D36', 0.55, 0.004], ['#0B1426', 0.32, 0.009]] : [['#101A30', 0.48, 0.005], ['#080E1A', 0.3, 0.012]];
    layers.forEach(([col, hgt, fr], li) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) {
        const n = Math.sin(x * fr + seed + li) * 0.5 + Math.sin(x * fr * 2.7 + seed * 2) * 0.25 + Math.sin(x * fr * 6.1 + li * 3) * 0.1;
        g.lineTo(x, h - h * (hgt * 0.6 + hgt * 0.4 * (n + 0.5)));
      }
      g.lineTo(w, h); g.fill();
    });
    for (let k = 0; k < 7; k++) {
      const cx = wr() * w, n = 5 + Math.floor(wr() * 12);
      for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,${190 + wr() * 50},120,${0.5 + wr() * 0.5})`; g.fillRect(cx + (wr() - 0.5) * 70, h - 8 - wr() * 22, 2, 2); }
    }
  });
  const bands = [{ tex: ridge(1.3, true), start: Math.PI / 2 }, { tex: ridge(4.1, false), start: -Math.PI / 2 }].map((b) => {
    b.tex.wrapS = THREE.RepeatWrapping; b.tex.repeat.set(1.5, 1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(88, 88, 26, 64, 1, true, b.start, Math.PI),
      new THREE.MeshBasicMaterial({ map: b.tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.position.y = GY + 12.4;
    m.renderOrder = -7;
    scene.add(m);
    return b;
  });

  // ---------- 땅과 선로 ----------
  const groundTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#0E150F'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = wr() < 0.5 ? 'rgba(30,44,28,.55)' : 'rgba(6,10,6,.5)'; g.beginPath(); g.ellipse(wr() * w, wr() * h, 6 + wr() * 26, 3 + wr() * 10, wr() * 3, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(90,110,80,${wr() * 0.25})`; g.fillRect(wr() * w, wr() * h, 1, 2); }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(11, 10);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 200), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = GY; ground.receiveShadow = true;
  scene.add(ground);
  const trackTex = canvasTexture(512, 640, (g, w, h) => {
    g.fillStyle = '#2E2B27'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const c = 40 + wr() * 60; g.fillStyle = `rgb(${c},${c - 4},${c - 8})`; g.fillRect(wr() * w, wr() * h, 2 + wr() * 3, 2 + wr() * 3); }
    for (let k = 0; k < 4; k++) { const x = k * w / 4 + 30; g.fillStyle = '#231C16'; g.fillRect(x, h * 0.1, 46, h * 0.8); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, h * 0.1, 46, 4); }
    [0.275, 0.725].forEach((v) => { const y = (1 - v) * h; g.fillStyle = '#4A4642'; g.fillRect(0, y - 9, w, 18); g.fillStyle = '#B9BCC2'; g.fillRect(0, y - 4, w, 5); });
  });
  trackTex.wrapS = trackTex.wrapT = THREE.RepeatWrapping; trackTex.repeat.set(220 / 2.6, 1);
  [0, -3.9].forEach((z) => {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(220, 3.2), new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.9 }));
    t.rotation.x = -Math.PI / 2; t.position.set(0, GY + 0.02, z); t.receiveShadow = true;
    scene.add(t);
  });

  // ---------- 나무 (반복해서 흘러가요) ----------
  const TREE_SPAN = 200;
  const trees = [];
  for (let i = 0; i < 170; i++) {
    const side = wr() < 0.55 ? -1 : 1;
    const z = side < 0 ? -(9 + wr() * 62) : 12 + wr() * 60;
    trees.push({ x0: wr() * TREE_SPAN, z, h: 4 + wr() * 6, r: 1.1 + wr() * 1.4 });
  }
  const treeMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), new THREE.MeshStandardMaterial({ color: '#0A120C', roughness: 1 }), trees.length);
  scene.add(treeMesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();

  // ---------- 전봇대 + 전선 ----------
  const POLE_SPAN = 240, POLE_GAP = 40;
  const poleMat = mat('#1A1511', { roughness: 1 });
  const wireMat = new THREE.LineBasicMaterial({ color: '#0A0A0A' });
  const poles = [];
  for (let i = 0; i < POLE_SPAN / POLE_GAP; i++) {
    const g = new THREE.Group(); scene.add(g);
    cylinder(g, 0.09, 0.13, 8.5, poleMat, 0, GY + 4.25, 0, 8).castShadow = false;
    box(g, 0.1, 0.1, 1.8, poleMat, 0, GY + 7.9, 0, false);
    [-0.75, 0, 0.75].forEach((dz) => {
      cylinder(g, 0.04, 0.04, 0.12, mat('#6A7A70'), 0, GY + 8.0, dz, 6);
      const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector3(t * POLE_GAP, GY + 8.05 - Math.sin(t * Math.PI) * 0.9, dz)); }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    });
    g.position.z = -6.4;
    poles.push({ g, x0: i * POLE_GAP });
  }

  // ---------- 역 (남쪽 승강장). 새벽역만 불이 켜져 있어요 ----------
  const concrete = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#4A4945'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${wr() * 0.12})`; g.fillRect(wr() * w, wr() * h, 2, 2); }
  });
  concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping; concrete.repeat.set(20, 1.1);
  const signTex = (st) => canvasTexture(1024, 280, (g, w, h) => {
    g.fillStyle = '#F2F1EA'; g.fillRect(0, 0, w, h);
    g.fillStyle = st.open ? '#1F3A6B' : '#4A5568'; g.fillRect(0, h - 76, w, 76);
    g.fillStyle = '#16181C'; g.font = "128px 'Jua'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(st.name, w / 2, 92);
    g.font = "30px 'Gowun Dodum'"; g.fillStyle = '#5A5F66'; g.fillText(st.en, w / 2, 168);
    // 열차는 보는 사람 왼쪽(+x)으로 가요: 왼쪽 = 다음 역
    g.fillStyle = '#FFFFFF'; g.font = "40px 'Jua'";
    g.textAlign = 'left'; g.fillText('◀ ' + st.next, 28, h - 37);
    g.textAlign = 'right'; g.fillText(st.prev + ' ▶', w - 28, h - 37);
    if (!st.open) { g.fillStyle = 'rgba(60,50,40,.18)'; for (let i = 0; i < 40; i++) g.fillRect(wr() * w, wr() * (h - 80), 10 + wr() * 50, 3); }
  });
  const stationGroups = STATIONS.map((st) => {
    const g = new THREE.Group(); scene.add(g);
    box(g, 84, 1.04, 4.4, new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.95 }), 0, -0.58, 3.85, false);
    box(g, 84, 0.012, 0.32, mat('#C9A227', { roughness: 0.8 }), 0, -0.052, 2.1, false);
    box(g, 84, 0.012, 0.06, mat('#DDDDD5'), 0, -0.052, 1.72, false);
    box(g, 58, 0.12, 3.6, mat(st.open ? '#2A3550' : '#2E3238', { roughness: 0.8 }), 0, 3.35, 4.1, false);
    box(g, 58, 0.36, 0.06, mat(st.open ? '#1F3A6B' : '#3A3F46'), 0, 3.2, 2.32, false);
    for (let x = -28; x <= 28; x += 7) cylinder(g, 0.08, 0.08, 3.4, mat('#3A3F46', { metalness: 0.5 }), x, 1.64, 4.95, 8);
    const lampMats = [];
    for (let x = -24.5; x <= 24.5; x += 7) {
      const on = st.open || ((x + 24.5) / 7) % 3 === 1;
      box(g, 0.9, 0.05, 0.14, new THREE.MeshBasicMaterial({ color: on ? (st.open ? '#FFE2B0' : '#C8D8FF') : '#2A2A2A' }), x, 3.27, 3.1, false);
      lampMats.push({ on, x });
    }
    // 역 이름판 세 개 (열차 쪽을 봐요)
    const tex = signTex(st);
    [-18, 0, 18].forEach((x) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6), new THREE.MeshStandardMaterial({ map: tex, emissive: '#FFFFFF', emissiveMap: tex, emissiveIntensity: st.open ? 0.6 : 0.35, roughness: 0.6 }));
      p.position.set(x, 1.5, 2.95); p.rotation.y = Math.PI; g.add(p);
      box(g, 2.3, 0.7, 0.06, mat('#2A2E34'), x, 1.5, 2.99, false);
      [-1, 1].forEach((d) => cylinder(g, 0.035, 0.035, 1.9, mat('#2A2E34', { metalness: 0.5 }), x + d * 1.0, 0.9, 3.02, 8));
    });
    [-5, 5].forEach((x) => { box(g, 1.6, 0.06, 0.45, mat('#5A3A22'), x, 0.4, 4.6); box(g, 1.6, 0.4, 0.05, mat('#5A3A22'), x, 0.68, 4.84); });
    const bt = canvasTexture(512, 128, (gg) => {
      gg.fillStyle = st.open ? '#3A3226' : '#26241F'; gg.fillRect(0, 0, 512, 128);
      for (let i = 0; i < 8; i++) {
        const x = 20 + i * 62;
        if (st.open && i % 3 !== 2) { const rg = gg.createLinearGradient(0, 30, 0, 100); rg.addColorStop(0, '#FFD89A'); rg.addColorStop(1, '#E0A060'); gg.fillStyle = rg; }
        else gg.fillStyle = st.open ? '#1A1612' : '#3A3024';
        gg.fillRect(x, 34, 36, 62);
        if (!st.open) { gg.strokeStyle = '#5A4A34'; gg.lineWidth = 5; gg.beginPath(); gg.moveTo(x, 40); gg.lineTo(x + 36, 90); gg.moveTo(x + 36, 40); gg.lineTo(x, 90); gg.stroke(); }
      }
    });
    box(g, 26, 4.0, 3.5, new THREE.MeshStandardMaterial({ map: bt, color: '#6A6A6A', emissive: st.open ? '#FFFFFF' : '#000000', emissiveMap: bt, emissiveIntensity: st.open ? 0.35 : 0, roughness: 0.95 }), 0, 1.94, 7.85, false);
    box(g, 27, 0.3, 4.2, mat('#1A1A1E'), 0, 4.05, 7.85, false);
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    movers.push({ obj: g, at: st.at });
    return { g, st, lampMats };
  });

  // ---------- 신호등 다섯 (터널 앞, 북쪽) ----------
  const glowTex = canvasTexture(64, 64, (g, w, h) => { const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); });
  const COL = { g: '#3CFF7A', r: '#FF3A30', y: '#FFC23A' };
  SIGNALS.forEach((sg) => {
    const g = new THREE.Group(); g.position.z = -2.35; scene.add(g);
    cylinder(g, 0.07, 0.09, 5.2, mat('#2A2C30', { metalness: 0.5 }), 0, GY + 2.6, 0, 8);
    box(g, 0.32, 0.9, 0.34, mat('#111214'), 0, GY + 4.9, 0, false);
    ['r', 'y', 'g'].forEach((c, i) => {
      const lit = c === sg.c;
      const y = GY + 5.2 - i * 0.28;
      const lamp = cylinder(g, 0.09, 0.09, 0.03, new THREE.MeshBasicMaterial({ color: lit ? COL[c] : '#1A1A1A' }), -0.17, y, 0, 14);
      lamp.rotation.z = Math.PI / 2;
      box(g, 0.14, 0.03, 0.22, mat('#111214'), -0.24, y + 0.1, 0, false);
      if (lit) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: COL[c], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(1.6, 1.6, 1); sp.position.set(-0.3, y, 0); g.add(sp); }
    });
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    movers.push({ obj: g, at: sg.at });
  });

  // ---------- 터널 (산 + 굴) ----------
  const tunnel = new THREE.Group(); scene.add(tunnel);
  const TL = TUNNEL.to - TUNNEL.from;
  const concreteT = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#2A2927'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = wr() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(10,8,6,.5)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + wr() * 10, h * wr()); }
    g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2);
  });
  concreteT.wrapS = concreteT.wrapT = THREE.RepeatWrapping; concreteT.repeat.set(TL / 6, 1);
  const tmat = new THREE.MeshStandardMaterial({ map: concreteT, roughness: 1 });
  [-1, 1].forEach((side) => {
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(TL, 6.4), tmat);
    wl.position.set(TL / 2, GY + 3.2, side * 3.2); if (side > 0) wl.rotation.y = Math.PI;
    tunnel.add(wl);
  });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(TL, 6.4), tmat); ceil.rotation.x = Math.PI / 2; ceil.position.set(TL / 2, GY + 6.3, 0); tunnel.add(ceil);
  const tLamps = [];
  const tLampMat = new THREE.MeshBasicMaterial({ color: '#FFB24A' });
  for (let x = 6; x < TL; x += 12) [-1, 1].forEach((side) => {
    const lx = x + (side > 0 ? 6 : 0);
    if (lx >= TL) return;
    box(tunnel, 0.45, 0.12, 0.08, tLampMat, lx, 1.5, side * 3.15, false);
    tLamps.push({ x: lx, z: side * 2.9 });
  });
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, TL, 40, 1, true), mat('#0B110C', { roughness: 1 }));
  hill.rotation.z = Math.PI / 2; hill.position.set(TL / 2, -25, 0); tunnel.add(hill);
  const rockTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#1E1F22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${wr() < 0.5 ? '0,0,0' : '90,95,100'},${wr() * 0.25})`; g.beginPath(); g.moveTo(wr() * w, wr() * h); g.lineTo(wr() * w, wr() * h); g.lineTo(wr() * w, wr() * h); g.fill(); }
  });
  rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.repeat.set(0.06, 0.06);
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-70, GY); portalShape.lineTo(70, GY); portalShape.lineTo(70, 16); portalShape.lineTo(-70, 16); portalShape.lineTo(-70, GY);
  const hole = new THREE.Path(); hole.moveTo(-3.2, GY); hole.lineTo(3.2, GY); hole.lineTo(3.2, 3.9); hole.absarc(0, 3.9, 3.2, 0, Math.PI, false); hole.lineTo(-3.2, GY);
  portalShape.holes.push(hole);
  const portalGeo = new THREE.ShapeGeometry(portalShape, 24);
  const portalMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 1, side: THREE.DoubleSide });
  [0, TL].forEach((x) => {
    const p = new THREE.Mesh(portalGeo, portalMat);
    p.rotation.y = Math.PI / 2; p.position.x = x; tunnel.add(p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.25, 8, 24, Math.PI), mat('#4A4844'));
    ring.rotation.y = Math.PI / 2; ring.position.set(x, 3.9, 0); tunnel.add(ring);
  });
  tunnel.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  movers.push({ obj: tunnel, at: TUNNEL.from });
  // 터널 등 (보는 사람 가까운 둘만 진짜 빛을 내요), 역 지붕등 (가까운 하나)
  const tLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffa040, 0, 7, 1.8); scene.add(l); return l; });
  const sLight = new THREE.PointLight(0xffdcae, 0, 26, 1.5); scene.add(sLight);

  return {
    moonDir,
    // tp: 달린 거리(m), camX: 보는 사람 x. 칸 x가 터널 안인지 알아보는 함수를 돌려줘요
    update(tp, time, camX, dawnT) {
      movers.forEach((m) => { m.obj.position.x = wrap(m.at, tp); });
      groundTex.offset.x = (tp / 20) % 1;
      trackTex.offset.x = (tp / 2.6) % 1;
      bands[0].tex.offset.x = -(tp * 1.5 / (Math.PI * 420)) % 1;
      bands[1].tex.offset.x = (tp * 1.5 / (Math.PI * 420)) % 1;
      trees.forEach((t, i) => {
        const x = ((t.x0 - tp) % TREE_SPAN + TREE_SPAN) % TREE_SPAN - TREE_SPAN / 2;
        pv.set(x, GY + t.h / 2, t.z); sv.set(t.r, t.h, t.r);
        m4.compose(pv, q, sv); treeMesh.setMatrixAt(i, m4);
      });
      treeMesh.instanceMatrix.needsUpdate = true;
      poles.forEach((p) => { p.g.position.x = ((p.x0 - tp) % POLE_SPAN + POLE_SPAN) % POLE_SPAN - POLE_SPAN / 2; });
      const tx0 = wrap(TUNNEL.from, tp);
      const inTunnel = (x) => x >= tx0 && x <= tx0 + TL;
      const near = tLamps.map((l) => ({ l, x: tx0 + l.x })).filter((o) => Math.abs(o.x - camX) < 16).sort((a, b) => Math.abs(a.x - camX) - Math.abs(b.x - camX));
      tLights.forEach((L, i) => {
        const o = near[i];
        if (!o) { L.intensity = 0; return; }
        L.position.set(o.x, 1.5, o.l.z);
        L.intensity = 6 * Math.pow(Math.max(0, 1 - Math.abs(o.x - camX) / 16), 1.5);
      });
      let best = null;
      stationGroups.forEach((sg) => sg.lampMats.forEach((lm) => { if (!lm.on) return; const x = sg.g.position.x + lm.x; const d = Math.abs(x - camX); if (!best || d < best.d) best = { x, d, sg }; }));
      if (best && best.d < 30) {
        sLight.position.set(best.x, 3.0, 3.0);
        const open = best.sg.st.open;
        const flick = open ? 1 : (Math.sin(time * 23) > 0.85 ? 0.3 : 1);
        sLight.color.set(open ? 0xffdcae : 0xc8d8ff);
        sLight.intensity = (open ? 22 : 10) * flick * Math.pow(Math.max(0, 1 - best.d / 30), 1.2);
      } else sLight.intensity = 0;
      dawnMat.opacity = dawnT;
      return { inTunnel };
    },
  };
}
