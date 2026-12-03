# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

회사 사람들이 각자 플레이하는 3D 1인칭 방탈출 웹 게임이에요. 빌드 도구와 패키지 매니저 없이, 정적 파일(`index.html` + ES 모듈)을 그대로 GitHub Pages에 올려요. Three.js는 `vendor/three.module.js`(r160, 한 파일)에 넣어 두었고, `index.html`의 import map이 `three`를 이 파일로 연결해요. 화면 문구와 코드 주석은 한국어 해요체로 써요.

## 다른 사람이 테마를 만들 때

회사 동료들이 협업자로 이 저장소에 직접 올려요. **새 테마를 만들어 달라는 요청을 받으면 `docs/테마-만들기.md`를 먼저 읽고 그대로 따르세요.** 고칠 수 있는 파일은 그 사람의 테마 파일(`src/themes/<id>.js`), `src/themes/index.js`의 목록 한 줄, 점검 파일(`tools/playtest/walks/<id>.js`)뿐이에요. 공용 파일과 다른 사람 테마는 저장소 주인이 요청할 때만 고쳐요. 제미나이용은 `GEMINI.md`, 다른 AI 도구용은 `AGENTS.md`에 같은 안내가 있어요.

- 테마는 `themes/index.js`의 `THEME_FILES`에서 파일마다 따로 불러와요(`loadThemes`). 하나가 문법 오류면 그 테마만 "오류로 쉬는 중"이 되고, `build()`에서 오류가 나면 시작 화면에 안내만 떠요.
- `?theme=./파일.js`를 붙이면 목록에 없는 테마도 열 수 있어요(견본 `_sample.js` 등).
- 자동 점검 도구: `tools/playtest/` (`npm install` 한 번). `lib.js`의 `open()`, `walks/<id>.js`(테마별 풀이), `smoke.js`(모든 테마가 열리는지), `serve.js`(파이썬 없이 띄우기). GitHub Actions(`.github/workflows/check.yml`)가 올릴 때마다 문법 검사와 `smoke.js`를 돌려요.
- 순위표 Apps Script는 테마 id 규칙(`^[a-z0-9][a-z0-9-]{1,29}$`)만 맞으면 새 테마 기록도 받아요.

## 실행과 확인

```sh
python -m http.server 8765          # escape 폴더에서. file://로는 모듈이 안 열려요
node --check src/main.js            # 문법 확인 (파일마다)
```

- 주소에 `?test`를 붙이면 마우스 잠금 없이 진행되고, 순위표는 구글 시트 대신 이 브라우저에만 저장되고 `window.__test`가 생겨요. `place(x,z)`, `aimAt(x,y,z)`(조준한 물건의 안내 문구를 돌려줌), `use()`, `key(k)`, `inventory()`, `hits()`(광선이 맞은 물체 목록)를 쓸 수 있어요. puppeteer-core와 설치된 Chrome(`--use-angle=swiftshader --enable-unsafe-swiftshader`)으로 퍼즐을 처음부터 끝까지 자동으로 풀어 보며 확인해요.
- 자동 브라우저는 소프트웨어로 그려서 초당 몇 프레임밖에 안 나와요. 애니메이션(서랍, 금고 문)은 프레임마다 `dt`(최대 0.05초)만큼 움직이니까, 움직임이 끝나야 조준되는 물건은 몇 초 기다린 뒤 확인하세요.

## 구조

