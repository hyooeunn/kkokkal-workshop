# 꼬깔모자 작업장

산타 작업장의 엘프가 되어 이브까지 편지 분류 → 선물 포장 → 썰매 적재 → 루돌프 출발을 반복하는 1인칭 코지 노동 게임.
싱글과 2~4인 협동 멀티를 지원하고, 2026-12-20 기능 완성, 2026-12-24 공개가 목표다. 기획 요약은 `docs/plan.md`.

## 가장 중요한 원칙

1. **규칙은 한 벌.** 게임 규칙은 `packages/shared`에만 있고, 싱글은 브라우저가, 멀티는 서버가 같은 코드를 돌린다.
2. **멀티에서는 서버가 판정한다.** 클라이언트는 의도를 보내고, 결과는 서버가 정해서 퍼뜨린다.
3. **단순 노동의 재미는 손맛에서 나온다.** 기능을 줄여도 행동마다 오는 반응(소리, 움직임)은 지킨다.
4. **12/14 게이트를 지킨다.** 그 전에는 싱글 한 바퀴에 필요한 것만 만든다. 애매하면 `scope-keeper`에게 묻는다.

## 구조 (계획)

```
apps/client      @kkokkal/client  Vite + React + React Three Fiber + TypeScript. 그리기, 입력, 픽셀 UI
apps/server      @kkokkal/server  Colyseus 멀티 서버. 방, 판정, 중계 (12/15 멀티 단계에서 만든다)
packages/shared  @kkokkal/shared  게임 규칙, 상태 타입, 메시지 형식
docs/            기획 요약, 미니게임 설계서(docs/minigames/)
```

의존 방향은 `apps/* → packages/shared` 한 방향뿐이다. 폴더별 세부 규칙은 `.claude/rules/`에 있고, 해당 폴더 파일을 다룰 때 자동으로 읽힌다.
패키지 매니저는 pnpm 워크스페이스로 한다. 앱 코드는 전부 TypeScript로 쓰고, 화면은 React로 만든다. Next.js 같은 프레임워크는 서버 렌더링·라우팅이 필요해질 때까지 쓰지 않는다.

## 명령어

Node 22.12 이상. pnpm은 `package.json`의 `packageManager`에 적힌 버전을 `npm install -g pnpm@<그 버전>`으로 설치한다. Node에 들어 있는 corepack은 버전에 따라 최신 pnpm을 실행하지 못하므로 쓰지 않는다. 전에 `corepack enable`을 했다면 설치 전에 `corepack disable pnpm`으로 corepack의 pnpm 연결부터 지운다(그대로 두면 전역 설치가 `EEXIST`로 실패할 수 있다). `packageManager`를 올리면 이 안내와 README도 같이 고친다. 적혀 있지 않은 명령을 있다고 가정하지 않는다.

| 명령 | 하는 일 |
| --- | --- |
| `pnpm install` | 의존성 설치. 잠금 파일(`pnpm-lock.yaml`)이 바뀌면 같이 커밋한다 (CI는 잠금 파일 그대로만 설치하므로 빠뜨리면 실패한다) |
| `pnpm dev` | 클라이언트 개발 서버 (Vite) |
| `pnpm typecheck` | 모든 패키지 타입 검사 (`tsc --noEmit`) |
| `pnpm lint` | Biome 린트 (`apps/`, `packages/`) |
| `pnpm format` | Biome 포맷 적용 |
| `pnpm test` | 모든 패키지 테스트 (지금은 `packages/shared`의 Vitest) |
| `pnpm build` | 클라이언트 빌드 |
| `node .claude/hooks/test/run.mjs` | 훅 테스트 |

`apps/server`는 12/15 멀티 단계에서 Colyseus로 만든다.

CI(`.github/workflows/ci.yml`)는 PR과 main 푸시마다 훅 테스트와 `typecheck` → `lint` → `test` → `build`를 모두 돌린다. 네 스크립트는 지우지 않는다(없으면 CI가 실패한다). 로컬에서 같은 순서로 통과시킨 뒤 PR을 올린다.

## 이슈 규칙

- 제목: `[종류] 할 일 또는 문제` (예: `[기능] 선물 포장 미니게임`, `[버그] 멀티에서 상자가 복제됨`)
- 본문은 `.github/ISSUE_TEMPLATE/`의 양식을 따른다.

## 커밋 규칙

