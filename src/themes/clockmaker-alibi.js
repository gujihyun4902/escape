// 사라진 시계공의 밀실 — 본격 두뇌 회전 밀실 추리 & 감동 반전 테마 (공포 없음 · 난이도: 상 · 3구역 · 6단계 추리)
// 100% 저작권 없는 자체 제작 느와르 재즈 피아노+빗소리 BGM · 알리바이 거짓말 간파 · UV 형광 잉크 ·
// 전등 소등 야광 책 트릭 · 숨겨진 비밀 아틀리에 개방 · 뭉클한 반전 엔딩!
//
// 퍼즐 순서와 정답 (테스터 마스터 키: 4자리 9999 / 3자리 999):
//  1. 응접실 거짓말쟁이 찾기: 벽난로(식음) + 찻잔(차가운 레몬티) ↔ 윤서연 진술("따뜻한 난로 앞 홍차") 모순!
//     → 추리 보드에서 '윤서연' 지목 → 자외선(UV) 손전등 획득
//  2. 응접실 빈 액자에 UV 손전등 비추기 → 형광 메모("거짓말쟁이 제외, 진실 말한 2명의 알리바이 '분'을 빠른 순서대로")
//     → 강도윤(9:20) + 하유진(9:45) → 서재 문 비밀번호 2045 (마스터 9999)
//  3. 시계공의 서재 전등 스위치 끄기 → 어둠 속에서 북쪽 책장의 책 6권 중 2·4·6번 책이 푸른 야광으로 발광!
//  4. 빛나는 야광 책 3권(2번 → 4번 → 6번)을 왼쪽부터 순서대로 당기기 → 북쪽 책장 비밀 문 개방!
//  5. 숨겨진 비밀 아틀리에: 할아버지의 편지 + 손녀 하유진 진술서(생일 7월 19일) → 회중시계 보관함 719 (마스터 999)
//     → 별빛 회중시계 획득
//  6. 비밀 통로 출구 문 열기 → 사건 해결 & 감동 엔딩 탈출!

import { canvasTexture, mat, box, cylinder, hitBox, labelPlane } from '../kit.js';
import { builder, paperMesh } from '../build.js';

const H = 3.2;
const X0 = -8.0, X1 = 8.0, Z0 = -6.5, Z1 = 5.5;

const ROOMS = [
  { name: '저택 응접실', x0: -8.0, x1: 0.0, z0: -0.5, z1: 5.5 },
  { name: '시계공의 서재', x0: 0.0, x1: 8.0, z0: -0.5, z1: 5.5 },
  { name: '숨겨진 비밀 아틀리에', x0: 0.0, x1: 8.0, z0: -6.5, z1: -0.5 },
];

export default {
  id: 'clockmaker-alibi',
  level: '상',
  name: '사라진 시계공의 밀실',
  desc: '추리 · 감동 · 공포 없음 · 거짓말 찾기·UV 트릭·비밀 방 발견 · 구역 3개 · 20~35분',
  author: '비 오는 밤의 탐정',
  ready: true,
  scary: false,
  goal: '세 명의 알리바이 속 거짓말을 찾고 사라진 별빛 회중시계의 진실을 밝혀내기',
  ambient: 'study',
  maxHints: 5,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -4.2, z: 4.0, yaw: 0 },
  rooms: ROOMS,
  build,
};

