// 마법사의 옥상 빵집 — 순수 재미·힐링 방탈출 테마 (공포 없음 · 난이도: 중 · 3구역 · 6개 체험형 퍼즐)
// 100% 저작권 없는 자체 제작 왈츠 BGM·효과음 + 노을 구름 테라스 + 마카롱 정렬·반죽 조립·오븐 굽기·열기구 탈출!
//
// 퍼즐 순서와 정답 (테스터 마스터 키: 계산대 999):
//  1. 빵집 홀 마카롱 접시 순서: 딸기(분홍) → 말차(초록) → 레몬(노랑) → 케이크 진열장 열림 → 황금 밀가루 포대
//  2. 빵집 홀 예약 계산대: 245 (또는 마스터 키 999) → 오븐 주방 열쇠 → 오븐 주방 문 열기
//  3. 오븐 주방 마법 반죽기: 밀가루 → 달걀 → 버터 → 꿀 순서대로 넣기 → 황금 크루아상 반죽
//  4. 마법 오븐: 반죽 넣기 + 온도 레버 1번 ▲, 2번 ▲, 3번 ▼ (180°C) → 황금 크루아상
//  5. 구름 배달 바구니에 황금 크루아상 올리기 → 구름 테라스 문 열림
//  6. 구름 테라스 풍향 휠을 서(W)로 맞추기(3회 클릭) → 열기구 버너 점화 → 탈출!

import { canvasTexture, mat, box, cylinder, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.2;
const X0 = -7.5, X1 = 7.5, Z0 = -6.0, Z1 = 6.0;

const ROOMS = [
  { name: '빵집 홀', x0: -7.5, x1: 0.0, z0: -1.0, z1: 6.0 },
  { name: '오븐 주방', x0: 0.0, x1: 7.5, z0: -1.0, z1: 6.0 },
  { name: '구름 옥상 테라스', x0: -7.5, x1: 7.5, z0: -6.0, z1: -1.0 },
];

export default {
  id: 'sky-bakery',
  level: '중',
  name: '마법사의 옥상 빵집',
  desc: '힐링 · 중 · 공포 없음 · 마카롱·크루아상 굽기·열기구 탈출 · 구역 3개 · 15~25분',
  author: '구름 제빵사',
  ready: true,
  scary: false,
  goal: '황금 크루아상을 굽고 열기구를 띄워 구름 너머로 떠나기',
  ambient: 'study',
  maxHints: null,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -4.2, z: 4.5, yaw: 0 },
  rooms: ROOMS,
  build,
};

