// 훅 공용 도구. 각 훅은 Claude Code가 stdin으로 넘기는 JSON을 읽고,
// 막을 때는 stderr에 이유를 쓰고 exit 2로 끝낸다. (exit 2 = Claude에게 이유가 전달됨)
//
// 훅을 잠깐 끄고 싶으면 KKOKKAL_HOOKS=off 로 실행한다.

export async function readHookInput() {
  if (process.env.KKOKKAL_HOOKS === "off") return null;
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try {
    return JSON.parse(raw);
  } catch {
    return null; // 입력을 못 읽으면 막지 않고 통과시킨다. 훅이 작업을 망가뜨리면 안 된다.
  }
}

export function block(hook, what, hint) {
  process.stderr.write(`[${hook}] ${what}\n${hint}\n`);
  process.exit(2);
}

// 셸 명령을 &&, ||, ;, |, &, 줄바꿈 기준으로 나눈다. 파이프 뒤 명령도 따로 검사하기 위해서다.
export function splitCommand(command) {
  return command
    .split(/&&|\|\||[;|&\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// 한 구간을 단어로 나눈다. 따옴표는 벗긴다. (완전한 셸 파서는 아니고, 흔한 경우만 다룬다)
export function words(segment) {
  return (segment.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((w) => w.replace(/^["']|["']$/g, ""));
}

// `git -C dir push ...` 같은 앞쪽 옵션을 건너뛰고 [서브커맨드, 나머지 인자]를 돌려준다.
export function gitCommand(tokens) {
  const at = tokens.indexOf("git");
  if (at === -1) return null;
  const rest = tokens.slice(at + 1);
  for (let i = 0; i < rest.length; i++) {
    const t = rest[i];
    if (["-C", "-c", "--git-dir", "--work-tree"].includes(t)) {
      i++;
      continue;
    }
    if (t.startsWith("-")) continue;
    return { sub: t, args: rest.slice(i + 1) };
  }
  return null;
}
