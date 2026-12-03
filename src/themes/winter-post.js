// 겨울 우체국 (최상) — 국장님의 익명 편지
// 1999년 12월 24일 밤, 산골 마을 한솔리 우체국(가상의 마을). 분류실에서 깜빡 잠든 사이 국장님이 문을 잠그고 퇴근했어요.
// 오늘은 국장님이 30년 일하고 떠나는 마지막 날. 요즘 국장님은 자꾸 잊어요 — 내가 아직 안에 있다는 것도.
// 그림은 assets/winter-post/ (GPT로 만든 가상의 그림), 못 불러오면 코드로 그린 그림을 써요. 소리·음악은 WebAudio로 만들어요.
//
// 퍼즐 순서와 정답
//  ① 분류실: 편지 넷을 마을 지도 · 구역표대로 칸에 꽂기 (장터 6~10번지는 98년부터 5구) → 칸 아래 서랍 → 사무실 열쇠
//       개울건너 23 → 3구 3반 · 장터 8 → 5구 1반 · 학교 앞 문방구(지도 15번지) → 5구 2반 · 윗말 14 → 1구 2반
//  ② 사무실 책상 서랍: 메모 "우리 국 생일" + 현판 開局 一九六九年 三月 二日 → 0302 → 국장 수첩
//  ③ 금고: 수첩 "오늘 아침 우리 집으로 부친 것들의 값" + 접수 장부(엽서 2 · 규격외 80g 등기 1) + 요금표 → 140×2 + 340 + 900 = 1520
//       → 숙직실 열쇠 + 우체통 열쇠
//  ④ 숙직실: 달력 스티커 「별밤 우체통 FM 97.3」 → 라디오 97.3 → 사연(반송함 이야기)
//  ⑤ 사물함: 수첩 "처음 배달 나간 날 자전거 번호" + 책상 유리 밑 사진(번호판 207) → 207 → 오토바이 열쇠 + 빈 행낭
//  ⑥ 타자기 먹지 → 숙직실 스탠드 불빛에 비추기 → 찢긴 첫 장의 날짜 1970
//  ⑦ 창구 쪽 우체통: 우체통 열쇠 → 국장님이 자기 집으로 부친 편지들 + 뒷문 열쇠
//  ⑧ 분류실 반송함: 우체통 속 편지 "반송함 = 처음 겨울 편지를 보낸 해" → 1970 → 답장 꾸러미
//  ⑨ 난로 주전자: 꽁꽁 언 뒷문 자물쇠에 붓기 → 뒷문 열쇠로 열기
//  ⑩ 소인기: 날짜를 오늘(99.12.24)로 넘기고 답장 꾸러미에 소인 → 행낭에 담기
//  ⑪ 마당 오토바이: 열쇠 + 답장 행낭 → 국장님 댁으로 배달 (탈출)
import { canvasTexture as kitCanvasTexture, mat, box, cylinder, hitBox, tween } from '../kit.js';
import { builder, keyMesh } from '../build.js';

let THREE;

const ASSET = 'assets/winter-post/';
const HAVE = new Set(['FONTS-OFL.txt', 'backdrop.jpg', 'bedding.webp', 'bench.webp', 'blanket.jpg', 'block-wall.jpg', 'bulletin.jpg', 'cabinet.jpg', 'calendar-photo.jpg', 'ceiling-tile.jpg', 'corrugated.jpg', 'counter-front.jpg', 'dark-wood-back.jpg', 'deadbox.jpg', 'desk-front.jpg', 'desk-top.jpg', 'director.jpg', 'door-glass.jpg', 'door-steel.jpg', 'door-wood.jpg', 'envelope.jpg', 'exterior-wall.jpg', 'extinguisher.webp', 'gate.webp', 'hand.woff2', 'jangpan.jpg', 'kettle.webp', 'lamp-desk.webp', 'lamp-duty.webp', 'letter-paper.jpg', 'locker.jpg', 'mailbag.webp', 'motorbike.webp', 'nightstand.jpg', 'parcel.jpg', 'pigeonholes.jpg', 'postbox.webp', 'postman-photo.jpg', 'radio.jpg', 'red-metal.jpg', 'sack.jpg', 'safe.jpg', 'scale.webp', 'serif.woff2', 'side-table.webp', 'sign-blank.jpg', 'snow.jpg', 'snowman.webp', 'steel-green.jpg', 'stove.webp', 'streetlight.webp', 'terrazzo.jpg', 'tree.webp', 'typewriter.webp', 'uniform.webp', 'village-map.jpg', 'wall-cream.jpg', 'wall-paint.jpg', 'window-snow.jpg', 'wood-counter.jpg', 'wood-old.jpg']);   // tools: 그림 폴더 목록으로 자동 갱신
const H = 2.9;
const WT = 0.16;
const M = {
  lobby: { name: '창구', x0: -6, x1: 2, z0: 2, z1: 8 },
  office: { name: '사무실', x0: -6, x1: 2, z0: -4, z1: 2 },
  sorting: { name: '분류실', x0: 2, x1: 8, z0: -4, z1: 4 },
  duty: { name: '숙직실', x0: -10, x1: -6, z0: -4, z1: 2 },
  yard: { name: '뒷마당', x0: -6, x1: 8, z0: -10, z1: -4 },
};
const inside = (m, p, pad = 0) => p.x >= m.x0 - pad && p.x <= m.x1 + pad && p.z >= m.z0 - pad && p.z <= m.z1 + pad;
// 글꼴: 손글씨(나눔손글씨 펜) · 인쇄 명조(본명조 굵게). 이 테마 글자만 남긴 파일이에요 (assets/winter-post/FONTS-OFL.txt)
// 테마 목록을 불러올 때 미리 받아 두고, 늦게 오면 build 안에서 글씨 그림을 다시 그려요
const FONT_READY = (typeof FontFace === 'undefined' || typeof document === 'undefined') ? Promise.resolve() : Promise.all(
  [['WPHand', 'hand.woff2'], ['WPSerif', 'serif.woff2']].map(([n, f]) => new FontFace(n, `url(${ASSET}${f})`).load().then((ff) => { document.fonts.add(ff); }).catch(() => {})));
const HAND = "'WPHand', 'Malgun Gothic', sans-serif";
const ROUND = "'WPSerif', 'Batang', serif";
const SERIF = ROUND;
// 편지 넷: [받는 곳, 받는 사람, 정답 칸(구, 반)]
const LETTERS = [
  { addr: '한솔리 개울건너 23번지', to: '김옥순 할머니께', bin: [3, 3], from: '서울 사는 손녀가' },
  { addr: '한솔리 장터 8번지', to: '박씨네 철물점', bin: [5, 1], from: '읍내 농협' },
  { addr: '한솔리 학교 앞 문방구', to: '문방구 할머니께', bin: [5, 2], from: '졸업한 아이들 일동' },
  { addr: '한솔리 윗말 14번지', to: '차정만 님', bin: [1, 2], from: '차정만' },
];
const CODE = { drawer: '0302', safe: '1520', locker: '207', fm: 97.3, dead: '1970' };

