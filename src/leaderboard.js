// 순위표: 구글 시트(SHEET_URL)가 있으면 거기에, 없으면 이 브라우저(localStorage)에 저장해요.
import { SHEET_URL as CONFIG_URL } from './config.js';

// 자동 시험(?test)일 때는 진짜 순위표를 더럽히지 않게 이 브라우저에만 저장해요
const SHEET_URL = new URLSearchParams(location.search).has('test') ? '' : CONFIG_URL;

const LOCAL_KEY = (theme) => 'escape_board_' + theme;
const TOP = 20;

export const isShared = () => !!SHEET_URL;

function sortRows(rows) {
  return rows
    .filter((r) => r && r.name && Number.isFinite(Number(r.time)))
    .map((r) => ({ name: String(r.name), time: Number(r.time), hints: Number(r.hints) || 0, scare: !!r.scare && r.scare !== 'false', at: r.at || '' }))
    .sort((a, b) => a.time - b.time || a.hints - b.hints || String(a.at).localeCompare(String(b.at)));
}

function readLocal(theme) {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY(theme)) || '[]'); } catch { return []; }
}

export async function list(theme) {
  if (!SHEET_URL) return sortRows(readLocal(theme)).slice(0, TOP);
  const res = await fetch(SHEET_URL + '?theme=' + encodeURIComponent(theme), { cache: 'no-store' });
  if (!res.ok) throw new Error('순위표를 불러오지 못했어요');
  const data = await res.json();
  return sortRows(data.rows || []).slice(0, TOP);
}

// 반환: { shared: 시트에 저장됐는지 }
export async function submit(entry) {
  const row = { ...entry, at: new Date().toISOString() };
  if (SHEET_URL) {
    try {
      // text/plain으로 보내야 구글 웹 앱이 사전 확인(CORS preflight) 없이 받아요
      const res = await fetch(SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(row) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) return { shared: true };
    } catch { /* 아래에서 이 브라우저에 대신 저장 */ }
  }
  const rows = readLocal(entry.theme);
  rows.push(row);
  localStorage.setItem(LOCAL_KEY(entry.theme), JSON.stringify(sortRows(rows).slice(0, 100)));
  return { shared: false };
}

export function formatTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
