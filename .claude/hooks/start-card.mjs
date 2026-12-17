// SessionStart(matcher "compact") 훅: 대화가 요약된 직후에만 CLAUDE.md의 🚦 시작 카드를 다시 넣는다 (💡#16).
// 평소에는 돌지 않아 토큰을 쓰지 않는다. 카드 본문은 CLAUDE.md 한 곳에만 두고 여기서 잘라 읽는다.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
try {
  const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const md = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  const m = md.match(/<!-- 시작카드:시작[^>]*-->\n([\s\S]*?)<!-- 시작카드:끝 -->/);
  if (m) process.stdout.write('대화가 요약돼서 시작 카드를 다시 넣어요.\n' + m[1]);
} catch { /* 카드가 없어도 세션은 그대로 시작 */ }
