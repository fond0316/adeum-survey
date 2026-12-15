// 자동 문법 검사 훅 (PostToolUse · Edit/Write/MultiEdit)
// .html · .gs · .js 파일을 고친 직후 JS 문법을 검사한다. 고치기만 하고 실행은 하지 않는다.
// 오류가 있으면 exit 2 + 위치를 stderr로 → Claude가 바로 보고 고친다. 통과하면 조용히 끝.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let file = '';
  try { file = JSON.parse(input)?.tool_input?.file_path || ''; } catch { process.exit(0); }
  if (!/\.(html?|gs|js|cjs)$/i.test(file)) process.exit(0);

  let src = '';
  try { src = readFileSync(file, 'utf8'); } catch { process.exit(0); }

  const errors = [];
  const check = (code, lineOffset, label) => {
    try { new vm.Script(code, { filename: label, lineOffset }); }
    catch (e) {
      const m = /:(\d+)\s*$/m.exec(String(e.stack).split('\n')[0]);
      errors.push(`${label}${m ? ' ' + m[1] + '줄' : ''}: ${e.message}`);
    }
  };
  const lineOf = (idx) => src.slice(0, idx).split('\n').length - 1;

  if (/\.html?$/i.test(file)) {
    // HTML 주석(<!-- -->) 속 예시 코드는 빼고, 줄 번호는 그대로 두기
    src = src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
    // 실행되는 일반 <script>만 검사 (src 있는 것·module·JSON·템플릿은 건너뜀)
    const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let m, n = 0;
    while ((m = re.exec(src))) {
      const attrs = m[1];
      if (/\bsrc\s*=/i.test(attrs)) continue;
      const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [])[1] || '';
      if (type && !/^(text|application)\/(javascript|ecmascript)$/i.test(type)) continue;
      n++;
      const start = m.index + m[0].indexOf('>') + 1;
      check(m[2], lineOf(start), `<script> #${n}`);
    }
  } else {
    check(src, 0, file.split(/[\\/]/).pop());
  }

  if (!errors.length) process.exit(0);
  process.stderr.write(`⚠️ 문법 오류 (${file.split(/[\\/]/).pop()}):\n- ${errors.join('\n- ')}\n방금 고친 곳을 확인해서 바로 고쳐 주세요.\n`);
  process.exit(2);
});