// =====================================================================
// 자체 제작 느와르 재즈 피아노 + 빗소리 BGM & 추리 효과음 (저작권 없음)
// =====================================================================
function createNoirAudio() {
  const base = 'assets/clockmaker-alibi/';
  const bgm = new Audio(base + 'bgm.wav');
  bgm.loop = true;
  bgm.volume = 0.56;

  const sfx = {
    clue: new Audio(base + 'clue_ding.wav'),
    slide: new Audio(base + 'secret_slide.wav'),
    gavel: new Audio(base + 'gavel.wav'),
  };
  sfx.clue.volume = 0.85;
  sfx.slide.volume = 0.88;
  sfx.gavel.volume = 0.9;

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
  const noirAudio = createNoirAudio();

  const s = {
    liarFound: false,
    uvRevealed: false,
    studyOpen: false,
    lightsOff: false,
    secretOpen: false,
    watchTaken: false,
    exit: false,
  };

  const timers = [];
  const later = (ms, fn) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  // 탐정 단서 수첩 (N키)
  const clues = [];
  const recordClue = (title, body) => {
    if (!clues.some((c) => c.title === title)) clues.push({ title, body });
  };
  const onKeyDown = (e) => {
    if (e.code === 'KeyN' && !e.repeat) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const text = clues.length
        ? '[탐정 사건 수첩]\n\n' + clues.map((c, i) => `${i + 1}. [${c.title}]\n   ${c.body}`).join('\n\n')
        : '[탐정 사건 수첩]\n\n용의자 진술서와 현장 증거를 조사하면 자동으로 기록돼요.';
      ctx.ui.note(text);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // --------------------- 1. 비 오는 밤 저택 조명 & 고급 목재 재질 ---------------------
  scene.background = new THREE.Color('#0E131D');
  const hemi = new THREE.HemisphereLight(0xd8c8a8, 0x261c16, 0.58);
  scene.add(hemi);

  // 응접실 따뜻한 샹들리에
  const parlorLight = new THREE.PointLight(0xffd296, 13, 13, 1.5);
  parlorLight.position.set(-4.0, H - 0.35, 2.5);
  scene.add(parlorLight);
  cylinder(scene, 0.25, 0.32, 0.14, mat('#C49A48', { metalness: 0.6 }), -4.0, H - 0.14, 2.5, 16);

  // 서재 천장 조명 (스위치로 끄고 켤 수 있어요!)
  const studyLight = new THREE.PointLight(0xffd6a0, 13, 13, 1.5);
  studyLight.position.set(4.0, H - 0.35, 2.5);
  scene.add(studyLight);
  const studyBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#FFE6B0' })
  );
  studyBulb.position.set(4.0, H - 0.2, 2.5);
  scene.add(studyBulb);

  // 비밀 아틀리에 은은한 별빛 조명
  const atelierLight = new THREE.PointLight(0x8cb8ff, 9.5, 12, 1.5);
  atelierLight.position.set(4.0, H - 0.35, -3.5);
  scene.add(atelierLight);

  const woodFloorTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3E2A1E';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2E1E15';
    for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3);
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
  }, [8, 6]);

  const wallpaperTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#2A3634';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#222D2B';
    for (let x = 0; x < w; x += 24) g.fillRect(x, 0, 6, h);
    g.fillStyle = '#4A3424';
    g.fillRect(0, h - 54, w, 54);
  }, [6, 1]);

  const starCeilTex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#091224';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const sx = (i * 97) % w;
      const sy = (i * 151) % h;
      const r = (i % 5 === 0) ? 2.6 : 1.3;
      g.fillStyle = i % 7 === 0 ? '#FFE29A' : '#B8D8FF';
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
    }
    // 7월의 별자리 선 (감동 연출)
    g.strokeStyle = 'rgba(170,210,255,0.45)';
    g.lineWidth = 2;
    g.beginPath();
    [[140, 180], [210, 150], [270, 210], [340, 190], [380, 260], [300, 310]].forEach(([x, y], i) => {
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
  });

  const wallParlor = mat('#32403D', { map: wallpaperTex, roughness: 0.88 });
  const wallStudy = mat('#3A2B24', { roughness: 0.85 });
  const wallAtelier = mat('#1A2436', { roughness: 0.85 });
  const darkWood = mat('#4E3322', { roughness: 0.72 });
  const brassMat = mat('#C89E44', { metalness: 0.72, roughness: 0.32 });

  // 바닥·천장·벽
  B.floor(X0, -0.5, X1, Z1, mat('#4E3626', { map: woodFloorTex, roughness: 0.82 }));
  B.floor(0.0, Z0, X1, -0.5, mat('#242E42', { roughness: 0.85 }));
  B.floor(X0, -0.5, X1, Z1, mat('#2A221C', { roughness: 0.92 }), H, true);
  B.floor(0.0, Z0, X1, -0.5, mat('#16243E', { map: starCeilTex, emissive: new THREE.Color('#223a66'), emissiveMap: starCeilTex, emissiveIntensity: 0.7 }), H, true);

  // 외벽 & 구역 분할
  B.wall('x', Z1, X0, X1, wallParlor);
  B.wall('x', -0.5, X0, 0, wallParlor);
  B.wall('z', X0, -0.5, Z1, wallParlor);
  B.wall('z', X1, Z0, Z1, wallStudy);
  B.wall('z', 0, Z0, -0.5, wallAtelier);
  B.wall('x', Z0, 0, X1, wallAtelier, [{ at: 4.0, w: 1.2, h: 2.25 }]); // 비밀 아틀리에 북쪽 최종 출구

  // 응접실 ↔ 서재 벽 (x = 0, 문 z = 2.5)
  B.wall('z', 0, -0.5, Z1, wallParlor, [{ at: 2.5, w: 1.2, h: 2.25 }]);
  // 서재 ↔ 숨겨진 비밀 아틀리에 벽 (z = -0.5, 비밀 책장 문 x = 4.0)
  B.wall('x', -0.5, 0, X1, wallStudy, [{ at: 4.0, w: 1.35, h: 2.25 }]);

  // --------------------- 2. 방 연결 문 3개 ---------------------
  // 서재 문: 비밀번호 2045 (마스터 9999)
  const doorStudy = B.door({
    axis: 'z',
    at: 2.5,
    fixed: 0,
    h: 2.2,
    material: mat('#5B3A24', { roughness: 0.7 }),
    opensTo: '+x',
    lock: { code: ['2045', '9999'], title: '시계공의 서재 잠금장치 (4자리)' },
    onOpen: () => {
      s.studyOpen = true;
      noirAudio.play('clue');
      ctx.ui.toast('철컥—! 진실 말한 두 사람의 시각이 맞아떨어지며 서재 문이 열렸어요.');
    },
  });
  doorStudy.hinge.name = 'doorStudy';

  // 서재 북쪽 비밀 책장 문 (야광 책 3권 당기면 열림!)
  const doorSecret = B.door({
    axis: 'x',
    at: 4.0,
    fixed: -0.5,
    w: 1.35,
    h: 2.25,
    material: mat('#4A2E1E', { roughness: 0.78 }),
    opensTo: '-z',
    lock: {
      when: () => s.secretOpen,
      lockedText: '거대한 책장 뒤로 숨겨진 공간이 느껴져요. 서재 일기장을 먼저 읽어 보세요.',
    },
  });
  doorSecret.hinge.name = 'doorSecret';

  // 최종 비밀 통로 출구 (별빛 회중시계 챙기면 탈출!)
  const exitDoor = B.door({
    axis: 'x',
    at: 4.0,
    fixed: Z0,
    w: 1.2,
    h: 2.25,
    material: mat('#2C4462', { metalness: 0.35, roughness: 0.5 }),
    opensTo: '-z',
    lock: {
      when: () => s.watchTaken,
      lockedText: '아직 별빛 회중시계를 챙기지 않았어요. 작업대 보관함을 먼저 열어 보세요.',
    },
    onOpen: () => {
      s.exit = true;
      noirAudio.play('gavel');
      sound.play('clear');
      ctx.ui.toast('윤서연의 거짓말이 밝혀졌고, 할아버지의 20년 된 선물이 유진에게 무사히 전해졌어요!');
      later(1200, () => ctx.finish());
    },
  });
  exitDoor.hinge.name = 'exitDoor';

  // ====================== 1. 저택 응접실 (x -8~0, z -0.5~5.5) ======================
  // 중앙 원목 탁자 + 진술서 3장 + 차가운 레몬 아이스티 찻잔
  box(scene, 2.2, 0.74, 1.15, darkWood, -4.0, 0.37, 2.3);
  ctx.collider(-5.15, -2.85, 1.68, 2.92);

  const stmts = [
    {
      name: 'stmt_강도윤',
      title: '강도윤 진술서',
      x: -4.7,
      z: 2.35,
      text: '[용의자 1 · 조수 강도윤의 진술]\n\n"밤 9시 20분쯤 응접실을 지나갔어요.\n창밖엔 비가 내리고 있었고,\n우산꽂이에 우산 하나가 비어 있더군요."',
      clue: '9시 20분 — 우산꽂이 우산 1개 비어 있음 (현장과 일치)',
    },
    {
      name: 'stmt_윤서연',
      title: '윤서연 진술서',
      x: -4.0,
      z: 2.35,
      text: '[용의자 2 · 골동품상 윤서연의 진술]\n\n"밤 9시 00분 정각에 응접실에 들어와\n활활 타오르는 벽난로 불을 쬐며\n따뜻한 홍차를 마셨어요. 찻잔은 탁자에 그대로 두었죠."',
      clue: '9시 00분 — 타오르는 벽난로 앞에서 따뜻한 홍차를 마셨다고 주장',
    },
    {
      name: 'stmt_하유진',
      title: '하유진 진술서',
      x: -3.3,
      z: 2.35,
      text: '[용의자 3 · 손녀 하유진의 진술]\n\n"밤 9시 45분쯤 할아버지와 통화했어요.\n제 20번째 생일인 7월 19일이 다가오는데,\n가장 아끼는 건 시계가 아니라 네가 태어난 날의 별빛이라고 하셨어요."',
      clue: '9시 45분 — 손녀 생일은 7월 19일 (할아버지와의 통화)',
    },
  ];
  stmts.forEach((st) => {
    const p = paperMesh(st.title, st.x, 0.748, st.z, 0.04, '#F4EBD6', 0.32, 0.24);
    p.name = st.name;
    scene.add(p);
    B.readable(p, `${st.title} 읽기`, st.text, () => recordClue(st.title, st.clue));
  });

  // 현장 증거 1: 탁자 위 차가운 레몬 아이스티 찻잔
  const teaCup = new THREE.Group();
  teaCup.position.set(-4.0, 0.76, 1.95);
  scene.add(teaCup);
  cylinder(teaCup, 0.065, 0.05, 0.1, mat('#E8ECEE', { roughness: 0.25 }), 0, 0.05, 0, 14);
  cylinder(teaCup, 0.055, 0.055, 0.02, mat('#D8C858'), 0, 0.095, 0, 12); // 레몬 조각
  const teaHit = hitBox(teaCup, 0.28, 0.24, 0.28);
  teaHit.name = 'teaCup';
  ctx.interact(teaHit, {
    prompt: () => '탁자 위 찻잔 조사하기',
    use: () => {
      recordClue('증거 · 탁자 찻잔', '따뜻한 홍차가 아니라 얼음이 녹은 차가운 레몬 아이스티!');
      ctx.ui.toast('만져 보니 얼음이 녹은 차가운 레몬 아이스티예요! 따뜻한 홍차가 아니에요.');
    },
  });

  // 현장 증거 2: 서쪽 벽 차갑게 식은 벽난로
  const fireplace = new THREE.Group();
  fireplace.position.set(-7.55, 0.75, 2.5);
  scene.add(fireplace);
  box(fireplace, 0.7, 1.5, 1.8, mat('#48423E', { roughness: 0.9 }), 0, 0, 0);
  box(fireplace, 0.4, 0.9, 1.1, mat('#161414', { roughness: 1.0 }), 0.22, -0.25, 0);
  ctx.collider(-7.95, -7.1, 1.55, 3.45);
  const fireHit = hitBox(fireplace, 0.9, 1.5, 1.8);
  fireHit.name = 'fireplace';
  ctx.interact(fireHit, {
    prompt: () => '벽난로 조사하기',
    use: () => {
      recordClue('증거 · 벽난로', '불을 피운 흔적 없이 차가운 재만 남아 있음!');
      ctx.ui.toast('벽난로 안은 얼음장처럼 차갑게 식어 있어요. 오늘 밤엔 불을 피운 적이 없네요!');
    },
  });

  // 현장 증거 3: 우산꽂이 (우산 3자리 중 2개만 꽂힘)
  const umbStand = new THREE.Group();
  umbStand.position.set(-1.1, 0.35, 4.7);
  scene.add(umbStand);
  cylinder(umbStand, 0.18, 0.16, 0.65, brassMat, 0, 0, 0, 14);
  cylinder(umbStand, 0.02, 0.02, 0.9, mat('#2C3C54'), -0.05, 0.25, 0, 8);
  cylinder(umbStand, 0.02, 0.02, 0.9, mat('#542C34'), 0.06, 0.25, 0.03, 8);
  const umbHit = hitBox(umbStand, 0.45, 1.0, 0.45);
  umbHit.name = 'umbrellaStand';
  ctx.interact(umbHit, {
    prompt: () => '우산꽂이 조사하기',
    use: () => {
      recordClue('증거 · 우산꽂이', '우산 3개 중 2개만 꽂혀 있음 (1개 비어 있음)');
      ctx.ui.toast('우산 3개 자리 중 2개만 꽂혀 있어요. 강도윤의 진술과 일치하네요.');
    },
  });

  // 퍼즐 1: 북쪽 벽 추리 보드 (거짓말쟁이 윤서연 지목 → UV 손전등 획득!)
  const boardBg = B.plate(
    canvasTexture(480, 160, (g, w, h) => {
      g.fillStyle = '#241B14';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#B89048';
      g.lineWidth = 8;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#F6E8CC';
      g.font = "bold 28px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('🔍 사건 추리 보드 — 거짓말한 용의자는?', w / 2, 62);
      g.font = "22px 'Gowun Dodum', sans-serif";
      g.fillStyle = '#D2BE98';
      g.fillText('현장 증거와 모순되는 진술을 한 인물을 지목하세요', w / 2, 114);
    }),
    1.7,
    0.56,
    -4.0,
    2.18,
    -0.42,
    '+z'
  );
  boardBg.name = 'deductionBoard';

  const suspects = [
    { name: '강도윤', x: -4.75, liar: false, msg: '강도윤의 진술(우산 1개 비어 있음)은 현장과 일치해요!' },
    { name: '윤서연', x: -4.0, liar: true },
    { name: '하유진', x: -3.25, liar: false, msg: '하유진의 진술에는 현장과 모순되는 점이 없어요.' },
  ];
  suspects.forEach((sp) => {
    const btn = new THREE.Group();
    btn.position.set(sp.x, 1.52, -0.4);
    scene.add(btn);
    box(btn, 0.54, 0.24, 0.05, brassMat, 0, 0, 0);
    const lab = labelPlane(sp.name, 0.48, 0.18, { bg: '#221C18', color: '#F6E8CC', size: 68, weight: 'bold' });
    lab.position.set(0, 0, 0.03);
    btn.add(lab);
    const hit = hitBox(btn, 0.58, 0.3, 0.16);
    hit.name = 'suspect_' + sp.name;

    ctx.interact(hit, {
      prompt: () => (s.liarFound ? null : `거짓말쟁이로 '${sp.name}' 지목하기`),
      use: () => {
        if (s.liarFound) return;
        if (sp.liar) {
          s.liarFound = true;
          noirAudio.play('clue');
          ctx.inv.add({ id: 'uvLight', icon: '🔦', name: '자외선(UV) 손전등' });
          recordClue('추리 성공 · 거짓말쟁이', '윤서연(9:00)이 거짓말! 진실 말한 사람은 강도윤(9:20)과 하유진(9:45)');
          ctx.ui.toast('정답! 벽난로는 식어 있고 찻잔은 차가웠어요! 보드 아래에서 자외선(UV) 손전등을 얻었어요.');
        } else {
          sound.play('wrong');
          ctx.ui.toast(sp.msg);
        }
      },
    });
  });

  // 퍼즐 2: 빈 캔버스 액자 (UV 손전등으로 비추면 형광 단서 출현!)
  const uvCanvasMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(440, 260, (g, w, h) => {
      g.fillStyle = '#E8E0CE';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8C6838';
      g.lineWidth = 12;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#C6BCA8';
      g.font = "24px 'Gowun Dodum', sans-serif";
      g.textAlign = 'center';
      g.fillText('(아무것도 그려지지 않은 빈 액자)', w / 2, h / 2);
    }),
    roughness: 0.8,
  });
  const uvRevealedTex = canvasTexture(440, 260, (g, w, h) => {
    g.fillStyle = '#18102A';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8B5CF6';
    g.lineWidth = 10;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#C4B5FD';
    g.font = "bold 24px 'Gowun Dodum', sans-serif";
    g.textAlign = 'center';
    g.fillText('[UV 형광 메모 · 서재 비밀번호]', w / 2, 54);
    g.fillStyle = '#67E8F9';
    g.font = "bold 24px 'Gowun Dodum', sans-serif";
    g.fillText('거짓말한 자를 제외하고,', w / 2, 114);
    g.fillText('진실을 말한 두 사람의 알리바이', w / 2, 156);
    g.fillText("'분(分)'을 빠른 순서대로 이어 붙여라", w / 2, 198);
  });

  const uvFrame = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.74), uvCanvasMat);
  uvFrame.position.set(-1.6, 1.75, -0.42);
  uvFrame.name = 'uvCanvas';
  scene.add(uvFrame);
  hitBox(uvFrame, 1.32, 0.82, 0.2);
  ctx.interact(uvFrame, {
    prompt: () => (s.uvRevealed ? 'UV 형광 메모 다시 보기' : '빈 액자 살펴보기'),
    use: () => {
      if (!s.uvRevealed) {
        if (!ctx.inv.has('uvLight')) {
          sound.play('click');
          ctx.ui.toast('평범한 빈 액자처럼 보이지만 특수 잉크 흔적이 있어요. 자외선(UV) 손전등이 필요해요!');
          return;
        }
        s.uvRevealed = true;
        uvCanvasMat.map = uvRevealedTex;
        uvCanvasMat.emissive = new THREE.Color('#3B1D7A');
        uvCanvasMat.emissiveMap = uvRevealedTex;
        uvCanvasMat.emissiveIntensity = 0.85;
        uvCanvasMat.needsUpdate = true;
        noirAudio.play('clue');
        recordClue('UV 형광 메모', "거짓말쟁이 제외, 진실 말한 2명의 알리바이 '분'을 빠른 순서대로 → 20 + 45 = 2045");
        ctx.ui.toast('자외선을 비추자 숨겨진 형광 메모가 떠올랐어요! (N키 수첩 기록됨)');
      } else {
        ctx.ui.toast("진실 말한 두 사람(강도윤 9:20, 하유진 9:45)의 '분'을 빠른 순서대로 이어 붙여 보세요!");
      }
    },
  });

  // ====================== 2. 시계공의 서재 (x 0~8, z -0.5~5.5) ======================
  // 서재 책상 + 시계공의 일기장
  box(scene, 1.8, 0.76, 0.9, darkWood, 4.2, 0.38, 3.8);
  ctx.collider(3.25, 5.15, 3.3, 4.3);
  const diaryNote = paperMesh('시계공의 일기장', 4.2, 0.77, 3.8, -0.08, '#F2E6CC', 0.34, 0.24);
  diaryNote.name = 'diaryNote';
  scene.add(diaryNote);
  B.readable(
    diaryNote,
    '시계공의 일기장 읽기',
    '[시계공 하민수의 일기]\n\n누군가 별빛 회중시계를 노리고 있다.\n벽의 전등 스위치를 눌러 서재의 불을 끄고\n어둠 속에서 북쪽 책장을 보아라.\n\n푸른 별빛으로 빛나는 책 세 권을\n왼쪽부터 차례대로 당기면,\n나의 비밀 아틀리에가 열릴 것이다.',
    () => recordClue('시계공의 일기장', '서재 불을 끄면 북쪽 책장에서 빛나는 야광 책 3권을 왼쪽부터 순서대로 당기기')
  );

  // 퍼즐 3: 서재 전등 스위치 (불을 끄면 야광 책 3권이 푸르게 빛남!)
  const swGroup = new THREE.Group();
  swGroup.position.set(0.14, 1.42, 1.2);
  swGroup.rotation.y = Math.PI / 2;
  scene.add(swGroup);
  box(swGroup, 0.16, 0.24, 0.04, mat('#DCD4C0'), 0, 0, 0);
  const swKnob = box(swGroup, 0.06, 0.09, 0.05, brassMat, 0, 0, 0.03);
  const swHit = hitBox(swGroup, 0.32, 0.4, 0.2);
  swHit.name = 'studySwitch';

  // 퍼즐 4: 북쪽 비밀 책장의 책 6권 (2·4·6번이 야광 책!)
  const glowIndices = [1, 3, 5]; // 0-indexed → book_2, book_4, book_6
  const bookMats = [];
  const bookButtons = [];

  for (let i = 0; i < 6; i++) {
    const bx = 2.0 + i * 0.32;
    const isGlow = glowIndices.includes(i);
    const bMat = new THREE.MeshStandardMaterial({
      color: ['#5B2C28', '#26384C', '#3A4A32', '#4C3626', '#462B46', '#284440'][i],
      emissive: new THREE.Color('#000000'),
      emissiveIntensity: 0,
      roughness: 0.7,
    });
    bookMats.push({ mat: bMat, isGlow });
    const bg = new THREE.Group();
    bg.position.set(bx, 1.55, -0.34);
    scene.add(bg);
    box(bg, 0.22, 0.48, 0.24, bMat, 0, 0, 0);
    const lab = labelPlane(String(i + 1), 0.14, 0.14, { bg: '#221C18', color: '#E8D8B4', size: 80, weight: 'bold' });
    lab.position.set(0, 0.12, 0.125);
    bg.add(lab);
    const hit = hitBox(bg, 0.28, 0.56, 0.36);
    hit.name = 'book_' + (i + 1);
    bookButtons.push({
      obj: hit,
      id: String(i + 1),
      label: `${i + 1}번 책 당기기`,
      onPress: () => {
        sound.play('click');
        ctx.ui.toast(`${i + 1}번 책을 당겼어요.`);
      },
    });
  }

  ctx.interact(swHit, {
    prompt: () => (s.lightsOff ? '서재 전등 켜기' : '서재 전등 끄기'),
    use: () => {
      s.lightsOff = !s.lightsOff;
      sound.play('click');
      swKnob.position.y = s.lightsOff ? -0.025 : 0.025;
      studyLight.intensity = s.lightsOff ? 0.8 : 13;
      studyBulb.material.color.set(s.lightsOff ? '#2A2824' : '#FFE6B0');
      bookMats.forEach((b) => {
        if (b.isGlow && s.lightsOff) {
          b.mat.emissive.set('#38BDF8');
          b.mat.emissiveIntensity = 1.35;
        } else {
          b.mat.emissive.set('#000000');
          b.mat.emissiveIntensity = 0;
        }
      });
      if (s.lightsOff) {
        noirAudio.play('clue');
        ctx.ui.toast('어둠 속에서 북쪽 책장의 2번·4번·6번 책이 푸른 별빛으로 빛나고 있어요!');
      } else {
        ctx.ui.toast('서재 전등을 다시 켰어요.');
      }
    },
  });

  B.sequence({
    buttons: bookButtons,
    answer: ['2', '4', '6'],
    onSolve: () => {
      s.secretOpen = true;
      noirAudio.play('slide');
      doorSecret.open();
      // 비밀 방이 열리면 시야를 위해 서재 조명 부드럽게 복원
      studyLight.intensity = 9;
      ctx.ui.toast('드르륵—! 북쪽 책장 벽이 열리며 숨겨진 비밀 아틀리에가 드러났어요!');
    },
  });

  // ====================== 3. 숨겨진 비밀 아틀리에 (x 0~8, z -6.5~-0.5) ======================
  // 할아버지의 마지막 편지 (감동 반전!)
  box(scene, 1.4, 0.78, 0.8, darkWood, 2.0, 0.39, -3.5);
  ctx.collider(1.25, 2.75, -3.95, -3.05);
  const grandpaLetter = paperMesh('할아버지의 편지', 2.0, 0.79, -3.5, 0.05, '#FFF5DC', 0.34, 0.24);
  grandpaLetter.name = 'grandpaLetter';
  scene.add(grandpaLetter);
  B.readable(
    grandpaLetter,
    '할아버지의 편지 읽기',
    '[시계공 하민수가 남긴 마지막 편지]\n\n탐정님, 별빛 회중시계는 도난당한 것이 아니라\n골동품상 윤서연의 탐욕을 피해 내가 직접 이곳에 숨겨 둔 것이오.\n\n이 시계는 우리 손녀 유진이의 20번째 생일 선물이오.\n보관함 비밀번호는 유진이가 태어난 달·일 세 자리요.\n부디 유진이에게 할아버지의 마음을 전해 주시오.',
    () => recordClue('할아버지의 편지', '회중시계는 도난당한 게 아니라 손녀 유진의 생일 선물! 보관함 번호 = 손녀 생일(월·일 3자리 → 719)')
  );

  // 퍼즐 5: 별빛 회중시계 유리 보관함 (719 / 마스터 999)
  const watchCase = B.cabinet({
    x: 4.0,
    z: -3.6,
    w: 0.76,
    h: 1.05,
    d: 0.62,
    face: '+z',
    glass: true,
    shelves: [0.52],
    material: brassMat,
    lock: { code: ['719', '999'], title: '별빛 회중시계 보관함 (월·일 3자리)' },
    prompt: '별빛 회중시계 보관함 열기',
    onOpen: () => {
      noirAudio.play('clue');
      ctx.ui.toast('유리 보관함이 열렸어요! 안에서 별빛 회중시계가 은은하게 빛나고 있어요.');
    },
  });
  watchCase.door.name = 'watchCaseDoor';

  const starWatch = new THREE.Group();
  starWatch.position.set(0, 0.62, 0.04);
  starWatch.name = 'starWatch';
  cylinder(starWatch, 0.11, 0.11, 0.04, brassMat, 0, 0, 0, 20);
  cylinder(starWatch, 0.085, 0.085, 0.044, mat('#1E3A68', { emissive: new THREE.Color('#3B82F6'), emissiveIntensity: 0.7 }), 0, 0, 0, 20);
  hitBox(starWatch, 0.32, 0.24, 0.32);
  watchCase.inside.add(starWatch);
  B.item(starWatch, {
    id: 'starWatch',
    name: '별빛 회중시계',
    icon: '⏱️',
    when: () => watchCase.isOpen,
    onTake: () => {
      s.watchTaken = true;
      noirAudio.play('gavel');
      ctx.ui.toast('별빛 회중시계를 챙겼어요! 이제 북쪽 비밀 통로 출구로 나가 유진에게 전해 주세요.');
    },
  });

  ctx.setGoal('알리바이의 거짓말을 찾고 사라진 별빛 회중시계의 진실을 밝혀내세요. (N키: 탐정 수첩)');

  let tAcc = 0;
  return {
    hint() {
      if (!s.liarFound) return '응접실 벽난로(식음)와 찻잔(차가운 레몬티)을 조사한 뒤, 거짓말을 한 용의자(윤서연)를 추리 보드에서 지목해 보세요.';
      if (!s.uvRevealed) return '얻은 자외선(UV) 손전등으로 응접실 북쪽 벽의 빈 액자를 살펴보세요.';
      if (!s.studyOpen) return '거짓말쟁이(윤서연)를 빼고, 강도윤(9:20)과 하유진(9:45)의 분을 이어 붙여 2045를 서재 문에 입력해 보세요.';
      if (!s.lightsOff && !s.secretOpen) return '서재 일기장대로 서재 왼쪽 벽의 전등 스위치를 눌러 불을 꺼 보세요!';
      if (!s.secretOpen) return '어둠 속에서 푸르게 빛나는 야광 책 3권(2번 → 4번 → 6번)을 왼쪽부터 순서대로 당겨 보세요.';
      if (!s.watchTaken) return '손녀 하유진의 진술서에 적힌 생일(7월 19일 → 719)로 별빛 회중시계 보관함을 열어 보세요.';
      return '별빛 회중시계를 챙겼어요! 북쪽 비밀 통로 출구 문으로 나가 사건을 종결하세요.';
    },
    update(dt) {
      tAcc += dt;
      if (starWatch.visible) {
        starWatch.rotation.y = tAcc * 1.1;
      }
    },
    dispose() {
      document.removeEventListener('keydown', onKeyDown);
      timers.forEach(clearTimeout);
      noirAudio.stop();
    },
  };
}
