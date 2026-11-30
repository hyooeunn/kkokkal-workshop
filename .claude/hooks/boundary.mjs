// boundary (PostToolUse): 방금 고친 파일이 패키지 경계를 넘었는지 본다.
//
// 이 게임은 같은 규칙을 싱글(브라우저)과 멀티(서버)에서 똑같이 돌리는 게 핵심이다.
// 그래서 경계가 무너지면 "싱글에선 되는데 멀티에선 어긋나는" 버그가 생긴다.
//
//   packages/shared  three·DOM·서버 라이브러리 import 금지, Math.random·Date.now 금지(결정적이어야 함)
//   apps/client      서버 코드 import 금지
//   apps/server      three·클라이언트 코드 import 금지
//
// 파일은 이미 저장된 뒤라 막는 게 아니라, exit 2로 Claude에게 고칠 점을 알려 준다.

import { readFileSync, realpathSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { readHookInput } from "./lib.mjs";

const input = await readHookInput();
if (!input) process.exit(0);

const filePath = input.tool_input?.file_path;
if (!filePath || !/\.(ts|tsx|js|mjs|cjs|mts|cts)$/.test(filePath)) process.exit(0);

// 심볼릭 링크를 풀어 실제 위치로 판단한다. 프로젝트 밖을 가리키는 파일은 읽지 않는다.
let root;
let realFile;
try {
  root = realpathSync(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
  realFile = realpathSync(resolve(root, filePath));
} catch {
  process.exit(0);
}
if (!realFile.startsWith(root + sep)) process.exit(0);
const rel = relative(root, realFile).replaceAll("\\", "/");

const area = rel.startsWith("packages/shared/") ? "shared" : rel.startsWith("apps/client/") ? "client" : rel.startsWith("apps/server/") ? "server" : null;
if (!area) process.exit(0);

let source;
try {
  source = readFileSync(realFile, "utf8");
} catch {
  process.exit(0);
}

// 주석 안의 글자는 세지 않는다. 줄 번호를 지키려고 주석을 같은 길이의 공백으로 바꾼다.
const code = source
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
  .replace(/(^|[^:])\/\/.*$/gm, (m, p) => p + " ".repeat(m.length - p.length));

const lineOf = (index) => code.slice(0, index).split("\n").length;

const isThree = (s) => s === "three" || s.startsWith("three/");
const isServerLib = (s) => s === "colyseus" || s.startsWith("@colyseus/") || s === "ws" || s === "express";
// "../../server/src/room" 같은 상대 경로는 고친 파일 위치에서 풀어서 실제로 어디를 가리키는지 본다.
const fileDir = dirname(realFile);
const destOf = (s) => (s.startsWith(".") ? relative(root, resolve(fileDir, s)).replaceAll("\\", "/") + "/" : null);
const AREA_DIR = { client: "apps/client/", server: "apps/server/", shared: "packages/shared/" };
const touches = (s, pkg) => s === `@kkokkal/${pkg}` || s.startsWith(`@kkokkal/${pkg}/`) || (destOf(s)?.startsWith(AREA_DIR[pkg]) ?? false);

const RULES = {
  shared: {
    imports: [
      [isThree, "three는 렌더링 코드다. 규칙 모듈은 화면을 몰라야 서버에서도 돈다."],
      [(s) => touches(s, "client") || touches(s, "server"), "shared는 아무 앱도 import하지 않는다. 의존은 앱 → shared 한 방향."],
      [isServerLib, "서버 라이브러리는 apps/server에서만 쓴다."],
    ],
    globals: [
      [/\bMath\.random\s*\(/g, "Math.random은 싱글과 멀티에서 결과가 달라진다. 시드 있는 rng를 인자로 받는다."],
      [/\bDate\.now\s*\(|\bnew Date\s*\(\s*\)/g, "현재 시각은 서버와 클라이언트가 다르다. 시간은 인자(now, dt)로 받는다."],
      [/\b(window|document|localStorage|requestAnimationFrame)\b/g, "브라우저 전역은 서버에 없다."],
    ],
  },
  client: {
    imports: [[(s) => touches(s, "server"), "클라이언트는 서버 코드를 import하지 않는다. 주고받는 형식은 shared에 둔다."]],
    globals: [],
  },
  server: {
    imports: [
      [isThree, "서버는 화면을 그리지 않는다. three가 필요해 보이면 그 로직을 shared로 옮긴다."],
      [(s) => touches(s, "client"), "서버는 클라이언트 코드를 import하지 않는다."],
    ],
    globals: [],
  },
};

const problems = [];
const importRe = /\b(?:from|import|require)\s*\(?\s*['"]([^'"\n]+)['"]/g;
for (const m of code.matchAll(importRe)) {
  for (const [test, why] of RULES[area].imports) {
    if (test(m[1])) problems.push(`${rel}:${lineOf(m.index)} import '${m[1]}' — ${why}`);
  }
}
for (const [re, why] of RULES[area].globals) {
  for (const m of code.matchAll(re)) problems.push(`${rel}:${lineOf(m.index)} ${m[0].trim()} — ${why}`);
}

if (problems.length) {
  process.stderr.write(`[boundary] ${area} 경계를 넘는 코드가 있다. 고친 뒤 다음으로 넘어간다.\n${problems.map((p) => `- ${p}`).join("\n")}\n`);
  process.exit(2);
}
process.exit(0);