- **소리 (`src/audio.js`)**: 파일 없이 WebAudio로 만들어요. `play(name)`은 한 번 나는 소리, `loop(name)`은 테마 배경음이에요. 테마의 `ambient`에 이름을 적으면 엔진이 틀어 줘요. 브라우저 정책 때문에 `audio.start()`는 시작 버튼 클릭 안에서 불러요.
- **멈춤**: Esc(마우스 잠금 풀림)로 멈춘 시간(`pausedMs`, `pauseStart`)은 기록에서 빠지고, 그동안 애니메이션과 테마 `update`(배터리 등)도 멈춰요. 쪽지·자물쇠·힌트 화면은 멈춤이 아니라 시간이 흘러요. 멈춤 화면은 방이 안 보이게 거의 불투명해요.
- **화면 밝기**: `renderer.toneMappingExposure`, 기본 1.8, 시작·멈춤 화면의 `.brightness` 막대로 바꾸고 `localStorage`에 기억해요.
- **비밀번호 자물쇠**: 같은 자물쇠(`title` 기준)를 3번 연속 틀리면 30초 동안 잠겨요(`PAD_TRIES`, `PAD_LOCK_MS`). 화면 안내 문구는 '서랍 열기', '숫자판 누르기'처럼 중립적으로 쓰고, 필요한 물건이나 자릿수, 답을 알려 주지 않아요(난이도 때문).
- **엔진 (`src/main.js`)**: 렌더러, 1인칭 이동(원과 상자 충돌, 방 경계), 마우스 잠금, 조준(화면 가운데 광선, 거리 `REACH`), 소지품 칸, 쪽지·숫자 자물쇠·힌트 화면, 타이머, 탈출 기록을 맡아요. `mode`(`start`|`play`|`overlay`|`pause`|`done`)로 상태를 나눠요. 화면을 띄울 때는 `releasePointer('overlay')`로 mode를 먼저 바꿔야 마우스 잠금이 풀리면서 멈춤 화면이 뜨지 않아요.
- **테마 (`src/themes/*.js`)**: `{ id, level, name, desc, ready, scary?, goal, ambient?, maxHints?, room, spawn, build(ctx) }`를 내보내요. `build`는 장면을 만들고 `{ hint(), update?(dt, camera), dispose?() }`를 돌려줘요. 엔진이 넘겨주는 `ctx`는 다음과 같아요.
  - `interact(obj, { prompt, use })`: `prompt()`가 `null`이면 지금은 살펴볼 수 없다는 뜻이에요.
  - `collider(minX, maxX, minZ, maxZ)`: 돌려준 객체의 `off = true`면 지나갈 수 있어요(열린 문). `room`은 바깥 경계일 뿐이라, 여러 방은 벽마다 collider를 둬요(hospital.js).
  - `anim(fn)`: `fn(dt)`가 `true`를 돌려주면 끝나요.
  - `inv.add/has/remove`, `ui.note/keypad/toast`, `setGoal`, `setStatus`(타이머 아래 한 줄, 예: 배터리), `finish()`
  - `camera`(엔진이 장면에 넣어 둬서 손전등처럼 카메라에 붙인 빛도 보여요. 게임이 끝나면 `camera.clear()`), `player()`, `scare`(놀래키기 켜짐), `sound`(audio.js)
  - `setTimeout`을 쓰면 `dispose()`에서 지워야 해요. 게임을 나간 뒤에 실행되면 안 되니까요.
  - 퍼즐 상태와 단계별 힌트는 테마 안의 상태 객체 `s` 하나로 관리해요.
- **조준 규칙**: 광선에 처음 맞은 보이는 물체에서 부모 쪽으로 올라가며 `userData.interact`를 찾아요. 살펴볼 수 없는 물체(벽, 가구)에 맞으면 거기서 멈춰요. 숨긴 물체(`visible = false`)는 건너뛰어요. 작은 물건은 보이지 않는 큰 상자를 붙여 조준하기 쉽게 해요(`makeKey` 참고). 안에 든 물건을 보여야 하는 가구(금고)는 속이 빈 판자로 만들어요.
- **새 테마 추가**: `src/themes/`에 파일을 만들고 `themes/index.js`의 목록 항목을 바꿔요. 퍼즐을 늘리면 `hint()` 단계도 함께 늘려요. 테마 `id`는 `leaderboard/apps-script.gs`의 `THEMES`에도 있어야 기록이 저장돼요. 공포 테마는 `scary: true`로 두면 시작 화면에 "놀래키기 켜기"가 나와요. 테마는 `ctx.scare`를 보고 놀래키는 장면을 넣거나 작은 소리로 바꾸고, 엔진은 그 값을 순위표 기록(🔥)에 남겨요.

## 순위표

