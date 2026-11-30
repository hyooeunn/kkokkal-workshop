# 꼬깔모자 작업장 🎄

산타 작업장의 엘프가 되어 크리스마스 이브까지 편지를 분류하고, 선물을 포장하고, 썰매에 싣고, 루돌프를 출발시키는 1인칭 코지 노동 게임.

- 혼자서도, 친구들과 2~4명 협동으로도 플레이
- 픽셀 텍스처를 입힌 로우폴리 3D + 픽셀 UI
- 웹 브라우저에서 바로 실행
- 공개 목표: 2026년 12월 24일

기획 요약은 [docs/plan.md](docs/plan.md)에 있다.

## 실행

Node 22.12 이상이 필요하다. Node 25부터는 corepack이 기본으로 들어 있지 않으니, `corepack --version`이 실패하면 `npm install -g corepack`을 먼저 한다.

```bash
corepack enable   # package.json 에 적힌 pnpm 버전을 쓰게 한다
pnpm install
pnpm dev          # http://localhost:5173
```

| 폴더 | 내용 |
| --- | --- |
| `apps/client` | Vite + Three.js 클라이언트 |
| `packages/shared` | 싱글·멀티가 같이 쓰는 게임 규칙 |
