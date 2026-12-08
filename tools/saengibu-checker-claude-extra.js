/* ── claude.ai판: alert·confirm은 이 화면에서 막혀 있어서 알림으로 대신 ── */
window.alert=function(m){toast(String(m||"").split("\n")[0]);};
window.confirm=function(){return true;};

/* ── 구글 드라이브 동기화 시트에서 생기부어플 데이터 읽기 ── */
var DRIVE="Google Drive",SYNC_ID="1behygojw-0XofB9UYD6HwvBW-Ncgn9Su2InaPikmCPA",SYNC_TAB="동기화데이터";
var EXPORTS=[["application/x-vnd.oasis.opendocument.spreadsheet","ODS"],["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","XLSX"]];
function findB64(v){
  var best="";(function walk(x){if(typeof x==="string"){if(x.length>best.length)best=x;}else if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==="object")Object.keys(x).forEach(function(k){walk(x[k]);});})(v);
  best=best.replace(/^data:[^,]*,/,"").replace(/\s+/g,"");
  return /^[A-Za-z0-9+/=_-]{100,}$/.test(best)?best.replace(/-/g,"+").replace(/_/g,"/"):"";
}
function b64bytes(b){var bin=atob(b),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
function status(msg){var L=document.getElementById("linked");if(L)L.innerHTML='<div class="linked no">⏳ '+esc(msg)+'</div>';}
function errText(e){return (e&&(e.code||e.message))?String(e.code||"")+(e.message?" · "+String(e.message).slice(0,160):""):String(e);}
async function loadSync(){
  var mcp=null;try{mcp=await window.claude.use("mcp");}catch(e){}
  if(!mcp)throw new Error("이 화면에서는 구글 드라이브를 쓸 수 없어요. claude.ai에서 열어 주세요.");
  // 동기화 시트 찾기 (제목으로, 못 찾으면 알고 있는 시트)
  var id=SYNC_ID,title="";
  status("구글 드라이브에서 생기부어플 동기화 시트를 찾는 중…");
  try{
    var r=await mcp.callTool(DRIVE,"search_files",{query:"mimeType = 'application/vnd.google-apps.spreadsheet' and title contains 'saengibu-sync'",excludeContentSnippets:true,pageSize:5});
    var files=(r&&r.payload&&r.payload.files)||[];
    files.sort(function(a,b){return String(b.modifiedTime||"").localeCompare(String(a.modifiedTime||""));});
    if(files[0]&&files[0].id){id=files[0].id;title=files[0].title||"";SYNC.modified=files[0].modifiedTime||"";}
  }catch(e){if(e&&(e.code==="server_not_connected"||e.code==="needs_reauth"||e.code==="not_in_manifest"||e.code==="blocked_by_policy"))throw e;}
  // 시트 내려받기 → 동기화데이터 탭의 A열 이어 붙이기
  var lastErr=null;
  for(var i=0;i<EXPORTS.length;i++){
    try{
      status("동기화 시트 내려받는 중… ("+EXPORTS[i][1]+")");
      var d=await mcp.callTool(DRIVE,"download_file_content",{fileId:id,exportMimeType:EXPORTS[i][0]});
      var b64=findB64(d&&d.payload)||findB64(d&&d.content);
      if(!b64)throw new Error("내려받은 내용에서 파일을 찾지 못했어요");
      var wb=XLSX.read(b64bytes(b64),{type:"array"});
      var ws=wb.Sheets[SYNC_TAB];if(!ws)throw new Error("'"+SYNC_TAB+"' 탭이 없어요 (탭: "+wb.SheetNames.join(", ")+")");
      var rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:""}),txt="";
      rows.forEach(function(r){var v=String(r[0]==null?"":r[0]);if(v.charAt(0)==="|")v=v.slice(1);txt+=v;});
      var o=JSON.parse(txt);
      if(!o||!o.keys)throw new Error("동기화 데이터 형식이 달라요");
      SYNC.via=EXPORTS[i][1];SYNC.title=title;SYNC.chars=txt.length;
      return o.keys;
    }catch(e){lastErr=e;if(e&&(e.code==="server_not_connected"||e.code==="needs_reauth"||e.code==="not_in_manifest"||e.code==="blocked_by_policy"||e.code==="approval_required"))break;}
  }
  throw lastErr||new Error("불러오지 못했어요");
}

