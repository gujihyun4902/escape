// 난이도 중 — 밤의 구관 교사 (공포, 방 5개, 퍼즐 8개)
// 교무실(시작) · 1학년 교실 · 중앙 복도 · 방송실 · 숙직실, 출구는 중앙 복도 북쪽 현관 출구.
import * as THREE from '../../vendor/three.module.js';
import { canvasTexture, mat, box, cylinder, tween, slide, hitBox, labelPlane } from '../kit.js';
import { builder, keyMesh, paperMesh } from '../build.js';

const H = 3.0;
const X0 = -6, X1 = 9, Z0 = -6, Z1 = 6;

export default {
  id: 'school-nightmare',
  level: '중',
  name: '밤의 구관 교사',
  desc: '방 5개 · 퍼즐 8개 · 학교 공포 깜놀 · 30~40분',
  ready: true,
  scary: true,
  goal: '밤의 구관 교사에서 빠져나가기',
  ambient: 'hospital',
  maxHints: 3,
  room: { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 },
  spawn: { x: -3.0, z: 4.5, yaw: 0 },
  rooms: [
    { name: '교무실', x0: -6, x1: 0, z0: 0, z1: 6 },
    { name: '1학년 교실', x0: -6, x1: 0, z0: -6, z1: 0 },
    { name: '중앙 복도', x0: 0, x1: 3, z0: -6, z1: 6 },
    { name: '방송실', x0: 3, x1: 9, z0: 0, z1: 6 },
    { name: '숙직실', x0: 3, x1: 9, z0: -6, z1: 0 },
  ],
  build,
};

