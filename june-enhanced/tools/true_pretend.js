// Pretend days leave the real game alone; Restore and Start over bring the right furniture; storage tidy: node tools/true_pretend.js <game>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=process.argv[2],T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
const DB=new Map(),log=[];
async function rpc(op,p,d){await new Promise(r=>setTimeout(r,60));if(op!='get'&&op!='list')log.push(op+' '+p);if(op==='get')return{d:DB.get(p)||null};if(op==='set'){DB.set(p,d);return{}}if(op==='del'){DB.delete(p);return{}}return{docs:[...DB].filter(([k])=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/'))}}
const FAKE=`(()=>{const go=(...a)=>__rpc(...a);const doc=p=>({id:p.split('/').pop(),get:async()=>{const r=await go('get',p);return{exists:!!r.d,data:()=>r.d||undefined,metadata:{}}},set:async d=>{await go('set',p,JSON.parse(JSON.stringify(d)))},delete:async()=>{await go('del',p)}});
const db={doc,collection:p=>({doc:i=>doc(p+'/'+i),get:async()=>{const r=await go('list',p);return{docs:r.docs.map(([k,v])=>({id:k.split('/').pop(),exists:true,data:()=>v})),metadata:{}}}})};
window.__asks=[];const sample=()=>new Promise((ok,no)=>__asks.push({ok,no}));window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'u1'}:n==='sample'?sample:null}})()`;
let bad=0;const ok=(n,v,x)=>{if(v!==true)bad++;console.log((v===true?'ok   ':'FAIL ')+n,v===true?'':JSON.stringify(v),x||'')};
s.listen(0,async()=>{const url='http://127.0.0.1:'+s.address().port+'/?fast';const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const errs=[];
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.exposeFunction('__rpc',rpc);await c.addInitScript(FAKE);const reqs=[];
const open=async()=>{const g=await c.newPage();g.on('pageerror',e=>errs.push(e.message));g.on('request',r=>reqs.push(r.url()));await g.goto(url);await g.waitForFunction('window.__june&&__june.S&&__june.cloud.done&&!document.getElementById("loading")',null,{timeout:60000});await g.waitForTimeout(700);return g};
let g=await open();const J=f=>g.evaluate('(()=>{const j=__june,S=j.S;return '+f+'})()'),W=t=>g.waitForTimeout(t);
const pick=(id,re)=>g.evaluate(([id,re])=>{const e=document.getElementById(id);e.value=[...e.options].find(o=>new RegExp(re,'i').test(o.textContent)).value;e.onchange()},[id,re]);
const real=()=>g.evaluate('document.getElementById("dReal").onclick()'),shut=()=>g.evaluate('document.querySelectorAll("#namecard,#dev,#settings").forEach(e=>e.hidden=true)');
ok('old drawings not loaded at start',!reqs.some(u=>/sheet[0-6]\.png|sheet_(rummy|tease|counter|v4)/.test(u)),reqs.filter(u=>/\.png/.test(u)).length+' pictures');
await shut();
await g.evaluate(()=>{const S=__june.S,n=Date.now();S.intro=true;S.enh.name='Tom';S.love=70;S.money=50;S.playedAt=n;S.log=[{t:n-6e5,r:'he',x:'I love your pancakes.'}];S.mems.push({id:'r1',layer:'recent',text:'Tom loves my pancakes',imp:5,t:n-36e5,day:'y',when:'x',by:'june'});});
await g.evaluate('__june.cloudSync()');await rpc('set','data/users/u1/r1',JSON.parse(await J('JSON.stringify(S.mems.find(m=>m.id==="r1"))')));log.length=0;
const snap=()=>J('JSON.stringify([S.log,S.mems.map(m=>m.id).sort(),S.love,Math.floor(S.money),S.xmas||null,S.home||{},S.view,S.hol&&S.hol.said])');const before=await snap();
for(const [n,go] of [['nine days on',async()=>{for(let i=0;i<9;i++)await g.evaluate('document.querySelector(\'[data-t="1440"]\').onclick()')}],['New Year\'s Eve',()=>pick('dDay',"new year's eve")],['Christmas Day',()=>pick('dDay','christmas (day|morning)')],['away four days',()=>pick('dAway','4 days')],['to the evening',()=>g.evaluate('(()=>{const e=document.getElementById("dJump");e.value=[...e.options].filter(o=>o.value)[4].value;e.onchange()})()')]]){
 await go();await W(900);await shut();if(n[0]==='n')await g.screenshot({path:'/tmp/pretend.png'});
 ok(n+': pretending',await J('!!S.pretend&&!!j.realSave()&&!document.getElementById("dReal").hidden'));
 await g.evaluate(()=>{const S=__june.S,t=Date.now()+S.debugOffset;S.log=(S.log||[]).concat([{t,r:'he',x:'PRETEND'}]);S.love=5;S.money=999;S.home={x:1};__june.mems();S.mems.push({id:'v1',layer:'recent',text:'PRETEND',imp:2,t,day:'x',when:'x',by:'june'});});
 await g.evaluate('__june.tidy();__june.cloudSync();window.dispatchEvent(new Event("pagehide"));0');await W(400);
 await real();await W(700);await shut();const a=await snap();ok(n+': the real game is back as it was',a===before||[before,a]);ok(n+': no sign of pretending',await J('!S.pretend&&!S.debugOffset&&!j.realSave()'));}
ok('the account never saw the pretend game',!JSON.stringify([...DB]).includes('PRETEND')&&!log.some(l=>/^del/.test(l))||log);
// pretending, app closed, opened again
await pick('dDay','valentine');await W(400);await g.close();g=await open();await shut();ok('still pretending after reopening',await J('!!S.pretend'));
const withHer=async()=>{await J('(S.view=j.planNow().view,1)');await g.waitForFunction('__june.ctx().here',null,{timeout:30000});await g.evaluate('__asks.length=0;0')};await pick('dJump','noon');await shut();await withHer();await g.evaluate('void __june.chatSend("hello there")');await W(600);const asked=await g.evaluate('__asks.length');
await real();await W(300);await g.evaluate('__asks.forEach(a=>a.ok({text:"LATE ANSWER"}));0');await W(600);ok('a late answer from the pretend day is dropped',asked>0&&await J('!JSON.stringify(S).includes("LATE ANSWER")&&!JSON.stringify(j.dlg).includes("LATE ANSWER")'),asked+' asked');
ok('back after reopening',(await J('S.love'))>60);
await withHer();await g.evaluate('void __june.chatSend("hello again")');await W(600);ok('she can be talked to again',(await g.evaluate('__asks.length'))>0);await g.evaluate('__asks.forEach(a=>a.no({code:"x"}));0');
// a pretend day lost its real copy's twin: only the main save cleared
await pick('dDay','valentine');await W(300);await g.goto(url.replace('?fast','')+'assets/manifest.json');await g.evaluate('localStorage.removeItem("june-enh.save.v1")');await g.close();g=await open();ok('main save lost while pretending: the real one is used',await J('!S.pretend&&S.love>60'));await shut();
// restore and start over while pretending, furniture
const bg=()=>J('JSON.stringify(j.man.rooms.living_couch.bg)'),plain=await bg();const id=await g.evaluate('Object.keys(SHOP_HOME).find(k=>/tv|tele/i.test(k))');
await g.evaluate(id=>{const S=__june.S,k=S.home;S.home={[id]:{at:0,in:1,said:1}};window.__bk=JSON.stringify(S);S.home=k},id);await pick('dDay','valentine');await W(300);
await g.evaluate('document.getElementById("paste").value=__bk;document.getElementById("restorePaste").onclick()');await W(1500);const tv=await bg();ok('restore while pretending: her TV is there, real time',tv!==plain&&await J('!S.pretend&&!S.debugOffset&&!j.realSave()'));
await g.evaluate('document.getElementById("reset2").onclick()');await W(800);ok('start over: the first furniture',await bg()===plain);ok('start over: account has the new game',await J('S.love<60'));await shut();
// what earlier pretending left behind is mended, real things stay
await g.evaluate(()=>{const S=__june.S,n=Date.now(),y=new Date().getFullYear();S.log=[{t:n-5e6,r:'he',x:'REAL'},{t:n+5e7,r:'he',x:'FUTURE'},{t:n-300*864e5,r:'he',x:'OLD'}];S.mems.push({id:'f1',layer:'recent',text:'FUTURE',imp:2,t:n+5e8,day:'x',when:'x',by:'june'},{id:'k1',layer:'recent',text:'REAL',imp:2,t:n-5e6,day:'x',when:'x',by:'june'});S.xmas={y,trim:3,top:'star',gift:null,hers:0,his:0,sw:null,hello:{alone:1}};__june.mendTimes()});
const m=await J('JSON.stringify([S.log.map(l=>l.x),S.mems.map(m=>m.id),S.xmas])');const M=JSON.parse(m),nd=new Date();ok('mended',M[0].join()==='REAL'&&!M[1].includes('f1')&&M[1].includes('k1')||M);if(nd.getMonth()===11&&nd.getDate()<24)ok('tree waits to be trimmed again',M[2].trim===0||M[2]);
await g.evaluate('__june.S.xmas={y:new Date().getFullYear(),trim:3,top:"angel",gift:"x",hers:0,his:0,sw:null,hello:{}};__june.mendTimes()');ok('a tree trimmed together stays',await J('S.xmas.trim===3&&S.xmas.top==="angel"'));
// storage
await g.waitForFunction('window.JunePacks&&JunePacks.index()');const n=await g.evaluate(async()=>{const x=await JunePacks.index();const os=Object.keys(x.outfits).filter(o=>/easter|july|valentine|birthday|anniv|newyear|thanks/i.test(o)),put=JuneStage.textPut;const f=o=>Object.values(x.outfits[o].parts)[0].f,K=o=>'pack|'+f(o);await put(K(os[0]),'aa');await put(K(os[1]),'bb');const d=Math.floor(Date.now()/864e5);const w={};os.forEach(o=>w[o]=d);w[os[0]]=d-30;w[os[1]]=d-10;localStorage.setItem('june-enh.worn.v1',JSON.stringify(w));const k=await JunePacks.tidy();return[k,await JuneStage.textGet(K(os[0])),await JuneStage.textGet(K(os[1]))]});
ok('unworn for 30 days: removed; 10 days: kept',n[0]>=1&&!n[1]&&n[2]==='bb'||n);
ok('page errors',errs.length===0||[...new Set(errs)]);console.log(bad?bad+' FAILED':'ALL OK');await b.close();s.close()});
