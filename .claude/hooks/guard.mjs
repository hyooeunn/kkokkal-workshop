// guard (PreToolUse): 실행하면 되돌릴 수 없는 일을 실행 전에 막는다.
//
// 기준은 "실행한 뒤에 되돌릴 방법이 남는가" 하나다.
//   막는다    작업 폴더·홈 통째 삭제, 커밋 안 한 변경 버리기, 원격 기록 덮어쓰기·삭제,
//            비밀값을 파일·명령에 적기, 비밀 파일 커밋, 잠금 파일 손으로 고치기
//   통과한다  node_modules·dist 삭제(다시 만들면 됨), git reset --soft, git push --force-with-lease
// 위험해 보인다는 이유만으로 넓게 막지 않는다. 막히면 사용자가 직접 실행하면 된다.
//
// 이 훅은 실수를 줄이는 안전망이지 완전한 보안 장치가 아니다. 명령을 다르게 쓰면(스크립트 안에서 실행 등)
// 빠져나갈 수 있으니, 비밀값은 .gitignore 와 리뷰로도 함께 지킨다.

import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { block, gitCommand, readHookInput, splitCommand, words } from "./lib.mjs";

const HOOK = "guard";
const input = await readHookInput();
if (!input) process.exit(0);

const tool = input.tool_name;
const ti = input.tool_input ?? {};

// ── 1. 비밀값 ────────────────────────────────────────────────

const SECRETS = [
  ["AWS 액세스 키", /AKIA[0-9A-Z]{16}/],
  ["GitHub 토큰", /gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,}/],
  ["API 키(sk- 형식)", /(^|[^A-Za-z0-9_])sk-(ant-|proj-)?[A-Za-z0-9_-]{20,}/],
  ["Google API 키", /AIza[0-9A-Za-z_-]{35}/],
  ["Discord 봇 토큰", /[MN][A-Za-z\d]{23,25}\.[\w-]{6}\.[\w-]{27,}/],
  ["개인 키", /-----BEGIN ([A-Z]+ )?PRIVATE KEY-----/],
];

const texts = [];
if (tool === "Write") texts.push(ti.content);
if (tool === "Edit") texts.push(ti.new_string);
if (tool === "MultiEdit") for (const e of ti.edits ?? []) texts.push(e.new_string);
if (tool === "Bash") texts.push(ti.command);

for (const text of texts) {
  if (typeof text !== "string") continue;
  for (const [label, re] of SECRETS) {
    if (re.test(text)) {
      // 비밀값 자체는 출력하지 않는다.
      block(HOOK, `차단: ${label}로 보이는 문자열`, "비밀값은 코드나 명령에 적지 말고 .env(커밋 안 함)나 배포 환경 변수에 둔다.");
    }
  }
}

// ── 2. 잠금 파일 ──────────────────────────────────────────────

if (["Write", "Edit", "MultiEdit"].includes(tool)) {
  const name = basename(ti.file_path ?? "");
  if (["pnpm-lock.yaml", "package-lock.json", "yarn.lock"].includes(name)) {
    block(HOOK, `차단: ${name} 직접 수정`, "잠금 파일은 pnpm add / pnpm install 로만 바꾼다.");
  }
  process.exit(0);
}

if (tool !== "Bash" || typeof ti.command !== "string") process.exit(0);

// ── 3. 셸 명령 ────────────────────────────────────────────────

const command = ti.command;

if (/(curl|wget)[^|]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/.test(command)) {
  block(HOOK, "차단: 내려받은 스크립트를 바로 셸에 넘김", "먼저 파일로 받아 내용을 확인한 뒤 실행한다.");
}

const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
const shellDir = resolve(input.cwd || projectDir);
const home = homedir();

// 지우면 안 되는 곳: 루트, 홈, 프로젝트 폴더와 그 상위, 프로젝트의 핵심 폴더, 최상위 시스템 폴더.
// 대상은 절대 경로로 바꿔서 비교한다. 그래야 "./apps", "/home/me/kkokkal-workshop" 같은 다른 표기로 빠져나가지 못한다.
const PROTECTED_IN_PROJECT = ["apps", "packages", ".git", ".claude", "docs"].map((d) => join(projectDir, d));

function rmTarget(word) {
  let w = word.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, home);
  w = w.replace(/\/?\*$/, "") || "."; // "dir/*" 는 dir 안을 통째로 지우는 것과 같다
  return resolve(shellDir, w);
}

function isProtected(path) {
  if (path === "/" || path === home || path === projectDir) return true;
  if (projectDir.startsWith(path + sep) || home.startsWith(path + sep)) return true; // 상위 폴더
  if (PROTECTED_IN_PROJECT.includes(path)) return true;
  return dirname(path) === "/"; // /usr, /etc 같은 최상위 폴더
}

function rmWipes(t) {
  const at = t.indexOf("rm");
  if (at === -1) return false;
  let recursive = false;
  let force = false;
  let wipes = false;
  for (const w of t.slice(at + 1)) {
    if (w === "--recursive") recursive = true;
    else if (w === "--force") force = true;
    else if (/^-[a-zA-Z]+$/.test(w)) {
      if (/[rR]/.test(w)) recursive = true;
      if (/f/.test(w)) force = true;
    } else if (!w.startsWith("-") && isProtected(rmTarget(w))) {
      wipes = true;
    }
  }
  return recursive && force && wipes;
}

