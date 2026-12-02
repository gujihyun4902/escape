// 여러 방짜리 지도를 짓는 도우미: 벽(문 자리), 문(열쇠·비밀번호·조건), 잠긴 장, 물건 줍기,
// 숫자 바퀴 자물쇠, 순서대로 누르기, 레버
import * as THREE from 'three';
import { box, mat, tween, hitBox, canvasTexture, labelPlane, cylinder } from './kit.js';

// 문이나 장이 바라보는 쪽 → y 회전
const FACE = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };

export function builder(ctx, { H, T = 0.12 }) {
  const { scene } = ctx;

  // 잠금 처리: { key: 물건 id } | { code: ['1234'], title } | { when: () => bool } | null
  function tryUnlock(lock, title, open) {
    if (!lock) return open();
    if (lock.key) {
      if (ctx.inv.has(lock.key)) { ctx.inv.remove(lock.key); ctx.sound.play('unlock'); return open(); }
      ctx.sound.play('click');
      return ctx.ui.toast(lock.lockedText || '잠겨 있어요.');
    }
    if (lock.code) {
      return ctx.ui.keypad({ title: lock.title || title, length: lock.code[0].length, check: (c) => lock.code.includes(c), onSuccess: open });
    }
    if (lock.when) {
      if (lock.when()) return open();
      ctx.sound.play('click');
      return ctx.ui.toast(lock.lockedText || '잠겨 있어요.');
    }
    return open();
  }

  // 벽. axis 'x' = x 방향으로 뻗은 벽(z = fixed), 'z' = z 방향으로 뻗은 벽(x = fixed).
  // gaps: [{ at: 가운데, w: 너비, h: 높이(기본 2.1) }]. material은 재질이나 (길이) => 재질 함수.
  function wall(axis, fixed, from, to, material, gaps = []) {
    const matFor = typeof material === 'function' ? material : () => material;
    const piece = (a, b, y0, y1, collide) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const len = b - a, mid = (a + b) / 2;
      const w = axis === 'x' ? len : T, d = axis === 'x' ? T : len;
      const x = axis === 'x' ? mid : fixed, z = axis === 'x' ? fixed : mid;
      box(scene, w, y1 - y0, d, matFor(len, y1 - y0), x, (y0 + y1) / 2, z, false);
      if (collide) {
        if (axis === 'x') ctx.collider(a, b, fixed - T / 2, fixed + T / 2);
        else ctx.collider(fixed - T / 2, fixed + T / 2, a, b);
      }
    };
    let cur = from;
    gaps.slice().sort((p, q) => p.at - q.at).forEach((g) => {
      const a = g.at - g.w / 2, b = g.at + g.w / 2;
      piece(cur, a, 0, H, true);
      piece(a, b, g.h ?? 2.1, H, false);
      cur = b;
    });
    piece(cur, to, 0, H, true);
  }

  function floor(x0, z0, x1, z1, material, y = 0, ceiling = false) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), material);
    m.rotation.x = ceiling ? Math.PI / 2 : -Math.PI / 2;
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    m.receiveShadow = !ceiling;
    scene.add(m);
    return m;
  }

  // 문. 벽의 gap 자리에 둬요. opensTo: 문이 열리며 넘어가는 쪽 ('+z' '-z' '+x' '-x')
  function door({ axis, at, fixed, w = 1, h = 2.1, material, opensTo, lock = null, title = '문 비밀번호', onOpen, prompt = '문 열기', startOpen = 0 }) {
    const hinge = new THREE.Group();
    let base = 0, swing;
    if (axis === 'x') { hinge.position.set(at - w / 2, 0, fixed); swing = opensTo === '+z' ? -1 : 1; }
    else { hinge.position.set(fixed, 0, at - w / 2); base = -Math.PI / 2; swing = opensTo === '-x' ? -1 : 1; }
    hinge.rotation.y = base;
    scene.add(hinge);
    box(hinge, w, h, 0.05, material, w / 2, h / 2, 0);
    box(hinge, 0.05, 0.05, 0.14, mat('#B8A070', { metalness: 0.7, roughness: 0.4 }), w - 0.1, 1.0, 0);
    const col = axis === 'x'
      ? ctx.collider(at - w / 2, at + w / 2, fixed - T / 2, fixed + T / 2)
      : ctx.collider(fixed - T / 2, fixed + T / 2, at - w / 2, at + w / 2);
    const d = { hinge, isOpen: false, open };
    function open() {
      if (d.isOpen) return;
      d.isOpen = true;
      col.off = true;
      ctx.sound.play('door');
      ctx.anim(tween(hinge, 'rotation', 'y', base + swing * 1.45, 1.4));
      if (onOpen) onOpen();
    }
    ctx.interact(hinge, { prompt: () => d.isOpen ? null : prompt, use: () => tryUnlock(lock, title, open) });
    // startOpen: 처음부터 조금(0~1) 열려 있는 문
    if (startOpen) { d.isOpen = true; col.off = true; hinge.rotation.y = base + swing * 1.45 * startOpen; }
    return d;
  }

  // 문 달린 장 (장식장, 옷장, 찬장, 금고 …). 속이 비어 있어서 안에 물건을 넣을 수 있어요.
  // inside: 장 바닥 가운데가 원점, +z가 앞쪽인 그룹. shelves: 선반 높이들(바닥 기준 m)
  function cabinet({ x, y = 0, z, w, h, d, face = '+z', material, doorMaterial, lock = null, title = '비밀번호', prompt = '열기', glass = false, shelves = [], onOpen, collide = true }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = FACE[face];
    scene.add(g);
    const t = 0.03;
    box(g, w, h, t, material, 0, h / 2, -d / 2 + t / 2);
    box(g, t, h, d, material, -w / 2 + t / 2, h / 2, 0);
    box(g, t, h, d, material, w / 2 - t / 2, h / 2, 0);
    box(g, w, t, d, material, 0, h - t / 2, 0);
    box(g, w, t, d, material, 0, t / 2, 0);
    shelves.forEach((sy) => box(g, w - 2 * t, 0.02, d - t, material, 0, sy, 0, false));
    const inside = new THREE.Group();
    g.add(inside);
    const dh = new THREE.Group();
    dh.position.set(-w / 2, 0, d / 2);
    g.add(dh);
    const panelMat = glass ? new THREE.MeshStandardMaterial({ color: '#CFE4EA', transparent: true, opacity: 0.25, roughness: 0.1 }) : (doorMaterial || material);
    box(dh, w, h, 0.025, panelMat, w / 2, h / 2, 0.0125, !glass);
    if (glass) {
      // 유리문 틀
      const fm = doorMaterial || material;
      box(dh, w, 0.04, 0.03, fm, w / 2, 0.02, 0.015); box(dh, w, 0.04, 0.03, fm, w / 2, h - 0.02, 0.015);
      box(dh, 0.04, h, 0.03, fm, 0.02, h / 2, 0.015); box(dh, 0.04, h, 0.03, fm, w - 0.02, h / 2, 0.015);
    }
    box(dh, 0.03, 0.12, 0.04, mat('#B8A070', { metalness: 0.7, roughness: 0.4 }), w - 0.06, h / 2, 0.04);
    if (collide) {
      const along = face === '+z' || face === '-z';
      const hw = (along ? w : d) / 2, hd = (along ? d : w) / 2;
      ctx.collider(x - hw, x + hw, z - hd, z + hd);
    }
    const c = { group: g, inside, isOpen: false, open, door: dh };
    function open() {
      if (c.isOpen) return;
      c.isOpen = true;
      ctx.sound.play('creak');
      ctx.anim(tween(dh, 'rotation', 'y', -1.9, 2));
      if (onOpen) onOpen();
    }
    ctx.interact(dh, { prompt: () => c.isOpen ? null : prompt, use: () => tryUnlock(lock, title, open) });
    return c;
  }

  // 주울 수 있는 물건
  function item(obj, { id, name, icon, verb = '줍기', when = () => true, onTake }) {
    ctx.interact(obj, {
      prompt: () => obj.visible && when() ? name + ' ' + verb : null,
      use: () => { obj.visible = false; ctx.inv.add({ id, icon, name }); if (onTake) onTake(); },
    });
    return obj;
  }

  // 읽을 거리 (쪽지, 액자, 명판 …)
  function readable(obj, label, text, onRead) {
    ctx.interact(obj, { prompt: () => obj.visible ? label : null, use: () => { ctx.ui.note(text); if (onRead) onRead(); } });
    return obj;
  }

  // 그냥 살펴보기 (알림 한 줄)
  function look(obj, label, text) {
    ctx.interact(obj, { prompt: () => obj.visible ? label : null, use: () => ctx.ui.toast(typeof text === 'function' ? text() : text) });
    return obj;
  }

  // 숫자 바퀴 자물쇠. parent의 앞(+z)에 n개가 가로로 놓여요. 누를 때마다 숫자가 하나씩 올라가요.
  function wheels({ parent, x = 0, y = 0, z = 0, n, answer, onSolve, labels, start }) {
    const vals = start ? start.slice() : new Array(n).fill(0);
    let solved = false;
    const gap = 0.085;
    const ws = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 96;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const draw = () => {
        const g = c.getContext('2d');
        g.fillStyle = '#E8E2D0'; g.fillRect(0, 0, 64, 96);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 64, 14); g.fillRect(0, 82, 64, 14);
        g.fillStyle = '#1E1612'; g.font = "bold 62px Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(vals[i]), 32, 50);
        tex.needsUpdate = true;
      };
      draw();
      const wg = new THREE.Group();
      wg.position.set(x + (i - (n - 1) / 2) * gap, y, z);
      parent.add(wg);
      box(wg, 0.075, 0.11, 0.03, mat('#2A2A2E', { metalness: 0.5 }), 0, 0, 0, false);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.09), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      face.position.z = 0.016;
      wg.add(face);
      if (labels) {
        const lab = labelPlane(labels[i], 0.08, 0.04, { bg: '#F4ECDA', size: 120 });
        lab.position.set(0, 0.085, 0.016);
        wg.add(lab);
      }
      hitBox(wg, 0.08, 0.12, 0.08);
      ctx.interact(wg, {
        prompt: () => solved ? null : '숫자 돌리기',
        use: () => {
          vals[i] = (vals[i] + 1) % 10;
          draw();
          ctx.sound.play('tick');
          if (!solved && vals.join('') === answer) { solved = true; setTimeout(() => { ctx.sound.play('unlock'); onSolve(); }, 250); }
        },
      });
      ws.push(wg);
    }
    return { solved: () => solved, wheels: ws };
  }

  // 순서대로 누르기. buttons: [{ obj, id, label, sound, onPress, after, afterUse }].
  // 마지막으로 누른 answer.length개가 정답과 같으면 풀려요 (앞에서 이것저것 눌러 봐도 괜찮아요).
  function sequence({ buttons, answer, onSolve, prompt = '누르기' }) {
    let pressed = [];
    let solved = false;
    buttons.forEach((b) => {
      ctx.interact(b.obj, {
        prompt: () => solved ? (b.after ? b.after() : null) : (b.label || prompt),
        use: () => {
          if (solved) { if (b.afterUse) b.afterUse(); return; }
          ctx.sound.play(b.sound || 'click');
          if (b.onPress) b.onPress();
          pressed.push(b.id);
          if (pressed.length > answer.length) pressed.shift();
          if (pressed.join(',') === answer.join(',')) { solved = true; setTimeout(onSolve, 400); }
        },
      });
    });
    return { solved: () => solved };
  }

  // 레버들. 위(true)/아래(false)를 정답 배열과 맞추면 onSolve
  function levers({ parent, x = 0, y = 0, z = 0, answer, onSolve, gap = 0.22, labels }) {
    const state = answer.map(() => false);
    let solved = false;
    answer.forEach((_, i) => {
      const lg = new THREE.Group();
      lg.position.set(x + (i - (answer.length - 1) / 2) * gap, y, z);
      parent.add(lg);
      box(lg, 0.12, 0.3, 0.04, mat('#3A3A40', { metalness: 0.5 }), 0, 0, 0, false);
      const arm = new THREE.Group();
      lg.add(arm);
      cylinder(arm, 0.015, 0.015, 0.2, mat('#8A8A92', { metalness: 0.7 }), 0, 0.1, 0.04);
      cylinder(arm, 0.035, 0.035, 0.05, mat('#B03030'), 0, 0.2, 0.04).rotation.x = Math.PI / 2;
      const UP = 0.6, DOWN = 2.5;   // 위: 손잡이가 위쪽, 아래: 손잡이가 아래쪽
      arm.rotation.x = DOWN;      // 처음엔 모두 아래
      if (labels) { const lab = labelPlane(labels[i], 0.1, 0.06, { bg: '#E8E2D0', size: 150, weight: 'bold' }); lab.position.set(0, -0.2, 0.021); lg.add(lab); }
      hitBox(lg, 0.14, 0.4, 0.14, 0, 0.05, 0.04);
      ctx.interact(lg, {
        prompt: () => solved ? null : '레버 당기기',
        use: () => {
          state[i] = !state[i];
          ctx.sound.play('clank');
          ctx.anim(tween(arm, 'rotation', 'x', state[i] ? UP : DOWN, 6));
          if (!solved && state.every((v, k) => v === answer[k])) { solved = true; setTimeout(onSolve, 500); }
        },
      });
    });
    return { solved: () => solved };
  }

  // 문 위나 벽에 붙이는 이름판. face: 글자가 바라보는 쪽
  function sign(text, x, y, z, face, w = 0.6, h = 0.18, opts = {}) {
    const p = labelPlane(text, w, h, { bg: '#E8E2D0', color: '#2A2A2A', size: 64, ...opts });
    p.position.set(x, y, z);
    p.rotation.y = FACE[face];
    scene.add(p);
    return p;
  }

  // 벽에 거는 판 (액자, 사진, 명판). 앞쪽이 face를 봐요.
  function plate(tex, w, h, x, y, z, face, frame) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
    m.position.set(x, y, z);
    m.rotation.y = FACE[face];
    scene.add(m);
    if (frame) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.02), frame);
      f.position.set(0, 0, -0.012);
      m.add(f);
    }
    return m;
  }

  return { wall, floor, door, cabinet, item, readable, look, wheels, sequence, levers, sign, plate, tryUnlock, FACE };
}

// 작은 물건 모양들
export function keyMesh(color = '#B08A3A', scale = 1) {
  const material = mat(color, { metalness: 0.8, roughness: 0.35 });
  const k = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 20), material);
  ring.rotation.x = Math.PI / 2;
  k.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.012), material);
  shaft.position.x = 0.08;
  k.add(shaft);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.01, 0.03), material);
  tooth.position.set(0.12, 0, 0.018);
  k.add(tooth);
  k.scale.setScalar(scale);
  hitBox(k, 0.22, 0.1, 0.14, 0.05, 0, 0);
  return k;
}

// 바닥이나 탁자에 눕혀 둔 종이. rot: 돌린 각도
export function paperMesh(title, x, y, z, rot = 0, bg = '#F7EED8', w = 0.22, h = 0.16) {
  const p = labelPlane(title, w, h, { bg, size: 30 });
  p.rotation.x = -Math.PI / 2;
  p.rotation.z = rot;
  p.position.set(x, y, z);
  return p;
}

export { FACE, canvasTexture };
