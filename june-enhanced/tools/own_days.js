// Whole days without Claude, a used-up limit, a slow Claude, and Claude coming back. node tools/own_days.js <game dir> <part: off|limit|date|save>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=process.argv[2],part=process.argv[3]||'off';const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const FAKE=`window.__P=[];window.__mode='ok';window.__dl=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{if(window.__dlno)throw{code:'declined'};__dl.push(o)}}:n!=='sample'?null:async(t,o)=>{__P.push(o&&o.modelTier);
 if(__mode==='limit')throw{code:'rate_limited',reason:'usage_limit'};if(__mode==='short')throw{code:'rate_limited'};if(__mode==='no')throw{code:'not_granted'};await new Promise((r,no)=>{if(__mode!=='hang')setTimeout(r,300);o&&o.signal&&o.signal.addEventListener('abort',()=>no(new Error('abort')))});
 return{text:JSON.stringify(t.includes('says now:')?{beats:[{face:'happy',gesture:'none',say:'Claude says hello.'}],action:'none',love:0}:t.includes('WHAT HE JUST DID')?{beats:[{face:'happy',say:'Claude reacts.'}]}:{thought:'A thought by Claude.',do:'stay',minutes:20,say:[],remember:null,blocks:[],diary:[],greeting:''})}}};`;
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const g=await c.newPage();const errs=[];g.on('pageerror',e=>errs.push(e.stack.slice(0,300)));g.on('console',m=>{if(/own words|reaction/.test(m.text()))errs.push(m.text())});
if(part==='limit'||part==='save')await g.addInitScript(FAKE);else await g.addInitScript('window.__noclaude=1');
const W=t=>g.waitForTimeout(t),E=(f,a)=>g.evaluate(f,a),ok=(n,v)=>console.log((v===true?'ok   ':'FAIL ')+n,v===true?'':JSON.stringify(v));
await g.goto('http://127.0.0.1:'+s.address().port+'/?fast');await g.waitForFunction('window.__june&&__june.S');
if(part!=='limit'&&part!=='save')await E(()=>{window.claude={use:async()=>null}});
await W(2500);ok('asks his name',await g.locator('#namecard').isVisible());await g.fill('#nameFirst','Tom');await g.click('#nameSave');
await E(async()=>{await JuneOwn.words();const S=__june.S;let d=new Date(Date.now()+S.shift*36e5);let add=7*60+30-d.getHours()*60-d.getMinutes()+1440;while(new Date(+d+add*6e4).getDay()!==2)add+=1440;S.debugOffset+=add*6e4;S.homeAt=Date.now()+S.debugOffset-36e5;S.love=45;S.dev.wx='clear';S.seen.dated=1;__june.brain().awayFrom=0;__june.brain().plan=null;S.dlgx=1});
const quiet=()=>E('__june.dlg.queue=[];__june.dlg.cur=null;1');
const say=async m=>{if(part==='off')await E('__june.goTo(__june.plan().view);__june.at.snap();1');await quiet();const before=await E('(__june.S.log||[]).length');await E(m=>{__june.chatSend(m)},m);await W(1900);return E(()=>({t:[__june.dlg.cur&&__june.dlg.cur.t].concat(__june.dlg.queue.map(q=>q.t)),why:JuneOwn.ask.last&&JuneOwn.ask.last.j.why,act:JuneOwn.ask.last&&JuneOwn.ask.last.j.action}))};
if(part==='off'){
 // a day in jumps of 40 minutes: her plan, thoughts, moods; he follows her about and talks to her now and then
 const M=['good morning','how did you sleep','what are you doing','you look beautiful','tell me a joke','can i hug you','what are your plans today',"what's for supper",'turn on the radio','my favorite pie is cherry','i had a long day','sit down','i love you','what is my favorite pie','do you remember my favorite pie','good night'];let k=0;const seen=[];
 for(let i=0;i<24;i++){await E(()=>{const S=__june.S;S.debugOffset+=40*6e4;S.lastSeen=Date.now()+S.debugOffset;__june.at.snap();});await quiet();
  const v=await E('__june.plan().view');await E(v=>{__june.goTo(v)},v);await E('__june.at.snap();1');await W(700);
  await E("(()=>{const B=__june.brain();if(B.cur)B.cur.until=0;return __june.think(['activity_done','quiet','he_entered','need_bored'][Math.floor(Math.random()*4)])})()");await W(250);
  const q=await E('({t:[__june.dlg.cur&&__june.dlg.cur.t].concat(__june.dlg.queue.map(q=>q.t)),at:__june.at.fmtTime(__june.at.juneDate(__june.at.clock())),a:__june.plan().act,th:(__june.brain().thoughts.slice(-1)[0]||{}).text})');console.log(`${q.at} [${q.a}] thinks: ${q.th}${q.t[0]?'  SAYS: '+q.t.filter(Boolean).join(' / '):''}`);
  if(i%3!==1&&k<M.length){const r=await say(M[k]);console.log(`     Tom: ${M[k++]}\n     June: ${r.t.filter(Boolean).join(' / ')}  {${r.why}}`)}}
 const P=await E('__june.brain().plan');ok('she made a plan',!!P&&P.blocks.length>=4||P);console.log(P&&P.blocks.map(b=>`${b.from/60|0}:${b.from%60} ${b.act}`).join(', '),'|',P&&P.note);
 ok('remembers his pie',await E("__june.mems().some(m=>/pie is cherry/.test(m.text))"));
 // away nine hours
 const n0=await E('__june.mems().length');await E(async()=>{const S=__june.S;S.debugOffset+=9*36e5;__june.brain().awayFrom=S.lastSeen;S.lastSeen=Date.now()+S.debugOffset;await __june.catchUp()});await W(300);console.log(await E("__june.mems().slice(-2).map(m=>m.text).join('\\n')+'\\nHELLO: '+(__june.brain().greetLine||(__june.dlg.cur||{}).t)"));ok('catch-up kept',await E('__june.mems().length')>n0);
 // the night diary
 await E(()=>{const S=__june.S;S.debugOffset+=20*36e5});await E(()=>{const j=__june,t=Date.now()+j.S.debugOffset-26*36e5;['He told me about the big meeting.','We did the crossword and I got four of them.','He kissed me at the sink. I dropped a cup.'].forEach((x,i)=>{const m=j.addMem(x,4+i);m.t=t+i;m.day=j.at.dayOf(t)})});await E('__june.tidy()');await W(300);console.log(await E("__june.mems().filter(m=>m.by==='diary').map(m=>m.text).slice(-2).join('\\n')"));ok('diary',await E("__june.mems().some(m=>/^Diary/.test(m.text))"));
 const bad=await E("[...__june.brain().thoughts.map(t=>t.text),...__june.mems().map(m=>m.text),...(__june.S.log||[]).map(l=>l.x)].filter(t=>/undefined|NaN|\\{|\\}|\\/\\/|\\[object/.test(t))");ok('no leftover marks',bad.length===0||bad);
 await E('JuneOwn.status()');ok('status says so',/reached here/.test(await g.textContent('#chatStatus'))||await g.textContent('#chatStatus'));}
if(part==='limit'){
 await E(()=>{const S=__june.S;S.debugOffset+=7*36e5;__june.goTo(__june.plan().view);__june.at.snap()});await W(800);
 let r=await say('hello');ok('Claude answers while he can',r.t[0]==='Claude says hello.'||r);
 await E("__mode='limit'");const n=await E('__P.length');r=await say('how are you');ok('limit reached: her own words at once',!!r.t[0]&&r.t[0]!=='Claude says hello.'&&/howareyou/.test(r.why)||r);
 r=await say('tell me a joke');ok('Claude not asked again while he rests',await E('__P.length')===n+1||[n,await E('__P.length')]);ok('status tells when',/tried again at/.test(await g.textContent('#chatStatus'))||await g.textContent('#chatStatus'));
 await quiet();await E('__june.doAction("hug")');await W(300);ok('a hug: scripted at once',await E('!__june.reacting&&!!__june.dlg.cur&&!/Claude/.test(__june.dlg.cur.t)'));
 await E("__mode='ok';__june.S.own.rest.until=Date.now()-1");r=await say('hi again');ok('Claude back after the rest',r.t[0]==='Claude says hello.'||r);
 const n2=await E('__P.length');await E("__june.think('quiet')");await W(500);ok('thoughts still her own, to save him',await E('__P.length')===n2);
 await E('__june.S.own.limitAt=0');await E("__june.think('quiet')");await W(700);ok('later his thoughts again',await E('__P.length')===n2+1);
 await E("__mode='hang'");await quiet();const t0=Date.now();await E(()=>{__june.chatSend('good night')});await g.waitForFunction('!__june.dots&&__june.dlg.cur',null,{timeout:40000});const dt=Date.now()-t0;ok('a silent Claude: own words after 25 s',dt>24000&&dt<30000||dt);
 await E("__mode='no'");await say('hello');r=await say('thank you');ok('not allowed: own words',/thanks/.test(r.why)||r);ok('status: not allowed',/wasn't allowed/.test(await g.textContent('#chatStatus')));
 await E("JuneOwn.link.gone='';__mode='ok'");await g.evaluate("(()=>{const e=document.getElementById('ownWords');e.value='own';e.onchange()})()");const n3=await E('__P.length');await say('hello');ok('set to the game itself: Claude never asked',await E('__P.length')===n3);}
if(part==='save'){
 await E("__june.S.love=33;document.getElementById('backup').onclick()");await W(200);ok('backup through Claude',await E("__dl.length===1&&JSON.parse(__dl[0].data).love===33"));ok('says so',/ready/.test(await g.textContent('#note')));
 await E("__dlno=1;document.getElementById('backup').onclick()");await W(200);ok('declined: says so, shows the code',/No file/.test(await g.textContent('#note'))&&await E("JSON.parse(document.getElementById('paste').value).v===1"));
 const f=await E('__dl[0].data');await E('__june.S.love=5');await g.evaluate(d=>{document.getElementById('paste').value=d;document.getElementById('restorePaste').onclick()},f);await W(200);ok('restored',await E('Math.round(__june.S.love)===33')||await E('__june.S.love'));ok('no leftovers in the save',await E("!('movesBak' in __june.S)"));}
if(part==='date'){
 await E(()=>{const S=__june.S;S.debugOffset+=11.2*36e5+4*864e5;S.money=200;S.love=70;__june.goTo(__june.plan().view);__june.at.snap()});await W(1500);
 let r=await say("let's go out tonight");console.log(r);await quiet();r=await say('the diner');console.log(r);await g.waitForFunction("__june.S.date&&__june.S.date.phase==='at'",null,{timeout:60000}).catch(()=>{});ok('out on the date',await E("!!(__june.S.date&&__june.S.date.phase==='at')"));await W(1500);
 for(const m of ['this place is nice','kiss me','what are you doing','wave to the waitress','i love you','you look sexy','what do you want to do','give me a bite','the pie here is great',"let's go home"]){await quiet();await E(m=>{__june.dateChat(m)},m);await W(1700);console.log('Tom:',m,'\n   June:',(await E('[__june.dlg.cur&&__june.dlg.cur.t].concat(__june.dlg.queue.map(q=>q.t)).filter(Boolean)')).join(' / '),'{'+(await E('JuneOwn.ask.last.j.why'))+'} body='+(await E('JuneOwn.ask.last.j.body')))}}
ok('no errors',errs.length===0||errs);await b.close();s.close()});
