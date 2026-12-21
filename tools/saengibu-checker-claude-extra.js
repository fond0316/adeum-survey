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
function cloudDocId(id){return "w_"+encodeURIComponent(String(id)).replace(/%/g,"~").replace(/[!*'()]/g,"_").slice(0,190);} // 저장소 문서 이름은 영문·숫자·_-.~ 만 돼서 한글은 ~XX로 바꿈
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
/* 🔒 확정은 반 전체를 통째로 바꾸지 않고 학생 한 명씩 합쳐요: 양쪽 확정을 모두 살리고, 확정을 푼 기록(unlock)이 더 최근일 때만 뺌 */
function mergeLocks(id,cl,cu){
  var L=W.lock[id]||{},U=(W.unlock&&W.unlock[id])||{},nos={},out={},un={};cl=cl||{};cu=cu||{};
  [L,cl,U,cu].forEach(function(o){Object.keys(o).forEach(function(k){nos[k]=1;});});
  Object.keys(nos).forEach(function(no){var a=L[no],b=cl[no],pick=a&&b?((b.at||0)>(a.at||0)?b:a):(a||b),u=Math.max(U[no]||0,cu[no]||0);
    if(u)un[no]=u;if(pick&&(pick.at||0)>u)out[no]=pick;});
  return {lock:out,unlock:un};
}
function cloudCol(){return CLOUD.db.collection("data/users/"+CLOUD.uid);}
async function cloudLoad(){
  if(!(await cloudInit()))return;
  var done=false,to=new Promise(function(r){setTimeout(function(){r(null);},10000);});
  try{var snap=await Promise.race([cloudCol().get(),to]);if(!snap){toast("계정 저장소 응답이 늦어요. 이 브라우저 저장본으로 열었어요");return;}
    W.t=W.t||{};var inCloud={},tplCloud={};
    (snap.docs||[]).forEach(function(d){var o=d.data()||{};
      if(d.id==="meta"){if(o.last&&!W.last)W.last=o.last;return;}
      if(d.id.indexOf("tpl_")===0){if(o.key)tplCloud[o.key]=1;if(o.key&&o.b64&&(!MYTPL[o.key]||(o.savedAt||0)>(MYTPL[o.key].savedAt||0)))MYTPL[o.key]={name:o.name,key:o.key,savedAt:o.savedAt,b64:o.b64};return;}
      var id=o.srcId;if(!id)return;inCloud[id]=1;
      if(!W.t[id]||(o.t||0)>W.t[id]){ // 계정 쪽이 더 최신이면 가져오기
        if(o.work)W.work[id]=o.work;else delete W.work[id];
        if(o.ai)W.ai[id]=o.ai;else delete W.ai[id];
        if(o.snap)W.snap[id]=o.snap;else delete W.snap[id];
        W.sent=W.sent||{};if(o.sent)W.sent[id]=o.sent;else delete W.sent[id];
        W.t[id]=o.t||0;}
      else if(W.t[id]>(o.t||0))CLOUD.dirty[id]=1;
      // 확정은 시각과 상관없이 학생별로 합침 (다른 기기가 확정 없이 열어서 저장해도 확정이 안 풀림)
      var m=mergeLocks(id,o.lock,o.unlock);W.unlock=W.unlock||{};
      if(Object.keys(m.lock).length)W.lock[id]=m.lock;else delete W.lock[id];
      if(Object.keys(m.unlock).length)W.unlock[id]=m.unlock;else delete W.unlock[id];
      if(JSON.stringify(m.lock)!==JSON.stringify(o.lock||{})||JSON.stringify(m.unlock)!==JSON.stringify(o.unlock||{}))CLOUD.dirty[id]=1;});   // 이 브라우저가 더 최신이면 올리기
    // 이 브라우저에만 있고 계정에 없는 작업·양식은 계정에 올리기 (예전 버전은 계정 저장이 안 됐음)
    [W.work,W.lock,W.ai,W.sent||{}].forEach(function(o){Object.keys(o||{}).forEach(function(id){if(!inCloud[id]){CLOUD.dirty[id]=1;W.t[id]=W.t[id]||Date.now();}});});
    Object.keys(MYTPL).forEach(function(k){if(!tplCloud[k])myTplSave(k);});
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
      await cloudCol().doc(cloudDocId(id)).set({srcId:id,t:(W.t&&W.t[id])||Date.now(),work:W.work[id]||null,ai:W.ai[id]||null,snap:W.snap[id]||null,lock:W.lock[id]||null,unlock:(W.unlock&&W.unlock[id])||null,sent:(W.sent&&W.sent[id])||null});}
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
/* ↩️ 생기부어플로 바로 보내기 (CHK2): 고친 글을 링크(#chk=)에 실어 생기부어플을 열면, 생기부어플이 확인 후 받아요
   · 아직 안 보낸(그 뒤 고친) 학생만 기본 선택 · 생기부어플은 원래 글(base)이 그대로일 때만 바꿈 */
var SAENGIBU_URL="https://fond0316.github.io/adeum-survey/Cheon-R-saengibu-ai-2026.html";
W.sent=W.sent||{};
function pendingSets(){
  var out=[];window.__dupSkip=[];["g","d","c"].forEach(function(k){(S.sources[k]||[]).forEach(function(src){
    var work=W.work[src.id]||{},lock=W.lock[src.id]||{},sent=W.sent[src.id]||{},items=[];
    readOriginal(src).forEach(function(o){var text=null,lk=lock[o.no],w=work[o.no];
      if(lk&&typeof lk.text==="string")text=lk.text;else if(w&&w.base===o.orig)text=w.text;
      if(text==null)return;
      if(text===o.orig){if(lk&&!(o.ak&&o.ak.text===text))items.push({no:o.no,base:o.orig,text:text,isNew:true,lk:true,mark:1});return;} // 글은 같고 확정 표시만 생기부어플에 없음
      items.push({no:o.no,base:o.orig,text:text,isNew:sent[o.no]!==text,lk:!!lk});});
    if(items.length){if(src.dup&&dupWinner(src)!==src){window.__dupSkip.push(src);return;} // 같은 반이 두 칸에 있으면 기준 칸만 보냄
      out.push({src:src,items:items});}});});
  return out;
}
function openSend2(){
  var ps=pendingSets();
  var ds=window.__dupSkip||[],dn=ds.length?'<div class="warnbox">⚠️ 같은 반이 두 학기 칸에 있어서 <b>'+ds.map(function(x){return esc(x.subj+" "+x.cls+" ("+x.key.replace("saengiboo_v5_data_","")+" 칸)");}).join(", ")+'</b>은 보내기에서 뺐어요. 확정은 <b>기준 칸 하나로 합쳐서</b> 보내요. 아직 안 합쳤다면 그 반을 열어 <b>🔀 확정 합치기</b>를 한 번 눌러 주세요.</div>':'';
  if(!ps.length){openModal("↩️ 생기부어플로 보내기",dn+'<div class="okbox">생기부어플과 다른 글이 없어요. 점검기에서 고친 글은 모두 생기부어플에 들어가 있어요 👍</div>','<button class="btn" onclick="closeModal()">닫기</button>');return;}
  var kinds=["g","d","c"].filter(function(k){return ps.some(function(p){return p.src.id[0]===k;});});
  var b=dn+'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'+kinds.map(function(k){var n=ps.filter(function(p){return p.src.id[0]===k;}).length;
      return '<button class="btn sm'+(k===S.kind?' main':'')+'" onclick="psKind(\''+k+'\')">'+KIND_LABEL[k]+' 한 번에 ('+n+'반)</button>';}).join("")+'<span style="font-size:11.5px;color:#6b7280;align-self:center">누르면 그 영역 반만 모두 체크돼요</span></div>'
    +'<div style="margin-bottom:8px">생기부어플과 다른 글만 모았어요. <b>그 뒤로 새로 고친 학생</b>이 있는 묶음만 기본으로 체크돼요.</div>';
  ps.forEach(function(p,i){var nw=p.items.filter(function(x){return x.isNew&&!x.mark;}).length,nm=p.items.filter(function(x){return x.mark;}).length,lk=p.items.filter(function(x){return x.lk;}).length;
    b+='<label style="display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid #f3f4f6"><input type="checkbox" class="ps" data-i="'+i+'" data-k="'+p.src.id[0]+'" '+(nw||nm?"checked":"")+'/><span style="flex:1"><b>'+esc(KIND_LABEL[p.src.id[0]]+" "+p.src.label)+'</b> · '+p.items.length+'명'+(nw?' <span style="color:#6d28d9">(새로 고친 '+nw+'명)</span>':nm?'':' <span style="color:#9ca3af">(전에 보낸 것과 같음)</span>')+(lk?' · 🔒 '+lk+'명':'')+(p.items.filter(function(x){return x.mark;}).length?' · <span style="color:#6b7280">확정 표시만 '+p.items.filter(function(x){return x.mark;}).length+'명</span>':'')+'</span></label>';});
  b+='<label style="display:block;margin-top:8px;font-size:12.5px;color:#6b7280"><input type="checkbox" id="psAll"/> 이미 보낸 학생도 다시 보내기 (생기부어플에 이미 같으면 알아서 건너뛰어요)</label>'
    +'<div class="warnbox" style="margin-top:8px">생기부어플이 <b>다른 탭에 열려 있으면 먼저 닫아 주세요.</b> 새 탭으로 생기부어플이 열리고, 받기 전에 확인 창과 자동 백업이 나와요.</div>';
  openModal("↩️ 생기부어플로 보내기",b,'<button class="btn gray" onclick="openHand()" title="링크가 안 열릴 때 쓰는 예전 방식">📋 코드로 보내기</button><button class="btn gray" onclick="closeModal()">취소</button><button class="btn main" onclick="doSend2()">🔗 생기부어플에서 받기</button>');
  window.__ps=ps;
}
function psKind(k){document.querySelectorAll(".ps").forEach(function(c){c.checked=c.getAttribute("data-k")===k;});
  var all=document.getElementById("psAll");if(all)all.checked=false;toast("✅ "+KIND_LABEL[k]+" 반만 모두 체크했어요");}
function doSend2(){
  var ps=window.__ps||[],all=(document.getElementById("psAll")||{}).checked,sets=[];
  document.querySelectorAll(".ps").forEach(function(c){if(!c.checked)return;var p=ps[+c.getAttribute("data-i")];if(!p)return;
    var it=p.items.filter(function(x){return all||x.isNew;});if(!it.length)return;var s=p.src;
    sets.push({kind:s.id[0],key:s.key,subj:s.subj,cls:s.cls,tab:s.tab,ci:s.ci,label:KIND_LABEL[s.id[0]]+" "+s.label,items:it.map(function(x){return x.lk?{no:x.no,base:x.base,text:x.text,lk:1}:{no:x.no,base:x.base,text:x.text};})});});
  if(!sets.length){toast("보낼 학생이 없어요. 묶음을 체크하거나 '다시 보내기'를 켜 주세요");return;}
  var j=JSON.stringify({app:"생기부점검기",v:2,at:Date.now(),sets:sets}),code="CHK2:"+btoa(unescape(encodeURIComponent(j)));
  var href=SAENGIBU_URL+"#chk="+encodeURIComponent(code);
  if(href.length>1500000){toast("한 번에 보내기엔 너무 많아요 (약 "+Math.round(href.length/1000)+"KB). 묶음 체크를 나눠서 두세 번에 보내 주세요");return;} // 브라우저 주소 길이 한도(약 2MB) 안전선
  var a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove();
  ps.forEach(function(p){var picked=sets.filter(function(s){return s.label===KIND_LABEL[p.src.id[0]]+" "+p.src.label;})[0];if(!picked)return;
    W.sent[p.src.id]=W.sent[p.src.id]||{};picked.items.forEach(function(x){W.sent[p.src.id][x.no]=x.text;});CLOUD.dirty[p.src.id]=1;});
  saveW();closeModal();
  sendWatch();
  openModal("🔗 생기부어플을 열었어요",'<div class="okbox">새 탭의 생기부어플에서 <b>받기</b>를 눌러 주세요. 받은 뒤 생기부어플이 ☁️ 시트에 올리면, 여기서 <b>알아서 다시 불러와요</b> (15분 동안 확인).</div><div style="font-size:12px;color:#6b7280;margin-top:6px">새 탭이 안 열렸으면 팝업 차단을 확인하거나 📋 코드로 보내기를 써 주세요.</div>','<button class="btn main" onclick="closeModal()">확인</button>');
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
/* 보낸 뒤 동기화 시트가 새로 올라오면 알아서 다시 불러오기 */
var SW={until:0,timer:null,busy:false,base:""};
function sendWatch(){SW.until=Date.now()+15*60000;SW.base=SYNC.modified||"";if(!SW.timer)SW.timer=setInterval(swTick,20000);}
function swStop(){SW.until=0;if(SW.timer){clearInterval(SW.timer);SW.timer=null;}}
async function swTick(){
  if(!SW.until||SW.busy)return;if(Date.now()>SW.until){swStop();return;}
  var mt=M.classList.contains("on")?document.getElementById("mTitle").textContent:"";
  if(S.editing||running||(mt&&mt.indexOf("🔗")!==0))return; // 고치는 중·점검 중·다른 창이 열려 있으면 다음에
  SW.busy=true;
  try{var mcp=await window.claude.use("mcp");
    var r=await mcp.callTool(DRIVE,"search_files",{query:"mimeType = 'application/vnd.google-apps.spreadsheet' and title contains 'saengibu-sync'",excludeContentSnippets:true,pageSize:5});
    var f=((r&&r.payload&&r.payload.files)||[]).map(function(x){return String(x.modifiedTime||"");}).sort().reverse()[0]||"";
    if(f&&(!SW.base||new Date(f)>new Date(SW.base))){swStop();if(mt)closeModal();await init(true);toast("✅ 생기부어플에 들어간 글로 다시 불러왔어요");}
  }catch(e){}
  SW.busy=false;
}
document.addEventListener("visibilitychange",function(){if(!document.hidden&&SW.until)swTick();});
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
  var bad=lockedSkip(S.students).filter(function(s){return hasText(s.cur)&&s.iss.length;}).length,all=lockedSkip(S.students).filter(function(s){return hasText(s.cur);}).length;
  openModal("🤖 Claude 점검",
    '<div>Claude가 학생 글을 문장 단위로 보고 셀프·소감 과다·반복·어색한 문장의 수정안을 만들어요. <b>이름은 빼고 번호만</b> 보내요.</div>'
    +'<div class="okbox">걸린 학생 '+bad+'명만 하면 빨라요. 반 전체('+all+'명)를 하면 규칙이 못 잡는 어색한 문장까지 봐 줘요. '+BATCH+'명씩 나눠서 점검해요.</div>',
    '<button class="btn gray" onclick="openMulti()" title="교과 1-1~1-4처럼 여러 반을 체크해서 한 번에 점검해요">📚 여러 반 한 번에</button><button class="btn" onclick="claudeGo(false)">반 전체 '+all+'명</button><button class="btn main" onclick="claudeGo(true)"'+(bad?"":" disabled")+'>걸린 학생 '+bad+'명</button>');
}
async function claudeGo(onlyBad,quiet){
  var sample=null;try{sample=await window.claude.use("sample");}catch(e){}
  if(!sample){openModal("Claude 점검을 쓸 수 없어요",'<div class="warnbox">이 화면에서는 Claude를 부를 수 없어요. claude.ai에서 열어 주세요.</div>','<button class="btn" onclick="closeModal()">닫기</button>');return;}
  var list=lockedSkip(S.students).filter(function(s){return hasText(s.cur)&&(!onlyBad||s.iss.length);});
  if(!list.length){closeModal();toast("점검할 학생이 없어요");return;}
  running=true;var arr=[],snap={},fail=[],n=Math.ceil(list.length/BATCH);CLS_USED=[];
  for(var b=0;b<n;b++){
    var part=list.slice(b*BATCH,(b+1)*BATCH);
    openModal((quiet&&MULTI.tag?MULTI.tag+" · ":"")+"🤖 Claude 점검 중… ("+(b+1)+"/"+n+")",'<div>'+part.map(function(s){return s.no+"번";}).join(", ")+' 점검 중이에요. 창을 닫지 말아 주세요.</div><div style="margin-top:8px;height:8px;background:#efebf9;border-radius:9px"><div style="height:8px;width:'+Math.round(b/n*100)+'%;background:#9B8EC4;border-radius:9px"></div></div>',"");
    var r=buildPrompt(part);Object.assign(snap,r.snap);
    try{var res=await sample(r.p,{modelTier:"default"});var got=parseAiJson(res&&res.text);if(!got.length&&!/"결과"\s*:\s*\[\s*\]/.test(res&&res.text||""))fail.push(part);arr=arr.concat(got);
      got.forEach(function(r){(r["고침"]||[]).forEach(function(f){if(/반\s?전체/.test(String(f["종류"]||"")))[f["수정"]].concat(Array.isArray(f["다른안"])?f["다른안"]:[]).forEach(function(t){t=String(t||"").replace(/\*\*/g,"").trim();if(t)CLS_USED.push(t);});});});}
    catch(e){
      if(e&&(e.code==="not_granted"||e.code==="rate_limited")){running=false;if(quiet)MULTI.stop=e.code;openModal("Claude 점검을 멈췄어요",'<div class="warnbox">'+(e.code==="rate_limited"?"Claude 사용량 한도에 걸렸어요. 잠시 뒤 다시 해 주세요.":"Claude 사용을 허용하지 않았어요.")+'</div>'+(arr.length?'<div>여기까지 받은 수정안은 불러올게요.</div>':''),'<button class="btn" onclick="closeModal()">닫기</button>');if(arr.length){W.snap[S.srcId]=snap;ingest(arr,true);}return;}
      fail.push(part);}
  }
  running=false;W.snap[S.srcId]=snap;saveW();
  var failNo=[].concat.apply([],fail).map(function(s){return s.no+"번";});
  var prevAi=W.ai[S.srcId];
  ingest(arr,!!quiet,failNo);
  if(W.ai[S.srcId]===prevAi&&!fail.length){W.ai[S.srcId]={at:Date.now(),items:{}};saveW();renderAll();} // 고칠 문장 없음도 '점검함'으로 기억
  var a=W.ai[S.srcId];return {cnt:a&&a.items?Object.keys(a.items).length:0,fail:failNo};
}
/* 📚 여러 반 한 번에 점검: 반마다 차례로 Claude 점검 → 반별 결과 표 */
var MULTI={tag:"",stop:""};
function openMulti(){
  var list=S.sources[S.kind]||[],cur=srcById(S.srcId);
  if(!list.length){toast("먼저 결과를 불러와 주세요");return;}
  var b='<div style="margin-bottom:8px">점검할 반을 체크해 주세요. 반마다 차례로 점검하고, 끝나면 반별로 몇 명에게 수정안이 나왔는지 보여 줘요. 🔒 확정한 학생은 빠져요.</div>';
  list.forEach(function(s){var on=s.id===S.srcId||(S.kind==="g"&&cur&&s.subj===cur.subj&&s.key===cur.key);
    b+='<label style="display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid #f3f4f6"><input type="checkbox" class="mc" value="'+esc(s.id)+'" '+(on?"checked":"")+'/><span style="flex:1"><b>'+esc(s.label)+'</b> · '+s.n+'명<span style="color:#6d28d9">'+esc(srcStat(s))+'</span></span></label>';});
  b+='<div style="margin-top:10px;font-size:12.5px"><label><input type="radio" name="mWho" value="bad" checked/> 걸린 학생만 (빠름)</label> &nbsp; <label><input type="radio" name="mWho" value="all"/> 반 전체 (어색한 문장까지)</label></div>'
    +'<div class="warnbox" style="margin-top:8px">반이 많으면 몇 분 걸려요. 점검하는 동안 창을 닫지 말아 주세요. 이미 점검한 반을 다시 하면 그 반 수정안은 새것으로 바뀌어요.</div>';
  openModal("📚 여러 반 한 번에 점검",b,'<button class="btn gray" onclick="closeModal()">취소</button><button class="btn main" onclick="claudeMulti()">🤖 체크한 반 점검</button>');
}
async function claudeMulti(){
  if(running)return;
  var ids=[].map.call(document.querySelectorAll(".mc:checked"),function(c){return c.value;}),r=document.querySelector('input[name="mWho"]:checked'),onlyBad=!r||r.value==="bad";
  if(!ids.length){toast("반을 하나 이상 체크해 주세요");return;}
  var res=[];MULTI.stop="";
  for(var i=0;i<ids.length;i++){var src=srcById(ids[i]);if(!src)continue;
    loadSource(ids[i]);MULTI.tag="["+(i+1)+"/"+ids.length+"] "+src.label;
    var todo=lockedSkip(S.students).filter(function(s){return hasText(s.cur)&&(!onlyBad||s.iss.length);}).length;
    if(!todo){res.push({src:src,skip:true});continue;}
    var o=await claudeGo(onlyBad,true);
    if(MULTI.stop){res.push({src:src,stop:true});break;}
    res.push({src:src,cnt:o?o.cnt:0,fail:o?o.fail:[],todo:todo});}
  MULTI.tag="";
  var first=res.filter(function(x){return x.cnt;})[0];
  if(first)loadSource(first.src.id);else if(ids[0])loadSource(ids[0]);
  if(first){S.filter="ai";var k=S.students.findIndex(function(s){return stuAi(s).length;});if(k>=0)S.sel=k;renderAll();}
  var t='<table class="t"><tr><th>반</th><th>점검</th><th>💡 수정안</th></tr>'+res.map(function(x){
    return '<tr><td>'+esc(x.src.label)+'</td><td>'+(x.skip?'<span style="color:#9ca3af">걸린 학생 없음</span>':x.stop?'<span style="color:#b91c1c">멈춤</span>':x.todo+'명')+'</td><td>'+(x.skip||x.stop?'-':'<b>'+x.cnt+'</b>명'+(x.fail&&x.fail.length?' <span style="color:#b91c1c">(못 읽음: '+esc(x.fail.join(", "))+')</span>':''))+'</td></tr>';}).join("")+'</table>';
  openModal("📚 여러 반 점검 끝",(MULTI.stop?'<div class="warnbox">'+(MULTI.stop==="rate_limited"?"Claude 사용량 한도에 걸려서 멈췄어요. 잠시 뒤 남은 반만 다시 해 주세요.":"Claude 사용을 허용하지 않아서 멈췄어요.")+'</div>':'')+t
    +'<div style="font-size:12px;color:#6b7280;margin-top:8px">위쪽 반 선택 목록에서 반을 바꾸면 그 반 수정안이 💡로 보여요. 목록에도 💡점검함 · 🔒확정 수가 표시돼요.</div>',
    '<button class="btn main" onclick="closeModal()">확인</button>');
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
