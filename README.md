# 꼬깔모자 작업장 🎄

산타 작업장의 엘프가 되어 크리스마스 이브까지 편지를 분류하고, 선물을 포장하고, 썰매에 싣고, 루돌프를 출발시키는 1인칭 코지 노동 게임.

- 혼자서도, 친구들과 2~4명 협동으로도 플레이
- 픽셀 텍스처를 입힌 로우폴리 3D + 픽셀 UI
- 웹 브라우저에서 바로 실행
- 공개 목표: 2026년 12월 24일

기획 요약은 [docs/plan.md](docs/plan.md)에 있다.

## 실행

Node 22.12 이상이 필요하다. pnpm은 `package.json`의 `packageManager`와 같은 버전으로 설치한다.

```bash
corepack disable pnpm   # 전에 corepack enable 을 한 적이 있을 때만 (충돌하는 pnpm 연결을 지운다)
npm install -g pnpm@12.23.0
pnpm install
pnpm dev          # http://localhost:5173
```

| 폴더 | 내용 |
| --- | --- |
| `apps/client` | Vite + React + React Three Fiber 클라이언트 |
| `packages/shared` | 싱글·멀티가 같이 쓰는 게임 규칙 |