`src/config.js`의 `SHEET_URL`이 비어 있으면 `localStorage`에, 있으면 구글 Apps Script 웹 앱(`leaderboard/apps-script.gs`)에 저장해요. 저장은 `Content-Type: text/plain`으로 POST해요(CORS 사전 확인을 피하려고). 기록은 `걸린 시간 + 힌트 수 × HINT_PENALTY_SEC`예요. 서버는 10초 미만이나 3시간을 넘는 기록, 모르는 테마는 받지 않아요. Apps Script 코드를 고치면 사용자가 새 버전으로 다시 배포해야 반영돼요.

## 테마별 정답 (시험할 때 참고)

세 테마 모두 방 여러 개짜리 지도예요. 맨 위 주석에 퍼즐 순서가 있어요.

- **하 — 할머니 댁 (`study.js`, x −7~7, z −6~6)**: 서재 쪽지 + 초상화(빨강) → 빨간 책 → 작은 열쇠 → 서랍 쪽지 → 멈춘 벽시계 9:15(탁상시계는 미끼) → 금고 `0915` → 서재 열쇠 → 복도 가족사진을 연도 순으로 사람 수 → 거실 장식장 `2347` → 부엌 열쇠 → 냉장고 레시피를 찬장 자물쇠 재료 순서(설탕·물·생강·엿기름)로 바퀴 `2914` → 악보 → 피아노 미레도레미미미 → 안방 열쇠 → 화장대 쪽지 + 결혼사진(10.27) → 옷장 `1027` → 현관 열쇠 → 현관문.
- **중 — 멈춘 시계탑 (`clocktower.js`, x −9~9, z −7~7)**: 메모(높은 소리부터) + 종 숫자 → 공구함 `583` → 렌치 / 종 멜로디 낮·높·가운데·낮(`lo,hi,mid,lo`) → 벽 상자 → 녹슨 열쇠 → 창고: 밸브(렌치) 작은 톱니, 칠판 7kg 저울 큰 톱니, 설계도 ▲▼▲▲ → 회랑 레버 → 시계공의 방: 명판 3:15 + 액자 1시간 15분 = 받침대 4:30 → 중간 톱니 + 기계실 열쇠 → 톱니판 → 큰 시계 10:50 → 메모(24시간, 창밖은 밤) → 바깥문 `2250` (`1050`은 틀림).
- **상 — 불 꺼진 폐병원 (`hospital.js`, x −8~10, z −10~1.2)**: ① 환자 기록 → 베개 진료실 열쇠 → 진료실(놀래키기 ①) → 301호 협탁 퓨즈 → 두꺼비집 → 거울 글씨 엑스레이 `2741`(약품실 문) → 처방전 초록·빨강·파랑 `963`(폐기 약병 미끼) → 냉장고 수술실 열쇠(놀래키기 ②) → 수술 기록 23:40 + 4시간 → 약장 `0340` → 비상구 카드키. ② 301호 바닥 쪽지 304·301·304·302 → 간호사실 호출 버튼 → 302호 열쇠 → 벽 긁힌 자국 3·7·5 → 곰 인형 `375` → 보일러실 열쇠 → 화이트보드 ▼▲▲▼ → 차단기(놀래키기 ③, 전기). 출구는 전기 + 카드키. 손전등 배터리는 초당 0.12%씩 줄고 건전지 4개가 각각 +45%예요.
- **최상 — 무당 집 (`mudang.js`, x −9~10, z −6~8)**: 손전등 없이 방마다 전구가 제멋대로 깜빡여요(`lamps`, 켜질 때 `onEvents`). 소리 없이도 무섭게 눈으로만 놀래켜요. 귀신·영정·얼굴·창호지 그림자는 캔버스에 사진처럼 그린 그림이에요(`ghostTexture`, `portraitTexture`, `faceTexture`, `silhouetteTexture`). 마당 귀신은 불이 켜질 때마다 가까워지고, 신당 첫 방문 때 구석에 서 있고, 대청에서는 안방 창호지에 그림자가 비치고, 영정은 눈이 빈 얼굴로 바뀌고, 우물 열쇠 뒤에는 화면 가득 얼굴이 떠요(카메라에 붙인 판). 영정은 `assets/mudang/portrait.jpg`(사용자가 준 AI 생성 가상 인물 사진, 원본에서 액자·워터마크를 잘라 냄)를 쓰고, 무서운 버전은 같은 사진에 검은 눈구멍·눈물·입을 그려서 만들어요(`photoPortrait`). 사진을 못 불러오면 그린 그림으로 대신해요. 실제 사람 사진은 쓰지 않아요. 벽지는 검붉은 다마스크(`damaskTexture`), 핏자국은 놀래키기를 켰을 때만 나와요(`bloodHandTexture`·`bloodSplatTexture`·`bloodTrailTexture`, 검붉은 색). 귀신은 마당 외에도 내가 있는 방의 불이 켜지거나 꺼질 때 가끔 나타나요(`roomLit`, 18~30초 쉬고, 가구 위는 피해요 `freeSpot`). 신당은 무속 신당처럼 붉은 조명·종이꽃·연등·금빛 신상·촛불(꺼지지 않음)·과일 탑으로 꾸몄어요. 힌트 0개(`maxHints: 0`). 인형 엽전 키 작은 순 → 경대 `714` → 건넌방 열쇠 → 병풍 붉은 도장 학 수 → 안방 `295` → 음력 달력 7/15 → 반닫이 바퀴 `0715` → 부엌 열쇠 → 아궁이 재 → 도르래 손잡이 → 오방 부적 + 마당 돌 北 → 오방기(북 흑·남 적·동 청·서 백·가운데 황) → 신당 → 무신도 별 수(동 3·남 1·서 8·북 6) → 제단 바퀴 `3186` → 해원 부적 → 광 쪽지(해 지는 쪽 = 서쪽부터; 바라보면 동쪽이 왼쪽이라 왼쪽부터 읽은 `604`는 미끼) + 금줄 독 → 광 `406` → 망치 → 우물 → 대문 열쇠 → 대문(부적 → 자물쇠 → 빗장). 점검: `tools/playtest/walks/mudang.js`.
- **상 — 평양 호텔의 숨겨진 층 (`pyongyang-hotel.js`, x −20~22, z −14~8)**: 스릴러. 방 11개, 퍼즐 13개(파일 맨 위 주석에 순서와 정답). 경비원 둘(복도 A·동쪽 복도 B)이 손전등 시야로 보고, 벽에 가리는지 광선으로 확인해요(`clearSight`, 0.12초마다). 앉으면 시야가 줄어요. 카메라 4대는 감시실 레버로 꺼요. 들키면 엘리베이터 홀로 돌아가고 `ctx.penalty(60)`. 소장실 빨간 전화는 함정(경보 60초, 경비원 빨라짐, +1분). 자동 점검은 `globalThis.__escapeCalm = true`로 들킴을 꺼요. 엘리베이터 홀 초상화는 사용자가 준 AI 생성 이미지(`assets/pyongyang-hotel/portrait.jpg`)로 배경 소품일 뿐이에요.