function build(ctx) {
  const { scene, camera, sound } = ctx;
  const B = builder(ctx, { H });
  const s = {
    corridor: false,
    locker: false,
    classKey: false,
    radioKey: false,
    power: false,
    duty: false,
    bell: false,
    gateKey: false,
    scareHall: false,
    scareRadio: false,
    scareKey: false,
  };
  let blackout = 0;
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  scene.background = new THREE.Color('#07090B');
  scene.fog = new THREE.FogExp2(0x07090b, 0.055);

  // ---------- 조명 ----------
  scene.add(new THREE.HemisphereLight(0xb8cad4, 0x16181a, 0.35));
  const addLamp = (x, z, intensity = 7) => {
    const l = new THREE.PointLight(0xdce8f0, intensity, 9, 2);
    l.position.set(x, H - 0.3, z);
    scene.add(l);
    return l;
  };
  const lightFaculty = addLamp(-3, 3, 8);
  const lightClass = addLamp(-3, -3, 6.5);
  const lightHall = addLamp(1.5, 0, 4.5);
  const lightRadio = addLamp(6, 3, 0.8);
  const lightDuty = addLamp(6, -3, 7);

  // ---------- 바닥·천장·벽 ----------
  const floorTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6E6356';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#52483E';
    g.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  }, [15, 12]);
  B.floor(X0, Z0, X1, Z1, mat(0xffffff, { map: floorTex }));
  B.floor(X0, Z0, X1, Z1, mat('#8E9690'), H, true);

  const wallMat = mat('#A8B2AA', { roughness: 0.88 });
  const woodMat = mat('#6B4423', { roughness: 0.72 });
  const metalMat = mat('#5A6268', { metalness: 0.6, roughness: 0.45 });
  const darkMat = mat('#1E2226', { metalness: 0.7, roughness: 0.5 });
  const doorMat = mat('#7A5230', { roughness: 0.7 });

  // 외벽
  B.wall('x', Z1, X0, X1, wallMat);
  B.wall('x', Z0, X0, X1, wallMat);
  B.wall('z', X0, Z0, Z1, wallMat);
  B.wall('z', X1, Z0, Z1, wallMat);

  // 내벽 및 통로 개구부
  B.wall('x', 0, -6, 0, wallMat, [{ at: -3, w: 1.0, h: 2.2 }]);
  B.wall('z', 0, -6, 6, wallMat, [{ at: 3, w: 1.0, h: 2.2 }]);
  B.wall('z', 3, -6, 6, wallMat, [
    { at: 3, w: 1.0, h: 2.2 },
    { at: -3, w: 1.0, h: 2.2 },
  ]);
  B.wall('x', 0, 3, 9, wallMat);

  // 방 명패
  B.sign('교무실', -3, 2.38, 0.07, '+z');
  B.sign('1학년 교실', -3, 2.38, -0.07, '-z');
  B.sign('중앙 복도', 0.07, 2.38, 3, '+x');
  B.sign('방송실', 2.93, 2.38, 3, '-x');
  B.sign('숙직실', 2.93, 2.38, -3, '-x');

  // ---------- 깜놀 실루엣 ----------
  const figure = new THREE.Group();
  const darkFig = new THREE.MeshBasicMaterial({ color: '#020203' });
  const figBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.2, 4, 12), darkFig);
  figBody.position.y = 0.95;
  figBody.scale.z = 0.75;
  figure.add(figBody);
  const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), darkFig);
  figHead.scale.set(0.95, 1.3, 1.0);
  figHead.position.set(0.02, 1.84, 0);
  figHead.rotation.z = -0.25;
  figure.add(figHead);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#F2F6F4' });
  [-0.045, 0.045].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), eyeMat);
    eye.position.set(ex, 1.86, 0.14);
    figure.add(eye);
  });
  figure.visible = false;
  scene.add(figure);

  function showGhost(x, z, ms = 650) {
    if (!ctx.scare) return;
    const p = ctx.player();
    figure.position.set(x, 0, z);
    figure.rotation.y = Math.atan2(p.x - x, p.z - z);
    figure.visible = true;
    sound.play('creak');
    later(ms, () => {
      figure.visible = false;
    });
  }

  // ---------- 문 & 키패드 ----------
  const doorClass = B.door({
    axis: 'x',
    at: -3,
    fixed: 0,
    material: doorMat,
    opensTo: '-z',
    lock: { key: 'classKey' },
  });

  const doorHall = B.door({
    axis: 'z',
    at: 3,
    fixed: 0,
    material: doorMat,
    opensTo: '+x',
    lock: { when: () => s.corridor, lockedText: '번호 키패드로 잠겨 있어요.' },
  });

  const padHall = box(scene, 0.06, 0.28, 0.2, darkMat, 0.08, 1.35, 2.2);
  ctx.interact(padHall, {
    prompt: () => (s.corridor ? null : '복도 키패드 누르기'),
    use: () => {
      ctx.ui.keypad({
        title: '구관 출입 키패드',
        length: 4,
        check: (code) => code === '0512',
        onSuccess: () => {
          s.corridor = true;
          sound.play('unlock');
          ctx.ui.toast('잠금이 해제되었습니다.');
          showGhost(1.5, -2.5, 800);
        },
      });
    },
  });

  const doorRadio = B.door({
    axis: 'z',
    at: 3,
    fixed: 3,
    material: doorMat,
    opensTo: '+x',
    lock: { key: 'radioKey' },
  });

  const doorDuty = B.door({
    axis: 'z',
    at: -3,
    fixed: 3,
    material: doorMat,
    opensTo: '+x',
    lock: { when: () => s.duty, lockedText: '번호 키패드로 잠겨 있어요.' },
  });

  const padDuty = box(scene, 0.06, 0.28, 0.2, darkMat, 2.92, 1.35, -2.2);
  ctx.interact(padDuty, {
    prompt: () => (s.duty ? null : '숙직실 키패드 누르기'),
    use: () => {
      ctx.ui.keypad({
        title: '숙직실 잠금장치',
        length: 4,
        check: (code) => code === '1994',
        onSuccess: () => {
          s.duty = true;
          sound.play('unlock');
          ctx.ui.toast('잠금이 해제되었습니다.');
          showGhost(7.5, -3.5, 800);
        },
      });
    },
  });

  // ====================== 1. 교무실 (x -6~0, z 0~6) ======================
  box(scene, 2.2, 0.85, 0.85, woodMat, -4.2, 0.425, 2.5);
  ctx.collider(-5.3, -3.1, 2.075, 2.925);

  const classKey = keyMesh('#D4AF37', 0.9);
  classKey.position.set(-4.4, 0.88, 2.45);
  scene.add(classKey);
  B.item(classKey, {
    id: 'classKey',
    name: '황동 열쇠',
    icon: '🔑',
    onTake: () => {
      s.classKey = true;
    },
  });

  const noteFaculty = paperMesh('방송 점검표', -3.5, 0.86, 2.5, -Math.PI / 2, '#FFFDF5', 0.24, 0.17);
  scene.add(noteFaculty);
  B.readable(
    noteFaculty,
    '점검표 읽기',
    '[교내 방송 설비 점검표]\n\n1번 회로는 야간 안내 송출을 위해\n첫 번째로 켜 두어야 한다.\n나머지 회로는 복도 및 방송실 기록 확인.'
  );

  const plaque = B.plate(
    canvasTexture(512, 256, (g, w, h) => {
      g.fillStyle = '#F2EFE6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#222222';
      g.font = 'bold 34px sans-serif';
      g.textAlign = 'center';
      g.fillText('구관 교사 준공 기념패', w / 2, 95);
      g.fillText('1997. 05. 12', w / 2, 165);
    }),
    1.1,
    0.55,
    -5.93,
    1.75,
    3.8,
    '+x'
  );
  B.look(plaque, '기념패 보기', '구관 교사 준공 기념패 — 1997. 05. 12');

  const classNo = B.plate(
    canvasTexture(384, 256, (g, w, h) => {
      g.fillStyle = '#E7ECE8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1B3629';
      g.font = 'bold 32px sans-serif';
      g.textAlign = 'center';
      g.fillText('야간 자율학습 안내', w / 2, 95);
      g.fillText('대상 학급 : 4반', w / 2, 165);
    }),
    0.85,
    0.55,
    -1.5,
    1.75,
    5.93,
    '-z'
  );
  B.look(classNo, '안내판 보기', '야간 자율학습 대상 학급: 4반');

  // ====================== 2. 1학년 교실 (x -6~0, z -6~0) ======================
  const board = B.plate(
    canvasTexture(640, 320, (g, w, h) => {
      g.fillStyle = '#233D30';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#EEF4EE';
      g.font = 'bold 28px sans-serif';
      g.textAlign = 'center';
      g.fillText('출입 비밀번호 안내 메모', w / 2, 85);
      g.fillText('구관 개교 월일 네 자리로 설정해 둠', w / 2, 155);
      g.fillText('(교무실 벽면 기념패 확인)', w / 2, 225);
    }),
    1.8,
    0.9,
    -3.0,
    1.65,
    -5.93,
    '+z'
  );
  B.look(board, '칠판 메모 보기', '구관 개교 월일 네 자리로 설정해 둠');

  box(scene, 0.85, 0.78, 0.55, woodMat, -4.6, 0.39, -3.5);
  ctx.collider(-5.025, -4.175, -3.775, -3.225);

  const seatSign = B.plate(
    canvasTexture(256, 128, (g, w, h) => {
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#222222';
      g.font = 'bold 24px sans-serif';
      g.textAlign = 'center';
      g.fillText('좌석 배정 : 3번 분단', w / 2, 68);
    }),
    0.6,
    0.3,
    -4.6,
    1.1,
    -5.93,
    '+z'
  );
  B.look(seatSign, '자리표 보기', '좌석 배정: 3번 분단');

  const eyeChart = B.plate(
    canvasTexture(320, 512, (g, w, h) => {
      g.fillStyle = '#F7F7F2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#111111';
      g.font = 'bold 34px sans-serif';
      g.textAlign = 'center';
      g.fillText('시력 측정표', w / 2, 120);
      g.fillText('기준 판독값', w / 2, 230);
      g.fillText('번호 : 94', w / 2, 350);
    }),
    0.65,
    1.0,
    -5.93,
    1.65,
    -1.8,
    '+x'
  );
  B.look(eyeChart, '시력표 보기', '시력 측정표 번호: 94');

  const lockerPad = box(scene, 0.26, 0.26, 0.08, darkMat, -1.4, 1.25, -5.93);
  ctx.interact(lockerPad, {
    prompt: () => (s.locker ? null : '사물함 자물쇠 조작'),
    use: () => {
      ctx.ui.keypad({
        title: '사물함 번호 자물쇠',
        length: 3,
        check: (code) => code === '483',
        onSuccess: () => {
          s.locker = true;
          sound.play('unlock');
          ctx.ui.toast('사물함 잠금이 풀렸습니다.');
        },
      });
    },
  });

  const radioKey = keyMesh('#8AA8BD', 0.9);
  radioKey.position.set(-1.4, 0.95, -5.5);
  scene.add(radioKey);
  B.item(radioKey, {
    id: 'radioKey',
    name: '방송실 열쇠',
    icon: '🗝️',
    when: () => s.locker,
    onTake: () => {
      s.radioKey = true;
    },
  });

  // ====================== 3. 중앙 복도 (x 0~3, z -6~6) ======================
  const hallNotice = B.plate(
    canvasTexture(512, 384, (g, w, h) => {
      g.fillStyle = '#36433B';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#EEF3EF';
      g.font = 'bold 26px sans-serif';
      g.textAlign = 'center';
      g.fillText('[복도 사물함 공지]', w / 2, 75);
      g.fillText('지정 사물함 번호 : 8번', w / 2, 145);
      g.fillText('2번 회로는 가장 마지막에', w / 2, 225);
      g.fillText('조작하도록 주의할 것.', w / 2, 285);
    }),
    1.2,
    0.85,
    0.07,
    1.65,
    -1.2,
    '+x'
  );
  B.look(hallNotice, '복도 공지 보기', '지정 사물함 번호: 8번 / 2번 회로는 마지막에 조작');

  box(scene, 0.9, 1.75, 0.45, metalMat, 1.5, 0.875, 5.4);
  ctx.collider(1.05, 1.95, 5.175, 5.625);

  box(scene, 1.2, 2.3, 0.12, mat('#2D5A3C'), 1.5, 1.15, -5.92);
  B.sign('현관 출구', 1.5, 2.48, -5.93, '+z');

  const gateReader = box(scene, 0.18, 0.26, 0.06, darkMat, 2.3, 1.3, -5.93);
  ctx.interact(gateReader, {
    prompt: () => '카드 단말기 확인',
    use: () => {
      if (!ctx.inv.has('gateKey')) {
        ctx.ui.toast('출입 카드키가 필요합니다.');
        return;
      }
      sound.play('unlock');
      ctx.ui.toast('출구 잠금이 해제되었습니다.');
      later(900, ctx.finish);
    },
  });

  // ====================== 4. 방송실 (x 3~9, z 0~6) ======================
  box(scene, 1.8, 0.8, 0.75, woodMat, 7.2, 0.4, 4.2);
  ctx.collider(6.3, 8.1, 3.825, 4.575);

  const radioNote = B.plate(
    canvasTexture(420, 260, (g, w, h) => {
      g.fillStyle = '#CFD4CE';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2B1D1D';
      g.font = 'bold 26px sans-serif';
      g.textAlign = 'center';
      g.fillText('불이 꺼져서 아무것도 안 보여...', w / 2, 70);
      g.fillText('1번 다음에는 3번 회로를', w / 2, 135);
      g.fillText('바로 켜 주면 좋겠어.', w / 2, 190);
    }),
    0.95,
    0.6,
    8.93,
    1.55,
    2.2,
    '-x'
  );
  B.look(radioNote, '방송실 메모 보기', '1번 다음에는 3번 회로를 바로 켜 주면 좋겠어.');

  const breakerPanel = box(scene, 0.75, 0.35, 0.1, metalMat, 5.8, 1.4, 0.08);
  let breakerClicks = 0;
  ctx.interact(breakerPanel, {
    prompt: () => (s.power ? null : '배전 회로 조작'),
    use: () => {
      if (s.power) return;
      breakerClicks += 1;
      sound.play('click');
      if (breakerClicks >= 3) {
        s.power = true;
        lightRadio.intensity = 10;
        hiddenPlate.visible = true;
        sound.play('unlock');
        ctx.ui.toast('방송실 보조등이 켜지며 벽면 숫자가 드러납니다.');
        showGhost(7.2, 4.2, 750);
      } else {
        ctx.ui.toast('회로 스위치를 조작했습니다.');
      }
    },
  });

  const hiddenPlate = B.plate(
    canvasTexture(380, 220, (g, w, h) => {
      g.fillStyle = '#D8DDD6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1E3F66';
      g.font = 'bold 30px sans-serif';
      g.textAlign = 'center';
      g.fillText('[조명 반사 표식]', w / 2, 75);
      g.fillText('숙직실 앞자리 : 19', w / 2, 145);
    }),
    0.9,
    0.5,
    6.0,
    1.75,
    5.93,
    '-z'
  );
  hiddenPlate.visible = false;

  // ====================== 5. 숙직실 (x 3~9, z -6~0) ======================
  box(scene, 2.0, 0.78, 0.9, woodMat, 6.5, 0.39, -4.5);
  ctx.collider(5.5, 7.5, -4.95, -4.05);

  const noteDuty = paperMesh('야간 순찰 일지', 6.1, 0.80, -4.4, -Math.PI / 2, '#FFFDF5', 0.24, 0.17);
  scene.add(noteDuty);
  B.readable(
    noteDuty,
    '순찰 일지 읽기',
    '[숙직실 야간 순찰 일지]\n\n금고 해제 전 호출 벨 버튼을\n아래 순서대로 눌러 확인할 것.\n\n1단계 : 3번 벨\n2단계 : 1번 벨\n3단계 : 4번 벨\n4단계 : 2번 벨'
  );

  const bellBox = box(scene, 0.95, 0.3, 0.1, darkMat, 6.5, 1.45, -5.93);
  let bellClicks = 0;
  ctx.interact(bellBox, {
    prompt: () => (s.bell ? null : '호출 벨 누르기'),
    use: () => {
      if (s.bell) return;
      bellClicks += 1;
      sound.play('click');
      if (bellClicks >= 4) {
        s.bell = true;
        sound.play('unlock');
        ctx.ui.toast('숙직실 금고가 열렸습니다.');
        showGhost(6.5, -4.5, 750);
      } else {
        ctx.ui.toast('벨 소리가 울렸습니다.');
      }
    },
  });

  const gateKey = keyMesh('#2A6FDB', 1.0);
  gateKey.position.set(8.2, 0.85, -4.5);
  scene.add(gateKey);
  B.item(gateKey, {
    id: 'gateKey',
    name: '현관 카드키',
    icon: '💳',
    when: () => s.bell,
    onTake: () => {
      s.gateKey = true;
    },
  });

  ctx.setGoal('밤의 구관 교사에서 빠져나가기');

  return {
    update(dt) {
      if (blackout > 0) blackout -= dt;

      if (!s.scareKey && ctx.inv.has('radioKey')) {
        s.scareKey = true;
        showGhost(-3.0, -3.5, 650);
      }

      const p = ctx.player();
      if (p) {
        if (!s.scareHall && p.x > 0.3 && p.x < 2.7 && p.z > 1.2 && p.z < 4.5) {
          s.scareHall = true;
          showGhost(1.5, -1.5, 700);
        }
        if (!s.scareRadio && p.x > 3.4 && p.z > 0.5 && p.z < 5.5) {
          s.scareRadio = true;
          showGhost(6.5, 2.5, 700);
        }
      }
    },
    hint() {
      if (!s.classKey && !s.corridor) return '교무실 책상 위에서 황동 열쇠와 방송 점검표를 확인해 보세요.';
      if (!s.corridor) return '1학년 교실 칠판 메모와 교무실 기념패 날짜를 합쳐 복도 키패드(0512)를 풀어 보세요.';
      if (!s.locker && !s.radioKey) return '교무실 반 번호(4), 복도 사물함 번호(8), 1학년 교실 분단 번호(3)를 사물함 자물쇠에 입력하세요.';
      if (!s.radioKey && !s.power) return '사물함에서 방송실 열쇠를 챙겨 방송실로 이동하세요.';
      if (!s.power) return '교무실 점검표, 복도 공지, 방송실 메모를 보고 배전반 스위치를 조작하세요.';
      if (!s.duty) return '방송실 벽면 숫자(19)와 1학년 교실 시력표 번호(94)를 합쳐 숙직실 키패드를 여세요.';
      if (!s.bell) return '숙직실 야간 순찰 일지 순서대로 호출 벨을 누르세요.';
      if (!s.gateKey) return '숙직실 현관 카드키를 챙기세요.';
      return '중앙 복도 북쪽 현관 출구 단말기로 가세요.';
    },
    dispose() {
      timers.forEach(clearTimeout);
    },
  };
}