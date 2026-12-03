// 방탈출 엔진: 시작 화면, 1인칭 이동, 살펴보기, 소지품, 힌트, 탈출 기록
import * as THREE from 'three';
import { loadThemes, THEME_FILES } from './themes/index.js';
import * as board from './leaderboard.js';
import { HINT_PENALTY_SEC } from './config.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const EYE = 1.6;          // 눈높이 (m)
const CROUCH_EYE = 0.95;  // 앉았을 때 눈높이
const JUMP_V = 3.6;       // 점프 처음 속도 (m/s)
const GRAVITY = 11;       // 중력 (m/s²)
const RADIUS = 0.3;       // 몸 반지름 (m)
const SPEED = 2.4;        // 걷는 속도 (m/s)
const REACH = 2.4;        // 손이 닿는 거리 (m)
const LOOK = 0.0022;      // 마우스 감도
const TEST = new URLSearchParams(location.search).has('test');   // 자동 시험용 (마우스 잠금 없이 진행)

// ---------- 렌더러 ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
// 화면 밝기: 시작 화면과 멈춤 화면의 막대로 바꾸고, 이 브라우저에 기억해요
const BRIGHT_KEY = 'escape_brightness';
function setBrightness(v) {
  v = Math.min(3, Math.max(0.8, Number(v) || 1.8));
  renderer.toneMappingExposure = v;
  localStorage.setItem(BRIGHT_KEY, String(v));
  document.querySelectorAll('.brightness').forEach((el) => { el.value = String(v); });
}
setBrightness(localStorage.getItem(BRIGHT_KEY) || 1.8);
document.querySelectorAll('.brightness').forEach((el) => el.addEventListener('input', () => setBrightness(el.value)));
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
camera.rotation.order = 'YXZ';

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- 상태 ----------
let mode = 'start';       // start | play | overlay | pause | done
let game = null;
// 테마는 파일마다 따로 불러와요 (?theme=./my.js 를 붙이면 목록에 없는 테마도 시험해 볼 수 있어요)
const extraTheme = new URLSearchParams(location.search).get('theme');
const THEMES = await loadThemes(extraTheme && /^\.\/[\w-]+\.js$/.test(extraTheme) && !THEME_FILES.includes(extraTheme) ? [...THEME_FILES, extraTheme] : THEME_FILES);
let selectedTheme = THEMES.find((t) => t.ready) || THEMES[0];
const keys = new Set();
let yaw = 0, pitch = 0;
let baseY = EYE;          // 서 있거나 앉은 눈높이 (부드럽게 바뀌어요)
let jumpY = 0, vy = 0;    // 점프 높이와 속도
let aimed = null;          // 지금 조준한 살펴볼 거리

// ---------- 시작 화면 ----------
const nickInput = $('nickname');
nickInput.value = localStorage.getItem('escape_nickname') || '';

const LEVEL_COLOR = { 하: '#8FD19E', 중: '#F2D68A', 상: '#E57A6E' };
function renderThemes() {
  const box = $('themes');
  box.replaceChildren();
  THEMES.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme';
    b.disabled = !t.ready;
    b.setAttribute('aria-pressed', String(t === selectedTheme));
    const lv = document.createElement('span');
    lv.className = 'lv'; lv.textContent = t.level; lv.style.background = LEVEL_COLOR[t.level] || '#B8B0A0';
    const info = document.createElement('span');
    info.className = 'info';
    const name = document.createElement('span');
    name.className = 'name'; name.textContent = t.name + (t.broken ? '' : t.ready ? '' : ' (준비 중)');
    const desc = document.createElement('span');
    desc.className = 'desc'; desc.textContent = t.desc + (t.author ? ' · 만든 사람 ' + t.author : '');
    info.append(name, desc);
    b.append(lv, info);
    b.addEventListener('click', () => { selectedTheme = t; renderThemes(); loadBoard(); });
    box.appendChild(b);
  });
  $('scareRow').hidden = !selectedTheme.scary;
}

