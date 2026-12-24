// 화면에 보이는 문제 글(q, ask)만 읽어 따로 풀고 앱의 답과 비교
const fs=require('fs');const file=process.argv[2],NN=+process.argv[3]||3000;
const src=fs.readFileSync(file,'utf8');const a0=src.indexOf('let rnd=Math.random'),a1=src.indexOf('/* ===== 저장 (이 기기');
const h1=/h1-/.test(file);
const app=new Function(src.slice(a0,a1)+';return {G,PH:typeof PH=="undefined"?null:PH,ansTxt,C:null}')();
// ---- 복소수 식 계산기
const c=(r,i=0)=>[r,i],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],div=(a,b)=>{const d=b[0]**2+b[1]**2;return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]};
const pw=(a,n)=>{let r=c(1);for(let i=0;i<n;i++)r=mul(r,a);return r};
const S='⁰¹²³⁴⁵⁶⁷⁸⁹';
function ev(s,env={}){let i=0;s=s.replace(/[\s ]+/g,'');const pk=()=>s[i];
 const E=()=>{let v=T();while(pk()=='+'||pk()=='−'){const o=s[i++];const w=T();v=o=='+'?add(v,w):sub(v,w)}return v};
 const T=()=>{let v=U();while(pk()=='×'||pk()=='÷'){const o=s[i++];const w=U();v=o=='×'?mul(v,w):div(v,w)}return v};
 const U=()=>{if(pk()=='−'){i++;return mul(c(-1),U())}if(pk()=='|'){i++;const v=E();if(s[i++]!='|')throw 'abs';return c(Math.abs(v[0]))}return I()};
 const I=()=>{let v=W();while(i<s.length&&/[0-9a-zA-Zαβ(]/.test(pk()))v=mul(v,W());return v};
 const W=()=>{let v=A();let e='';while(i<s.length&&S.includes(pk()))e+=S.indexOf(s[i++]);if(e)v=pw(v,+e);return v};
 const grp=()=>{if(s[i++]!='{')throw 'grp';const v=E();if(s[i++]!='}')throw 'grp}';return v};
 const A=()=>{const ch=pk();if(ch=='('){i++;const v=E();if(s[i++]!=')')throw 'paren '+s;return v}
  if(/\d/.test(ch)){let n='';while(/[\d.]/.test(pk()||''))n+=s[i++];return c(+n)}
  if(ch=='F'&&s[i+1]=='{'){i++;const a=grp(),b=grp();return div(a,b)}
  if(ch=='R'&&s[i+1]=='{'){i++;const v=grp();if(v[0]<0)throw 'neg sqrt '+s;return c(Math.sqrt(v[0]))}
  if(ch in env){i++;return typeof env[ch]=='number'?c(env[ch]):env[ch]}
  if(ch=='i'){i++;return c(0,1)}
  throw 'tok '+ch+' in '+s};
 const v=E();if(i!=s.length)throw 'rest '+s.slice(i)+' in '+s;return v}
const n=(s,e)=>{const v=ev(s,e);if(Math.abs(v[1])>1e-9)throw 'complex '+s;return v[0]};
const eq=(a,b)=>Math.abs(a-b)<1e-7*(1+Math.abs(a)+Math.abs(b));const eqc=(a,b)=>eq(a[0],b[0])&&eq(a[1],b[1]);
const PT=[-7.3,-2.1,-.6,.7,1.9,3.3,11.7,20.5];
const same=(f,g)=>PT.every(x=>eq(f(x),g(x)));const isId=(s,t,e={})=>PT.every(x=>eqc(ev(s,{x,y:x*1.37+.3,...e}),ev(t,{x,y:x*1.37+.3,...e})));
const arr=(a,b)=>a.length==b.length&&a.every((v,i)=>v===b[i]);
const ints=s=>[...s.replace(/−/g,'-').matchAll(/-?\d+/g)].map(m=>+m[0]);
const pts=s=>[...s.matchAll(/\((−?\d+), (−?\d+)\)/g)].map(m=>[n(m[1]),n(m[2])]);
const CMP={'<':(a,b)=>a<b-1e-9,'>':(a,b)=>a>b+1e-9,'≤':(a,b)=>a<=b+1e-9,'≥':(a,b)=>a>=b-1e-9};
const holds=(s,x)=>{const p=s.split(/([<>≤≥])/);for(let i=1;i<p.length;i+=2)if(!CMP[p[i]](n(p[i-1],{x}),n(p[i+1],{x})))return false;return true};
const grid=[];for(let x=-60;x<=60;x+=.5)grid.push(x);
const sys=s=>{const o=[];let i=0;if(s[0]!='L')throw 'sys';i=1;for(let k=0;k<2;k++){let d=0,st=i;for(;i<s.length;i++){if(s[i]=='{')d++;if(s[i]=='}'&&--d==0){i++;break}}o.push(s.slice(st+1,i-1))}return o};
const divs=m=>{let k=0;for(let i=1;i<=m;i++)if(m%i==0)k++;return k};
// 다항식 계수 (차수 ≤4) — 보간 없이 값으로 뽑기
const coef=(s,deg=4,v='x')=>{const X=[0,1,-1,2,-2].slice(0,deg+1),M=X.map(x=>[...Array(deg+1).keys()].map(k=>x**k).concat(n(s,{[v]:x})));for(let i=0;i<=deg;i++){let p=i;for(let r=i;r<=deg;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;[M[i],M[p]]=[M[p],M[i]];for(let r=0;r<=deg;r++)if(r!=i){const f=M[r][i]/M[i][i];for(let c=i;c<=deg+1;c++)M[r][c]-=f*M[i][c]}}return M.map((r,i)=>Math.round(r[deg+1]/r[i]*1e6)/1e6+0)};
const perms=(L,r)=>r==0?[[]]:L.flatMap((x,i)=>perms([...L.slice(0,i),...L.slice(i+1)],r-1).map(p=>[x,...p]));
const combs=(L,r)=>r==0?[[]]:L.flatMap((x,i)=>combs(L.slice(i+1),r-1).map(p=>[x,...p]));
const rng=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const mat=s=>{s=s.trim();if(!/^X\{.*\}$/.test(s))throw 'mat '+s;return s.slice(2,-1).split(';').map(r=>r.split(','))};const nm=s=>mat(s).map(r=>r.map(v=>n(v)));
const dice=[];for(let i=1;i<=6;i++)for(let j=1;j<=6;j++)dice.push(i+j);
const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,v,k)=>s+v*B[k][j],0)));
const lnABC=s=>{const [l,r]=s.split('=');const f=(x,y)=>n(l,{x,y})-n(r,{x,y});const C=f(0,0);return[f(1,0)-C,f(0,1)-C,C]};
module.exports={ev,n};
const V={};
// ---------- 예비고1
V[1]=d=>{const [l,r]=d.q.split('=');return eq(n(l,{x:d.ans[0]}),n(r,{x:d.ans[0]}))&&!isId(l+'−('+r+')','0')};
V[2]=d=>{const E=sys(d.q),[x,y]=d.ans,L=E.map(lnABC);return L.every(([a,b,k])=>a*x+b*y+k===0)&&L[0][0]*L[1][1]!=L[0][1]*L[1][0]};
V[3]=d=>{const [o,v]=d.ans;return grid.every(x=>holds(d.q,x)==CMP[o](x,v))};
V[4]=d=>{const f=d.q.split('=')[1],C=coef(f,1);return arr([C[1],C[0]],d.ans)};
V[5]=d=>eq(n(d.q),d.ans[0]);
V[6]=d=>isId(d.q,`(x+${1}×a)(x+b)`.replace('a',`(0−${-d.ans[0]>=0?-d.ans[0]:'(0−'+d.ans[0]+')'})`).replace('b',`(0−${-d.ans[1]>=0?-d.ans[1]:'(0−'+d.ans[1]+')'})`));
const roots2=(s,a)=>{const f=s.split('=')[0],C=coef(f,2);const D=C[1]**2-4*C[2]*C[0];const R=[(-C[1]-Math.sqrt(D))/2/C[2],(-C[1]+Math.sqrt(D))/2/C[2]].sort((p,q)=>p-q);return D>0&&arr(R.map(v=>Math.round(v*1e6)/1e6+0),[...a].sort((p,q)=>p-q))};
V[7]=d=>roots2(d.q,d.ans);
const disc=s=>{const C=coef(s,2);if(!C[2])throw 'not quad';return C[1]**2-4*C[2]*C[0]};
V[8]=d=>{const D=disc(d.q.split('=')[0]);return d.ans[0]==(D>0?'두 근':D==0?'중근':'근이 없다')};
const vtx=s=>{const C=coef(s,2);const p=-C[1]/2/C[2];return[p+0,n(s,{x:p})]};
V[9]=d=>arr(vtx(d.q.split('=')[1]),d.ans);
V[10]=d=>roots2(d.q.split('=')[1]+'=0',d.ans);
V[11]=d=>{const m=d.q.match(/^x = (−?\d+)(?:, y = (−?\d+))? 일 때,  (.*)$/);return n(m[3],{x:n(m[1]),y:m[2]?n(m[2]):0})===d.ans[0]};
V[12]=d=>{const [l,r]=d.q.split('=');return d.ans[0]==(isId(l,r)?'항등식':'방정식')};
const lit=v=>v<0?`(−${-v})`:''+v;
V[13]=d=>isId(d.q,`${lit(d.ans[0])}×x+${lit(d.ans[1])}`);
V[14]=V[15]=d=>{const [k,e]=d.ans.length==2?d.ans:[1,d.ans[0]];return PT.every(x=>eq(n(d.q,{x}),k*x**e))};
V[16]=d=>{const x2=/x²/.test(d.ask);return PT.every(x=>eq(n(d.q,{x}),x2?d.ans[0]*x*x+d.ans[1]*x:d.ans[0]*x+d.ans[1]))};
const form=(ask,ans,x)=>{let i=0;const g=ask.match(/(?:· |을 |하여 )?((?:□|x)[^가-힣]*?) 꼴/);let s=g[1].trim();s=s.replace(/□/g,()=>lit(ans[i++])+'×').replace(/×(?=\s*(\+|=|$|\)))/g,'').replace(/×\s*x/g,'×x').replace(/×i/,'×i');return n(s,{x})};
V[17]=d=>PT.every(x=>eq(n(d.q,{x}),form(d.ask.slice(d.ask.indexOf('·')+1),d.ans,x)));
V[18]=d=>{const m=+d.q.match(/^\d+/)[0];if(/약수의 개수/.test(d.q))return divs(m)==d.ans[0];const p=d.in.map(l=>+l[0].match(/^\d+/)[0]);return p[0]**d.ans[0]*p[1]**d.ans[1]==m&&p.every(q=>divs(q)==2)};
V[19]=d=>{const q=d.q;let m;if(m=q.match(/주사위 한 개를 던질 때 (.*)의 눈이/)){const T={'짝수':[2,4,6],'홀수':[1,3,5],'소수':[2,3,5],'3의 배수':[3,6],'6의 약수':[1,2,3,6],'4 이하':[1,2,3,4],'3 이상':[3,4,5,6],'5 미만':[1,2,3,4],'2 초과':[3,4,5,6]};return T[m[1]].length==d.ans[0]}
 if(m=q.match(/합이 (\d+)인/))return dice.filter(v=>v==m[1]).length==d.ans[0];m=q.match(/1부터 (\d+)까지.*뽑을 때 (\d+)의 배수/);return Math.floor(m[1]/m[2])==d.ans[0]};