function build(ctx) {
  THREE = ctx.THREE;
  const { scene, camera } = ctx;
  const B = builder(ctx, { H, T: WT });
  const owned = [];
  const timers = [];
  const later = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  // 글씨 그림은 글꼴이 늦게 오면 한 번 더 그려요 (만든 순서대로: 사진 얹는 그림은 뒤에 등록돼서 사진이 위에 남아요)
  const redraws = [];
  const fontsLate = !(document.fonts && document.fonts.check('20px WPHand'));
  const canvasTexture = (w, h, draw, repeat) => {
    const t = kitCanvasTexture(w, h, draw, repeat);
    if (fontsLate) redraws.push(() => { const g = t.image.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; });
    return t;
  };
  const onFonts = (fn) => { if (fontsLate) redraws.push(fn); };
  if (fontsLate) FONT_READY.then(() => { if (!disposed) redraws.forEach((f) => f()); });
  let disposed = false;
  const s = {
    holding: -1, placed: [null, null, null, null], sorted: false, officeOpen: false, drawer: false, safe: false,
    radioOn: false, mhz: 89, khz: 5, heard: false, locker: false, carbon: false, year: false, postbox: false,
    dead: false, kettle: false, thawed: false, backOpen: false, day: 23, stamped: false, packed: false, ending: false,
  };

  // ═════════ 그림 불러오기 ═════════
  const loader = new THREE.TextureLoader();
  // 저장소에 있는 그림만 불러와요 (없는 그림을 요청하면 콘솔에 404가 쌓여요)
  const loadTex = (f, ok, prog, bad) => (HAVE.has(f) ? loader.load(ASSET + f, ok, prog, bad) : bad && bad());
  function normalFromImage(img) {
    try {
      const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, N, N);
      const d = g.getImageData(0, 0, N, N).data, L = new Float32Array(N * N);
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
  function tiledSet(file, fallbackDraw, { color = '#ffffff', roughness = 0.8, metalness = 0, bump = 1 } = {}) {
    const fb = canvasTexture(256, 256, fallbackDraw); owned.push(fb);
    fb.wrapS = fb.wrapT = THREE.RepeatWrapping;
    const made = new Map();
    let base = null, nbase = null;
    const apply = (m, rx, ry) => {
      const t = base.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; owned.push(t); m.map = t;
      if (nbase) { const n = nbase.clone(); n.repeat.set(rx, ry); n.needsUpdate = true; owned.push(n); m.normalMap = n; m.normalScale.set(bump, bump); }
      m.needsUpdate = true;
    };
    if (file) loadTex(file, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      base = t; owned.push(t);
      nbase = normalFromImage(t.image); if (nbase) owned.push(nbase);
      made.forEach((m, k) => { const [rx, ry] = k.split(',').map(Number); apply(m, rx, ry); });
    });
    return (rx = 1, ry = 1) => {
      rx = Math.max(0.2, Math.round(rx * 10) / 10); ry = Math.max(0.2, Math.round(ry * 10) / 10);
      const k = rx + ',' + ry;
      if (made.has(k)) return made.get(k);
      const t = fb.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; owned.push(t);
      const m = new THREE.MeshStandardMaterial({ map: t, color, roughness, metalness });
      made.set(k, m);
      if (base) apply(m, rx, ry);
      return m;
    };
  }
  // 앞면 사진: 처음엔 코드 그림(draw), 사진이 오면 바꿔 끼워요
  function frontMat(file, { roughness = 0.75, metalness = 0, bump = 0.9, draw = null, fallback = '#5a5a5a', w = 256, h = 256 } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: draw ? '#ffffff' : fallback, roughness, metalness });
    if (draw) { const t = canvasTexture(w, h, draw); owned.push(t); m.map = t; }
    if (file) loadTex(file, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t);
      m.map = t; m.color.set('#ffffff');
      const n = normalFromImage(t.image);
      if (n) { owned.push(n); m.normalMap = n; m.normalScale.set(bump, bump); }
      m.needsUpdate = true;
    });
    return m;
  }
  // 초록 배경을 지운 사진 (webp 투명). 못 불러오면 onFail
  function cutPlane(file, w, h, { roughness = 0.7, metalness = 0, onLoad, onFail } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness, metalness, alphaTest: 0.45, side: THREE.DoubleSide, visible: false });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    loadTex(file, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t); m.map = t; m.visible = true; m.needsUpdate = true; if (onLoad) onLoad(); }, undefined, () => { if (onFail) onFail(); });
    return p;
  }
  function photoBox(parent, w, h, d, front, side, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function topBox(parent, w, h, d, top, side, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, side, side]);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const imgs = {};
  function withImage(file, fn) {
    if (!HAVE.has(file)) return;
    let e = imgs[file];
    if (!e) {
      e = imgs[file] = { img: new Image(), ok: false, q: [] };
      e.img.onload = () => { e.ok = true; e.q.splice(0).forEach((f) => f(e.img)); };
      e.img.src = ASSET + file;
    }
    if (e.ok) fn(e.img); else e.q.push(fn);
    onFonts(() => { if (e.ok) fn(e.img); });
  }
  // 종이 위 글씨: 편지지 사진이 오면 그 위에 다시 그려요
  function paperTex(w, h, draw, { file = 'letter-paper.jpg', base = '#efe8d6', tint = null } = {}) {
    const t = canvasTexture(w, h, (g, W, Hh) => { g.fillStyle = base; g.fillRect(0, 0, W, Hh); for (let y = 60; y < Hh; y += 44) { g.fillStyle = 'rgba(90,120,170,0.18)'; g.fillRect(20, y, W - 40, 1.5); } draw(g, W, Hh); });
    owned.push(t);
    if (file) withImage(file, (img) => { const g = t.image.getContext('2d'); g.drawImage(img, 0, 0, w, h); if (tint) { g.fillStyle = tint; g.fillRect(0, 0, w, h); } draw(g, w, h); t.needsUpdate = true; });
    return t;
  }
  function inkLines(g, lines, x, y, size, gap, color = '#1f2a44', font = HAND) {
    g.fillStyle = color; g.font = size + 'px ' + font; g.textBaseline = 'alphabetic';
    const j = (k) => { const v = Math.sin(k * 127.1 + y * 0.37) * 43758.5453; return v - Math.floor(v) - 0.5; };
    lines.forEach((l, i) => { g.save(); g.translate(x + j(i) * 3, y + i * gap); g.rotate(j(i + 50) * 0.018); g.fillText(l, 0, 0); g.restore(); });
  }
  function sheet(w, h, draw, opts = {}) {
    const px = opts.px || 700, W = px, Hh = Math.round(px * h / w);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: paperTex(W, Hh, draw, opts), roughness: 0.9 }));
    p.receiveShadow = true;
    return p;
  }
  const FACE = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
  function place(o, x, y, z, face) { o.position.set(x, y, z); o.rotation.y = FACE[face]; scene.add(o); return o; }
  // 판 (캔버스 그림)
  function board(w, h, px, draw, { roughness = 0.8, transparent = false } = {}) {
    const W = px, Hh = Math.round(px * h / w);
    const t = canvasTexture(W, Hh, draw); owned.push(t);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness, transparent }));
  }

  // 남색 법랑 간판 사진 + 흰 페인트 글씨
  function enamelSign(w, h, text, size = 0.62) {
    const W = 512, Hh = Math.round(512 * h / w);
    const draw = (g, img) => {
      if (img) g.drawImage(img, 0, 0, W, Hh); else { g.fillStyle = '#1d2a52'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#e8e8e0'; g.lineWidth = 4; g.strokeRect(10, 10, W - 20, Hh - 20); }
      g.fillStyle = 'rgba(244,242,232,0.95)'; g.font = 'bold ' + Math.round(Hh * size) + 'px ' + SERIF; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fz = Math.round(Hh * size); while (g.measureText(text).width > W * 0.86 && fz > 10) { fz--; g.font = 'bold ' + fz + 'px ' + SERIF; }
      g.fillText(text, W / 2, Hh * 0.54);
    };
    const t = canvasTexture(W, Hh, (g) => draw(g, null)); owned.push(t);
    withImage('sign-blank.jpg', (img) => { draw(t.image.getContext('2d'), img); t.needsUpdate = true; });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.2 }));
  }
  // 종이 사진 위에 글씨 (이름표·안내문): draw 는 바탕을 칠하지 말고 글씨만
  function paperBoard(w, h, px, draw, file = 'envelope.jpg', tint = 'rgba(248,244,232,0.42)') {
    const W = px, Hh = Math.round(px * h / w);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: paperTex(W, Hh, draw, { file, base: '#efe6cf', tint }), roughness: 0.85 }));
    m.receiveShadow = true;
    return m;
  }
  function uvCrop(mesh, u0, u1, v0, v1) {
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    uv.needsUpdate = true; return mesh;
  }
  // 오려 낸 사진 세우기: 바닥(y)에 세우고, round 면 늘 나를 보게 돌아요 (둥근 물건)
  const faceCam = [];
  const _fv = new THREE.Vector3();
  function stand(file, w, h, x, y, z, { face = '+z', round = false, parent = scene, roughness = 0.75, onFail } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = FACE[face]; parent.add(g);
    const p = cutPlane(file, w, h, { roughness, onFail }); p.position.y = h / 2; p.castShadow = false; g.add(p);
    if (round) faceCam.push(g);
    return g;
  }

  // ═════════ 재질 ═════════
  const flat = (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const terrazzoSet = tiledSet('terrazzo.jpg', (g, w, h) => { g.fillStyle = '#8d8e88'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = ['#6a6b66', '#b3b2aa', '#4f504c', '#a49a88'][i % 4]; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 3); } g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, { roughness: 0.45, bump: 0.5 });
  const mintSet = tiledSet('wall-paint.jpg', flat('#a9c7b6'), { roughness: 0.9, bump: 0.35 });
  const creamSet = tiledSet('wall-cream.jpg', flat('#e6dfcc'), { roughness: 0.9, bump: 0.35 });
  const ceilSet = tiledSet('ceiling-tile.jpg', (g, w, h) => { g.fillStyle = '#e8e6df'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a9a96'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(80,80,80,0.25)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, { roughness: 0.95, bump: 0.3 });
  const woodSet = tiledSet('wood-counter.jpg', flat('#8a6440'), { roughness: 0.45, bump: 0.6 });
  const counterSet = tiledSet('counter-front.jpg', (g, w, h) => { g.fillStyle = '#8a6440'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,24,10,0.35)'; g.lineWidth = 6; g.strokeRect(12, 14, w - 24, h - 28); }, { roughness: 0.5, bump: 0.7 });
  const snowSet = tiledSet('snow.jpg', (g, w, h) => { g.fillStyle = '#dfe7f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(150,170,200,${rnd() * 0.2})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 8, 0, Math.PI * 2); g.fill(); } }, { roughness: 0.95, bump: 0.8 });
  const blanketSet = tiledSet('blanket.jpg', (g, w, h) => { g.fillStyle = '#c8344a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#f08aa0' : '#ffd0d8'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 8 + rnd() * 16, 0, Math.PI * 2); g.fill(); } }, { roughness: 0.95, bump: 0.6 });
  const steel = mat('#8b9096', { metalness: 0.6, roughness: 0.45 });
  const greySteel = mat('#7c8288', { metalness: 0.35, roughness: 0.55 });
  const woodOldSet = tiledSet('wood-old.jpg', flat('#4a3220'), { roughness: 0.55, bump: 0.7 });
  const steelGreenSet = tiledSet('steel-green.jpg', flat('#2f4a38'), { roughness: 0.5, metalness: 0.35, bump: 0.5 });
  const redSet = tiledSet('red-metal.jpg', flat('#b51f1a'), { roughness: 0.4, metalness: 0.2, bump: 0.4 });
  const redPaint = redSet(1, 1);
  // 짙은 나무 · 검은 무쇠도 사진 결을 써요 (낡은 나무 사진 · 녹색 철판 사진을 어둡게)
  const darkWood = woodOldSet(0.6, 0.6);
  const blackIron = tiledSet('steel-green.jpg', flat('#25262a'), { color: '#4b4b4b', roughness: 0.45, metalness: 0.55, bump: 0.6 })(0.4, 0.4);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#cfe0e8', roughness: 0.08, metalness: 0, transmission: 0.85, transparent: true, opacity: 0.28, depthWrite: false });
  const mintW = (len, hh) => mintSet(len / 2.4, hh / 2.4);
  const extSet = tiledSet('exterior-wall.jpg', flat('#cfc6b4'), { roughness: 0.8, bump: 0.6 });
  const extW = (len, hh) => extSet(len / 2.2, hh / 2.2);
  const creamW = (len, hh) => creamSet(len / 2.4, hh / 2.4);

  // ═════════ 빛 ═════════
  scene.background = new THREE.Color('#0b1220');
  scene.fog = new THREE.FogExp2('#0d1524', 0.03);
  const hemi = new THREE.HemisphereLight(0xb8c8e0, 0x2a2018, 0.22); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x9fb6e8, 0.45);
  moon.position.set(6, 14, -20); moon.target.position.set(1, 0, -7);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 50 });
  scene.add(moon); scene.add(moon.target);
  const hand = new THREE.PointLight(0xfff0d8, 0.3, 3.5, 2); hand.position.set(0.1, -0.2, -0.2); camera.add(hand);
  // 형광등: 관 하나 + 빛. 몇 개는 껌뻑여요
  const tubes = [];
  const tubeMat = (on) => new THREE.MeshStandardMaterial({ color: '#f4f6f2', emissive: '#eaf2ff', emissiveIntensity: on ? 1.4 : 0.05 });
  function tube(x, z, { on = true, flick = false, power = 1.6, dist = 7, rotY = 0, color = 0xe8f0ff } = {}) {
    const g = new THREE.Group(); g.position.set(x, H - 0.05, z); g.rotation.y = rotY; scene.add(g);
    box(g, 1.25, 0.05, 0.16, greySteel, 0, 0, 0, false);
    const tm = tubeMat(on);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 10), tm); t.rotation.z = Math.PI / 2; t.position.y = -0.045; g.add(t);
    const L = new THREE.PointLight(color, on ? power : 0, dist, 2); L.position.y = -0.3; g.add(L);
    const d = { L, tm, on, flick, base: power, t: rnd() * 5 };
    tubes.push(d);
    return d;
  }

  // ═════════ 벽 · 바닥 · 천장 ═════════
  const edge = darkWood;
  function wallP(axis, fixed, from, to, negMat, posMat, gaps = [], hh = H) {
    const matOf = (m, len, h2) => (typeof m === 'function' ? m(len, h2) : m);
    const piece = (a, b, y0, y1, collide) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const len = b - a, mid = (a + b) / 2, h2 = y1 - y0;
      let geo, mats;
      if (axis === 'x') { geo = new THREE.BoxGeometry(len, h2, WT); mats = [edge, edge, edge, edge, matOf(posMat, len, h2), matOf(negMat, len, h2)]; }
      else { geo = new THREE.BoxGeometry(WT, h2, len); mats = [matOf(posMat, len, h2), matOf(negMat, len, h2), edge, edge, edge, edge]; }
      const m = new THREE.Mesh(geo, mats);
      m.position.set(axis === 'x' ? mid : fixed, (y0 + y1) / 2, axis === 'x' ? fixed : mid); m.receiveShadow = true; m.castShadow = true;
      scene.add(m);
      if (collide) { if (axis === 'x') ctx.collider(a, b, fixed - WT / 2, fixed + WT / 2); else ctx.collider(fixed - WT / 2, fixed + WT / 2, a, b); }
    };
    let cur = from;
    gaps.slice().sort((p, q) => p.at - q.at).forEach((g) => {
      const a = g.at - g.w / 2, b = g.at + g.w / 2;
      piece(cur, a, 0, hh, true);
      if (g.sill) { piece(a, b, 0, g.sill, true); }
      piece(a, b, g.h ?? 2.15, hh, false);
      cur = b;
    });
    piece(cur, to, 0, hh, true);
  }
  // 굽도리 (벽 아래 짙은 띠): 90년대 관공서
  function skirting(m, color = '#3c4a44') {
    const sm = mat(color, { roughness: 0.6 });
    const lx = m.x1 - m.x0, lz = m.z1 - m.z0, o = WT / 2 + 0.01;
    box(scene, lx, 0.12, 0.02, sm, (m.x0 + m.x1) / 2, 0.06, m.z0 + o, false); box(scene, lx, 0.12, 0.02, sm, (m.x0 + m.x1) / 2, 0.06, m.z1 - o, false);
    box(scene, 0.02, 0.12, lz, sm, m.x0 + o, 0.06, (m.z0 + m.z1) / 2, false); box(scene, 0.02, 0.12, lz, sm, m.x1 - o, 0.06, (m.z0 + m.z1) / 2, false);
  }
  function roomShell(m, floorSet, sc = 1.6) {
    B.floor(m.x0, m.z0, m.x1, m.z1, floorSet((m.x1 - m.x0) / sc, (m.z1 - m.z0) / sc));
    const c = B.floor(m.x0, m.z0, m.x1, m.z1, ceilSet((m.x1 - m.x0) / 2.4, (m.z1 - m.z0) / 2.4), H, true); c.receiveShadow = false;
    skirting(m);
  }
  roomShell(M.lobby, terrazzoSet); roomShell(M.office, terrazzoSet); roomShell(M.sorting, terrazzoSet);
  // 숙직실은 장판
  const jangpan = tiledSet('jangpan.jpg', (g, w, h) => { g.fillStyle = '#c99a4e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,80,30,0.35)'; g.lineWidth = 2; for (let i = 0; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(90,50,10,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 6, 3); } }, { roughness: 0.35, bump: 0.3 });
  B.floor(M.duty.x0, M.duty.z0, M.duty.x1, M.duty.z1, jangpan(2, 3));
  { const c = B.floor(M.duty.x0, M.duty.z0, M.duty.x1, M.duty.z1, creamSet(2, 3), H, true); c.receiveShadow = false; }
  // 창구 남쪽 벽: 유리문 + 창 둘 (밖은 눈 내리는 마을)
  wallP('x', M.lobby.z1, M.lobby.x0, M.lobby.x1, mintW, mintW, [{ at: -4.4, w: 1.7, sill: 0.9, h: 2.1 }, { at: -2, w: 1.2, h: 2.15 }, { at: 0.5, w: 1.5, sill: 0.9, h: 2.1 }]);
  wallP('z', M.lobby.x0, M.lobby.z0, M.lobby.z1, mintW, mintW);
  // 동쪽 벽 x=2: 사무실~분류실 문 (z -1)
  wallP('z', 2, M.office.z0, M.lobby.z1, creamW, mintW, [{ at: -1, w: 1.0 }]);
  // 분류실
  wallP('z', M.sorting.x1, M.sorting.z0, M.sorting.z1, creamW, creamW);
  wallP('x', M.sorting.z1, M.sorting.x0, M.sorting.x1, creamW, creamW);
  wallP('x', M.sorting.z0, M.sorting.x0, M.sorting.x1, extW, creamW, [{ at: 5, w: 1.6, sill: 1.0, h: 2.0 }]);
  // 사무실 북쪽(뒷마당 쪽) 벽 + 뒷문, 서쪽 숙직실 문
  wallP('x', M.office.z0, M.office.x0, M.office.x1, extW, creamW, [{ at: -1, w: 1.0 }]);
  wallP('z', M.office.x0, M.office.z0, M.office.z1, creamW, creamW, [{ at: -2.8, w: 0.95 }]);
  // 숙직실
  wallP('z', M.duty.x0, M.duty.z0, M.duty.z1, creamW, creamW, [{ at: -1.0, w: 1.2, sill: 1.0, h: 1.9 }]);
  wallP('x', M.duty.z0, M.duty.x0, M.duty.x1, extW, creamW);
  wallP('x', M.duty.z1, M.duty.x0, M.duty.x1, creamW, creamW);
  // 창 유리 (창틀 + 유리)
  function windowGlass(axis, fixed, at, w, y0, y1) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, y1 - y0), glassMat);
    if (axis === 'x') g.position.set(at, (y0 + y1) / 2, fixed); else { g.position.set(fixed, (y0 + y1) / 2, at); g.rotation.y = Math.PI / 2; }
    g.raycast = () => {}; scene.add(g);
    const fm = mat('#d8dcd8', { roughness: 0.5, metalness: 0.3 });
    const frame = (fw, fh, x, y, z) => { const b = box(scene, axis === 'x' ? fw : 0.06, fh, axis === 'x' ? 0.06 : fw, fm, axis === 'x' ? x : fixed, y, axis === 'x' ? fixed : x, false); return b; };
    frame(w, 0.05, at, y0, 0); frame(w, 0.05, at, y1, 0); frame(w, 0.05, at, (y0 + y1) / 2, 0);
    frame(0.05, y1 - y0, at - w / 2, (y0 + y1) / 2, 0); frame(0.05, y1 - y0, at + w / 2, (y0 + y1) / 2, 0); frame(0.04, y1 - y0, at, (y0 + y1) / 2, 0);
    // 성에 (창 아래 가장자리)
    const ft = canvasTexture(1024, 256, (gg, W, Hh) => {
      gg.clearRect(0, 0, W, Hh);
      const hz = gg.createLinearGradient(0, Hh, 0, 0); hz.addColorStop(0, 'rgba(225,238,250,0.32)'); hz.addColorStop(0.35, 'rgba(225,238,250,0.1)'); hz.addColorStop(1, 'rgba(225,238,250,0)'); gg.fillStyle = hz; gg.fillRect(0, 0, W, Hh);
      // 깃털 같은 서리 결: 아래에서 자라는 가는 선
      gg.strokeStyle = 'rgba(240,248,255,0.22)'; gg.lineWidth = 0.8;
      for (let i = 0; i < 260; i++) { let x = rnd() * W, y = Hh; const len = 10 + Math.pow(rnd(), 2) * 120; let a = -Math.PI / 2 + (rnd() - 0.5) * 1.2; gg.beginPath(); gg.moveTo(x, y); for (let k = 0; k < len; k += 4) { x += Math.cos(a) * 4; y += Math.sin(a) * 4; a += (rnd() - 0.5) * 0.35; gg.lineTo(x, y); if (rnd() < 0.12) { gg.moveTo(x, y); gg.lineTo(x + Math.cos(a + 0.9) * 6, y + Math.sin(a + 0.9) * 6); gg.moveTo(x, y); } } gg.stroke(); }
      for (let i = 0; i < 5000; i++) { const x = rnd() * W, y = Hh - Math.pow(rnd(), 2.5) * Hh; gg.fillStyle = `rgba(240,248,255,${0.1 + rnd() * 0.25})`; gg.fillRect(x, y, 0.8 + rnd() * 0.8, 0.8 + rnd() * 0.8); }
    }); owned.push(ft);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(w, (y1 - y0) * 0.5), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false }));
    if (axis === 'x') fr.position.set(at, y0 + (y1 - y0) * 0.25, fixed - 0.01); else { fr.position.set(fixed + 0.01, y0 + (y1 - y0) * 0.25, at); fr.rotation.y = Math.PI / 2; }
    fr.raycast = () => {}; scene.add(fr);
  }
  windowGlass('x', M.lobby.z1, -4.4, 1.7, 0.9, 2.1); windowGlass('x', M.lobby.z1, 0.5, 1.5, 0.9, 2.1);
  windowGlass('x', M.sorting.z0, 5, 1.6, 1.0, 2.0); windowGlass('z', M.duty.x0, -1.0, 1.2, 1.0, 1.9);
  // 창밖: 눈 내리는 마을 (사진 한 장) + 가로등 빛
  {
    const draw = (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#101a2e'); gr.addColorStop(0.6, '#1d2a40'); gr.addColorStop(1, '#c9d4e4'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { const x = 60 + i * 140, y = h * 0.62; g.fillStyle = '#0c1220'; g.fillRect(x, y - 40, 90, 50); g.fillStyle = '#e8eef6'; g.beginPath(); g.moveTo(x - 10, y - 40); g.lineTo(x + 45, y - 75); g.lineTo(x + 100, y - 40); g.fill(); g.fillStyle = i % 3 ? '#ffcf7a' : '#1a2234'; g.fillRect(x + 30, y - 25, 18, 14); }
      const lg = g.createRadialGradient(w * 0.7, h * 0.4, 0, w * 0.7, h * 0.4, 120); lg.addColorStop(0, 'rgba(255,210,140,0.8)'); lg.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = lg; g.fillRect(0, 0, w, h);
    };
    const m = frontMat('window-snow.jpg', { draw, w: 1024, h: 384, roughness: 1 });
    m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.55; m.emissiveMap = m.map;
    loadTex('window-snow.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; m.emissiveMap = t; m.needsUpdate = true; });
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), m); bd.position.set(-2, 1.6, M.lobby.z1 + 4); bd.rotation.y = Math.PI; bd.raycast = () => {}; scene.add(bd);
    const street = new THREE.PointLight(0xffc98a, 1.2, 9, 2); street.position.set(0.5, 3.2, M.lobby.z1 + 2.2); scene.add(street);
    const snowOut = B.floor(-8, M.lobby.z1, 4, M.lobby.z1 + 4, snowSet(4, 1.4)); snowOut.raycast = () => {};
  }

  // ═════════ 소리 ═════════
  const sfx = makeSfx();

  // ═════════ ① 분류실 ═════════
  tube(4.2, -2.0, { power: 1.4 }); tube(4.2, 2.0, { on: true, flick: true, power: 1.2 }); tube(6.6, -0.6, { power: 1.3, rotY: Math.PI / 2 });
  // 마을 지도 (남쪽 벽)
  const MAPDESC = '한솔리 배달 구역 지도\n\n윗말 (북쪽 산 밑) — 1구\n아랫말 (개울 이쪽 남쪽) — 2구\n개울건너 (다리 건너 동쪽) — 3구\n장터 (마을 한가운데) — 4구\n학교 앞 (서쪽) — 5구\n\n※ 98년 3월부터 장터 6~10번지는 5구로 넘김 (도로 공사)\n\n지도에 집마다 번지가 적혀 있어요. 학교 앞 문방구는 15번지, 우체국은 장터 1번지예요.';
  {
    // 집 자리 (지도 그림의 집과 같은 자리) [x, y, 번지, 이름]
    const HOUSES = [
      [0.36, 0.18, 3], [0.46, 0.2, 9], [0.56, 0.17, 14], [0.64, 0.22, 21],
      [0.36, 0.78, 4], [0.48, 0.8, 12], [0.6, 0.76, 27],
      [0.84, 0.36, 6], [0.9, 0.5, 18], [0.85, 0.66, 23], [0.92, 0.78, 29],
      [0.4, 0.48, 1, '우체국'], [0.5, 0.52, 5], [0.58, 0.47, 8, '철물점'], [0.62, 0.57, 10],
      [0.1, 0.36, 2], [0.18, 0.5, 11], [0.08, 0.62, 15, '문방구'], [0.2, 0.7, 22, '학교'],
    ];
    // 사진(손으로 그린 옛 지도) 위에 배달원이 펜으로 적은 글씨를 얹어요
    const ink = (g, text, x, y, size, col = 'rgba(38,28,20,0.92)', rot = 0, align = 'center') => {
      g.save(); g.translate(x, y); g.rotate(rot); g.globalCompositeOperation = 'multiply';
      g.font = size + 'px ' + HAND; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(text, 0, 0); g.restore();
    };
    const writeOn = (g, W, Hh) => {
      const k = W / 1536;
      ink(g, '윗말 1구', 0.5 * W, 0.085 * Hh, 52 * k, 'rgba(30,45,90,0.92)', -0.02);
      ink(g, '학교 앞 5구', 0.145 * W, 0.255 * Hh, 50 * k, 'rgba(70,30,80,0.92)', -0.03);
      ink(g, '장터 4구', 0.5 * W, 0.385 * Hh, 52 * k, 'rgba(110,25,20,0.92)', 0.02);
      ink(g, '아랫말 2구', 0.5 * W, 0.905 * Hh, 52 * k, 'rgba(110,60,10,0.92)', -0.015);
      ink(g, '개울건너 3구', 0.87 * W, 0.255 * Hh, 50 * k, 'rgba(20,70,30,0.92)', 0.02);
      ink(g, '개울', 0.755 * W, 0.2 * Hh, 34 * k, 'rgba(30,60,120,0.9)', 1.45);
      ink(g, '다리', 0.727 * W, 0.57 * Hh, 30 * k, 'rgba(60,40,20,0.9)');
      // 북쪽 표시
      g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(38,28,20,0.85)'; g.lineWidth = 3 * k;
      g.beginPath(); g.moveTo(0.06 * W, 0.17 * Hh); g.lineTo(0.06 * W, 0.06 * Hh); g.lineTo(0.05 * W, 0.085 * Hh); g.moveTo(0.06 * W, 0.06 * Hh); g.lineTo(0.07 * W, 0.085 * Hh); g.stroke(); g.restore();
      ink(g, '北', 0.06 * W, 0.035 * Hh, 34 * k);
      HOUSES.forEach(([x, y, n, label]) => {
        ink(g, String(n), x * W, y * Hh + 44 * k, 38 * k, 'rgba(25,20,15,0.95)');
        if (label) ink(g, label, x * W + 42 * k, y * Hh - 2 * k, 32 * k, 'rgba(25,20,15,0.9)', -0.03, 'left');
      });
      // 붙여 둔 쪽지: 빨간 볼펜 메모
      g.save(); g.translate(0.025 * W, 0.83 * Hh); g.rotate(-0.025);
      const mw = 0.36 * W, mh = 0.14 * Hh;
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(5 * k, 6 * k, mw, mh);
      const pg = g.createLinearGradient(0, 0, mw, mh); pg.addColorStop(0, '#f4ecd2'); pg.addColorStop(1, '#e6dab6'); g.fillStyle = pg; g.fillRect(0, 0, mw, mh);
      for (let yy = 34 * k; yy < mh; yy += 30 * k) { g.fillStyle = 'rgba(80,110,160,0.18)'; g.fillRect(8 * k, yy, mw - 16 * k, 1.5 * k); }
      g.fillStyle = 'rgba(235,230,205,0.55)'; g.save(); g.translate(mw / 2, 0); g.rotate(0.06); g.fillRect(-46 * k, -12 * k, 92 * k, 26 * k); g.restore();
      ink(g, '※ 98.3부터 장터 6~10번지는', 14 * k, 0.36 * mh, 36 * k, 'rgba(170,25,20,0.95)', 0, 'left');
      ink(g, '    5구로 넘김 (도로 공사)', 14 * k, 0.72 * mh, 36 * k, 'rgba(170,25,20,0.95)', 0, 'left');
      g.restore();
    };
    const draw = (g, W, Hh, img) => {
      if (img) { g.drawImage(img, 0, 0, W, Hh); writeOn(g, W, Hh); return; }
      // 사진을 못 불러오면: 종이 바탕 + 같은 배치로 그려요
      g.fillStyle = '#e4d6b0'; g.fillRect(0, 0, W, Hh);
      const zone = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * Hh) : g.moveTo(x * W, y * Hh))); g.closePath(); g.fill(); g.strokeStyle = col.replace(/[\d.]+\)$/, '0.9)'); g.lineWidth = 4; g.setLineDash([12, 8]); g.stroke(); g.setLineDash([]); };
      zone([[0.25, 0.04], [0.75, 0.04], [0.72, 0.3], [0.3, 0.3]], 'rgba(90,140,220,0.22)');
      zone([[0.3, 0.68], [0.68, 0.68], [0.7, 0.96], [0.28, 0.96]], 'rgba(230,160,60,0.22)');
      zone([[0.76, 0.2], [0.98, 0.2], [0.98, 0.9], [0.76, 0.9]], 'rgba(120,190,110,0.22)');
      zone([[0.32, 0.34], [0.68, 0.34], [0.68, 0.64], [0.32, 0.64]], 'rgba(220,90,90,0.2)');
      zone([[0.02, 0.2], [0.28, 0.2], [0.28, 0.8], [0.02, 0.8]], 'rgba(170,110,200,0.22)');
      g.strokeStyle = 'rgba(70,120,180,0.8)'; g.lineWidth = 14; g.beginPath(); g.moveTo(0.73 * W, 0); g.bezierCurveTo(0.7 * W, 0.4 * Hh, 0.76 * W, 0.6 * Hh, 0.72 * W, Hh); g.stroke();
      g.fillStyle = '#6a4a2a'; g.fillRect(0.69 * W, 0.5 * Hh, 0.08 * W, 0.03 * Hh);
      HOUSES.forEach(([x, y]) => { g.fillStyle = '#3a2a1c'; g.fillRect(x * W - 13, y * Hh - 10, 26, 20); });
      writeOn(g, W, Hh);
    };
    const tex = canvasTexture(1536, 1024, (g, W, Hh) => draw(g, W, Hh, null)); owned.push(tex);
    withImage('village-map.jpg', (img) => { draw(tex.image.getContext('2d'), 1536, 1024, img); tex.needsUpdate = true; });
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    place(mp, 4.6, 1.65, M.sorting.z1 - WT / 2 - 0.035, '-z'); mp.name = 'villageMap';
    box(scene, 2.18, 1.48, 0.02, darkWood, 4.6, 1.65, M.sorting.z1 - WT / 2 - 0.012, false);
    B.readable(mp, '마을 지도 보기', MAPDESC);
  }
  // 분류 칸 (동쪽 벽): 1~5구 × 1~3반. 칸 아래 서랍
  const RACK = { x: M.sorting.x1 - WT / 2 - 0.22, z: -0.6, w: 2.6, h: 1.5, y0: 0.75 };
  const binObjs = [];
  let rackDrawer = null, officeKey = null, rackDrawerHit = null;
  {
    const g = new THREE.Group(); place(g, RACK.x, 0, RACK.z, '-x');
    const front = tiledSet('dark-wood-back.jpg', flat('#2a1c12'), { roughness: 0.85, bump: 0.4 })(2, 1.2);
    // 칸 틀은 오래된 나무 사진, 뒷판은 어두운 합판 사진
    const back = new THREE.Mesh(new THREE.PlaneGeometry(RACK.w, RACK.h), front); back.position.set(0, RACK.y0 + RACK.h / 2, -0.19); g.add(back);
    const wood = woodOldSet(1, 1);
    for (let c = 0; c <= 5; c++) box(g, 0.03, RACK.h, 0.4, wood, -RACK.w / 2 + c * RACK.w / 5, RACK.y0 + RACK.h / 2, 0);
    for (let r = 0; r <= 3; r++) box(g, RACK.w, 0.03, 0.4, wood, 0, RACK.y0 + r * RACK.h / 3, 0);
    // 아래 받침장 + 서랍
    box(g, RACK.w + 0.06, RACK.y0, 0.44, wood, 0, RACK.y0 / 2, -0.01);
    rackDrawer = new THREE.Group(); rackDrawer.position.set(0, RACK.y0 * 0.55, 0.21); g.add(rackDrawer);
    box(rackDrawer, 0.7, 0.2, 0.03, darkWood, 0, 0, 0.015);
    box(rackDrawer, 0.66, 0.02, 0.36, darkWood, 0, -0.08, -0.17, false);
    box(rackDrawer, 0.12, 0.03, 0.03, steel, 0, 0.02, 0.04, false);
    officeKey = keyMesh('#c8a050', 1.1); officeKey.position.set(0, -0.06, -0.12); officeKey.visible = false; officeKey.name = 'officeKey'; rackDrawer.add(officeKey);
    hitBox(officeKey, 0.16, 0.06, 0.1, 0.06, 0, 0);
    B.item(officeKey, { id: 'officekey', name: '사무실 열쇠', icon: '🔑' });
    const dh = hitBox(rackDrawer, 0.74, 0.24, 0.08, 0, 0, 0.03); dh.name = 'rackDrawer'; rackDrawerHit = dh;
    B.look(dh, '서랍 열기', () => s.sorted ? '서랍이 열려 있어요.' : '잠겨 있어요. 서랍 위에 쪽지: 「못 넣은 편지 넷 — 다 넣으면 열림」');
    ctx.collider(RACK.x - 0.25, M.sorting.x1, RACK.z - RACK.w / 2 - 0.05, RACK.z + RACK.w / 2 + 0.05);
    // 칸 이름표 + 칸마다 조준 상자
    // 칸 위 이름 카드 (구) · 왼쪽 세로 카드 (반): 누렇게 바랜 종이에 도장 찍듯 인쇄한 글씨
    for (let c = 0; c < 5; c++) {
      const card = paperBoard(0.3, 0.1, 300, (gg, W, Hh) => { gg.globalCompositeOperation = 'multiply'; gg.strokeStyle = 'rgba(40,30,25,0.55)'; gg.lineWidth = 3; gg.strokeRect(8, 8, W - 16, Hh - 16); gg.fillStyle = 'rgba(30,25,35,0.92)'; gg.font = 'bold 62px ' + SERIF; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText((c + 1) + ' 구', W / 2, Hh * 0.55); gg.globalCompositeOperation = 'source-over'; });
      card.position.set(-RACK.w / 2 + (c + 0.5) * RACK.w / 5, RACK.y0 + RACK.h + 0.07, 0.2); card.rotation.z = (c % 2 ? 1 : -1) * 0.012; g.add(card);
    }
    const rowLab = paperBoard(0.17, RACK.h, 160, (gg, W, Hh) => { gg.globalCompositeOperation = 'multiply'; gg.fillStyle = 'rgba(30,25,35,0.92)'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; ['1반', '2반', '3반'].forEach((t, r) => { gg.font = 'bold 40px ' + SERIF; gg.fillText(t, W / 2, (r + 0.42) * Hh / 3); gg.font = '34px ' + HAND; gg.fillText(['1~10', '11~20', '21~30'][r] + '번지', W / 2, (r + 0.42) * Hh / 3 + 46); }); gg.strokeStyle = 'rgba(40,30,25,0.4)'; gg.lineWidth = 2; [1, 2].forEach((r) => { gg.beginPath(); gg.moveTo(12, r * Hh / 3); gg.lineTo(W - 12, r * Hh / 3); gg.stroke(); }); gg.globalCompositeOperation = 'source-over'; });
    rowLab.position.set(-RACK.w / 2 - 0.1, RACK.y0 + RACK.h / 2, 0.2); g.add(rowLab);
    const binEnv = frontMat('envelope.jpg', { draw: flat('#efe4c8'), roughness: 0.9 });
    for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) {
      const cx = -RACK.w / 2 + (c + 0.5) * RACK.w / 5, cy = RACK.y0 + RACK.h - (r + 0.5) * RACK.h / 3;
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.005), binEnv); env.position.set(cx, cy - 0.08, 0.12); env.rotation.x = -0.25; env.visible = false; g.add(env);
      const hb = hitBox(g, RACK.w / 5 - 0.06, RACK.h / 3 - 0.06, 0.3, cx, cy, 0.08); hb.name = `bin-${c + 1}-${r + 1}`;
      const bin = { col: c + 1, row: r + 1, env, hb, letter: -1 };
      binObjs.push(bin);
      ctx.interact(hb, {
        prompt: () => s.sorted ? null : s.holding >= 0 ? '편지 꽂기' : bin.letter >= 0 ? '편지 빼기' : null,
        use: () => {
          if (s.holding >= 0) {
            if (bin.letter >= 0) return ctx.ui.toast('이 칸엔 이미 편지가 있어요.');
            bin.letter = s.holding; s.placed[s.holding] = bin; env.visible = true; ctx.inv.remove('letter'); s.holding = -1; sfx.paper();
            if (s.placed.every((p) => p)) checkSort();
          } else if (bin.letter >= 0) {
            const i = bin.letter; bin.letter = -1; s.placed[i] = null; env.visible = false; takeLetter(i);
          }
        },
      });
    }
  }
  function takeLetter(i) {
    s.holding = i; sfx.paper();
    ctx.inv.add({ id: 'letter', name: '편지 — ' + LETTERS[i].addr.replace('한솔리 ', ''), icon: '✉️' });
    ctx.ui.note(`편지 봉투\n\n받는 곳: ${LETTERS[i].addr}\n받는 분: ${LETTERS[i].to}\n보낸 이: ${LETTERS[i].from}\n\n(분류 칸에 꽂아야 해요.)`);
  }
  function checkSort() {
    const ok = LETTERS.every((L, i) => s.placed[i] && s.placed[i].col === L.bin[0] && s.placed[i].row === L.bin[1]);
    if (ok) {
      s.sorted = true; sfx.bell(); sfx.drawer(); rackDrawerHit.visible = false;
      later(500, () => { officeKey.visible = true; let t = 0; ctx.anim((dt) => { t += dt; rackDrawer.position.z = 0.21 + Math.min(1, t / 0.7) * 0.3; return t > 0.7; }); ctx.ui.toast('「딸랑」 분류함 종이 울리고, 아래 서랍이 스르륵 열렸어요.'); });
    } else {
      sfx.thud();
      later(600, () => {
        binObjs.forEach((b) => { b.letter = -1; b.env.visible = false; }); s.placed = [null, null, null, null];
        stackEnvs.forEach((e) => { e.visible = true; });
        ctx.ui.toast('…종이 울리지 않아요. 어딘가 잘못 꽂혔나 봐요. 편지들이 다시 분류대로 돌아왔어요.');
      });
    }
  }
  // 분류대 + 편지 더미
  const stackEnvs = [];
  {
    const g = new THREE.Group(); g.position.set(5.0, 0, 0.6); scene.add(g);
    topBox(g, 1.8, 0.05, 0.9, woodSet(1.2, 0.6), darkWood, 0, 0.88, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.05, 0.86, 0.05, greySteel, a * 0.84, 0.43, b * 0.4));
    box(g, 1.7, 0.03, 0.8, greySteel, 0, 0.3, 0, false);
    ctx.collider(4.05, 5.95, 0.1, 1.1);
    const envMat = frontMat('envelope.jpg', { draw: flat('#efe4c8'), roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.14), [envMat, envMat, envMat, envMat, envMat, envMat]);
      e.position.set(-0.3 + (i % 2) * 0.02, 0.91 + i * 0.008, 0.1 - (i % 2) * 0.015); e.rotation.y = (i - 1.5) * 0.12; g.add(e); stackEnvs.push(e);
    }
    const sh = hitBox(g, 0.4, 0.12, 0.3, -0.3, 0.93, 0.1); sh.name = 'letterStack';
    ctx.interact(sh, {
      prompt: () => s.sorted || s.holding >= 0 ? null : stackEnvs.some((e) => e.visible) ? '편지 한 통 집기' : null,
      use: () => {
        const i = [0, 1, 2, 3].find((k) => !s.placed[k]);
        if (i === undefined) return;
        stackEnvs[3 - i] && (stackEnvs.filter((e) => e.visible).pop().visible = false);
        takeLetter(i);
      },
    });
    // 국장님 쪽지 (분류대 위)
    const memo = sheet(0.2, 0.15, (gg) => { inkLines(gg, ['오늘 못 넣은 편지 넷.', '분류 끝내면 서랍 열림.', '— 차'], 30, 80, 38, 58, '#1f2a44'); }, { px: 500 });
    memo.rotation.x = -Math.PI / 2; memo.rotation.z = 0.2; memo.position.set(0.35, 0.915, -0.1); g.add(memo); memo.name = 'sortMemo';
    B.readable(memo, '쪽지 읽기', '오늘 못 넣은 편지 넷.\n분류 끝내면 서랍 열림. 사무실 열쇠는 늘 거기 둔다.\n\n— 차\n\n(국장님 글씨예요. 내가 여기서 잠든 걸 잊고 문을 잠그신 것 같아요.)');
  }
  // 우편 행낭 더미 · 소포 (장식)
  {
    // 우편 행낭 셋 (오려 낸 사진, 늘 나를 봐요)
    stand('mailbag.webp', 0.44, 0.84, 2.75, 0, -3.4, { round: true });
    stand('mailbag.webp', 0.38, 0.72, 3.35, 0, -3.25, { round: true });
    stand('mailbag.webp', 0.34, 0.65, 2.95, 0, -2.85, { round: true });
    ctx.collider(2.3, 3.7, -3.9, -2.5);
    const parcelMat = frontMat('parcel.jpg', { fallback: '#a8825a', roughness: 0.9 });
    const parcel = (x, z, w, h, d) => { const m = box(scene, w, h, d, parcelMat, x, h / 2, z); m.rotation.y = rnd(); };
    parcel(7.3, 3.4, 0.5, 0.35, 0.4); { const m = box(scene, 0.36, 0.26, 0.3, parcelMat, 7.25, 0.48, 3.35); m.rotation.y = 0.5; }
    ctx.collider(6.9, 7.7, 3.0, 3.8);
  }
  // 반송함 (북동쪽 구석): 4자리 숫자 바퀴
  let repliesObj = null;
  { const L = new THREE.PointLight(0xfff0d8, 0.7, 4, 2); L.position.set(6.6, 2.4, -2.9); scene.add(L); }
  {
    const g = new THREE.Group(); place(g, 7.45, 0, -3.1, '-x');
    const cab = photoBox(g, 0.9, 1.05, 0.5, frontMat('deadbox.jpg', { draw: (gg, w, h) => { gg.fillStyle = '#2f4a38'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#1a2a20'; gg.lineWidth = 3; gg.strokeRect(10, 10, w - 20, h - 20); }, roughness: 0.55, metalness: 0.3 }), steelGreenSet(0.6, 0.7), 0, 0.525, 0);
    cab.name = 'deadBox';
    const label = paperBoard(0.5, 0.12, 400, (gg, W, Hh) => { gg.globalCompositeOperation = 'multiply'; gg.strokeStyle = 'rgba(160,36,28,0.85)'; gg.lineWidth = 6; gg.strokeRect(6, 6, W - 12, Hh - 12); gg.fillStyle = 'rgba(160,36,28,0.92)'; gg.font = 'bold 58px ' + SERIF; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('반 송 함', W / 2, Hh * 0.55); gg.globalCompositeOperation = 'source-over'; });
    label.position.set(0, 0.92, 0.252); g.add(label);
    const lab2 = paperBoard(0.5, 0.08, 400, (gg, W, Hh) => { gg.fillStyle = 'rgba(40,32,28,0.92)'; gg.textAlign = 'center'; const tx = '받는 이 없는 편지 · 주인 찾을 때까지'; let fz = 30; do { gg.font = fz + 'px ' + HAND; } while (gg.measureText(tx).width > W - 28 && --fz > 12); gg.fillText(tx, W / 2, Hh * 0.72); });   // 띠 폭에 맞춰 글씨 크기
    lab2.position.set(0, 0.8, 0.252); g.add(lab2);
    ctx.collider(7.1, M.sorting.x1, -3.6, -2.6);
    const lid = new THREE.Group(); lid.position.set(0, 1.05, -0.25); g.add(lid);
    box(lid, 0.92, 0.04, 0.52, steelGreenSet(0.6, 0.4), 0, 0.02, 0.25);
    B.wheels({ parent: g, x: 0, y: 0.55, z: 0.27, n: 4, answer: CODE.dead, onSolve: () => {
      s.dead = true; sfx.drawer();
      ctx.anim(tween(lid, 'rotation', 'x', -1.7, 2.2));
      ctx.anim(() => { if (lid.rotation.x > -1.69) return false; repliesObj.visible = true; return true; });   // 뚜껑이 다 열린 뒤에 보여요
      ctx.ui.toast('철컥, 반송함 뚜껑이 열렸어요. 안에 편지가 가득해요.');
    } });
    B.look(cab, '반송함 살펴보기', '「받는 이 없는 편지 · 주인 찾을 때까지」 네 자리 숫자 바퀴로 잠겨 있어요. 틈으로 빽빽한 편지 더미가 보여요.');
    // 답장 꾸러미 (끈으로 묶은 편지 묶음)
    repliesObj = new THREE.Group(); repliesObj.position.set(0, 1.1, 0.02); repliesObj.visible = false; g.add(repliesObj);
    for (let i = 0; i < 9; i++) { const e = box(repliesObj, 0.24, 0.012, 0.15, mat(['#efe4c8', '#f3eee0', '#e4d4b0', '#dfe6ee'][i % 4], { roughness: 0.9 }), (rnd() - 0.5) * 0.02, i * 0.013, (rnd() - 0.5) * 0.02, false); e.rotation.y = (rnd() - 0.5) * 0.2; }
    box(repliesObj, 0.02, 0.13, 0.155, mat('#a0241c'), 0, 0.06, 0, false); box(repliesObj, 0.245, 0.13, 0.02, mat('#a0241c'), 0, 0.06, 0, false);
    hitBox(repliesObj, 0.3, 0.18, 0.22, 0, 0.06, 0); repliesObj.name = 'replies';
    ctx.interact(repliesObj, {
      prompt: () => repliesObj.visible ? '편지 꾸러미 꺼내기' : null,
      use: () => {
        repliesObj.visible = false; ctx.inv.add({ id: 'replies', name: '답장 꾸러미', icon: '💌' });
        ctx.ui.note(REPLIES);
      },
    });
  }
  const spawnSort = { x: 3.4, z: 2.6 };

  // 분류실 → 사무실 문
  function hdoor({ axis, at, fixed, w = 1.0, h = 2.15, front, opensTo, lock = null, title = '문', prompt = '문 열기', onOpen, name }) {
    const hinge = new THREE.Group();
    let base = 0, swing;
    if (axis === 'x') { hinge.position.set(at - w / 2, 0, fixed); swing = opensTo === '+z' ? -1 : 1; }
    else { hinge.position.set(fixed, 0, at - w / 2); base = -Math.PI / 2; swing = opensTo === '-x' ? -1 : 1; }
    hinge.rotation.y = base; scene.add(hinge);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), [edge, edge, edge, edge, front, front]);
    leaf.position.set(w / 2, h / 2, 0); leaf.castShadow = true; hinge.add(leaf);
    if (name) leaf.name = name;
    cylinder(hinge, 0.025, 0.025, 0.12, steel, w - 0.09, 1.0, 0.05, 10).rotation.x = Math.PI / 2;
    cylinder(hinge, 0.025, 0.025, 0.12, steel, w - 0.09, 1.0, -0.05, 10).rotation.x = Math.PI / 2;
    const col = axis === 'x' ? ctx.collider(at - w / 2, at + w / 2, fixed - WT / 2, fixed + WT / 2) : ctx.collider(fixed - WT / 2, fixed + WT / 2, at - w / 2, at + w / 2);
    const d = { hinge, leaf, isOpen: false, open, col };
    function open() {
      if (d.isOpen) return;
      d.isOpen = true; col.off = true; ctx.sound.play('door');
      ctx.anim(tween(hinge, 'rotation', 'y', base + swing * 1.5, 1.4));
      if (onOpen) onOpen();
    }
    ctx.interact(hinge, { prompt: () => d.isOpen ? null : (typeof prompt === 'function' ? prompt() : prompt), use: () => (typeof lock === 'function' ? lock(open) : B.tryUnlock(lock, title, open)) });
    return d;
  }
  const doorDraw = (col) => (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h * 0.42); g.strokeRect(20, h * 0.5, w - 40, h * 0.45); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(24, 24, w - 48, 30); };
  const officeDoorMat = frontMat('door-wood.jpg', { draw: doorDraw('#7a6a54'), w: 256, h: 512 });
  const officeDoor = hdoor({ axis: 'z', at: -1, fixed: 2, opensTo: '-x', front: officeDoorMat, lock: { key: 'officekey', lockedText: '사무실 쪽 문이 잠겨 있어요. 국장님이 잠그고 가셨어요.' }, prompt: '사무실 문 열기', name: 'officeDoor', onOpen: () => { s.officeOpen = true; } });

  // ═════════ ② ~ ③ 사무실 ═════════
  tube(-3.5, -1.0, { power: 1.5 }); tube(-0.5, -1.0, { on: false, flick: true, power: 1.3 });
  // 개국 현판 (북쪽 벽, 책상 위)
  const PLAQUE = '현판\n\n韓率里郵遞局\n한솔리 우체국\n\n開局 一九六九年 三月 二日\n\n(한자 숫자예요. 一 1 · 二 2 · 三 3 · 六 6 · 九 9)';
  {
    const p = board(1.5, 0.42, 900, (g, W, Hh) => {
      const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#3a2818'); gr.addColorStop(1, '#22160c'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      g.strokeStyle = '#b89a50'; g.lineWidth = 8; g.strokeRect(8, 8, W - 16, Hh - 16);
      g.fillStyle = '#e8cf86'; g.textAlign = 'center'; g.font = "bold 92px 'Batang', serif"; g.fillText('韓率里郵遞局', W / 2, Hh * 0.52);
      g.font = "34px 'Batang', serif"; g.fillText('開局  一九六九年  三月  二日', W / 2, Hh * 0.86);
    }, { roughness: 0.45 });
    place(p, -3.4, 2.3, M.office.z0 + WT / 2 + 0.02, '+z'); p.name = 'plaque';
    B.readable(p, '현판 보기', PLAQUE);
  }
  // 국장님 책상: 서랍 0302 → 수첩. 유리 밑 사진
  let deskDrawer = null;
  {
    const g = new THREE.Group(); g.position.set(-3.4, 0, -2.85); scene.add(g);
    const top = frontMat('desk-top.jpg', { draw: (gg, w, h) => { gg.fillStyle = '#2f5a3e'; gg.fillRect(0, 0, w, h); gg.fillStyle = 'rgba(255,255,255,0.08)'; gg.fillRect(0, 0, w, 12); }, roughness: 0.15 });
    topBox(g, 1.6, 0.04, 0.8, top, greySteel, 0, 0.76, 0);
    photoBox(g, 1.6, 0.72, 0.76, frontMat('desk-front.jpg', { draw: (gg, w, h) => { gg.fillStyle = '#8a9096'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#5a5e62'; gg.lineWidth = 4; [0.25, 0.5, 0.75].forEach((f) => { gg.strokeRect(w * 0.64, h * (f - 0.24), w * 0.34, h * 0.22); }); }, roughness: 0.5, metalness: 0.3 }), greySteel, 0, 0.37, 0);
    ctx.collider(-4.25, -2.55, -3.3, -2.4);
    // 가운데 얇은 서랍 (번호 자물쇠)
    deskDrawer = new THREE.Group(); deskDrawer.position.set(-0.25, 0.64, 0.38); g.add(deskDrawer);
    box(deskDrawer, 0.6, 0.1, 0.02, greySteel, 0, 0, 0.01);
    box(deskDrawer, 0.56, 0.02, 0.5, greySteel, 0, -0.04, -0.25, false);
    box(deskDrawer, 0.14, 0.025, 0.025, steel, 0, 0, 0.03, false);
    const dial = board(0.08, 0.04, 160, (gg, W, Hh) => { gg.fillStyle = '#222'; gg.fillRect(0, 0, W, Hh); gg.fillStyle = '#ddd'; gg.font = 'bold 50px monospace'; gg.textAlign = 'center'; gg.fillText('0000', W / 2, Hh * 0.8); }); dial.position.set(0.2, 0, 0.022); deskDrawer.add(dial);
    const dh = hitBox(deskDrawer, 0.64, 0.14, 0.08, 0, 0, 0.02); dh.name = 'deskDrawer';
    // 수첩
    const nb = new THREE.Group(); nb.position.set(0, -0.02, -0.2); nb.visible = false; deskDrawer.add(nb);
    {   // 남색 천 표지 수첩: 종이 사진에 남색을 곱하고 흰 이름표
      const cover = paperTex(240, 340, (gg, W, Hh) => {
        gg.globalCompositeOperation = 'multiply'; gg.fillStyle = '#2b3a5c'; gg.fillRect(0, 0, W, Hh); gg.globalCompositeOperation = 'source-over';
        gg.fillStyle = 'rgba(0,0,0,0.25)'; gg.fillRect(0, 0, 18, Hh);
        gg.fillStyle = '#efe8d6'; gg.fillRect(60, 60, 140, 70); gg.strokeStyle = '#8a7a5a'; gg.lineWidth = 2; gg.strokeRect(60, 60, 140, 70);
        gg.fillStyle = '#1e2a44'; gg.font = '40px ' + HAND; gg.textAlign = 'center'; gg.fillText('수첩 1999', 130, 108);
      }, { file: 'envelope.jpg', base: '#2b3a5c', tint: null });
      const edge = mat('#e9e2cf', { roughness: 0.9 }), cm = new THREE.MeshStandardMaterial({ map: cover, roughness: 0.75 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.17), [edge, edge, cm, cm, edge, edge]); b.castShadow = true; nb.add(b);
    }
    hitBox(nb, 0.16, 0.05, 0.2); nb.name = 'notebook';
    B.readable(nb, '국장님 수첩 읽기', NOTEBOOK);
    ctx.interact(dh, { prompt: () => s.drawer ? null : '서랍 열기', use: () => ctx.ui.keypad({ title: '책상 서랍', length: 4, check: (c) => c === CODE.drawer, onSuccess: () => {
      s.drawer = true; dh.visible = false; nb.visible = true; sfx.drawer();
      let t = 0; ctx.anim((dt) => { t += dt; deskDrawer.position.z = 0.38 + Math.min(1, t / 0.6) * 0.3; return t > 0.6; });
    } }) });
    // 유리 밑 메모 · 사진
    const memo = sheet(0.14, 0.1, (gg) => { inkLines(gg, ['서랍 번호', '= 우리 국 생일', '(자꾸 잊는다)'], 30, 90, 46, 70, '#1f2a44'); }, { px: 500, file: null, base: '#f6e88a' });
    memo.rotation.x = -Math.PI / 2; memo.rotation.z = -0.15; memo.position.set(0.5, 0.782, 0.18); g.add(memo); memo.name = 'deskMemo';
    B.readable(memo, '쪽지 읽기', '노란 쪽지 (유리 밑)\n\n서랍 번호 = 우리 국 생일\n(자꾸 잊는다)');
    const photoDraw = (gg, W, Hh, img) => {
      if (img) gg.drawImage(img, 0, 0, W, Hh); else { gg.fillStyle = '#efe6d2'; gg.fillRect(0, 0, W, Hh); gg.fillStyle = '#7a6a52'; gg.fillRect(16, 16, W - 32, Hh - 32); }
      // 자전거 뒤 번호판
      gg.save(); gg.translate(0.8 * W, 0.565 * Hh); gg.rotate(-0.01); gg.fillStyle = 'rgba(30,24,18,0.9)'; gg.font = 'bold ' + Math.round(0.034 * W) + 'px ' + SERIF; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('한솔 207', 0, 0); gg.restore();
      // 사진 위 흰 잉크 손글씨
      gg.save(); gg.translate(0.06 * W, 0.93 * Hh); gg.rotate(-0.02); gg.fillStyle = 'rgba(245,240,228,0.88)'; gg.font = Math.round(0.05 * W) + 'px ' + HAND; gg.fillText('1971. 3. 첫 배달 날', 0, 0); gg.restore();
    };
    const photoTex = canvasTexture(768, 576, (gg, W, Hh) => photoDraw(gg, W, Hh, null)); owned.push(photoTex);
    withImage('postman-photo.jpg', (img) => { photoDraw(photoTex.image.getContext('2d'), 768, 576, img); photoTex.needsUpdate = true; });
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.1275), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.4 }));
    ph.rotation.x = -Math.PI / 2; ph.rotation.z = 0.1; ph.position.set(-0.45, 0.782, 0.16); g.add(ph); ph.name = 'deskPhoto';
    B.readable(ph, '사진 보기', '빛바랜 흑백 사진 (책상 유리 밑)\n\n흙길에서 짐 실은 자전거 옆에 선 젊은 집배원. 자전거 뒤 번호판에 「한솔 207」.\n사진 밑에 「1971. 3. 첫 배달 날」');
    // 스탠드
    const lampG = new THREE.Group(); lampG.position.set(0.6, 0.78, -0.25); g.add(lampG);
    stand('lamp-desk.webp', 0.36, 0.46, 0, 0, 0, { parent: lampG, round: true, roughness: 0.5 });
    const dl = new THREE.PointLight(0xffd8a0, 1.0, 3.5, 2); dl.position.set(0, 0.3, 0.08); lampG.add(dl);
  }
  // 금고 (서쪽 벽): 1520 → 숙직실 열쇠 + 우체통 열쇠
  let safeDoor = null;
  {
    const g = new THREE.Group(); place(g, M.office.x0 + WT / 2 + 0.33, 0, -0.5, '+x');
    const sm = frontMat('safe.jpg', { draw: (gg, w, h) => { gg.fillStyle = '#2f4a3a'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#1a2a20'; gg.lineWidth = 8; gg.strokeRect(14, 14, w - 28, h - 28); gg.fillStyle = '#c8a050'; gg.beginPath(); gg.arc(w * 0.5, h * 0.42, 34, 0, Math.PI * 2); gg.fill(); }, roughness: 0.45, metalness: 0.4 });
    const side = steelGreenSet(0.7, 0.8);
    // 몸통 (속이 빈 상자) + 문
    box(g, 0.64, 0.05, 0.6, side, 0, 0.025, 0); box(g, 0.64, 0.05, 0.6, side, 0, 0.775, 0);
    box(g, 0.05, 0.8, 0.6, side, -0.295, 0.4, 0); box(g, 0.05, 0.8, 0.6, side, 0.295, 0.4, 0); box(g, 0.64, 0.8, 0.05, side, 0, 0.4, -0.275);
    const hinge = new THREE.Group(); hinge.position.set(-0.32, 0, 0.3); g.add(hinge);
    safeDoor = photoBox(hinge, 0.64, 0.8, 0.05, sm, side, 0.32, 0.4, 0.025);
    const dhb = hitBox(hinge, 0.66, 0.82, 0.1, 0.32, 0.4, 0.04); dhb.name = 'safe';
    ctx.collider(M.office.x0, M.office.x0 + 0.75, -0.85, -0.15);
    ctx.interact(dhb, { prompt: () => s.safe ? null : '금고 다이얼 돌리기', use: () => ctx.ui.keypad({ title: '금고', length: 4, check: (c) => c === CODE.safe, onSuccess: () => {
      s.safe = true; dhb.visible = false; sfx.safe(); ctx.anim(tween(hinge, 'rotation', 'y', -1.7, 1.2));
      ctx.ui.toast('묵직한 금고 문이 열렸어요.');
    } }) });
    // 안: 숙직실 열쇠 · 우체통 열쇠 (아래 칸), 돈봉투 (위 칸)
    const k1 = keyMesh('#9aa0a8', 1.0); k1.position.set(-0.1, 0.07, 0.05); k1.name = 'dutyKey'; g.add(k1); hitBox(k1, 0.16, 0.06, 0.1, 0.06, 0, 0);
    const k2 = keyMesh('#c8302a', 1.0); k2.position.set(0.12, 0.07, 0.08); k2.name = 'postKey'; g.add(k2); hitBox(k2, 0.16, 0.06, 0.1, 0.06, 0, 0);
    B.item(k1, { id: 'dutykey', name: '숙직실 열쇠', icon: '🗝️', when: () => s.safe });
    B.item(k2, { id: 'postkey', name: '우체통 열쇠', icon: '📮', when: () => s.safe });
    const env = box(g, 0.24, 0.02, 0.14, frontMat('envelope.jpg', { draw: flat('#e8dcc0'), roughness: 0.9 }), 0, 0.06, -0.15, false); env.name = 'safeEnv';
    hitBox(env, 0.26, 0.06, 0.16);
    B.readable(env, '봉투 보기', '「퇴직 선물 — 직원 일동」 봉투예요. 국장님이 깜빡 두고 가셨어요.\n봉투 뒤에 국장님 글씨: 「이런 걸 왜… 고맙다.」');
  }
  {   // 국장님 사진 (30년 근속 기념)
    const pm = frontMat('director.jpg', { draw: (g, w, h) => { g.fillStyle = '#b8a888'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a44'; g.beginPath(); g.ellipse(w / 2, h * 0.95, w * 0.42, h * 0.4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d8b898'; g.beginPath(); g.ellipse(w / 2, h * 0.4, w * 0.2, h * 0.17, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c8c8c8'; g.beginPath(); g.ellipse(w / 2, h * 0.27, w * 0.2, h * 0.07, 0, Math.PI, 0); g.fill(); }, w: 256, h: 320, roughness: 0.4 });
    const fr = new THREE.Group(); place(fr, M.office.x0 + WT / 2 + 0.03, 1.75, -0.5, '+x'); fr.name = 'directorPhoto';
    box(fr, 0.56, 0.68, 0.03, mat('#5a4028', { roughness: 0.5 }), 0, 0, 0);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.56), pm); ph.position.z = 0.017; fr.add(ph);
    const cap = paperBoard(0.46, 0.06, 400, (g, W, Hh) => { g.fillStyle = 'rgba(40,28,20,0.92)'; g.font = 'bold 30px ' + ROUND; g.textAlign = 'center'; g.fillText('차정만 국장 · 30년 근속', W / 2, Hh * 0.75); }); cap.position.set(0, -0.38, 0.017); fr.add(cap);
    hitBox(fr, 0.58, 0.8, 0.06, 0, -0.04, 0);
    B.look(fr, '사진 보기', '「차정만 국장 · 30년 근속」 액자예요. 희끗한 머리, 사람 좋은 웃음. 1969년 개국 때부터 이 우체국을 지켜 오셨대요.');
  }
  // 창구 안쪽 책상: 접수 장부 · 소인기 · 저울
  const LEDGER = '우편 접수 장부 — 1999. 12. 24.\n\n① 박○○ → 서울    규격 편지 1통 (20g)            170원\n② 김○○ → 부산    규격외 편지 1통 (45g)          260원\n③ 이○○ → 대구    엽서 3장                        420원\n④ 최○○ → 서울    규격 편지 1통 (40g) · 등기   1,090원\n⑤ 차정만 → 한솔리 윗말 14 (본인)\n      엽서 2장 · 규격외 편지 1통 (80g) · 등기   ___원\n      (요금 칸이 비어 있어요. 국장님이 또 잊으셨나 봐요.)';
  {
    const g = new THREE.Group(); g.position.set(-2.6, 0, 1.45); scene.add(g);
    const p = sheet(0.42, 0.3, (gg, W) => { gg.fillStyle = '#1f2a44'; gg.font = 'bold 34px ' + ROUND; gg.fillText('우편 접수 장부 99.12.24', 30, 58); inkLines(gg, ['박 → 서울  규격 20g   170', '김 → 부산  규격외 45g  260', '이 → 대구  엽서 3   420', '최 → 서울  규격 40g 등기 1,090', '차정만 → 윗말 14 (본인)', '  엽서2 · 규격외 80g 등기  ___'], 30, 118, 30, 52); }, { px: 700, file: 'letter-paper.jpg' });
    p.rotation.x = -Math.PI / 2; p.position.set(0, 1.032, 0.05); g.add(p); p.name = 'ledger';
    B.readable(p, '접수 장부 읽기', LEDGER);
  }
  // 창구 (z=2): 나무 아랫단 + 유리 칸막이 + 위쪽 벽, 동쪽 끝에 여닫이 칸막이 문
  {
    const z = 2, x0 = M.office.x0, gateA = 0.55, gateB = 1.55;
    const len = gateA - x0;
    const front = counterSet(len / 1.6, 1);
    const ct = photoBox(scene, len, 1.0, 0.5, front, woodSet(len / 2, 0.4), (x0 + gateA) / 2, 0.5, z);
    topBox(scene, len + 0.1, 0.04, 0.62, woodSet(len / 1.6, 0.5), darkWood, (x0 + gateA) / 2, 1.02, z);
    ctx.collider(x0, gateA, z - 0.3, z + 0.3);
    // 유리 칸막이 + 말하는 구멍
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), glassMat); gl.position.set((x0 + gateA) / 2, 1.55, z + 0.12); gl.raycast = () => {}; scene.add(gl);
    for (let i = 0; i <= 4; i++) box(scene, 0.04, 1.0, 0.04, mat('#c8ccc8', { metalness: 0.5 }), x0 + i * len / 4, 1.55, z + 0.12, false);
    box(scene, len, 0.05, 0.05, mat('#c8ccc8', { metalness: 0.5 }), (x0 + gateA) / 2, 2.07, z + 0.12, false);
    ['1', '2', '3'].forEach((n, i) => { const sg = enamelSign(0.36, 0.11, ['우편', '소포', '예금'][i]); sg.position.set(x0 + (i + 0.5) * len / 3 + 0.3, 2.2, z + 0.13); scene.add(sg); });
    wallP('x', z, x0, 2, creamW, mintW, [{ at: (x0 + gateA) / 2, w: len, h: 2.1 }, { at: (gateA + gateB) / 2, w: gateB - gateA, h: 2.15 }]);
    // 칸막이 문 (반쪽 문)
    const hinge = new THREE.Group(); hinge.position.set(gateA, 0, z); scene.add(hinge);
    const leaf = box(hinge, gateB - gateA, 1.0, 0.05, woodSet(0.5, 0.4), (gateB - gateA) / 2, 0.5, 0); leaf.name = 'counterGate';
    const col = ctx.collider(gateA, gateB, z - 0.05, z + 0.05);
    let open = false;
    ctx.interact(hinge, { prompt: () => open ? null : '칸막이 문 열기', use: () => { open = true; col.off = true; ctx.sound.play('door'); ctx.anim(tween(hinge, 'rotation', 'y', -1.5, 1.6)); } });
  }
  {   // 소포 저울 (사진, 장식)
    const sc = cutPlane('scale.webp', 0.37, 0.42, { roughness: 0.5 });   // 사진 비율 0.88
    place(sc, -0.6, 1.25, 1.92, '+z'); sc.name = 'scale';
    B.look(sc, '저울 보기', '하얀 소포 저울이에요. 바늘이 0에 멈춰 있어요.');
  }
  // 소인기 (창구 위, 사무실 쪽): 날짜 넘기기 · 소인 찍기
  const stampTex = canvasTexture(256, 96, () => {}); owned.push(stampTex);
  const drawStamp = () => { const g = stampTex.image.getContext('2d'); g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#f2e6c8'; g.font = 'bold 54px monospace'; g.textAlign = 'center'; g.fillText(`99.12.${String(s.day).padStart(2, '0')}`, 128, 66); stampTex.needsUpdate = true; };
  drawStamp();
  {
    const g = new THREE.Group(); g.position.set(-4.6, 1.04, 1.8); g.rotation.y = Math.PI; scene.add(g);
    box(g, 0.34, 0.04, 0.24, darkWood, 0, 0.02, 0);
    box(g, 0.1, 0.22, 0.12, blackIron, 0, 0.15, -0.04);
    const arm = new THREE.Group(); arm.position.set(0, 0.26, -0.04); g.add(arm);
    box(arm, 0.05, 0.03, 0.26, blackIron, 0, 0, 0.1);
    cylinder(arm, 0.025, 0.025, 0.06, mat('#6a1a14'), 0, 0, 0.24, 10);
    const head = cylinder(g, 0.05, 0.05, 0.05, blackIron, 0, 0.06, 0.06, 18); head.name = 'stampHead';
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshStandardMaterial({ map: stampTex, emissive: '#ffffff', emissiveMap: stampTex, emissiveIntensity: 0.25 }));
    disp.position.set(0, 0.17, 0.021); g.add(disp);
    const wheel = cylinder(g, 0.035, 0.035, 0.03, steel, 0.16, 0.17, 0.03, 14); wheel.rotation.z = Math.PI / 2;
    const wh = hitBox(g, 0.08, 0.1, 0.1, 0.18, 0.17, 0.03); wh.name = 'stampWheel';
    ctx.interact(wh, { prompt: () => s.stamped ? null : '날짜 바퀴 돌리기', use: () => { s.day = s.day >= 31 ? 1 : s.day + 1; drawStamp(); sfx.tick(); } });
    const hh = hitBox(g, 0.18, 0.18, 0.2, -0.03, 0.12, 0.04); hh.name = 'stamp';
    // 손잡이(팔·꼭지)나 몸통 어디를 눌러도 소인이 찍혀요 (가까이 서면 손잡이가 앞을 가려서)
    const stampAct = {
      prompt: () => s.stamped ? null : ctx.inv.has('replies') ? '꾸러미에 소인 찍기' : '소인기 살펴보기',
      use: () => {
        if (!ctx.inv.has('replies')) return ctx.ui.toast(`날짜 도장 기계예요. 날짜가 99.12.${String(s.day).padStart(2, '0')}에 맞춰져 있어요. 옆에 바퀴가 있어요.`);
        let t = 0; ctx.anim((dt) => { t += dt; arm.rotation.x = Math.sin(Math.min(1, t / 0.4) * Math.PI) * 0.5; return t > 0.4; }); sfx.stamp();
        if (s.day !== 24 && !(s.day === 25 && midnight)) return ctx.ui.toast(`「쾅」… 찍고 보니 99.12.${String(s.day).padStart(2, '0')}. 오늘 날짜가 아니에요. 잉크를 닦아 냈어요.`);
        s.stamped = true; ctx.ui.toast(`「쾅」 꾸러미 맨 위에 오늘 날짜 소인이 찍혔어요. 99.12.${String(s.day).padStart(2, '0')}.`);
        packBag();
      },
    };
    ctx.interact(hh, stampAct); ctx.interact(g, stampAct);
  }
  // 게시판 (북쪽 벽, 뒷문 옆): 직원 명부 · 공지
  {
    const draw = (g, W, Hh, img) => {
      if (img) g.drawImage(img, 0, 0, W, Hh); else { g.fillStyle = '#b08a5a'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#5a3e22'; g.lineWidth = 18; g.strokeRect(0, 0, W, Hh); }
      const paper = (x, y, w, h, rot, lines, title) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#f6f1e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0302a'; g.beginPath(); g.arc(w / 2, 10, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1f2a44'; g.font = 'bold 26px ' + ROUND; g.fillText(title, 16, 46); g.font = '21px ' + HAND; lines.forEach((l, i) => g.fillText(l, 16, 82 + i * 30)); g.restore(); };
      paper(40, 40, 330, 300, -0.02, ['국장  차정만', '주무관 한미경', '집배원 오동수 · 1·2구', '집배원 정우진 · 3·4·5구', '', '※ 12월 24일 차 국장님 퇴임'], '직원 명부');
      paper(410, 50, 300, 220, 0.03, ['12월 31일까지 연하장', '접수 받습니다.', '우표 1장 170원'], '알림');
      paper(420, 300, 290, 150, -0.04, ['국장님 그동안', '감사했습니다 ♥', '— 직원 일동'], '');
    };
    const tex = canvasTexture(760, 500, (g, W, Hh) => draw(g, W, Hh, null)); owned.push(tex);
    withImage('bulletin.jpg', (img) => { draw(tex.image.getContext('2d'), 760, 500, img); tex.needsUpdate = true; });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
    place(p, 0.7, 1.55, M.office.z0 + WT / 2 + 0.02, '+z'); p.name = 'bulletin';
    B.readable(p, '게시판 보기', '게시판\n\n[직원 명부]\n국장 차정만\n주무관 한미경\n집배원 오동수 · 1·2구\n집배원 정우진 · 3·4·5구\n※ 12월 24일 차 국장님 퇴임\n\n[알림] 12월 31일까지 연하장 접수. 우표 1장 170원.\n\n[쪽지] 국장님 그동안 감사했습니다 ♥ — 직원 일동');
  }
  // 서류장 (장식) + 난로 연통
  photoBox(scene, 0.5, 1.3, 0.6, frontMat('cabinet.jpg', { draw: flat('#80878a'), roughness: 0.5, metalness: 0.3 }), greySteel, 1.55, 0.65, -3.5).rotation.y = -Math.PI / 2;
  ctx.collider(1.2, 1.92, -3.85, -3.15);

  // ═════════ ④ ~ ⑥ 숙직실 ═════════
  const dutyDoor = hdoor({ axis: 'z', at: -2.8, fixed: M.office.x0, w: 0.95, opensTo: '-x', front: frontMat('door-wood.jpg', { draw: doorDraw('#8a7660'), w: 256, h: 512 }), lock: { key: 'dutykey', lockedText: '「숙직실」 문이 잠겨 있어요.' }, prompt: '숙직실 문 열기', name: 'dutyDoor' });
  { const p = paperBoard(0.42, 0.12, 300, (g, W, Hh) => { g.fillStyle = 'rgba(30,25,35,0.92)'; g.font = 'bold 60px ' + ROUND; g.textAlign = 'center'; g.fillText('숙 직 실', W / 2, Hh * 0.75); }); place(p, M.office.x0 + WT / 2 + 0.01, 2.32, -2.8, '+x'); }
  const dutyLamp = new THREE.PointLight(0xffc98a, 1.1, 5, 2); dutyLamp.position.set(-9.4, 0.7, -3.3); scene.add(dutyLamp);
  // 요 · 이불 · 베개
  {
    box(scene, 1.0, 0.07, 1.84, mat('#e6dccb', { roughness: 0.95 }), -8.6, 0.035, -2.6);
    const bed = cutPlane('bedding.webp', 1.84, 1.02, { roughness: 0.95, onFail: () => { const q = box(scene, 1.05, 0.08, 1.3, blanketSet(1, 1.3), -8.6, 0.12, -2.2); q.rotation.y = 0.05; } });
    bed.rotation.set(-Math.PI / 2, 0, Math.PI / 2); bed.position.set(-8.6, 0.072, -2.6); bed.receiveShadow = true; scene.add(bed);
  }
  // 작은 밥상 위 스탠드 (먹지를 비추는 불빛)
  {
    const g = new THREE.Group(); g.position.set(-9.45, 0, -3.35); scene.add(g);
    stand('side-table.webp', 0.52, 0.55, 0, 0, 0, { parent: g, round: true });
    const shade = stand('lamp-duty.webp', 0.3, 0.47, 0, 0.5, 0, { parent: g, round: true }); shade.name = 'standLamp';
    shade.children[0].material.emissive = new THREE.Color('#ffcf8a'); shade.children[0].material.emissiveIntensity = 0.35;
    const hb = hitBox(g, 0.32, 0.4, 0.32, 0, 0.62, 0); hb.name = 'lampHit';
    ctx.interact(hb, {
      prompt: () => s.year ? null : ctx.inv.has('carbon') ? '먹지를 불빛에 비춰 보기' : '스탠드 살펴보기',
      use: () => {
        if (!ctx.inv.has('carbon')) return ctx.ui.toast('노란 전등갓 스탠드예요. 따뜻한 빛이 새어 나와요.');
        s.year = true; ctx.inv.remove('carbon'); sfx.paper();
        ctx.ui.note(CARBON);
      },
    });
    ctx.collider(-9.8, -9.1, -3.65, -3.05);
  }
  // 라디오 (서쪽 벽 낮은 장 위): 큰 손잡이(정수) + 작은 손잡이(소수)
  const radioTex = canvasTexture(320, 80, () => {}); owned.push(radioTex);
  const drawRadio = () => { const g = radioTex.image.getContext('2d'); g.fillStyle = s.radioOn ? '#1a2a1c' : '#101010'; g.fillRect(0, 0, 320, 80); g.fillStyle = s.radioOn ? '#9cff8a' : '#2a3a2a'; g.font = 'bold 52px monospace'; g.textAlign = 'center'; g.fillText(`FM ${s.mhz}.${s.khz}`, 160, 60); radioTex.needsUpdate = true; };
  drawRadio();
  {
    const g = new THREE.Group(); place(g, M.duty.x0 + WT / 2 + 0.26, 0, 0.2, '+x');
    photoBox(g, 0.9, 0.55, 0.45, frontMat('nightstand.jpg', { draw: flat('#4a3424'), roughness: 0.6 }), woodOldSet(0.6, 0.4), 0, 0.275, 0);
    ctx.collider(M.duty.x0, M.duty.x0 + 0.55, -0.3, 0.7);
    const rf = frontMat('radio.jpg', { draw: (gg, w, h) => { gg.fillStyle = '#b8bcc0'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#333'; gg.beginPath(); gg.arc(w * 0.18, h * 0.6, h * 0.3, 0, Math.PI * 2); gg.fill(); gg.beginPath(); gg.arc(w * 0.82, h * 0.6, h * 0.3, 0, Math.PI * 2); gg.fill(); }, roughness: 0.4, metalness: 0.3 });
    photoBox(g, 0.62, 0.3, 0.16, rf, mat('#9aa0a6', { metalness: 0.4, roughness: 0.4 }), 0, 0.7, 0);
    box(g, 0.5, 0.015, 0.015, steel, 0, 0.9, -0.02, false);   // 손잡이
    const ant = cylinder(g, 0.004, 0.004, 0.6, steel, 0.25, 1.1, -0.05, 6); ant.rotation.z = -0.4;
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), new THREE.MeshBasicMaterial({ map: radioTex })); disp.position.set(0, 0.78, 0.082); g.add(disp);
    const knob = (x, name, label, fn) => {
      const k = new THREE.Group(); k.position.set(x, 0.64, 0.085); g.add(k);
      cylinder(k, 0.025, 0.025, 0.03, mat('#222', { roughness: 0.5 }), 0, 0, 0.015, 16).rotation.x = Math.PI / 2;
      const hb = hitBox(k, 0.07, 0.07, 0.06, 0, 0, 0.02); hb.name = name;
      ctx.interact(hb, { prompt: () => label, use: () => { fn(); drawRadio(); sfx.tick(); radioCheck(); k.rotation.z -= 0.5; } });
    };
    knob(-0.06, 'radioBig', '주파수 크게 돌리기', () => { s.mhz = s.mhz >= 107 ? 88 : s.mhz + 1; });
    knob(0.06, 'radioFine', '주파수 조금 돌리기', () => { s.khz = (s.khz + 1) % 10; });
    const sw = new THREE.Group(); sw.position.set(0.22, 0.64, 0.085); g.add(sw);
    box(sw, 0.05, 0.03, 0.03, mat('#c8302a'), 0, 0, 0.015, false);
    const swh = hitBox(sw, 0.08, 0.06, 0.06, 0, 0, 0.02); swh.name = 'radioPower';
    ctx.interact(swh, { prompt: () => s.radioOn ? '라디오 끄기' : '라디오 켜기', use: () => { s.radioOn = !s.radioOn; drawRadio(); sfx.click(); sfx.radio(s.radioOn); radioCheck(); } });
  }
  let djTimer = 0;
  function radioCheck() {
    const on = s.radioOn && s.mhz * 10 + s.khz === Math.round(CODE.fm * 10);
    sfx.radioTuned(on, s.radioOn);
    if (on && !s.heard) {
      s.heard = true;
      ctx.ui.toast('…「별밤 우체통」입니다. 오늘 밤 첫 사연은 한솔리에서 왔어요.');
      later(3500, () => ctx.ui.note(DJ));
    } else if (on) { ctx.ui.toast('「별밤 우체통」이 흘러나와요. 아까 그 사연은 수첩처럼 머릿속에 남아 있어요.'); }
    djTimer = 0;
  }
  // 달력 (남쪽 벽): 12월, 24일 동그라미 + 방송 스티커
  {
    // 사진 달력: 위는 겨울 풍경 사진, 아래는 인쇄된 날짜
    const calDraw = (g, W, Hh) => {
      const cp = imgs['calendar-photo.jpg'];
      if (cp && cp.ok) g.drawImage(cp.img, 34, 30, W - 68, 330); else { g.fillStyle = '#5a6a80'; g.fillRect(34, 30, W - 68, 330); }
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(34, 30, W - 68, 330);
      g.fillStyle = '#b0241c'; g.font = 'bold 64px ' + SERIF; g.textAlign = 'left'; g.fillText('1999', 40, 440); g.font = 'bold 86px ' + SERIF; g.fillText('12', 210, 446);
      g.fillStyle = '#3a3a44'; g.font = '26px ' + SERIF; g.fillText('DECEMBER', 330, 440);
      g.fillStyle = '#1f2a44'; g.font = '26px ' + SERIF;
      ['일', '월', '화', '수', '목', '금', '토'].forEach((d, i) => { g.fillStyle = i === 0 ? '#b0241c' : '#1f2a44'; g.fillText(d, 44 + i * 84, 500); });
      for (let d = 1; d <= 31; d++) { const k = d + 2, x = 40 + (k % 7) * 84, y = 562 + Math.floor(k / 7) * 60; g.fillStyle = k % 7 === 0 || d === 25 ? '#b0241c' : '#1f2a44'; g.font = '36px ' + SERIF; g.fillText(String(d), x, y); }
      const k = 24 + 2, cx = 40 + (k % 7) * 84 + 18, cy = 562 + Math.floor(k / 7) * 60 - 12;
      g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgba(208,48,42,0.9)'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, 36, 28, 0.1, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(208,48,42,0.95)'; g.font = '34px ' + HAND; g.fillText('마지막 날', cx - 60, cy + 54); g.restore();
      // 스티커 (방송국 홍보 스티커)
      g.save(); g.translate(W - 330, Hh - 196); g.rotate(-0.06); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(4, 5, 290, 120); g.fillStyle = '#26386e'; g.fillRect(0, 0, 290, 120); g.strokeStyle = '#ffe07a'; g.lineWidth = 3; g.strokeRect(6, 6, 278, 108);
      g.fillStyle = '#ffe07a'; g.font = 'bold 32px ' + SERIF; g.fillText('★ 별밤 우체통 ★', 18, 46); g.fillStyle = '#fff'; g.font = '26px ' + SERIF; g.fillText('매일 밤 11시', 22, 82); g.fillText('FM 97.3 MHz', 22, 110);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, 290, 30); g.restore();
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(60,45,35,0.95)'; g.font = '36px ' + HAND; g.fillText('← 집사람이 좋아하던 방송', 34, Hh - 28); g.restore();
    };
    const p = sheet(0.5, 0.8, calDraw, { px: 640, file: 'envelope.jpg' });
    withImage('calendar-photo.jpg', () => withImage('envelope.jpg', (img) => { const t = p.material.map, g = t.image.getContext('2d'); g.drawImage(img, 0, 0, t.image.width, t.image.height); calDraw(g, t.image.width, t.image.height); t.needsUpdate = true; }));
    place(p, -8.6, 1.55, M.duty.z1 - WT / 2 - 0.02, '-z'); p.name = 'calendar';
    B.readable(p, '달력 보기', '1999년 12월 달력\n\n24일에 빨간 동그라미: 「마지막 날」\n\n아래 붙은 스티커: ★ 별밤 우체통 ★ 매일 밤 11시 · FM 97.3 MHz\n스티커 옆 손글씨: 「← 집사람이 좋아하던 방송」');
  }
  // 사물함 (남쪽 벽 동쪽 끝): 자물쇠 207
  let lockerDoor = null;
  {
    const g = new THREE.Group(); place(g, -6.75, 0, M.duty.z1 - WT / 2 - 0.27, '-z');
    const side = greySteel;
    box(g, 0.6, 0.04, 0.5, side, 0, 0.02, 0); box(g, 0.6, 0.04, 0.5, side, 0, 1.78, 0);
    box(g, 0.04, 1.8, 0.5, side, -0.28, 0.9, 0); box(g, 0.04, 1.8, 0.5, side, 0.28, 0.9, 0); box(g, 0.6, 1.8, 0.04, side, 0, 0.9, -0.23);
    box(g, 0.52, 0.02, 0.44, side, 0, 1.45, 0, false);
    const hinge = new THREE.Group(); hinge.position.set(-0.3, 0, 0.25); g.add(hinge);
    lockerDoor = photoBox(hinge, 0.6, 1.8, 0.03, frontMat('locker.jpg', { draw: (gg, w, h) => { gg.fillStyle = '#8a9096'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#3a3e42'; for (let i = 0; i < 6; i++) gg.fillRect(w * 0.3, h * 0.06 + i * 12, w * 0.4, 5); }, roughness: 0.5, metalness: 0.35, w: 128, h: 384 }), side, 0.3, 0.9, 0.015);
    const tag = paperBoard(0.16, 0.06, 200, (gg, W, Hh) => { gg.fillStyle = 'rgba(30,25,35,0.92)'; gg.font = '52px ' + HAND; gg.textAlign = 'center'; gg.fillText('차정만', W / 2, Hh * 0.78); }); tag.position.set(0.3, 1.55, 0.033); hinge.add(tag);
    // 자물쇠
    const pad = new THREE.Group(); pad.position.set(0.52, 1.0, 0.06); hinge.add(pad);
    box(pad, 0.06, 0.07, 0.025, mat('#b08a3e', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12, Math.PI), steel); sh.position.y = 0.035; pad.add(sh);
    const ph = hitBox(pad, 0.1, 0.12, 0.08); ph.name = 'lockerPad';
    ctx.collider(-7.07, -6.43, M.duty.z1 - 0.6, M.duty.z1);
    ctx.interact(ph, { prompt: () => s.locker ? null : '자물쇠 번호 맞추기', use: () => ctx.ui.keypad({ title: '사물함 자물쇠', length: 3, check: (c) => c === CODE.locker, onSuccess: () => {
      s.locker = true; pad.visible = false; sfx.drawer(); ctx.anim(tween(hinge, 'rotation', 'y', -1.8, 1.4));
      ctx.ui.toast('사물함이 열렸어요. 낡은 집배원 제복과 가방이 걸려 있어요.');
    } }) });
    // 안: 오토바이 열쇠 (위 칸), 빈 행낭 (아래)
    const bk = keyMesh('#d0d4d8', 1.1); bk.position.set(-0.05, 1.48, 0.02); bk.name = 'bikeKey'; g.add(bk); hitBox(bk, 0.16, 0.06, 0.1, 0.06, 0, 0);
    B.item(bk, { id: 'bikekey', name: '오토바이 열쇠', icon: '🛵', when: () => s.locker });
    const bag = new THREE.Group(); bag.position.set(0, 0.35, 0.02); g.add(bag); bag.name = 'mailBag';
    stand('mailbag.webp', 0.3, 0.57, 0, -0.33, 0.03, { parent: bag, roughness: 0.9 });
    hitBox(bag, 0.46, 0.4, 0.2);
    B.item(bag, { id: 'bag', name: '빈 우편 행낭', icon: '👜', when: () => s.locker, onTake: () => packBag() });
    // 제복 (걸린 옷)
    const coat = stand('uniform.webp', 0.46, 0.74, 0.02, 0.66, -0.12, { parent: g, roughness: 0.9 }); hitBox(coat, 0.46, 0.74, 0.08, 0, 0.37, 0);
    B.look(coat, '제복 살펴보기', '낡은 집배원 제복이에요. 가슴 주머니에 「1971 · 한솔」 이라고 수 놓은 작은 이름표.');
  }
  // 타자기 (동쪽 벽 옆 작은 책상): 먹지
  {
    const g = new THREE.Group(); g.position.set(-6.75, 0, -0.4); scene.add(g);
    topBox(g, 0.5, 0.04, 0.8, woodOldSet(0.5, 0.8), woodOldSet(0.5, 0.1), 0, 0.7, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.04, 0.68, 0.04, woodOldSet(0.1, 0.7), a * 0.22, 0.34, b * 0.36));
    ctx.collider(-7.05, -6.45, -0.85, 0.05);
    const tw = new THREE.Group(); tw.position.set(0, 0.72, 0); tw.rotation.y = -Math.PI / 2; g.add(tw);
    stand('typewriter.webp', 0.44, 0.43, 0, 0, 0.02, { parent: tw, roughness: 0.5 });
    // 먹지: 끼워진 흰 종이 앞에 겹쳐 꽂힌 까만 종이 (사진의 종이 자리)
    const carbon = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.08), new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide })); carbon.position.set(0.012, 0.39, 0.03); carbon.rotation.z = 0.03; tw.add(carbon);
    carbon.name = 'carbon';
    hitBox(tw, 0.4, 0.3, 0.32, 0, 0.12, 0).name = 'typewriter';
    ctx.interact(tw, {
      prompt: () => s.carbon ? null : '타자기 살펴보기',
      use: () => {
        s.carbon = true; carbon.visible = false; ctx.inv.add({ id: 'carbon', name: '먹지', icon: '⬛' });
        ctx.ui.toast('타자기에 흰 종이와 까만 먹지가 겹쳐 끼워져 있어요. 흰 종이는 비었는데, 먹지에 글자 자국이 남아 있어요. 먹지를 빼 들었어요.');
      },
    });
  }

  // ═════════ ⑦ 창구: 우체통 · 난로 · 요금표 ═════════
  tube(-3.6, 4.0, { power: 1.3 }); tube(-0.4, 5.6, { on: false, power: 1.2 });
  // 성탄 트리 (작은 전구)
  const xmasLights = [];
  {
    const g = new THREE.Group(); g.position.set(-5.3, 0, 7.2); scene.add(g);
    const tree = stand('tree.webp', 1.06, 1.9, 0, 0, 0, { parent: g, round: true, roughness: 0.85 });
    const tm = tree.children[0].material;
    loadTex('tree.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; tm.emissiveMap = t; tm.emissive = new THREE.Color('#ffd9a0'); tm.emissiveIntensity = 0.12; tm.needsUpdate = true; });
    xmasLights.push({ m: { emissiveIntensity: 0 }, ph: 0, tree: tm });
    const tl = new THREE.PointLight(0xffb070, 0.35, 3, 2); tl.position.set(0.5, 2.3, -0.3); g.add(tl);
    ctx.collider(-5.9, -4.7, 6.6, 7.8);
  }
  // 앞 유리문 (밖에서 사슬)
  {
    const gm = frontMat('door-glass.jpg', { draw: (g, w, h) => { g.fillStyle = '#8a9aa6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8d4dc'; g.fillRect(18, 18, w - 36, h * 0.5); g.fillStyle = '#e6ecef'; g.fillRect(18, h * 0.55, w - 36, h * 0.4); }, roughness: 0.2, metalness: 0.3, w: 256, h: 512 });
    const d = photoBox(scene, 1.2, 2.15, 0.06, gm, mat('#a8b0b4', { metalness: 0.6 }), -2, 1.075, M.lobby.z1 - 0.02); d.rotation.y = Math.PI; d.name = 'frontDoor';
    ctx.interact(d, { prompt: () => '정문 밀기', use: () => { sfx.chain(); ctx.ui.toast('철컹. 바깥 손잡이에 쇠사슬이 감겨 있어요. 국장님이 밖에서 잠그고 가셨어요. 눈발 너머 가로등만 보여요.'); } });
    const sg = enamelSign(0.9, 0.22, '한솔리 우체국', 0.55); place(sg, -2, 2.4, M.lobby.z1 - WT / 2 - 0.02, '-z');
  }
  // 빨간 우체통 (겨울엔 안에 들여 놔요): 우체통 열쇠 → 국장님이 자기에게 부친 편지 + 뒷문 열쇠
  let postDoor = null;
  {
    const g = new THREE.Group(); g.position.set(-0.3, 0, 7.25); g.rotation.y = Math.PI; scene.add(g);
    // 앞: 우체통 사진. 문 자리만 비우고 위·아래·양옆 네 조각으로 붙여요 (문을 열면 구멍 너머로 속이 보이고 손이 닿아요)
    // 몸통은 빨간 철판 상자 + 둥근 지붕 (몸통 앞면은 비워 둬요)
    const PW = 0.62, PH = 1.46;
    const U0 = 0.145, U1 = 0.86, V0 = 0.15, V1 = 0.44;   // 사진 속 수거문 자리
    for (const [u0, u1, v0, v1] of [[0, 1, 0, V0], [0, 1, V1, 1], [0, U0, V0, V1], [U1, 1, V0, V1]]) {
      const pc = uvCrop(cutPlane('postbox.webp', PW * (u1 - u0), PH * (v1 - v0), { roughness: 0.45, metalness: 0.15 }), u0, u1, v0, v1);
      pc.position.set(-PW / 2 + PW * (u0 + u1) / 2, PH * (v0 + v1) / 2, 0.226); g.add(pc);
    }
    const none = new THREE.MeshBasicMaterial({ visible: false });
    const bodyM = redSet(1, 1.4);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.18, 0.45), [bodyM, bodyM, bodyM, bodyM, none, bodyM]); body.position.y = 0.59; body.castShadow = true; g.add(body);
    body.geometry.groups = body.geometry.groups.filter((gr) => gr.materialIndex !== 4);   // 앞면은 아예 빼요 (안 보이는 면도 조준 광선을 막으니까요)
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.45, 24, 1, false, -Math.PI / 2, Math.PI), redPaint); dome.rotation.x = Math.PI / 2; dome.position.y = 1.18; g.add(dome);
    box(g, 0.6, 0.12, 0.48, blackIron, 0, 0.06, 0, false);
    // 속 (문을 열면 보이는 어두운 안쪽)
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.4), mat('#1a0806', { roughness: 0.9, side: THREE.BackSide })); inner.position.set(0, 0.43, 0.02); g.add(inner);
    const pl = paperBoard(0.2, 0.12, 300, (gg, W, Hh) => { gg.globalCompositeOperation = 'multiply'; gg.fillStyle = 'rgba(181,31,26,0.95)'; gg.font = 'bold 60px ' + SERIF; gg.textAlign = 'center'; gg.fillText('우 편', W / 2, Hh * 0.5); gg.fillStyle = 'rgba(40,32,28,0.9)'; gg.font = '34px ' + SERIF; gg.fillText('수거 09:00', W / 2, Hh * 0.88); gg.globalCompositeOperation = 'source-over'; }); pl.position.set(0, 0.97, 0.232); g.add(pl);
    // 수거문: 사진에서 문 자리만 잘라 같은 자리에 겹쳐 두고, 오른쪽 경첩으로 열려요
    const DW = PW * (U1 - U0), DH = PH * (V1 - V0), DY = PH * (V0 + V1) / 2;
    const hinge = new THREE.Group(); hinge.position.set(-PW / 2 + PW * U1, DY, 0.23); g.add(hinge);
    postDoor = uvCrop(cutPlane('postbox.webp', DW, DH, { roughness: 0.45, metalness: 0.15 }), U0, U1, V0, V1);
    postDoor.position.set(-DW / 2, 0, 0); hinge.add(postDoor);
    const doorBack = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), redSet(0.4, 0.4)); doorBack.rotation.y = Math.PI; doorBack.position.set(-DW / 2, 0, -0.003); hinge.add(doorBack);
    const dh = hitBox(g, 0.56, 1.2, 0.2, 0, 0.7, 0.25); dh.name = 'postbox';
    ctx.collider(-0.66, 0.06, 6.89, 7.61);
    // 안: 편지 셋 + 뒷문 열쇠
    const inside = new THREE.Group(); inside.position.set(0, 0.23, 0.08); g.add(inside);
    const envP = frontMat('envelope.jpg', { draw: flat('#efe4c8'), roughness: 0.9 });
    for (let i = 0; i < 3; i++) { const e = box(inside, 0.2, 0.01, 0.12, envP, (i - 1) * 0.04, 0.01 + i * 0.012, (i - 1) * 0.03, false); e.rotation.y = i * 0.4; }
    const selfL = hitBox(inside, 0.2, 0.08, 0.2, -0.07, 0.03, 0.0); selfL.name = 'selfLetters'; selfL.visible = false;
    const bk = keyMesh('#5a5e66', 1.2); bk.position.set(0.1, 0.07, 0.1); bk.name = 'backKey'; inside.add(bk); hitBox(bk, 0.16, 0.06, 0.1, 0.06, 0, 0); bk.visible = false;
    B.item(bk, { id: 'backkey', name: '뒷문 열쇠', icon: '🔑', when: () => s.postbox });
    B.readable(selfL, '편지 읽기', SELF);
    ctx.interact(dh, {
      prompt: () => s.postbox ? null : ctx.inv.has('postkey') ? '우체통 열기' : '우체통 살펴보기',
      use: () => {
        if (!ctx.inv.has('postkey')) return ctx.ui.toast('추워서 안에 들여놓은 빨간 우체통이에요. 앞 수거문이 잠겨 있어요.');
        ctx.inv.remove('postkey'); s.postbox = true; dh.visible = false; selfL.visible = true; bk.visible = true; sfx.drawer();
        ctx.anim(tween(hinge, 'rotation', 'y', 1.9, 1.6));
        ctx.ui.toast('수거문이 열렸어요. 편지 세 통과 열쇠 하나가 들어 있어요.');
      },
    });
  }
  // 연탄 난로 + 주전자 (창구 가운데)
  let kettle = null;
  const STOVE = { x: -3.2, z: 4.9 };
  {
    const g = new THREE.Group(); g.position.set(STOVE.x, 0, STOVE.z); scene.add(g);
    stand('stove.webp', 0.42, 0.82, 0, 0, 0, { parent: g, round: true, roughness: 0.6 });
    // 불구멍 빛 (사진 아래 불문 자리)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.05), new THREE.MeshBasicMaterial({ color: '#ff8a3a', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); win.position.set(0, 0.2, 0.2); g.add(win); win.raycast = () => {};
    // 연통: 위로 올라가 벽으로
    const pipe = mat('#6a6a6a', { metalness: 0.5, roughness: 0.6 });
    cylinder(g, 0.06, 0.06, 1.95, pipe, 0, 1.75, -0.02, 14);
    const hp = cylinder(g, 0.06, 0.06, 2.6, pipe, -1.3, 2.6, 0, 14); hp.rotation.z = Math.PI / 2;
    const glow = new THREE.PointLight(0xff8a3a, 1.6, 5, 2); glow.position.set(0, 0.4, 0.4); g.add(glow);
    stoveGlow = glow;
    // 주전자
    kettle = new THREE.Group(); kettle.position.set(0, 0.74, 0); g.add(kettle); kettle.name = 'kettle';
    stand('kettle.webp', 0.27, 0.28, 0, 0, 0, { parent: kettle, round: true, roughness: 0.35, metalness: 0.3 });
    hitBox(kettle, 0.3, 0.25, 0.3, 0, 0.1, 0);
    ctx.interact(kettle, { prompt: () => kettle.visible ? '뜨거운 주전자 들기' : null, use: () => { kettle.visible = false; s.kettle = true; ctx.inv.add({ id: 'kettle', name: '뜨거운 주전자', icon: '🫖' }); ctx.ui.toast('펄펄 끓는 주전자를 들었어요. 손이 뜨거워요.'); } });
    ctx.collider(STOVE.x - 0.35, STOVE.x + 0.35, STOVE.z - 0.35, STOVE.z + 0.35);
  }
  // 김 (주전자에서 오르는)
  const steam = [];
  {
    const st = canvasTexture(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(st);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0.3 })); sp.raycast = () => {}; sp.scale.set(0.15, 0.15, 1); scene.add(sp); steam.push({ sp, t: i / 6 }); }
  }
  // 요금표 (서쪽 벽, 손님 쪽)
  const RATES = '1999 우편 요금표 (보통 우편)\n\n엽서 ............................ 140원\n규격 편지  25g까지 ............. 170원\n규격 편지  50g까지 ............. 190원\n규격외 편지  50g까지 ........... 260원\n규격외 편지 100g까지 ........... 340원\n규격외 편지 250g까지 ........... 450원\n\n등기 수수료 (한 통마다) ....... + 900원';
  {
    const p = paperBoard(1.0, 1.25, 700, (g, W, Hh) => {
      g.fillStyle = 'rgba(31,74,138,0.92)'; g.fillRect(0, 0, W, 120);
      g.fillStyle = '#fff'; g.font = 'bold 54px ' + ROUND; g.textAlign = 'center'; g.fillText('우편 요금표', W / 2, 78); g.font = '26px ' + ROUND; g.fillText('1999년 · 보통 우편', W / 2, 110);
      const rows = [['엽서', '140'], ['규격 편지 25g까지', '170'], ['규격 편지 50g까지', '190'], ['규격외 편지 50g까지', '260'], ['규격외 편지 100g까지', '340'], ['규격외 편지 250g까지', '450'], ['', ''], ['등기 수수료 (통마다)', '+900']];
      rows.forEach(([a, b], i) => { const y = 190 + i * 78; if (!a) return; g.fillStyle = i % 2 ? 'rgba(200,210,225,0.35)' : 'rgba(0,0,0,0)'; g.fillRect(30, y - 46, W - 60, 66); g.fillStyle = '#1f2a44'; g.textAlign = 'left'; g.font = '34px ' + ROUND; g.fillText(a, 50, y); g.textAlign = 'right'; g.font = 'bold 38px ' + ROUND; g.fillText(b + '원', W - 50, y); });
      g.textAlign = 'left';
    });
    place(p, M.lobby.x0 + WT / 2 + 0.02, 1.6, 5.6, '+x'); p.name = 'rates';
    B.readable(p, '요금표 보기', RATES);
  }
  // 긴 의자 (손님용)
  { stand('bench.webp', 1.7, 0.55, M.lobby.x0 + 0.32, 0, 3.4, { face: '+x' }); ctx.collider(M.lobby.x0, M.lobby.x0 + 0.65, 2.55, 4.25); }
  // 소화기 (창구 남서쪽 구석)
  { stand('extinguisher.webp', 0.25, 0.6, M.lobby.x0 + 0.28, 0, 4.65, { round: true, roughness: 0.4 }); ctx.collider(M.lobby.x0, M.lobby.x0 + 0.45, 4.45, 4.85); }

  // ═════════ ⑨ 뒷문 (얼어붙은 자물쇠) ═════════
  let frost = null;
  const backDoor = hdoor({
    axis: 'x', at: -1, fixed: M.office.z0, opensTo: '-z', front: frontMat('door-steel.jpg', { draw: (g, w, h) => { g.fillStyle = '#5a6a72'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a464c'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); }, w: 256, h: 512, metalness: 0.4 }), name: 'backDoor', prompt: '뒷문 열기',
    lock: (open) => {
      if (!s.thawed) {
        if (ctx.inv.has('kettle')) {
          ctx.inv.remove('kettle'); s.thawed = true; sfx.steam(); frost.visible = false;
          return ctx.ui.toast('꽁꽁 언 자물쇠에 뜨거운 물을 부었어요. 「치익」 김이 오르며 얼음이 녹았어요.');
        }
        sfx.thud(); return ctx.ui.toast('자물쇠 구멍까지 꽁꽁 얼어붙었어요. 열쇠가 있어도 안 들어가겠어요.');
      }
      if (!ctx.inv.has('backkey')) { sfx.thud(); return ctx.ui.toast('얼음은 녹았는데, 잠겨 있어요. 뒷문 열쇠가 필요해요.'); }
      ctx.inv.remove('backkey'); s.backOpen = true; ctx.sound.play('unlock'); sfx.wind(); open();
      ctx.ui.toast('찬바람과 눈발이 확 밀려 들어와요. 뒷마당이에요.');
    },
  });
  {
    const fm = canvasTexture(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(230,244,255,${0.3 + rnd() * 0.5})`; g.beginPath(); g.arc(w / 2 + (rnd() - 0.5) * w * 0.8, h / 2 + (rnd() - 0.5) * h * 0.8, 2 + rnd() * 6, 0, Math.PI * 2); g.fill(); } }); owned.push(fm);
    frost = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshStandardMaterial({ map: fm, transparent: true, roughness: 0.2 }));
    frost.position.set(0.9, 1.0, 0.035); backDoor.hinge.add(frost); frost.raycast = () => {};
    const sg = paperBoard(0.5, 0.12, 300, (g, W, Hh) => { g.fillStyle = 'rgba(30,25,35,0.92)'; g.font = 'bold 58px ' + ROUND; g.textAlign = 'center'; g.fillText('뒷 문', W / 2, Hh * 0.75); }); place(sg, -1, 2.3, M.office.z0 + WT / 2 + 0.01, '+z');
  }

  // ═════════ ⑪ 뒷마당 ═════════
  B.floor(M.yard.x0, M.yard.z0, M.yard.x1, M.yard.z1, snowSet(5, 2.5));
  const fence = tiledSet('block-wall.jpg', (g, w, h) => { g.fillStyle = '#6a6e72'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(40,40,40,0.4)'; g.lineWidth = 2; g.strokeRect(0, i * 32, w, 32); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(200,200,200,${rnd() * 0.15})`; g.fillRect(rnd() * w, rnd() * h, 3, 2); } }, { roughness: 0.95 });
  const fenceW = (len, hh) => fence(len / 2.2, hh / 2.2);
  const YH = 2.0;
  wallP('z', M.yard.x0, M.yard.z0, M.yard.z1, fenceW, fenceW, [], YH);
  wallP('z', M.yard.x1, M.yard.z0, M.yard.z1, fenceW, fenceW, [], YH);
  wallP('x', M.yard.z0, M.yard.x0, M.yard.x1, fenceW, fenceW, [{ at: 1.5, w: 2.4, h: 2.0 }], YH);
  [M.yard.x0, M.yard.x1].forEach((x) => box(scene, 0.3, 0.1, M.yard.z1 - M.yard.z0, snowSet(0.3, 3), x, YH + 0.05, (M.yard.z0 + M.yard.z1) / 2, false));
  box(scene, M.yard.x1 - M.yard.x0, 0.1, 0.3, snowSet(7, 0.3), (M.yard.x0 + M.yard.x1) / 2, YH + 0.05, M.yard.z0, false);
  // 담 너머: 눈 덮인 마을 (사진) — 북 · 동 · 서
  {
    const bm = frontMat('backdrop.jpg', { draw: (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1426'); gr.addColorStop(1, '#2a3650'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, w: 512, h: 170, roughness: 1 });
    bm.emissive = new THREE.Color('#ffffff'); bm.emissiveIntensity = 0.5; bm.fog = false;
    loadTex('backdrop.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; bm.emissiveMap = t; bm.needsUpdate = true; });
    const back = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 3), bm); m.position.set(x, w / 6 - 1.2, z); m.rotation.y = ry; m.raycast = () => {}; scene.add(m); };
    back(36, 1, M.yard.z0 - 9, 0); back(30, M.yard.x1 + 10, -6, -Math.PI / 2); back(30, M.yard.x0 - 14, -8, Math.PI / 2);
  }
  // 철문 (대문)
  const gateL = new THREE.Group(); gateL.position.set(0.3, 0, M.yard.z0); scene.add(gateL);
  const gateR = new THREE.Group(); gateR.position.set(2.7, 0, M.yard.z0); scene.add(gateR);
  // 대문: 철문 사진을 반씩 잘라 두 짝으로
  [[gateL, 1, 0, 0.5], [gateR, -1, 0.5, 1]].forEach(([gg, sd, u0, u1]) => { const leaf = uvCrop(cutPlane('gate.webp', 1.2, 1.6, { roughness: 0.55, metalness: 0.4 }), u0, u1, 0, 1); leaf.position.set(sd * 0.6, 0.8, 0); gg.add(leaf); });
  [0.22, 2.78].forEach((x) => box(scene, 0.16, 2.1, 0.3, fence(0.2, 1), x, 1.05, M.yard.z0, false));
  const gateCol = ctx.collider(0.3, 2.7, M.yard.z0 - 0.1, M.yard.z0 + 0.1);
  { const hb = hitBox(scene, 2.4, 1.8, 0.2, 1.5, 0.9, M.yard.z0); hb.name = 'yardGate'; ctx.interact(hb, { prompt: () => s.ending ? null : '대문 살펴보기', use: () => ctx.ui.toast('안쪽 빗장만 걸린 철 대문이에요. 언제든 열 수 있어요. 문제는 걸어서는 국장님 댁까지 한참이라는 것.') }); }
  // 가로등 (마당 모퉁이)
  { const sl = stand('streetlight.webp', 0.92, 4.25, 7.45, 0, -9.5, { face: '+z', roughness: 0.8 }); sl.children[0].material.emissive = new THREE.Color('#ffffff'); sl.children[0].material.emissiveIntensity = 0.08; const L = new THREE.PointLight(0xffc98a, 2.4, 10, 2); L.position.set(7.6, 3.9, -9.1); scene.add(L); }
  // 오토바이 (지붕 밑)
  let bike = null;
  const BIKE = { x: 4.8, z: -8.4 };
  {
    const corrSet = tiledSet('corrugated.jpg', flat('#4a5a52'), { roughness: 0.6, metalness: 0.3, bump: 1 });
    const roof = box(scene, 3.0, 0.05, 1.8, [corrSet(0.2, 1), corrSet(0.2, 1), snowSet(1.5, 1), corrSet(3, 2), corrSet(3, 0.1), corrSet(3, 0.1)], BIKE.x, 2.25, BIKE.z); roof.rotation.x = 0.08;
    [[-1.4, -0.8], [1.4, -0.8], [-1.4, 0.8], [1.4, 0.8]].forEach(([a, b]) => cylinder(scene, 0.04, 0.04, 2.25, steelGreenSet(0.2, 2), BIKE.x + a, 1.12, BIKE.z + b, 8));
    bike = new THREE.Group(); bike.position.set(BIKE.x, 0, BIKE.z); bike.rotation.y = Math.PI / 2; scene.add(bike);
    // 사진(옆모습) + 받침 상자: 사진이 없으면 3D 상자로 대신
    const geo = new THREE.Group(); bike.add(geo);
    const wheel = (z) => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 24), mat('#1a1a1a', { roughness: 0.8 })); w.rotation.y = Math.PI / 2; w.position.set(0, 0.3, z); geo.add(w); cylinder(geo, 0.05, 0.05, 0.1, steel, 0, 0.3, z, 10).rotation.z = Math.PI / 2; };
    wheel(-0.62); wheel(0.62);
    box(geo, 0.2, 0.3, 0.9, redPaint, 0, 0.55, 0); box(geo, 0.26, 0.1, 0.5, mat('#1a1a1a'), 0, 0.78, -0.15);
    box(geo, 0.5, 0.42, 0.45, redPaint, 0, 0.95, -0.6); box(geo, 0.6, 0.04, 0.04, steel, 0, 1.05, 0.55);
    cylinder(geo, 0.03, 0.03, 0.5, steel, 0, 0.8, 0.55, 8).rotation.x = -0.4;
    const lamp = cylinder(geo, 0.08, 0.08, 0.08, mat('#e8e8e8', { emissive: '#000000' }), 0, 0.95, 0.68, 14); lamp.rotation.x = Math.PI / 2;
    bikeLamp = lamp;
    box(geo, 0.5, 0.06, 0.45, mat('#eef3fa'), 0, 1.19, -0.6, false);
    const photo = cutPlane('motorbike.webp', 1.9, 1.3, { roughness: 0.5, onLoad: () => { geo.visible = false; } });
    photo.rotation.y = -Math.PI / 2; photo.position.set(0.0, 0.65, 0); bike.add(photo);
    const photo2 = photo.clone(); photo2.rotation.y = Math.PI / 2; photo2.position.x = -0.02; bike.add(photo2);
    const hb = hitBox(bike, 0.8, 1.3, 1.7, 0, 0.65, 0); hb.name = 'bike';
    ctx.collider(BIKE.x - 0.9, BIKE.x + 0.9, BIKE.z - 0.45, BIKE.z + 0.45);
    ctx.interact(hb, {
      prompt: () => s.ending ? null : '오토바이 시동 걸기',
      use: () => {
        if (!ctx.inv.has('bikekey')) { sfx.thud(); return ctx.ui.toast('국장님의 빨간 배달 오토바이예요. 열쇠 구멍이 비어 있어요.'); }
        if (!ctx.inv.has('bagfull')) {
          sfx.engineFail();
          if (ctx.inv.has('bag') && ctx.inv.has('replies') && !s.stamped) return ctx.ui.toast('…그냥 가면 안 될 것 같아요. 우체국에서 보내는 편지니까, 오늘 날짜 소인을 찍어서 행낭에 담아 가야 해요.');
          return ctx.ui.toast('시동은 걸리는데… 빈손으로 갈 순 없어요. 국장님께 꼭 전해야 할 게 있어요.');
        }
        ending();
      },
    });
  }
  // 눈사람 (마당)
  {
    const g = stand('snowman.webp', 0.86, 1.08, -3.8, 0, -8.6, { round: true, roughness: 0.9 });
    const b1 = hitBox(g, 0.7, 1.05, 0.5, 0, 0.52, 0);
    ctx.collider(-4.2, -3.4, -9.0, -8.2);
    B.look(b1, '눈사람 보기', '삐뚤빼뚤한 눈사람이에요. 목에 빨간 목도리. 직원들이 국장님 마지막 날이라고 만들어 둔 것 같아요.');
  }
  // 하늘 · 눈
  const SNOW = 900;
  const snowPos = new Float32Array(SNOW * 3);
  const resetFlake = (i, top) => { const outside = i % 3; if (outside === 0) { snowPos[i * 3] = M.yard.x0 + rnd() * (M.yard.x1 - M.yard.x0); snowPos[i * 3 + 2] = M.yard.z0 + rnd() * (M.yard.z1 - M.yard.z0); } else { snowPos[i * 3] = -8 + rnd() * 12; snowPos[i * 3 + 2] = M.lobby.z1 + 0.3 + rnd() * 4; } snowPos[i * 3 + 1] = top ? 4.5 : rnd() * 4.5; };
  for (let i = 0; i < SNOW; i++) resetFlake(i, false);
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const flakeTex = canvasTexture(32, 32, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(flakeTex);
  // 눈송이는 가까이 와도 몇 픽셀까지만 커져요 (창 바로 밖 눈이 큰 동그라미로 번지던 것)
  const snowMat = new THREE.PointsMaterial({ size: 0.035, map: flakeTex, transparent: true, depthWrite: false, opacity: 0.9, color: '#eef4ff' });
  snowMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n  gl_PointSize = clamp(gl_PointSize, 1.0, 4.5);'); };
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.raycast = () => {}; snow.frustumCulled = false; scene.add(snow);

  // ═════════ 행낭 꾸리기 · 끝 ═════════
  function packBag() {
    if (s.packed || !s.stamped || !ctx.inv.has('bag') || !ctx.inv.has('replies')) return;
    s.packed = true; ctx.inv.remove('bag'); ctx.inv.remove('replies');
    ctx.inv.add({ id: 'bagfull', name: '답장 행낭', icon: '💌' });
    later(1200, () => ctx.ui.toast('소인 찍힌 답장 꾸러미를 행낭에 담았어요. 받는 분: 한솔리 윗말 14번지 차정만 님.'));
  }
  const blackout = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  blackout.position.set(0, 0, -0.2); blackout.renderOrder = 999; blackout.frustumCulled = false; blackout.visible = false; blackout.raycast = () => {};
  camera.add(blackout);
  function fitHud() { const h = 2 * 0.2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1; blackout.scale.set(h * camera.aspect, h, 1); }
  function ending() {
    if (s.ending) return;
    s.ending = true; sfx.engine(); if (bikeLamp) { bikeLamp.material.emissive.set('#fff2c0'); bikeLamp.material.emissiveIntensity = 2; }
    gateCol.off = true; ctx.anim(tween(gateL, 'rotation', 'y', 1.4, 1)); ctx.anim(tween(gateR, 'rotation', 'y', -1.4, 1));
    ctx.ui.toast('「부릉」 시동이 걸렸어요. 대문을 열고 눈길로 나가요.');
    blackout.visible = true;
    let t = 0;
    ctx.anim((dt) => {
      t += dt;
      blackout.material.color.set(t < 4 ? '#000000' : '#f4e2c4');
      blackout.material.opacity = t < 4 ? Math.min(1, Math.max(0, (t - 1.5) / 1.5)) : Math.max(0.2, 1 - (t - 4) * 0.25);
      if (t > 4 && t - dt <= 4) { sfx.finale(); ctx.ui.note(ENDING); }
      if (t > 9) { ctx.finish(); return true; }
      return false;
    });
  }

  // ═════════ 상태 줄 · 힌트 ═════════
  let clockMin = 23 * 60 + 10, midnight = false;
  const status = () => {
    const m = Math.floor(clockMin) % (24 * 60), hh = Math.floor(m / 60), mm = m % 60;
    ctx.setStatus(`❄️ 1999. 12. ${midnight ? 25 : 24}  ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}  ·  함박눈  ·  ${midnight ? '메리 크리스마스' : '국장님 퇴임 날'}`);
  };
  ctx.setGoal('국장님이 잊고 간 마지막 배달을, 오늘 밤 안에 끝내기');
  status();
  sfx.start();
  later(1800, () => ctx.ui.toast('…깜빡 잠들었어요. 형광등 몇 개만 켜져 있고, 우체국이 조용해요. 분류대 위에 국장님 쪽지가 있어요.'));

  if (new URLSearchParams(location.search).has('test')) {
    window.__wp = { s, CODE, cam: ctx.camera, pos: () => { const p = ctx.player(); return [p.x, p.z]; }, LETTERS, give(id, name) { ctx.inv.add({ id, name: name || id, icon: '•' }); }, open: { office: () => officeDoor.isOpen, duty: () => dutyDoor.isOpen, back: () => backDoor.isOpen } };
  }

  let lastUpdate = performance.now();
  const pauseWatch = setInterval(() => { if (performance.now() - lastUpdate > 700) sfx.suspend(); }, 400);
  let time = 0, lastRoom = 'sorting';
  const roomOf = (p) => Object.keys(M).find((k) => inside(M[k], p, 0.05));
  return {
    hint() {
      if (!s.sorted) return '편지 넷을 분류 칸에: 마을 지도에서 구역(구)을, 번지로 반을. 지도 아래 빨간 손글씨도 꼭 읽어 보세요.';
      if (!officeDoor.isOpen) return '분류함 서랍에서 나온 열쇠로 사무실 문을 열어요.';
      if (!s.drawer) return '책상 유리 밑 노란 쪽지 "우리 국 생일"과 벽의 현판(한자 숫자)을 이어 보세요.';
      if (!s.safe) return '금고: 수첩이 말한 "오늘 아침 우리 집으로 부친 것들". 접수 장부 맨 아래 줄과 창구 쪽 요금표로 값을 더해요.';
      if (!dutyDoor.isOpen) return '금고에서 나온 열쇠 하나는 숙직실 문 열쇠예요.';
      if (!s.locker) return '사물함: 수첩 "처음 배달 나간 날 자전거 번호" → 사무실 책상 유리 밑 사진.';
      if (!s.heard) return '숙직실 달력 아래 스티커의 방송을 라디오로 맞춰 들어 보세요.';
      if (!s.postbox) return '금고의 빨간 열쇠는 창구 쪽에 들여놓은 우체통 열쇠예요.';
      if (!s.year) return '타자기의 먹지를 숙직실 스탠드 불빛에 비춰 보세요.';
      if (!s.dead) return '반송함 번호: 우체통 속 편지가 말한 "처음 겨울 편지를 보낸 해" — 먹지에 남은 날짜.';
      if (!s.backOpen) return '뒷문 자물쇠가 얼었어요. 창구 난로 위 끓는 주전자를 가져가 부어요. 그다음 우체통에서 나온 열쇠.';
      if (!s.stamped) return '답장 꾸러미에 오늘 날짜 소인을: 창구 소인기 날짜가 어제(23일)에 멈춰 있어요. 바퀴로 넘긴 뒤 찍어요.';
      if (!s.packed) return '사물함의 빈 행낭과 소인 찍은 꾸러미를 함께 들면 행낭에 담겨요.';
      return '뒷마당 오토바이: 열쇠와 답장 행낭을 들고 시동을 걸어요.';
    },
    update(dt, cam) {
      lastUpdate = performance.now();
      sfx.resume();
      time += dt;
      fitHud();
      // 둥근 물건 사진은 늘 나를 봐요
      faceCam.forEach((o) => { if (!o.visible) return; o.getWorldPosition(_fv); o.rotation.y = Math.atan2(cam.position.x - _fv.x, cam.position.z - _fv.z) - (o.parent && o.parent !== scene ? o.parent.rotation.y : 0); });
      const p = ctx.player();
      const room = roomOf(p) || lastRoom; lastRoom = room;
      // 형광등 껌뻑임
      tubes.forEach((tb) => {
        if (!tb.flick) return;
        tb.t -= dt;
        if (tb.t <= 0) { tb.on = !tb.on; tb.t = tb.on ? 2 + Math.random() * 6 : 0.05 + Math.random() * 0.25; tb.L.intensity = tb.on ? tb.base : 0; tb.tm.emissiveIntensity = tb.on ? 1.4 : 0.05; if (tb.on && Math.random() < 0.5) sfx.flicker(); }
      });
      xmasLights.forEach((l) => { if (l.tree) l.tree.emissiveIntensity = 0.1 + 0.06 * (0.5 + 0.5 * Math.sin(time * 2.2)); });
      if (stoveGlow) stoveGlow.intensity = 1.5 + 0.25 * Math.sin(time * 7.3) * Math.sin(time * 3.1) + (Math.random() - 0.5) * 0.1;
      // 김
      steam.forEach((st) => {
        st.t = (st.t + dt * 0.35) % 1;
        const on = kettle && kettle.visible;
        st.sp.visible = on;
        if (on) { st.sp.position.set(STOVE.x + 0.18 + st.t * 0.12, 0.92 + st.t * 0.6, STOVE.z + Math.sin(st.t * 6 + time) * 0.04); st.sp.material.opacity = 0.35 * (1 - st.t); const sc = 0.1 + st.t * 0.3; st.sp.scale.set(sc, sc, 1); }
      });
      // 눈
      const sp = snowGeo.attributes.position.array;
      for (let i = 0; i < SNOW; i++) {
        sp[i * 3 + 1] -= dt * (0.5 + (i % 7) * 0.06);
        sp[i * 3] += Math.sin(time * 0.6 + i) * dt * 0.12;
        if (sp[i * 3 + 1] < 0) resetFlake(i, true);
      }
      snowGeo.attributes.position.needsUpdate = true;
      // 시계 (게임 시간 15초 = 1분)
      if (!s.ending) {
        clockMin += dt / 15;
        if (!midnight && clockMin >= 24 * 60) { midnight = true; sfx.chime(); ctx.ui.toast('벽시계가 열두 번 울려요. 크리스마스예요.'); }
      }
      if (Math.floor(time * 2) !== Math.floor((time - dt) * 2)) status();
      // 라디오가 켜져 있으면 가끔 디제이 멘트
      if (s.radioOn && s.heard && s.mhz * 10 + s.khz === Math.round(CODE.fm * 10)) { djTimer += dt; if (djTimer > 50) { djTimer = 0; ctx.ui.toast(DJ_LINES[Math.floor(Math.random() * DJ_LINES.length)]); } }
      const nearStove = Math.hypot(p.x - STOVE.x, p.z - STOVE.z);
      sfx.music(dt, { room, outside: room === 'yard', stove: Math.max(0, 1 - nearStove / 4), radio: s.radioOn && room === 'duty', ending: s.ending });
    },
    dispose() {
      disposed = true;
      timers.forEach(clearTimeout);
      clearInterval(pauseWatch);
      sfx.close();
      owned.forEach((t) => t.dispose());
      camera.remove(hand); camera.remove(blackout);
      if (window.__wp) delete window.__wp;
    },
  };

  // ═════════ 소리 · 음악 (파일 없이) ═════════
  //   오르골 왈츠(직접 지은 가락), 난로 타닥거림, 바깥 바람, 라디오 잡음과 방송, 마지막엔 따뜻한 화음.
  function makeSfx() {
    let ac = null, out = null, verb = null, bus = null, padG = null, radioG = null, radioNoise = null, radioMusic = null, windG = null, crackleT = 0;
    try { const AC = window.AudioContext || window.webkitAudioContext; ac = new AC(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); } catch (e) { ac = null; }
    if (ac) {
      const dl = ac.createDelay(1.0), fb = ac.createGain(), lp = ac.createBiquadFilter();
      dl.delayTime.value = 0.23; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 3200;
      verb = ac.createGain(); verb.gain.value = 0.4; verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
      bus = ac.createGain(); bus.gain.value = 1; bus.connect(out);
    }
    const nb = {};
    const noiseBuf = (sec) => { const k = Math.round(sec * 10); if (nb[k]) return nb[k]; const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nb[k] = b; return b; };
    const now = () => ac.currentTime;
    function tone(freq, dur, vol, type = 'sine', t0 = 0, to = null, wet = 0.3, dest = null) {
      if (!ac) return;
      const t = now() + t0, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || bus); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
      o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, vol, f, type = 'lowpass', t0 = 0, q = 1, wet = 0.2) {
      if (!ac) return;
      const t = now() + t0, src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf(Math.max(0.1, dur + 0.1)); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(g); g.connect(bus); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
      src.start(t); src.stop(t + dur + 0.1);
    }
    // 오르골: 맑은 사인 + 높은 배음(빨리 사라짐)
    function box1(freq, vol, t0 = 0) {
      tone(freq, 2.2, vol, 'sine', t0, null, 0.55);
      tone(freq * 4.02, 0.35, vol * 0.25, 'sine', t0, null, 0.3);
      tone(freq * 2.0, 1.0, vol * 0.2, 'triangle', t0, null, 0.4);
    }
    // 직접 지은 왈츠 (바장조, 3/4): [반음(F4=0), 박]
    const MEL = [[4, 1], [7, 1], [12, 1], [11, 2], [9, 1], [7, 1], [4, 1], [0, 1], [2, 3],
      [4, 1], [7, 1], [12, 1], [14, 2], [12, 1], [11, 1], [7, 1], [9, 1], [7, 3],
      [9, 1], [12, 1], [16, 1], [14, 2], [11, 1], [12, 1], [9, 1], [5, 1], [7, 3],
      [4, 1], [5, 1], [7, 1], [9, 2], [2, 1], [4, 1], [2, 1], [-1, 1], [0, 3]];
    const BASS = [0, -5, 0, -5, 0, 5, -5, 0, 2, -5, 5, -5, 0, 5, -5, 0];
    const F4 = 349.23, st = (n) => F4 * Math.pow(2, n / 12);
    function playWaltz(beat = 0.58, vol = 0.05, oct = 1) {
      let t = 0;
      MEL.forEach(([n, b]) => { box1(st(n) * oct, vol, t); t += b * beat; });
      BASS.forEach((n, bar) => { box1(st(n - 12) * oct, vol * 0.55, bar * 3 * beat); box1(st(n - 5) * oct, vol * 0.28, bar * 3 * beat + beat); box1(st(n - 5) * oct, vol * 0.28, bar * 3 * beat + 2 * beat); });
      return t;
    }
    const mus = { next: 6, waltzOn: 0 };
    return {
      start() {
        if (!ac || padG) return;
        if (ac.state === 'suspended') ac.resume();
        // 따뜻한 바탕 화음 (아주 작게)
        padG = ac.createGain(); padG.gain.value = 0.0001; padG.gain.setTargetAtTime(0.018, now() + 1, 3); padG.connect(out);
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(padG);
        [87.31, 130.81, 174.61, 220].forEach((f, i) => { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = (i - 1.5) * 5; o.connect(lp); o.start(); });
        // 바람 (밖)
        windG = ac.createGain(); windG.gain.value = 0.015; windG.connect(out);
        const ws = ac.createBufferSource(); ws.buffer = noiseBuf(4); ws.loop = true;
        const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.8;
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 180; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
        ws.connect(wf); wf.connect(windG); ws.start();
        // 라디오 (잡음 + 방송 음악), 처음엔 꺼짐
        radioG = ac.createGain(); radioG.gain.value = 0; radioG.connect(out);
        radioNoise = ac.createGain(); radioNoise.gain.value = 0; radioNoise.connect(radioG);
        const rn = ac.createBufferSource(); rn.buffer = noiseBuf(3); rn.loop = true; const rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2400; rf.Q.value = 0.5; rn.connect(rf); rf.connect(radioNoise); rn.start();
        radioMusic = ac.createGain(); radioMusic.gain.value = 0; const rlp = ac.createBiquadFilter(); rlp.type = 'bandpass'; rlp.frequency.value = 1400; rlp.Q.value = 0.4; radioMusic.connect(rlp); rlp.connect(radioG);
      },
      suspend() { if (ac && ac.state === 'running') ac.suspend(); },
      resume() { if (ac && ac.state === 'suspended') ac.resume(); },
      close() { if (ac) { try { ac.close(); } catch (e) { /* 이미 닫힘 */ } } },
      music(dt, stt) {
        if (!ac || !padG || stt.ending) return;
        windG.gain.setTargetAtTime(stt.outside ? 0.09 : 0.016, now(), 0.6);
        bus.gain.setTargetAtTime(stt.radio ? 0.45 : 1, now(), 0.5);
        mus.next -= dt;
        if (mus.next <= 0) { const len = playWaltz(0.58, stt.outside ? 0.03 : 0.045, Math.random() < 0.3 ? 2 : 1); mus.next = len + 18 + Math.random() * 22; }
        if (stt.stove > 0.05) { crackleT -= dt; if (crackleT <= 0) { noise(0.04, 0.05 * stt.stove, 2600, 'highpass', 0, 1, 0.1); if (Math.random() < 0.3) noise(0.08, 0.04 * stt.stove, 900, 'bandpass', 0.05, 2, 0.1); crackleT = 0.08 + Math.random() * 0.5; } }
        // 라디오 음악: 켜져 있고 맞춰져 있으면 피아노 같은 화음을 가끔
        if (radioMusic && radioMusic.gain.value > 0.01) { mus.radioT = (mus.radioT || 0) - dt; if (mus.radioT <= 0) { const ch = [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]][Math.floor(Math.random() * 4)]; ch.forEach((n, i) => tone(st(n - 12), 2.5, 0.05, 'triangle', i * 0.18, null, 0.2, radioMusic)); mus.radioT = 2.6; } }
      },
      radio(on) { if (radioG) radioG.gain.setTargetAtTime(on ? 0.5 : 0, now(), 0.05); },
      radioTuned(tuned, on) { if (!radioNoise) return; radioNoise.gain.setTargetAtTime(on ? (tuned ? 0.006 : 0.08) : 0, now(), 0.1); radioMusic.gain.setTargetAtTime(on && tuned ? 1 : 0, now(), 0.3); },
      paper() { noise(0.12, 0.1, 3500, 'highpass', 0, 1, 0.1); },
      drawer() { noise(0.35, 0.18, 700, 'bandpass', 0, 2, 0.2); tone(180, 0.2, 0.05, 'triangle', 0.25, 120, 0.2); },
      thud() { noise(0.15, 0.25, 300, 'lowpass', 0, 1, 0.2); },
      bell() { [1318.5, 1760, 2637].forEach((f, i) => tone(f, 1.8, 0.06 / (i + 1), 'sine', 0, null, 0.6)); },
      safe() { noise(0.4, 0.3, 200, 'lowpass', 0, 1, 0.3); tone(90, 0.5, 0.15, 'sine', 0.05, 60, 0.3); },
      tick() { noise(0.025, 0.15, 4000, 'highpass', 0, 1, 0); },
      click() { tone(1200, 0.03, 0.06, 'square', 0, null, 0); },
      chain() { for (let i = 0; i < 4; i++) tone(1800 + Math.random() * 1500, 0.15, 0.04, 'triangle', i * 0.06, null, 0.3); noise(0.3, 0.12, 2500, 'bandpass', 0, 2, 0.2); },
      stamp() { noise(0.08, 0.35, 400, 'lowpass', 0.3, 1, 0.3); tone(110, 0.15, 0.15, 'sine', 0.3, 70, 0.2); },
      steam() { noise(1.8, 0.2, 3000, 'highpass', 0, 0.5, 0.2); },
      wind() { noise(2.5, 0.25, 500, 'bandpass', 0, 0.6, 0.3); },
      flicker() { tone(120, 0.08, 0.03, 'square', 0, null, 0); },
      chime() { for (let i = 0; i < 12; i++) tone(523.25, 1.4, 0.05, 'sine', i * 0.9, null, 0.5); },
      engineFail() { tone(60, 0.5, 0.1, 'sawtooth', 0, 40, 0.1); noise(0.5, 0.12, 300, 'lowpass', 0, 1, 0.1); },
      engine() { const t = now(), o = ac && ac.createOscillator(); if (!ac) return; const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; o.type = 'sawtooth'; o.frequency.setValueAtTime(40, t); o.frequency.linearRampToValueAtTime(75, t + 0.6); o.frequency.linearRampToValueAtTime(55, t + 1.5); o.frequency.linearRampToValueAtTime(90, t + 3.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.1); g.gain.setValueAtTime(0.12, t + 2.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 4.6); },
      finale() {
        if (!ac) return;
        bus.gain.setTargetAtTime(1, now(), 0.2);
        playWaltz(0.72, 0.06, 1);
        [[0, 4, 7, 12], [5, 9, 12, 17]].forEach((ch, k) => ch.forEach((n) => tone(st(n - 12), 6, 0.035, 'triangle', k * 6.5, null, 0.5)));
        for (let i = 0; i < 16; i++) tone(2600 + Math.random() * 1600, 0.12, 0.015, 'sine', 1 + i * 0.36, null, 0.3);   // 썰매 방울
      },
    };
  }
}
let stoveGlow = null;
let bikeLamp = null;