function renderBoard(list, rows, me) {
  list.replaceChildren();
  if (!rows.length) {
    const li = document.createElement('li');
    li.textContent = '아직 탈출한 사람이 없어요';
    list.appendChild(li);
    return;
  }
  rows.forEach((r, i) => {
    const li = document.createElement('li');
    if (me && r.name === me.name && r.time === me.time) li.className = 'me';
    const rank = document.createElement('span'); rank.className = 'rank'; rank.textContent = String(i + 1);
    const who = document.createElement('span'); who.className = 'who'; who.textContent = r.name + (r.scare ? ' 🔥' : '');
    const t = document.createElement('span'); t.className = 't'; t.textContent = board.formatTime(r.time);
    const h = document.createElement('span'); h.className = 'h'; h.textContent = r.hints ? '힌트 ' + r.hints : '';
    li.append(rank, who, t, h);
    list.appendChild(li);
  });
}

async function loadBoard() {
  $('boardTheme').textContent = '· ' + selectedTheme.name;
  $('boardNote').textContent = board.isShared() ? '' : '지금은 이 컴퓨터에만 저장되는 임시 순위표예요.';
  try {
    renderBoard($('board'), await board.list(selectedTheme.id));
  } catch (e) {
    renderBoard($('board'), []);
    $('boardNote').textContent = '순위표를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.';
  }
}

const coarse = window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches;
$('deviceNote').hidden = !coarse;

$('startBtn').addEventListener('click', () => {
  const name = nickInput.value.trim();
  if (!name) { $('startError').textContent = '닉네임을 적어 주세요.'; nickInput.focus(); return; }
  if (!selectedTheme.ready) { $('startError').textContent = '아직 준비 중인 방이에요.'; return; }
  $('startError').textContent = '';
  localStorage.setItem('escape_nickname', name);
  audio.start();   // 브라우저는 클릭 안에서만 소리를 켤 수 있어요
  startGame(name);
});
nickInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('startBtn').click(); });

// ---------- 게임 만들기 ----------
function endGame() {
  if (!game) return;
  if (game.logic && game.logic.dispose) game.logic.dispose();
  audio.stopAll();
  game.scene.remove(camera);
  camera.clear();   // 테마가 카메라에 붙인 손전등 등을 떼어 내요
  disposeScene(game.scene);
  game = null;
}

function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}

async function startGame(name) {
  endGame();
  padLocks = {};
  await document.fonts.ready;   // 캔버스에 글자를 그리기 전에 글꼴을 기다려요
  const theme = selectedTheme;
  const scene = new THREE.Scene();
  scene.add(camera);   // 손전등처럼 카메라에 붙인 물체도 보이게
  const g = {
    theme, scene, name,
    scare: theme.scary ? $('scare').checked : false,
    interactables: [], colliders: [], anims: [],
    inventory: [], hints: 0,
    startAt: 0, endAt: 0,
    pausedMs: 0, pauseStart: 0,   // Esc로 멈춘 시간은 기록에서 빼요
    penaltySec: 0,                // 테마가 더한 벌칙 시간 (예: 들켰을 때)
  };
  const ctx = {
    THREE, scene, camera,
    scare: g.scare,
    sound: audio,
    interact(obj, spec) { obj.userData.interact = spec; g.interactables.push(obj); },
    // 돌려준 객체의 off를 true로 바꾸면 지나갈 수 있어요 (열린 문)
    collider(minX, maxX, minZ, maxZ) { const c = { minX, maxX, minZ, maxZ, off: false }; g.colliders.push(c); return c; },
    anim(fn) { g.anims.push(fn); },
    inv: {
      add(item) { g.inventory.push(item); renderHotbar(); audio.play('pickup'); toast(item.name + '을(를) 얻었어요'); },
      has(id) { return g.inventory.some((i) => i.id === id); },
      remove(id) { g.inventory = g.inventory.filter((i) => i.id !== id); renderHotbar(); },
    },
    ui: { note: openNote, keypad: openKeypad, toast },
    setGoal(text) { $('goalText').textContent = text; },
    setStatus(text) { $('status').textContent = text; },
    penalty(sec) { g.penaltySec += sec; },   // 기록에 시간을 더해요 (들켰을 때 등)
    player: () => camera.position,
    finish: () => finishGame(),
  };
  try {
    g.logic = theme.build(ctx) || {};
  } catch (err) {
    // 테마 코드에 오류가 있으면 시작 화면으로 돌아가요
    console.error('테마를 만들다 오류가 났어요:', theme.id, err);
    scene.remove(camera); camera.clear(); disposeScene(scene);
    $('startError').textContent = '이 방에 오류가 있어서 들어갈 수 없어요. 만든 사람에게 알려 주세요.';
    return;
  }
  game = g;
  if (theme.ambient) audio.loop(theme.ambient);

  $('goalTitle').textContent = theme.goal || '방에서 나가기';
  if (!$('goalText').textContent) $('goalText').textContent = '';
  yaw = theme.spawn.yaw; pitch = 0;
  camera.position.set(theme.spawn.x, EYE, theme.spawn.z);
  baseY = EYE; jumpY = 0; vy = 0;
  renderHotbar();
  updateHud();
  $('start').hidden = true;
  $('hud').hidden = false;
  lockPointer();
}

