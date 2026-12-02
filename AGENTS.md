# AGENTS.md

AI 코딩 도구(Codex, Cursor 등)가 이 저장소에서 일할 때 읽는 안내예요. 내용은 GEMINI.md와 같아요.

## 새 테마를 만들 때

1. **먼저 `docs/테마-만들기.md`를 처음부터 끝까지 읽고 그대로 따르세요.** 방 짓는 도구, 퍼즐 규칙, 점검 방법이 모두 있어요.
2. `src/themes/_sample.js`를 복사해서 시작하세요. 테마는 `src/themes/<id>.js` 파일 하나예요.
3. **고칠 수 있는 파일은 내 테마 파일, `src/themes/index.js`의 목록 한 줄, `tools/playtest/walks/<id>.js`뿐이에요.** 공용 파일(`src/main.js`, `src/build.js`, `src/kit.js`, `src/audio.js`, `src/leaderboard.js`, `src/config.js`, `index.html`, `style.css`, `vendor/`)과 다른 사람의 테마 파일은 고치지 마세요. 공용 파일이 고장 나면 모든 테마가 한꺼번에 멈춰요.
4. 올리기 전에 반드시 점검하세요. 결과를 사용자에게 그대로 보고하세요.
   - `node --check src/themes/<id>.js`
   - `cd tools/playtest && node walks/<id>.js`: 실패 0개여야 해요.
   - `node smoke.js`: 문제 0개여야 해요.
5. 화면 문구와 주석은 한국어 해요체로 쓰세요. 피나 잔인한 장면, 실제 동료 이름, 회사 내부 정보는 넣지 마세요.