/* ── 아듬샘 계정 저장 (claude.ai 저장소, 본인만 볼 수 있는 칸) ──
   고친 글·Claude 수정안·반영 내용을 결과(srcId)마다 문서 하나로 자동 저장. 꺼도 남고 다른 PC에서도 이어서 작업 */
var CLOUD={db:null,uid:"",dirty:{},timer:null,state:"",at:0};
function cloudDocId(id){return "w_"+String(id).replace(/[^0-9A-Za-z가-힣_-]/g,"_").slice(0,120);}
function cloudBadge(){var el=document.getElementById("cloudBadge");
  if(!el){var v=document.querySelector(".ver");if(!v)return;el=document.createElement("span");el.id="cloudBadge";el.style.cssText="font-size:11px;color:#8a83a3;margin-left:6px";v.parentNode.insertBefore(el,v.nextSibling);}
  var t=CLOUD.at?new Date(CLOUD.at):null,hm=t?String(t.getHours()).padStart(2,"0")+":"+String(t.getMinutes()).padStart(2,"0"):"";
  el.textContent=CLOUD.state==="saving"?"☁️ 저장 중…":CLOUD.state==="saved"?"☁️ 자동 저장됨 "+hm:CLOUD.state==="off"?"⚠️ 계정 저장 안 됨 (이 브라우저에만 저장)":CLOUD.state==="err"?"⚠️ 계정 저장 실패 · 다시 시도해요":"";}
