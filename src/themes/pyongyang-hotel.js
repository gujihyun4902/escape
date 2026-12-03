// 난이도 상 — 평양 호텔의 숨겨진 층 (스릴러, 소리 없이 눈으로만)
// 관광객인 내가 엘리베이터에 없는 5층에 내렸어요. 경비원 둘과 감시 카메라를 피해 출입증을 찾고,
// 엘리베이터 전원을 살려서 나가요.
// 구호와 포스터는 가상의 것이에요. 엘리베이터 홀에 초상화 액자 하나를 배경 소품으로 걸어요(assets/pyongyang-hotel/portrait.jpg,
// 사용자가 준 AI 생성 이미지). 초상화는 놀리거나 연출에 쓰지 않고 그냥 걸어만 둬요.
//
// 지도 (x 동쪽, z 남쪽):
//   복도 A: z −1.5~1.5, x −20~17          복도 B(동쪽 날개): x 14~17, z −14~−1.5
//   A 북쪽: 501호(−20~−12) · 통역원실(−12~−4) · 도청실(−4~4) · 감시실(4~14)
//   A 남쪽: 당직실(−20~−12) · 503호(−12~−2) · 엘리베이터 홀(−2~6, 시작) · 502호(6~14)
//   B 서쪽: 서류 보관실(x 4~14, z −14~−8)   B 동쪽: 관리소장실(x 17~22, z −14~−6) · 기계실(x 17~22, z −6~−1.5)
// 긴장 장치:
//   경비원 1호는 복도 A, 2호는 복도 B를 순찰해요. 손전등 시야에 들고 벽에 가리지 않으면 게이지가 차요(방 안도 보여요).
//   앉으면(C) 덜 보여요. 감시 카메라 4대가 훑어요(감시실에서 끌 수 있어요).
//   들키면 엘리베이터 홀로 끌려오고 기록에 1분이 더해져요. 소장실 빨간 전화를 들면 경보: +1분, 1분 동안 경비원이 빨라져요.
// 퍼즐 (13개):
//  1. 502호: 수첩(층 번호 = 방 502 + 귀의 수) · 침대 위 여권 번호 끝 세 자리 → 가방 531 → 러시아 숫자표
//  2. 501호: 쪽지 "귀가 셋" → 도청기 셋(전화 7, 전등 4, 액자 2)
//  3. 도청실 문: "전화 → 조명 → 액자" → 742
//  4. 도청실: 녹취록 "붉은 라벨만, 왼쪽부터" + 테이프(붉은 ДВА·ПЯТЬ·ОДИН·ДЕВЯТЬ, 검은 ТРИ·ВОСЕМЬ은 미끼) → 감시실 2519
//  5. 도청실 서랍 → 통역원실 열쇠
//  6. 통역원실: 근무표(12월 3일, 당직 리○○, 점검 당번 2조·4조) + 서랍 쪽지("сегодня" = 오늘) → 서랍 1203 → 마스터키
//  7. 감시실: 수칙(당번 조 번호 레버만 ▲) + 근무표 → 레버 ▼▲▼▲ → 카메라 꺼짐 + 서랍 → 당직실 열쇠
//  8. 당직실: 칠판("도청기 숫자 작은 수부터") → 열쇠함 247 → 서류실 열쇠 · 기계실 열쇠
//  9. 503호(마스터키): 옷장 → 소장실 열쇠 · 바닥 쪽지(빨간 전화 경고)
// 10. 서류 보관실: 서랍장 ㄱ~ㄹ 중 당직 리○○의 ㄹ → 근무번호 3817 (다른 서랍은 미끼)
// 11. 관리소장실: 금고 = 근무번호 거꾸로 7183 → 출입증 · 배선도
// 12. 기계실: 배선도대로 배전반 6개(2·3·5 ▲) → 엘리베이터 전원
// 13. 엘리베이터: 전원 + 출입증 + 층 비밀번호 505 → 탈출
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.0;
const X0 = -20, X1 = 22, Z0 = -14, Z1 = 8;
const CZ = 1.5;
const CATCH_PENALTY = 60;
const EX = 2;                                 // 엘리베이터 가운데 x

const ROOMS = [
  { name: '복도', x0: -20, x1: 17, z0: -1.5, z1: 1.5 },
  { name: '동쪽 복도', x0: 14, x1: 17, z0: -14, z1: -1.5 },
  { name: '501호', x0: -20, x1: -12, z0: -8, z1: -1.5 },
  { name: '통역원실', x0: -12, x1: -4, z0: -8, z1: -1.5 },
  { name: '도청실', x0: -4, x1: 4, z0: -8, z1: -1.5 },
  { name: '감시실', x0: 4, x1: 14, z0: -8, z1: -1.5 },
  { name: '서류 보관실', x0: 4, x1: 14, z0: -14, z1: -8 },
  { name: '관리소장실', x0: 17, x1: 22, z0: -14, z1: -6 },
  { name: '기계실', x0: 17, x1: 22, z0: -6, z1: -1.5 },
  { name: '당직실', x0: -20, x1: -12, z0: 1.5, z1: 8 },
  { name: '503호', x0: -12, x1: -2, z0: 1.5, z1: 8 },
  { name: '엘리베이터 홀', x0: -2, x1: 6, z0: 1.5, z1: 8 },
  { name: '502호', x0: 6, x1: 14, z0: 1.5, z1: 8 },
];

export default {
  id: 'pyongyang-hotel',
  level: '상',
  name: '평양 호텔의 숨겨진 층',
  desc: '스릴러 · 경비원 둘과 카메라를 피해요 · 방 11개 · 퍼즐 13개 · 60~80분',
  ready: true,
  goal: '숨겨진 층에서 빠져나가기',
  maxHints: 1,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: EX, z: 6.6, yaw: 0 },
  rooms: ROOMS,
  build,
};

