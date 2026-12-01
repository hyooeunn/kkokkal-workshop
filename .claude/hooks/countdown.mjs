// countdown (SessionStart): 세션을 열 때마다 마감까지 남은 날과 지금 할 단계를 알려 준다.
// 여기서 stdout으로 쓴 내용은 Claude의 대화 맥락에 들어간다.
// 일정이 바뀌면 아래 PHASES와 docs/plan.md를 같이 고친다.

const PHASES = [
  { from: "2026-12-01", to: "2026-12-07", what: "작업장 방, 픽셀 그래픽 스타일, 1인칭 이동" },
  { from: "2026-12-08", to: "2026-12-14", what: "편지 분류 · 선물 포장 · 썰매 테트리스 (싱글)" },
  { from: "2026-12-15", to: "2026-12-18", what: "멀티 서버(Colyseus), 방 만들기, 동기화" },
  { from: "2026-12-19", to: "2026-12-20", what: "루돌프 엔딩, 사운드" },
  { from: "2026-12-21", to: "2026-12-24", what: "버퍼: 버그, 다듬기, 배포 (새 기능 금지)" },
];
const GATE = { date: "2026-12-14", what: "싱글로 4개 작업 + 하루 정산이 한 바퀴 돈다" };
const FEATURE_COMPLETE = "2026-12-20";
const LAUNCH = "2026-12-24";

// 날짜는 서울 기준으로 센다.
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const days = (d) => Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
const short = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;

const lines = [`[꼬깔모자 작업장] 오늘 ${today} (서울)`];

if (days(LAUNCH) < 0) {
  lines.push("이브 공개일이 지났다. 지금은 멀티 보강과 다듬기 기간이다.");
} else {
  const gate = days(GATE.date);
  if (gate >= 0) lines.push(`- 싱글 MVP 게이트 ${short(GATE.date)}까지 ${gate === 0 ? "D-DAY" : `D-${gate}`}: ${GATE.what}`);
  const complete = days(FEATURE_COMPLETE);
  if (complete >= 0) lines.push(`- 기능 완성 ${short(FEATURE_COMPLETE)}까지 ${complete === 0 ? "D-DAY" : `D-${complete}`}: 새 기능은 여기까지`);
  const launch = days(LAUNCH);
  lines.push(`- 이브 공개 ${short(LAUNCH)}까지 ${launch === 0 ? "D-DAY" : `D-${launch}`}`);
  const now = PHASES.find((p) => p.from <= today && today <= p.to);
  if (now) lines.push(`- 지금 단계: ${now.what}`);
  else if (today < PHASES[0].from) lines.push(`- 아직 개발 시작 전. 첫 단계: ${PHASES[0].what}`);
  lines.push("범위를 넓히는 요청은 scope-keeper 에이전트로 지금/나중/빼기부터 판단한다.");
}

process.stdout.write(`${lines.join("\n")}\n`);