// ---------- 마우스 잠금 ----------
function resumeClock() {
  if (game && game.pauseStart) { game.pausedMs += performance.now() - game.pauseStart; game.pauseStart = 0; }
}

function lockPointer() {
  mode = 'play';
  hideAllOverlays();
  if (TEST) { if (game && !game.startAt) game.startAt = performance.now(); resumeClock(); return; }
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => showPause());
  } catch { showPause(); }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    if (game && !game.startAt) game.startAt = performance.now();   // 처음 들어간 순간부터 시간을 재요
    resumeClock();
    mode = 'play';
  } else if (mode === 'play') {
    showPause();
  }
});
canvas.addEventListener('click', () => { if (game && (mode === 'play' || mode === 'pause') && document.pointerLockElement !== canvas) lockPointer(); });

function releasePointer(next) {
  mode = next;   // 먼저 바꿔야 멈춤 화면이 뜨지 않아요
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
}

function hideAllOverlays() {
  ['pause', 'note', 'keypad', 'hint', 'done'].forEach((id) => { $(id).hidden = true; });
}
function showPause() {
  if (!game || mode === 'done') return;
  mode = 'pause';
  keys.clear();
  if (game.startAt && !game.pauseStart) game.pauseStart = performance.now();
  hideAllOverlays();
  $('pause').hidden = false;
}
$('resumeBtn').addEventListener('click', lockPointer);
$('quitBtn').addEventListener('click', quitToStart);

function quitToStart() {
  releasePointer('start');
  hideAllOverlays();
  $('hud').hidden = true;
  $('start').hidden = false;
  endGame();
  $('goalText').textContent = '';
  $('status').textContent = '';
  loadBoard();
}

// ---------- 쪽지 ----------
function openNote(text) {
  releasePointer('overlay');
  $('noteText').textContent = text;
  $('note').hidden = false;
  $('noteClose').focus();
}
$('noteClose').addEventListener('click', lockPointer);

// ---------- 숫자 자물쇠 ----------
let pad = null;
let padLocks = {};          // 자물쇠마다 연속으로 틀린 횟수와 잠긴 시각
const PAD_TRIES = 3, PAD_LOCK_MS = 30000;
function padLock() {
  const k = pad.title || 'pad';
  return padLocks[k] || (padLocks[k] = { fails: 0, until: 0 });
}
function closePad() {
  if (pad && pad.timer) clearInterval(pad.timer);
  pad = null;
}
function openKeypad(opts) {
  releasePointer('overlay');
  pad = { ...opts, code: '' };
  pad.timer = setInterval(() => { if (pad) drawPad(); }, 250);
  $('keypadTitle').textContent = opts.title || '비밀번호';
  drawPad();
  const grid = $('keypadGrid');
  grid.replaceChildren();
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '확인'].forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = k;
    if (k === '확인') b.className = 'ok';
    if (k === '지움') b.className = 'del';
    b.addEventListener('click', () => padKey(k === '지움' ? 'Backspace' : k === '확인' ? 'Enter' : k));
    grid.appendChild(b);
  });
  $('keypad').hidden = false;
}
function drawPad(bad) {
  const d = $('keypadDisplay');
  const left = padLock().until - Date.now();
  if (left > 0) {
    d.textContent = '잠김 ' + Math.ceil(left / 1000);
    d.classList.add('bad');
    return;
  }
  d.textContent = pad.code.padEnd(pad.length, '_');
  d.classList.toggle('bad', !!bad);
}
function padKey(k) {
  if (!pad) return;
  if (padLock().until > Date.now()) return;   // 잠긴 동안은 못 눌러요
  if (/^[0-9]$/.test(k) && pad.code.length < pad.length) { pad.code += k; audio.play('click'); }
  else if (k === 'Backspace') pad.code = pad.code.slice(0, -1);
  else if (k === 'Enter') {
    if (pad.code.length < pad.length) return;
    if (pad.check(pad.code)) {
      audio.play('unlock');
      padLock().fails = 0;
      const done = pad.onSuccess;
      closePad();
      lockPointer();
      done && done();
      return;
    }
    const lock = padLock();
    lock.fails++;
    if (lock.fails >= PAD_TRIES) {
      lock.fails = 0;
      lock.until = Date.now() + PAD_LOCK_MS;
      toast(PAD_TRIES + '번 틀려서 ' + PAD_LOCK_MS / 1000 + '초 동안 잠겼어요.');
    }
    drawPad(true);
    audio.play('wrong');
    pad.code = '';
    setTimeout(() => { if (pad) drawPad(); }, 600);
    return;
  }
  drawPad();
}
$('keypadClose').addEventListener('click', () => { closePad(); lockPointer(); });