function build(ctx) {
  const { THREE, scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const s = { diary: false, bag: false, bugs: { phone: false, lamp: false, frame: false }, listen: false, monitor: false, interp: false, master: false, camsOff: false, dutyKey: false, keyBox: false, directorKey: false, record: false, pass: false, power: false, done: false };
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  let caught = 0, alertT = 0;

  scene.background = new THREE.Color('#0A0C0A');
  scene.fog = new THREE.FogExp2(0x0a0c0a, 0.035);

  // ---------- 빛: 희미한 형광등 ----------
  scene.add(new THREE.HemisphereLight(0xc8d0c0, 0x201810, 0.28));
  const tubes = [];
  const tube = (x, z, rot = 0, base = 6, color = 0xdde8d0) => {
    const t = box(scene, 1.1, 0.05, 0.14, new THREE.MeshStandardMaterial({ color: '#D8DCD0', emissive: new THREE.Color(color), emissiveIntensity: 1.2 }), x, H - 0.04, z, false);
    t.rotation.y = rot;
    const l = new THREE.PointLight(color, base, 9, 2);
    l.position.set(x, H - 0.25, z);
    scene.add(l);
    tubes.push({ t, l, base, color, flick: Math.random() * 8 });
  };
  [-16, -8, 0, 8, 15.5].forEach((x) => tube(x, 0, 0, 5));
  [-4.5, -9.5].forEach((z) => tube(15.5, z, Math.PI / 2, 5));
  tube(-16, -4.8, Math.PI / 2); tube(-8, -4.8, Math.PI / 2, 5, 0xffe8c0); tube(0, -4.8, Math.PI / 2, 4); tube(9, -4.8, Math.PI / 2, 6, 0xc8e0d8);
  tube(9, -11, 0, 5); tube(19.5, -10, Math.PI / 2, 6, 0xffe0b0); tube(19.5, -3.8, Math.PI / 2, 4, 0xc8d0ff);
  tube(-16, 4.8, Math.PI / 2, 5); tube(-7, 4.8, Math.PI / 2, 5); tube(EX, 4.8, 0, 7); tube(10, 4.8, Math.PI / 2, 6, 0xffe0b0);

  // ---------- 무늬 ----------
  const wallpaper = (len, hgt) => mat(0xffffff, { map: canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#C8C0A0'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,110,70,.25)';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 6, h * 0.62);
    g.fillStyle = '#5E4428'; g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#4A3420'; g.fillRect(0, h * 0.62, w, 6);
    for (let x = 0; x < w; x += 64) g.fillRect(x, h * 0.62, 3, h * 0.38);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(70,60,40,.12)'; g.beginPath(); g.arc((i * 83) % w, (i * 47) % (h * 0.6), 10 + (i % 4) * 8, 0, Math.PI * 2); g.fill(); }
  }, [Math.max(1, len / 1.6), Math.max(1, hgt / 3)]) });
  const carpet = (rx, rz) => mat(0xffffff, { map: canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#7A1A1A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2E5A3A'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#C8A040'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#C8A040';
    for (let i = 0; i < 4; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -60); g.lineTo(16, -20); g.lineTo(0, -30); g.lineTo(-16, -20); g.fill(); g.restore(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, [rx, rz]) });
  const linoleum = (rx, rz) => mat(0xffffff, { map: canvasTexture(128, 128, (g) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#6E6A58' : '#86826E'; g.fillRect(x * 32, y * 32, 32, 32); }
  }, [rx, rz]) });

  // ---------- 바닥·천장 ----------
  B.floor(-20, -1.5, 17, 1.5, carpet(18, 1.5));
  B.floor(14, -14, 17, -1.5, carpet(1.5, 6));
  B.floor(-20, -8, -12, -1.5, carpet(4, 3));
  B.floor(-12, 1.5, -2, 8, carpet(5, 3));
  B.floor(6, 1.5, 14, 8, carpet(4, 3));
  B.floor(-12, -8, 14, -1.5, linoleum(13, 3));
  B.floor(4, -14, 14, -8, linoleum(5, 3));
  B.floor(17, -14, 22, -1.5, linoleum(3, 6));
  B.floor(-20, 1.5, -12, 8, linoleum(4, 3));
  B.floor(-2, 1.5, 6, 8, mat('#5A4A3A'));
  B.floor(X0, Z0, X1, Z1, mat('#B8B4A4'), H, true);

  // ---------- 벽 ----------
  B.wall('z', X0, -8, Z1, wallpaper);
  B.wall('x', Z1, X0, 14, wallpaper, [{ at: EX, w: 2.0, h: 2.3 }]);
  B.wall('z', 14, CZ, Z1, wallpaper);
  B.wall('x', CZ, X0, 17, wallpaper, [{ at: -16, w: 1 }, { at: -7, w: 1 }, { at: EX, w: 3, h: 2.6 }, { at: 10, w: 1 }]);
  [-12, -2, 6].forEach((x) => B.wall('z', x, CZ, Z1, wallpaper));
  B.wall('x', -CZ, X0, 14, wallpaper, [{ at: -16, w: 1 }, { at: -8, w: 1 }, { at: 0, w: 1 }, { at: 9, w: 1 }]);
  B.wall('z', 17, -CZ, CZ, wallpaper);
  B.wall('x', -8, X0, 14, wallpaper);
  [-12, -4, 4].forEach((x) => B.wall('z', x, -8, -CZ, wallpaper));
  B.wall('z', 4, Z0, -8, wallpaper);
  B.wall('x', Z0, 4, X1, wallpaper);
  B.wall('z', 14, Z0, -CZ, wallpaper, [{ at: -11, w: 1 }]);
  B.wall('z', 17, Z0, -CZ, wallpaper, [{ at: -10, w: 1 }, { at: -3.5, w: 1 }]);
  B.wall('z', X1, Z0, -CZ, wallpaper);
  B.wall('x', -6, 17, X1, wallpaper);
  B.wall('x', -CZ, 17, X1, wallpaper);

  const doorMat = mat('#5A3A22', { roughness: 0.6 });
  const steelDoor = mat('#3A3A38', { metalness: 0.4 });
  const metal = mat('#7A7E78', { metalness: 0.6, roughness: 0.45 });
  const wood = mat('#4A3020');

  // 문패
  B.sign('501', -16, 2.3, -1.43, '+z', 0.36, 0.16);
  B.sign('통역원실', -8, 2.3, -1.43, '+z', 0.5, 0.16);
  B.sign('관계자 외 출입 금지', 0, 2.3, -1.43, '+z', 0.8, 0.16, { bg: '#7A1A1A', color: '#F0E0C0', size: 50 });
  B.sign('관계자 외 출입 금지', 9, 2.3, -1.43, '+z', 0.8, 0.16, { bg: '#7A1A1A', color: '#F0E0C0', size: 50 });
  B.sign('당직실', -16, 2.3, 1.43, '-z', 0.5, 0.16);
  B.sign('503', -7, 2.3, 1.43, '-z', 0.36, 0.16);
  B.sign('502', 10, 2.3, 1.43, '-z', 0.36, 0.16);
  B.sign('5', EX, 2.75, 1.43, '-z', 0.3, 0.22, { bg: '#C8A040', color: '#2A1A10', size: 150, weight: 'bold' });
  B.sign('서류 보관실', 14.07, 2.3, -11, '+x', 0.6, 0.16);
  B.sign('관리소장실', 16.93, 2.3, -10, '-x', 0.6, 0.16, { bg: '#2A2A28', color: '#E8C870', size: 56 });
  B.sign('기계실', 16.93, 2.3, -3.5, '-x', 0.44, 0.16);

  // ---------- 선전 포스터 (가상 구호) ----------
  const poster = (text, sub, color) => canvasTexture(300, 420, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F0D040';
    g.save(); g.translate(w / 2, 120); g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 62, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.fill(); g.restore();
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath(); g.moveTo(40, h - 40); g.lineTo(80, 230); g.lineTo(120, 260); g.lineTo(160, 210); g.lineTo(220, 250); g.lineTo(260, h - 40); g.fill();
    g.fillStyle = '#FFF4D8'; g.textAlign = 'center';
    g.font = "bold 34px 'Jua', sans-serif";
    text.split('\n').forEach((l, i) => g.fillText(l, w / 2, 250 + i * 44));
    g.font = "20px 'Gowun Dodum', sans-serif"; g.fillText(sub, w / 2, h - 18);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
  [[-12.5, '속도전으로\n앞으로!', '— 호텔 일군 일동 —', '#A8241C'], [-3.4, '경계심을\n높이자!', '외국인 동향 보고 철저', '#1E3A6A'], [5.2, '모두 다\n증산투쟁에로!', '— 5층 관리소 —', '#A8241C']].forEach(([x, t, sub, c]) =>
    B.plate(poster(t, sub, c), 0.5, 0.7, x, 1.7, -1.43, '+z'));
  [[-11, '경계심을\n높이자!', '외국인 동향 보고 철저', '#1E3A6A'], [12.6, '한마음\n한뜻으로!', '— 5층 관리소 —', '#2A5A3A']].forEach(([x, t, sub, c]) =>
    B.plate(poster(t, sub, c), 0.5, 0.7, x, 1.7, 1.43, '-z'));
  B.plate(poster('비밀을\n지키자!', '— 5층 관리소 —', '#1E3A6A'), 0.5, 0.7, 16.93, 1.7, -7, '-x');
  const landscape = () => canvasTexture(400, 260, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#9AB8C8'); sky.addColorStop(1, '#E8DCC0');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5A6A70'; g.beginPath(); g.moveTo(0, h); g.lineTo(90, 90); g.lineTo(160, 150); g.lineTo(230, 50); g.lineTo(320, 140); g.lineTo(w, 100); g.lineTo(w, h); g.fill();
    g.fillStyle = '#F4F4F0'; g.beginPath(); g.moveTo(210, 74); g.lineTo(230, 50); g.lineTo(252, 80); g.fill();
    g.fillStyle = '#3A5A40'; g.fillRect(0, h - 50, w, 50);
    g.fillStyle = '#7AA0B0'; g.beginPath(); g.ellipse(200, h - 28, 90, 14, 0, 0, Math.PI * 2); g.fill();
  });

  // ====================== 엘리베이터 홀 (시작) ======================
  const elevL = new THREE.Group(), elevR = new THREE.Group();
  elevL.position.set(EX - 0.5, 0, Z1 - 0.08); elevR.position.set(EX + 0.5, 0, Z1 - 0.08);
  scene.add(elevL, elevR);
  const steel = mat('#A8ACA4', { metalness: 0.8, roughness: 0.3 });
  box(elevL, 1.0, 2.3, 0.05, steel, 0, 1.15, 0);
  box(elevR, 1.0, 2.3, 0.05, steel, 0, 1.15, 0);
  const elevBlock = ctx.collider(EX - 1, EX + 1, Z1 - 0.15, Z1);
  const cabin = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.3), new THREE.MeshBasicMaterial({ color: '#F4E8C8' }));
  cabin.position.set(EX, 1.15, Z1 + 0.5); cabin.rotation.y = Math.PI;
  scene.add(cabin);
  box(scene, 2.3, 0.15, 0.1, mat('#C8A040', { metalness: 0.7 }), EX, 2.38, Z1 - 0.1);
  const floorInd = labelPlane('5', 0.2, 0.2, { bg: '#1A1A1A', color: '#E85040', size: 160, basic: true });
  floorInd.position.set(EX, 2.62, Z1 - 0.13); floorInd.rotation.y = Math.PI;
  scene.add(floorInd);
  const panel = box(scene, 0.22, 0.5, 0.06, mat('#3A3A38', { metalness: 0.6 }), EX + 1.4, 1.25, Z1 - 0.1);
  panel.name = 'elevPanel';
  const cardLed = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.04), new THREE.MeshBasicMaterial({ color: '#202020' }));
  cardLed.position.set(0, 0.17, -0.031); cardLed.rotation.y = Math.PI;
  panel.add(cardLed);
  const panelLab = labelPlane('출입증\n대시오', 0.16, 0.12, { bg: '#3A3A38', color: '#E8E0C8', size: 60, basic: true });
  panelLab.position.set(0, 0.04, -0.031); panelLab.rotation.y = Math.PI;
  panel.add(panelLab);
  ctx.interact(panel, {
    prompt: () => s.done ? null : '엘리베이터 판',
    use: () => {
      if (!s.power) { ctx.ui.toast('판이 꺼져 있어요. 야간에는 전원이 내려가 있나 봐요.'); sound.play('click'); return; }
      if (!s.pass) {
        if (!ctx.inv.has('pass')) { ctx.ui.toast('출입증을 대라고 쓰여 있어요.'); sound.play('click'); return; }
        s.pass = true; ctx.inv.remove('pass'); cardLed.material.color.set('#E8A020'); sound.play('unlock');
      }
      ctx.ui.keypad({
        title: '층 비밀번호', length: 3, check: (c) => c === '505',
        onSuccess: () => {
          s.done = true; cardLed.material.color.set('#30C060');
          later(800, () => { elevBlock.off = true; ctx.anim(slide(elevL.position, 'x', EX - 1.45, 0.7)); ctx.anim(slide(elevR.position, 'x', EX + 1.45, 0.7)); });
          later(2600, ctx.finish);
        },
      });
    },
  });
  B.look(box(scene, 0.6, 0.9, 0.4, mat('#6A2A1A'), -1.3, 0.45, 7.7), '소화전 보기', '소화전이에요. 비어 있어요.');
  ctx.collider(-1.6, -1.0, 7.5, 8);
  B.look(box(scene, 1.6, 0.45, 0.6, mat('#3A2A1A'), 4.8, 0.225, 6.6), '의자 보기', '낡은 대기 의자예요.');
  ctx.collider(4.0, 5.6, 6.3, 6.9);
  B.plate(landscape(), 1.0, 0.65, 4.7, 1.75, 7.93, '-z', mat('#C8A040', { metalness: 0.6 }));
  const portraitTex = new THREE.TextureLoader().load('assets/pyongyang-hotel/portrait.jpg');
  portraitTex.colorSpace = THREE.SRGBColorSpace;
  const portrait = B.plate(portraitTex, 0.66, 0.9, -0.5, 1.75, 7.93, '-z', mat('#5A3A1E', { roughness: 0.5 }));
  B.look(portrait, '초상화 보기', '금테 액자에 초상화가 걸려 있어요. 액자 아래 먼지 하나 없이 닦여 있어요.');
  const portraitLight = new THREE.SpotLight(0xfff0d0, 6, 4, 0.5, 0.6, 2);
  portraitLight.position.set(-0.5, 2.85, 7.2);
  portraitLight.target.position.set(-0.5, 1.75, 7.93);
  scene.add(portraitLight, portraitLight.target);

  // ====================== 502호 (관광객 방) ======================
  B.door({ axis: 'x', at: 10, fixed: CZ, material: doorMat, opensTo: '+z', startOpen: 0.7 });
  bed(12.6, 5.6, Math.PI / 2, '#C8C0A8');
  box(scene, 1.0, 0.75, 0.5, wood, 8.0, 0.375, 7.7);
  ctx.collider(7.5, 8.5, 7.45, 8);
  const diary = paperMesh('여행 수첩', 8.1, 0.752, 7.65, Math.PI, '#F0E8D0', 0.24, 0.17);
  diary.name = 'diary';
  scene.add(diary);
  B.readable(diary, '수첩 읽기', '평양 관광 사흘째.\n엘리베이터에 5층 버튼이 없다.\n그런데 밤마다 그 층에서 불빛이 샌다.\n\n직원들은 출입증을 대고 숫자를 눌러 오간다.\n술에 취한 직원이 흘렸다.\n"층 비밀번호는 관광객 방 번호에\n귀의 수를 더한 거요."\n\n— 내 방은 502호.', () => { s.diary = true; });
  const passport = labelPlane('여권 PASSPORT\nNo. M4826531', 0.2, 0.14, { bg: '#2A3A5A', color: '#E8D890', size: 30 });
  passport.rotation.x = -Math.PI / 2; passport.rotation.z = 0.5;
  passport.position.set(12.3, 0.548, 4.8);
  passport.name = 'passport';
  scene.add(passport);
  B.readable(passport, '여권 보기', '여권\n\nNo. M4826531');
  const bag = B.cabinet({ x: 9.2, z: 2.2, w: 0.7, h: 0.45, d: 0.3, face: '+z', material: mat('#2A4A6A'), prompt: '가방 열기', lock: { code: ['531'], title: '가방 자물쇠' }, onOpen: () => { s.bag = true; } });
  bag.door.name = 'bag';
  const bagTag = labelPlane('번호: 여권 끝 세 자리', 0.18, 0.05, { bg: '#F0E8C8', size: 34 });
  bagTag.position.set(0.25, 0.05, 0.03); bag.door.add(bagTag);
  const numTable = labelPlane('러시아 숫자\nОДИН 1   ДВА 2   ТРИ 3\nЧЕТЫРЕ 4   ПЯТЬ 5\nШЕСТЬ 6   СЕМЬ 7\nВОСЕМЬ 8   ДЕВЯТЬ 9', 0.5, 0.26, { bg: '#F4F0E0', size: 26 });
  numTable.rotation.x = -Math.PI / 2; numTable.position.set(0, 0.04, 0);
  numTable.name = 'numTable';
  bag.inside.add(numTable);
  ctx.interact(numTable, { prompt: () => bag.isOpen ? '쪽지 읽기' : null, use: () => ctx.ui.note('러시아 숫자 (가이드가 적어 준 쪽지)\n\nОДИН 1 · ДВА 2 · ТРИ 3\nЧЕТЫРЕ 4 · ПЯТЬ 5 · ШЕСТЬ 6\nСЕМЬ 7 · ВОСЕМЬ 8 · ДЕВЯТЬ 9') });

  // ====================== 501호 (도청기) ======================
  B.door({ axis: 'x', at: -16, fixed: -CZ, material: doorMat, opensTo: '-z', startOpen: 0.6 });
  bed(-18.6, -5.5, Math.PI / 2, '#B8B0A0');
  const bedNote = paperMesh('쪽지', -18.4, 0.548, -6.1, 0.4, '#FFFDF0');
  bedNote.name = 'bedNote';
  scene.add(bedNote);
  B.readable(bedNote, '쪽지 읽기', '(떨리는 글씨)\n\n벽에도 귀가 있다.\n이 방엔 귀가 셋.');
  const bug = (parent, x, y, z, digit, name) => {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.visible = false;
    b.name = name;
    parent.add(b);
    box(b, 0.08, 0.05, 0.05, mat('#151515', { metalness: 0.4 }), 0, 0, 0, false);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), new THREE.MeshBasicMaterial({ color: '#FF3020' }));
    led.position.set(0.03, 0.026, 0); b.add(led);
    const tag = labelPlane(String(digit), 0.07, 0.07, { bg: '#E8E0C8', size: 180, weight: 'bold', font: 'serif' });
    tag.position.set(0, 0.08, 0.026); b.add(tag);
    hitBox(b, 0.16, 0.18, 0.12, 0, 0.04, 0);
    B.look(b, '도청기 보기', '작은 도청기예요. 빨간 불이 깜빡여요.');
    return b;
  };
  box(scene, 1.0, 0.75, 0.5, wood, -15.1, 0.375, -7.7);
  ctx.collider(-15.6, -14.6, -8, -7.45);
  const phone = new THREE.Group(); phone.position.set(-15.1, 0.75, -7.65); scene.add(phone);
  box(phone, 0.22, 0.08, 0.18, mat('#1E1E1A'), 0, 0.04, 0);
  const handset = box(phone, 0.24, 0.05, 0.06, mat('#1E1E1A'), 0, 0.105, 0);
  phone.name = 'phone';
  const bugPhone = bug(phone, 0, 0.1, 0.05, 7, 'bugPhone');
  ctx.interact(phone, { prompt: () => s.bugs.phone ? null : '전화기 살피기', use: () => { s.bugs.phone = true; ctx.anim(slide(handset.position, 'y', 0.32, 0.6)); bugPhone.visible = true; sound.play('click'); } });
  box(scene, 0.45, 0.55, 0.45, wood, -19.5, 0.275, -2.4);
  ctx.collider(-19.75, -19.25, -2.65, -2.15);
  cylinder(scene, 0.07, 0.09, 0.04, mat('#C8A040', { metalness: 0.6 }), -19.5, 0.57, -2.4);
  cylinder(scene, 0.015, 0.015, 0.3, mat('#C8A040', { metalness: 0.6 }), -19.5, 0.74, -2.4);
  const shade = cylinder(scene, 0.11, 0.18, 0.2, mat('#E8D8B0', { side: THREE.DoubleSide }), -19.5, 0.95, -2.4);
  shade.name = 'lampShade';
  const lampLight = new THREE.PointLight(0xffd8a0, 2.5, 3, 2); lampLight.position.set(-19.5, 0.9, -2.4); scene.add(lampLight);
  const bugLamp = bug(scene, -19.5, 0.63, -2.25, 4, 'bugLamp');
  ctx.interact(shade, { prompt: () => s.bugs.lamp ? null : '전등 살피기', use: () => { s.bugs.lamp = true; ctx.anim(slide(shade.position, 'y', 1.35, 0.6)); bugLamp.visible = true; sound.play('click'); } });
  const frameG = new THREE.Group();
  frameG.position.set(-19.92, 1.7, -4.6);
  frameG.rotation.y = Math.PI / 2;
  frameG.name = 'frame';
  scene.add(frameG);
  const fpic = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.46), new THREE.MeshStandardMaterial({ map: landscape() }));
  fpic.position.z = 0.02; frameG.add(fpic);
  box(frameG, 0.76, 0.52, 0.03, mat('#C8A040', { metalness: 0.5 }), 0, 0, 0, false);
  const bugFrame = bug(scene, -19.9, 1.55, -4.6, 2, 'bugFrame');
  bugFrame.rotation.y = Math.PI / 2;
  ctx.interact(frameG, { prompt: () => s.bugs.frame ? null : '액자 들춰 보기', use: () => { s.bugs.frame = true; ctx.anim(tween(frameG, 'rotation', 'z', 0.45, 1.2)); ctx.anim(slide(frameG.position, 'y', 1.9, 0.4)); bugFrame.visible = true; sound.play('click'); } });
  const pot = cylinder(scene, 0.18, 0.14, 0.4, mat('#6A4A2A'), -13, 0.2, -7.5);
  B.look(pot, '화분 살피기', '흙을 뒤져 봤지만 아무것도 없어요.');
  ctx.collider(-13.2, -12.8, -7.7, -7.3);

  // ====================== 도청실 ======================
  B.door({ axis: 'x', at: 0, fixed: -CZ, material: steelDoor, opensTo: '-z', lock: { code: ['742'], title: '도청실 문' }, prompt: '숫자판 누르기', onOpen: () => { s.listen = true; } });
  const lsign = B.plate(canvasTexture(320, 140, (g, w, h) => {
    g.fillStyle = '#2A2A28'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#E8E0C8'; g.font = "bold 26px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    g.fillText('청취 순서', w / 2, 44);
    g.font = "28px 'Gowun Dodum', sans-serif"; g.fillText('전화 → 조명 → 액자', w / 2, 98);
  }), 0.44, 0.19, 0.8, 1.55, -1.43, '+z');
  B.readable(lsign, '판 읽기', '청취 순서\n\n전화 → 조명 → 액자');
  box(scene, 2.2, 0.06, 0.7, mat('#5A5048'), 0, 0.76, -7.6);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.05, 0.76, 0.05, metal, a * 1.05, 0.38, -7.6 + b * 0.3));
  ctx.collider(-1.1, 1.1, -8, -7.25);
  [-0.7, 0, 0.7].forEach((x) => {
    box(scene, 0.5, 0.18, 0.35, mat('#3A3A38', { metalness: 0.3 }), x, 0.88, -7.6);
    [-0.12, 0.12].forEach((dx) => cylinder(scene, 0.09, 0.09, 0.02, mat('#8A8A84', { metalness: 0.6 }), x + dx, 0.98, -7.65, 20));
  });
  const trans = paperMesh('녹취록', -0.4, 0.792, -7.35, 0, '#F4F0E0', 0.24, 0.17);
  trans.name = 'transcript';
  scene.add(trans);
  B.readable(trans, '녹취록 읽기', '[녹취 · 23시 05분 · 감시원 둘]\n\n"감시실 문 번호, 또 잊었소?"\n"소련 동무들 글자로 테이프에 적어 두었소.\n붉은 라벨만, 선반 왼쪽부터 읽으시오."');
  box(scene, 0.35, 0.03, 2.4, wood, -3.76, 1.3, -4.2);
  [['ДВА', 1], ['ТРИ', 0], ['ПЯТЬ', 1], ['ОДИН', 1], ['ВОСЕМЬ', 0], ['ДЕВЯТЬ', 1]].forEach(([w, red], i) => {
    const t = new THREE.Group();
    t.position.set(-3.74, 1.38, -3.25 - i * 0.38);   // 서쪽 벽을 보고 서면 왼쪽(남)부터
    t.rotation.y = Math.PI / 2;
    scene.add(t);
    box(t, 0.24, 0.14, 0.06, mat('#2A2A2A'), 0, 0, 0, false);
    const lab = labelPlane(w, 0.22, 0.08, { bg: red ? '#B8241C' : '#1A1A1A', color: '#F4ECD8', size: 80, weight: 'bold', font: 'serif' });
    lab.position.z = 0.031; t.add(lab);
    hitBox(t, 0.26, 0.16, 0.1);
    t.name = 'tape' + i;
    B.look(t, '테이프 보기', '녹음테이프예요. 라벨에 낯선 글자가 적혀 있어요.');
  });
  const lDrawer = B.cabinet({ x: 2.9, z: -7.7, w: 0.6, h: 0.5, d: 0.4, face: '+z', material: mat('#5A5A54', { metalness: 0.4 }), prompt: '서랍 열기' });
  lDrawer.door.name = 'listenDrawer';
  const interpKey = keyMesh('#B8A060');
  interpKey.position.set(0, 0.04, 0); interpKey.name = 'interpKey';
  lDrawer.inside.add(interpKey);
  B.item(interpKey, { id: 'interpKey', name: '통역원실 열쇠', icon: '🗝️', when: () => lDrawer.isOpen });

  // ====================== 통역원실 ======================
  B.door({ axis: 'x', at: -8, fixed: -CZ, material: doorMat, opensTo: '-z', lock: { key: 'interpKey' }, onOpen: () => { s.interp = true; } });
  box(scene, 1.6, 0.75, 0.6, wood, -8, 0.375, -7.6);
  ctx.collider(-8.8, -7.2, -8, -7.3);
  const roster = B.plate(canvasTexture(320, 420, (g, w, h) => {
    g.fillStyle = '#F0E8D0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7A1A1A'; g.fillRect(0, 0, w, 56);
    g.fillStyle = '#FFF'; g.font = "bold 26px 'Gowun Dodum', sans-serif"; g.textAlign = 'center'; g.fillText('근무표 · 12월 3일', w / 2, 38);
    g.fillStyle = '#2A2A2A'; g.font = "23px 'Gowun Dodum', sans-serif";
    ['당직: 리○○', '', '야간 점검 당번', '2조 · 4조', '', '순찰 1호: 복도', '순찰 2호: 동쪽 복도'].forEach((l, i) => g.fillText(l, w / 2, 110 + i * 40));
  }), 0.45, 0.6, -4.07, 1.65, -4.8, '-x');
  roster.name = 'roster';
  B.readable(roster, '근무표 보기', '근무표 · 12월 3일\n\n당직: 리○○\n\n야간 점검 당번: 2조 · 4조\n\n순찰 1호: 복도\n순찰 2호: 동쪽 복도');
  const dict = paperMesh('로한 사전', -8.5, 0.752, -7.55, 0.2, '#C8A080');
  scene.add(dict);
  B.readable(dict, '사전 펼치기', '로한 사전\n\n(손때 묻은 쪽)\nтайна — 비밀\nключ — 열쇠\nсегодня — 오늘');
  const iDrawer = B.cabinet({ x: -10.8, z: -7.7, w: 0.7, h: 0.6, d: 0.4, face: '+z', material: mat('#5A4030'), prompt: '서랍 열기', lock: { code: ['1203'], title: '서랍 자물쇠' } });
  iDrawer.door.name = 'interpDrawer';
  const iNote = labelPlane('번호는 сегодня', 0.22, 0.05, { bg: '#F0E8C8', size: 44 });
  iNote.position.set(0.35, 0.3, 0.03); iDrawer.door.add(iNote);
  const master = keyMesh('#D8C070', 1.1);
  master.position.set(0, 0.05, 0); master.name = 'master';
  iDrawer.inside.add(master);
  B.item(master, { id: 'master', name: '마스터키', icon: '🔑', when: () => iDrawer.isOpen, onTake: () => { s.master = true; } });

  // ====================== 감시실 ======================
  B.door({ axis: 'x', at: 9, fixed: -CZ, material: steelDoor, opensTo: '-z', lock: { code: ['2519'], title: '감시실 문' }, prompt: '숫자판 누르기', onOpen: () => { s.monitor = true; } });
  const monTex = (label, kind) => canvasTexture(256, 200, (g, w, h) => {
    g.fillStyle = '#0E1A12'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,220,170,.55)'; g.lineWidth = 3;
    if (kind === 'hall') { g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.4, h * 0.45); g.lineTo(w * 0.6, h * 0.45); g.lineTo(w, h); g.stroke(); g.strokeRect(w * 0.4, h * 0.25, w * 0.2, h * 0.2); }
    else if (kind === 'room') { g.strokeRect(30, 110, 120, 50); g.strokeRect(170, 70, 50, 90); g.beginPath(); g.arc(110, 80, 14, 0, Math.PI * 2); g.stroke(); }
    else { for (let i = 0; i < 6; i++) g.strokeRect(20 + i * 38, 60, 30, 100); }
    for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 2); }
    g.fillStyle = '#B8F0C0'; g.font = 'bold 20px monospace'; g.fillText(label, 10, 24);
    g.fillStyle = '#E04030'; g.beginPath(); g.arc(w - 18, 18, 6, 0, Math.PI * 2); g.fill();
  });
  [['CAM 1', 'hall'], ['CAM 2', 'hall'], ['CAM 3', 'hall'], ['CAM 4', 'hall'], ['501', 'room'], ['502', 'room'], ['503', 'room'], ['ARCHIVE', 'shelf']].forEach(([l, k], i) => {
    const x = 5.0 + (i % 4) * 0.62, y = 1.25 + Math.floor(i / 4) * 0.5;
    box(scene, 0.58, 0.46, 0.4, mat('#2A2A26'), x, y, -7.75);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshBasicMaterial({ map: monTex(l, k) }));
    sc.position.set(x, y, -7.54); scene.add(sc);
  });
  ctx.collider(4.7, 7.2, -8, -7.5);
  const monGlow = new THREE.PointLight(0x80e0a0, 2.5, 4, 2); monGlow.position.set(6, 1.5, -7); scene.add(monGlow);
  const rules = B.plate(canvasTexture(300, 400, (g, w, h) => {
    g.fillStyle = '#F0E8D0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7A1A1A'; g.fillRect(0, 0, w, 56);
    g.fillStyle = '#FFF'; g.font = "bold 26px 'Gowun Dodum', sans-serif"; g.textAlign = 'center'; g.fillText('야간 점검 수칙', w / 2, 38);
    g.fillStyle = '#2A2A2A'; g.font = "22px 'Gowun Dodum', sans-serif";
    ['점검 레버는', '오늘 점검 당번 조의', '번호만 올리고(▲)', '나머지는 내린다(▼).', '', '당번은 근무표를', '따를 것.'].forEach((l, i) => g.fillText(l, w / 2, 110 + i * 38));
  }), 0.45, 0.6, 13.93, 1.65, -4.6, '-x');
  rules.name = 'rules';
  B.readable(rules, '수칙 읽기', '야간 점검 수칙\n\n점검 레버는 오늘 점검 당번 조의\n번호만 올리고(▲) 나머지는 내린다(▼).\n\n당번은 근무표를 따를 것.');
  const logBook = paperMesh('근무 일지', 11.4, 0.792, -7.3, 0.15, '#F4F0E0', 0.24, 0.17);
  scene.add(logBook);
  B.readable(logBook, '일지 읽기', '근무 일지\n\n— 층 비밀번호를 관광객이 퍼뜨렸다는 보고.\n   502호 손님 감시 강화.\n— 당직실 열쇠는 점검 서랍에 둘 것.\n— 순찰조: 복도 끝에서 반드시 뒤돌아볼 것.\n— 소장 동지 직통 전화는 누구도 들지 말 것.');
  box(scene, 2.4, 0.06, 0.8, mat('#4A4A44', { metalness: 0.3 }), 10.4, 0.76, -7.3);
  box(scene, 2.4, 0.7, 0.05, mat('#3A3A36'), 10.4, 0.38, -6.92, true);
  ctx.collider(9.2, 11.6, -7.7, -6.9);
  const lp = new THREE.Group();
  lp.position.set(9.9, 1.02, -7.45);
  lp.rotation.x = -0.5;
  lp.name = 'leverPanel';
  scene.add(lp);
  box(lp, 1.0, 0.45, 0.03, mat('#2A2A28', { metalness: 0.5 }), 0, 0, -0.02, false);
  const lpTitle = labelPlane('점검 레버', 0.3, 0.07, { bg: '#2A2A28', color: '#E8E0C8', size: 60 });
  lpTitle.position.set(0, 0.18, 0.0); lp.add(lpTitle);
  const drawer = new THREE.Group();
  drawer.position.set(11.0, 0.62, -7.25);
  scene.add(drawer);
  box(drawer, 0.5, 0.12, 0.02, mat('#5A5A54', { metalness: 0.4 }), 0, 0, 0.36);
  box(drawer, 0.48, 0.01, 0.7, mat('#2A2A26'), 0, -0.05, 0);
  const dutyKey = keyMesh('#C8A040');
  dutyKey.position.set(0, -0.03, 0.15); dutyKey.name = 'dutyKey';
  drawer.add(dutyKey);
  B.item(dutyKey, { id: 'dutyKey', name: '당직실 열쇠', icon: '🔑', when: () => s.camsOff, onTake: () => { s.dutyKey = true; } });
  B.levers({
    parent: lp, z: 0.02, y: -0.04, answer: [false, true, false, true], labels: ['1', '2', '3', '4'],
    onSolve: () => {
      s.camsOff = true;
      cams.forEach((c) => { c.led.material.color.set('#202020'); c.cone.visible = false; });
      ctx.anim(slide(drawer.position, 'z', -6.85, 0.4));
      ctx.ui.toast('딸깍. 모니터 불빛이 꺼지고 서랍이 열렸어요.');
      monGlow.intensity = 0.4;
    },
  });

  // ====================== 당직실 ======================
  B.door({ axis: 'x', at: -16, fixed: CZ, material: doorMat, opensTo: '+z', lock: { key: 'dutyKey' } });
  box(scene, 0.9, 0.08, 2.0, metal, -19.4, 0.45, 6.6); box(scene, 0.9, 0.08, 2.0, metal, -19.4, 1.5, 6.6);
  box(scene, 0.85, 0.12, 1.9, mat('#5A6A4A'), -19.4, 0.55, 6.6); box(scene, 0.85, 0.12, 1.9, mat('#5A6A4A'), -19.4, 1.6, 6.6);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => box(scene, 0.04, 1.8, 0.04, metal, -19.4 + a * 0.43, 0.9, 6.6 + b * 0.98));
  ctx.collider(-19.9, -18.9, 5.6, 7.6);
  box(scene, 1.4, 0.75, 0.6, wood, -13.6, 0.375, 7.6);
  ctx.collider(-14.3, -12.9, 7.3, 8);
  const cap = new THREE.Group(); cap.position.set(-13.6, 0.75, 7.5); scene.add(cap);
  cylinder(cap, 0.14, 0.14, 0.08, mat('#3A4A30'), 0, 0.04, 0); box(cap, 0.3, 0.02, 0.12, mat('#1A1A1A'), 0, 0.01, 0.12);
  const board = B.plate(canvasTexture(400, 280, (g, w, h) => {
    g.fillStyle = '#2E3A30'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6A4A2A'; g.lineWidth = 12; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#E8E8DC'; g.font = "28px 'Gowun Dodum', sans-serif"; g.textAlign = 'center';
    ['열쇠함 번호 잊지 말 것!', '', '도청기 숫자를', '작은 수부터'].forEach((l, i) => g.fillText(l, w / 2, 70 + i * 48));
  }), 1.0, 0.7, -19.93, 1.65, 3.6, '+x');
  board.name = 'chalkboard';
  B.readable(board, '칠판 보기', '열쇠함 번호 잊지 말 것!\n\n도청기 숫자를 작은 수부터');
  const keyBox = B.cabinet({ x: -15.0, y: 1.2, z: 7.84, w: 0.5, h: 0.6, d: 0.2, face: '-z', material: mat('#7A6A40'), lock: { when: () => false, lockedText: '옆의 번호 자물쇠로 잠겨 있어요.' }, collide: false });
  keyBox.door.name = 'keyBox';
  const kbLock = new THREE.Group();
  kbLock.position.set(-16.0, 1.45, 7.92);
  kbLock.rotation.y = Math.PI;
  kbLock.name = 'keyBoxLock';
  scene.add(kbLock);
  box(kbLock, 0.34, 0.22, 0.02, mat('#3A3A34', { metalness: 0.5 }), 0, 0, 0, false);
  B.wheels({ parent: kbLock, z: 0.03, n: 3, answer: '247', onSolve: () => { s.keyBox = true; keyBox.open(); } });
  const archiveKey = keyMesh('#9A9AA0'); archiveKey.position.set(-0.1, 0.3, 0); archiveKey.name = 'archiveKey';
  const machineKey = keyMesh('#6A6A70'); machineKey.position.set(0.1, 0.12, 0); machineKey.name = 'machineKey';
  keyBox.inside.add(archiveKey, machineKey);
  B.item(archiveKey, { id: 'archiveKey', name: '서류실 열쇠', icon: '🗝️', when: () => keyBox.isOpen });
  B.item(machineKey, { id: 'machineKey', name: '기계실 열쇠', icon: '🗝️', when: () => keyBox.isOpen });

  // ====================== 503호 (다른 관광객, 뒤져진 방) ======================
  B.door({ axis: 'x', at: -7, fixed: CZ, material: doorMat, opensTo: '+z', lock: { key: 'master' } });
  bed(-10.6, 5.6, Math.PI / 2, '#A8A090');
  [[-5.5, 3.2, 0.4], [-8.2, 6.8, 1.2], [-6.4, 5.0, 2.1]].forEach(([x, z, r]) => scene.add(paperMesh('', x, 0.004, z, r, '#E8E0D0')));
  const suit = box(scene, 0.7, 0.2, 0.45, mat('#5A2A1A'), -4.6, 0.1, 6.6);
  suit.rotation.y = 0.4;
  const warnNote = paperMesh('쪽지', -6.0, 0.004, 4.2, 0.9, '#FFFDF0');
  warnNote.name = 'warnNote';
  scene.add(warnNote);
  B.readable(warnNote, '쪽지 읽기', '(구겨진 쪽지)\n\n소장실 책상의 빨간 전화.\n절대 들지 마라.\n들면 층 전체에 경보가 간다.\n\n— 먼저 온 사람이');
  const wardrobe = B.cabinet({ x: -3.0, z: 7.6, w: 1.2, h: 2.0, d: 0.6, face: '-z', material: mat('#6A4A2A'), shelves: [1.6], prompt: '옷장 열기' });
  wardrobe.door.name = 'wardrobe';
  box(wardrobe.inside, 0.5, 1.1, 0.08, mat('#3A3A40'), -0.25, 0.95, 0, false);
  const directorKey = keyMesh('#C8A040', 1.1);
  directorKey.position.set(0.25, 1.63, 0.05); directorKey.name = 'directorKey';
  wardrobe.inside.add(directorKey);
  B.item(directorKey, { id: 'directorKey', name: '소장실 열쇠', icon: '🗝️', when: () => wardrobe.isOpen, onTake: () => { s.directorKey = true; } });

  // ====================== 서류 보관실 ======================
  B.door({ axis: 'z', at: -11, fixed: 14, material: doorMat, opensTo: '-x', lock: { key: 'archiveKey' } });
  const recs = [
    { ch: 'ㄱ', x: 5.5, text: '인사 기록\n\n성명: 김○○\n직무: 청소\n근무번호: 2290' },
    { ch: 'ㄴ', x: 7.5, text: '인사 기록\n\n성명: 나○○\n직무: 통역\n근무번호: 1148' },
    { ch: 'ㄷ', x: 9.5, text: '인사 기록\n\n성명: 도○○\n직무: 순찰\n근무번호: 6603' },
    { ch: 'ㄹ', x: 11.5, text: '인사 기록\n\n성명: 리○○\n직무: 당직 근무\n근무번호: 3817\n\n비고: 소장실 금고 번호를\n근무번호를 거꾸로 해서 씀.\n보안 위반, 고칠 것.' },
  ];
  recs.forEach((r, i) => {
    const c = B.cabinet({ x: r.x, z: Z0 + 0.06 + 0.3, w: 0.8, h: 1.2, d: 0.6, face: '+z', material: mat('#6A6A62', { metalness: 0.4 }), prompt: '서랍장 열기' });
    c.door.name = 'cab' + i;
    const lab = labelPlane(r.ch, 0.14, 0.14, { bg: '#E8E0C8', size: 170, weight: 'bold' });
    lab.position.set(0.4, 1.0, 0.03); c.door.add(lab);
    const doc = labelPlane('인사 기록', 0.24, 0.32, { bg: '#E8DCC0', border: '#7A1A1A', size: 40 });
    doc.rotation.x = -Math.PI / 2; doc.position.set(0, 0.04, 0);
    doc.name = 'rec' + i;
    c.inside.add(doc);
    ctx.interact(doc, { prompt: () => c.isOpen ? '인사 기록 읽기' : null, use: () => { if (i === 3) s.record = true; ctx.ui.note(r.text); } });
  });
  const decoy = paperMesh('지시문', 7, 0.004, -9.5, 0.2, '#E8DCC0');
  scene.add(decoy);
  B.readable(decoy, '지시문 읽기', '지시문\n\n외국인 객실 청취 기록은\n매주 월요일 소각할 것.\n\n— 관리소장');

  // ====================== 관리소장실 ======================
  B.door({ axis: 'z', at: -10, fixed: 17, material: mat('#3A2410'), opensTo: '+x', lock: { key: 'directorKey' } });
  box(scene, 1.6, 0.78, 0.8, mat('#3A2410'), 20.6, 0.39, -12.6);
  ctx.collider(19.8, 21.4, -13, -12.2);
  const redPhone = new THREE.Group(); redPhone.position.set(20.2, 0.78, -12.5); redPhone.name = 'redPhone'; scene.add(redPhone);
  box(redPhone, 0.22, 0.08, 0.18, mat('#A81C14', { roughness: 0.3 }), 0, 0.04, 0);
  const redHandset = box(redPhone, 0.24, 0.05, 0.06, mat('#A81C14', { roughness: 0.3 }), 0, 0.105, 0);
  hitBox(redPhone, 0.3, 0.2, 0.24, 0, 0.06, 0);
  let phoneUsed = false;
  ctx.interact(redPhone, {
    prompt: () => phoneUsed ? null : '수화기 들기',
    use: () => {
      phoneUsed = true;
      ctx.anim(slide(redHandset.position, 'y', 0.3, 0.6));
      alertT = 60;
      ctx.penalty(CATCH_PENALTY);
      ctx.ui.toast('찌르릉— 층 전체에 경보가 울렸어요! (+1분, 1분 동안 경계)');
      later(1500, () => ctx.anim(slide(redHandset.position, 'y', 0.105, 0.6)));
      later(62000, () => { phoneUsed = false; });
    },
  });
  const safe = B.cabinet({ x: 21.64, z: -8.0, w: 0.6, h: 0.7, d: 0.55, face: '-x', material: mat('#3A3A3E', { metalness: 0.6, roughness: 0.4 }), lock: { code: ['7183'], title: '금고 비밀번호' }, prompt: '금고 열기' });
  safe.door.name = 'safe';
  const pass = new THREE.Group();
  pass.position.set(0.12, 0.06, 0); pass.name = 'pass';
  safe.inside.add(pass);
  box(pass, 0.14, 0.006, 0.09, mat('#E8E0C8'), 0, 0, 0);
  box(pass, 0.14, 0.007, 0.025, mat('#A8241C'), 0, 0, -0.03);
  hitBox(pass, 0.18, 0.1, 0.16);
  B.item(pass, { id: 'pass', name: '출입증', icon: '🪪', when: () => safe.isOpen });
  const wiring = labelPlane('배선도', 0.16, 0.12, { bg: '#C8DCF0', size: 40 });
  wiring.position.set(-0.14, 0.2, -0.24); wiring.name = 'wiring';   // 금고 안쪽 벽에 세워 둬요
  hitBox(wiring, 0.2, 0.18, 0.06);
  safe.inside.add(wiring);
  ctx.interact(wiring, { prompt: () => safe.isOpen ? '배선도 보기' : null, use: () => ctx.ui.note('배선도 · 기계실 배전반\n\n엘리베이터 야간 전원:\n2 · 3 · 5번만 올림(▲)\n나머지는 내림(▼)') });
  B.plate(landscape(), 1.0, 0.65, 19.5, 1.8, -13.93, '+z', mat('#C8A040', { metalness: 0.6 }));

  // ====================== 기계실 ======================
  B.door({ axis: 'z', at: -3.5, fixed: 17, material: steelDoor, opensTo: '+x', lock: { key: 'machineKey' } });
  cylinder(scene, 0.5, 0.5, 2.0, mat('#5A5048', { metalness: 0.5 }), 20.8, 1.0, -2.3);
  ctx.collider(20.3, 21.3, -2.8, -1.5);
  [[-5.4, 0.08], [-4.9, 0.1]].forEach(([z, r]) => cylinder(scene, r, r, H, mat('#4A4038', { metalness: 0.5 }), 21.7, H / 2, z));
  const bp = new THREE.Group();
  bp.position.set(21.92, 1.3, -4.0);
  bp.rotation.y = -Math.PI / 2;
  bp.name = 'breaker';
  scene.add(bp);
  box(bp, 1.5, 0.6, 0.03, mat('#4A4A50', { metalness: 0.5 }), 0, 0, -0.02, false);
  const bpTitle = labelPlane('배전반', 0.24, 0.07, { bg: '#E8C040', size: 80 });
  bpTitle.position.set(0, 0.24, 0); bp.add(bpTitle);
  B.levers({ parent: bp, z: 0.02, answer: [false, true, true, false, true, false], labels: ['1', '2', '3', '4', '5', '6'], onSolve: () => {
    s.power = true; cardLed.material.color.set('#C03020'); sound.play('zap');
    ctx.ui.toast('웅— 어딘가에서 엘리베이터가 움직이는 진동이 느껴져요.');
  } });

  // ====================== 감시 카메라 ======================
  // base: 카메라가 정면으로 보는 방향(0 = +z)
  const cams = [[-12, -CZ + 0.08, 0], [-4, -CZ + 0.08, 0], [5, -CZ + 0.08, 0], [14.08, -6, Math.PI / 2]].map(([x, z, base], i) => {
    const g = new THREE.Group();
    g.position.set(x, 2.7, z);
    g.rotation.y = base;
    scene.add(g);
    box(g, 0.06, 0.2, 0.06, metal, 0, 0.1, -0.02, false);
    const head = new THREE.Group(); g.add(head);
    box(head, 0.14, 0.12, 0.3, mat('#D8D8D0'), 0, 0, 0.12, false);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#FF2010' }));
    led.position.set(0.05, 0.05, 0.27); head.add(led);
    head.rotation.x = 0.45;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1, 0, 1, 1, 0, 1], 3));
    const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#FF2010', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    cone.position.set(x, 0.02, z);
    cone.raycast = () => {};
    scene.add(cone);
    return { x, z, base, head, led, cone, phase: i * 2.1, a: 0 };
  });
  const CAM_HALF = 0.38, CAM_RANGE = 7;

  // ====================== 경비원 둘 ======================
  function makeGuard() {
    const guard = new THREE.Group();
    const uni = mat('#3A4A30', { roughness: 0.9 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.6, 4, 10), uni); torso.position.y = 1.15; guard.add(torso);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.8, 10), mat('#2A3424')); legs.position.y = 0.42; guard.add(legs);
    const ghead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat('#B89878')); ghead.position.y = 1.68; guard.add(ghead);
    cylinder(guard, 0.16, 0.15, 0.1, uni, 0, 1.8, 0);
    cylinder(guard, 0.161, 0.161, 0.03, mat('#A8241C'), 0, 1.77, 0);
    box(guard, 0.22, 0.02, 0.12, mat('#1A1A1A'), 0, 1.76, 0.14, false);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 8), uni); armR.position.set(0.24, 1.2, 0.12); armR.rotation.x = -1.1; guard.add(armR);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 8), uni); armL.position.set(-0.24, 1.1, 0); guard.add(armL);
    cylinder(guard, 0.03, 0.035, 0.18, mat('#2A2A2A', { metalness: 0.5 }), 0.24, 1.2, 0.42).rotation.x = Math.PI / 2;
    const torch = new THREE.SpotLight(0xfff0c8, 30, 10, 0.42, 0.45, 2);
    torch.position.set(0.24, 1.2, 0.5);
    const tTarget = new THREE.Object3D(); tTarget.position.set(0.24, 0.2, 4);
    guard.add(torch, tTarget); torch.target = tTarget;
    guard.traverse((o) => { o.raycast = () => {}; });
    scene.add(guard);
    return guard;
  }
  // axis 'x': z 고정, x를 따라 이동 / axis 'z': x 고정, z를 따라 이동
  const guards = [
    { mesh: makeGuard(), axis: 'x', fixed: 0, min: -19, max: 16, pos: -17, dir: 1, pause: 0, look: 0 },
    { mesh: makeGuard(), axis: 'z', fixed: 15.5, min: -13, max: -0.5, pos: -12, dir: 1, pause: 0, look: 0 },
  ];
  guards[0].mesh.name = 'guard'; guards[1].mesh.name = 'guard2';
  const GUARD_SPEED = 1.15, GUARD_FOV = 0.62, GUARD_RANGE = 7.5;
  const placeGuard = (G) => {
    if (G.axis === 'x') G.mesh.position.set(G.pos, G.mesh.position.y, G.fixed); else G.mesh.position.set(G.fixed, G.mesh.position.y, G.pos);
  };
  const faceOf = (G) => (G.axis === 'x' ? (G.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (G.dir > 0 ? 0 : Math.PI));
  guards.forEach(placeGuard);

  // 벽에 가렸는지 (경비원 눈 → 내 몸)
  const ray = new THREE.Raycaster();
  const eye = new THREE.Vector3(), target = new THREE.Vector3(), dirV = new THREE.Vector3();
  function clearSight(G, p, d) {
    eye.set(G.mesh.position.x, 1.6, G.mesh.position.z);
    target.set(p.x, p.y - 0.3, p.z);
    dirV.subVectors(target, eye).normalize();
    ray.set(eye, dirV); ray.far = d;
    const hits = ray.intersectObjects(scene.children, true);
    return !hits.some((h) => h.distance < d - 0.35 && h.object.visible !== false && !(h.object.material && (h.object.material.transparent || h.object.material.visible === false)));
  }

  // ====================== 들킴 화면 ======================
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: '#C01010', transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  warn.position.set(0, 0, -0.3); warn.renderOrder = 998; camera.add(warn);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  dark.position.set(0, 0, -0.29); dark.renderOrder = 999; camera.add(dark);
  warn.raycast = () => {}; dark.raycast = () => {};
  let meter = 0, caughtT = 0, losT = 0;
  const losCache = [false, false];
  const calm = () => !!globalThis.__escapeCalm;   // 자동 점검용: 들키지 않게

  function getCaught() {
    caught++;
    caughtT = 1.4;
    meter = 0;
    ctx.penalty(CATCH_PENALTY);
    later(500, () => {
      const p = ctx.player();
      p.x = EX; p.z = 6.6;
      guards[0].pos = Math.random() < 0.5 ? -18 : 15; guards[0].dir = guards[0].pos < 0 ? 1 : -1; guards[0].pause = 2;
      ctx.ui.toast('경비원에게 들켜 엘리베이터 홀로 끌려왔어요. (+1분)');
    });
  }

  ctx.setGoal('엘리베이터에 없는 5층에 내렸어요. 들키지 말고 출입증을 찾고, 엘리베이터 전원을 살려 나가요.');

  return {
    update(dt) {
      const t = performance.now() / 1000;
      alertT = Math.max(0, alertT - dt);
      const alert = alertT > 0;
      tubes.forEach((T) => {
        T.flick -= dt;
        if (T.flick < 0) T.flick = 5 + Math.random() * 12;
        const off = T.flick < 0.25 && Math.random() < 0.6;
        T.l.intensity = off ? T.base * 0.15 : T.base;
        T.l.color.set(alert && Math.sin(t * 6) > 0 ? 0xff3020 : T.color);
        T.t.material.emissiveIntensity = off ? 0.15 : 1.2;
      });
      cams.forEach((c) => {
        if (s.camsOff) return;
        c.a = Math.sin(t * 0.55 + c.phase) * 0.95;
        c.head.rotation.y = c.a;
        const L = Math.min(CAM_RANGE, 2.9 / Math.max(Math.cos(c.a), 0.25));
        const w = Math.tan(CAM_HALF) * L;
        const pos = c.cone.geometry.attributes.position;
        pos.setXYZ(1, -w, 0, L); pos.setXYZ(2, w, 0, L); pos.needsUpdate = true;
        c.cone.rotation.y = c.base + c.a;
      });
      const speed = GUARD_SPEED * (alert ? 1.6 : 1);
      guards.forEach((G) => {
        if (G.pause > 0) {
          G.pause -= dt; G.look += dt;
          G.mesh.rotation.y = faceOf(G) + Math.sin(G.look * 1.6) * 0.9;
          if (G.pause <= 0) G.dir *= -1;
        } else {
          G.pos += G.dir * speed * dt;
          if (G.pos > G.max || G.pos < G.min) { G.pos = Math.max(G.min, Math.min(G.max, G.pos)); G.pause = alert ? 1.2 : 2.8; G.look = 0; }
          G.mesh.rotation.y = faceOf(G);
          G.mesh.position.y = Math.abs(Math.sin(t * 6)) * 0.03;
        }
        placeGuard(G);
      });
      // 들킴 판정
      const p = ctx.player();
      const crouch = p.y < 1.3;
      losT -= dt;
      const checkLos = losT <= 0;
      if (checkLos) losT = 0.12;
      let seen = 0;
      if (!calm() && caughtT <= 0) {
        guards.forEach((G, gi) => {
          const fy = G.mesh.rotation.y, fx = Math.sin(fy), fz = Math.cos(fy);
          const dx = p.x - G.mesh.position.x, dz = p.z - G.mesh.position.z, d = Math.hypot(dx, dz);
          const range = (crouch ? GUARD_RANGE * 0.45 : GUARD_RANGE) * (alert ? 1.3 : 1);
          const inCone = d < range && (dx * fx + dz * fz) / (d || 1) > Math.cos(GUARD_FOV);
          const touching = d < 1.0;
          if (inCone || touching) {
            if (checkLos) losCache[gi] = clearSight(G, p, d);
            if (losCache[gi]) seen = Math.max(seen, touching ? 4 : 2.2);
          } else losCache[gi] = false;
        });
        const inCorridor = (p.z > -CZ && p.z < CZ) || (p.x > 14 && p.x < 17 && p.z < CZ);
        if (!s.camsOff && inCorridor) cams.forEach((c) => {
          const vx = p.x - c.x, vz = p.z - c.z, dd = Math.hypot(vx, vz);
          let ang = Math.atan2(vx, vz) - c.base;
          ang = Math.atan2(Math.sin(ang), Math.cos(ang));
          if (dd < CAM_RANGE && Math.abs(ang - c.a) < CAM_HALF) seen = Math.max(seen, 1.3);
        });
      }
      if (caughtT > 0) {
        caughtT -= dt;
        dark.material.opacity = caughtT > 0.9 ? Math.min(1, (1.4 - caughtT) * 3) : Math.max(0, caughtT / 0.9);
        warn.material.opacity = 0;
      } else {
        meter = seen ? meter + dt * seen : Math.max(0, meter - dt * 0.7);
        warn.material.opacity = Math.min(0.45, meter * 0.45);
        if (meter >= 1) getCaught();
      }
      const near = guards.some((G) => Math.hypot(p.x - G.mesh.position.x, p.z - G.mesh.position.z) < 7);
      ctx.setStatus((alert ? '🚨 경계 중 ' + Math.ceil(alertT) + '초 · ' : '') + (seen && caughtT <= 0 ? '⚠️ 보고 있어요!' : near ? '👣 경비원이 가까이 있어요' : '') + (caught ? '  · 들킨 횟수 ' + caught : ''));
    },
    hint() {
      if (!s.diary) return '502호 책상 위 여행 수첩을 읽어 보세요.';
      if (!s.bag) return '502호 가방 번호는 침대 위 여권 번호 끝 세 자리예요.';
      if (!(s.bugs.phone && s.bugs.lamp && s.bugs.frame)) return '501호에 숨은 도청기가 셋 있어요. 전화기, 전등, 액자를 살펴보세요.';
      if (!s.listen) return '도청실 문 옆 판의 순서대로 도청기 숫자를 이어서 눌러요.';
      if (!s.monitor) return '녹취록대로 붉은 라벨 테이프만 왼쪽부터 읽고, 502호 가방 속 러시아 숫자표로 바꿔요.';
      if (!ctx.inv.has('interpKey') && !s.interp) return '도청실 서랍에 통역원실 열쇠가 있어요.';
      if (!s.master) return '통역원실 서랍 번호는 сегодня(오늘)예요. 근무표의 날짜를 월·일 네 자리로.';
      if (!s.camsOff) return '감시실 수칙: 근무표의 점검 당번 조(2조·4조) 레버만 올리고 나머지는 내려요.';
      if (!s.dutyKey) return '감시실 책상 서랍에서 당직실 열쇠를 챙겨요.';
      if (!s.keyBox) return '당직실 칠판대로 도청기 숫자를 작은 수부터 열쇠함에 맞춰요.';
      if (!s.directorKey) return '마스터키로 503호를 열고 옷장을 살펴보세요.';
      if (!s.record) return '서류 보관실 서랍장 중 당직(리○○)의 첫 글자 서랍이에요.';
      if (!ctx.inv.has('pass') && !s.pass) return '소장실 금고 번호는 당직의 근무번호를 거꾸로 한 거예요. 빨간 전화는 들지 마세요.';
      if (!s.power) return '금고 속 배선도대로 기계실 배전반을 맞춰요.';
      return '엘리베이터 판에 출입증을 대고, 수첩의 계산대로 층 비밀번호를 눌러요. 귀의 수는 501호 쪽지에 있어요.';
    },
    dispose() { timers.forEach(clearTimeout); },
  };

  function bed(x, z, ry, sheet) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    box(g, 2.0, 0.4, 1.0, wood, 0, 0.2, 0);
    box(g, 1.95, 0.14, 0.95, mat(sheet), 0, 0.47, 0);
    box(g, 0.08, 0.9, 1.0, wood, -1.0, 0.45, 0);
    box(g, 0.4, 0.1, 0.7, mat('#F0EAD8'), -0.75, 0.58, 0);
    const c = Math.abs(Math.cos(ry)) > 0.5;
    ctx.collider(x - (c ? 1.0 : 0.5), x + (c ? 1.0 : 0.5), z - (c ? 0.5 : 1.0), z + (c ? 0.5 : 1.0));
  }
}
