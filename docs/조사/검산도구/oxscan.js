const {open}=require('./lib');(async()=>{for(const [app,n] of [...process.argv.slice(2).map(x=>[x])])for(const w of [360,375,430]){
 const p=await open(app,'',w);
 const r=await p.evaluate(()=>{const out=[],B=/[FRLX]\{|undefined|NaN|\}\{/;const chk=(tag,root)=>{const t=root.innerText;if(B.test(t))out.push(tag+' RAW '+t.match(/.{0,15}([FRLX]\{|undefined|NaN|\}\{).{0,25}/)[0]);
   root.querySelectorAll('.st,.res,.formula,.hint,.cname,.mbox,.fl').forEach(e=>{if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline')out.push(tag+' OVER '+e.className+' '+e.scrollWidth+'>'+e.clientWidth+' '+e.innerText.slice(0,40).replace(/\n/g,' '))});
   root.querySelectorAll('.sqrt').forEach(s=>{const a=getComputedStyle(s,'::after');const w=s.getBoundingClientRect().width;if(a.content=='none'||parseFloat(a.height)<1||parseFloat(a.width)<w*0.5)out.push(tag+' ROOT '+s.innerText+' '+a.width+'/'+w)})};
  let q=0,bad=0;for(const id of new Set(OX.map(o=>o.c))){unit=C.find(c=>c.id==id).u.find(uReady);sel=id;oxOf(id).forEach((o,i)=>{S.a[o.id]=i%2?o.a:(o.a=='O'?'X':'O')});render();
   chk('ox'+id,document.getElementById('app'));
   document.querySelectorAll('.oxrow').forEach((r,i)=>{const o=oxOf(id)[i];q++;const h=r.querySelector('.res .h').textContent;const ok=S.a[o.id]==o.a;if(ok!=/맞았어요/.test(h)||(!ok&&!h.endsWith(o.a)))bad++});
   modal=id;render();chk('pop'+id,document.querySelector('.modal'));modal=null}
  render();if(document.documentElement.scrollWidth>innerWidth)out.push('PAGE wide '+document.documentElement.scrollWidth);
  return{q,bad,out}});
 console.log(app,w,r.q,'채점불일치',r.bad,p.errs,r.out.join('\n  '));await p.b.close()}})()