// ---------- 힌트 ----------
function hintsLeft() {
  const max = game.theme.maxHints;
  return max == null ? Infinity : Math.max(0, max - game.hints);
}

function openHint() {
  if (!game || !game.logic.hint) return;
  releasePointer('overlay');
  const left = hintsLeft();
  if (left <= 0) {
    $('hintText').textContent = game.theme.maxHints === 0 ? '이 방은 힌트가 없어요. 스스로 풀어야 해요.' : '이 방에서는 힌트를 다 썼어요.';
    $('hintCost').textContent = '';
    $('hintYes').hidden = true;
    $('hint').hidden = false;
    $('hintNo').focus();
    return;
  }
  $('hintText').textContent = '정말 힌트를 볼까요?';
  $('hintCost').textContent = '힌트를 보면 기록에 ' + Math.round(HINT_PENALTY_SEC / 60) + '분이 더해져요.'
    + (left === Infinity ? '' : ' (남은 힌트 ' + left + '번)');
  $('hintYes').hidden = false;
  $('hint').hidden = false;
  $('hintYes').focus();
}
$('hintYes').addEventListener('click', () => {
  game.hints++;
  $('hintText').textContent = game.logic.hint();
  $('hintCost').textContent = '';
  $('hintYes').hidden = true;
  updateHud();
});
$('hintNo').addEventListener('click', lockPointer);

// ---------- 소지품 ----------
function renderHotbar() {
  const bar = $('hotbar');
  bar.replaceChildren();
  for (let i = 0; i < 5; i++) {
    const it = game && game.inventory[i];
    const s = document.createElement('div');
    s.className = 'slot' + (it ? ' filled' : '');
    const n = document.createElement('span'); n.className = 'num'; n.textContent = String(i + 1);
    s.appendChild(n);
    if (it) {
      s.appendChild(document.createTextNode(it.icon));
      const l = document.createElement('span'); l.className = 'label'; l.textContent = it.name;
      s.appendChild(l);
    }
    bar.appendChild(s);
  }
}

// ---------- 알림 ----------
let toastTimer = 0;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------- 탈출 ----------
function elapsedSec() {
  if (!game || !game.startAt) return 0;
  const now = game.endAt || performance.now();
  const paused = game.pausedMs + (game.pauseStart ? now - game.pauseStart : 0);
  return (now - game.startAt - paused) / 1000;
}
function totalSec() { return elapsedSec() + (game ? game.hints * HINT_PENALTY_SEC + game.penaltySec : 0); }

async function finishGame() {
  game.endAt = performance.now();
  releasePointer('done');
  hideAllOverlays();
  const time = Math.round(totalSec());
  const entry = { theme: game.theme.id, name: game.name, time, hints: game.hints, scare: game.scare };
  $('doneTime').textContent = board.formatTime(time);
  const extra = [];
  if (game.hints) extra.push('힌트 ' + game.hints + '번');
  if (game.penaltySec) extra.push('벌칙 ' + board.formatTime(game.penaltySec));
  $('doneDetail').textContent = extra.length
    ? '걸린 시간 ' + board.formatTime(elapsedSec()) + ' + ' + extra.join(' + ')
    : '힌트 없이 탈출했어요!';
  $('doneSaved').textContent = '기록을 저장하는 중…';
  $('done').hidden = false;
  const res = await board.submit(entry);
  $('doneSaved').textContent = res.shared ? '순위표에 올라갔어요.' : board.isShared()
    ? '순위표에 올리지 못해서 이 컴퓨터에만 저장했어요.'
    : '이 컴퓨터의 임시 순위표에 저장했어요.';
  try { renderBoard($('doneBoard'), await board.list(entry.theme), entry); } catch { renderBoard($('doneBoard'), []); }
}
$('againBtn').addEventListener('click', quitToStart);

