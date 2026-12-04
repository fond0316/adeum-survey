#!/usr/bin/env node
/* Cheon_R 런처 — Claude 관리 앱 목록(Cheon-R-launcher-apps.json) 도구
 * 파일은 공개 저장소에 있지만 앱 항목은 모두 암호화돼 있어요. 런처 비번을 아는 사람만 열 수 있어요.
 * Claude는 비번 없이 공개키(pub)로 잠가서 '덧붙이기'만 해요. (내용을 다시 읽지는 못해요)
 * 같은 링크로 다시 add 하면 마지막 항목이 이겨요(수정). del 은 숨김 항목을 덧붙여요.
 *
 * 사용법 (저장소 루트에서)
 *   node tools/launcher-apps.mjs key '<런처 🔐 Claude 열쇠에서 복사한 글>'
 *   node tools/launcher-apps.mjs add '{"url":"https://fond0316.github.io/adeum-survey/…html","name":"앱 이름","icon":"📝","type":"개인용","exec":"https://script.google.com/…/exec","memo":""}'
 *   이름 바꾸기: add 에 "renameFrom":"지금 시트에 있는 이름" 을 함께 넣어요 (띄어쓰기는 무시하고 비교)
 *   node tools/launcher-apps.mjs del 'https://fond0316.github.io/adeum-survey/…html'
 *   node tools/launcher-apps.mjs info
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'Cheon-R-launcher-apps.json');
const SUB = globalThis.crypto.subtle;
const b64 = u => Buffer.from(u).toString('base64');
const GAS_RE = /^https:\/\/script\.google\.com\/.+\/exec$/;

function readDoc(){
  if (!fs.existsSync(FILE)) return { about: '', v: 1, items: [] };
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}
function writeDoc(d){
  d.about = 'Cheon_R 런처 · Claude가 관리하는 앱 목록이에요. 앱 항목은 런처 비번으로만 열려요. (도구: tools/launcher-apps.mjs)';
  d.v = 1; if (!Array.isArray(d.items)) d.items = [];
  fs.writeFileSync(FILE, JSON.stringify(d, null, 2) + '\n');
}
async function seal(pubJwk, obj){
  const pub = await SUB.importKey('jwk', pubJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const raw = globalThis.crypto.getRandomValues(new Uint8Array(32)), iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const k = await SUB.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  const d = await SUB.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj)));
  const ek = await SUB.encrypt({ name: 'RSA-OAEP' }, pub, raw);
  return { k: b64(new Uint8Array(ek)), iv: b64(iv), d: b64(new Uint8Array(d)) };
}
function die(m){ console.error('❌ ' + m); process.exit(1); }

const [cmd, arg] = process.argv.slice(2);
const doc = readDoc();
if (cmd === 'key') {
  let k; try{ k = JSON.parse(arg); }catch(e){ die('열쇠 글이 JSON이 아니에요.'); }
  if (!k || k.launcherKey !== 1 || !k.pub || !k.lock || !k.lock.salt || !k.lock.iv || !k.lock.d) die('런처에서 복사한 열쇠 글이 아니에요.');
  await SUB.importKey('jwk', k.pub, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const same = doc.pub && doc.pub.n === k.pub.n;
  if (doc.pub && !same && doc.items && doc.items.length) die('열쇠가 바뀌었어요. 예전 항목을 못 열게 되니, 예전 열쇠를 다시 잠그는 방법(런처의 "예전 비번으로 열고 새 비번으로 잠그기")을 쓰세요.');
  doc.pub = k.pub; doc.lock = k.lock; writeDoc(doc);
  console.log(same ? '✅ 같은 열쇠를 새 비번으로 다시 잠갔어요.' : '✅ 열쇠를 등록했어요.');
} else if (cmd === 'add' || cmd === 'del') {
  if (!doc.pub) die('아직 열쇠가 없어요. 먼저 key 로 등록해 주세요.');
  let x;
  if (cmd === 'add') {
    try{ x = JSON.parse(arg); }catch(e){ die('add 뒤에는 JSON을 넣어 주세요.'); }
    if (!x || !/^https?:\/\/\S+$/i.test(x.url || '')) die('url 은 http(s):// 로 시작해야 해요.');
    if (!x.name) die('name 이 필요해요.');
    if (x.exec && !GAS_RE.test(x.exec)) die('exec 는 https://script.google.com/…/exec 형태여야 해요.');
    x = { url: x.url, name: x.name, icon: x.icon || '📱', type: x.type === '배포용' ? '배포용' : '개인용', exec: x.exec || '', memo: x.memo || '', renameFrom: x.renameFrom || '' };   // renameFrom: 시트 앱 이름이 이 이름일 때만 name 으로 바꿔요 (런처가 한 번 시트에 저장)
  } else {
    if (!/^https?:\/\/\S+$/i.test(arg || '')) die('del 뒤에는 앱 링크를 넣어 주세요.');
    x = { url: arg, del: true };
  }
  x.at = new Date().toISOString();
  doc.items.push(await seal(doc.pub, x)); writeDoc(doc);
  console.log('✅ ' + (cmd === 'add' ? '추가(또는 수정)' : '숨김') + ' 항목을 덧붙였어요. 전체 ' + doc.items.length + '개');
} else if (cmd === 'info') {
  console.log('열쇠: ' + (doc.pub ? '있음' : '없음') + ' · 항목: ' + (doc.items || []).length + '개 (내용은 런처 비번으로만 열려요)');
} else {
  die('사용법: key | add | del | info  (파일 맨 위 설명 참고)');
}