V[20]=d=>{let m;if(m=d.q.match(/1부터 (\d+)까지.*뽑을 때 (\d+)의 배수 또는 (\d+)의/))return rng(1,+m[1]).filter(v=>v%m[2]==0||v%m[3]==0).length==d.ans[0];m=d.q.match(/합이 (\d+) 또는 (\d+)인/);return dice.filter(v=>v==m[1]||v==m[2]).length==d.ans[0]};
V[21]=d=>{let m;if(/던질 때/.test(d.q)){const cc=+(d.q.match(/동전 (\d)/)||[0,0])[1],dd=+(d.q.match(/주사위 (\d)/)||[0,0])[1];if(cc+dd<2)return false;if((cc>1&&!/서로 다른 동전/.test(d.q))||(dd>1&&!/서로 다른 주사위/.test(d.q)))return false;return 2**cc*6**dd==d.ans[0]}m=[...d.q.matchAll(/(\d+)가지/g)];return m[0][1]*m[1][1]==d.ans[0]};
V[22]=d=>{const q=d.q,k=+q.match(/(\d+)명/)[1];const L=rng(0,k-1);let m;if(m=q.match(/중에서 (\d)명을 뽑아/))return perms(L,+m[1]).length==d.ans[0];const a=k<=6?perms(L,k):[];if(/맨 앞/.test(q))return a.filter(p=>p[0]==0).length==d.ans[0];if(/이웃/.test(q))return a.filter(p=>Math.abs(p.indexOf(0)-p.indexOf(1))==1).length==d.ans[0];return a.length==d.ans[0]};
V[23]=d=>{const k=+d.q.match(/(\d+)명/)[1],L=rng(1,k);return (/대표 2/.test(d.q)?combs(L,2):/총무/.test(d.q)?perms(L,3):perms(L,2)).length==d.ans[0]};
V[24]=d=>{const [p]=pts(d.q);if(d.choice)return d.ans[0]==(p[0]>0?(p[1]>0?1:4):(p[1]>0?2:3));return arr(/x축/.test(d.ask)?[p[0],-p[1]]:/y축/.test(d.ask)?[-p[0],p[1]]:[-p[0],-p[1]],d.ans)};
V[25]=V[26]=d=>n(d.q)===d.ans[0];
V[27]=d=>{const v=ints(d.q);return /빗변의 길이를/.test(d.ask)?v[0]**2+v[1]**2==d.ans[0]**2:v[0]**2==v[1]**2+d.ans[0]**2};
V[28]=d=>{const g=k=>+(d.q.match(new RegExp(k+' = (\\d+)'))||[0,NaN])[1];return /EC/.test(d.ask)?eq(g('AD')/g('DB'),g('AE')/d.ans[0]):eq(d.ans[0],g('BC')*g('AD')/(g('AD')+g('DB')))};
V[29]=d=>{if(/교점/.test(d.ask)){const [f,g]=d.q.split(',').map(s=>s.split('=')[1]);const [x,y]=d.ans;return n(f,{x})===y&&n(g,{x})===y&&coef(f,1)[1]!=coef(g,1)[1]}const [a,b,k]=lnABC(d.q);return eq(-a/b,d.ans[0])&&eq(-k/b,d.ans[1])};
V[30]=d=>{const v=ints(d.q);return /현의/.test(d.ask)?(d.ans[0]/2)**2+v[1]**2==v[0]**2:v[0]**2+d.ans[0]**2==v[1]**2};
V[31]=d=>{let m=d.q.match(/^y = (.*?) 의 그래프를 x축의 방향으로 (−?\d+)만큼, y축의 방향으로 (−?\d+)만큼/);if(m)return arr([n(m[2]),n(m[3])],d.ans)&&vtx(m[1]).every(v=>v==0);const f=d.q.split('=')[1],g=d.ask.match(/^y = (.*?) 의/)[1];return PT.every(x=>eq(n(f,{x}),n(g,{x:x-d.ans[0]})+d.ans[1]))};
V[32]=d=>{const [a,b]=ints(d.q);let g=0;for(let i=1;i<=a;i++)if(a%i==0&&b%i==0)g=i;let l=b;while(l%a)l+=b;return arr([g,l],d.ans)};
V[35]=d=>{const v=n(d.q);return d.ans[0]==(Math.abs(v-Math.round(v))<1e-9?'정수':'유리수')};
V[36]=d=>{const m=d.q.match(/x = (−?\d+) 일 때 y = (−?\d+)/),x0=n(m[1]),y0=n(m[2]),x1=n(d.ask.match(/x = (−?\d+) 일 때/)[1]);if(x0==x1)return 'same x';if(x1!==n(d.in[1][0].match(/x = (−?\d+)/)[1]))return false;return /정비례/.test(d.q)?arr([y0/x0,y0/x0*x1],d.ans):arr([x0*y0,x0*y0/x1],d.ans)};
V[37]=d=>{const m=d.q.match(/f\(x\) = (.*?) 일 때, (.*)$/);const s=[...m[2].matchAll(/f\((−?\d+)\)/g)].reduce((t,k)=>t+n(m[1],{x:n(k[1])}),0);return s===d.ans[0]};
// ---------- 고1
if(h1){
V[101]=d=>(/전개|□x \+ □ 꼴/.test(d.ask)?V[16]:V[15])(d);V[102]=V[17];V[103]=V[6];V[120]=V[7];V[121]=V[9];V[122]=V[5];V[131]=V[2];V[132]=V[3];V[140]=V[18];
V[141]=d=>[19,20,21].some(k=>{try{return V[k](d)===true}catch(e){return false}});V[150]=V[25];V[160]=V[27];V[161]=V[28];V[162]=V[29];V[163]=V[30];V[171]=V[31];V[200]=V[36];V[201]=V[37];
V[104]=d=>{const m=d.q.match(/A = (.*?),  B = (.*?) 일 때,  (.*)$/);return PT.every(x=>eq(n(m[3],{A:n(m[1],{x}),B:n(m[2],{x})}),d.ans[0]*x*x+d.ans[1]*x+d.ans[2]))};
V[105]=d=>{const C=coef(d.q,3);return /꼴/.test(d.ask)?arr([C[2],C[1],C[0]],d.ans)&&C[3]==1:C[/x²/.test(d.ask)?2:1]==d.ans[0]};
V[106]=d=>{let m;if(m=d.q.match(/x \+ F\{1\}\{x\} = (−?\d+)/)){const k=n(m[1]),x=(k+Math.sqrt(k*k-4))/2;return eq(n(d.q.split('일 때,')[1],{x}),d.ans[0])}
 m=d.q.match(/a (\+|−) b = (−?\d+),  ab = (−?\d+) 일 때,  (.*)$/);const s=n(m[2]),p=n(m[3]);const D=m[1]=='+'?s*s-4*p:s*s+4*p;if(D<0)return 'not real';const a=(s+Math.sqrt(D))/2,b=m[1]=='+'?s-a:a-s;return eq(a*b,p)&&eq(n(m[4],{a,b}),d.ans[0])};
V[107]=d=>{const [f,g]=d.q.split(' ÷ ');const [m,r,s]=d.ans;return PT.every(x=>eq(n(f,{x}),n(g,{x})*(x+m)+r*x+s))};
V[108]=d=>{const [l,r]=d.q.split('=');const [a,b,k]=d.ans;return isId(l,r,{a,b,c:k??0})};
V[109]=d=>{let m;if(m=d.q.match(/^(x³ \+ kx².*?)[을를] (.*?)[으로 ]*로? 나눈 나머지가 (−?\d+)$/)){const L=m[2].match(/x ([+−]) (\d)/),x=L[1]=='−'?+L[2]:-L[2];return n(m[1],{x,k:d.ans[0]})===n(m[3])}
 const [f,g]=d.q.split(' ÷ ');const L=g.match(/x ([+−]) (\d)/),x=L[1]=='−'?+L[2]:-L[2];return n(f,{x})===d.ans[0]};
V[110]=d=>{const m=d.q.match(/^(x³ \+ kx².*?)[이가] x ([+−]) (\d)/);if(m)return n(m[1],{x:m[2]=='−'?+m[3]:-m[3],k:d.ans[0]})===0;const f=d.q.split('=')[1];const z=d.choice.filter(([v,t])=>{const L=t.match(/x ([+−]) (\d)/);return n(f,{x:L[1]=='−'?+L[2]:-L[2]})==0});return z.length==1&&z[0][0]==d.ans[0]};
V[111]=d=>{const [f,g]=d.q.split(' ÷ ');return PT.every(x=>eq(n(f,{x}),n(g,{x})*(x*x+d.ans[0]*x+d.ans[1])+d.ans[2]))};
V[112]=d=>PT.every(x=>eq(n(d.q,{x}),d.ans.length==1?(x+d.ans[0])**3:(x+d.ans[0])*(x*x+d.ans[1]*x+d.ans[2])));
V[113]=d=>{if(/=/.test(d.q)){const [l,r]=d.q.split('=');return isId(l,r,{a:d.ans[0],b:d.ans[1]})&&d.ans[0]<d.ans[1]&&d.ans[0]>0}return PT.every(x=>eq(n(d.q,{x}),(x+d.ans[0])*(x+d.ans[1])))};
V[123]=d=>{if(/i²|^i/.test(d.q.replace(/[^i⁰¹²³⁴⁵⁶⁷⁸⁹]/g,''))&&d.choice){return eqc(ev(d.q),ev(d.ans[0]))}if(/실수 x, y/.test(d.ask)){const [l,r]=d.q.split('=');return eqc(ev(l,{x:d.ans[0],y:d.ans[1]}),ev(r))}const v=ev(d.q);return eqc(v,[d.ans[0],d.ans[1]||0])};
V[124]=d=>{if(d.choice){const D=disc(d.q.split('=')[0]);return d.ans[0]==(D>0?'두 실근':D==0?'중근':'두 허근')}const f=d.q.split('=')[0].replace('k',lit(d.ans[0]));return disc(f)==0};
V[125]=d=>{let m;if(m=d.q.match(/두 근이 (−?\d+), (−?\d+)/)){const a=n(m[1]),b=n(m[2]);return[a,b].every(x=>x*x+d.ans[0]*x+d.ans[1]===0)&&-(a+b)===d.ans[0]+0||(-(a+b)==d.ans[0]&&a*b==d.ans[1])}
 const C=coef(d.q.split('=')[0],2);const D=C[1]**2-4*C[2]*C[0],sq=D>=0?[Math.sqrt(D),0]:[0,Math.sqrt(-D)];const al=div(add(c(-C[1]),sq),c(2*C[2])),be=div(sub(c(-C[1]),sq),c(2*C[2])),e={'α':al,'β':be};
 const T=/α \+ β 와/.test(d.ask)?['α+β','αβ']:/α²/.test(d.ask)?['α²+β²']:['(α−β)²'];return T.every((t,i)=>eqc(ev(t,e),c(d.ans[i])))};
V[126]=d=>{const f=d.q.split('=')[1],D=disc(f);if(d.choice)return d.ans[0]==(D>0?'두 점':D==0?'접한다':'만나지 않는다');const C=coef(f,2);return eq(Math.sqrt(D)/Math.abs(C[2]),d.ans[0])};
V[127]=d=>{let m;if(m=d.q.match(/y = (.*?) 의 그래프와 직선 y = (.*?) 가 접할/))return disc(m[1]+'−('+m[2].replace('k',lit(d.ans[0]))+')')==0;const [f,g]=d.q.split(',').map(s=>s.split('=')[1]);const h=f+'−('+g+')';if(d.choice){const D=disc(h);return d.ans[0]==(D>0?'두 점':D==0?'접한다':'만나지 않는다')}return roots2(h+'=0',d.ans)};
V[128]=d=>{const m=d.q.match(/^y = (.*?)(?:  \((−?\d+) ≤ x ≤ (−?\d+)\))?$/);const C=coef(m[1],2),v=vtx(m[1]);if(!m[2])return (/최댓/.test(d.ask)?C[2]<0:C[2]>0)&&v[1]===d.ans[0]+0;let M=-1e9,L=1e9;for(let x=n(m[2]);x<=n(m[3]);x+=.25){const y=n(m[1],{x});M=Math.max(M,y);L=Math.min(L,y)}return arr([M+0,L+0],d.ans.map(v=>v+0))};
V[129]=d=>{const f=d.q.split('=')[0],z=[];for(let x=-12;x<=12;x++)if(n(f,{x})==0)z.push(x);if(d.ans.length==3)return arr(z,[...d.ans].sort((a,b)=>a-b));if(!arr(z,d.ans))return false;let ch=0,pr=n(f,{x:-30.03});for(let x=-30.03;x<=30;x+=.1){const y=n(f,{x});if(y*pr<0)ch++;pr=y}return ch==1};
V[130]=d=>{const E=sys(d.q),[x,y]=d.ans;return E.every(e=>{const [l,r]=e.split('=');return n(l,{x,y})===n(r)})&&(/x > y/.test(d.ask)?x>y:x>0&&y>0)};
const ineqSet=d=>{const parts=d.q[0]=='L'?sys(d.q):[d.q];return x=>parts.every(s=>holds(s,x))};
const chkI=(d,g=grid)=>{const f=ineqSet(d),[a,b]=d.ans,or=/또는/.test(d.ask),E=/≤ □|≤ x|□ ≤/.test(d.ask);if(!(a<b))return false;return g.every(x=>f(x)==(or?(E?x<=a||x>=b:x<a||x>b):(E?a<=x&&x<=b:a<x&&x<b)))};
V[133]=d=>/^x [<>]|^.. < x < ./.test(d.q)&&!/L/.test(d.q)?'trivial':chkI(d);V[134]=d=>chkI(d);
V[135]=d=>{if(!d.choice)return chkI(d);const f=ineqSet(d),z=grid.filter(f);const h=(grid.find(x=>n(d.q.split(/[<>≤≥]/)[0],{x})==0));const k=z.length==grid.length?'all':z.length==0?'none':z.length==1?'eq':z.length==grid.length-1?'ne':'?';if(k=='eq'&&n(d.choice[2][1].split('=')[1])!==z[0])return false;return k==d.ans[0]};
V[136]=d=>{const f=ineqSet(d);if(/개수/.test(d.ask))return rng(-60,60).filter(f).length==d.ans[0];return chkI(d)};
V[142]=d=>{let m;if(m=d.q.match(/^(\d+) 의 양의 약수/))return divs(+m[1])==d.ans[0];if(/전개/.test(d.q)){let T=[''];for(const g of d.q.match(/\(([^)]*)\)/g)){const L=g.slice(1,-1).split(' + ');T=T.flatMap(t=>L.map(l=>[...t,l].sort().join('')))}return new Set(T).size==d.ans[0]}m=d.q.match(/합이 (\d+) 의 배수/);return dice.filter(v=>v%m[1]==0).length==d.ans[0]};
const PC=(s,k)=>{const m=s.match(/<sub>(\w+)<\/sub>([PC])<sub>(\w+)<\/sub>/);const N1=m[1]=='n'?k:+m[1],r=+m[3];return (m[2]=='P'?perms:combs)(rng(1,N1),r).length};
V[143]=d=>{const q=d.q;let m;if(m=q.match(/= (\d+)$/))return PC(q,d.ans[0])==m[1];if(/^<sub>/.test(q))return PC(q)==d.ans[0];if(m=q.match(/^(\d)!$/))return perms(rng(1,+m[1]),+m[1]).length==d.ans[0];if(m=q.match(/책 (\d+) 권 중에서 (\d)/))return perms(rng(1,+m[1]),+m[2]).length==d.ans[0];if(m=q.match(/남학생 (\d) 명, 여학생 (\d) 명/)){const a=+m[1],b=+m[2];return perms(rng(0,a+b-1),a+b).filter(p=>{const w=p.map((v,i)=>v>=a?i:-1).filter(i=>i>=0);return w.at(-1)-w[0]==b-1}).length==d.ans[0]}m=q.match(/^([\d, ]+) 의 (\d) 개/);const L=m[1].split(', ').map(Number);if(L.length!=m[2])return false;return perms(L,3).filter(p=>p[0]).length==d.ans[0]};
V[144]=d=>{const q=d.q;let m;if(m=q.match(/^(.*C.*) = (.*C.*)$/)){const z=rng(1,14).filter(k=>{const a=PC(m[1],k),b=PC(m[2],k);return a==b&&a>0});return z.length==1&&z[0]==d.ans[0]}if(/^<sub>/.test(q))return PC(q)==d.ans[0];if(m=q.match(/^(\d+) 명 중에서 대표 (\d)/))return combs(rng(1,+m[1]),+m[2]).length==d.ans[0];if(m=q.match(/남학생 (\d) 명, 여학생 (\d) 명 중에서 남학생 (\d) 명, 여학생 (\d)/))return combs(rng(0,+m[1]+ +m[2]-1),+m[3]+ +m[4]).filter(k=>k.filter(v=>v<+m[1]).length==m[3]).length==d.ans[0];m=q.match(/^(\d+) 각형/);const k=+m[1];return combs(rng(0,k-1),2).filter(([a,b])=>b-a!=1&&b-a!=k-1).length==d.ans[0]};
V[152]=d=>{let m;if(/몇 × 몇/.test(d.ask)){const A=nm(d.q);return A.length==d.ans[0]&&A.every(r=>r.length==d.ans[1])}if(m=d.ask.match(/\((\d), (\d)\) 성분/))return nm(d.q.split(' = ')[1])[m[1]-1][m[2]-1]===d.ans[0];if(m=d.q.match(/<sub>ij<\/sub> = (.*)$/))return arr([[1,1],[1,2],[2,1],[2,2]].map(([i,j])=>n(m[1],{i,j})),d.ans);const [L,R]=d.q.split(' = ').map(mat);const [x,y]=d.ans;return L.every((r,i)=>r.every((v,j)=>n(v,{x,y})===n(R[i][j])))};
V[153]=d=>{let m;if(m=d.q.match(/^A = (X\{.*?\}),  B = (X\{.*?\}) 이고 (.*?) = B 일 때/)){const A=nm(m[1]),B=nm(m[2]);return[0,1,2,3].every(t=>n(m[3],{X:d.ans[t],A:A[t>>1][t%2]})===B[t>>1][t%2])}m=d.q.match(/^A = (X\{.*?\}),  B = (X\{.*?\}) 일 때,  (.*)$/);const A=nm(m[1]),B=nm(m[2]);return[0,1,2,3].every(t=>n(m[3],{A:A[t>>1][t%2],B:B[t>>1][t%2]})===d.ans[t])};
V[154]=d=>{let m;if(m=d.q.match(/^(\d) × (\d) 행렬 A 와 (\d) × (\d)/))return m[2]==m[3]&&d.ans[0]==m[1]&&d.ans[1]==m[4];if(m=d.q.match(/^A = (.*?) 일 때,  A²$/)){const A=nm(m[1]);return arr(mm(A,A).flat(),d.ans)}m=d.q.match(/^(X\{.*?\})(X\{.*?\})$/);return arr(mm(nm(m[1]),nm(m[2])).flat(),d.ans)};
V[164]=d=>{const [A,B]=pts(d.q);if(/a, 0/.test(d.q)){const a=d.ans[0];return (a-A[0])**2+A[1]**2==(a-B[0])**2+B[1]**2&&A[0]!=B[0]}return Math.hypot(A[0]-B[0],A[1]-B[1])==d.ans[0]};
V[165]=d=>{const Q=pts(d.q);let m;if(m=d.ask.match(/(\d) : (\d)/)){const [a,b]=Q,t=m[1]/(+m[1]+ +m[2]);return[0,1].every(i=>eq(a[i]+t*(b[i]-a[i]),d.ans[i]))}return[0,1].every(i=>eq(Q.reduce((s,p)=>s+p[i],0)/Q.length,d.ans[i]))&&Q.length==(/무게/.test(d.ask)?3:2)};
V[166]=d=>{const Q=pts(d.q),[a,b]=d.ans;const m=d.q.match(/기울기가 (−?\d+)/);return Q.every(p=>a*p[0]+b===p[1])&&(m?n(m[1])===a:Q.length==2)};
V[167]=d=>{let m;if(m=d.q.match(/^두 직선 (.*? = 0),  (.*? = 0) 이 서로 (수직|평행)/)){const A=lnABC(m[1]),B=lnABC(m[2].replace('k',lit(d.ans[0])+'×'));return m[3]=='수직'?A[0]*B[0]+A[1]*B[1]==0:A[0]*B[1]==A[1]*B[0]&&A[1]*B[2]!=A[2]*B[1]}const [p]=pts(d.q);m=d.q.match(/직선 (.*? = 0) 에 수직/);const A=lnABC(m[1]),[s,k]=d.ans;return s*p[0]+k===p[1]&&A[0]*s-A[1]==0};
V[168]=d=>{const [p]=pts(d.q),A=lnABC(d.q.match(/직선 (.*)$/)[1]);return eq(Math.abs(A[0]*p[0]+A[1]*p[1]+A[2])/Math.hypot(A[0],A[1]),d.ans[0])};
V[169]=d=>{let m;if(/중심의 좌표와/.test(d.ask)){const f=d.q.split('=')[0],[a,b,r]=d.ans;return r>0&&PT.every(x=>eq(n(f,{x,y:x/3+1}),(x-a)**2+(x/3+1-b)**2-r*r))}const Q=pts(d.q);if(/r²/.test(d.ask)){m=d.q.match(/방정식 (.*?) = r²/);return Q[0][1]**2==d.ans[0]&&n(m[1],{x:Q[0][0],y:Q[0][1]})==0}return Math.hypot(Q[0][0]-Q[1][0],Q[0][1]-Q[1][1])==d.ans[0]};
const circ=s=>{const [l,r]=s.split('=');const f=(x,y)=>n(l,{x,y});const g=f(0,0),p=(1-(f(1,0)-g))/2,q=(1-(f(0,1)-g))/2;if(!eq(f(p,q),0))throw 'circ';return[p,q,n(r)]};
V[170]=d=>{let m;if(d.choice){m=d.q.match(/^원 (.*?),  직선 (.*)$/);const [p,q,r2]=circ(m[1]),A=lnABC(m[2]);const D=(A[0]*p+A[1]*q+A[2])**2/(A[0]**2+A[1]**2);return d.ans[0]==(eq(D,r2)?'접한다':D<r2?'두 점':'만나지 않는다')}m=d.q.match(/= (\d+) 위/);const [P]=pts(d.q),[a,b,k]=d.ans;return P[0]**2+P[1]**2==m[1]&&a*P[0]+b*P[1]===k&&a*P[1]==b*P[0]};
const shift=q=>{const m=q.match(/x 축의 방향으로 (−?\d+) 만큼, y 축의 방향으로 (−?\d+) 만큼/);return[n(m[1]),n(m[2])]};
V[172]=d=>{const [a,b]=shift(d.q);let m;if(/^점/.test(d.q)){const [p]=pts(d.q);return arr([p[0]+a,p[1]+b],d.ans)}if(m=d.q.match(/^직선 y = (.*?)[을를] x/))return PT.every(x=>eq(n(m[1],{x:x-a})+b,d.ans[0]*x+d.ans[1]));m=d.q.match(/^원 (.*?)[을를] x/);const C=circ(m[1]);return C[0]+a==d.ans[0]&&C[1]+b==d.ans[1]};
V[173]=d=>{const t=/x 축/.test(d.q)?(x,y)=>[x,-y]:/y 축/.test(d.q)?(x,y)=>[-x,y]:/원점/.test(d.q)?(x,y)=>[-x,-y]:(x,y)=>[y,x];if(/^점/.test(d.q))return arr(t(...pts(d.q)[0]),d.ans);const m=d.q.match(/^직선 y = (.*?)[을를] /);return PT.every(x=>{const [u,v]=t(x,n(m[1],{x}));return eq(v,d.ans[0]*u+d.ans[1])})};
V[182]=d=>{const q=d.q;let m,L;if(m=q.match(/는 (\d+) 의 양의 약수/))L=divs(+m[1]);else if(m=q.match(/는 (\d+) 이하의 소수/))L=rng(2,+m[1]).filter(v=>divs(v)==2).length;else if(m=q.match(/\| (−?\d+) < x < (−?\d+), x 는 (홀|짝)/))L=rng(n(m[1])+1,n(m[2])-1).filter(v=>(v%2!=0)==(m[3]=='홀')).length;else{m=q.match(/두 자리 자연수, x 는 (\d+) 의 배수/);L=rng(10,99).filter(v=>v%m[1]==0).length}return L==d.ans[0]};
const subs=L=>L.reduce((a,x)=>a.flatMap(s=>[s,[...s,x]]),[[]]);
V[183]=d=>{const q=d.q,E=q.match(/\{(.*?)\}/)[1].split(', ');let Z=subs(E);if(/진부분/.test(q))Z=Z.filter(s=>s.length<E.length);if(/a, b 를 반드시/.test(q))Z=Z.filter(s=>s.includes('a')&&s.includes('b'));if(/a 는 원소로 갖고/.test(q))Z=Z.filter(s=>s.includes('a')&&!s.includes('b'));if(/a 를 원소로 갖지/.test(q))Z=Z.filter(s=>!s.includes('a'));return Z.length==d.ans[0]};
V[184]=V[185]=d=>{const m=d.q.match(/는 (\d+) 이하의 자연수\},  A = (.*?),  B = (.*)$/);const g=s=>s=='∅'?[]:s.slice(1,-1).split(', ').map(Number),U=rng(1,+m[1]),A=g(m[2]),B=g(m[3]);if([...A,...B].some(v=>!U.includes(v)))return false;const a=x=>A.includes(x),b=x=>B.includes(x);const F={'A ∪ B':x=>a(x)||b(x),'A ∩ B':x=>a(x)&&b(x),'A − B':x=>a(x)&&!b(x),'Aᶜ':x=>!a(x),'(A ∪ B)ᶜ':x=>!(a(x)||b(x)),'Aᶜ ∩ Bᶜ':x=>!a(x)&&!b(x),'Aᶜ ∪ Bᶜ':x=>!a(x)||!b(x),'(A ∩ B)ᶜ':x=>!(a(x)&&b(x))};return U.filter(F[d.ask.match(/^n\((.*)\) 를/)[1]]).length==d.ans[0]};
V[186]=d=>{const v=ints(d.q);if(/학생/.test(d.q)){const [u,a,b,k]=v;return k<=Math.min(a,b)&&(a-k)+(b-k)+k<=u&&u-((a-k)+(b-k)+k)==d.ans[0]}const [a,b,k]=v;const isU=/n\(A ∪ B\)/.test(d.q);if(!isU&&k>Math.min(a,b))return false;return (/∪/.test(d.ask)?a+b-k:/∩/.test(d.ask)?a+b-k:a-k)==d.ans[0]&&d.ans[0]>=0};
V[187]=d=>{const m=d.q.match(/는 (\d+) 이하.*p: x 는 (\d) 의 배수,  q: x 는 (\d) 의/),p=x=>x%m[2]==0,q=x=>x%m[3]==0;const F={'p':p,'~p':x=>!p(x),'p 이고 q':x=>p(x)&&q(x),'p 또는 q':x=>p(x)||q(x)};return rng(1,+m[1]).filter(F[d.ask.match(/"(.*)"/)[1]]).length==d.ans[0]};
V[188]=d=>{const m=d.q.match(/"(.*?) ?이면 (.*?) ?이다"/);const nat=/자연수/.test(d.q),D=nat?rng(1,400):grid;const f=s=>{let k;if(k=s.match(/x [가는] (\d+) 의 배수/))return x=>x%k[1]==0;if(k=s.match(/^x = (.*)$/))return x=>x==n(k[1]);if(k=s.match(/^x² = (.*)$/))return x=>x*x==n(k[1]);k=s.match(/^x > (.*)$/);return x=>x>n(k[1])};const p=f(m[1]),q=f(m[2]);if(m[1]==m[2])return 'trivial';const im=(A,B)=>D.every(x=>!A(x)||B(x));return d.ans[0]==(im(q,p)?'T':'F')+(im(x=>!q(x),x=>!p(x))?'T':'F')};
V[189]=d=>{let m=d.q.match(/^p: (.*),  q: (.*)$/);if(d.choice){const P=x=>holds(m[1],x),Q=x=>holds(m[2],x),a=grid.every(x=>!P(x)||Q(x)),b=grid.every(x=>!Q(x)||P(x));return d.ans[0]==(a&&b?'필요충분':a?'충분':b?'필요':'아무것도')}const q=x=>holds(m[2],x);const ok=rng(-20,20).filter(k=>{const p=x=>x>=k;return /충분조건/.test(d.ask)?grid.every(x=>!p(x)||q(x)):grid.every(x=>!q(x)||p(x))});return (/최솟/.test(d.ask)?ok[0]:ok.at(-1))===d.ans[0]+0};
V[191]=d=>{let m;let b=/최솟/.test(d.ask)?1e9:-1e9;const u=v=>b=/최솟/.test(d.ask)?Math.min(b,v):Math.max(b,v);if(m=d.q.match(/^x > 0 일 때,  (.*)$/)){for(let i=1;i<=80;i++)u(n(m[1],{x:i/8}))}else if(m=d.q.match(/ab = (\d+) 일 때,  a \+ b/)){for(let i=1;i<=200;i++)u(i/8+m[1]*8/i)}else{m=d.q.match(/a \+ b = (\d+) 일/);for(let i=1;i<m[1]*8;i++)u(i/8*(m[1]-i/8))}return eq(b,d.ans[0])};
V[202]=d=>{const m=d.q.match(/^X = \{(.*?)\}.*f\(x\) = (.*)$/),Y=[...new Set(m[1].split(', ').map(v=>n(m[2],{x:n(v)})))];return (/합/.test(d.ask)?Y.reduce((a,b)=>a+b,0):Y.length)==d.ans[0]};
V[203]=d=>{let m;if(m=d.q.match(/^X = \{x \| (−?\d+) ≤ x ≤ (−?\d+)\} 에서 Y = \{y \| (−?\d+) ≤ y ≤ (−?\d+)\}/)){const [p,q,r,s]=m.slice(1).map(v=>n(v)),[a,b]=d.ans;return a>0&&a*p+b===r&&a*q+b===s}if(m=d.q.match(/^X = \{(.*?)\}/)){const k=m[1].split(', ').length;return perms(rng(1,k),k).length==d.ans[0]}m=d.q.match(/원소가 (\d) 개.*원소가 (\d) 개/);const all=rng(1,+m[1]).reduce(a=>a.flatMap(s=>rng(1,+m[2]).map(y=>[...s,y])),[[]]);return (/일대일함수/.test(d.q)?all.filter(s=>new Set(s).size==s.length):all).length==d.ans[0]};
V[204]=d=>{const m=d.q.match(/f\(x\) = (.*?),  g\(x\) = (.*)$/),F={f:x=>n(m[1],{x}),g:x=>n(m[2],{x})},k=d.ask.match(/\((.) ∘ (.)\)\((.*?)\)/),h=x=>F[k[1]](F[k[2]](x));return k[3]=='x'?PT.every(x=>eq(h(x),d.ans[0]*x+d.ans[1])):h(n(k[3]))===d.ans[0]};
V[205]=d=>{let m;if(m=d.q.match(/f\(x\) = (.*?) \+ b 이고 f⁻¹\((.*?)\) = (−?\d+)/))return n(m[1]+'+b',{x:n(m[3]),b:d.ans[0]})===n(m[2]);const f=d.q.split(' = ')[1];if(m=d.ask.match(/f⁻¹\((−?\d+)\)/))return n(f,{x:d.ans[0]})===n(m[1]);return PT.every(x=>eq(n(f,{x:d.ans[0]*x+d.ans[1]}),x))};
V[206]=d=>{if(/약분/.test(d.ask))return PT.every(x=>eq(n(d.q,{x}),d.ans[0]*x+d.ans[1]));const [l,r]=d.q.split('=');return PT.every(x=>eq(n(l,{x}),n(r,{x,c:d.ans[0],d:d.ans[1]})))};
V[207]=d=>{const f=d.q.split(' = ')[1],[p,q]=d.ans;return Math.abs(n(f,{x:p+1e-7}))>1e5&&Math.abs(n(f,{x:1e8})-q)<1e-5};
V[208]=d=>{let m;if(/정수 x 의/.test(d.ask)){return rng(-40,40).filter(x=>{try{n(d.q,{x});return true}catch(e){if(/neg/.test(e))return false;throw e}}).length==d.ans[0]}if(m=d.q.match(/^x = (.*?) 일 때,  (.*)$/))return eq(n(m[2],{x:n(m[1])}),d.ans[0]);return eq(n(d.q),d.ans[0])};
V[209]=d=>{const f=d.q.split(' = ')[1];let m;if(m=d.ask.match(/f\((−?\d+)\)/))return eq(n(f,{x:n(m[1])}),d.ans[0]);const ok=x=>{try{n(f,{x});return true}catch(e){return false}};const [p,q]=d.ans;return eq(n(f,{x:p}),q)&&ok(p+1)!=ok(p-1)};
}
// ---- 풀이 글 속 숫자 등식 점검: 'A = B = C' 에서 모두 숫자로 계산되는 이웃끼리 같은가, 마지막 답이 들어 있는가
function solChk(d){const bad=[];const s=d.sol.replace(/<sub>.*?<\/sub>[PC]?/g,'§');for(const seg of s.split(/→|,  |, (?![−\d]+\))|:  |: |  \(|이고|이니까|에서|라서|개라서/)){const P=seg.split(/=/).map(t=>t.trim());for(let i=0;i+1<P.length;i++){let a,b;try{a=ev(P[i]);b=ev(P[i+1])}catch(e){continue}if(!eqc(a,b))bad.push(seg.trim())}}return bad}
let fail=0;const RAW=/undefined|NaN|\[object|-\d|−−|\+ −|[^\d]1[a-zα]|\+ 0\b|− 0\b|\(x [+−] \d+\)x|Infinity/;
const [sk,sn]=(process.argv[4]||'0/1').split('/').map(Number);for(const id of Object.keys(app.G).filter((_,i)=>i%sn==sk)){let ok=0,bad=[],sb=new Set,rw=new Map,un=new Set,ab=new Set;if(!V[id]){console.log('검산식 없음',id);fail++;continue}
 for(let t=0;t<NN;t++){const d=app.G[id]();if(process.env.MUT){if(d.choice)d.ans=[d.choice.map(c=>c[0]).find(c=>c!=d.ans[0])];else{const k=d.ineq?1:Math.floor(Math.random()*d.ans.length);d.ans=d.ans.map((a,i)=>i==k?a+1:a)}}let r;try{r=V[id](d)}catch(e){r='ERR '+(e.stack?e.stack.split('\n').slice(0,2).join(' '):e)}if(r===true)ok++;else bad.push([r,d.q,d.ask,JSON.stringify(d.ans)].join(' ¦ '));
  if(!d.choice&&!d.ans.slice(d.ineq?1:0).every(Number.isInteger))bad.push('정수아님 '+d.q);
  const need=d.choice?1:d.in.filter(x=>x[1]!='end').length;if(!d.ineq&&need!=d.ans.length)bad.push('칸 수 '+d.q);
  if(d.choice&&!d.choice.some(x=>x[0]===d.ans[0]))bad.push('보기 없음 '+d.q);
  // 정답 표시 글의 숫자 = ans?
  if(!d.choice&&!d.pair&&d.at&&d.ans.length==1&&!/x[⁰¹²³⁴⁵⁶⁷⁸⁹]*$|²|³/.test(d.at)&&!d.at.replace(/−/g,'-').includes(d.ans[0]))ab.add(d.at+' vs '+d.ans);
  const at=app.ansTxt(d);
  if(!d.choice&&!d.ineq&&d.ans.length>1){const A=ints(at.replace(/[⁰-⁹²³¹]/g,'').replace(/X\{|[;]/g,' '));const so=a=>d.pair?[...a].sort((p,q)=>p-q):a;let good=arr(so(A),so(d.ans))||arr(so(A.map(v=>-v)),so(d.ans))&&d.pair;
   if(!good){let i=0;const str=d.in.map(([l,t])=>l+(t=='end'?'':lit(d.ans[i++]))).join(' ');const xs=str.split('=').map(z=>z.trim()),as=at.split('=').map(z=>z.trim());try{good=xs.length==as.length&&xs.every((z,k)=>z==as[k]||isId(z,as[k]))}catch(e){}
    if(!good)try{good=/계수/.test(d.in[0][0])&&PT.every(x=>eq(n(at,{x}),d.ans[0]*x**d.ans[1]))}catch(e){}
    if(!good)try{const q=/몫  x²/.test(d.in[0][0])?[`x²+${lit(d.ans[0])}x+${lit(d.ans[1])}`,lit(d.ans[2])]:[`x+${lit(d.ans[0])}`,`${lit(d.ans[1])}x+${lit(d.ans[2])}`];const m=at.match(/^몫 (.*?),  나머지 (.*)$/);good=isId(q[0],m[1])&&isId(q[1],m[2])}catch(e){}
    if(!good)ab.add(at+' vs '+JSON.stringify(d.in)+d.ans)}}
  {const sq=z=>String(z).replace(/\s|개|가지|행렬|명/g,'');const tail=sq(d.sol);if(!d.choice&&!tail.includes(sq(at))&&!(d.ans.length==1&&ints(d.sol).includes(d.ans[0]))&&!d.ans.every(a=>ints(d.sol).includes(a)))un.add(at+' ∉ '+d.sol)}for(const x of solChk(d))sb.add(x+' ¦ '+d.q);
  for(const [k,v] of [['q',d.q],['ask',d.ask],['at',at],['sol',d.sol]]){const m=String(v).match(RAW);if(m&&!rw.has(k+m[0]))rw.set(k+m[0],v)}}
 if(process.env.MUT){if(ok)console.log('못 잡음',id,ok);continue}
 if(bad.length||sb.size||rw.size||ab.size||un.size){fail++;console.log(`## ${id} 맞음 ${ok}/${NN}`);bad.slice(0,3).forEach(x=>console.log('  BAD',x));[...sb].slice(0,3).forEach(x=>console.log('  SOL',x));[...rw].slice(0,4).forEach(x=>console.log('  RAW',x.join(' ¦ ')));[...un].slice(0,2).forEach(x=>console.log('  해설에 답 없음',x));[...ab].slice(0,2).forEach(x=>console.log('  AT',x))}}
if(process.env.MUT)process.exit();console.log('개념',Object.keys(app.G).length,'문제 있는 개념',fail);