// ---------- 키보드·마우스 ----------
document.addEventListener('keydown', (e) => {
  if (mode === 'play') {
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); if (jumpY === 0 && vy === 0) vy = crouching() ? JUMP_V * 0.6 : JUMP_V; }
    if (e.code === 'KeyE') interact();
    else if (e.code === 'KeyH') openHint();
  } else if (mode === 'overlay') {
    if (!$('note').hidden && (e.code === 'KeyE' || e.key === 'Escape')) { e.preventDefault(); lockPointer(); }
    else if (!$('keypad').hidden) {
      if (/^[0-9]$/.test(e.key)) padKey(e.key);
      else if (e.key === 'Backspace' || e.key === 'Enter') { e.preventDefault(); padKey(e.key); }
      else if (e.key === 'Escape') { closePad(); lockPointer(); }
    } else if (!$('hint').hidden && e.key === 'Escape') lockPointer();
  }
});
document.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('mousemove', (e) => {
  if (mode !== 'play' || document.pointerLockElement !== canvas) return;
  yaw -= e.movementX * LOOK;
  pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * LOOK));
});
canvas.addEventListener('mousedown', (e) => { if (mode === 'play' && document.pointerLockElement === canvas && e.button === 0) interact(); });

// ---------- 살펴보기 ----------
const ray = new THREE.Raycaster();
ray.far = REACH;
const center = new THREE.Vector2(0, 0);

function findAimed() {
  if (!game) return null;
  ray.setFromCamera(center, camera);
  const hits = ray.intersectObjects(game.scene.children, true);
  for (const h of hits) {
    if (!shown(h.object)) continue;   // 숨겨 둔 물건은 조준되지 않아요
    let o = h.object;
    while (o && !o.userData.interact) o = o.parent;
    if (o) {
      const label = o.userData.interact.prompt();
      return label ? { obj: o, label } : null;
    }
    // 살펴볼 거리가 아닌 물체(벽, 가구)에 가로막히면 멈춰요
    if (!h.object.userData.passRay) return null;
  }
  return null;
}

function shown(o) {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
}

function interact() {
  if (aimed) aimed.obj.userData.interact.use();
}

// ---------- 앉기·점프 ----------
function crouching() { return keys.has('KeyC'); }
function updateHeight(dt) {
  const target = crouching() ? CROUCH_EYE : EYE;
  baseY += (target - baseY) * Math.min(1, dt * 10);
  if (vy !== 0 || jumpY > 0) {
    jumpY += vy * dt;
    vy -= GRAVITY * dt;
    if (jumpY <= 0) { jumpY = 0; vy = 0; }
  }
  camera.position.y = baseY + jumpY;
}

// ---------- 이동 ----------
function move(dt) {
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (!f && !s) return;
  const len = Math.hypot(f, s);
  const sp = SPEED * dt * (crouching() ? 0.5 : keys.has('ShiftLeft') ? 1.5 : 1) / len;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let x = camera.position.x + (-sin * f + cos * s) * sp;
  let z = camera.position.z + (-cos * f - sin * s) * sp;
  // 가구에 부딪히면 밀려나요
  for (const c of game.colliders) {
    if (c.off) continue;
    const nx = Math.max(c.minX, Math.min(x, c.maxX));
    const nz = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - nx, dz = z - nz;
    const d = Math.hypot(dx, dz);
    if (d < RADIUS) {
      if (d > 1e-6) { x = nx + dx / d * RADIUS; z = nz + dz / d * RADIUS; }
      else { x = camera.position.x; z = camera.position.z; }
    }
  }
  const r = game.theme.room;
  camera.position.x = Math.max(r.minX + RADIUS, Math.min(r.maxX - RADIUS, x));
  camera.position.z = Math.max(r.minZ + RADIUS, Math.min(r.maxZ - RADIUS, z));
}

