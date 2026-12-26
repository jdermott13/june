const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=(process.argv[2]||'/home/user/enh/game'),out=process.argv[3]||'/tmp/true_out';fs.mkdirSync(out,{recursive:true});const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const FAKE=`window.__P=[];window.__mode='ok';window.__say=null;window.claude={use:async n=>n!=='sample'?null:async(input,o)=>{const t=input;const k=t.includes('WHAT HE JUST DID')?'react':t.includes('Decide what June does next')?'think':t.includes('Plan June')?'plan':t.includes('game was closed')?'catch':t.includes('says now:')?'chat':'other';__P.push({k,t});
 await new Promise((r,no)=>{setTimeout(r,k==='react'&&__mode==='slow'?20000:400);o&&o.signal&&o.signal.addEventListener('abort',()=>no(new Error('abort')))});if(k==='react'&&__mode==='err')throw{code:'rate_limited'};
 return{text:JSON.stringify(k==='think'?{thought:window.__th||'The radio sounds sweet.',do:'stay',minutes:20,say:window.__say||[],remember:null}:k==='plan'?{blocks:[{from:'08:00',to:'09:30',do:'dishes'},{from:'14:00',to:'16:30',do:'sewing'}],note:'A quiet morning of chores.'}:k==='react'?{beats:[{face:'beaming',say:'AI one.'},{face:'bashful',say:'AI two.'}],back:[{face:'happy',say:'AI back.'}]}:{beats:[{face:'happy',gesture:'none',say:'Chat reply.'}],action:'none',love:0})}}};`;
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const g=await c.newPage();const errs=[];g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>{if(/reaction/.test(m.text()))errs.push(m.text())});
await g.addInitScript(FAKE);const J=f=>g.evaluate('(()=>{const j=__june,S=j.S;return '+f+'})()');const W=t=>g.waitForTimeout(t);
const ok=(n,v,x)=>console.log((v===true?'ok   ':'FAIL ')+n,v===true?'':JSON.stringify(v),x||'');const kinds=()=>g.evaluate("__P.map(p=>p.k).join(',')");
await g.goto('http://127.0.0.1:'+s.address().port+'/?fast');await g.waitForFunction('window.__june&&__june.S');await W(1500);
await g.fill('#nameFirst','Tom');await g.click('#nameSave');
const at=async(h,m=0)=>{await g.evaluate(([h,m])=>{const S=__june.S;let d=new Date(Date.now()+S.shift*36e5+S.debugOffset);let add=h*60+m-d.getHours()*60-d.getMinutes();if(add<0)add+=1440;let t;do{t=new Date(+d+add*6e4);if(t.getDay()>0&&t.getDay()<6)break;add+=1440}while(1);S.debugOffset+=add*6e4},[h,m])};
await at(9);await W(1500);await at(14,0);await J('(S.homeAt=Date.now()+S.debugOffset-3*36e5,S.love=60,S.dev.wx="clear",1)');
await J('(j.dlg.queue=[],j.dlg.cur=null,1)');
// her place: make sure of it
await J('(j.brain().cur={act:"magazine",view:"living_couch",spot:"sit",from:Date.now()+S.debugOffset-6e5,until:Date.now()+S.debugOffset+36e5,by:"t"},j.brain().pos=null,j.brain().lastWith=0,1)');
await g.evaluate("__P.length=0;__june.goTo('kitchen_stove')");await W(600);
await W(3000);await J('(j.dlg.queue=[],j.dlg.cur=null,S.log=[],1)');await g.evaluate('__P.length=0');
const N=await J('j.man.order.length');for(let i=0;i<N;i++){await g.evaluate('__june.step(1)');await W(700)}
await W(2500);
ok('paging the rooms: no think, no greeting',!(await g.evaluate("__P.some(p=>/HAPPENED: (He|You went)/.test(p.t))"))&&(await J('!j.log().some(e=>e.r==="she")')),await kinds()+JSON.stringify(await J('j.log()')));
await g.evaluate("__june.goTo('living_couch')");await W(1000);ok('quiet at first',await J('!j.dlg.cur'));await W(1200);ok('greets after a moment',await J('!!j.dlg.cur'),await J('j.dlg.cur&&j.dlg.cur.t'));
await W(6500);const ent=()=>g.evaluate("__P.map(p=>(p.t.match(/HAPPENED: (.{0,45})/)||[])[1])");const nE=async()=>(await ent()).filter(x=>/^He came into/.test(x)).length;ok('settled: one he-came-in',(await nE())===1,JSON.stringify(await ent()));
fs.writeFileSync(out+'/think.txt',await g.evaluate("(__P.find(p=>p.k==='think')||{}).t||''"));
await g.evaluate("__june.goTo('dining')");await W(1500);await g.evaluate("__june.goTo('living_couch')");await W(7000);ok('back soon: not news',(await nE())===1,JSON.stringify(await ent()));
await W(26000);await g.evaluate("__june.goTo('dining')");await W(24000);ok('left for real: he_left think',(await ent()).some(x=>/^He went to another/.test(x)),JSON.stringify(await ent()));

ok('no page errors',errs.length===0||errs);await g.screenshot({path:out+'/end.png'});await b.close();s.close()});
