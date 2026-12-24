const {open}=require('./lib');const [app,W,K]=[process.argv[2],+process.argv[3],+process.argv[4]||12];(async()=>{const p=await open(app,'',W);
const r=await p.evaluate(K=>{const out=new Map,put=(k,v)=>{if(!out.has(k))out.set(k,v)},B=/[FRLX]\{|undefined|NaN|\}\{|√/;let n=0,okc=0,bad=0;
 const chk=(tag,root)=>{const t=root.innerText;if(B.test(t))put(tag+' RAW',t.match(/.{0,25}([FRLX]\{|undefined|NaN|\}\{|√).{0,25}/)[0]);
  root.querySelectorAll('.dq,.din,.dask,.res,.formula,.fl,.pq,.dchoice').forEach(e=>{if(getComputedStyle(e).display!='inline'&&e.scrollWidth>e.clientWidth+1)put(tag+' OVER '+e.className,e.scrollWidth+'>'+e.clientWidth+' '+e.innerText.slice(0,70).replace(/\n/g,' '))});
  root.querySelectorAll('.sqrt').forEach(s=>{const rc=s.querySelector('.rc'),c=getComputedStyle(rc),a=getComputedStyle(s,'::after'),b=getComputedStyle(rc,'::before');const has=parseFloat(c.borderTopWidth)>=1||(a.content!='none'&&parseFloat(a.height)>=1&&parseFloat(a.width)>rc.offsetWidth*.5)||(b.content!='none'&&parseFloat(b.height)>=1);if(!has||!s.querySelector('svg.rad path'))put(tag+' ROOT',s.innerText)});
  // 이름표와 칸이 갈라졌나
  root.querySelectorAll('.din .lab').forEach(l=>{const i=l.nextElementSibling;if(i&&i.tagName=='INPUT'&&Math.abs((i.getBoundingClientRect().top+i.getBoundingClientRect().bottom)-(l.getBoundingClientRect().top+l.getBoundingClientRect().bottom))>40)put(tag+' SPLIT',root.querySelector('.din').innerText)});
  if(document.documentElement.scrollWidth>innerWidth)put(tag+' PAGE',document.documentElement.scrollWidth)};
 const A=document.getElementById('app');
 for(const id of Object.keys(G).map(Number)){const c=C.find(x=>x.id==id);if(!c){put(id+' 개념 없음','');continue}const u=c.u.find(k=>uReady(k)&&unitIds(k).includes(id));if(u&&u!=unit){unit=u}V='drill';sel=id;modal=null;
  for(let t=0;t<K;t++){newDrill();render();chk(id+'q',A);const right=t%2;
   if(dr.choice){const v=right?dr.ans[0]:dr.choice.find(x=>x[0]!=dr.ans[0])[0];const L=[...document.querySelectorAll('.dchoice button')];L[dr.choice.findIndex(x=>x[0]==v)].click()}
   else{const I=[...document.querySelectorAll('.din input')],a=dr.ineq?[dr.ans[1]]:dr.ans;if(dr.ineq){const s=document.querySelector('.din select');s.value=dr.ans[0];s.dispatchEvent(new Event('change'))}
     if(I.length!=a.length)put(id+' 칸수',I.length+'/'+a.length);I.forEach((e,i)=>{e.value=String(a[i]+(right||i?0:1)).replace('-','−');e.dispatchEvent(new Event('input'))})}
   [...document.querySelectorAll('button')].find(b=>b.textContent=='확인').click();n++;if(dRes===!!right)okc++;else put(id+' 채점',dr.q+JSON.stringify(dr.ans));
   const h=document.querySelector('.res .h');if(!h||/정답!/.test(h.textContent)!=!!right)put(id+' 표시',h&&h.textContent);chk(id+'a',A)}
  modal=id;render();chk(id+'pop',document.querySelector('.modal'));modal=null}
 for(const uu of UNITS.filter(x=>uReady(x.k))){unit=uu.k;V='sheet';shSel=[...order()];shN=8;for(const k of [false,true]){shKey=k;render();chk('학습지 '+uu.n+(k?'정답':''),A)}}
 return{n,okc,out:[...out]}},K);
 console.log(app,W,'채점',r.okc+'/'+r.n,'오류',p.errs.length,p.errs[0]||'');r.out.forEach(x=>console.log('  ',x.join(' | ')));
 // Enter: 채점 화면이 보이고, 한 번 더 누르면 다음 문제
 const e=await p.evaluate(()=>{V='drill';modal=null;unit=C.find(c=>c.id==Object.keys(G)[0]).u.find(uReady);const id=+Object.keys(G).find(k=>{const d=G[k]();return d.in&&!d.choice&&d.in.length==1&&d.ans.length==1});goC(id);while(dr.choice||dr.ineq)newDrill();render();[...document.querySelectorAll('.din input')].forEach((x,i)=>{x.value=String(dr.ans[i]);x.dispatchEvent(new Event('input'))});document.querySelector('.din input').focus();return dr.q});
 await p.keyboard.press('Enter');const s1=await p.evaluate(()=>[!!document.querySelector('.res'),dRes,dr.q]);await p.keyboard.press('Enter');const s2=await p.evaluate(()=>[!!document.querySelector('.res'),dr.q]);console.log('  Enter1',s1[0]&&s1[1]&&s1[2]==e?'OK':'BAD '+s1,'Enter2',!s2[0]&&s2[1]!=e?'OK':'BAD? '+s2+' / '+e);
 await p.b.close()})()