// ---------- 화면 표시 ----------
let lastHudSec = -1;
function updateHud() {
  if (!game) return;
  const sec = Math.floor(totalSec());
  if (sec !== lastHudSec) { $('timer').textContent = board.formatTime(sec); lastHudSec = sec; }
  const max = game.theme.maxHints;
  $('hintCount').textContent = (game.hints ? '힌트 ' + game.hints + '번 (+' + board.formatTime(game.hints * HINT_PENALTY_SEC) + ')' : '')
    + (max == null ? '' : max === 0 ? '힌트 없음' : (game.hints ? ' · ' : '') + '남은 힌트 ' + hintsLeft());
}

// 넓은 지도에서는 지금 있는 방 이름을 보여 줘요 (테마의 rooms: [{ name, x0, x1, z0, z1 }])
let lastRoom = null;
function updateRoom() {
  const rooms = game.theme.rooms;
  if (!rooms) { if (lastRoom !== '') { $('roomName').textContent = ''; lastRoom = ''; } return; }
  const p = camera.position;
  const r = rooms.find((q) => p.x >= q.x0 && p.x <= q.x1 && p.z >= q.z0 && p.z <= q.z1);
  const name = r ? '📍 ' + r.name : '';
  if (name !== lastRoom) { $('roomName').textContent = name; lastRoom = name; }
}

// ---------- 매 프레임 ----------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!game) return;
  if (mode === 'play') { move(dt); updateHeight(dt); }
  camera.rotation.set(pitch, yaw, 0);
  if (mode !== 'pause') {   // 멈춘 동안은 움직임·배터리도 멈춰요
    game.anims = game.anims.filter((fn) => !fn(dt));
    if (game.logic.update) game.logic.update(dt, camera);
  }
  if (mode === 'play') {
    aimed = findAimed();
    $('crosshair').classList.toggle('on', !!aimed);
    $('prompt').hidden = !aimed;
    if (aimed) $('promptText').textContent = aimed.label;
  } else {
    aimed = null;
  }
  if (mode !== 'done') updateHud();
  updateRoom();
  renderer.render(game.scene, camera);
}

// ---------- 자동 시험용 ----------
if (TEST) {
  window.__test = {
    mode: () => mode,
    pause() { showPause(); },
    resume() { lockPointer(); },
    elapsed: () => elapsedSec(),
    place(x, z) { camera.position.set(x, EYE, z); baseY = EYE; jumpY = 0; vy = 0; },
    height: () => camera.position.y,
    hold(code, on) { if (on) keys.add(code); else keys.delete(code); },
    aimAt(x, y, z) {
      const dx = x - camera.position.x, dy = y - camera.position.y, dz = z - camera.position.z;
      yaw = Math.atan2(-dx, -dz);
      pitch = Math.atan2(dy, Math.hypot(dx, dz));
      camera.rotation.set(pitch, yaw, 0);
      camera.updateMatrixWorld();
      aimed = findAimed();
      return aimed ? aimed.label : null;
    },
    use() { interact(); },
    key(k) { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k })); },
    inventory: () => game ? game.inventory.map((i) => i.id) : [],
    pick(id) { selectedTheme = THEMES.find((t) => t.id === id); renderThemes(); loadBoard(); },
    yaw: () => yaw,
    themeIds: () => THEMES.map((t) => t.id),
    ghostVisible: () => { const o = game && game.scene.getObjectByName('ghost'); return !!(o && o.visible); },
    quit() { quitToStart(); },
    where(name) { const o = game.scene.getObjectByName(name); if (!o) return null; const v = new THREE.Vector3(); o.getWorldPosition(v); return [v.x, v.y, v.z]; },
    show(name, x, z) { const o = game.scene.getObjectByName(name); o.position.set(x, 0, z); o.lookAt(camera.position.x, 0, camera.position.z); o.visible = true; },
    hits() {
      ray.setFromCamera(center, camera);
      return ray.intersectObjects(game.scene.children, true).map((h) => {
        const v = new THREE.Vector3(); h.object.getWorldPosition(v);
        let o = h.object, it = false; for (; o; o = o.parent) if (o.userData.interact) { it = true; break; }
        return { d: +h.distance.toFixed(3), geo: h.object.geometry.type, params: h.object.geometry.parameters, at: [v.x, v.y, v.z].map((n) => +n.toFixed(2)), interact: it, shown: shown(h.object) };
      });
    },
  };
}

// ---------- 시작 ----------
renderThemes();
loadBoard();
frame();
