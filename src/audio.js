// 효과음과 배경음: 파일 없이 WebAudio로 바로 만들어요.
let ac = null;
let master = null;
let loops = [];

export function start() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.7;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}

export function stopAll() {
  loops.forEach((l) => l.stop());
  loops = [];
}

function noiseBuffer(sec) {
  const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function env(gain, t, a, peak, d) {
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + a);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function tone(freq, dur, type = 'sine', vol = 0.3, delay = 0, slideTo) {
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(g, t, 0.005, vol, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, vol, filterFreq, type = 'lowpass', delay = 0, q = 1) {
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noiseBuffer(dur + 0.1);
  const f = ac.createBiquadFilter();
  f.type = type; f.frequency.value = filterFreq; f.Q.value = q;
  const g = ac.createGain();
  env(g, t, 0.005, vol, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur + 0.1);
}

// 한 번 나는 소리
export function play(name) {
  if (!ac) return;
  switch (name) {
    case 'pickup': tone(660, 0.12, 'triangle', 0.18); tone(990, 0.15, 'triangle', 0.15, 0.08); break;
    case 'click': noise(0.04, 0.25, 3000, 'highpass'); break;
    case 'unlock': noise(0.05, 0.35, 2500, 'bandpass', 0, 3); noise(0.06, 0.35, 1800, 'bandpass', 0.12, 3); tone(880, 0.2, 'triangle', 0.12, 0.15); break;
    case 'wrong': tone(180, 0.25, 'square', 0.12); break;
    case 'door': noise(0.6, 0.2, 400, 'lowpass'); tone(90, 0.5, 'sawtooth', 0.05, 0, 70); break;
    case 'creak': tone(320, 0.9, 'sawtooth', 0.04, 0, 210); noise(0.9, 0.05, 900, 'bandpass', 0, 8); break;
    case 'drip': tone(1400, 0.08, 'sine', 0.12, 0, 600); break;
    case 'tick': noise(0.02, 0.18, 4000, 'highpass'); break;
    case 'clank': noise(0.15, 0.4, 1200, 'bandpass', 0, 2); tone(220, 0.4, 'square', 0.06, 0, 160); break;
    case 'chime':
      [523, 659, 784, 1047].forEach((f, i) => { tone(f, 1.6, 'sine', 0.16, i * 0.45); tone(f * 2.01, 1.0, 'sine', 0.04, i * 0.45); });
      break;
    case 'bell-hi': tone(1320, 2.2, 'sine', 0.2); tone(2650, 1.2, 'sine', 0.05); break;
    case 'bell-mid': tone(880, 2.6, 'sine', 0.22); tone(1770, 1.4, 'sine', 0.06); break;
    case 'bell-lo': tone(523, 3.0, 'sine', 0.25); tone(1050, 1.6, 'sine', 0.07); break;
    case '도': tone(523, 0.9, 'triangle', 0.22); break;
    case '레': tone(587, 0.9, 'triangle', 0.22); break;
    case '미': tone(659, 0.9, 'triangle', 0.22); break;
    case '파': tone(698, 0.9, 'triangle', 0.22); break;
    case '솔': tone(784, 0.9, 'triangle', 0.22); break;
    case 'gears': for (let i = 0; i < 8; i++) noise(0.08, 0.2, 700 + i * 60, 'bandpass', i * 0.12, 4); break;
    case 'zap': noise(0.25, 0.35, 5000, 'highpass'); tone(120, 0.3, 'sawtooth', 0.1); break;
    // 놀래키기용: 크고 갑작스러운 소리
    case 'bang': noise(0.8, 0.9, 300, 'lowpass'); tone(55, 0.9, 'square', 0.35, 0, 35); noise(0.3, 0.5, 2000, 'bandpass', 0, 1); break;
    case 'sting':
      [311, 330, 349, 370].forEach((f) => tone(f, 1.4, 'sawtooth', 0.12, 0, f * 0.7));
      noise(1.2, 0.35, 1800, 'bandpass', 0, 0.7);
      break;
    case 'whisper': noise(1.6, 0.12, 2400, 'bandpass', 0, 6); noise(1.2, 0.08, 1500, 'bandpass', 0.5, 6); break;
    default: break;
  }
}

// 계속 나는 배경음. 돌려준 객체의 stop()으로 멈춰요.
export function loop(name) {
  if (!ac) return { stop() {} };
  const nodes = [];
  const timers = [];
  const out = ac.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(1, ac.currentTime + 2);
  out.connect(master);
  const osc = (freq, type, vol) => {
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g).connect(out); o.start(); nodes.push(o);
  };
  const hum = (freq, vol) => {
    const s = ac.createBufferSource(); s.buffer = noiseBuffer(4); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ac.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(out); s.start(); nodes.push(s);
  };
  const every = (ms, fn, jitter = 0) => {
    const tick = () => { fn(); timers.push(setTimeout(tick, ms + Math.random() * jitter)); };
    timers.push(setTimeout(tick, ms));
  };
  if (name === 'clocktower') {
    hum(180, 0.05);
    osc(48, 'sine', 0.04);
    let flip = false;
    every(1000, () => { flip = !flip; noise(0.025, flip ? 0.12 : 0.08, flip ? 3500 : 2500, 'highpass'); });
    every(7000, () => noise(0.4, 0.05, 500, 'bandpass', 0, 3), 5000);
  } else if (name === 'hospital') {
    hum(120, 0.07);
    osc(50, 'sine', 0.05);
    osc(100.7, 'sine', 0.015);
    every(3500, () => play('drip'), 4000);
    every(14000, () => play('creak'), 12000);
  } else if (name === 'study') {
    hum(300, 0.015);   // 시계가 멈춘 방이라 째깍 소리는 넣지 않아요
  }
  const l = {
    stop() {
      timers.forEach(clearTimeout);
      try { out.gain.linearRampToValueAtTime(0, ac.currentTime + 0.5); } catch { /* 이미 멈춤 */ }
      setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch { /* 이미 멈춤 */ } }), 600);
    },
  };
  loops.push(l);
  return l;
}