async function cloudInit(){
  if(CLOUD.db)return true;
  try{var db=await window.claude.use("db"),us=await window.claude.use("user");
    if(!db||!us){CLOUD.state="off";cloudBadge();return false;}
    CLOUD.uid=await us.id();CLOUD.db=db;return true;}
  catch(e){CLOUD.state="off";cloudBadge();return false;}
}
function cloudCol(){return CLOUD.db.collection("data/users/"+CLOUD.uid);}
async function cloudLoad(){
  if(!(await cloudInit()))return;
  var done=false,to=new Promise(function(r){setTimeout(function(){r(null);},10000);});
  try{var snap=await Promise.race([cloudCol().get(),to]);if(!snap){toast("계정 저장소 응답이 늦어요. 이 브라우저 저장본으로 열었어요");return;}
    W.t=W.t||{};
    (snap.docs||[]).forEach(function(d){var o=d.data()||{};
      if(d.id==="meta"){if(o.last&&!W.last)W.last=o.last;return;}
      if(d.id.indexOf("tpl_")===0){if(o.key&&o.b64&&(!MYTPL[o.key]||(o.savedAt||0)>(MYTPL[o.key].savedAt||0)))MYTPL[o.key]={name:o.name,key:o.key,savedAt:o.savedAt,b64:o.b64};return;}
      var id=o.srcId;if(!id)return;
      if(!W.t[id]||(o.t||0)>W.t[id]){ // 계정 쪽이 더 최신이면 가져오기
        if(o.work)W.work[id]=o.work;else delete W.work[id];
        if(o.ai)W.ai[id]=o.ai;else delete W.ai[id];
        if(o.snap)W.snap[id]=o.snap;else delete W.snap[id];
        W.t[id]=o.t||0;}
      else if(W.t[id]>(o.t||0))CLOUD.dirty[id]=1;});   // 이 브라우저가 더 최신이면 올리기
    saveWLocal();myTplSaveLocal();CLOUD.state=CLOUD.state||"saved";CLOUD.at=CLOUD.at||Date.now();cloudBadge();
    if(Object.keys(CLOUD.dirty).length)cloudFlush();
  }catch(e){CLOUD.state="err";cloudBadge();}
}
async function cloudFlush(){
  CLOUD.timer=null;if(!(await cloudInit()))return;
  var ids=Object.keys(CLOUD.dirty);if(!ids.length)return;CLOUD.dirty={};
  CLOUD.state="saving";cloudBadge();
  try{
    for(var i=0;i<ids.length;i++){var id=ids[i];
      await cloudCol().doc(cloudDocId(id)).set({srcId:id,t:(W.t&&W.t[id])||Date.now(),work:W.work[id]||null,ai:W.ai[id]||null,snap:W.snap[id]||null});}
    if(W.last)await cloudCol().doc("meta").set({last:W.last});
    CLOUD.state="saved";CLOUD.at=Date.now();cloudBadge();
  }catch(e){ids.forEach(function(id){CLOUD.dirty[id]=1;});CLOUD.state="err";cloudBadge();
    if(!CLOUD.timer)CLOUD.timer=setTimeout(cloudFlush,15000);}
}
function saveW(){
  var id=S&&S.srcId;W.t=W.t||{};
  if(id){W.t[id]=Date.now();CLOUD.dirty[id]=1;}
  saveWLocal();
  if(CLOUD.timer)clearTimeout(CLOUD.timer);CLOUD.timer=setTimeout(cloudFlush,1500);
}
/* 점검기가 기억하는 나이스 양식도 계정에 (양식 하나 = 문서 하나) */
function myTplSave(key){
  myTplSaveLocal();
  (async function(){if(!(await cloudInit()))return;var ref=cloudCol().doc("tpl_"+cloudDocId(key).slice(2));
    try{var t=MYTPL[key];if(t)await ref.set({key:key,name:t.name,savedAt:t.savedAt,b64:t.b64});else await ref.delete();CLOUD.state="saved";CLOUD.at=Date.now();cloudBadge();}
    catch(e){CLOUD.state="err";cloudBadge();toast("⚠️ 양식을 계정에 기억하지 못했어요 (이 브라우저에는 기억됨)");}})();
}
/* 동기화본이 오래됐으면 알려 주기 */
function staleNote(){
  if(!SYNC.modified)return "";var m=(Date.now()-new Date(SYNC.modified).getTime())/60000;if(!(m>=60))return "";
  var ago=m<1440?Math.floor(m/60)+"시간":Math.floor(m/1440)+"일";
  return '<div class="linked no" style="margin-top:6px">🕐 '+ago+' 전 동기화본이에요. 생기부어플에서 그 뒤에 고쳤다면, 생기부어플에서 ☁️ 동기화를 누른 다음 🔄 시트에서 다시 불러오기를 눌러 주세요.</div>';
}
/* ↩️ 생기부어플로 보내기: 고친 글을 코드로 복사 → 깃허브판 점검기에서 받기 → 넘기기 */
var GH_CHECKER="https://fond0316.github.io/adeum-survey/Cheon-R-saengibu-checker.html";
function openHand(){
  if(!S.srcId){toast("먼저 결과를 불러와 주세요");return;}
  if(S.kind==="f"){openModal("↩️ 생기부어플로 보내기",'<div class="warnbox">올린 엑셀은 생기부어플로 보낼 수 없어요. 📥 엑셀이나 🏫 나이스 양식으로 받아 주세요.</div>','<button class="btn" onclick="closeModal()">닫기</button>');return;}
  var h=handCode();
  if(!h.n){openModal("↩️ 생기부어플로 보내기",'<div class="okbox">점검기에서 고친 글이 없어요. 먼저 수정안을 반영하거나 직접 고쳐 주세요.</div>','<button class="btn" onclick="closeModal()">닫기</button>');return;}
  openModal("↩️ 생기부어플로 보내기",
    '<ol class="steps"><li><b>📋 코드 복사</b>를 눌러요 (고친 학생 '+h.n+'명 · 이름 없이 번호만)</li><li><b>깃허브판 열기</b> → 생기부어플과 <b>같은 브라우저</b>에서 열려요</li><li>깃허브판 <b>📋 클로드판에서 받기</b>에 붙여넣기 → <b>↩️ 생기부어플로 넘기기</b></li></ol>'
    +'<textarea id="handTxt" class="paste" readonly style="width:100%;height:70px;min-height:0;font-size:11px">'+esc(h.code)+'</textarea>'
    +'<div style="font-size:12px;color:#6b7280">복사 버튼이 안 되면 위 칸을 눌러 전체 선택(Ctrl+A) → 복사(Ctrl+C) 해 주세요.</div>',
    '<button class="btn gray" onclick="closeModal()">닫기</button><button class="btn main" onclick="copyHand()">📋 코드 복사</button><a class="btn" href="'+GH_CHECKER+'" target="_blank" rel="noopener">🔗 깃허브판 열기</a>');
}
async function copyHand(){
  var t=document.getElementById("handTxt");if(!t)return;
  try{await navigator.clipboard.writeText(t.value);toast("📋 복사했어요. 깃허브판에서 붙여넣어 주세요");}
  catch(e){t.focus();t.select();try{if(document.execCommand("copy")){toast("📋 복사했어요");return;}}catch(e2){}toast("복사가 막혀 있어요. 칸을 눌러 Ctrl+C로 복사해 주세요");}
}
window.addEventListener("pagehide",function(){if(Object.keys(CLOUD.dirty).length)cloudFlush();});
async function init(isReload){
  status("불러오는 중…");
  status("계정에 저장해 둔 작업을 불러오는 중…");await cloudLoad();
  try{APP=await loadSync();SYNC.msg="";var m=SYNC.modified?new Date(SYNC.modified):null;SYNC.at=m?(m.getMonth()+1)+"/"+m.getDate()+" "+String(m.getHours()).padStart(2,"0")+":"+String(m.getMinutes()).padStart(2,"0")+" 동기화본":"";}
  catch(e){
    APP={};var c=e&&e.code;
    SYNC.msg=c==="server_not_connected"?"구글 드라이브가 연결돼 있지 않아요. claude.ai 설정 → 커넥터에서 Google Drive를 연결해 주세요.":
      c==="needs_reauth"?"구글 드라이브 로그인이 만료됐어요. claude.ai 설정 → 커넥터에서 다시 연결해 주세요.":
      (c==="not_in_manifest"||c==="approval_required")?"구글 드라이브 사용을 허용해야 불러올 수 있어요. 🔄 시트에서 다시 불러오기를 누르고 허용해 주세요.":
      c==="response_too_large"?"동기화 시트가 너무 커서 한 번에 못 받았어요. ("+errText(e)+")":
      "동기화 시트를 읽지 못했어요: "+errText(e);
  }
  scanSources();
  var id=(S.srcId&&srcById(S.srcId))?S.srcId:((W.last&&srcById(W.last))?W.last:null);
  if(!id){var k=["c","d","g"].filter(function(k){return S.sources[k].length;})[0];if(k)id=S.sources[k][0].id;}
  if(id)loadSource(id);else{S.kind="";S.srcId="";S.students=[];renderAll();document.getElementById("detail").innerHTML='<div class="empty-box">생기부어플에서 ☁️ 기기 동기화로 올린 결과가 여기에 나타나요.</div>';}
  if(isReload&&!SYNC.msg)toast("🔄 시트에서 다시 불러왔어요");
}