## 여러 방 짓기 (`src/build.js`)

`builder(ctx, { H })`가 돌려주는 도구로 지도를 지어요.
- `wall(axis, fixed, from, to, material, gaps)`: `axis 'x'`는 z = fixed에서 x 방향으로 뻗은 벽이에요. `gaps`는 문 자리 `[{ at, w, h }]`이고, 벽마다 collider가 생겨요.
- `door({ axis, at, fixed, opensTo, lock, startOpen })`: `lock`은 `{ key }`, `{ code, title }`, `{ when }` 중 하나예요. 문이 열리면 collider가 꺼져요.
- `cabinet({ ..., face, lock, glass, shelves })`: 속이 빈 장이에요. 안에 넣는 물건은 `.inside` 그룹에 붙여요(바닥 가운데가 원점, +z가 앞).
- `item(obj, { id, name, icon, when })`, `readable`, `look`, `wheels`(숫자 바퀴), `sequence`(마지막 N번 누른 게 정답이면 풀림), `levers`, `sign`, `plate`(벽에 거는 판; 벽면과 같은 위치에 두면 깜빡이니 1cm 앞에 둬요).
- 엔진은 테마의 `rooms: [{ name, x0, x1, z0, z1 }]`로 지금 있는 방 이름을 화면에 보여 줘요.
- 시험할 때는 물건에 `name`을 붙여 두면 `__test.where(name)`으로 위치를 찾을 수 있어요. 문이나 장은 몸통 한가운데가 아니라 앞판을 겨눠야 조준돼요.