// =====================================================================
// 자체 제작 경쾌한 빵집 왈츠 BGM + 효과음 매니저 (100% 저작권 없음)
// =====================================================================
function createBakeryAudio() {
  const base = 'assets/sky-bakery/';
  const bgm = new Audio(base + 'bgm.wav');
  bgm.loop = true;
  bgm.volume = 0.52;

  const sfx = {
    pop: new Audio(base + 'pop.wav'),
    ding: new Audio(base + 'oven_ding.wav'),
    burner: new Audio(base + 'burner.wav'),
  };
  sfx.pop.volume = 0.82;
  sfx.ding.volume = 0.88;
  sfx.burner.volume = 0.85;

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
  const bakeryAudio = createBakeryAudio();

  const texLoader = new THREE.TextureLoader();
  const sunsetTex = texLoader.load('assets/sky-bakery/sunset_sky.png');
  sunsetTex.colorSpace = THREE.SRGBColorSpace;

  const s = {
    macaron: false,
    cashBox: false,
    dough: false,
    inOven: false,
    baked: false,
    delivered: false,
    windSet: false,
    exit: false,
  };

  const timers = [];
  const later = (ms, fn) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  // 단서 수첩 (N키)
  const clues = [];
  const recordClue = (title, body) => {
    if (!clues.some((c) => c.title === title)) clues.push({ title, body });
  };
  const onKeyDown = (e) => {
    if (e.code === 'KeyN' && !e.repeat) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const text = clues.length
        ? '[빵집 메모 수첩]\n\n' + clues.map((c, i) => `${i + 1}. [${c.title}]\n   ${c.body}`).join('\n\n')
        : '[빵집 메모 수첩]\n\n칠판과 레시피 안내판을 보면 자동으로 기록돼요!';
      ctx.ui.note(text);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // --------------------- 1. 화사한 노을빛 빵집 조명 & 재질 ---------------------
  scene.background = new THREE.Color('#F2B886');
  scene.add(new THREE.HemisphereLight(0xfff4df, 0x9c7250, 0.95));

  [[-3.8, 2.5], [3.8, 2.5], [0.0, -3.5]].forEach(([lx, lz]) => {
    cylinder(scene, 0.22, 0.34, 0.16, mat('#E6A84C', { metalness: 0.4 }), lx, H - 0.16, lz, 14);
    const l = new THREE.PointLight(0xffe0aa, 12, 12, 1.6);
    l.position.set(lx, H - 0.35, lz);
    scene.add(l);
  });

  // 바닥 체커보드 & 따뜻한 벽지
  const checkerTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#F3E5CE';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#D9B68C';
    for (let y = 0; y < h; y += 64) {
      for (let x = 0; x < w; x += 64) {
        if (((x + y) / 64) % 2 === 0) g.fillRect(x, y, 64, 64);
      }
    }
  }, [9, 7]);

  const creamWall = mat('#F7ECD8', { roughness: 0.85 });
  const kitchenWall = mat('#E8F0E6', { roughness: 0.82 });
  const woodMat = mat('#8E5B32', { roughness: 0.72 });
  const brassMat = mat('#D2A244', { metalness: 0.65, roughness: 0.35 });
  const darkIron = mat('#363A40', { metalness: 0.55, roughness: 0.45 });

  // 바닥·천장·벽
  B.floor(X0, -1, X1, Z1, mat('#EEDAC0', { map: checkerTex, roughness: 0.85 }));
  B.floor(X0, Z0, X1, -1, mat('#C49A6C', { roughness: 0.88 })); // 테라스 나무 데크
  B.floor(X0, -1, X1, Z1, mat('#FFF6E6', { roughness: 0.9 }), H, true); // 실내는 천장 있음
  B.floor(X0, Z0, X1, -1, mat('#F4C392', { roughness: 1.0 }), H + 0.5, true); // 테라스 위 노을 하늘

  // 반짝이는 황금 밀가루 입자 (raycast 비활성화)
  const dustN = 60;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 2.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 11;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPts = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xffe49c, size: 0.06, transparent: true, opacity: 0.65 })
  );
  dustPts.raycast = () => {};
  scene.add(dustPts);

  // 외벽 & 방 칸막이
  B.wall('x', Z1, X0, X1, creamWall);
  B.wall('x', Z0, X0, X1, mat('#E8B088', { map: sunsetTex, roughness: 0.9 })); // 북쪽 노을 구름 전경
  B.wall('z', X0, Z0, Z1, creamWall);
  B.wall('z', X1, Z0, Z1, kitchenWall);
  // 빵집 홀 ↔ 오븐 주방 벽 (x = 0, 문 z = 2.5)
  B.wall('z', 0, -1, Z1, creamWall, [{ at: 2.5, w: 1.2, h: 2.25 }]);
  // 실내 ↔ 구름 테라스 벽 (z = -1, 문 x = 3.5)
  B.wall('x', -1, X0, X1, creamWall, [{ at: 3.5, w: 1.3, h: 2.25 }]);

  // --------------------- 2. 방 연결 문 2개 ---------------------
  const doorKitchen = B.door({
    axis: 'z',
    at: 2.5,
    fixed: 0,
    h: 2.2,
    material: mat('#A46C3C', { roughness: 0.7 }),
    opensTo: '+x',
    lock: { key: 'kitchenKey', lockedText: '오븐 주방 문이 잠겨 있어요. 계산대 서랍에서 열쇠를 찾아보세요!' },
  });
  doorKitchen.hinge.name = 'doorKitchen';

  const doorTerrace = B.door({
    axis: 'x',
    at: 3.5,
    fixed: -1,
    h: 2.2,
    material: mat('#6BA2B8', { roughness: 0.6 }),
    opensTo: '-z',
    lock: {
      when: () => s.delivered,
      lockedText: '구름 배달 바구니에 갓 구운 황금 크루아상을 올려두면 테라스 문이 열려요!',
    },
  });
  doorTerrace.hinge.name = 'doorTerrace';

  // ====================== 1. 빵집 홀 (x -7.5~0, z -1~6) ======================
  // 나무 카운터
  box(scene, 4.2, 0.95, 0.85, woodMat, -4.0, 0.475, 0.45);
  ctx.collider(-6.15, -1.85, 0.0, 0.92);

  // 마카롱 세트 칠판 (퍼즐 1 단서)
  const macaronBoard = B.plate(
    canvasTexture(440, 240, (g, w, h) => {
      g.fillStyle = '#243C32';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#B8844A';
      g.lineWidth = 10;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#FFF2D6';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('★ 오늘의 마카롱 추천 순서 ★', w / 2, 58);
      g.fillStyle = '#FFA4B8';
      g.fillText('1. 딸기 (분홍)', w / 2, 118);
      g.fillStyle = '#9CE08E';
      g.fillText('2. 말차 (초록)', w / 2, 162);
      g.fillStyle = '#FFE478';
      g.fillText('3. 레몬 (노랑)', w / 2, 206);
    }),
    1.3,
    0.72,
    -4.0,
    2.05,
    -0.92,
    '+z'
  );
  macaronBoard.name = 'macaronBoard';
  ctx.interact(macaronBoard, {
    prompt: () => '마카롱 칠판 보기',
    use: () => {
      recordClue('마카롱 순서', '딸기(분홍) → 말차(초록) → 레몬(노랑)');
      ctx.ui.toast('오늘의 마카롱 추천 순서가 적혀 있어요! (N키 수첩 기록됨)');
    },
  });

  // 케이크 진열장 (마카롱 퍼즐 해결 시 개방 → 황금 밀가루 포대)
  const cakeCase = B.cabinet({
    x: -6.85,
    z: 2.2,
    w: 0.72,
    h: 1.45,
    d: 0.56,
    face: '+x',
    glass: true,
    material: woodMat,
    shelves: [0.76],
    lock: { when: () => false, lockedText: '카운터 마카롱을 추천 순서대로 눌러 보세요!' },
    prompt: '케이크 진열장 열기',
  });
  const goldenFlour = new THREE.Group();
  goldenFlour.position.set(0, 0.88, 0.04);
  goldenFlour.name = 'goldenFlour';
  cylinder(goldenFlour, 0.11, 0.14, 0.24, mat('#F4E2B2', { roughness: 0.9 }), 0, 0, 0, 14);
  cylinder(goldenFlour, 0.08, 0.08, 0.04, mat('#D8A030'), 0, 0.12, 0, 12);
  hitBox(goldenFlour, 0.3, 0.34, 0.3);
  cakeCase.inside.add(goldenFlour);
  B.item(goldenFlour, {
    id: 'goldenFlour',
    name: '황금 밀가루 포대',
    icon: '🌾',
    when: () => cakeCase.isOpen,
  });

  // 퍼즐 1: 3색 마카롱 접시 (딸기 → 말차 → 레몬)
  const macSpecs = [
    { id: '레몬', color: '#F6D854', x: -4.9 },
    { id: '딸기', color: '#F27C9A', x: -4.0 },
    { id: '말차', color: '#6CC068', x: -3.1 },
  ];
  const macButtons = macSpecs.map((m) => {
    const g = new THREE.Group();
    g.position.set(m.x, 0.98, 0.55);
    scene.add(g);
    cylinder(g, 0.2, 0.17, 0.03, mat('#FFFFFF', { roughness: 0.25 }), 0, 0, 0, 18);
    cylinder(g, 0.12, 0.12, 0.06, mat(m.color, { roughness: 0.5 }), 0, 0.05, 0, 18);
    cylinder(g, 0.125, 0.125, 0.02, mat('#FFF7E6'), 0, 0.05, 0, 18);
    const lab = labelPlane(m.id, 0.28, 0.12, { bg: '#FFF8EC', color: '#3A281A', size: 60, weight: 'bold' });
    lab.position.set(0, 0.14, 0.16);
    g.add(lab);
    const hit = hitBox(g, 0.38, 0.28, 0.38);
    hit.name = 'mac_' + m.id;
    return {
      obj: hit,
      id: m.id,
      label: `${m.id} 마카롱 누르기`,
      onPress: () => {
        bakeryAudio.play('pop');
        ctx.ui.toast(`톡! ${m.id} 마카롱을 눌렀어요.`);
      },
    };
  });
  B.sequence({
    buttons: macButtons,
    answer: ['딸기', '말차', '레몬'],
    onSolve: () => {
      s.macaron = true;
      bakeryAudio.play('ding');
      cakeCase.open();
      ctx.ui.toast('띠링—! 케이크 진열장이 열렸어요! 안에 황금 밀가루 포대가 있어요.');
    },
  });

  // 퍼즐 2: 예약 주문표 + 계산대 서랍 (245 / 마스터 999 → 주방 열쇠)
  const orderBoard = B.plate(
    canvasTexture(420, 240, (g, w, h) => {
      g.fillStyle = '#FFF5DE';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#9C6B3B';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#3C2414';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[오늘의 예약 주문표]', w / 2, 54);
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.fillText('크루아상 : 2개', w / 2, 112);
      g.fillText('바게트 : 4개', w / 2, 154);
      g.fillText('식빵 : 5개', w / 2, 196);
    }),
    1.15,
    0.66,
    -7.42,
    1.85,
    4.2,
    '+x'
  );
  orderBoard.name = 'orderBoard';
  ctx.interact(orderBoard, {
    prompt: () => '예약 주문표 보기',
    use: () => {
      recordClue('예약 주문표', '크루아상 2 · 바게트 4 · 식빵 5 → 계산대 비밀번호 245');
      ctx.ui.toast('오늘 예약된 빵 개수가 적혀 있어요! (N키 수첩 기록됨)');
    },
  });

  const cashBox = B.cabinet({
    x: -1.4,
    z: 0.45,
    w: 0.64,
    h: 0.92,
    d: 0.56,
    face: '+z',
    shelves: [0.46],
    material: mat('#7A5230', { roughness: 0.7 }),
    lock: { code: ['245', '999'], title: '빵집 계산대 비밀번호' },
    prompt: '계산대 서랍 열기',
    onOpen: () => {
      s.cashBox = true;
      bakeryAudio.play('ding');
      ctx.ui.toast('딸랑—! 계산대 서랍이 열렸어요.');
    },
  });
  cashBox.door.name = 'cashBoxDoor';
  const kitchenKey = keyMesh('#E8B442', 1.25);
  kitchenKey.name = 'kitchenKey';
  kitchenKey.position.set(0, 0.52, 0.1);
  cashBox.inside.add(kitchenKey);
  B.item(kitchenKey, { id: 'kitchenKey', name: '오븐 주방 열쇠', icon: '🔑', when: () => cashBox.isOpen });

  // ====================== 2. 오븐 주방 (x 0~7.5, z -1~6) ======================
  // 조리대 (z = 5.1)
  box(scene, 4.8, 0.92, 0.9, woodMat, 3.8, 0.46, 5.15);
  ctx.collider(1.35, 6.25, 4.65, 5.65);

  // 황금 레시피 게시판
  const recipeBoard = B.plate(
    canvasTexture(460, 240, (g, w, h) => {
      g.fillStyle = '#FFF6E2';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#C8923E';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#4A2B14';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('🥐 황금 크루아상 반죽 순서 🥐', w / 2, 58);
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.fillText('1. 밀가루  →  2. 달걀', w / 2, 126);
      g.fillText('→  3. 버터  →  4. 꿀', w / 2, 174);
    }),
    1.35,
    0.7,
    3.8,
    1.88,
    5.92,
    '-z'
  );
  recipeBoard.name = 'recipeBoard';
  ctx.interact(recipeBoard, {
    prompt: () => '황금 레시피 보기',
    use: () => {
      recordClue('황금 크루아상 레시피', '반죽 순서: 밀가루 → 달걀 → 버터 → 꿀');
      ctx.ui.toast('황금 크루아상 반죽 순서가 적혀 있어요! (N키 수첩 기록됨)');
    },
  });

  // 퍼즐 3: 마법 반죽기 (밀가루 → 달걀 → 버터 → 꿀)
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(1.9, 0.95, 5.1);
  scene.add(bowlGroup);
  cylinder(bowlGroup, 0.26, 0.18, 0.18, mat('#DCE4EC', { metalness: 0.4, roughness: 0.3 }), 0, 0.09, 0, 20);
  const doughBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    mat('#F6D88C', { roughness: 0.65 })
  );
  doughBall.position.y = 0.14;
  doughBall.visible = false;
  bowlGroup.add(doughBall);

  const doughOrder = ['밀가루', '달걀', '버터', '꿀'];
  let doughStep = 0;
  const ingList = [
    { id: '달걀', color: '#FFF4DA', x: 2.95 },
    { id: '밀가루', color: '#F7EFE0', x: 3.75 },
    { id: '꿀', color: '#E8A428', x: 4.55 },
    { id: '버터', color: '#FCE268', x: 5.35 },
  ];
  ingList.forEach((ing) => {
    const g = new THREE.Group();
    g.position.set(ing.x, 0.96, 5.1);
    scene.add(g);
    cylinder(g, 0.16, 0.13, 0.14, mat(ing.color, { roughness: 0.5 }), 0, 0.07, 0, 16);
    const lab = labelPlane(ing.id, 0.32, 0.13, { bg: '#FFF8EA', color: '#3E2816', size: 62, weight: 'bold' });
    lab.position.set(0, 0.22, -0.16);
    lab.rotation.y = Math.PI;
    g.add(lab);
    const hit = hitBox(g, 0.4, 0.36, 0.4);
    hit.name = 'ing_' + ing.id;

    ctx.interact(hit, {
      prompt: () => (s.dough ? null : `${ing.id} 넣기`),
      use: () => {
        if (s.dough) return;
        if (ing.id === '밀가루' && !ctx.inv.has('goldenFlour')) {
          sound.play('wrong');
          ctx.ui.toast('황금 밀가루 포대가 필요해요! 빵집 홀 마카롱 진열장에서 먼저 챙겨 오세요.');
          return;
        }
        if (doughOrder[doughStep] === ing.id) {
          if (ing.id === '밀가루') ctx.inv.remove('goldenFlour');
          doughStep += 1;
          doughBall.visible = true;
          doughBall.scale.setScalar(0.55 + doughStep * 0.2);
          bakeryAudio.play('pop');
          ctx.ui.toast(`몽글몽글— ${ing.id}을(를) 넣었어요! (${doughStep}/4)`);
          if (doughStep === doughOrder.length) {
            s.dough = true;
            bakeryAudio.play('ding');
            ctx.inv.add({ id: 'croissantDough', icon: '🥐', name: '황금 크루아상 반죽' });
            ctx.ui.toast('황금 크루아상 반죽 완성! 이제 동쪽 벽 마법 오븐에서 180°C로 구워 보세요.');
          }
        } else {
          doughStep = 0;
          doughBall.visible = false;
          sound.play('wrong');
          ctx.ui.toast('순서가 달라요! 레시피(밀가루 → 달걀 → 버터 → 꿀)를 확인해 보세요.');
        }
      },
    });
  });

  // 퍼즐 4: 마법 오븐 (x = 6.9, z = 2.0) — 반죽 넣기 + 온도 레버(▲▲▼ = 180°C)
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(6.9, 0.65, 2.0);
  ovenGroup.rotation.y = -Math.PI / 2;
  scene.add(ovenGroup);
  box(ovenGroup, 1.25, 1.3, 0.9, darkIron, 0, 0, 0);
  const ovenGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.56),
    new THREE.MeshBasicMaterial({ color: '#3A261C' })
  );
  ovenGlow.position.set(0, 0.14, 0.456);
  ovenGroup.add(ovenGlow);
  ctx.collider(6.35, 7.45, 1.35, 2.65);

  const ovenHit = hitBox(ovenGroup, 1.3, 1.35, 1.0);
  ovenHit.name = 'magicOven';
  ctx.interact(ovenHit, {
    prompt: () => {
      if (s.baked) return null;
      if (!s.inOven) return '오븐에 크루아상 반죽 넣기';
      return '오븐 확인 (옆 온도 레버로 180°C 맞추기)';
    },
    use: () => {
      if (s.baked) return;
      if (!s.inOven) {
        if (!ctx.inv.has('croissantDough')) {
          sound.play('click');
          ctx.ui.toast('먼저 조리대에서 황금 크루아상 반죽을 만들어 오세요!');
          return;
        }
        ctx.inv.remove('croissantDough');
        s.inOven = true;
        ovenGlow.material.color.set('#E88632');
        bakeryAudio.play('pop');
        ctx.ui.toast('반죽을 오븐에 넣었어요! 옆 온도 레버로 180°C(▲▲▼)를 맞춰 주세요.');
      } else {
        ctx.ui.toast('옆 온도 레버 1·2번을 올리고(▲) 3번을 내리면(▼) 180°C로 구워져요!');
      }
    },
  });

  // 오븐 온도 안내판 + 레버 3개 (1▲, 2▲, 3▼)
  const ovenGuide = B.plate(
    canvasTexture(400, 200, (g, w, h) => {
      g.fillStyle = '#FFF5DE';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#B87436';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#3C2414';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[마법 오븐 180°C 설정]', w / 2, 58);
      g.fillText('1번 ▲ · 2번 ▲ · 3번 ▼', w / 2, 126);
    }),
    0.95,
    0.48,
    7.42,
    2.12,
    0.5,
    '-x'
  );
  ctx.interact(ovenGuide, {
    prompt: () => '오븐 온도표 보기',
    use: () => {
      recordClue('마법 오븐 180°C', '온도 레버: 1번 올림(▲) · 2번 올림(▲) · 3번 내림(▼)');
      ctx.ui.toast('180°C 레버 조합이 적혀 있어요! (N키 수첩 기록됨)');
    },
  });

  const ovenPanel = new THREE.Group();
  ovenPanel.position.set(7.4, 1.38, 0.5);
  ovenPanel.rotation.y = -Math.PI / 2;
  scene.add(ovenPanel);
  box(ovenPanel, 0.84, 0.52, 0.04, darkIron, 0, 0, -0.02, false);
  B.levers({
    parent: ovenPanel,
    z: 0.02,
    answer: [true, true, false],
    labels: ['1', '2', '3'],
    onSolve: () => {
      if (!s.inOven) {
        s.inOven = true;
        if (ctx.inv.has('croissantDough')) ctx.inv.remove('croissantDough');
      }
      s.baked = true;
      ovenGlow.material.color.set('#FFD866');
      bakeryAudio.play('ding');
      ctx.inv.add({ id: 'goldenCroissant', icon: '🥐', name: '황금 크루아상' });
      ctx.ui.toast('띠링—! 노릇노릇 황금 크루아상이 완성됐어요! 테라스 문 앞 배달 바구니에 올려두세요.');
    },
  });

  // 퍼즐 5: 테라스 문 앞 구름 배달 바구니 (황금 크루아상 올리면 테라스 문 개방!)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(2.15, 0.5, -0.55);
  scene.add(basketGroup);
  box(basketGroup, 0.62, 0.9, 0.52, woodMat, 0, -0.05, 0);
  cylinder(basketGroup, 0.24, 0.2, 0.14, mat('#C89452', { roughness: 0.85 }), 0, 0.46, 0, 14);
  const placedBread = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.048, 10, 16, Math.PI * 1.25),
    mat('#E29834', { roughness: 0.55 })
  );
  placedBread.rotation.x = Math.PI / 2;
  placedBread.position.y = 0.54;
  placedBread.visible = false;
  basketGroup.add(placedBread);
  ctx.collider(1.8, 2.5, -0.85, -0.25);

  const basketHit = hitBox(basketGroup, 0.72, 1.15, 0.62);
  basketHit.name = 'deliveryBasket';
  ctx.interact(basketHit, {
    prompt: () => (s.delivered ? null : '배달 바구니에 황금 크루아상 올리기'),
    use: () => {
      if (s.delivered) return;
      if (!ctx.inv.has('goldenCroissant')) {
        sound.play('click');
        ctx.ui.toast('갓 구운 황금 크루아상을 올려두면 무게가 맞아 테라스 문이 열려요!');
        return;
      }
      ctx.inv.remove('goldenCroissant');
      s.delivered = true;
      placedBread.visible = true;
      bakeryAudio.play('ding');
      doorTerrace.open();
      ctx.ui.toast('찰칵—! 황금 크루아상 향기와 함께 구름 옥상 테라스 문이 열렸어요!');
    },
  });

  // ====================== 3. 구름 옥상 테라스 · 하늘 열기구 (x -7.5~7.5, z -6~-1) ======================
  // 둥실둥실 떠 있는 3D 알록달록 하늘 열기구!
  const balloon = new THREE.Group();
  balloon.position.set(-2.6, 0.0, -3.9);
  scene.add(balloon);
  // 바구니
  box(balloon, 1.15, 0.85, 1.15, mat('#A46E38', { roughness: 0.85 }), 0, 0.45, 0);
  // 밧줄 4개
  [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(([rx, rz]) => {
    cylinder(balloon, 0.018, 0.018, 1.25, mat('#D8C094'), rx, 1.45, rz, 6);
  });
  // 알록달록 열기구 풍선 (스트라이프 텍스처)
  const balloonTex = canvasTexture(512, 256, (g, w, h) => {
    const cols = ['#F06868', '#FFF4DC', '#F4B844', '#62B8D8', '#FFF4DC', '#84C878'];
    const sw = w / cols.length;
    cols.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(i * sw, 0, sw + 1, h);
    });
  });
  const envSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 24, 18),
    mat('#FFFFFF', { map: balloonTex, roughness: 0.65 })
  );
  envSphere.scale.set(1, 1.15, 1);
  envSphere.position.y = 3.25;
  balloon.add(envSphere);

  // 버너 불꽃 (점화 시 활활!)
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.48, 12),
    new THREE.MeshBasicMaterial({ color: '#FF9A28' })
  );
  flameMesh.position.y = 1.38;
  flameMesh.visible = false;
  balloon.add(flameMesh);
  ctx.collider(-3.3, -1.9, -4.6, -3.2);

  // 퍼즐 6-A: 풍향계 안내판 + 풍향 휠 (북 → 동 → 남 → 서(W)!)
  const windSign = B.plate(
    canvasTexture(420, 200, (g, w, h) => {
      g.fillStyle = '#FFF5DE';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#52869C';
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#243844';
      g.font = "bold 26px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('[열기구 이륙 안내]', w / 2, 56);
      g.fillText('노을이 지는 서쪽(W)으로', w / 2, 114);
      g.fillText('풍향 깃발을 맞춘 뒤 점화하세요!', w / 2, 158);
    }),
    1.15,
    0.56,
    0.4,
    1.62,
    -5.85,
    '+z'
  );
  ctx.interact(windSign, {
    prompt: () => '이륙 안내판 보기',
    use: () => {
      recordClue('열기구 이륙 안내', '풍향 깃발을 서쪽(W)으로 맞추고 열기구 버너 점화');
      ctx.ui.toast('노을이 지는 서쪽(W)으로 풍향 깃발을 맞추라고 적혀 있어요!');
    },
  });

  const windDirs = ['북 (N)', '동 (E)', '남 (S)', '서 (W)'];
  let windIdx = 0;
  const windGroup = new THREE.Group();
  windGroup.position.set(0.4, 1.0, -4.2);
  scene.add(windGroup);
  cylinder(windGroup, 0.06, 0.08, 1.2, brassMat, 0, -0.4, 0, 12);
  const windArrow = new THREE.Group();
  windArrow.position.y = 0.25;
  windGroup.add(windArrow);
  box(windArrow, 0.06, 0.06, 0.65, mat('#E05848'), 0, 0, 0);
  const windLabMat = new THREE.MeshBasicMaterial({ map: null });
  const updateWindLab = () => {
    windLabMat.map = canvasTexture(240, 96, (g, w, h) => {
      g.fillStyle = windIdx === 3 ? '#225838' : '#243844';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#E8C670';
      g.lineWidth = 6;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#FFF6E0';
      g.font = "bold 38px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(windDirs[windIdx], w / 2, h / 2);
    });
    windLabMat.needsUpdate = true;
  };
  updateWindLab();
  const windLab = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.22), windLabMat);
  windLab.position.set(0, 0.52, 0);
  windGroup.add(windLab);
  const windHit = hitBox(windGroup, 0.72, 1.35, 0.72);
  windHit.name = 'windWheel';
  ctx.interact(windHit, {
    prompt: () => (s.windSet ? null : '풍향 깃발 돌리기'),
    use: () => {
      if (s.windSet) return;
      windIdx = (windIdx + 1) % 4;
      windArrow.rotation.y -= Math.PI / 2;
      updateWindLab();
      bakeryAudio.play('pop');
      if (windIdx === 3) {
        s.windSet = true;
        bakeryAudio.play('ding');
        ctx.ui.toast('서쪽(W) 노을 바람에 딱 맞췄어요! 이제 열기구 버너를 점화하세요!');
      } else {
        ctx.ui.toast(`풍향 깃발: ${windDirs[windIdx]}`);
      }
    },
  });

  // 퍼즐 6-B: 열기구 버너 점화기 → 탈출!
  const burnerBtn = box(scene, 0.36, 1.1, 0.36, brassMat, -1.25, 0.55, -3.9);
  burnerBtn.name = 'balloonBurner';
  cylinder(scene, 0.11, 0.11, 0.08, mat('#E64838'), -1.25, 1.14, -3.9, 14);
  ctx.collider(-1.48, -1.02, -4.12, -3.68);
  ctx.interact(burnerBtn, {
    prompt: () => (s.exit ? null : '열기구 버너 점화하기'),
    use: () => {
      if (!s.windSet) {
        sound.play('click');
        ctx.ui.toast('먼저 옆의 풍향 깃발을 노을이 지는 서쪽(W)으로 맞춰 주세요!');
        return;
      }
      s.exit = true;
      flameMesh.visible = true;
      bakeryAudio.play('burner');
      sound.play('clear');
      ctx.ui.toast('화르륵—! 열기구가 황금빛 구름 너머로 힘차게 떠올라요!');
      later(1100, () => ctx.finish());
    },
  });

  ctx.setGoal('마법사의 옥상 빵집에서 황금 크루아상을 굽고 열기구를 띄우세요! (N키: 수첩)');

  let tAcc = 0;
  return {
    hint() {
      if (!s.macaron) return '빵집 홀 칠판을 보고 딸기 → 말차 → 레몬 순서대로 마카롱을 눌러 진열장을 열어 보세요.';
      if (!s.cashBox) return '벽의 예약 주문표(크루아상 2 · 바게트 4 · 식빵 5)를 보고 계산대에 245를 입력해 보세요.';
      if (!s.dough) return '오븐 주방에서 밀가루 → 달걀 → 버터 → 꿀 순서대로 재료를 넣어 황금 크루아상 반죽을 만드세요.';
      if (!s.baked) return '오븐에 반죽을 넣고 옆 온도 레버 1·2번을 올리고(▲) 3번을 내려(▼) 180°C로 구워 보세요.';
      if (!s.delivered) return '완성된 황금 크루아상을 테라스 문 앞 배달 바구니에 올려두면 문이 열려요!';
      if (!s.windSet) return '옥상 테라스 풍향 깃발을 노을이 지는 서쪽(W)이 될 때까지 돌려 보세요.';
      return '열기구 옆 빨간 버너 점화기를 누르면 하늘로 출발해요!';
    },
    update(dt) {
      tAcc += dt;
      // 열기구 둥실둥실 + 탈출 시 상승!
      balloon.position.y = s.exit ? balloon.position.y + dt * 1.4 : Math.sin(tAcc * 1.6) * 0.08;
      if (flameMesh.visible) {
        flameMesh.scale.setScalar(0.9 + Math.sin(tAcc * 28) * 0.16);
      }
      // 황금 밀가루 입자 반짝임 상승
      const attr = dustGeo.attributes.position;
      for (let i = 0; i < dustN; i++) {
        let y = attr.getY(i) + dt * 0.08;
        if (y > H - 0.15) y = 0.25;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      timers.forEach(clearTimeout);
      bakeryAudio.stop();
    },
  };
}
