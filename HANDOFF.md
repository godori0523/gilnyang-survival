# 길냥이 서바이벌 인수인계

다른 AI가 바로 이어서 작업할 수 있도록 현재 구조와 최근 변경을 정리한 문서입니다. 작업 시작 시 `AGENTS.md`와 `README.md`도 먼저 읽으세요.

## 기본 정보

- 사이트: https://gilnyang-survival.pages.dev/
- 저장소: https://github.com/godori0523/gilnyang-survival
- 장르: 고양이가 30분 동안 자동 공격으로 적과 보스를 버티는 생존 게임
- 기술: 빌드 없는 정적 HTML, Canvas 2D, Cloudflare Pages Functions + D1
- 기본 브랜치: `main`
- 최신 커밋: `436b08f` (`멈춰 있던 호위 버전의 운영 배포 재시도`)

## 소스 구조

| 경로 | 역할 |
|---|---|
| `index.html` | 화면 DOM, CSS, 오버레이, 스크립트 로드 순서 |
| `js/data.js` | 기본 고양이·무기·장신구·적·스테이지·업적 표 |
| `js/art.js` | 기본 Canvas 그림·아이콘·바닥 |
| `js/art2.js` | 고양이·적 그림과 스프라이트 선택 (`catFrame`, `drawCat`) |
| `js/content2.js` | 추가 콘텐츠와 밸런스·난이도 표 |
| `js/content2-art.js` | 추가 콘텐츠 그림·아이콘·바닥 |
| `js/maps.js` | 8개 맵의 경계·장애물·지형 효과·시간 이벤트 |
| `js/room.js` | 아지트 실내·마당 그림 |
| `js/storybook-vfx.js` | 공격·경고·입자·빛 효과 |
| `js/storybook-world.js` | 월드 장식·효과 보조 |
| `js/game.js` | 게임 상태·스폰·전투·이동·구조·아지트·렌더·입력 전체 |
| `functions/api/[[route]].js` | 로그인·저장·판 기록·방문 통계·관리자 API |
| `admin.html` | 관리자용 30일 접속·플레이 차트 |
| `wrangler.toml` | Cloudflare Pages와 D1 `DB` 바인딩 |
| `tools/` | Playwright smoke·시뮬레이션·난이도·무기 벤치마크 |

스크립트는 ES 모듈이 아닙니다. `index.html` 순서대로 읽히며 전역 `window.GN`을 공유합니다.

## 스프라이트

- `assets/cheese-sprites.webp`: 기존 치즈냥 4×3 시트
- `assets/cat-sprites.webp`: 23마리 기본 전신 시트, 한 행에 한 고양이, 셀 144px
- `assets/motion-sprites.webp`: 현재 개선 시트, 24행 × 22열, 셀 144px. 보행 12프레임, 공격 연결 6프레임, 유휴 미세 모션 4프레임
- `assets/cat-roster.webp`: 고양이 목록 미리보기

`js/art2.js`의 `drawCat`이 `motionSheet`를 이동·공격·유휴 상태에 맞춰 사용합니다. 시트를 바꾸면 `index.html`의 이미지 태그와 `tools/page.js`의 asset 인라인 정규식을 함께 확인하세요.

## 현재 게임 기능

### 아깽이 호위

`js/game.js`의 `spawnRescue`, `startEscort`, `updateEscort`, `drawRescue`가 담당합니다.

- 골목길에서 한 판에 한 번 일반 구조 상자가 `escortBox`로 생성됩니다.
- 상자 곁에 3초 머물면 호위가 시작되고 초록 집 쉼터가 목표가 됩니다.
- 플레이어의 실제 이동 경로를 `r.path`에 기록해 아깽이가 뒤따릅니다.
- 근처에서 피격되거나 너무 멀어지면 숨고, 플레이어가 곁에 머물면 다시 합류합니다.
- 쉼터 도착 시 기존 `rescueDone` 흐름으로 무리에 합류하고, 판 종료 후 `settleHome`이 아지트에 저장합니다.
- 현재 다른 스테이지에는 선택형 호위가 나오지 않습니다.

### 보스·골목대장 상자

`drop`에서 `box`가 생성되면 `drawBossChests`가 위치를 안내합니다. 화면 안에서는 얇은 금빛 고리, 화면 밖에서는 가장자리 상자 아이콘과 방향 화살표가 보입니다. 획득 시 `picksUpdate`에서 제거되어 안내도 사라집니다. 보스와 골목대장 상자 모두 같은 안내를 사용합니다.

### 난이도·패턴