- 형식: `type: 설명`. 한국어, 명사형으로 끝낸다 (`~추가`, `~수정`).
- 타입: `feat` 기능, `fix` 버그, `art` 모델·텍스처·UI·사운드 같은 에셋과 그림체, `refactor`, `test`, `docs`, `chore`
- 한 커밋에는 한 가지 일만 담는다.
- **커밋에 Claude를 넣지 않는다. 작성자는 hyooeunn 한 명만.**
  - 작성자와 커미터: `hyooeunn <206808622+hyooeunn@users.noreply.github.com>`
  - 커밋 전에 `git config user.name`과 `git config user.email`을 **둘 다** 확인한다. 하나라도 다르면 이 레포에만 두 값을 함께 맞춘다: `git config user.name hyooeunn`, `git config user.email 206808622+hyooeunn@users.noreply.github.com`
  - `Co-Authored-By` 같은 AI 공동 저자 줄, 세션 링크, "Generated with Claude" 문구를 커밋 메시지와 PR 본문에 넣지 않는다.

## 브랜치 규칙

- 기본 브랜치: `main`
- 작업 브랜치: `<type>/<이슈 번호>-<영문 kebab-case>` (예: `feat/3-gift-wrapping`). 이슈가 없으면 번호를 뺀다.

## PR 규칙

- 제목: `[type] 설명 - #이슈번호` (이슈가 없으면 ` - #번호`를 뺀다)
- 본문: `.github/PULL_REQUEST_TEMPLATE.md`를 따르고, 화면이 바뀌면 스크린샷이나 GIF를 꼭 넣는다.
- 올리기 전에 `ship-check` 스킬로 점검한다.
- 혼자 작업하는 레포라 따로 승인을 기다리지 않는다. CI가 통과하고 처리 안 한 리뷰 코멘트가 없으면 Claude가 바로 스쿼시 머지한다. 머지 커밋 메시지는 직접 지정해서 GitHub가 `Co-authored-by` 줄을 자동으로 붙이지 않게 한다.
- 리뷰 코멘트(사람이든 봇이든)를 처리하면 그 스레드에 답글을 단다. 반영했으면 무엇을 어떻게 고쳤는지와 커밋 제목을, 반영하지 않았으면 그 이유를 적는다. 줄 단위 스레드가 없는 리뷰 본문 의견은 PR 댓글 하나로 모아 답한다.

이슈·커밋·브랜치·PR 규칙은 사용자가 정한다. 사용자가 바꾸자고 하기 전에는 Claude가 고치지 않는다.

## 기본 리뷰 범위

리뷰·점검(`ship-check`, `netcode-reviewer`, `playtest-reviewer`)은 사용자가 범위를 지정하면 그것을 따르고, 지정이 없으면 아래를 모두 본다.
PR 기준은 로컬 `main`이 아니라 원격 `origin/main`이다. 먼저 `git fetch origin main`으로 최신화한다.

- 커밋된 변경: `git diff origin/main...HEAD`
- 스테이징한 변경: `git diff --cached`
- 스테이징 안 한 변경: `git diff`
- 새 파일: `git status --short`에서 `??`로 보이는 파일

스테이징한 변경과 안 한 변경은 따로 본다. 스테이징한 뒤 작업 파일에서 되돌리면 `git diff HEAD`에는 안 보이지만 커밋에는 들어가기 때문이다.

## 하네스

| 종류 | 이름 | 하는 일 |
| --- | --- | --- |
| 훅 | `countdown` | 세션 시작 때 게이트·공개일까지 남은 날과 지금 단계를 알려 줌 |
| 훅 | `guard` | 되돌릴 수 없는 명령, 비밀값, 잠금 파일 직접 수정을 실행 전에 막음 |
| 훅 | `boundary` | 저장 직후 패키지 경계 위반(shared의 three·Math.random 등)을 알려 줌 |
| 스킬 | `minigame-spec` | 미니게임을 문답으로 설계해 `docs/minigames/`에 남김 |
| 스킬 | `pixel-look` | 그림체 규칙(형태, 텍스처, 팔레트, 조명, UI, 손맛) |
| 스킬 | `bug-hunt` | 규칙/시간/동기화/화면 층을 가려서 원인부터 고침 |
| 스킬 | `ship-check` | PR 전 자동 검사, 플레이, 보안, 성능 점검 + PR 본문 초안 |
| 에이전트 | `scope-keeper` | 일정 안에 들어가는지 지금/게이트 뒤/이브 뒤/빼기로 판정 |
| 에이전트 | `netcode-reviewer` | 멀티 변경의 동기화·판정·동시 접근 문제 리뷰 |
| 에이전트 | `playtest-reviewer` | 플레이어 입장에서 손맛·코지 톤·그림체 리뷰 |

훅이 잘못 막으면 이유를 사용자에게 보여 주고, 우회하지 말고 사용자가 직접 실행하게 한다.

## 하지 말 것

- 레퍼런스 게임의 그림, 레이아웃, UI를 그대로 따라 만들지 않는다. 분위기만 참고한다.
- 정하지 않은 것(하루 길이, 날 수)을 임의로 정해서 코드에 박지 않는다. `docs/plan.md`의 "아직 정할 것"을 보고 사용자에게 묻는다.
- 실행하지 않은 테스트나 보지 않은 화면을 "확인했다"고 말하지 않는다.
