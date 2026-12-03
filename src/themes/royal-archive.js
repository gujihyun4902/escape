// 규장각 금서고 (최상)
// 병진년(1796) 동짓달 밤. 인정 종이 울리고 궐문이 닫혔는데, 새로 온 검서관인 나만 서고에 남았어요.
// 사흘 전 사라진 선배 검서관 윤도겸이 남긴 편지: 대신들이 불살라 없애려던 백성의 글을 「민원록」으로 묶어
// 금서고에 숨겼으니 파루 전에 찾아 달라고. 그림은 assets/royal-archive/ (GPT로 만든 가상의 그림),
// 못 불러오면 코드로 그린 그림을 써요. 소리·음악은 파일 없이 WebAudio로 만들어요.
//
// 퍼즐 순서와 정답
//  ① 전실: 숙직 일지 "열쇠는 먹 곁에" → 벼루갑 뚜껑 → 물고기 열쇠 → 대서고 문
//  ② 대서고: 편지 "내가 난 해의 서가, 내 띠의 칸" + 호패 둘(윤도겸 乙酉生 · 박종후 甲子生, 편지 서명은 도겸)
//     + 간지표 → 乙(을) 서가의 酉(닭) 책갑 → 비망록 + 놋쇠 열쇠 (甲子 책갑은 미끼)
//  ③ 놋쇠 열쇠 → 천문방 문
//  ④ 천문방 물시계: 인정(亥, 돼지)에 멈춤 → 시진표 "오경 = 인(寅) = 파루" + 간지표 寅=범 → 바늘을 범에 두고 물꼭지 → 청동 구슬
//  ⑤ 혼천의: 구슬 넣기 → 비망록 "청룡의 뿔, 주작의 날개, 현무의 꼬리, 안쪽 고리부터 별의 수" + 사신 병풍 → 3·5·4 → 부절 왼쪽
//  ⑥ 대서고 바닥 발자국이 들른 서가 차례 丙→辛→甲→壬 + 간지표 천간 번호 → 서안실 문 3819
//  ⑦ 서안실 인장함: 편지 끝 인장(위에서부터 팔각·원·네모·타원)을 거꾸로 → 타원·네모·원·팔각 → 안뜰 열쇠 + 측우 기록부
//  ⑧ 안뜰 열쇠 → 안뜰 문 / 서안실 촛대의 초 집어 들기
//  ⑨ 측우기: 일기 "기우제 이튿날 첫 비 = 오월 열나흘" + 기록부 二寸七分 → 측우대 서랍 27 → 청동 영침
//  ⑩ 앙부일구: 영침 꽂기 + 석등에 초로 불 붙이기 → 석등을 밀어 그림자를 寅(파루)에 → 사당 빗장 풀림
//  ⑪ 연못 디딤돌: 비망록 "하늘을 이고, 못을 건너, 불을 밝혀, 우레를 깨우면" + 팔괘도 → 건☰·태☱·리☲·진☳ → 부절 오른쪽
//  ⑫ 사당(금서고) 문: 빗장 풀림 + 부절 두 쪽 → 민원록 집으면 문이 닫힘
//  ⑬ 바닥 돌판 낙서(洛書): 거북 그림(4·9 / 5·7 / 1 보임) + "어느 줄로 더해도 열다섯" → 4 9 2 / 3 5 7 / 8 1 6 (위 = 제단 쪽) → 계단 → 탈출
import { canvasTexture as kitCanvasTexture, mat, box, cylinder, hitBox, tween } from '../kit.js';
import { builder, keyMesh } from '../build.js';

let THREE;   // build()에서 ctx.THREE를 받아요

const ASSET = 'assets/royal-archive/';
const HAVE = new Set(['FONTS-OFL.txt', 'armillary.webp', 'book-cover.jpg', 'book-stack.webp', 'bronze.jpg', 'candlestand.webp', 'chest.jpg', 'chorong.webp', 'cloth-blue.jpg', 'court-wall.jpg', 'dancheong.jpg', 'desk-top.jpg', 'dotjari.jpg', 'facade.jpg', 'folding-screen.webp', 'footprint.webp', 'gate.jpg', 'hanji-wall.jpg', 'hopae.webp', 'inkstone.jpg', 'maru-floor.jpg', 'moon.jpg', 'mungap.jpg', 'paper-door.jpg', 'portrait.jpg', 'rafters.jpg', 'rain-gauge.webp', 'screen-panel.jpg', 'scroll-blank.jpg', 'scroll-rack.jpg', 'seal-box.jpg', 'serif-bold.woff2', 'serif.woff2', 'shelf.jpg', 'signboard-blank.jpg', 'silk.jpg', 'stepping-stone.jpg', 'stone-lantern.webp', 'stone-paving.jpg', 'sundial.jpg', 'turtle.jpg', 'water-clock.webp', 'wood-pillar.jpg']);   // tools: 그림 폴더 목록으로 자동 갱신
const H = 3.2;            // 전각 천장 높이
const WT = 0.18;          // 벽 두께
const M = {
  ante: { name: '전실', x0: -3, x1: 3, z0: 6, z1: 10 },
  stacks: { name: '대서고', x0: -7, x1: 7, z0: -4, z1: 6 },
  astro: { name: '천문방', x0: -12, x1: -7, z0: 0, z1: 6 },
  study: { name: '서안실', x0: 7, x1: 12, z0: 0, z1: 6 },
  yard: { name: '안뜰', x0: -7, x1: 7, z0: -12, z1: -4 },
  vault: { name: '금서고', x0: -2, x1: 2, z0: -16, z1: -12 },
};
const inside = (m, p, pad = 0) => p.x >= m.x0 - pad && p.x <= m.x1 + pad && p.z >= m.z0 - pad && p.z <= m.z1 + pad;
const STEMS = [['甲', '갑'], ['乙', '을'], ['丙', '병'], ['丁', '정'], ['戊', '무'], ['己', '기'], ['庚', '경'], ['辛', '신'], ['壬', '임'], ['癸', '계']];
const BRANCH = [['子', '자', '쥐'], ['丑', '축', '소'], ['寅', '인', '범'], ['卯', '묘', '토끼'], ['辰', '진', '용'], ['巳', '사', '뱀'], ['午', '오', '말'], ['未', '미', '양'], ['申', '신', '원숭이'], ['酉', '유', '닭'], ['戌', '술', '개'], ['亥', '해', '돼지']];
const TRI = { geon: ['☰', '건', '하늘'], tae: ['☱', '태', '못'], ri: ['☲', '리', '불'], jin: ['☳', '진', '우레'], son: ['☴', '손', '바람'], gam: ['☵', '감', '물'], gan: ['☶', '간', '산'], gon: ['☷', '곤', '땅'] };
const CODE = { study: '3819', gauge: '27', dial: 2, rings: [3, 5, 4], seals: ['oval', 'square', 'circle', 'oct'], steps: ['geon', 'tae', 'ri', 'jin'], shadow: 2, square: [4, 9, 2, 3, 5, 7, 8, 1, 6] };
// 글꼴: Noto Serif KR (SIL OFL, 이 테마에 쓰는 글자만 남긴 부분 글꼴). 못 불러오면 바탕체로 그려요
let fontsOk = typeof FontFace === 'undefined' || typeof document === 'undefined';
const FONT_READY = fontsOk ? Promise.resolve() : Promise.all(
  [['400', 'serif.woff2'], ['700', 'serif-bold.woff2']].map(([w, f]) => new FontFace('RASerif', `url(${ASSET}${f})`, { weight: w }).load().then((ff) => { document.fonts.add(ff); }).catch(() => {}))).then(() => { fontsOk = true; });
const SERIF = "'RASerif', 'Batang', 'Noto Serif KR', serif";

