// The save kept with the Claude account: node tools/true_save.js <game> <out dir>
// Each "device" is its own browser context; the account is one shared store in this script.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [dir,out='/tmp/save_out']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
const DB=new Map();let mode='ok',delay=150;let sets=0;const wait=t=>new Promise(r=>setTimeout(r,t));
async function rpc(op,p,d){await wait(delay);if(mode==='hang')await new Promise(()=>{});if(mode==='err')return{err:'unavailable'};
 if(op==='get')return{d:DB.has(p)?DB.get(p):null,cache:mode==='cache'};if(op==='set'){if(JSON.stringify(d).length>262144)return{err:'invalid_argument'};DB.set(p,d);if(/lists\/save/.test(p))sets++;return{}}if(op==='del'){DB.delete(p);return{}}
 if(op==='list')return{docs:[...DB].filter(([k])=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')),cache:mode==='cache'}}
const FAKE=`(()=>{const go=async(...a)=>{const r=await __rpc(...a);if(r.err)throw{code:r.err};return r};const fz=o=>o&&Object.freeze(o);
const doc=p=>{if(p.split('/').length%2)throw new TypeError('doc path '+p);return{id:p.split('/').pop(),get:async()=>{const r=await go('get',p);return{exists:!!r.d&&true,data:()=>r.d?fz(r.d):undefined,metadata:{fromCache:!!r.cache}}},set:async d=>{await go('set',p,JSON.parse(JSON.stringify(d)))},delete:async()=>{await go('del',p)}}};
const db={doc,collection:p=>{if(!(p.split('/').length%2))throw new TypeError('collection path '+p);return{doc:i=>doc(p+'/'+i),get:async()=>{const r=await go('list',p);return{docs:r.docs.map(([k,v])=>({id:k.split('/').pop(),exists:true,data:()=>fz(v)})),metadata:{fromCache:!!r.cache}}}}}};
window.claude={use:async n=>{await new Promise(r=>setTimeout(r,200));return n==='db'?db:n==='user'?{id:async()=>'u1'}:n==='sample'?async()=>{throw{code:'x'}}:null}}})()`;
const ok=(n,v,x)=>{console.log((v===true?'ok   ':'FAIL ')+n,v===true?'':JSON.stringify(v),x||'')};
const MAIN='data/users/u1/lists/save/main';
s.listen(0,async()=>{const url='http://127.0.0.1:'+s.address().port+'/';const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const errs=[];
const device=async(claude=true)=>{const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});if(claude){await c.exposeFunction('__rpc',rpc);await c.addInitScript(FAKE)}return c};
const open=async(c,settle=true)=>{const g=await c.newPage();g.on('pageerror',e=>errs.push(e.message));await g.goto(url);await g.waitForFunction('window.__june&&__june.S',null,{timeout:30000});if(settle){await g.waitForFunction('__june.cloud.done&&!document.getElementById("loading")',null,{timeout:60000});await g.waitForTimeout(700)}return g};
const J=(g,f)=>g.evaluate('(()=>{const j=__june,S=j.S;return '+f+'})()');const vis=(g,q)=>g.locator(q).isVisible();
const play=(g,love,money)=>g.evaluate(([l,m])=>{const S=__june.S;S.love=l;S.money=m;dispatchEvent(new PointerEvent('pointerdown'));},[love,money]);
const cl=()=>DB.get(MAIN);const wipe=g=>g.evaluate('localStorage.clear();0');
// closing a page saves on the way out: clear the store after it's gone
const lose=async(c,g)=>{await g.close();const k=await c.newPage();await k.goto(url+'assets/manifest.json');await k.evaluate('localStorage.clear()');await k.close()};
const part=process.argv[4]||'123456789';

if(part.includes('1')){DB.clear();const A=await device();let g=await open(A);
ok('new player: asks the name',await vis(g,'#namecard'));await g.fill('#nameFirst','Tom');await g.click('#nameSave');ok('new player: story, first copy sent',(await J(g,'S.intro&&!S.unsure'))&&!!cl());
await play(g,62,123);await g.evaluate(()=>{localStorage.setItem('juneEnhMoves1',JSON.stringify({status:{x:'approved'},own:[]}));__june.S.homeAt=1});await g.evaluate('__june.cloudSync()');ok('play goes up',cl().love===62&&cl().money>=123);
await g.screenshot({path:out+'/new.png'});const seed=cl().seed;
await lose(A,g);g=await open(A);await g.screenshot({path:out+'/back.png'});
ok('lost phone copy: game is back',(await J(g,'S.love>61&&S.money>=123&&S.enh.name==="Tom"&&S.seed==='+seed)),JSON.stringify(await J(g,'[S.love,S.money,S.enh.name]')));
ok('no name question, no story again',!(await vis(g,'#namecard'))&&(await J(g,'S.intro&&!(j.dlg.queue.concat(j.dlg.cur||[])).some(x=>/married|1956/i.test(x.t||""))')),JSON.stringify(await J(g,'j.dlg.cur&&j.dlg.cur.t')));
ok('own moves back',await g.evaluate("JSON.parse(localStorage.juneEnhMoves1).status.x==='approved'"));ok('memories kept apart from the save',await J(g,'S.mems.length>0&&!S.mems.some(m=>!m.text)'),await J(g,'S.mems.length'));
// start over
await g.evaluate("document.getElementById('settings').hidden=false;document.querySelector('[data-tab=save]').click();0");await g.click('#reset');await g.click('#reset2');await g.waitForTimeout(1500);
ok('start over reaches the account',cl().seed!==seed&&cl().love<20&&cl().ended.includes(seed),JSON.stringify([cl().love,cl().ended]));
const s2=cl().seed;await lose(A,g);g=await open(A);ok('and is not undone',(await J(g,'S.seed'))===s2);await g.close();await A.close()}

if(part.includes('2')){DB.clear();const A=await device(),B=await device();let a=await open(A);await a.click('#nameLater');await play(a,40,50);await a.evaluate('__june.cloudSync()');await a.close();
let g=await open(B);ok('second device gets the game',await J(g,'S.love>39&&S.money>=50'));await play(g,55,80);await g.evaluate('__june.cloudSync()');
a=await open(A);ok('first device catches up with the second',await J(a,'S.love>54'),await J(a,'S.love'));ok('no question asked',!(await vis(a,'#savecard')));
await play(a,60,90);await a.evaluate('__june.cloudSync()');await g.evaluate('__june.cloudSync()');ok('open second device follows',await J(g,'S.love>59'));
// both played apart
mode='err';await play(a,70,10);await play(g,65,300);await a.evaluate('__june.cloud.from-=3e5');await g.evaluate('__june.cloud.from-=3e5');await a.evaluate('__june.cloudSync()');ok('offline: says so',/can't be reached/.test(await a.evaluate("(document.getElementById('cloudNote').textContent)")));ok('offline: keeps playing',await J(a,'S.love===70'));
mode='ok';await a.evaluate('__june.cloudSync()');await g.evaluate("dispatchEvent(new PointerEvent('pointerdown'))");await a.waitForTimeout(100);
await a.evaluate("dispatchEvent(new PointerEvent('pointerdown'));0");await a.evaluate('__june.cloudSync()');await g.evaluate('__june.cloudSync()');ok('played on both apart: he picks',await vis(g,'#savecard'));await g.screenshot({path:out+'/pick.png'});
await g.click('#scTakeHere');await g.waitForTimeout(1200);ok('picked this device',cl().love===65&&!(await vis(g,'#savecard')));await a.evaluate('__june.cloudSync()');ok('the other follows',await J(a,'Math.round(S.love)===65'),await J(a,'S.love'));
await A.close();await B.close()}

if(part.includes('3')){DB.clear();const A=await device();let g=await open(A);await g.click('#nameLater');await play(g,62,123);await g.evaluate('__june.cloudSync()');const was=JSON.stringify(cl());
mode='err';await lose(A,g);g=await open(A);ok('lost copy + account unreachable: starts, account copy untouched',(await J(g,'S.unsure===true'))&&JSON.stringify(cl())===was);
mode='cache';await g.evaluate('__june.cloudSync()');ok('an unconfirmed answer changes nothing',JSON.stringify(cl())===was&&await J(g,'S.unsure===true'));
mode='ok';await g.evaluate('__june.cloudSync()');ok('comes back once reachable',await J(g,'S.love>61'));
mode='err';await lose(A,g);g=await open(A);await play(g,16,3);mode='ok';await g.evaluate('__june.cloudSync()');ok('played a fresh one meanwhile: he picks',await vis(g,'#savecard'));await g.click('#scTakeAcct');ok('picked the account',await J(g,'S.love>61')&&(await g.evaluate("!!localStorage['june-enh.save.v1.before']")));
await A.close()}

if(part.includes('4')){DB.clear();const A=await device(false);let g=await open(A);ok('outside Claude: plays as before',await J(g,'S.intro'));ok('outside Claude: says where',/this device only/.test(await g.evaluate("(__june.cloudTick(),document.getElementById('cloudNote').textContent)"))||await g.evaluate("(document.getElementById('settings').hidden=false,document.getElementById('cloudNote').textContent)"));await A.close()}

if(part.includes('5')){DB.clear();const A=await device();let g=await open(A);await g.click('#nameLater');
// a save from before this change (no playedAt, no ended)
await play(g,48,77);await g.evaluate('__june.cloudSync()');await g.close();DB.delete(MAIN);const k=await A.newPage();await k.goto(url+'assets/manifest.json');await k.evaluate("const o=JSON.parse(localStorage['june-enh.save.v1']);delete o.playedAt;delete o.ended;localStorage['june-enh.save.v1']=JSON.stringify(o)");await k.close();
g=await open(A);ok('old save: kept and sent up',(await J(g,'S.love>47'))&&!!cl()&&cl().love>47);
sets=0;await g.evaluate("dispatchEvent(new PointerEvent('pointerdown'));0");await g.evaluate("__june.cloudHide()");await g.waitForTimeout(600);ok('leaving sends it at once',sets===1,sets);await g.waitForTimeout(11000);ok('idle: nothing more is sent',sets===1,sets);
// too big
await J(g,'(S.mems=[...Array(900)].map((_,i)=>({id:"m"+i,text:"x".repeat(400),t:Date.now()-i*1000,layer:"recent",imp:1})),1)');await play(g,50,1);await g.evaluate('__june.cloudSync()');if(cl().love!==50){await g.waitForTimeout(500);await g.evaluate('__june.cloudSync()')}ok('a huge save still fits',cl().love===50&&JSON.stringify(cl()).length<262144&&!JSON.parse(cl().save).mems);
// backup restore
const old=JSON.stringify(Object.assign(JSON.parse(await g.evaluate('JSON.stringify(__june.S)')),{love:33,mems:[]}));await play(g,51,1);await g.evaluate('__june.cloudSync()');
await g.evaluate(t=>{document.getElementById('paste').value=t;document.getElementById('restorePaste').click()},old);await g.waitForTimeout(1200);ok('a restored backup wins',Math.round(cl().love)===33&&await J(g,'Math.round(S.love)===33'),cl().love);await A.close()}
// the account comes back empty (a plan that stopped keeping things): her memories go up again instead of being dropped
if(part.includes('9')){DB.clear();mode='ok';const A=await device();let g=await open(A);await g.fill('#nameFirst','Tom').catch(()=>{});await g.click('#nameSave').catch(()=>{});
await g.evaluate("__june.addMemory?__june.addMemory('His favorite pie is cherry.',6,'june'):__june.mems().push({id:'pie1',text:'His favorite pie is cherry.',imp:6,t:Date.now(),by:'june',layer:'sig'});__june.S.love=61;dispatchEvent(new PointerEvent('pointerdown'))");await g.evaluate('__june.cloudSync()');
await g.waitForTimeout(800);await g.close();DB.clear();g=await open(A);await g.waitForTimeout(2500);
ok('empty account: memories kept',await J(g,"j.mems().some(m=>/pie is cherry/.test(m.text))"));ok('empty account: love kept',await J(g,'Math.round(S.love)===61'));ok('empty account: sent up again',[...DB.values()].some(v=>/pie is cherry/.test(v.text||'')));}
ok('no page errors',errs.length===0||errs);await b.close();s.close();process.exit()});
