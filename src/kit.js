// 테마에서 같이 쓰는 도우미: 상자 만들기, 캔버스 무늬
import * as THREE from 'three';

// 캔버스에 그린 그림을 텍스처로 써요
export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export function mat(color, opts) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
}

// 가운데가 (x, y, z)인 상자. parent에 붙여서 돌려줘요.
export function box(parent, w, h, d, material, x, y, z, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof material === 'number' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function cylinder(parent, rTop, rBottom, h, material, x, y, z, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), typeof material === 'number' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// 값을 target까지 부드럽게 옮기는 애니메이션 (끝나면 true)
export function tween(obj, prop, axis, target, speed) {
  return (dt) => {
    const cur = obj[prop][axis];
    const step = Math.sign(target - cur) * speed * dt;
    if (Math.abs(target - cur) <= Math.abs(step)) { obj[prop][axis] = target; return true; }
    obj[prop][axis] = cur + step;
    return false;
  };
}

// 톱니바퀴 모양 (z축으로 두께)
export function gearGeometry(radius, teeth, depth) {
  const shape = new THREE.Shape();
  const inner = radius * 0.82, step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [[inner, a], [radius, a + step * 0.15], [radius, a + step * 0.45], [inner, a + step * 0.6]];
    pts.forEach(([r, t], j) => {
      const x = Math.cos(t) * r, y = Math.sin(t) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.18, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// 글자를 쓴 판 (w×h m). 앞면이 +z를 봐요.
export function labelPlane(text, w, h, opts = {}) {
  const px = 256;
  const tex = canvasTexture(Math.round(px * w / h), px, (g, cw, ch) => {
    g.fillStyle = opts.bg || '#F7EED8'; g.fillRect(0, 0, cw, ch);
    if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = 10; g.strokeRect(8, 8, cw - 16, ch - 16); }
    g.fillStyle = opts.color || '#2B1D14';
    const lines = String(text).split('\n');
    const size = opts.size || Math.min(ch / (lines.length + 0.6), 90);
    g.font = (opts.weight || '') + ' ' + size + "px " + (opts.font || "'Gowun Dodum', sans-serif");
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, cw / 2, ch / 2 + (i - (lines.length - 1) / 2) * size * 1.25));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), opts.basic
    ? new THREE.MeshBasicMaterial({ map: tex, transparent: !!opts.transparent })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: !!opts.transparent }));
  return m;
}

// 종 모양 (아래가 열린 회전체)
export function bellGeometry(r) {
  const pts = [];
  const prof = [[0, 1.0], [0.25, 0.98], [0.42, 0.9], [0.5, 0.7], [0.56, 0.4], [0.7, 0.12], [0.86, 0.02], [0.9, 0]];
  prof.forEach(([x, y]) => pts.push(new THREE.Vector2(x * r, y * r * 1.3)));
  const g = new THREE.LatheGeometry(pts, 32);
  return g;
}

// 일정한 속도로 미끄러지기 (서랍, 문). 끝나면 true
export function slide(vec, axis, target, speed) {
  return (dt) => {
    const d = target - vec[axis];
    const step = Math.sign(d) * speed * dt;
    if (Math.abs(d) <= Math.abs(step)) { vec[axis] = target; return true; }
    vec[axis] += step;
    return false;
  };
}

// 작은 물건을 조준하기 쉽게 붙이는 보이지 않는 상자
export function hitBox(parent, w, h, d, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