- `js/content2.js`의 `stageCurve`가 맵별 `tier`, `hpMul`을 설정합니다.
- `js/game.js`의 `stageHp`, `minCrowd`, `spawnWaveEnemy`, `spawnUpdate`가 초반 밀도·추격 속도·대이동을 조절합니다.
- 3분마다 22초 대이동이 발생합니다.
- `nextPack`과 `pack` 효과가 이동 중인 플레이어 앞 양옆에 예고된 대열 돌진을 생성합니다.
- 일반 적 추격 속도는 시간에 따라 오르고, 초반부터 뒤쪽 스테이지의 체력 보정이 적용됩니다.

### 드롭

`fieldItems`와 `drop`에서 츄르, 자석 방울, 전멸, 시간 정지, 주머니 드롭을 평균 50% 줄였습니다. 경험치·낱개 동전·보상 상자는 유지됩니다.

## 로컬 실행과 테스트

저장소 루트에서 `python3 -m http.server 8000`을 실행하고 `http://127.0.0.1:8000/`을 엽니다. 정적 서버에서는 로그인·D1 통계 없이 게임을 테스트합니다.

`tools`에서 `npm install` 후 `node smoke.js`, `node sim.js alley none`, `node difficulty.js all none,half,full 2`, `node weapons.js 25`를 사용할 수 있습니다. 일반 수정 후 최소 `node tools/smoke.js`를 실행하세요.

`tools/page.js`는 사이트를 임시 HTML에 인라인하여 Playwright로 실행합니다. 게임 테스트 훅은 `window.__gilnyang`이며 `start`, `step`, `move`, `spawn`, `run`, `state` 등을 제공합니다.

## 배포

Cloudflare Pages가 `main` push를 감지해 자동 배포합니다. 빌드 명령은 없고 출력 디렉터리는 저장소 루트입니다. JS를 수정하면 `python3 tools/stamp.py`로 `?v=` 꼬리표를 갱신한 뒤 커밋하고 `git push origin main`을 실행합니다. push 후 GitHub Cloudflare Pages check가 성공했는지와 실제 사이트 응답을 모두 확인하세요.

최근 Cloudflare 빌드가 오래 `in_progress`에 머문 적이 있어, 필요하면 같은 코드에 빈 커밋을 추가해 배포를 재시도합니다.

## 서버와 관리자 설정

`functions/api/[[route]].js` 주소는 `POST /api/login`, `GET/PUT /api/save`, `POST /api/run`, `POST /api/visit`, `GET /api/admin/runs`, `GET /api/admin/traffic`입니다. 마지막 두 주소는 관리자 인증이 필요합니다.

Cloudflare Pages Production Secret은 `ADMIN_KEY`(16자 이상, 전체 관리자 API용)와 `TRAFFIC_PIN`(4자리 운영 통계용)입니다. 사용자가 요청한 PIN은 `0508`이며 실제 등록 여부는 Cloudflare 대시보드에서 확인합니다. 비밀값을 공개 저장소에 커밋하지 마세요.

`admin.html`은 최근 30일 방문 기기·접속 횟수·플레이 수를 카드와 막대 차트로 보여줍니다. `noindex,nofollow`이고 키가 없으면 API가 403을 반환합니다.

## 주요 히스토리

- `436b08f` — 멈춰 있던 호위 버전 운영 배포 재시도용 빈 커밋
- `05c3324` — 골목길 첫 구조 상자에 선택형 아깽이 호위와 쉼터 추가
- `b7facf6` — 골목대장과 큰 보스 상자에 가장자리 화살표·금빛 고리 안내
- `65bb197` — 24종 고양이 모션 시트와 보스 상자 표시 개선
- `7be665f` — 예고 후 대열 돌진 패턴, 필드 소비품 드롭 절반
- `2756d61` — 뱀서식 중후반 압박과 추격 속도 강화
- `bce1ef3` — 스테이지 진행 순서별 초반 적 밀도·체력 보정
- `3891e51` — 관리자 통계 카드·30일 차트
- `e925b78` — `TRAFFIC_PIN`과 시도 제한
- `21dc333` — 방문 기기·플레이 수 관리자 전용 수집
- `2a0338b` — 대문 치즈냥 산책 모션
- `c30cc1a` — 나머지 고양이 23종 원화풍 스프라이트

더 오래된 기능과 설계 결정은 `AGENTS.md` 7장 작업 기록, 8장 알려진 문제를 확인하세요.

## 주의점

- 봇은 미로·통로 맵에서 장애물 우회가 약해 실제 체감보다 어렵게 측정될 수 있습니다.
- 스프라이트 로드 실패 시 Canvas fallback이 남아 있어야 합니다.
- 계정·통계는 D1 연결이 있어야 작동합니다.
