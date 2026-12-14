// 비밀 파일 차단 훅 (PreToolUse · Bash)
// git commit / git push 직전에 올라갈 내용을 훑어서 비밀(로그인 파일, API 키)이 있으면 막는다.
// 막히면 exit 2 + 이유를 stderr로 → Claude가 이유를 보고 아듬샘께 알린다.
import { execSync } from 'node:child_process';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let cmd = '';
  try { cmd = JSON.parse(input)?.tool_input?.command || ''; } catch { process.exit(0); }
  const isCommit = /\bgit\b[^|;&]*\bcommit\b/.test(cmd);
  const isPush = /\bgit\b[^|;&]*\bpush\b/.test(cmd);
  if (!isCommit && !isPush) process.exit(0);

  const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const run = (c) => { try { return execSync(c, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };

  let names = '', diff = '';
  if (isCommit) {
    const all = /\s(-a|--all|-am)\b/.test(cmd);
    names = run(all ? 'git diff HEAD --name-only' : 'git diff --cached --name-only');
    diff = run(all ? 'git diff HEAD' : 'git diff --cached');
  } else {
    names = run('git diff --name-only @{u}..HEAD');
    diff = run('git log -p @{u}..HEAD');
  }
  const added = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).join('\n');

  const badFile = /(^|\/)(\.clasprc\.json|\.env(\..*)?|.*\.pem|.*\.key|credentials\.json|token\.json)$/m;
  const badText = [
    [/sk-ant-[A-Za-z0-9_-]{20,}/, 'Claude API 키'],
    [/\bsk-(proj-)?[A-Za-z0-9_-]{32,}/, 'OpenAI API 키'],
    [/\bxai-[A-Za-z0-9]{32,}/, 'xAI API 키'],
    [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API 키'],
    [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub 토큰'],
    [/"refresh_token"\s*:\s*"[^"]{10,}"/, '구글 로그인 토큰(refresh_token)'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, '개인 키'],
  ];

  const problems = [];
  const fileHit = names.split('\n').filter((n) => n && badFile.test(n));
  if (fileHit.length) problems.push('비밀 파일: ' + fileHit.join(', '));
  for (const [re, label] of badText) if (re.test(added)) problems.push(label + '로 보이는 글자');

  if (problems.length) {
    process.stderr.write(
      '🔒 비밀 파일 차단 훅이 막았어요: ' + problems.join(' / ') +
      '\n올리기 전에 빼고(.gitignore 또는 내용 삭제) 다시 하세요. 아듬샘께 무엇이 걸렸는지 알리세요.\n'
    );
    process.exit(2);
  }
  process.exit(0);
});