function build(ctx) {
  THREE = ctx.THREE;
  const { scene, camera } = ctx;
  const B = builder(ctx, { H, T: WT });
  const owned = [];
  const timers = [];
  // 글꼴이 늦게 오면 글씨가 든 그림을 한 번 더 그려요
  let disposed = false;
  const fontRedraws = [];
  const onFonts = (fn) => { if (!fontsOk) fontRedraws.push(fn); };
  FONT_READY.then(() => { if (!disposed) fontRedraws.splice(0).forEach((f) => { try { f(); } catch (e) { /* 다시 그리기 실패는 넘어가요 */ } }); });
  const canvasTexture = (w, h, draw, repeat) => {
    const t = kitCanvasTexture(w, h, draw, repeat);
    if (draw.length) onFonts(() => { const g = t.image.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; });
    return t;
  };
  const later = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const rnd = (() => { let a = 11; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  const s = {
    anteOpen: false, memo: false, dial: 11, flowCool: 0, bead: false, beadIn: false, rings: [0, 0, 0], tallyA: false,
    seals: false, candle: false, gnomon: false, gnomonIn: false, lit: false, lantern: 3, bar: false, tallyB: false,
    vaultOpen: false, book: false, square: [1, 1, 1, 1, 5, 1, 1, 1, 1], solved: false, ending: false, paru: false,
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
  // 반복 무늬 재질: 처음엔 코드 그림, 사진이 오면 바꿔 끼워요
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
    loadTex(file, (t) => {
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
  function frontMat(file, { roughness = 0.75, metalness = 0, bump = 0.9, color = '#ffffff', fallback = '#5a4636', ...rest } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: fallback, roughness, metalness, ...rest });
    loadTex(file, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t);
      m.map = t; m.color.set(color);
      const n = normalFromImage(t.image);
      if (n) { owned.push(n); m.normalMap = n; m.normalScale.set(bump, bump); }
      m.needsUpdate = true;
    });
    return m;
  }
  // 초록 배경을 지운 사진 (webp 투명): 못 불러오면 안 보이게
  function cutMat(file, { roughness = 0.7, metalness = 0, emissive = null } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness, metalness, alphaTest: 0.45, side: THREE.DoubleSide, transparent: false, visible: false });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = 0.25; }
    loadTex(file, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t); m.map = t; if (emissive) m.emissiveMap = t; m.visible = true; m.needsUpdate = true; });
    return m;
  }
  // 같은 사진을 여러 번 세울 때는 재질 하나를 같이 써요 (own: true 면 따로)
  const cutCache = new Map();
  function cutPlane(file, w, h, { own = false, ...opts } = {}) {
    const key = file + JSON.stringify(opts);
    let m = own ? null : cutCache.get(key);
    if (!m) { m = cutMat(file, opts); if (!own) cutCache.set(key, m); }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.castShadow = false; p.receiveShadow = false;
    return p;
  }
  // 사진의 일부만 쓰기 (u·v 는 0~1, v 는 아래가 0)
  function uvCrop(mesh, u0, u1, v0, v1) {
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    uv.needsUpdate = true; return mesh;
  }
  // 오려 낸 사진 세우기: 바닥(y)에 세우고, round 면 늘 나를 보게 돌아요 (둥근 물건)
  const faceCam = [];
  const _fv = new THREE.Vector3();
  function stand(file, w, h, x, y, z, { face = '+z', round = false, parent = scene, ...opts } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = FACE[face]; parent.add(g);
    const p = cutPlane(file, w, h, opts); p.position.y = h / 2; g.add(p); g.userData.plane = p;
    if (round) faceCam.push(g);
    return g;
  }
  // 병풍: 사진 한 장을 폭마다 잘라 지그재그로 세워요
  function foldScreen(file, x, z, face, W, h, n = 8, fold = 0.32) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = FACE[face]; scene.add(g);
    const pw = W / n, sx = pw * Math.cos(fold), sz = pw * Math.sin(fold);
    for (let i = 0; i < n; i++) {
      const p = uvCrop(cutPlane(file, pw, h, { roughness: 0.85 }), i / n, (i + 1) / n, 0, 1);
      const x0 = -n * sx / 2 + i * sx, z0 = (i % 2) * sz, x1 = x0 + sx, z1 = ((i + 1) % 2) * sz;
      p.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2 - sz / 2); p.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      g.add(p);
    }
    return g;
  }
  function photoBox(parent, w, h, d, front, side, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  // 윗면만 사진인 상자 (책상·서안)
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
  // 한지 위 글씨 (한지 사진이 오면 다시 그려요)
  // mount: 족자 사진(위아래 비단 띠·축)에 붙이고 글씨는 가운데 종이에만 써요
  function paperTex(w, h, draw, { tint = 'rgba(255,248,230,0.42)', file = 'hanji-wall.jpg', mount = false } = {}) {
    let bg = null;
    const paint = () => {
      const g = t.image.getContext('2d');
      if (!bg) { g.fillStyle = '#e6dcc2'; g.fillRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; return; }
      if (mount) {
        g.clearRect(0, 0, w, h);
        g.drawImage(bg, bg.width * 0.008, 0, bg.width * 0.984, bg.height, 0, 0, w, h);
        const k = 0.8; g.save(); g.translate(w * (1 - k) / 2, h * 0.1); g.scale(k, k); draw(g, w, h); g.restore();
      } else {
        g.drawImage(bg, 0, 0, w, h);
        if (tint) { g.fillStyle = tint; g.fillRect(0, 0, w, h); }
        draw(g, w, h);
      }
      t.needsUpdate = true;
    };
    const t = canvasTexture(w, h, (g, W, Hh) => { g.fillStyle = '#e6dcc2'; g.fillRect(0, 0, W, Hh); draw(g, W, Hh); });
    owned.push(t);
    t.userData.redraw = paint;
    withImage(mount ? 'scroll-blank.jpg' : file, (img) => { bg = img; paint(); });
    return t;
  }
  // 붓글씨처럼: 줄마다 살짝 기울고 흔들려요 (다시 그려도 같은 흔들림)
  function inkLines(g, lines, x, y, size, gap, color = '#1c1612', maxW = 9999) {
    g.fillStyle = color; g.font = size + 'px ' + SERIF; g.textBaseline = 'alphabetic';
    const j = (k) => { const v = Math.sin(k * 127.1 + y * 0.37) * 43758.5453; return v - Math.floor(v) - 0.5; };
    lines.forEach((l, i) => { g.save(); g.translate(x + j(i) * 3, y + i * gap); g.rotate(j(i + 50) * 0.02); g.fillText(l, 0, 0, maxW); g.restore(); });
  }
  // 족자 (위아래 나무 축) / 종이 판
  function scroll(w, h, draw, { rods = true, px = 900 } = {}) {
    const W = px, Hh = Math.round(px * h / w);
    const tex = paperTex(W, Hh, draw, { mount: rods });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, transparent: rods, alphaTest: rods ? 0.1 : 0 }));
    p.receiveShadow = true;
    p.userData.redraw = tex.userData.redraw;
    // 걸어 둔 족자: 아래 축 끝이 양옆으로 조금 나와요
    if (rods) { const r = cylinder(p, 0.014, 0.014, w + 0.07, woodDark, 0, -h / 2 + 0.012, 0.012, 10); r.rotation.z = Math.PI / 2; }
    return p;
  }
  const FACE = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
  function place(o, x, y, z, face) { o.position.set(x, y, z); o.rotation.y = FACE[face]; scene.add(o); return o; }
  // 현판 (검은 나무에 금빛 글씨)
  function plaque(text, w, h, sub = '') {
    const px = 240, W = Math.round(px * w / h);
    const draw = (g, cw, ch, img) => {
      if (img) g.drawImage(img, 0, 0, cw, ch);
      else {
        const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#2a1d14'); gr.addColorStop(1, '#140d08'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
        g.strokeStyle = '#7a5a2a'; g.lineWidth = 10; g.strokeRect(8, 8, cw - 16, ch - 16);
      }
      // 새긴 금빛 글씨: 어두운 그림자 위에 금색
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const main = `bold ${Math.round(ch * (sub ? 0.46 : 0.56))}px ${SERIF}`, small = `${Math.round(ch * 0.17)}px ${SERIF}`;
      [['rgba(0,0,0,0.65)', 3], ['#d9b35a', 0]].forEach(([c, o]) => {
        g.fillStyle = c; g.font = main; g.fillText(text, cw / 2 + o, ch * (sub ? 0.43 : 0.53) + o);
        if (sub) { g.font = small; g.fillText(sub, cw / 2 + o, ch * 0.77 + o); }
      });
    };
    const tex = canvasTexture(W, px, (g, cw, ch) => draw(g, cw, ch, null));
    withImage('signboard-blank.jpg', (img) => { draw(tex.image.getContext('2d'), W, px, img); tex.needsUpdate = true; });
    owned.push(tex);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2 }));
  }

  // ═════════ 재질 ═════════
  const flat = (c) => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const maruSet = tiledSet('maru-floor.jpg', (g, w, h) => { g.fillStyle = '#4a3322'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1c12'; g.lineWidth = 3; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, { roughness: 0.5, bump: 0.8 });
  const hanjiSet = tiledSet('hanji-wall.jpg', flat('#ddd3bd'), { roughness: 0.95, bump: 0.4 });
  const rafterSet = tiledSet('rafters.jpg', flat('#3a2c20'), { roughness: 0.85, bump: 1.2 });
  const pillarSet = tiledSet('wood-pillar.jpg', flat('#5a4030'), { roughness: 0.75, bump: 1.1 });
  const danSet = tiledSet('dancheong.jpg', flat('#2f5e52'), { roughness: 0.75, bump: 0.5 });
  const paveSet = tiledSet('stone-paving.jpg', flat('#6f7074'), { roughness: 0.92, bump: 1.4 });
  const courtSet = tiledSet('court-wall.jpg', flat('#7a4b35'), { roughness: 0.92, bump: 1.0 });
  const facadeSet = tiledSet('facade.jpg', flat('#3a2a20'), { roughness: 0.85, bump: 0.6 });
  const clothSet = tiledSet('cloth-blue.jpg', flat('#22304a'), { roughness: 0.92, bump: 0.6 });
  const bronzeSet = tiledSet('bronze.jpg', flat('#6b5230'), { roughness: 0.42, metalness: 0.75, bump: 0.7 });
  const hanjiW = (len, hh) => hanjiSet(len / 2.2, hh / 2.2);
  const woodDark = pillarSet(1, 1);
  const bronze = bronzeSet(1, 1);
  const granite = paveSet(0.5, 0.5);
  const tileCap = mat('#2a2c30', { roughness: 0.8 });
  const snowCap = mat('#e8eef5', { roughness: 0.9 });
  const lacquerRed = mat('#7a1e14', { roughness: 0.35 });
  const jade = new THREE.MeshPhysicalMaterial({ color: '#5f9e7a', roughness: 0.25, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15, transmission: 0.25, thickness: 0.05 });
  const paperDoorMat = frontMat('paper-door.jpg', { fallback: '#c9b48f', roughness: 0.85, bump: 0.6 });
  const gateMat = frontMat('gate.jpg', { fallback: '#4a2e1e', roughness: 0.7, bump: 1.2 });

  // ═════════ 빛 · 하늘 ═════════
  scene.background = new THREE.Color('#060a16');
  scene.fog = new THREE.FogExp2('#05070d', 0.035);
  const hemi = new THREE.HemisphereLight(0x8a9cc0, 0x1a120a, 0.16); scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xa8bcff, 0.65);
  moonLight.position.set(-8, 16, -22); moonLight.target.position.set(0, 0, -8);
  moonLight.castShadow = true; moonLight.shadow.mapSize.set(1024, 1024);
  Object.assign(moonLight.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 50 });
  moonLight.shadow.bias = -0.0015;
  scene.add(moonLight); scene.add(moonLight.target);
  // 손에 든 작은 등롱 (주변만 은은하게)
  const lantern = new THREE.PointLight(0xffc27a, 0.55, 4.2, 2); lantern.position.set(0.15, -0.25, -0.2); camera.add(lantern);
  // 달 (초록 대신 검은 바탕 사진 → 더하기로 겹쳐요)
  {
    const moonTex = canvasTexture(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#f4f2e6'); gr.addColorStop(0.42, '#e9e5d2'); gr.addColorStop(0.47, 'rgba(200,210,255,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    owned.push(moonTex);
    const mm = new THREE.MeshBasicMaterial({ map: moonTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
    loadTex('moon.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; owned.push(t); mm.map = t; mm.needsUpdate = true; });
    const moon = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), mm); moon.position.set(-14, 34, -62); moon.lookAt(0, 1.6, -8); moon.raycast = () => {}; scene.add(moon);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(150,170,230,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    halo.position.copy(moon.position).add(new THREE.Vector3(0.4, -0.4, 0.5)); halo.lookAt(0, 1.6, -8); halo.raycast = () => {}; scene.add(halo);
    // 별
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, e = 0.15 + rnd() * 1.35, r = 85; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r - 8; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.22, color: '#c8d4ff', fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
    stars.raycast = () => {}; scene.add(stars);
  }
  // 촛불: 사진 촛대 + 불꽃 빛 + 흔들리는 빛
  const candles = [];
  const flameTex = canvasTexture(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.6, 0, w / 2, h * 0.6, w / 2); gr.addColorStop(0, 'rgba(255,244,210,1)'); gr.addColorStop(0.3, 'rgba(255,186,90,0.75)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  owned.push(flameTex);
  const flameMat = new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  function candleStand(x, z, { h = 1.25, power = 2.4, dist = 7.5, collide = true, parent = scene } = {}) {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    // 사진 촛대 (늘 나를 봐요). 초를 뽑으면 초 없는 아래쪽만 잘라 낸 사진으로 바꿔요
    const w = h * 230 / 1024;
    const face = new THREE.Group(); g.add(face); faceCam.push(face);
    const full = cutPlane('candlestand.webp', w, h, { roughness: 0.45, metalness: 0.25 }); full.position.y = h / 2; face.add(full);
    const empty = uvCrop(cutPlane('candlestand.webp', w, h * 0.835, { roughness: 0.45, metalness: 0.25 }), 0, 1, 0, 0.835); empty.position.y = h * 0.835 / 2; empty.visible = false; face.add(empty);
    const fl = new THREE.Sprite(flameMat); fl.scale.set(0.1, 0.15, 1); fl.position.set(0, h * 0.968, 0.02); fl.raycast = () => {}; face.add(fl);
    const L = new THREE.PointLight(0xffb468, power, dist, 2); L.position.set(0, h + 0.05, 0); g.add(L);
    const c = { g, L, fl, full, empty, base: power, ph: rnd() * 10, on: true, fs: 0.62 };
    candles.push(c);
    if (collide) ctx.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
    return c;
  }

  // ═════════ 벽 · 바닥 · 천장 ═════════
  // 양쪽 면 재질이 다른 벽 (안뜰 쪽은 바깥 모습)
  const woodSide = woodDark;
  function wallP(axis, fixed, from, to, negMat, posMat, gaps = [], hh = H) {
    const matOf = (m, len, h2) => (typeof m === 'function' ? m(len, h2) : m);
    const piece = (a, b, y0, y1, collide) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const len = b - a, mid = (a + b) / 2, h2 = y1 - y0;
      let geo, mats;
      if (axis === 'x') { geo = new THREE.BoxGeometry(len, h2, WT); mats = [woodSide, woodSide, woodSide, woodSide, matOf(posMat, len, h2), matOf(negMat, len, h2)]; }
      else { geo = new THREE.BoxGeometry(WT, h2, len); mats = [matOf(posMat, len, h2), matOf(negMat, len, h2), woodSide, woodSide, woodSide, woodSide]; }
      const m = new THREE.Mesh(geo, mats);
      m.position.set(axis === 'x' ? mid : fixed, (y0 + y1) / 2, axis === 'x' ? fixed : mid); m.receiveShadow = true; m.castShadow = true;
      scene.add(m);
      if (collide) { if (axis === 'x') ctx.collider(a, b, fixed - WT / 2, fixed + WT / 2); else ctx.collider(fixed - WT / 2, fixed + WT / 2, a, b); }
    };
    let cur = from;
    gaps.slice().sort((p, q) => p.at - q.at).forEach((g) => { const a = g.at - g.w / 2, b = g.at + g.w / 2; piece(cur, a, 0, hh, true); piece(a, b, g.h ?? 2.3, hh, false); cur = b; });
    piece(cur, to, 0, hh, true);
  }
  function floorOf(m, set, sc = 1.8) { B.floor(m.x0, m.z0, m.x1, m.z1, set((m.x1 - m.x0) / sc, (m.z1 - m.z0) / sc)); }
  function ceilOf(m, hh = H) { const c = B.floor(m.x0, m.z0, m.x1, m.z1, rafterSet((m.x1 - m.x0) / 1.8, (m.z1 - m.z0) / 1.8), hh, true); c.receiveShadow = false; }
  // 방 틀: 네 귀 기둥 + 위쪽 단청 보 + 아래 굽도리
  function frameOf(m, hh = H) {
    const P = 0.26, o = WT / 2 + P / 2;
    [[m.x0 + o, m.z0 + o], [m.x1 - o, m.z0 + o], [m.x0 + o, m.z1 - o], [m.x1 - o, m.z1 - o]].forEach(([x, z]) => {
      box(scene, P, hh, P, pillarSet(0.4, hh / 2), x, hh / 2, z);
      ctx.collider(x - P / 2, x + P / 2, z - P / 2, z + P / 2);
    });
    const bw = 0.3, bo = WT / 2 + 0.06;
    const lx = m.x1 - m.x0, lz = m.z1 - m.z0;
    box(scene, lx, bw, 0.12, danSet(lx / 1.6, 1), (m.x0 + m.x1) / 2, hh - bw / 2, m.z0 + bo, false);
    box(scene, lx, bw, 0.12, danSet(lx / 1.6, 1), (m.x0 + m.x1) / 2, hh - bw / 2, m.z1 - bo, false);
    box(scene, 0.12, bw, lz, danSet(1, lz / 1.6), m.x0 + bo, hh - bw / 2, (m.z0 + m.z1) / 2, false);
    box(scene, 0.12, bw, lz, danSet(1, lz / 1.6), m.x1 - bo, hh - bw / 2, (m.z0 + m.z1) / 2, false);
    [[lx, 0.04, (m.x0 + m.x1) / 2, m.z0 + WT / 2 + 0.02], [lx, 0.04, (m.x0 + m.x1) / 2, m.z1 - WT / 2 - 0.02]].forEach(([w, d, x, z]) => box(scene, w, 0.12, d, woodDark, x, 0.06, z, false));
    [[m.x0 + WT / 2 + 0.02], [m.x1 - WT / 2 - 0.02]].forEach(([x]) => box(scene, 0.04, 0.12, lz, woodDark, x, 0.06, (m.z0 + m.z1) / 2, false));
  }
  // 문: 사진 한 장(앞뒤 같은 사진)을 단 문
  function hdoor({ axis, at, fixed, w = 1.1, h = 2.3, front = paperDoorMat, opensTo, lock = null, title = '문', prompt = '문 열기', onOpen, name, depth = 0.07 }) {
    const hinge = new THREE.Group();
    let base = 0, swing;
    if (axis === 'x') { hinge.position.set(at - w / 2, 0, fixed); swing = opensTo === '+z' ? -1 : 1; }
    else { hinge.position.set(fixed, 0, at - w / 2); base = -Math.PI / 2; swing = opensTo === '-x' ? -1 : 1; }
    hinge.rotation.y = base; scene.add(hinge);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), [woodSide, woodSide, woodSide, woodSide, front, front]);
    leaf.position.set(w / 2, h / 2, 0); leaf.castShadow = true; hinge.add(leaf);
    if (name) leaf.name = name;
    box(hinge, 0.04, 0.16, 0.1, bronze, w - 0.1, 1.05, 0, false);
    const col = axis === 'x' ? ctx.collider(at - w / 2, at + w / 2, fixed - WT / 2, fixed + WT / 2) : ctx.collider(fixed - WT / 2, fixed + WT / 2, at - w / 2, at + w / 2);
    const d = { hinge, leaf, isOpen: false, open, close, col };
    function open() {
      if (d.isOpen) return;
      d.isOpen = true; col.off = true; ctx.sound.play('door'); sfx.creak();
      ctx.anim(tween(hinge, 'rotation', 'y', base + swing * 1.5, 1.3));
      if (onOpen) onOpen();
    }
    function close() {
      d.isOpen = false; col.off = false; sfx.slam();
      ctx.anim(tween(hinge, 'rotation', 'y', base, 6));
    }
    ctx.interact(hinge, { prompt: () => d.isOpen ? null : (typeof prompt === 'function' ? prompt() : prompt), use: () => (typeof lock === 'function' ? lock(open) : B.tryUnlock(lock, title, open)) });
    return d;
  }

  // 전실
  floorOf(M.ante, maruSet); ceilOf(M.ante); frameOf(M.ante);
  wallP('x', M.ante.z1, M.ante.x0, M.ante.x1, hanjiW, hanjiW);
  wallP('z', M.ante.x0, M.ante.z0, M.ante.z1, hanjiW, hanjiW);
  wallP('z', M.ante.x1, M.ante.z0, M.ante.z1, hanjiW, hanjiW);
  // 대서고
  floorOf(M.stacks, maruSet); ceilOf(M.stacks); frameOf(M.stacks);
  wallP('x', M.stacks.z1, M.stacks.x0, M.stacks.x1, hanjiW, hanjiW, [{ at: 0, w: 1.2 }]);
  wallP('z', M.stacks.x0, M.stacks.z0, M.stacks.z1, hanjiW, hanjiW, [{ at: 4.6, w: 1.1 }]);
  wallP('z', M.stacks.x1, M.stacks.z0, M.stacks.z1, hanjiW, hanjiW, [{ at: 4.6, w: 1.1 }]);
  wallP('x', M.stacks.z0, M.stacks.x0, M.stacks.x1, (len, hh) => facadeSet(len / 4.7, hh / 3.2), hanjiW, [{ at: 0, w: 1.2 }]);
  // 천문방
  floorOf(M.astro, maruSet); ceilOf(M.astro); frameOf(M.astro);
  wallP('z', M.astro.x0, M.astro.z0, M.astro.z1, hanjiW, hanjiW);
  wallP('x', M.astro.z0, M.astro.x0, M.astro.x1, hanjiW, hanjiW);
  wallP('x', M.astro.z1, M.astro.x0, M.astro.x1, hanjiW, hanjiW);
  // 서안실
  floorOf(M.study, maruSet); ceilOf(M.study); frameOf(M.study);
  wallP('z', M.study.x1, M.study.z0, M.study.z1, hanjiW, hanjiW);
  wallP('x', M.study.z0, M.study.x0, M.study.x1, hanjiW, hanjiW);
  wallP('x', M.study.z1, M.study.x0, M.study.x1, hanjiW, hanjiW);
  // 안뜰 (하늘이 뚫려 있어요)
  const YH = 2.8;
  floorOf(M.yard, paveSet, 2.6);
  const courtW = (len, hh) => courtSet(len / 4.4, hh / 2.8);
  wallP('z', M.yard.x0, M.yard.z0, M.yard.z1, courtW, courtW, [], YH);
  wallP('z', M.yard.x1, M.yard.z0, M.yard.z1, courtW, courtW, [], YH);
  const vaultWall = (len, hh) => pillarSet(len / 2, hh / 2);
  wallP('x', M.yard.z0, M.yard.x0, M.yard.x1, vaultWall, courtW, [{ at: 0, w: 1.4, h: 2.4 }], YH);
  // 담장 위 기와 · 눈
  [['z', M.yard.x0], ['z', M.yard.x1]].forEach(([, x]) => { box(scene, WT + 0.36, 0.2, M.yard.z1 - M.yard.z0 + 0.2, tileCap, x, YH + 0.1, (M.yard.z0 + M.yard.z1) / 2); box(scene, WT + 0.3, 0.04, M.yard.z1 - M.yard.z0, snowCap, x, YH + 0.22, (M.yard.z0 + M.yard.z1) / 2, false); });
  box(scene, M.yard.x1 - M.yard.x0 + 0.2, 0.2, WT + 0.36, tileCap, 0, YH + 0.1, M.yard.z0); box(scene, M.yard.x1 - M.yard.x0, 0.04, WT + 0.3, snowCap, 0, YH + 0.22, M.yard.z0, false);
  // 전각 처마 (안뜰 위로 내민 지붕)
  { const eave = box(scene, M.yard.x1 - M.yard.x0 + 0.6, 0.16, 1.2, tileCap, 0, H + 0.25, M.yard.z1 - 0.45); eave.rotation.x = -0.28; box(scene, M.yard.x1 - M.yard.x0 + 0.4, 0.05, 1.05, snowCap, 0, H + 0.36, M.yard.z1 - 0.48, false).rotation.x = -0.28; }
  // 금서고 (사당)
  floorOf(M.vault, maruSet); ceilOf(M.vault, YH); frameOf(M.vault, YH);
  wallP('z', M.vault.x0, M.vault.z0, M.vault.z1, vaultWall, vaultWall, [], YH);
  wallP('z', M.vault.x1, M.vault.z0, M.vault.z1, vaultWall, vaultWall, [], YH);
  wallP('x', M.vault.z0, M.vault.x0, M.vault.x1, vaultWall, vaultWall, [], YH);

  // ═════════ 소리 ═════════
  const sfx = makeSfx();

  // ═════════ ① 전실 ═════════
  // 궐문 (밖에서 잠김)
  {
    const g = photoBox(scene, 1.9, 2.7, 0.12, gateMat, woodDark, 0, 1.35, M.ante.z1 - WT / 2 - 0.07);
    g.rotation.y = Math.PI;
    ctx.interact(g, { prompt: () => '궐문 밀기', use: () => { sfx.thud(); ctx.ui.toast(s.paru ? '파루가 지났지만 밖에서 빗장이 그대로예요. 다른 길을 찾아야 해요.' : '밖에서 빗장이 걸렸어요. 파루 종이 울리기 전엔 아무도 열어 주지 않아요.'); } });
  }
  place(plaque('大書庫', 1.1, 0.42, '대서고'), 0, 2.72, M.stacks.z1 + WT / 2 + 0.03, '+z');
  candleStand(-2.2, 9.2);
  // 낮은 서안 · 벼루갑 · 숙직 일지
  const deskTop = frontMat('desk-top.jpg', { fallback: '#3a2618', roughness: 0.5, bump: 0.5 });
  function lowDesk(x, z, rotY = 0, w = 1.1, d = 0.55) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
    topBox(g, w, 0.06, d, deskTop, woodDark, 0, 0.36, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.06, 0.33, 0.06, woodDark, a * (w / 2 - 0.06), 0.165, b * (d / 2 - 0.06)));
    box(g, w - 0.1, 0.05, 0.03, woodDark, 0, 0.3, d / 2 - 0.05, false);
    return g;
  }
  {
    const g = lowDesk(1.6, 8.0, 0);
    ctx.collider(1.0, 2.2, 7.7, 8.3);
    // 벼루갑: 아래 받침 + 뚜껑. 뚜껑 밑에 물고기 열쇠
    const ink = new THREE.Group(); ink.position.set(-0.22, 0.39, 0.02); g.add(ink);
    topBox(ink, 0.3, 0.04, 0.2, frontMat('inkstone.jpg', { fallback: '#1a1a1a', roughness: 0.35, bump: 1.2 }), woodDark, 0, 0.02, 0);
    const lid = new THREE.Group(); lid.position.set(0, 0.04, 0); ink.add(lid);
    box(lid, 0.32, 0.05, 0.22, pillarSet(0.3, 0.2), 0, 0.025, 0);
    hitBox(lid, 0.36, 0.1, 0.26, 0, 0.03, 0);
    const fish = keyMesh('#C9A227', 1.1); fish.position.set(0.04, 0.05, 0.0); fish.visible = false; fish.name = 'fishkey'; ink.add(fish);
    hitBox(fish, 0.16, 0.05, 0.08, 0.07, 0, 0);
    let lidOff = false;
    lid.name = 'inkLid';
    ctx.interact(lid, { prompt: () => lidOff ? null : '벼루갑 뚜껑 열기', use: () => { lidOff = true; fish.visible = true; sfx.wood(); let t = 0; ctx.anim((dt) => { t += dt; lid.position.x = Math.min(0.36, t * 0.6); lid.position.y = 0.04 + Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.05; return t > 0.65; }); } });
    B.item(fish, { id: 'fishkey', name: '물고기 열쇠', icon: '🐟', when: () => lidOff });
    // 숙직 일지
    const log = scroll(0.34, 0.24, (gg, W) => { gg.fillStyle = '#1c1612'; gg.font = 'bold 44px ' + SERIF; gg.fillText('숙직 일지', 40, 70); inkLines(gg, ['인정 종 → 궐문을 닫는다', '대서고 열쇠는', '늘 먹 곁에 둔다', '윤 검서 사흘째 안 보임'], 40, 140, 36, 52); }, { rods: false, px: 600 });
    log.rotation.x = -Math.PI / 2; log.rotation.z = 0.12; log.position.set(0.22, 0.395, 0.03); g.add(log); log.name = 'dutyLog';
    B.readable(log, '숙직 일지 읽기', '숙직 일지 — 병진년 동짓달\n\n· 인정 종이 울리면 궐문을 닫는다. 파루 종이 울리기 전엔 누구도 드나들지 못한다.\n· 대서고 열쇠는 늘 먹 곁에 둔다. (윤 검서)\n· 사흘 전부터 윤 검서관이 보이지 않는다. 서고에 불이 켜진 채였다.');
  }
  // 돗자리 (바닥에 까는 자리)
  const dotSet = tiledSet('dotjari.jpg', flat('#b89a5e'), { roughness: 0.95, bump: 0.8 });
  function dotMat(x, z, w, d, rot = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), dotSet(w / 1.1, d / 1.1));
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.003, z); m.receiveShadow = true; m.raycast = () => {}; scene.add(m);
    return m;
  }
  dotMat(1.6, 8.0, 2.0, 1.3);
  // 서안 뒤 산수 병풍 (동쪽 벽)
  foldScreen('folding-screen.webp', 2.72, 8.0, '-x', 3.1, 1.48);
  ctx.collider(2.55, M.ante.x1, 6.4, 9.6);
  // 호패 걸이 (서쪽 벽)
  function hopae(x, z, lines, name) {
    // 사진 호패 (나무 패 + 붉은 술). 사진을 뒤집어 패는 위, 술은 아래로 늘어지게 걸어요
    const g = new THREE.Group(); place(g, x, 1.45, z, '+x');
    const w = 200, h = 1030, PW = 0.12, PH = PW * h / w, TAB = 0.624;   // TAB: 패가 차지하는 위쪽 비율
    const tex = canvasTexture(w, h, () => {}); owned.push(tex);
    const draw = (img) => {
      const gg = tex.image.getContext('2d');
      gg.clearRect(0, 0, w, h);
      if (img) { gg.save(); gg.translate(0, h); gg.scale(1, -1); gg.drawImage(img, 0, 0, w, h); gg.restore(); }
      else {
        const gr = gg.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#8a6038'); gr.addColorStop(0.5, '#b08452'); gr.addColorStop(1, '#7a5230'); gg.fillStyle = gr; gg.fillRect(6, 0, w - 12, h * TAB);
        gg.fillStyle = '#9a1f18'; gg.fillRect(w * 0.4, h * TAB, w * 0.2, h * (1 - TAB));
      }
      gg.fillStyle = 'rgba(40,24,12,0.9)'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.font = 'bold 50px ' + SERIF;
      lines.forEach((l, i) => gg.fillText(l, w / 2, 110 + i * 118, w - 30));
      tex.needsUpdate = true;
    };
    draw(null); withImage('hopae.webp', draw);
    const t2 = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.7 }));
    t2.position.y = -(0.5 - TAB / 2) * PH; g.add(t2);   // 패 가운데가 g 의 원점
    // 패를 건 놋쇠 못
    cylinder(g, 0.008, 0.008, 0.03, bronze, 0, TAB * PH / 2 - 0.025, 0.005, 8).rotation.x = Math.PI / 2;
    hitBox(g, 0.16, 0.42, 0.06); g.name = name;
    return g;
  }
  B.readable(hopae(M.ante.x0 + WT / 2 + 0.01, 7.5, ['尹道謙', '윤도겸', '乙酉生', '檢書官'], 'hopae1'), '호패 보기', '호패\n\n尹道謙 윤도겸\n乙酉生 을유생\n檢書官 검서관');
  B.readable(hopae(M.ante.x0 + WT / 2 + 0.01, 8.3, ['朴宗厚', '박종후', '甲子生', '寫字官'], 'hopae2'), '호패 보기', '호패\n\n朴宗厚 박종후\n甲子生 갑자생\n寫字官 사자관');
  // 문 밑으로 밀어 넣은 편지 (인장 넷이 찍혀 있어요: 위에서부터 팔각 · 원 · 네모 · 타원)
  {
    const p = scroll(0.42, 0.56, (g, W, Hh) => {
      g.fillStyle = '#1c1612'; g.font = 'bold 40px ' + SERIF; g.fillText('뒤를 이을 검서관에게', 40, 72);
      inkLines(g, ['백성의 글을 「민원록」으로', '묶어 금서고에 숨겼네.', '파루 전에 상께 전해 주게.', '길은 비망록에 적었네.', '비망록은 내가 난 해의', '서가, 내 띠의 칸에 있네.', '— 도겸'], 40, 140, 34, 52, '#1c1612', W - 220);
      // 인장 넷 (붉은 인주)
      const sx = W - 120;
      g.fillStyle = 'rgba(178,30,22,0.85)'; g.strokeStyle = 'rgba(178,30,22,0.9)'; g.lineWidth = 5;
      const oct = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); };
      oct(sx, 150, 46); g.fill();
      g.beginPath(); g.arc(sx, 270, 44, 0, Math.PI * 2); g.fill();
      g.fillRect(sx - 42, 350, 84, 84);
      g.beginPath(); g.ellipse(sx, 520, 34, 54, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,230,210,0.85)'; g.font = 'bold 30px ' + SERIF; g.textAlign = 'center';
      ['道', '謙', '尹', '印'].forEach((c, i) => g.fillText(c, sx, [162, 281, 403, 532][i]));
      g.textAlign = 'left';
    }, { rods: false, px: 700 });
    p.rotation.x = -Math.PI / 2; p.rotation.z = 0.35; p.position.set(0.7, 0.004, 6.75); p.name = 'letter'; scene.add(p);
    hitBox(p, 0.46, 0.6, 0.06);
    B.readable(p, '편지 읽기', '뒤를 이을 검서관에게\n\n대신들이 불살라 없애려던 백성의 글들을 내가 베껴 「민원록」으로 묶어 금서고에 숨겼네.\n파루 종이 울리기 전에 그 책을 찾아 상께 전해 주게.\n길은 내 비망록에 적어 두었네. 비망록은 내가 난 해의 서가, 내 띠의 칸에 있네.\n— 도겸\n\n(편지 끝에 붉은 인장 넷이 위에서부터 차례로 찍혀 있어요.)');
  }
  const anteDoor = hdoor({ axis: 'x', at: 0, fixed: M.stacks.z1, w: 1.2, opensTo: '-z', front: gateMat, lock: { key: 'fishkey', lockedText: '물고기 모양 자물쇠가 채워져 있어요.' }, prompt: '대서고 문 열기', name: 'anteDoor', onOpen: () => { s.anteOpen = true; } });

  // ═════════ ② 대서고 ═════════
  candleStand(-3.6, 3.0); candleStand(3.6, -2.0);
  const SHELF_Z = [-3.2, -1.8, -0.4, 1.0, 2.4];
  const shelfMat = frontMat('shelf.jpg', { fallback: '#3b2a1e', roughness: 0.82, bump: 1.0 });
  const PXM = 512 / 1.3;
  const slotPos = (b) => ({ lx: -0.45 + (b % 4) * 0.3, y: 1.95 - Math.floor(b / 4) * 0.6 });
  const shelfFront = [];   // 발자국이 멈출 자리
  let memoCase = null;
  for (let i = 0; i < 10; i++) {
    const west = i < 5, z = SHELF_Z[i % 5];
    const x = west ? M.stacks.x0 + WT / 2 + 0.27 : M.stacks.x1 - WT / 2 - 0.27;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = west ? Math.PI / 2 : -Math.PI / 2; scene.add(g);
    photoBox(g, 1.3, 2.6, 0.5, shelfMat, woodDark, 0, 1.3, 0);
    shelfFront.push({ x: west ? x + 0.85 : x - 0.85, z });
    if (west) ctx.collider(M.stacks.x0, x + 0.26, z - 0.66, z + 0.66); else ctx.collider(x - 0.26, M.stacks.x1, z - 0.66, z + 0.66);
    // 겉면: 천간 현판 + 띠 이름표 열둘
    const tex = canvasTexture(512, 1024, (gg, w, h) => {
      gg.clearRect(0, 0, w, h);
      gg.fillStyle = '#1e140d'; gg.fillRect(126, 4, 260, 104); gg.strokeStyle = '#8a6a32'; gg.lineWidth = 6; gg.strokeRect(130, 8, 252, 96);
      gg.fillStyle = '#e0bb62'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.font = 'bold 72px ' + SERIF; gg.fillText(STEMS[i][0], 220, 58); gg.font = 'bold 40px ' + SERIF; gg.fillText(STEMS[i][1], 318, 60);
      BRANCH.forEach(([hz, , an], b) => {
        const { lx, y } = slotPos(b), cx = (lx + 0.65) * PXM, cy = (2.6 - y + 0.15) * PXM;
        gg.fillStyle = '#e8dcbc'; gg.fillRect(cx - 40, cy - 22, 80, 46); gg.strokeStyle = '#5a4630'; gg.lineWidth = 2; gg.strokeRect(cx - 40, cy - 22, 80, 46);
        gg.fillStyle = '#2a1c12'; gg.font = 'bold 26px ' + SERIF; gg.fillText(hz, cx - 18, cy + 2); gg.font = '20px ' + SERIF; gg.fillText(an, cx + 16, cy + 2, 44);
      });
    });
    owned.push(tex);
    const ov = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.6), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, roughness: 0.85, depthWrite: false }));
    ov.position.set(0, 1.3, 0.254); g.add(ov);
    for (let b = 0; b < 12; b++) {
      const { lx, y } = slotPos(b);
      const hb = hitBox(g, 0.27, 0.42, 0.14, lx, y, 0.22); hb.name = `case-${i}-${b}`;
      if (i === 1 && b === 9) {
        memoCase = new THREE.Group(); memoCase.position.set(lx, y - 0.05, 0.18); memoCase.visible = false; g.add(memoCase);
        box(memoCase, 0.24, 0.3, 0.3, clothSet(0.5, 0.5), 0, 0, 0);
        const cover = photoBox(memoCase, 0.2, 0.26, 0.02, frontMat('book-cover.jpg', { fallback: '#a08a5a' }), woodDark, 0, 0, 0.16, false);
        cover.name = 'memoBook';
        hitBox(memoCase, 0.28, 0.34, 0.34); memoCase.name = 'memoCase';
        B.readable(memoCase, '비망록 읽기', MEMO);
        ctx.interact(hb, { prompt: () => s.memo ? null : '책갑 꺼내기', use: () => { s.memo = true; hb.visible = false; memoCase.visible = true; sfx.wood(); let t = 0; ctx.anim((dt) => { t += dt; memoCase.position.z = 0.18 + Math.min(1, t / 0.6) * 0.22; return t > 0.6; }); ctx.inv.add({ id: 'brasskey', name: '놋쇠 열쇠', icon: '🗝️' }); ctx.ui.note(MEMO + '\n\n(책갑 바닥에 놋쇠 열쇠가 하나 들어 있었어요. 챙겼어요.)'); } });
      } else if (i === 0 && b === 0) {
        ctx.interact(hb, { prompt: () => '책갑 꺼내기', use: () => { sfx.wood(); ctx.ui.note('사자관 박종후의 글씨 연습장이에요.\n같은 글자를 수백 번 써 놓았어요.\n\n忍 忍 忍 忍 忍 … (참을 인)\n\n윤 검서관의 물건은 없어요.'); } });
      } else {
        ctx.interact(hb, { prompt: () => '책갑 꺼내기', use: () => { sfx.wood(); ctx.ui.toast(['빛바랜 옛 문서뿐이에요.', '좀이 슨 책 몇 권뿐이에요.', '먼지만 수북해요.'][(i + b) % 3]); } });
      }
    }
  }
  // 간지표 (남쪽 벽)
  const GANJI = '천간과 지지\n\n천간(차례): 1 甲 갑 · 2 乙 을 · 3 丙 병 · 4 丁 정 · 5 戊 무 · 6 己 기 · 7 庚 경 · 8 辛 신 · 9 壬 임 · 10 癸 계\n\n지지(띠): 子 자 쥐 · 丑 축 소 · 寅 인 범 · 卯 묘 토끼 · 辰 진 용 · 巳 사 뱀 · 午 오 말 · 未 미 양 · 申 신 원숭이 · 酉 유 닭 · 戌 술 개 · 亥 해 돼지\n\n해의 이름 = 천간 + 지지. 예) 갑자(甲子)년에 난 사람은 쥐띠.';
  {
    const p = scroll(1.5, 1.05, (g, W) => {
      g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.font = 'bold 54px ' + SERIF; g.fillText('천간 · 지지', W / 2, 74);
      g.font = '26px ' + SERIF; g.fillText('해의 이름 = 천간 + 지지   (예: 甲子 갑자년 → 쥐띠)', W / 2, 118);
      STEMS.forEach(([hz, hg], i) => { const x = 70 + i * 76; g.font = '24px ' + SERIF; g.fillText(String(i + 1), x, 170); g.font = 'bold 46px ' + SERIF; g.fillText(hz, x, 222); g.font = '24px ' + SERIF; g.fillText(hg, x, 256); });
      g.strokeStyle = 'rgba(40,28,18,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 284); g.lineTo(W - 40, 284); g.stroke();
      BRANCH.forEach(([hz, hg, an], i) => { const x = 66 + (i % 6) * 154, y = 350 + Math.floor(i / 6) * 150; g.font = 'bold 50px ' + SERIF; g.fillText(hz, x, y); g.font = '24px ' + SERIF; g.fillText(hg + ' · ' + an, x, y + 40); });
      g.textAlign = 'left';
    }, { px: 960 });
    place(p, -4.4, 1.7, M.stacks.z1 - WT / 2 - 0.02, '-z'); p.name = 'ganji';
    B.readable(p, '간지표 보기', GANJI);
  }
  // 청사초롱 둘 (천장에 매달린 등)
  let chorong = null;
  {
    // 사진 초롱 (늘 나를 봐요). 끈은 천장에서 내려와요
    const lh = 1.1, lw = lh * 165 / 768;
    const lmat = cutMat('chorong.webp', { roughness: 0.8, emissive: '#ffffff' }); lmat.emissiveIntensity = 0.5;
    const cordMat = mat('#7a1e18', { roughness: 0.9 });
    chorong = (x, z, ceil, top, power = 1.6, dist = 6.5) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      const cord = cylinder(g, 0.004, 0.004, ceil - top, cordMat, 0, (ceil + top) / 2, 0, 4); cord.castShadow = false;
      const f = new THREE.Group(); f.position.y = top - lh / 2; g.add(f); faceCam.push(f);
      f.add(new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), lmat));
      const L = new THREE.PointLight(0xffa860, power, dist, 2); L.position.y = top - lh * 0.4; g.add(L);
      candles.push({ g, L, fl: { scale: { set() {} } }, base: power, ph: rnd() * 10, on: false });
      return g;
    };
    chorong(-2.6, 2.2, H, H - 0.45); chorong(2.6, -1.4, H, H - 0.45);
  }
  // 가운데 큰 서안 (장식)
  {
    const g = lowDesk(0, 0.8, 0, 1.6, 0.7); ctx.collider(-0.85, 0.85, 0.42, 1.18);
    stand('book-stack.webp', 0.34, 0.3, -0.48, 0.39, -0.05, { parent: g });
    stand('book-stack.webp', 0.26, 0.23, 0.52, 0.39, 0.08, { parent: g, face: '-z' });
    dotMat(0, 0.8, 2.4, 1.5);
  }
  // 두루마리 칸 (북쪽 벽 양옆) · 문갑 (남쪽 벽)
  const rackMat = frontMat('scroll-rack.jpg', { fallback: '#3b2a1e', roughness: 0.85, bump: 1.0 });
  const mungapMat = frontMat('mungap.jpg', { fallback: '#3b2418', roughness: 0.5, bump: 0.6 });
  [-3.4, 3.4].forEach((x) => {
    photoBox(scene, 1.8, 1.2, 0.4, rackMat, woodDark, x, 0.6, M.stacks.z0 + WT / 2 + 0.21);
    ctx.collider(x - 0.92, x + 0.92, M.stacks.z0, M.stacks.z0 + 0.45);
  });
  {
    const g = new THREE.Group(); place(g, 4.2, 0, M.stacks.z1 - WT / 2 - 0.21, '-z');
    photoBox(g, 1.4, 0.7, 0.4, mungapMat, woodDark, 0, 0.35, 0);
    stand('book-stack.webp', 0.4, 0.35, -0.3, 0.7, 0, { parent: g });
    ctx.collider(3.45, 4.95, M.stacks.z1 - 0.45, M.stacks.z1);
  }
  // 발자국: 문 → 丙 → 辛 → 甲 → 壬 → 서안실 문 (서가 앞에서는 두 발을 모으고 섰어요)
  {
    const ftex = canvasTexture(64, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(205,195,172,0.55)';
      g.beginPath(); g.ellipse(w / 2, 40, 19, 30, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(w / 2, 98, 15, 20, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(225,215,195,${rnd() * 0.35})`; g.fillRect(w / 2 - 22 + rnd() * 44, 8 + rnd() * 112, 2, 2); }
    });
    owned.push(ftex);
    // 사진 발자국 (눈 묻은 신 자국). 못 불러오면 위의 그린 발자국을 써요
    const fm = new THREE.MeshBasicMaterial({ map: ftex, color: '#ffffff', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const FOOT = { 1: [0.018, 0.387, 0.273, 1.0], [-1]: [0.589, 0.975, 0.016, 0.727] };
    const footGeo = (sd, photo) => { const geo = new THREE.PlaneGeometry(0.1, 0.27); if (photo) { const [u0, u1, v0, v1] = FOOT[sd], uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); } return geo; };
    const steps = [];
    const stopAt = (k) => ({ x: shelfFront[k].x, z: shelfFront[k].z, face: k < 5 ? Math.PI / 2 : -Math.PI / 2 });
    const route = [{ x: 0.1, z: 5.6 }, stopAt(2), stopAt(7), stopAt(0), stopAt(8), { x: 6.3, z: 4.6 }];
    for (let r = 0; r < route.length - 1; r++) {
      const a = route[r], b = route[r + 1], len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(len / 0.36);
      const dir = Math.atan2(b.x - a.x, b.z - a.z);
      for (let k = 1; k < n; k++) {
        const t = k / n, side = k % 2 ? 1 : -1;
        steps.push({ x: a.x + (b.x - a.x) * t + Math.cos(dir) * 0.09 * side, z: a.z + (b.z - a.z) * t - Math.sin(dir) * 0.09 * side, rot: dir, side });
      }
      if (b.face !== undefined) {   // 서가 앞에 두 발 모으기
        const f = b.face === Math.PI / 2 ? -Math.PI / 2 : Math.PI / 2;   // 서가 쪽을 보고 서요
        [-1, 1].forEach((sd) => steps.push({ x: b.x + Math.cos(f) * 0.1 * sd, z: b.z - Math.sin(f) * 0.1 * sd, rot: f, side: sd }));
      }
    }
    // 왼발 · 오른발 따로 (사진 한 장에 두 발이 있어요)
    const o = new THREE.Object3D();
    const feet = [1, -1].map((sd) => {
      const list = steps.filter((st) => st.side === sd);
      const im = new THREE.InstancedMesh(footGeo(sd, false), fm, list.length);
      list.forEach((st, i) => { o.position.set(st.x, 0.004, st.z); o.rotation.set(-Math.PI / 2, 0, st.rot + Math.PI); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.raycast = () => {}; im.renderOrder = 1; scene.add(im);
      return { im, sd };
    });
    loadTex('footprint.webp', (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; owned.push(t);
      feet.forEach(({ im, sd }) => { im.geometry.dispose(); im.geometry = footGeo(sd, true); });
      fm.map = t; fm.color.set('#d9d0bd'); fm.opacity = 0.7; fm.needsUpdate = true;
    });
  }
  place(plaque('天文房', 0.9, 0.34, '천문방'), M.stacks.x0 + WT / 2 + 0.03, 2.62, 4.6, '+x');
  place(plaque('書案室', 0.9, 0.34, '서안실'), M.stacks.x1 - WT / 2 - 0.03, 2.62, 4.6, '-x');
  place(plaque('안 뜰', 0.9, 0.34), 0, 2.62, M.stacks.z0 + WT / 2 + 0.03, '+z');
  const astroDoor = hdoor({ axis: 'z', at: 4.6, fixed: M.stacks.x0, opensTo: '-x', lock: { key: 'brasskey', lockedText: '놋쇠 자물쇠가 걸려 있어요.' }, prompt: '천문방 문 열기', name: 'astroDoor' });
  const studyDoor = hdoor({ axis: 'z', at: 4.6, fixed: M.stacks.x1, opensTo: '+x', lock: { code: [CODE.study], title: '서안실 문 — 숫자 자물쇠' }, prompt: '서안실 문 열기', name: 'studyDoor' });
  const yardDoor = hdoor({ axis: 'x', at: 0, fixed: M.stacks.z0, w: 1.2, opensTo: '-z', lock: { key: 'yardkey', lockedText: '안뜰로 나가는 문이 잠겨 있어요.' }, prompt: '안뜰 문 열기', name: 'yardDoor' });

  // ═════════ ③~⑤ 천문방 ═════════
  candleStand(-7.8, 5.3);
  // 물시계 (서쪽 벽) + 경점판 + 물꼭지
  const DIAL = { x: -11.15, y: 1.05, z: 3.4 };
  {
    const wc = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.7), cutMat('water-clock.webp', { metalness: 0.3, roughness: 0.5 }));
    place(wc, M.astro.x0 + WT / 2 + 0.35, 0.85, 1.9, '+x');
    box(scene, 0.6, 0.05, 1.1, woodDark, M.astro.x0 + 0.4, 0.02, 1.9, false);
    ctx.collider(M.astro.x0, M.astro.x0 + 0.75, 1.3, 2.5);
  }
  const dialTex = canvasTexture(512, 512, () => {}); owned.push(dialTex);
  const drawDial = () => {
    const c = dialTex.image, g = c.getContext('2d'), W = c.width, r = W / 2;
    g.fillStyle = '#2a1c12'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#d9c9a2'; g.beginPath(); g.arc(r, r, r - 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#4a3420'; g.lineWidth = 3; g.textAlign = 'center'; g.textBaseline = 'middle';
    BRANCH.forEach(([, , an], i) => {
      const a = i / 12 * Math.PI * 2;
      g.beginPath(); g.moveTo(r + Math.sin(a + Math.PI / 12) * 60, r - Math.cos(a + Math.PI / 12) * 60); g.lineTo(r + Math.sin(a + Math.PI / 12) * (r - 12), r - Math.cos(a + Math.PI / 12) * (r - 12)); g.stroke();
      g.fillStyle = '#2a1c12'; g.font = 'bold 34px ' + SERIF; g.fillText(an, r + Math.sin(a) * (r - 64), r - Math.cos(a) * (r - 64));
    });
    // 바늘
    const a = s.dial / 12 * Math.PI * 2;
    g.strokeStyle = '#8a1e14'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(r, r); g.lineTo(r + Math.sin(a) * (r - 120), r - Math.cos(a) * (r - 120)); g.stroke();
    g.fillStyle = '#8a6a32'; g.beginPath(); g.arc(r, r, 22, 0, Math.PI * 2); g.fill();
    dialTex.needsUpdate = true;
  };
  drawDial(); onFonts(drawDial);
  {
    const g = new THREE.Group(); place(g, DIAL.x, 0, DIAL.z, '+x');
    box(g, 0.08, 1.4, 0.08, woodDark, 0, 0.7, 0);
    box(g, 0.66, 0.66, 0.06, woodDark, 0, 1.15, 0.02);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.7 })); face.position.set(0, 1.15, 0.054); g.add(face);
    hitBox(g, 0.6, 0.6, 0.12, 0, 1.15, 0.05).name = 'dial';
    const tg = scroll(0.5, 0.12, (gg, W) => { gg.fillStyle = '#1c1612'; gg.textAlign = 'center'; gg.font = 'bold 60px ' + SERIF; gg.fillText('경점판 更點板', W / 2, 95); }, { rods: false, px: 500 }); tg.position.set(0, 1.56, 0.05); g.add(tg);
    ctx.interact(g.children.find((c) => c.name === 'dial'), { prompt: () => s.bead ? null : '바늘 돌리기', use: () => { s.dial = (s.dial + 1) % 12; drawDial(); sfx.tick(); } });
    // 물꼭지 (놋쇠 손잡이)
    const tap = new THREE.Group(); tap.position.set(0.42, 1.0, 0.06); g.add(tap);
    cylinder(tap, 0.03, 0.03, 0.12, bronze, 0, 0, 0.04, 12).rotation.x = Math.PI / 2;
    const handle = box(tap, 0.16, 0.025, 0.025, bronze, 0.05, 0, 0.1);
    hitBox(tap, 0.2, 0.14, 0.18, 0.04, 0, 0.06).name = 'tap';
    // 구슬 받침 + 구슬
    box(g, 0.24, 0.04, 0.16, bronze, 0.42, 0.62, 0.08);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), bronze); bead.position.set(0.42, 0.68, 0.08); bead.visible = false; bead.name = 'bead'; g.add(bead);
    hitBox(bead, 0.1, 0.1, 0.1);
    B.item(bead, { id: 'bead', name: '청동 구슬', icon: '🔮', onTake: () => { s.bead = true; } });
    ctx.interact(tap, {
      prompt: () => s.bead || bead.visible ? null : s.flowCool > 0 ? null : '물꼭지 틀기',
      use: () => {
        s.flowCool = 14; sfx.water(2.4);
        let t = 0; ctx.anim((dt) => { t += dt; handle.rotation.y = Math.sin(Math.min(1, t / 0.4) * Math.PI / 2) * 1.2 * (t < 2.4 ? 1 : Math.max(0, 1 - (t - 2.4) * 3)); return t > 2.8; });
        later(2500, () => {
          if (s.dial === CODE.dial) { bead.visible = true; sfx.bead(); ctx.ui.toast('물이 차오르자 「또르르」, 청동 구슬 하나가 굴러 나왔어요.'); }
          else { sfx.thud(); ctx.ui.toast('물이 잠깐 흐르다 멈췄어요. 아무것도 나오지 않아요. 물이 다시 차려면 시간이 걸려요.'); }
        });
      },
    });
    ctx.collider(DIAL.x - 0.12, DIAL.x + 0.2, DIAL.z - 0.4, DIAL.z + 0.6);
  }
  // 시진표 · 팔괘도 (남쪽 벽) · 거북 그림 (서쪽 벽)
  const SIJIN = '밤의 다섯 경(更)\n\n초경 — 술(戌)\n이경 — 해(亥) · 인정: 종 스물여덟 번, 성문을 닫는다\n삼경 — 자(子)\n사경 — 축(丑)\n오경 — 인(寅) · 파루: 종 서른세 번, 성문을 연다';
  {
    const p = scroll(0.9, 1.15, (g, W) => {
      g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.font = 'bold 56px ' + SERIF; g.fillText('밤의 다섯 경', W / 2, 90);
      g.textAlign = 'left';
      inkLines(g, ['초경  戌 술', '이경  亥 해  — 인정', '        종 28번, 문을 닫음', '삼경  子 자', '사경  丑 축', '오경  寅 인  — 파루', '        종 33번, 문을 엶'], 70, 200, 42, 86);
    }, { px: 800 });
    place(p, -10.8, 1.65, M.astro.z1 - WT / 2 - 0.02, '-z'); p.name = 'sijin';
    B.readable(p, '시진표 보기', SIJIN);
  }
  const PALGWAE = '팔괘도\n\n☰ 건 — 하늘\n☱ 태 — 못\n☲ 리 — 불\n☳ 진 — 우레\n☴ 손 — 바람\n☵ 감 — 물\n☶ 간 — 산\n☷ 곤 — 땅';
  {
    const p = scroll(1.0, 1.15, (g, W) => {
      g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.font = 'bold 56px ' + SERIF; g.fillText('팔괘도 八卦圖', W / 2, 86);
      Object.values(TRI).forEach(([sym, nm, na], i) => { const x = 170 + (i % 2) * 400, y = 200 + Math.floor(i / 2) * 200; g.font = '96px "Segoe UI Symbol", ' + SERIF; g.fillText(sym, x - 40, y + 40); g.font = 'bold 44px ' + SERIF; g.textAlign = 'left'; g.fillText(nm, x + 30, y + 10); g.font = '36px ' + SERIF; g.fillText(na, x + 30, y + 62); g.textAlign = 'center'; });
    }, { px: 900 });
    place(p, -8.55, 1.65, M.astro.z1 - WT / 2 - 0.02, '-z'); p.name = 'palgwae';
    B.readable(p, '팔괘도 보기', PALGWAE);
  }
  {
    let turtleImg = null;
    const draw = (g, W, Hh, img) => {
      if (img) g.drawImage(img, 0, 0, W, Hh);
      // 등껍질 위 3×3 칸 (위 = 머리 쪽)
      const cx = W / 2, cy = Hh * 0.52, cell = W * 0.13;
      g.strokeStyle = 'rgba(30,20,12,0.55)'; g.lineWidth = 3;
      for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(cx - 1.5 * cell, cy - 1.5 * cell + i * cell); g.lineTo(cx + 1.5 * cell, cy - 1.5 * cell + i * cell); g.stroke(); g.beginPath(); g.moveTo(cx - 1.5 * cell + i * cell, cy - 1.5 * cell); g.lineTo(cx - 1.5 * cell + i * cell, cy + 1.5 * cell); g.stroke(); }
      const SHOW = { 0: 4, 1: 9, 4: 5, 5: 7, 7: 1 };
      for (let k = 0; k < 9; k++) {
        const x = cx + ((k % 3) - 1) * cell, y = cy + (Math.floor(k / 3) - 1) * cell;
        if (SHOW[k]) dots(g, x, y, SHOW[k], cell * 0.4);
        else { const gr = g.createRadialGradient(x, y, 2, x, y, cell * 0.48); gr.addColorStop(0, 'rgba(20,14,10,0.78)'); gr.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, cell * 0.48, 0, Math.PI * 2); g.fill(); }
      }
      g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.font = 'bold 40px ' + SERIF; g.fillText('가로 세로 비스듬히', W / 2, Hh - 92); g.fillText('어느 줄로 더해도 열다섯', W / 2, Hh - 42);
      g.textAlign = 'left';
    };
    const p = scroll(1.1, 1.1, (g, W, Hh) => draw(g, W, Hh, turtleImg), { px: 800 });
    withImage('turtle.jpg', (img) => { turtleImg = img; p.userData.redraw(); });
    place(p, M.astro.x0 + WT / 2 + 0.02, 1.62, 4.7, '+x'); p.name = 'turtle';
    B.readable(p, '거북 그림 보기', '거북 그림\n\n등껍질이 아홉 칸으로 나뉘어 있고, 칸마다 점이 찍혀 있어요. 몇 칸은 먹이 번져서 알아볼 수 없어요.\n머리는 위쪽이에요.\n\n옆에 쓰인 글: 「가로 세로 비스듬히, 어느 줄로 더해도 열다섯」');
  }
  // 낙서 점: 홀수는 흰 점, 짝수는 검은 점 (옛 그림처럼 줄로 이어요)
  function dots(g, x, y, n, r) {
    const odd = n % 2 === 1;
    const pts = [];
    if (n === 5) pts.push([0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]);
    else for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; pts.push([Math.cos(a), Math.sin(a)]); }
    g.strokeStyle = 'rgba(30,20,12,0.8)'; g.lineWidth = 2;
    g.beginPath(); pts.forEach(([a, b], i) => { const px = x + a * r * 0.8, py = y + b * r * 0.8; if (i) g.lineTo(px, py); else g.moveTo(px, py); }); if (n > 2 && n !== 5) g.closePath(); g.stroke();
    pts.forEach(([a, b]) => { g.beginPath(); g.arc(x + a * r * 0.8, y + b * r * 0.8, r * 0.17, 0, Math.PI * 2); g.fillStyle = odd ? '#f4efe0' : '#14100c'; g.fill(); g.stroke(); });
  }
  // 사신 병풍 (북쪽 벽): 별로 그린 청룡 · 주작 · 백호 · 현무, 부분마다 이름
  const SASIN = [
    { title: '東 청룡', parts: [['뿔', 3], ['머리', 2], ['몸통', 4], ['꼬리', 5]] },
    { title: '南 주작', parts: [['부리', 2], ['날개', 5], ['꼬리', 3]] },
    { title: '西 백호', parts: [['머리', 3], ['발톱', 6], ['꼬리', 2]] },
    { title: '北 현무', parts: [['머리', 2], ['등껍질', 6], ['꼬리', 4]] },
  ];
  {
    const PW = 1.02, PH = 1.85;
    SASIN.forEach((sp, i) => {
      const tex = canvasTexture(420, 760, () => {}); owned.push(tex);
      const draw = (img) => {
        const g = tex.image.getContext('2d'), W = 420, Hh = 760;
        // 사진: 나무 틀에 끼운 남색 비단 한 폭
        if (img) g.drawImage(img, 0, 0, W, Hh);
        else { g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, W, Hh); g.fillStyle = 'rgba(25,30,60,1)'; g.fillRect(28, 28, W - 56, Hh - 56); }
        g.fillStyle = '#e8d6a0'; g.textAlign = 'center'; g.font = 'bold 46px ' + SERIF; g.fillText(sp.title, W / 2, 96);
        // 부분마다 별 무리 (작은 원 안에 별, 별끼리 선)
        const rr = (k) => { const v = Math.sin((i * 31 + k) * 91.7) * 43758.5453; return v - Math.floor(v); };
        sp.parts.forEach(([nm, n], k) => {
          const cy = 170 + k * (520 / sp.parts.length) + 30, cx = W / 2 + (k % 2 ? 50 : -50);
          const pts = [];
          for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + rr(j) * 0.5, d = 34 + rr(j + 9) * 34; pts.push([cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * 0.8]); }
          g.strokeStyle = 'rgba(230,220,180,0.55)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
          pts.forEach(([x, y]) => { const gr = g.createRadialGradient(x, y, 0, x, y, 13); gr.addColorStop(0, '#fff8e0'); gr.addColorStop(0.4, '#ffe9a8'); gr.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill(); });
          g.fillStyle = '#e8d6a0'; g.font = 'bold 30px ' + SERIF; g.fillText(nm, cx + (k % 2 ? -120 : 120), cy + 10);
        });
        tex.needsUpdate = true;
      };
      draw(null); withImage('screen-panel.jpg', draw);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }));
      const x = -11.45 + i * (PW + 0.02) + PW / 2 - 0.05;
      p.position.set(x, 0.12 + PH / 2, M.astro.z0 + WT / 2 + 0.28 + (i % 2 ? 0.12 : 0)); p.rotation.y = i % 2 ? 0.22 : -0.22; p.castShadow = true;
      scene.add(p); p.name = 'screen-' + i;
      box(scene, PW, 0.04, 0.04, woodDark, x, 0.12 + PH + 0.02, p.position.z, false).rotation.y = p.rotation.y;
      B.readable(p, '병풍 보기', '사신 병풍 — ' + sp.title + '\n\n별자리로 그린 신수예요. 부분마다 이름이 적혀 있고, 별이 무리지어 있어요.');
    });
    ctx.collider(M.astro.x0, M.astro.x1, M.astro.z0, M.astro.z0 + 0.6);
  }
  // 혼천의 (가운데): 구슬을 넣어야 고리가 돌아가요. 손잡이 셋으로 안 · 가운데 · 바깥 고리를 돌려요.
  const RING_C = { x: -9.5, z: 3.0, y: 1.35 };
  {
    const g = new THREE.Group(); g.position.set(RING_C.x, 0, RING_C.z); scene.add(g);
    box(g, 0.9, 0.1, 0.9, woodDark, 0, 0.05, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cylinder(g, 0.05, 0.07, 0.95, woodDark, a * 0.34, 0.55, b * 0.34, 10));
    box(g, 0.8, 0.08, 0.8, woodDark, 0, 1.0, 0);
    cylinder(g, 0.04, 0.04, 0.3, bronze, 0, 1.12, 0, 12);
    const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.016, 8, 64), bronze); meridian.position.y = RING_C.y; g.add(meridian);
    const horizon = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 8, 64), bronze); horizon.position.y = RING_C.y; horizon.rotation.x = Math.PI / 2; g.add(horizon);
    const RR = [0.24, 0.32, 0.4];
    const rings = RR.map((r, i) => {
      const pivot = new THREE.Group(); pivot.position.y = RING_C.y; pivot.rotation.set([0.4, -0.5, 1.1][i], [0, 0.8, 0.3][i], [0.6, 0.2, -0.4][i]); g.add(pivot);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 8, 56), bronze); pivot.add(ring);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mat('#e0c070', { metalness: 0.8, roughness: 0.3 })); knob.position.set(r, 0, 0); ring.add(knob);
      return ring;
    });
    // 가운데 구 (반쪽이 열려요) + 부절 왼쪽
    const globeBot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bronze); globeBot.position.y = RING_C.y; g.add(globeBot);
    const globeTop = new THREE.Group(); globeTop.position.y = RING_C.y; g.add(globeTop);
    globeTop.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), bronze));
    const tallyA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 20, 1, false, 0, Math.PI), jade); tallyA.position.set(0, RING_C.y + 0.01, 0); tallyA.visible = false; tallyA.name = 'tallyA'; g.add(tallyA);
    hitBox(tallyA, 0.16, 0.08, 0.16);
    const gh = hitBox(g, 0.24, 0.24, 0.24, 0, RING_C.y, 0); gh.name = 'globe';
    ctx.interact(gh, {
      prompt: () => s.beadIn ? null : ctx.inv.has('bead') ? '구슬 넣기' : '가운데 구 살펴보기',
      use: () => {
        if (!ctx.inv.has('bead')) return ctx.ui.toast('가운데 구 꼭대기에 구슬 하나 들어갈 만한 구멍이 있어요. 고리들은 꽉 물려서 꿈쩍도 안 해요.');
        ctx.inv.remove('bead'); s.beadIn = true; sfx.bead(); ctx.ui.toast('구슬이 「딸깍」 들어가자, 고리들이 풀려서 돌아가요.');
      },
    });
    B.item(tallyA, { id: 'tallyA', name: '부절 왼쪽', icon: '◐', when: () => s.tallyA, onTake: () => mergeTally() });
    // 손잡이 셋 + 별 수 표시판
    const ringTex = canvasTexture(512, 160, () => {}); owned.push(ringTex);
    const drawRings = () => {
      const c = ringTex.image, gg = c.getContext('2d');
      gg.fillStyle = '#2a1c12'; gg.fillRect(0, 0, c.width, c.height);
      ['안', '가운데', '바깥'].forEach((nm, i) => {
        const x = 90 + i * 166; gg.fillStyle = '#d9b35a'; gg.textAlign = 'center'; gg.font = 'bold 30px ' + SERIF; gg.fillText(nm, x, 44);
        const n = s.rings[i];
        for (let k = 0; k < n; k++) { const px = x - 54 + (k % 5) * 27, py = 88 + Math.floor(k / 5) * 34; gg.beginPath(); gg.arc(px, py, 9, 0, Math.PI * 2); gg.fillStyle = '#fff0c0'; gg.fill(); }
        if (!n) { gg.fillStyle = 'rgba(217,179,90,0.4)'; gg.font = '26px ' + SERIF; gg.fillText('—', x, 96); }
      });
      ringTex.needsUpdate = true;
    };
    drawRings(); onFonts(drawRings);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.6 }));
    panel.position.set(0, 1.08, 0.405); panel.rotation.x = -0.3; g.add(panel);
    [0, 1, 2].forEach((i) => {
      const k = new THREE.Group(); k.position.set(-0.2 + i * 0.2, 0.92, 0.42); g.add(k);
      cylinder(k, 0.03, 0.03, 0.05, bronze, 0, 0, 0, 12).rotation.x = Math.PI / 2;
      box(k, 0.09, 0.018, 0.018, mat('#e0c070', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0.03, false);
      const hb = hitBox(k, 0.12, 0.12, 0.12, 0, 0, 0.02); hb.name = 'ringKnob-' + i;
      ctx.interact(hb, {
        prompt: () => s.tallyA ? null : '고리 돌리기',
        use: () => {
          if (!s.beadIn) { sfx.thud(); return ctx.ui.toast('꽉 물려서 돌아가지 않아요.'); }
          s.rings[i] = (s.rings[i] + 1) % 9; drawRings(); sfx.ring();
          const target = rings[i].rotation.z + Math.PI * 2 / 9;
          ctx.anim(tween(rings[i], 'rotation', 'z', target, 3));
          ctx.anim(tween(k, 'rotation', 'z', k.rotation.z - Math.PI / 4.5, 6));
          if (s.rings.join() === CODE.rings.join()) {
            s.tallyA = true;
            later(700, () => { gh.visible = false; sfx.unlockBig(); ctx.ui.toast('고리 셋이 한 줄로 맞물리자, 가운데 구가 열렸어요.'); tallyA.visible = true; let t = 0; ctx.anim((dt) => { t += dt; globeTop.rotation.x = -Math.min(1.9, t * 2); globeTop.position.z = -Math.min(0.06, t * 0.08); return t > 1; }); });
          }
        },
      });
    });
    ctx.collider(RING_C.x - 0.5, RING_C.x + 0.5, RING_C.z - 0.5, RING_C.z + 0.5);
  }

  {   // 진짜 혼천의 모형 (장식, 사진)
    lowDesk(M.astro.x1 - WT / 2 - 0.32, 1.7, Math.PI / 2, 0.9, 0.5);
    ctx.collider(M.astro.x1 - 0.6, M.astro.x1, 1.2, 2.2);
    const am = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.75), cutMat('armillary.webp', { metalness: 0.4, roughness: 0.45 }));
    place(am, M.astro.x1 - WT / 2 - 0.3, 0.39 + 0.375, 1.7, '-x'); am.name = 'armillaryModel';
    B.look(am, '혼천의 모형 살펴보기', '작은 혼천의 모형이에요. 가운데 큰 혼천의와 달리 고리가 한 덩어리로 굳어 있어요.');
  }

  // ═════════ ⑥~⑧ 서안실 ═════════
  const studyCandle = candleStand(8.0, 1.0, { power: 2.2 });
  studyCandle.g.name = 'studyCandle';
  {
    const hb = hitBox(studyCandle.g, 0.4, 1.4, 0.4, 0, 0.7, 0); hb.name = 'candlePick';
    ctx.interact(hb, { prompt: () => s.candle ? null : '초 집어 들기', use: () => { s.candle = true; studyCandle.on = false; studyCandle.fl.visible = false; studyCandle.full.visible = false; studyCandle.empty.visible = true; studyCandle.base = 0.25; ctx.inv.add({ id: 'candle', name: '불 붙은 초', icon: '🕯️' }); ctx.ui.toast('불 붙은 초를 뽑아 들었어요. 방이 어둑해졌어요.'); } });
    // 서안실 등잔 (초를 뽑아도 아주 어둡진 않게)
    const lamp = new THREE.PointLight(0xffa860, 0.9, 5, 2); lamp.position.set(11.2, 1.2, 5.2); scene.add(lamp);
  }
  // 초상화 (북쪽 벽)
  {
    // 사진이 없으면 비단에 그린 초상(코드 그림), 사진이 오면 바꿔요
    const ptex = canvasTexture(380, 620, (g, w, h) => {
      g.fillStyle = '#b8a47e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(90,70,40,${rnd() * 0.08})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1); }
      // 의자 · 도포 · 얼굴 · 사모
      g.fillStyle = '#3a2a1e'; g.fillRect(w * 0.18, h * 0.42, w * 0.64, h * 0.5);
      g.fillStyle = '#2f4a3a'; g.beginPath(); g.moveTo(w * 0.5, h * 0.3); g.bezierCurveTo(w * 0.12, h * 0.36, w * 0.1, h * 0.7, w * 0.16, h * 0.92); g.lineTo(w * 0.84, h * 0.92); g.bezierCurveTo(w * 0.9, h * 0.7, w * 0.88, h * 0.36, w * 0.5, h * 0.3); g.fill();
      g.fillStyle = '#7a2a20'; g.fillRect(w * 0.36, h * 0.5, w * 0.28, h * 0.08);
      g.fillStyle = '#d8b894'; g.beginPath(); g.ellipse(w * 0.5, h * 0.24, w * 0.11, h * 0.08, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#18120e'; g.fillRect(w * 0.38, h * 0.1, w * 0.24, h * 0.09); g.beginPath(); g.ellipse(w * 0.5, h * 0.1, w * 0.13, h * 0.03, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(w * 0.26, h * 0.15, w * 0.12, h * 0.015); g.fillRect(w * 0.62, h * 0.15, w * 0.12, h * 0.015);
      g.strokeStyle = '#2a1c12'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.45, h * 0.23); g.lineTo(w * 0.48, h * 0.23); g.moveTo(w * 0.52, h * 0.23); g.lineTo(w * 0.55, h * 0.23); g.moveTo(w * 0.47, h * 0.29); g.lineTo(w * 0.53, h * 0.29); g.stroke();
      g.fillStyle = '#1c1612'; g.font = 'bold 26px ' + SERIF; g.textAlign = 'center'; ['檢', '書', '官', '尹', '公', '眞'].forEach((c, i) => g.fillText(c, w * 0.88, 50 + i * 32));
      g.textAlign = 'left';
    }); owned.push(ptex);
    const pm = new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.85 });
    loadTex('portrait.jpg', (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; owned.push(tx); pm.map = tx; pm.needsUpdate = true; });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.55), pm);
    place(p, 9.5, 1.65, M.study.z0 + WT / 2 + 0.02, '+z');
    box(scene, 1.05, 0.04, 0.05, woodDark, 9.5, 2.45, M.study.z0 + WT / 2 + 0.04, false); box(scene, 1.05, 0.04, 0.05, woodDark, 9.5, 0.86, M.study.z0 + WT / 2 + 0.04, false);
    p.name = 'portrait';
    B.look(p, '초상화 보기', '「검서관 윤도겸」 초상이에요. 눈매가 서늘하고, 손에 붓을 쥐고 있어요.');
  }
  // 서안 + 일기
  const DIARY = '병진년 일기 — 윤도겸\n\n이월 초사흘. 마지막 비. 그 뒤로 하늘이 닫혔다.\n오월 열사흘. 석 달 가뭄 끝에 상께서 친히 기우제를 올리셨다.\n오월 열나흘. 기우제 이튿날, 기다리던 첫 비가 내렸다. 측우기를 보러 안뜰에 나갔다.\n유월 초사흘. 큰비. 민원이 끊이지 않는다.\n\n대신들이 오늘도 상소 한 짐을 아궁이에 넣었다. 나라도 베껴 두어야겠다.';
  {
    const g = lowDesk(10.3, 3.2, Math.PI / 2, 1.3, 0.6); ctx.collider(10.0, 10.6, 2.55, 3.85);
    stand('book-stack.webp', 0.3, 0.26, -0.42, 0.39, -0.05, { parent: g });
    dotMat(10.0, 3.2, 1.6, 2.0);
    const d = scroll(0.36, 0.26, (gg, W) => { gg.fillStyle = '#1c1612'; gg.font = 'bold 44px ' + SERIF; gg.fillText('일기', 40, 70); inkLines(gg, ['오월 열사흘 기우제', '오월 열나흘 첫 비', '측우기를 보러…'], 40, 140, 38, 56); }, { rods: false, px: 600 });
    d.rotation.x = -Math.PI / 2; d.rotation.z = -0.2; d.position.set(0.1, 0.395, 0); g.add(d); d.name = 'diary';
    B.readable(d, '일기 읽기', DIARY);
  }
  // 반닫이 + 인장함 (동쪽 벽): 인장 넷을 차례로 눌러요
  const RAIN = '측우 기록부 — 병진년\n\n이월 초사흘   一寸 一分\n오월 열나흘   二寸 七分\n오월 스무날   一寸 八分\n유월 초사흘   四寸\n칠월 보름     三寸 五分\n\n(맨 끝에 작은 글씨: 측우대 서랍은 가뭄 끝 첫 비의 寸·分으로 연다)';
  let sealLid = null;
  {
    const g = new THREE.Group(); place(g, M.study.x1 - WT / 2 - 0.32, 0, 2.2, '-x');
    photoBox(g, 1.3, 0.72, 0.6, frontMat('chest.jpg', { fallback: '#4a2e1e', roughness: 0.6 }), woodDark, 0, 0.36, 0);
    ctx.collider(M.study.x1 - 0.65, M.study.x1, 1.55, 2.85);
    const sb = new THREE.Group(); sb.position.set(0, 0.72, 0.02); g.add(sb);
    photoBox(sb, 0.5, 0.26, 0.36, frontMat('seal-box.jpg', { fallback: '#1a1210', roughness: 0.3, metalness: 0.1 }), lacquerRed, 0, 0.13, 0);
    sealLid = new THREE.Group(); sealLid.position.set(0, 0.26, -0.18); sb.add(sealLid);
    box(sealLid, 0.52, 0.05, 0.38, mat('#1a1210', { roughness: 0.3 }), 0, 0.025, 0.18);
    // 인장 넷 (뚜껑 위)
    const SHAPES = [['circle', (k) => cylinder(k, 0.03, 0.03, 0.06, lacquerRed, 0, 0.03, 0, 20)], ['square', (k) => box(k, 0.055, 0.06, 0.055, lacquerRed, 0, 0.03, 0)], ['oval', (k) => { const c = cylinder(k, 0.03, 0.03, 0.06, lacquerRed, 0, 0.03, 0, 20); c.scale.set(0.65, 1, 1.25); return c; }], ['oct', (k) => cylinder(k, 0.034, 0.034, 0.06, lacquerRed, 0, 0.03, 0, 8)]];
    const buttons = SHAPES.map(([id, make], i) => {
      const k = new THREE.Group(); k.position.set(-0.18 + i * 0.12, 0.05, 0.18); sealLid.add(k); make(k);
      cylinder(k, 0.012, 0.012, 0.05, mat('#e0c070', { metalness: 0.8, roughness: 0.3 }), 0, 0.085, 0, 8);
      const hb = hitBox(k, 0.1, 0.14, 0.1, 0, 0.05, 0); hb.name = 'seal-' + id;
      return { obj: hb, id, label: '인장 누르기', sound: 'click', onPress: () => { let t = 0; ctx.anim((dt) => { t += dt; k.position.y = 0.05 - Math.sin(Math.min(1, t / 0.25) * Math.PI) * 0.02; return t > 0.25; }); } };
    });
    // 안: 안뜰 열쇠 + 측우 기록부
    const yk = keyMesh('#8a8f96', 1.2); yk.position.set(-0.1, 0.275, 0.02); yk.name = 'yardkey'; sb.add(yk); hitBox(yk, 0.18, 0.06, 0.1, 0.07, 0, 0);
    B.item(yk, { id: 'yardkey', name: '안뜰 열쇠', icon: '🔑', when: () => s.seals });
    const rec = scroll(0.2, 0.26, (gg, W) => { gg.fillStyle = '#1c1612'; gg.font = 'bold 40px ' + SERIF; gg.fillText('측우 기록부', 30, 66); inkLines(gg, ['이월 초사흘 一寸一分', '오월 열나흘 二寸七分', '오월 스무날 一寸八分', '유월 초사흘 四寸', '칠월 보름 三寸五分'], 30, 130, 30, 52); }, { rods: false, px: 500 });
    rec.rotation.x = -Math.PI / 2; rec.position.set(0.12, 0.264, 0.0); sb.add(rec); rec.name = 'rainRecord';
    B.readable(rec, '측우 기록부 읽기', RAIN);
    rec.visible = false; yk.visible = false;
    B.sequence({ buttons, answer: CODE.seals, prompt: '인장 누르기', onSolve: () => { s.seals = true; sfx.unlockBig(); yk.visible = true; rec.visible = true; buttons.forEach((b) => { b.obj.visible = false; }); ctx.anim(tween(sealLid, 'rotation', 'x', -1.8, 2)); ctx.ui.toast('「딸깍」 인장함 뚜껑이 열렸어요.'); } });
  }
  // 서쪽 벽 병풍 (문 옆) · 동쪽 벽 글씨 족자
  foldScreen('folding-screen.webp', M.study.x0 + WT / 2 + 0.16, 2.0, '+x', 2.6, 1.24, 6);
  ctx.collider(M.study.x0, M.study.x0 + 0.32, 0.7, 3.3);
  {
    const p = scroll(0.5, 1.3, (g, W, Hh) => {
      g.fillStyle = '#1c1612'; g.textAlign = 'center'; g.font = 'bold 92px ' + SERIF;
      ['學', '而', '時', '習', '之'].forEach((c, i) => g.fillText(c, W / 2, 190 + i * 140));
      g.fillStyle = 'rgba(178,30,22,0.85)'; g.fillRect(W / 2 + 40, Hh - 210, 46, 46);
    }, { px: 500 });
    place(p, M.study.x1 - WT / 2 - 0.02, 1.75, 4.4, '-x');
    B.look(p, '족자 보기', '「學而時習之」 — 배우고 때때로 익힌다. 윤도겸이 쓴 글씨예요.');
  }
  // 문갑 (북쪽 벽 동쪽 끝)
  {
    const g = new THREE.Group(); place(g, 11.0, 0, M.study.z0 + WT / 2 + 0.2, '+z');
    photoBox(g, 1.0, 0.5, 0.36, mungapMat, woodDark, 0, 0.25, 0);
    stand('book-stack.webp', 0.3, 0.26, 0.2, 0.5, 0, { parent: g });
    ctx.collider(10.5, 11.5, M.study.z0, M.study.z0 + 0.42);
  }
  // 장식 서가 (남쪽 벽)
  photoBox(scene, 1.3, 2.4, 0.45, shelfMat, woodDark, 10.4, 1.2, M.study.z1 - WT / 2 - 0.23).rotation.y = Math.PI;
  ctx.collider(9.7, 11.1, M.study.z1 - 0.5, M.study.z1);

  // ═════════ ⑨~⑪ 안뜰 ═════════
  // 측우기 (서쪽): 화강암 받침 + 청동 통, 받침 서랍은 숫자 자물쇠
  const GAUGE = { x: -4.4, z: -7.0 };
  {
    // 사진 한 장(측우기 정면)을 잘라 붙여요: 아래 받침돌 네 면 · 위 청동 통 둘레
    const g = new THREE.Group(); g.position.set(GAUGE.x, 0, GAUGE.z); scene.add(g);
    const gmat = frontMat('rain-gauge.webp', { fallback: '#77756e', roughness: 0.85, bump: 1.0 });
    const BU = [0.06, 0.94], BV = [0, 0.45];   // 받침돌 (아래가 0)
    const base = uvCrop(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.7, 0.56), [gmat, gmat, granite, granite, gmat, gmat]), BU[0], BU[1], BV[0], BV[1]);
    base.position.y = 0.35; base.castShadow = true; base.receiveShadow = true; g.add(base);
    box(g, 0.62, 0.05, 0.62, granite, 0, 0.725, 0);
    const bmat = frontMat('rain-gauge.webp', { fallback: '#6b5230', roughness: 0.45, metalness: 0.55, bump: 0.8 }); bmat.side = THREE.DoubleSide;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 32, 1, true), bmat);
    {   // 정면 사진을 둘레에 감아요: 앞은 사진 가운데, 옆은 사진 끝, 뒤는 거울처럼 되풀이
      const uv = cyl.geometry.attributes.uv, U0 = 0.21, U1 = 0.8, V0 = 0.535, V1 = 0.995;
      for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), tri = u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4; uv.setXY(i, U0 + (U1 - U0) * (0.5 + 0.5 * tri), V0 + uv.getY(i) * (V1 - V0)); }
      uv.needsUpdate = true;
    }
    cyl.position.y = 1.0; cyl.castShadow = true; g.add(cyl);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.155, 24), mat('#1a2630', { roughness: 0.05, metalness: 0.3 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.86; g.add(water);
    const drawer = new THREE.Group(); drawer.position.set(0, 0.34, 0.28); g.add(drawer);
    // 서랍 앞판: 받침돌 사진의 같은 자리를 잘라 붙여서 이음새만 보여요
    const df = uvCrop(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.03), [granite, granite, granite, granite, gmat, granite]), BU[0] + (BU[1] - BU[0]) * 0.143, BU[0] + (BU[1] - BU[0]) * 0.857, BV[1] * 0.371, BV[1] * 0.6);
    df.position.z = 0.015; df.castShadow = true; drawer.add(df);
    cylinder(drawer, 0.02, 0.02, 0.03, bronze, 0, 0, 0.04, 10).rotation.x = Math.PI / 2;
    const dh = hitBox(drawer, 0.44, 0.2, 0.1, 0, 0, 0.03); dh.name = 'gaugeDrawer';
    box(drawer, 0.36, 0.02, 0.22, granite, 0, -0.06, -0.11, false); [-1, 1].forEach((sd) => box(drawer, 0.02, 0.08, 0.22, granite, sd * 0.17, -0.03, -0.11, false));
    const gn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), bronze); gn.rotation.z = Math.PI / 2; gn.position.set(0, -0.04, -0.09); gn.visible = false; gn.name = 'gnomon'; drawer.add(gn);
    hitBox(gn, 0.3, 0.06, 0.08);
    B.item(gn, { id: 'gnomon', name: '청동 영침', icon: '📍', when: () => s.gauge, onTake: () => { s.gnomon = true; } });
    ctx.interact(dh, { prompt: () => s.gauge ? null : '측우대 서랍 열기', use: () => ctx.ui.keypad({ title: '측우대 서랍', length: 2, check: (c) => c === CODE.gauge, onSuccess: () => { s.gauge = true; dh.visible = false; sfx.stone(); gn.visible = true; let t = 0; ctx.anim((dt) => { t += dt; drawer.position.z = 0.28 + Math.min(1, t / 0.8) * 0.18; return t > 0.8; }); } }) });
    B.look(cyl, '측우기 살펴보기', '청동 측우기예요. 바닥에 빗물이 조금 고여 얼어 있어요. 받침돌에 서랍이 하나 있어요.');
    ctx.collider(GAUGE.x - 0.38, GAUGE.x + 0.38, GAUGE.z - 0.38, GAUGE.z + 0.38);
  }
  // 앙부일구 (가운데) + 움직이는 석등: 그림자가 가리키는 시각
  const DIALC = { x: 0, z: -8.6 }, LR = 1.35;
  const hourTex = canvasTexture(512, 512, () => {}); owned.push(hourTex);
  const drawHours = (img) => {
    const g = hourTex.image.getContext('2d'), W = 512, r = W / 2;
    g.clearRect(0, 0, W, W);
    if (img) { g.save(); g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.clip(); g.drawImage(img, 0, 0, W, W); g.restore(); }
    else { g.fillStyle = '#5a4428'; g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(20,14,8,0.35)'; g.beginPath(); g.arc(r, r, r * 0.86, 0, Math.PI * 2); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    BRANCH.forEach(([hz], i) => {
      const a = i / 12 * Math.PI * 2;
      g.strokeStyle = 'rgba(240,220,160,0.85)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(r + Math.sin(a) * r * 0.3, r - Math.cos(a) * r * 0.3); g.lineTo(r + Math.sin(a) * r * 0.78, r - Math.cos(a) * r * 0.78); g.stroke();
      g.save(); g.translate(r + Math.sin(a) * r * 0.88, r - Math.cos(a) * r * 0.88); g.rotate(a);
      g.fillStyle = '#f2dfa0'; g.font = 'bold 40px ' + SERIF; g.fillText(hz, 0, 0); g.restore();
    });
    hourTex.needsUpdate = true;
  };
  drawHours(null); withImage('sundial.jpg', drawHours);
  let shadowG = null, gnomonMesh = null;
  {
    const g = new THREE.Group(); g.position.set(DIALC.x, 0, DIALC.z); scene.add(g);
    cylinder(g, 0.36, 0.42, 0.72, granite, 0, 0.36, 0, 24);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bronze); bowl.position.y = 1.08; bowl.castShadow = true; g.add(bowl);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.35, 48), new THREE.MeshStandardMaterial({ map: hourTex, roughness: 0.5, metalness: 0.4, transparent: true })); face.rotation.x = -Math.PI / 2; face.position.y = 1.075; g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 8, 48), bronze); rim.rotation.x = Math.PI / 2; rim.position.y = 1.08; g.add(rim);
    [0, 1, 2, 3].forEach((i) => { const a = i * Math.PI / 2 + Math.PI / 4; cylinder(g, 0.018, 0.018, 0.36, bronze, Math.sin(a) * 0.28, 0.9, Math.cos(a) * 0.28, 8); });
    // 영침 (꽂으면 보여요) + 그림자 (석등 반대쪽)
    gnomonMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 8), bronze); gnomonMesh.position.set(0, 1.2, 0); gnomonMesh.rotation.x = 0.5; gnomonMesh.visible = false; g.add(gnomonMesh);
    shadowG = new THREE.Group(); shadowG.position.y = 1.08; shadowG.visible = false; g.add(shadowG);
    const st = canvasTexture(32, 256, (gg, w, h) => { const gr = gg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.15, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); gg.fillStyle = gr; gg.fillRect(4, 0, w - 8, h); }); owned.push(st);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.3), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.003, -0.15); shadowG.add(sh); sh.raycast = () => {};
    const hb = hitBox(g, 0.8, 0.3, 0.8, 0, 1.1, 0); hb.name = 'sundial';
    ctx.interact(hb, {
      prompt: () => s.gnomonIn ? '앙부일구 살펴보기' : ctx.inv.has('gnomon') ? '영침 꽂기' : '앙부일구 살펴보기',
      use: () => {
        if (!s.gnomonIn && ctx.inv.has('gnomon')) { ctx.inv.remove('gnomon'); s.gnomonIn = true; gnomonMesh.visible = true; sfx.ring(); updateShadow(); return ctx.ui.toast('영침을 꽂았어요. 빛이 있어야 그림자가 생겨요.'); }
        if (!s.gnomonIn) return ctx.ui.toast('솥처럼 오목한 해시계예요. 가운데 그림자를 드리울 바늘(영침)이 빠져 있어요.');
        if (!s.lit) return ctx.ui.toast('밤이라 그림자가 없어요. 가까운 석등에 불이 꺼져 있어요.');
        ctx.ui.toast('영침 그림자가 「' + BRANCH[(s.lantern + 6) % 12][0] + ' ' + BRANCH[(s.lantern + 6) % 12][1] + '」 쪽을 가리켜요.');
      },
    });
    ctx.collider(DIALC.x - 0.45, DIALC.x + 0.45, DIALC.z - 0.45, DIALC.z + 0.45);
  }
  // 석등: 앙부일구 둘레 열두 자리 중 한 곳. 밀면 시계 방향으로 한 칸
  const lanternPos = (k) => { const a = k / 12 * Math.PI * 2; return { x: DIALC.x + Math.sin(a) * LR, z: DIALC.z - Math.cos(a) * LR }; };
  let stoneLamp = null, lampLight = null, lampWin = null;
  const lampCols = [];
  {
    stoneLamp = new THREE.Group(); scene.add(stoneLamp);
    // 사진 석등 (늘 나를 봐요). 화창 자리에 불빛 판과 불꽃을 겹쳐요
    const LH = 1.45, LW = LH * 385 / 768;
    const face = new THREE.Group(); stoneLamp.add(face); faceCam.push(face);
    const lp = cutPlane('stone-lantern.webp', LW, LH, { roughness: 0.92 }); lp.position.y = LH / 2; face.add(lp);
    lampWin = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.15, LH * 0.085), new THREE.MeshBasicMaterial({ color: '#ffb35a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    lampWin.position.set(0, LH * 0.64, 0.004); lampWin.raycast = () => {}; face.add(lampWin);
    const lampFlame = new THREE.Sprite(flameMat); lampFlame.scale.set(0.16, 0.2, 1); lampFlame.position.set(0, LH * 0.635, 0.03); lampFlame.visible = false; lampFlame.raycast = () => {}; face.add(lampFlame);
    lampWin.userData.flame = lampFlame;
    lampLight = new THREE.PointLight(0xffa850, 0, 6, 2); lampLight.position.set(0, LH * 0.64, 0); stoneLamp.add(lampLight);
    for (let k = 0; k < 12; k++) { const p = lanternPos(k); const c = ctx.collider(p.x - 0.22, p.x + 0.22, p.z - 0.22, p.z + 0.22); c.off = k !== s.lantern; lampCols.push(c); }
    const pp = lanternPos(s.lantern); stoneLamp.position.set(pp.x, 0, pp.z);
    const hb = hitBox(stoneLamp, 0.5, 1.4, 0.5, 0, 0.7, 0); hb.name = 'stoneLamp';
    let moving = false;
    ctx.interact(hb, {
      prompt: () => moving ? null : !s.lit ? (ctx.inv.has('candle') ? '석등에 불 붙이기' : '석등 살펴보기') : '석등 밀기',
      use: () => {
        if (!s.lit) {
          if (!ctx.inv.has('candle')) return ctx.ui.toast('불 꺼진 석등이에요. 화창 안에 심지가 남아 있어요. 밑돌이 둥근 돌길 위에 얹혀 있어요.');
          ctx.inv.remove('candle'); s.lit = true; sfx.fire(); updateShadow(); return ctx.ui.toast('석등에 불을 옮겨 붙였어요. 앙부일구에 빛이 닿아요.');
        }
        moving = true; sfx.stone();
        const from = s.lantern / 12 * Math.PI * 2; s.lantern = (s.lantern + 1) % 12; const to = from + Math.PI * 2 / 12;
        lampCols.forEach((c, k) => { c.off = k !== s.lantern; });
        let t = 0;
        ctx.anim((dt) => {
          t += dt; const a = from + (to - from) * Math.min(1, t / 1.4);
          stoneLamp.position.set(DIALC.x + Math.sin(a) * LR, 0, DIALC.z - Math.cos(a) * LR);
          shadowG.rotation.y = -(a + Math.PI);
          if (t >= 1.4) { moving = false; updateShadow(); return true; }
          return false;
        });
      },
    });
    // 석등이 다니는 둥근 돌길
    const path = new THREE.Mesh(new THREE.RingGeometry(LR - 0.18, LR + 0.18, 64), paveSet(1.2, 1.2)); path.rotation.x = -Math.PI / 2; path.position.set(DIALC.x, 0.006, DIALC.z); path.material.color = new THREE.Color('#9a9aa2'); path.receiveShadow = true; scene.add(path); path.raycast = () => {};
  }
  function updateShadow() {
    lampWin.material.opacity = s.lit ? 0.95 : 0; lampWin.userData.flame.visible = s.lit;
    lampLight.intensity = s.lit ? 2.6 : 0;
    shadowG.visible = s.gnomonIn && s.lit;
    shadowG.rotation.y = -((s.lantern / 12) * Math.PI * 2 + Math.PI);
    if (shadowG.visible && !s.bar && (s.lantern + 6) % 12 === CODE.shadow) {
      s.bar = true;
      later(900, () => { sfx.unlockBig(); sfx.thud(); ctx.ui.toast('영침 그림자가 「寅」에 닿자, 저 안쪽 사당에서 「철컥」 빗장 벗겨지는 소리가 났어요.'); });
    }
  }
  // 연못 + 팔괘 디딤돌 (동쪽)
  const POND = { x0: 2.7, x1: 5.9, z0: -9.0, z1: -7.4 };
  const STONES = [['gam', 3.1, -8.6], ['ri', 3.9, -8.6], ['geon', 4.7, -8.6], ['gan', 5.5, -8.6], ['tae', 3.1, -7.8], ['gon', 3.9, -7.8], ['jin', 4.7, -7.8], ['son', 5.5, -7.8]];
  let tallyB = null;
  const stepStone = tiledSet('stepping-stone.jpg', flat('#77777a'), { roughness: 0.9, bump: 1.3 })(1, 0.6);
  {
    const pw = POND.x1 - POND.x0, pd = POND.z1 - POND.z0, cx = (POND.x0 + POND.x1) / 2, cz = (POND.z0 + POND.z1) / 2;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), new THREE.MeshStandardMaterial({ color: '#0b1620', roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.92 }));
    water.rotation.x = -Math.PI / 2; water.position.set(cx, -0.2, cz); scene.add(water); water.raycast = () => {};
    box(scene, pw, 0.4, pd, mat('#05080b'), cx, -0.42, cz, false);
    [[pw + 0.36, 0.18, 0.18, cx, POND.z0 - 0.09], [pw + 0.36, 0.18, 0.18, cx, POND.z1 + 0.09], [0.18, 0.18, pd, POND.x0 - 0.09, cz], [0.18, 0.18, pd, POND.x1 + 0.09, cz]].forEach(([w, h, d, x, z]) => box(scene, w, h, d, granite, x, 0.04, z));
    ctx.collider(POND.x0 - 0.18, POND.x1 + 0.18, POND.z0 - 0.18, POND.z1 + 0.18);
    const buttons = STONES.map(([id, x, z]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      cylinder(g, 0.25, 0.28, 0.4, stepStone, 0, -0.12, 0, 18);
      const tt = canvasTexture(128, 128, (gg, w, h) => { gg.clearRect(0, 0, w, h); gg.fillStyle = 'rgba(30,26,22,0.85)'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.font = '96px "Segoe UI Symbol", ' + SERIF; gg.fillText(TRI[id][0], w / 2, h / 2 + 6); }); owned.push(tt);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshStandardMaterial({ map: tt, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      top.rotation.x = -Math.PI / 2; top.position.y = 0.083; g.add(top);
      const hb = hitBox(g, 0.5, 0.2, 0.5, 0, 0.02, 0); hb.name = 'stone-' + id;
      return { obj: hb, id, label: '디딤돌 밟기', sound: 'click', onPress: () => { sfx.splash(); let t = 0; ctx.anim((dt) => { t += dt; g.position.y = -Math.sin(Math.min(1, t / 0.4) * Math.PI) * 0.04; return t > 0.4; }); } };
    });
    // 가운데 석함 (풀면 떠올라요)
    const chest = new THREE.Group(); chest.position.set(4.3, -0.5, cz); scene.add(chest);
    box(chest, 0.3, 0.2, 0.22, granite, 0, 0.1, 0);
    tallyB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 20, 1, false, Math.PI, Math.PI), jade); tallyB.position.set(0, 0.215, 0); tallyB.name = 'tallyB'; chest.add(tallyB);
    hitBox(tallyB, 0.18, 0.08, 0.18);
    B.item(tallyB, { id: 'tallyB', name: '부절 오른쪽', icon: '◑', when: () => s.tallyB, onTake: () => mergeTally() });
    B.sequence({ buttons, answer: CODE.steps, prompt: '디딤돌 밟기', onSolve: () => { s.tallyB = true; sfx.splash(); sfx.unlockBig(); ctx.ui.toast('물이 소용돌이치더니, 연못 가운데에서 작은 돌함이 떠올랐어요.'); let t = 0; ctx.anim((dt) => { t += dt; chest.position.y = -0.5 + Math.min(1, t / 2) * 0.5; return t > 2; }); } });
  }
  function mergeTally() {
    if (ctx.inv.has('tallyA') && ctx.inv.has('tallyB')) {
      ctx.inv.remove('tallyA'); ctx.inv.remove('tallyB'); ctx.inv.add({ id: 'tally', name: '옥 부절', icon: '🟢' });
      ctx.ui.toast('반쪽 둘을 맞대니 꼭 맞아요. 둥근 옥 부절이 됐어요.');
    }
  }
  // 사당 (금서고) 문: 빗장 + 부절
  place(plaque('禁書庫', 0.9, 0.34, '금서고'), 0, 2.62, M.yard.z0 + WT / 2 + 0.03, '+z');
  { const r = box(scene, 2.4, 0.14, 0.9, tileCap, 0, 2.95, M.yard.z0 + 0.4); r.rotation.x = 0.3; box(scene, 2.3, 0.04, 0.8, snowCap, 0, 3.04, M.yard.z0 + 0.38, false).rotation.x = 0.3; }
  const tallySlot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 24), jade); tallySlot.visible = false;
  const vaultDoor = hdoor({
    axis: 'x', at: 0, fixed: M.yard.z0, w: 1.4, h: 2.4, front: gateMat, opensTo: '-z', name: 'vaultDoor', prompt: '사당 문 열기',
    lock: (open) => {
      if (!s.bar) { sfx.thud(); return ctx.ui.toast('안쪽에서 빗장이 걸려 있어요. 꿈쩍도 안 해요.'); }
      if (!ctx.inv.has('tally')) { sfx.thud(); return ctx.ui.toast(ctx.inv.has('tallyA') || ctx.inv.has('tallyB') ? '문 가운데 둥근 홈에 반쪽만 맞아요. 나머지 반쪽이 필요해요.' : '빗장은 풀렸는데, 문 가운데 둥근 홈이 비어 있어요. 무언가를 맞춰 끼워야 해요.'); }
      ctx.inv.remove('tally'); tallySlot.visible = true; sfx.unlockBig(); s.vaultOpen = true;
      later(600, open);
    },
  });
  tallySlot.rotation.x = Math.PI / 2; tallySlot.position.set(0.7, 1.2, 0.05); vaultDoor.hinge.add(tallySlot);
  candleStand(-5.8, -11.2, { power: 1.6 }); candleStand(5.8, -11.2, { power: 1.6 });
  // 사당 처마 밑 초롱 둘 (문 앞이 너무 어둡지 않게)
  chorong(-1.15, M.yard.z0 + 0.5, 2.9, 2.62, 1.3, 5); chorong(1.15, M.yard.z0 + 0.5, 2.9, 2.62, 1.3, 5);

  // ═════════ ⑫~⑬ 금서고 ═════════
  candleStand(-1.5, -15.4, { power: 1.8, h: 1.0 }); candleStand(1.5, -15.4, { power: 1.8, h: 1.0 });
  {
    const g = new THREE.Group(); place(g, 0, 0, M.vault.z0 + WT / 2 + 0.36, '+z');
    photoBox(g, 1.6, 0.85, 0.6, frontMat('chest.jpg', { fallback: '#4a2e1e' }), woodDark, 0, 0.425, 0);
    ctx.collider(-0.8, 0.8, M.vault.z0, M.vault.z0 + 0.7);
    const book = new THREE.Group(); book.position.set(0, 0.88, 0); g.add(book);
    box(book, 0.24, 0.05, 0.32, mat('#c8b48a', { roughness: 0.9 }), 0, 0, 0);
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), frontMat('book-cover.jpg', { fallback: '#a08a5a' })); cover.rotation.x = -Math.PI / 2; cover.position.y = 0.026; book.add(cover);
    const tt = canvasTexture(128, 256, (gg, w, h) => { gg.clearRect(0, 0, w, h); gg.fillStyle = '#efe6cc'; gg.fillRect(40, 30, 48, 190); gg.fillStyle = '#1c1612'; gg.textAlign = 'center'; gg.font = 'bold 40px ' + SERIF; ['民', '願', '錄'].forEach((c, i) => gg.fillText(c, w / 2, 80 + i * 56)); }); owned.push(tt);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.24), new THREE.MeshStandardMaterial({ map: tt, transparent: true, depthWrite: false })); label.rotation.x = -Math.PI / 2; label.position.y = 0.027; book.add(label);
    hitBox(book, 0.3, 0.1, 0.38); book.name = 'book';
    ctx.interact(book, {
      prompt: () => s.book ? null : '민원록 집어 들기',
      use: () => {
        s.book = true; book.visible = false; ctx.inv.add({ id: 'book', name: '민원록', icon: '📜' });
        ctx.ui.note('민원록(民願錄) — 백성이 바란 것들\n\n「우리 마을 우물을 살려 주십시오. 아이들이 흙탕물을 마십니다.」\n「아들이 군역에서 돌아오지 않았습니다. 생사만이라도 알려 주십시오.」\n「세금이 너무 무거워 이 겨울을 날 수 없습니다.」\n…\n\n마지막 장: 「누군가는 이 글들을 기억해야 하네. — 도겸」');
        later(1200, () => { vaultDoor.close(); s.sealed = true; sfx.stone(); ctx.ui.toast('쾅! 사당 문이 저절로 닫혔어요. 발밑 돌판들이 덜컹거려요.'); });
      },
    });
  }
  // 양옆 벽 두루마리 칸 (숨겨 둔 금서들)
  [[M.vault.x0 + WT / 2 + 0.18, '+x'], [M.vault.x1 - WT / 2 - 0.18, '-x']].forEach(([x, f]) => {
    const g = new THREE.Group(); place(g, x, 0, -14.0, f);
    photoBox(g, 1.5, 1.0, 0.34, rackMat, woodDark, 0, 0.5, 0);
    box(g, 1.5, 0.05, 0.36, woodDark, 0, 1.025, 0);
    ctx.collider(x - 0.2, x + 0.2, -14.78, -13.22);
  });
  // 바닥 돌판 3×3 (위 줄 = 제단 쪽). 가운데 5는 박혀 있어요
  const SQ = { x: 0, z: -14.0, cell: 0.62 };
  const sqMeshes = [];
  const squareDone = () => s.square.join() === CODE.square.join();
  {
    for (let k = 0; k < 9; k++) {
      const r = Math.floor(k / 3), c = k % 3;
      const x = SQ.x + (c - 1) * SQ.cell, z = SQ.z + (r - 1) * SQ.cell;
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      box(g, SQ.cell - 0.04, 0.06, SQ.cell - 0.04, granite, 0, 0.03, 0);
      const tex = canvasTexture(256, 256, () => {}); owned.push(tex);
      const draw = () => { const gg = tex.image.getContext('2d'); gg.clearRect(0, 0, 256, 256); dots(gg, 128, 128, s.square[k], 88); tex.needsUpdate = true; };
      draw();
      const top = new THREE.Mesh(new THREE.PlaneGeometry(SQ.cell - 0.1, SQ.cell - 0.1), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      top.rotation.x = -Math.PI / 2; top.position.y = 0.062; g.add(top); top.raycast = () => {};
      const hb = hitBox(g, SQ.cell - 0.04, 0.1, SQ.cell - 0.04, 0, 0.04, 0); hb.name = 'sq-' + k;
      sqMeshes.push(g);
      if (k === 4) { B.look(hb, '돌판 살펴보기', '가운데 돌판은 바닥에 단단히 박혀 있어요. 흰 점 다섯.'); continue; }
      ctx.interact(hb, {
        prompt: () => s.solved ? null : s.sealed ? '돌판 돌리기' : '돌판 살펴보기',
        use: () => {
          if (!s.sealed) return ctx.ui.toast('돌판마다 점이 새겨져 있어요. 지금은 꿈쩍도 안 해요.');
          s.square[k] = s.square[k] % 9 + 1; if (s.square[k] === 5) s.square[k] = 6;
          draw(); sfx.stoneTick();
          if (squareDone()) {
            s.solved = true;
            later(600, () => {
              sfx.stone(); sfx.unlockBig(); ctx.ui.toast('돌판들이 「드르르」 가라앉고, 가운데 돌이 밀려나며 계단이 드러났어요.');
              let t = 0; ctx.anim((dt) => { t += dt; sqMeshes.forEach((m, j) => { m.position.y = -Math.min(0.05, t * 0.05); if (j === 4) { m.position.z = SQ.z + Math.min(0.66, t * 0.4); m.position.y = -Math.min(0.09, t * 0.1); } }); stairHole.visible = t > 0.5; return t > 1.8; });
            });
          }
        },
      });
    }
  }
  const stairHole = new THREE.Mesh(new THREE.PlaneGeometry(SQ.cell - 0.06, SQ.cell - 0.06), new THREE.MeshBasicMaterial({ color: '#000000' }));
  stairHole.rotation.x = -Math.PI / 2; stairHole.position.set(SQ.x, 0.008, SQ.z); stairHole.visible = false; scene.add(stairHole); stairHole.name = 'stairs';
  ctx.interact(stairHole, { prompt: () => stairHole.visible && !s.ending ? '계단 내려가기' : null, use: () => ending() });
  function ending() {
    if (s.ending) return;
    s.ending = true;
    sfx.finale();
    blackout.visible = true;
    let t = 0;
    ctx.ui.toast('좁은 돌계단을 따라 한참을 걸었어요…');
    ctx.anim((dt) => {
      t += dt;
      blackout.material.color.set(t < 3.5 ? '#000000' : '#f2d8b0');
      blackout.material.opacity = t < 3.5 ? Math.min(1, t / 1.2) : Math.max(0.15, 1 - (t - 3.5) * 0.3);
      if (t > 3.5 && t - dt <= 3.5) { sfx.bell(1); later(2600, () => sfx.bell(0.9)); ctx.ui.toast('통로 끝, 동이 트는 궐 밖이에요. 파루 종소리가 울려요. 품속의 민원록이 따뜻해요.'); }
      if (t > 7.5) { ctx.finish(); return true; }
      return false;
    });
  }

  // ═════════ 안뜰 눈 ═════════
  const SNOW = 600;
  const snowPos = new Float32Array(SNOW * 3);
  for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = M.yard.x0 + rnd() * (M.yard.x1 - M.yard.x0); snowPos[i * 3 + 1] = rnd() * 4.5; snowPos[i * 3 + 2] = M.yard.z0 + rnd() * (M.yard.z1 - M.yard.z0); }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const flakeTex = canvasTexture(32, 32, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); owned.push(flakeTex);
  const snowMat = new THREE.PointsMaterial({ size: 0.035, map: flakeTex, transparent: true, depthWrite: false, opacity: 0.85, color: '#e8f0ff' });
  // 눈송이가 눈앞에서 큰 동그라미로 보이지 않게 화면 크기를 묶어요
  snowMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>' + String.fromCharCode(10) + '  gl_PointSize = clamp(gl_PointSize, 1.0, 4.5);'); };
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.raycast = () => {}; scene.add(snow);

  // ═════════ 화면 덮개 (끝 장면) ═════════
  const blackout = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  blackout.position.set(0, 0, -0.2); blackout.renderOrder = 999; blackout.frustumCulled = false; blackout.visible = false; blackout.raycast = () => {};
  camera.add(blackout);
  function fitHud() { const h = 2 * 0.2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1; blackout.scale.set(h * camera.aspect, h, 1); }

  // ═════════ 상태 줄 · 힌트 ═════════
  const KYEONG = [['이경', '해시'], ['삼경', '자시'], ['삼경', '자시'], ['사경', '축시'], ['사경', '축시'], ['오경', '인시']];
  let clockMin = 22 * 60 + 2;   // 인정 직후
  const status = () => {
    const h = Math.floor(clockMin / 60) % 24, m = Math.floor(clockMin % 60), k = KYEONG[Math.min(5, Math.floor(((clockMin - 22 * 60) / 60)))];
    ctx.setStatus(`🕯️ ${k[0]}(${k[1]}) · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}  ·  파루까지 약 ${Math.max(0, Math.ceil((28 * 60 - clockMin) / 60))}시간`);
  };
  ctx.setGoal('파루 종이 울리기 전에 금서 「민원록」을 찾아 궁을 빠져나가기');
  status();
  sfx.start();
  later(600, () => sfx.bell(0.8)); later(3200, () => sfx.bell(0.65)); later(5800, () => sfx.bell(0.5));
  later(2400, () => ctx.ui.toast('인정 종이 울려요. 궐문이 닫혔어요. 문 밑에 편지 한 장이 끼워져 있어요.'));

  if (new URLSearchParams(location.search).has('test')) {
    window.__ra = { s, CODE, cam: ctx.camera, pos: () => { const p = ctx.player(); return [p.x, p.z]; }, give(id, name) { ctx.inv.add({ id, name: name || id, icon: '•' }); }, open: { ante: () => anteDoor.isOpen, astro: () => astroDoor.isOpen, study: () => studyDoor.isOpen, yard: () => yardDoor.isOpen, vault: () => vaultDoor.isOpen }, openDoor: (n) => ({ ante: anteDoor, astro: astroDoor, study: studyDoor, yard: yardDoor, vault: vaultDoor })[n].open() };
  }

  let lastUpdate = performance.now();
  const pauseWatch = setInterval(() => { if (performance.now() - lastUpdate > 700) sfx.suspend(); }, 400);
  let time = 0, lastRoom = 'ante';
  const roomOf = (p) => Object.keys(M).find((k) => inside(M[k], p, 0.05));
  return {
    hint() {
      if (!anteDoor.isOpen) return '전실 서안 위 숙직 일지를 읽어 보세요. 열쇠는 늘 먹 곁에.';
      if (!s.memo) return '편지의 "내가 난 해의 서가, 내 띠의 칸". 호패와 대서고 간지표를 맞대 보세요.';
      if (!astroDoor.isOpen) return '비망록과 함께 나온 놋쇠 열쇠는 천문방 문 열쇠예요.';
      if (!s.bead && !s.beadIn) return '물시계 바늘을 파루의 시각으로. 시진표의 다섯 경과 간지표의 띠를 이어 보세요.';
      if (!s.tallyA) return '혼천의 고리: 사신 병풍에서 비망록이 말한 부분의 별을 세어, 안쪽 고리부터.';
      if (!studyDoor.isOpen) return '대서고 바닥 발자국이 멈춘 서가를 들른 차례대로, 간지표의 천간 번호로 바꿔 보세요.';
      if (!s.seals) return '인장함: 편지 끝에 찍힌 인장 차례를 거꾸로 눌러요.';
      if (!yardDoor.isOpen) return '인장함에서 나온 열쇠로 대서고 북쪽 안뜰 문을 열어요.';
      if (!s.gauge) return '측우 기록부와 서안실 일기: 기우제 이튿날 내린 첫 비의 寸·分.';
      if (!s.bar) return '앙부일구에 영침을 꽂고, 서안실 초로 석등에 불을 붙인 뒤 석등을 밀어 그림자를 파루의 시각에.';
      if (!s.tallyB) return '연못 디딤돌: 비망록의 시 구절을 천문방 팔괘도로 바꿔 차례대로 밟아요.';
      if (!s.vaultOpen) return '부절 두 쪽을 모으면 사당 문 가운데 홈에 맞아요.';
      if (!s.book) return '제단 위 민원록을 집어 드세요.';
      return '천문방 거북 그림: 가로·세로·대각 어느 줄로 더해도 열다섯. 거북 머리 = 제단 쪽.';
    },
    update(dt, cam) {
      lastUpdate = performance.now();
      sfx.resume();
      time += dt;
      fitHud();
      const p = ctx.player();
      const room = roomOf(p) || lastRoom; lastRoom = room;
      // 촛불 흔들림
      candles.forEach((c) => {
        const f = 0.86 + 0.1 * Math.sin(time * 9.3 + c.ph) * Math.sin(time * 3.7 + c.ph * 2) + (Math.random() - 0.5) * 0.06;
        const k = c.fs || 1;
        c.L.intensity = c.base * f; if (c.on) c.fl.scale.set(0.16 * k * (0.92 + f * 0.1), 0.24 * k * f, 1);
      });
      // 사진으로 세운 둥근 물건은 늘 나를 봐요
      faceCam.forEach((o) => { if (!o.visible) return; o.getWorldPosition(_fv); o.rotation.y = Math.atan2(cam.position.x - _fv.x, cam.position.z - _fv.z) - (o.parent && o.parent !== scene ? o.parent.rotation.y : 0); });
      if (s.lit) lampLight.intensity = 2.6 * (0.88 + 0.12 * Math.sin(time * 7.1) * Math.sin(time * 2.3));
      // 눈
      const sp = snowGeo.attributes.position.array;
      for (let i = 0; i < SNOW; i++) {
        sp[i * 3 + 1] -= dt * (0.35 + (i % 7) * 0.05);
        sp[i * 3] += Math.sin(time * 0.7 + i) * dt * 0.08;
        if (sp[i * 3 + 1] < 0) { sp[i * 3 + 1] = 4.5; sp[i * 3] = M.yard.x0 + Math.random() * (M.yard.x1 - M.yard.x0); sp[i * 3 + 2] = M.yard.z0 + Math.random() * (M.yard.z1 - M.yard.z0); }
      }
      snowGeo.attributes.position.needsUpdate = true;
      if (s.flowCool > 0) s.flowCool -= dt;
      // 시계 (게임 시간 15초 = 1분)
      if (!s.ending) {
        clockMin += dt / 15;
        if (!s.paru && clockMin >= 28 * 60) { s.paru = true; sfx.bell(1); ctx.ui.toast('멀리서 파루 종이 울려요… 날이 밝기 전에 서둘러야 해요.'); }
      }
      if (Math.floor(time * 2) !== Math.floor((time - dt) * 2)) status();
      sfx.music(dt, { room, outside: room === 'yard', tense: s.sealed && !s.solved, ending: s.ending });
    },
    dispose() {
      disposed = true;
      timers.forEach(clearTimeout);
      clearInterval(pauseWatch);
      sfx.close();
      owned.forEach((t) => t.dispose());
      camera.remove(lantern); camera.remove(blackout);
      if (window.__ra) delete window.__ra;
    },
  };

  // ═════════ 소리 · 음악 (파일 없이) ═════════
  //   가야금처럼 튕기는 소리와 대금처럼 숨 섞인 소리로 평조(도 레 파 솔 라) 가락을 그때그때 지어요.
  //   안뜰에서는 바람 소리와 풍경, 금서고 문이 닫히면 북이 심장처럼 울려요.
  function makeSfx() {
    let ac = null, out = null, verb = null, drone = null;
    try { const AC = window.AudioContext || window.webkitAudioContext; ac = new AC(); out = ac.createGain(); out.gain.value = 0.85; out.connect(ac.destination); } catch (e) { ac = null; }
    if (ac) {   // 넓은 전각 울림
      const dl = ac.createDelay(1.5), fb = ac.createGain(), lp = ac.createBiquadFilter();
      dl.delayTime.value = 0.31; fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 2400;
      verb = ac.createGain(); verb.gain.value = 0.45; verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
    }
    const nb = {};
    const noiseBuf = (sec) => { const k = Math.round(sec * 10); if (nb[k]) return nb[k]; const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nb[k] = b; return b; };
    const now = () => ac.currentTime;
    function tone(freq, dur, vol, type = 'sine', t0 = 0, to = null, wet = 0.3) {
      if (!ac) return;
      const t = now() + t0, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
      o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, vol, f, type = 'lowpass', t0 = 0, q = 1, wet = 0.2) {
      if (!ac) return;
      const t = now() + t0, src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf(Math.max(0.1, dur + 0.1)); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.3, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(g); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); }
      src.start(t); src.stop(t + dur + 0.1);
    }
    // 가야금: 삼각파 + 배음, 밝았다 금방 어두워지는 소리, 길게 끌면 살짝 흔들어요(농현)
    function pluck(freq, vol, t0 = 0, bend = false) {
      if (!ac) return;
      const t = now() + t0, g = ac.createGain(), lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.14]].forEach(([m, type, v]) => {
        const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq * m, t);
        if (bend) { o.frequency.setValueAtTime(freq * m, t + 0.35); o.frequency.linearRampToValueAtTime(freq * m * 1.035, t + 0.6); o.frequency.linearRampToValueAtTime(freq * m, t + 0.95); }
        og.gain.value = v; o.connect(og); og.connect(lp); o.start(t); o.stop(t + 2.5);
      });
      lp.connect(g); g.connect(out); const w = ac.createGain(); w.gain.value = 0.5; g.connect(w); w.connect(verb);
      noise(0.02, vol * 0.5, 3000, 'highpass', t0, 1, 0);
    }
    // 대금: 사인 + 숨소리, 끝으로 갈수록 깊어지는 떨림
    function flute(freq, dur, vol, t0 = 0) {
      if (!ac) return;
      const t = now() + t0, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
      o.type = 'sine'; o2.type = 'triangle';
      o.frequency.setValueAtTime(freq * 0.97, t); o.frequency.linearRampToValueAtTime(freq, t + 0.18);
      o2.frequency.setValueAtTime(freq * 0.97, t); o2.frequency.linearRampToValueAtTime(freq, t + 0.18);
      vib.frequency.value = 5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(freq * 0.012, t + dur * 0.8);
      vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      const g2 = ac.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g); o.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.35); g.gain.setValueAtTime(vol, t + dur - 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      g.connect(out); const w = ac.createGain(); w.gain.value = 0.6; g.connect(w); w.connect(verb);
      [o, o2, vib].forEach((x) => { x.start(t); x.stop(t + dur + 0.05); });
      noise(dur, vol * 0.18, freq * 2.2, 'bandpass', t0, 1.4, 0.3);
    }
    const SC = [130.81, 146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25];
    const mus = { pluckT: 3, fluteT: 9, drumT: 0, windT: 4, owlT: 40 };
    return {
      start() {
        if (!ac || drone) return;
        if (ac.state === 'suspended') ac.resume();
        const g = ac.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.028, now() + 1, 3); g.connect(out);
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.connect(g);
        [65.41, 98.0, 130.81].forEach((f, i) => { const o = ac.createOscillator(); o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i - 1) * 4; o.connect(lp); o.start(); });
        drone = g;
      },
      suspend() { if (ac && ac.state === 'running') ac.suspend(); },
      resume() { if (ac && ac.state === 'suspended') ac.resume(); },
      close() { if (ac) { try { ac.close(); } catch (e) { /* 이미 닫힘 */ } } },
      music(dt, st) {
        if (!ac || st.ending) return;
        const v = st.outside ? 0.045 : 0.065;
        mus.pluckT -= dt;
        if (mus.pluckT <= 0) {
          let i = 3 + Math.floor(Math.random() * 5), t = 0;
          const n = 3 + Math.floor(Math.random() * 4);
          for (let k = 0; k < n; k++) { pluck(SC[i], v * (k === 0 ? 1.2 : 1), t, k === n - 1); t += (st.tense ? 0.28 : 0.42) + Math.random() * 0.25; i = Math.max(0, Math.min(SC.length - 1, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); }
          mus.pluckT = (st.tense ? 1.8 : 4.2) + Math.random() * 3;
        }
        mus.fluteT -= dt;
        if (mus.fluteT <= 0) {
          let t = 0; const n = 2 + Math.floor(Math.random() * 2);
          for (let k = 0; k < n; k++) { const d = 2.2 + Math.random() * 1.4; flute(SC[5 + Math.floor(Math.random() * (st.tense ? 6 : 4))] * (st.outside ? 1 : 1), d, v * 0.55, t); t += d * 0.92; }
          mus.fluteT = 15 + Math.random() * 14;
        }
        if (st.tense) { mus.drumT -= dt; if (mus.drumT <= 0) { tone(72, 0.35, 0.28, 'sine', 0, 44, 0.2); noise(0.12, 0.18, 160, 'lowpass', 0, 1, 0); tone(72, 0.3, 0.16, 'sine', 0.3, 44, 0.2); mus.drumT = 1.25; } }
        if (st.outside) {
          mus.windT -= dt;
          if (mus.windT <= 0) { noise(4.5, 0.06, 380, 'lowpass', 0, 0.7, 0.1); for (let k = 0; k < 3; k++) tone(1900 + Math.random() * 900, 1.4, 0.03, 'sine', 0.8 + k * 0.23 + Math.random() * 0.2, null, 0.6); mus.windT = 7 + Math.random() * 8; }
          mus.owlT -= dt;
          if (mus.owlT <= 0) { tone(390, 0.4, 0.05, 'sine', 0, 340, 0.6); tone(390, 0.55, 0.05, 'sine', 0.6, 330, 0.6); mus.owlT = 50 + Math.random() * 40; }
        }
      },
      bell(vol = 1) {   // 범종
        if (!ac) return;
        [[62, 7, 0.32], [62.6, 7, 0.24], [124.8, 5, 0.12], [171, 4, 0.08], [336, 2.5, 0.04]].forEach(([f, d, v]) => tone(f, d, v * vol, 'sine', 0, null, 0.6));
        noise(0.15, 0.2 * vol, 220, 'lowpass', 0, 1, 0.4);
      },
      creak() { tone(260, 0.7, 0.03, 'sawtooth', 0, 190, 0.2); noise(0.7, 0.05, 900, 'bandpass', 0, 8, 0.1); },
      slam() { noise(0.5, 0.6, 260, 'lowpass', 0, 1, 0.5); tone(55, 0.6, 0.3, 'sine', 0, 38, 0.4); },
      thud() { noise(0.18, 0.3, 300, 'lowpass', 0, 1, 0.3); tone(80, 0.2, 0.12, 'sine', 0, 55, 0.2); },
      wood() { noise(0.12, 0.25, 1200, 'bandpass', 0, 3, 0.2); tone(320, 0.12, 0.05, 'triangle', 0, 260, 0.1); },
      tick() { noise(0.03, 0.2, 3500, 'highpass', 0, 1, 0); },
      ring() { tone(880, 0.6, 0.05, 'sine', 0, null, 0.4); tone(1320, 0.4, 0.025, 'sine', 0.02, null, 0.4); },
      bead() { [0, 0.11, 0.2, 0.27, 0.32].forEach((t, i) => tone(1500 - i * 90, 0.08, 0.06, 'sine', t, null, 0.3)); },
      water(sec) { noise(sec, 0.12, 1500, 'bandpass', 0, 0.8, 0.3); for (let i = 0; i < 10; i++) tone(700 + Math.random() * 900, 0.06, 0.03, 'sine', Math.random() * sec, null, 0.2); },
      stone() { noise(1.2, 0.3, 300, 'bandpass', 0, 2, 0.4); },
      stoneTick() { noise(0.15, 0.25, 500, 'bandpass', 0, 3, 0.3); },
      splash() { noise(0.4, 0.15, 1800, 'bandpass', 0, 1, 0.3); },
      fire() { noise(0.6, 0.12, 2500, 'highpass', 0, 1, 0.1); },
      unlockBig() { ctx.sound.play('unlock'); pluck(392, 0.09, 0.15); pluck(523.25, 0.09, 0.35, true); },
      finale() { const seq = [261.63, 293.66, 349.23, 392, 440, 523.25]; seq.forEach((f, i) => pluck(f, 0.1, i * 0.32, i === seq.length - 1)); flute(523.25, 4, 0.05, 1.6); },
    };
  }
}

const MEMO = '비망록 — 윤도겸\n\n一. 물시계는 인정에 멈춰 두었다. 파루로 돌려 물을 흘리면 구슬이 내려온다.\n二. 혼천의는 구슬을 먹어야 움직인다. 청룡의 뿔, 주작의 날개, 현무의 꼬리 — 안쪽 고리부터 별의 수만큼.\n三. 마지막 밤 내 발이 머문 서가의 차례가 서안실을 연다.\n四. 인장은 찍힌 차례를 거꾸로.\n五. 하늘을 이고, 못을 건너, 불을 밝혀, 우레를 깨우면 연못이 길을 연다.\n六. 파루의 그림자가 사당의 빗장을 벗긴다.\n七. 부절 두 쪽이 만나면 문이 열린다. 금서는 거북이 지킨다.';

export default {
  id: 'royal-archive',
  level: '최상',
  name: '규장각 금서고',
  desc: '역사 미스터리 · 간지 · 천문 · 낙서 · 방 6개 · 퍼즐 13개 · 90분+ · 힌트 1번',
  ready: true,
  goal: '파루 전에 금서를 찾아 궁 밖으로',
  maxHints: 1,
  room: { minX: -12, maxX: 12, minZ: -16, maxZ: 10 },
  spawn: { x: 0, z: 9.0, yaw: 0 },
  rooms: Object.values(M).map((m) => ({ name: m.name, x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 })),
  build,
};
