// 방탈출 순위표 — 구글 Apps Script
// 구글 스프레드시트 → 확장 프로그램 → Apps Script에 이 내용을 그대로 붙여넣고
// "배포 → 새 배포 → 웹 앱"으로 배포해요. 자세한 순서는 README.md에 있어요.

const SHEET_NAME = '기록';
const HEADER = ['시각', '테마', '닉네임', '시간(초)', '힌트', '놀래키기'];
// 테마 id: 영어 소문자·숫자·- 로 된 2~30자 (새 테마도 따로 등록하지 않아도 받아요)
const THEME_ID = /^[a-z0-9][a-z0-9-]{1,29}$/;

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADER);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 순위표 읽기: ?theme=study
function doGet(e) {
  const theme = String((e && e.parameter && e.parameter.theme) || '');
  const values = sheet_().getDataRange().getValues().slice(1);
  const rows = values
    .filter((v) => v[1] === theme)
    .map((v) => ({ at: v[0], name: v[2], time: Number(v[3]), hints: Number(v[4]), scare: v[5] === true || v[5] === 'TRUE' }))
    .sort((a, b) => a.time - b.time || a.hints - b.hints)
    .slice(0, 50);
  return json_({ rows: rows });
}

// 기록 저장
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  const theme = String(d.theme || '');
  const name = String(d.name || '').trim().slice(0, 12);
  const time = Math.round(Number(d.time));
  const hints = Math.round(Number(d.hints) || 0);
  // 너무 이상한 기록은 받지 않아요 (10초 미만, 3시간 초과)
  if (!THEME_ID.test(theme) || !name || !(time >= 10 && time <= 3 * 60 * 60) || hints < 0 || hints > 50) {
    return json_({ ok: false, error: 'invalid' });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    sheet_().appendRow([new Date(), theme, name, time, hints, !!d.scare]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}