function isSecretFile(path) {
  const name = basename(path);
  if ([".env.example", ".env.sample", ".env.template"].includes(name)) return false;
  return /^\.env(\..+)?$/.test(name) || /\.(pem|key|p12|pfx|jks|keystore)$/.test(name) || ["id_rsa", "id_ed25519", "credentials.json"].includes(name);
}

// git add 가 실제로 담을 파일 목록을 git 에게 직접 물어본다 (--dry-run).
// 디렉터리 add, -f 로 무시 파일 강제 추가, -A 를 모두 git 이 해석한 그대로 본다.
// 물어보지 못하면 null 을 돌려주고, 그때는 보수적으로 추적 안 하는 파일 전체를 검사한다.
function filesGitWouldAdd(tokens) {
  const at = tokens.indexOf("git");
  const argv = tokens.slice(at + 1);
  const addAt = argv.indexOf("add");
  argv.splice(addAt + 1, 0, "--dry-run");
  try {
    const out = execFileSync("git", argv, { cwd: shellDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return out
      .split("\n")
      .map((l) => l.match(/^add '(.+)'$/)?.[1])
      .filter(Boolean);
  } catch {
    return null;
  }
}

function untrackedFiles(includeIgnored) {
  const argv = ["ls-files", "--others", ...(includeIgnored ? [] : ["--exclude-standard"])];
  try {
    return execFileSync("git", argv, { cwd: shellDir, encoding: "utf8" }).split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

for (const segment of splitCommand(command)) {
  const t = words(segment);

  if (t[0] === "sudo" && t[1] === "rm") {
    block(HOOK, "차단: sudo rm", "관리자 권한 삭제는 직접 실행한다.");
  }
  if (rmWipes(t)) {
    block(HOOK, "차단: rm -rf 로 루트·홈·작업 폴더 통째 삭제", "지울 대상을 정확히 적는다. (node_modules, dist 같은 건 막지 않는다)");
  }

  const git = gitCommand(t);
  if (!git) continue;
  const { sub, args } = git;

  if (sub === "push") {
    const forced = args.some((a) => a === "--force" || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(a) || /^\+/.test(a));
    if (forced) block(HOOK, "차단: git push --force", "다른 사람 커밋을 덮을 수 있다. --force-with-lease 를 쓰거나 직접 실행한다.");
    if (args.some((a) => a === "--delete" || a === "-d" || /^:./.test(a))) {
      block(HOOK, "차단: 원격 브랜치·태그 삭제", "원격 삭제는 직접 실행한다.");
    }
  }
  if (sub === "reset" && args.includes("--hard")) {
    block(HOOK, "차단: git reset --hard", "커밋 안 한 변경이 사라진다. git stash 로 치워 두거나 직접 실행한다.");
  }
  if (sub === "clean") {
    const force = args.some((a) => a === "--force" || /^-[a-zA-Z]*f/.test(a));
    const dry = args.some((a) => a === "--dry-run" || /^-[a-zA-Z]*n/.test(a));
    if (force && !dry) block(HOOK, "차단: git clean -f", "추적 안 하는 파일이 지워진다. -n 으로 목록부터 본다.");
  }
  const wholeTree = args.includes(".") || args.includes(":/");
  if (sub === "checkout" && wholeTree) {
    block(HOOK, "차단: git checkout . (작업 중인 변경 전부 버리기)", "버릴 파일을 하나씩 지정하거나 git stash 를 쓴다.");
  }
  if (sub === "restore" && wholeTree) {
    // --staged 만 있으면 스테이징만 풀고 작업 내용은 남는다. --worktree(-W)가 같이 있으면 작업 내용도 버린다.
    const staged = args.some((a) => a === "--staged" || /^-[a-zA-Z]*S/.test(a));
    const worktree = args.some((a) => a === "--worktree" || /^-[a-zA-Z]*W/.test(a));
    if (!staged || worktree) block(HOOK, "차단: git restore . (작업 중인 변경 전부 버리기)", "버릴 파일을 하나씩 지정하거나 git stash 를 쓴다.");
  }
  if (sub === "add") {
    for (const a of args) {
      if (!a.startsWith("-") && isSecretFile(a)) block(HOOK, `차단: 비밀 파일 git add (${a})`, ".gitignore 에 추가한다.");
    }
    const forced = args.some((a) => a === "--force" || /^-[a-zA-Z]*f/.test(a));
    const selected = filesGitWouldAdd(t) ?? untrackedFiles(forced);
    const secret = selected.find(isSecretFile);
    if (secret) block(HOOK, `차단: 담으려는 파일 중에 비밀 파일이 있음 (${secret})`, "이 파일을 .gitignore 에 넣고, -f 없이 다시 담는다.");
  }
}

if (/(^|\s)gh\s+(repo|release)\s+delete(\s|$)/.test(command) || /(^|\s)gh\s+api\s.*(-X|--method)[\s=]*DELETE/i.test(command)) {
  block(HOOK, "차단: GitHub 리소스 삭제", "되돌릴 수 없다. 직접 실행한다.");
}

process.exit(0);