const NOTEBOOK = '국장님 수첩 — 「잊지 않으려고 적는다」\n\n· 금고 번호를 또 잊으면: 오늘 아침 우리 집으로 부친 것들의 값. 접수 장부에 적어 두었다.\n· 사물함: 처음 배달 나간 날 자전거 번호. 책상 유리 밑 사진.\n· 집사람이 좋아하던 밤 방송 — 숙직실 달력에 붙여 두었다.\n· 뒷문 열쇠는 우체통에. 우체통 열쇠는 금고에.\n\n· 겨울 편지 명단 (이름은 적지 않는다)\n   1971  아랫말 — 아버지를 잃은 아이\n   1974  개울건너 — 불난 집\n   1981  학교 앞 — 혼자 남은 할머니\n   1987  아랫말 — 장례 치른 집 딸\n   1993  장터 — 문 닫을 뻔한 철물점\n   1998  학교 앞 — 문방구 할머니\n   …\n\n(수첩 맨 앞 장이 찢겨 나갔어요. 남은 종이에 볼펜 자국만 희미해요.)';
const CARBON = '먹지를 스탠드 불빛에 비춰 봤어요.\n\n글자가 거꾸로 비치지만, 겨우 읽을 수 있어요.\n\n「1970년 12월 24일\n\n 아랫말 ○○네 식구들에게.\n 올겨울이 유난히 춥지요. 그래도 봄은 꼭 옵니다.\n 누가 보냈는지는 묻지 말아 주세요.\n\n — 겨울 우체부」\n\n(국장님 수첩에서 찢겨 나간 첫 장 — 첫 번째 겨울 편지의 사본이에요.)';
const SELF = '우체통 속 편지 세 통. 모두 「한솔리 윗말 14번지 차정만 님」 앞. 보낸 사람도 차정만.\n\n① 「정만아. 너는 우체국장이다. 아침 8시에 문을 연다.」\n\n② 「정만아. 12월 24일은 마지막 출근이다. 울지 마라.」\n\n③ 「정만아. 반송함에 쌓인 편지들 — 처음 겨울 편지를 보낸 해가 번호다.\n   그 편지들은 네 것이 아니라고 생각했지. 하지만 이제는 열어 봐도 될 것 같다.\n   다만… 내가 그걸 잊어버릴까 봐 무섭다.」\n\n(봉투 사이에서 묵직한 열쇠가 하나 나왔어요. 「뒷문」이라고 꼬리표가 달려 있어요.)';
const DJ = '라디오 「별밤 우체통」 — 오늘 밤 첫 사연\n\n「안녕하세요. 저는 한솔리 아랫말에 살던 사람이에요.\n 1987년 겨울, 아버지 장례를 치르고 돌아온 날, 우체통에 이름 없는 편지 한 통이 와 있었어요.\n "누가 보냈는지는 묻지 말아 주세요. — 겨울 우체부"\n\n 나중에 알고 보니 마을에 그런 편지를 받은 집이 여럿이더라고요.\n 우리끼리 답장을 써서 「겨울 우체부님께, 한솔리 우체국」 앞으로 부쳤는데…\n 받는 사람이 없다고, 우체국 반송함에 차곡차곡 쌓여만 있대요.\n\n 오늘이 우체국 국장님 마지막 날이라고 들었어요.\n 겨울 우체부님, 혹시 이 방송 들으시면… 그 편지들, 꼭 받아 주세요.」\n\n디제이: 「한솔리의 겨울 우체부님께, 노래 한 곡 띄웁니다.」';
const DJ_LINES = ['라디오: 「…창밖엔 함박눈이 내리네요. 오늘 밤 모두 따뜻하게 보내세요.」', '라디오: 「사연 주신 한솔리 분들, 고맙습니다. 우체부님께 꼭 닿기를.」', '라디오: 「크리스마스이브, 별밤 우체통이었습니다. 다음 곡은…」'];
const REPLIES = '답장 꾸러미 — 「겨울 우체부님께, 한솔리 우체국」\n\n수십 통의 편지가 빨간 끈으로 묶여 있어요. 모두 받는 사람이 없어 돌아온 편지들.\n\n「1972. 겨울 우체부님, 그해 겨울 아버지 없이도 견딜 수 있었던 건 그 편지 덕분이에요.」\n「1975. 불탄 집에 새 지붕을 올렸어요. 우체부님 말대로 봄이 왔어요.」\n「1988. 엄마가 편지를 액자에 넣어 두셨어요. 언젠가 꼭 고맙다고 말하고 싶어요.」\n「1999. 문방구를 다시 열었어요. 아이들이 우체부님 이야기를 해요. 우리 마을 산타라고.」\n…\n\n맨 아래 묶음은 오늘 날짜예요. 마을 사람들이 같이 쓴 한 장:\n「국장님, 다 알고 있었어요. 30년 동안 고맙습니다.」';
const ENDING = '윗말 14번지, 불 켜진 작은 집.\n\n문을 두드리자 국장님이 잠옷 바람으로 나오셨어요.\n「…자네가 왜 여기… 아차, 내가 또.」\n\n행낭을 건넸어요. 빨간 끈으로 묶인 편지 수십 통.\n「겨울 우체부님께」\n\n국장님은 한참 동안 봉투를 쓰다듬기만 했어요.\n\n「이번엔 국장님이 받으실 차례예요.」\n\n눈 내리는 크리스마스이브,\n한솔리 우체국의 마지막 배달이 끝났어요.';

export default {
  id: 'winter-post',
  level: '최상',
  name: '겨울 우체국',
  desc: '따뜻한 미스터리 · 분류 · 요금 · 라디오 · 방 5개 · 퍼즐 11개 · 90분+ · 힌트 1번',
  ready: true,
  goal: '국장님의 마지막 배달 끝내기',
  maxHints: 1,
  room: { minX: -10, maxX: 8, minZ: -10, maxZ: 8 },
  spawn: { x: 3.4, z: 2.6, yaw: -1.1 },
  rooms: Object.values(M).map((m) => ({ name: m.name, x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 })),
  build,
};