/* ── Claude 점검 (구독으로, 버튼 한 번) ── */
var BATCH=5,running=false;
function runClaude(){
  if(running)return;
  if(!S.srcId){toast("먼저 결과를 불러와 주세요");return;}
  var bad=S.students.filter(function(s){return hasText(s.cur)&&s.iss.length;}).length,all=S.students.filter(function(s){return hasText(s.cur);}).length;
  openModal("🤖 Claude 점검",
    '<div>Claude가 학생 글을 문장 단위로 보고 셀프·소감 과다·반복·어색한 문장의 수정안을 만들어요. <b>이름은 빼고 번호만</b> 보내요.</div>'
    +'<div class="okbox">걸린 학생 '+bad+'명만 하면 빨라요. 반 전체('+all+'명)를 하면 규칙이 못 잡는 어색한 문장까지 봐 줘요. '+BATCH+'명씩 나눠서 점검해요.</div>',
    '<button class="btn" onclick="claudeGo(false)">반 전체 '+all+'명</button><button class="btn main" onclick="claudeGo(true)"'+(bad?"":" disabled")+'>걸린 학생 '+bad+'명</button>');
}
async function claudeGo(onlyBad){
  var sample=null;try{sample=await window.claude.use("sample");}catch(e){}
  if(!sample){openModal("Claude 점검을 쓸 수 없어요",'<div class="warnbox">이 화면에서는 Claude를 부를 수 없어요. claude.ai에서 열어 주세요.</div>','<button class="btn" onclick="closeModal()">닫기</button>');return;}
  var list=S.students.filter(function(s){return hasText(s.cur)&&(!onlyBad||s.iss.length);});
  if(!list.length){closeModal();toast("점검할 학생이 없어요");return;}
  running=true;var arr=[],snap={},fail=[],n=Math.ceil(list.length/BATCH);
  for(var b=0;b<n;b++){
    var part=list.slice(b*BATCH,(b+1)*BATCH);
    openModal("🤖 Claude 점검 중… ("+(b+1)+"/"+n+")",'<div>'+part.map(function(s){return s.no+"번";}).join(", ")+' 점검 중이에요. 창을 닫지 말아 주세요.</div><div style="margin-top:8px;height:8px;background:#efebf9;border-radius:9px"><div style="height:8px;width:'+Math.round(b/n*100)+'%;background:#9B8EC4;border-radius:9px"></div></div>',"");
    var r=buildPrompt(part);Object.assign(snap,r.snap);
    try{var res=await sample(r.p,{modelTier:"default"});var got=parseAiJson(res&&res.text);if(!got.length&&!/"결과"\s*:\s*\[\s*\]/.test(res&&res.text||""))fail.push(part);arr=arr.concat(got);}
    catch(e){
      if(e&&(e.code==="not_granted"||e.code==="rate_limited")){running=false;openModal("Claude 점검을 멈췄어요",'<div class="warnbox">'+(e.code==="rate_limited"?"Claude 사용량 한도에 걸렸어요. 잠시 뒤 다시 해 주세요.":"Claude 사용을 허용하지 않았어요.")+'</div>'+(arr.length?'<div>여기까지 받은 수정안은 불러올게요.</div>':''),'<button class="btn" onclick="closeModal()">닫기</button>');if(arr.length){W.snap[S.srcId]=snap;ingest(arr,true);}return;}
      fail.push(part);}
  }
  running=false;W.snap[S.srcId]=snap;saveW();
  var failNo=[].concat.apply([],fail).map(function(s){return s.no+"번";});
  ingest(arr,false,failNo);
}
function ingest(arr,silent,failNo){
  var snap=W.snap[S.srcId]||{},items={},cnt=0,miss=0,seq=0;
  arr.forEach(function(r){var no=parseInt(r["번호"],10),st=S.students.filter(function(s){return s.no===no;})[0];if(!st)return;
    var ss=snap[no]||splitSents(norm(st.cur)),curFlat=norm(st.cur);
    (r["고침"]||[]).forEach(function(f){var n=parseInt(f["문장"],10),from=ss[n-1];if(!from)return;
      var to=String(f["수정"]==null?"":f["수정"]).replace(/\*\*/g,"").trim();if(to===from)return;
      var missing=curFlat.indexOf(from)<0;if(missing)miss++;
      var alts=(Array.isArray(f["다른안"])?f["다른안"]:[]).map(function(v){return String(v==null?"":v).replace(/\*\*/g,"").trim();}).filter(function(v,i,a){return v&&v!==from&&v!==to&&a.indexOf(v)===i;}).slice(0,2);
      (items[no]=items[no]||[]).push({k:"k"+(seq++),n:n,type:f["종류"]||"",from:from,to:to,alts:alts,missing:missing});cnt++;});});
  var failMsg=failNo&&failNo.length?'<div class="warnbox">'+failNo.join(", ")+'은 Claude 답을 읽지 못했어요. 다시 점검하면 돼요.</div>':'';
  if(!cnt){if(!silent)openModal("🤖 Claude 점검 끝",'<div class="okbox">Claude가 고칠 문장이 없다고 했어요 👍</div>'+failMsg,'<button class="btn main" onclick="closeModal()">확인</button>');return;}
  W.ai[S.srcId]={at:Date.now(),items:items};saveW();
  S.filter="ai";var first=S.students.findIndex(function(s){return items[s.no];});if(first>=0)S.sel=first;
  renderAll();if(silent)return;
  openModal("💡 수정안 "+cnt+"개가 도착했어요",'<div>'+Object.keys(items).length+'명의 수정안이 왼쪽 목록에 💡로 표시돼요. 학생마다 보고 체크한 것만 반영하거나, 한 번에 반영할 수 있어요.</div>'+failMsg+(miss?'<div class="warnbox">'+miss+'개는 원래 문장을 못 찾아서 반영되지 않아요.</div>':''),
    '<button class="btn gray" onclick="closeModal()">하나씩 볼게요</button><button class="btn main" onclick="applyAi(true);closeModal()">모두 한 번에 반영</button>');
}
