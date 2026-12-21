# 생기부 점검기 깃허브판 → claude.ai판(아티팩트 index.html) 만들기
# 사용: python3 tools/saengibu-checker-claude-build.py [출력경로]  (기본: /tmp/saengibu-checker-claude/index.html)
import sys, os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(R,'Cheon-R-saengibu-checker.html'); EXTRA=os.path.join(R,'tools','saengibu-checker-claude-extra.js')
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/saengibu-checker-claude/index.html'
os.makedirs(os.path.dirname(OUT),exist_ok=True)
s=open(SRC).read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a)
    assert n==cnt, (a[:60],n)
    s=s.replace(a,b)
rep('<title>🔎 생기부 점검기</title>','<title>생기부 점검기 (Claude)</title>\n<meta name="claude:search" content="생기부 결과 점검 도구. 구글 드라이브의 생기부어플 동기화 시트에서 학생 글을 불러와 반복 어구, 셀프 생기부, 소감 과다 같은 문제를 표시하고 버튼 한 번으로 Claude가 수정안을 제안해요. 왼쪽 학생 목록과 오른쪽 본문으로 된 보라색 화면이에요."/>')
rep('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css','https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css')
rep('<span class="sub">API 키 없이 점검해요 · 생기부어플 결과를 자동으로 불러와요</span>','<span class="sub">claude.ai판 · 구글 드라이브 동기화 시트에서 불러와요 · Claude 구독으로 점검</span>')
rep('''    <button class="btn main" onclick="openCopy()">🤖 AI 점검 문구 복사</button>
    <button class="btn" onclick="openPaste()">📋 AI 답 붙여넣기</button>''','''    <button class="btn main" onclick="runClaude()">🤖 Claude 점검</button>''')
rep('''    <button class="btn red" onclick="openSend()">↩️ 생기부어플로 넘기기</button>\n    <button class="btn" onclick="openRecv()" title="claude.ai판 점검기에서 ↩️ 보내기로 복사한 글을 붙여넣어요">📋 클로드판에서 받기</button>\n''','''    <button class="btn red" onclick="openSend2()" title="고친 글을 생기부어플로 바로 보내요 (생기부어플에서 확인 후 받기)">↩️ 생기부어플로 보내기</button>\n''')
# data layer
rep('function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}}',
'''var APP={},SYNC={};
function lsGet(k){if(k==="adum_checker_v1"){try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}}
  try{return Object.prototype.hasOwnProperty.call(APP,k)?JSON.parse(APP[k]):null;}catch(e){return null;}}''')
rep('function keysWith(prefix){var o=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(prefix)===0)o.push(k);}return o.sort().reverse();}',
'function keysWith(prefix){return Object.keys(APP).filter(function(k){return k.indexOf(prefix)===0;}).sort().reverse();}')
rep('var W=lsGet("adum_checker_v1")||{};','var W=lsGet("adum_checker_v1")||{};W.ai=W.ai||{};')
# linked banner text
rep("✅ 생기부어플에서 불러왔어요 · ","✅ 동기화 시트에서 불러왔어요 ('+esc(SYNC.at||'')+') · ")
rep("(생기부어플에는 아직 안 넘어감)","(점검기 안에서만 · 나이스 양식으로 받을 수 있어요)")
rep('''⚠️ 생기부어플 결과를 찾지 못했어요. 생기부어플과 <b>같은 브라우저·같은 주소</b>에서 열어 주세요. (생기부어플에서 결과를 만든 뒤 🔄 다시 불러오기)''','''⚠️ '+esc(SYNC.msg||"동기화 시트에서 생기부어플 결과를 찾지 못했어요.")+' ''')
rep('function reload(){var id=S.srcId;scanSources();if(id&&srcById(id))loadSource(id);else init();toast("🔄 다시 불러왔어요");}',
    'function reload(){init(true);}')
rep('title="생기부어플에서 새로 만든 결과를 다시 불러와요">🔄 다시 불러오기','title="생기부어플에서 ☁️ 동기화로 올린 최신 결과를 다시 불러와요">🔄 시트에서 다시 불러오기')
# prompt builder accepts a list
rep('var pick=lockedSkip(S.students).filter(function(s){return hasText(s.cur)&&(!onlyBad||s.iss.length);});',
    'var pick=Array.isArray(onlyBad)?onlyBad:lockedSkip(S.students).filter(function(s){return hasText(s.cur)&&(!onlyBad||s.iss.length);});')
# saveBlob via downloads capability
rep('function saveBlob(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);}',
'''async function saveBlob(blob,name){
  var d=null;try{d=await window.claude.use("downloads");}catch(e){}
  if(!d){toast("이 화면에서는 파일 저장이 안 돼요. claude.ai에서 열어 주세요");return;}
  try{await d.save({filename:name,data:blob});toast("⬇️ 저장했어요");}
  catch(e){toast(e&&e.code==="declined"?"저장을 취소했어요":"저장하지 못했어요 ("+(e&&e.code||"오류")+")");}
}''')
rep('var src=srcById(S.srcId);XLSX.writeFile(wb,safeName("점검_"+KIND_LABEL[S.kind]+"_"+(src?src.label:""))+".xlsx");',
    'var src=srcById(S.srcId),arr=XLSX.write(wb,{bookType:"xlsx",type:"array"});saveBlob(new Blob([arr]),safeName("점검_"+KIND_LABEL[S.kind]+"_"+(src?src.label:""))+".xlsx");')
rep('saveBlob(blob,x.fileName.replace(/\\.xlsx$/i,"")+"_점검.xlsx");toast("⬇️ "+w.length+"명 채워서 내려받았어요");',
    'saveBlob(blob,x.fileName.replace(/\\.xlsx$/i,"")+"_점검.xlsx");')
rep('''window.addEventListener("storage",function(e){if(e.key&&/^(saengiboo_v5_data_|damin_v2_students_|club_v1_data_)/.test(e.key))toast("생기부어플 결과가 바뀌었어요. 🔄 다시 불러오기를 눌러 주세요");});\n''','')
# saveW → 이 브라우저 저장(saveWLocal) + 계정 저장(extra.js의 saveW)
rep('function saveW(){try{localStorage.setItem("adum_checker_v1",JSON.stringify(W));}catch(e){toast("⚠️ 저장 공간이 부족해요");}}',
    'function saveWLocal(){try{localStorage.setItem("adum_checker_v1",JSON.stringify(W));}catch(e){toast("⚠️ 저장 공간이 부족해요");}}')
# 나이스 양식 기억 → 이 브라우저(myTplSaveLocal) + 계정(extra.js의 myTplSave)
rep('function myTplSave(key){try{localStorage.setItem("adum_checker_tpl_v1"','function myTplSaveLocal(key){try{localStorage.setItem("adum_checker_tpl_v1"')
# 오래된 동기화본 경고
rep("(점검기 안에서만 · 나이스 양식으로 받을 수 있어요)':'')+'</div>'+dupMsg;}","(점검기 안에서만 · 나이스 양식으로 받을 수 있어요)':'')+'</div>'+staleNote()+dupMsg;}")
rep('function saveQuiet(){saveW();}','function saveQuiet(){saveWLocal();}')
# init replaced
old_init=s[s.index('function init(){'):s.index('init();\n</script>')]
new_init=open(EXTRA).read()
s=s.replace(old_init,new_init)
open(OUT,'w').write(s)
print(len(s))
