const {chromium,devices}=require('playwright');
const ROOT=process.env.ROOT||require('path').resolve(__dirname,'../../..');
exports.open=async(app,q='',w=375,h=720)=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:w<760,hasTouch:w<760});
 await c.route(/^https?:/,r=>r.abort());   // 바깥으로 아무것도 안 보냄
 const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.addInitScript(()=>{for(const k of ['prehigh-reg-v1','h1-reg-v1'])localStorage.setItem(k,JSON.stringify({id:'t',sent:false,me:{uid:'t',kind:'학생'}}))});
 await p.goto('file://'+ROOT+'/Cheon-R-'+app+'.html'+q);p.b=b;return p};
