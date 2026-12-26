// Clicks every control in Settings and Dev mode: node tools/menus_test.js <game> <out dir>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [dir,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,acceptDownloads:true});const g=await c.newPage();const errs=[];g.on('pageerror',e=>errs.push(e.message));
const url='http://127.0.0.1:'+s.address().port+'/index.html?fast';
const ok=(n,v)=>console.log((v===true?'ok   ':'FAIL ')+n,v===true?'':JSON.stringify(v));
const S=f=>g.evaluate('(()=>{const S=__june.S;return '+f+'})()');const vis=q=>g.locator(q).isVisible();
const go=async()=>{await g.goto(url);await g.waitForFunction('window.__june&&__june.S',null,{timeout:20000});await g.waitForFunction("!document.getElementById('loading')||document.getElementById('loading').hidden",null,{timeout:30000}).catch(()=>{});await g.waitForTimeout(800)};
const gear=async()=>{const r=await g.locator('#screen').boundingBox();await g.mouse.click(r.x+171/180*r.width,r.y+10/320*r.height);await g.waitForTimeout(150)};
const tab=(m,t)=>g.click(`#${m} [data-tab=${t}]`);const shot=(m,n)=>g.screenshot({path:`${out}/${n}.png`});
await go();if(await vis('#namecard'))await g.click('#nameLater');
{const r=await g.locator('#screen').boundingBox();await g.mouse.click(r.x+95/180*r.width,r.y+10/320*r.height);await g.waitForTimeout(300);await shot('','money_tap');}
await gear();ok('gear opens settings',await vis('#settings'));
const fit=async m=>g.evaluate(m=>{const k=document.querySelector('#'+m+' .panes');return [k.scrollHeight,k.clientHeight,k.scrollWidth,k.clientWidth]},m);
for(const t of ['june','cal','sound','save']){await tab('settings',t);await shot('','set_'+t);const f=await fit('settings');ok('settings '+t+' fits without scrolling',f[0]<=f[1]&&f[2]<=f[3]||f)}
ok('erase hidden until asked',!(await vis('#reset2')));
await tab('settings','june');await g.fill('#nameIn','Tom');await g.press('#nameIn','Enter');await g.locator('#nameIn').blur();ok('name',await S('S.enh.name==="Tom"'));
await g.click('#bubbleOn');ok('bubble off',await S('S.brain.bubble===false'));await g.click('#bubbleOn');
await g.fill('#budget','0');ok('budget 0 = Off',(await g.textContent('#budgetVal'))==='Off'&&await S('S.brain.limit===0'));await shot('','budget_off');await g.fill('#budget','100');ok('budget 100',await S('S.brain.limit===100'));
for(const [o,p,x] of [['#openMind','#mind','#mindClose'],['#openPersona','#persona','#psClose'],['#openBody','#bodylab','#blClose']]){await g.click(o);await g.waitForTimeout(o==='#openBody'?6000:200);ok(o,await vis(p)&&!(await vis('#settings')));await shot('',p.slice(1));
 if(p==='#mind'){await S('S.enh.chat=[{r:"h",t:"hi"}]');await g.click('#chatClear');ok('clear chat',await S('S.enh.chat.length===0'))}
 if(p==='#bodylab'){await g.fill('#blPhys','1.5');ok('body movement',await S('S.enh.phys===1.5'));await g.fill('#blPhys','0.5');ok('no approve row on a base move',!(await vis('#blDraftRow')));ok('no test motions listed',await g.evaluate("![...document.querySelectorAll('#blMove option')].some(o=>o.value.startsWith('d:'))"));
  const own=await g.evaluate("(()=>{const o=[...document.querySelectorAll('#blMove option')].find(o=>JuneMotion.byName[o.value.slice(2)]&&JuneMotion.byName[o.value.slice(2)].recipe);return o&&o.value})()");await g.selectOption('#blMove',own);ok('approve row on her own move',await vis('#blDraftRow'))}
 await g.click(x);await gear()}
await tab('settings','cal');let sh=await S('S.shift');await g.click('#shiftUp');ok('+1h',await S('S.shift')===sh+1);await g.click('#shiftDown');ok('-1h',await S('S.shift')===sh);
await g.selectOption('#season','winter');ok('season',await S('S.season==="winter"'));await g.selectOption('#season','');
await g.selectOption('#dayOff','5');ok('day off',await S('S.dates.dayOff===5'));
await g.selectOption('#birthdayM','2');await g.selectOption('#birthdayD','31');ok('birthday clamps',await S('JSON.stringify(S.hol.own.birthday)==="[2,28]"'));await g.selectOption('#anniversaryM','3');ok('anniversary',await S('S.hol.own.anniversary[0]===3'));
await tab('settings','sound');await g.click('#sndOn');ok('sound',await S('S.snd.on===true'));await g.fill('#sndMusic','0.3');await g.fill('#sndFx','0.2');ok('volumes',await S('S.snd.music===0.3&&S.snd.fx===0.2'));
await tab('settings','save');const [d]=await Promise.all([g.waitForEvent('download'),g.click('#backup')]);const f=out+'/b.json';await d.saveAs(f);ok('backup',JSON.parse(fs.readFileSync(f)).v===1);
await S('S.money=1');await g.setInputFiles('#restoreFile',f);await g.waitForTimeout(300);ok('restore file',await S('S.money>1'));
const old=JSON.parse(fs.readFileSync(f));old.enh.sprites=true;old.enh.off=true;old.brain.off=true;await g.click('details summary');await g.fill('#paste',JSON.stringify(old));await g.click('#restorePaste');ok('restore code + old switches',await S('S.enh.off===false&&!("sprites" in S.enh)&&S.brain.off===false&&S.brain.limit===0')&&await g.textContent('#note')==='Restored.');
await S('S.brain.limit=100');
await g.click('#openDev');ok('dev opens',await vis('#dev')&&!(await vis('#settings')));
ok('real time button hidden on the real clock',!(await vis('#dReal')));
for(const t of ['time','june','test']){await tab('dev',t);const f=await fit('dev');ok('dev '+t+' fits',f[0]<=f[1]&&f[2]<=f[3]||f)}
await tab('dev','time');const off=()=>S('S.debugOffset');let o=await off();
for(const [t,m] of [['60',60],['10',10],['-60',-60],['1440',1440]]){await g.click(`#dev [data-t="${t}"]`);const n=await off();ok('time '+t,Math.abs(n-o-m*6e4)<1000);o=n}
for(const [v,h] of [['420',7],['1050',17],['1380',23],['720',12]]){await g.selectOption('#dJump',v);const n=await off();ok('skip to '+v,n>o&&n-o<=864e5&&new RegExp('^\\w+ '+(h%12||12)+':').test(await g.textContent('#dTime'))||[n-o,await g.textContent('#dTime')]);o=n}
const days=await g.evaluate("document.querySelectorAll('#dDay option').length");let bad=[];for(let i=0;i<days-1;i++){await g.selectOption('#dDay',''+i);const l=await g.textContent('#dTime');if(!l)bad.push(i);if(i===1)console.log('     day 1:',l)}ok(days-1+' pretend days',bad.length===0);await g.selectOption('#dDay','2');
for(const w of ['clear','rain','snow','']){await g.selectOption('#dWx',w);ok('weather '+w,await S('(S.dev.wx||"")===`'+w+'`'))}
await shot('','dev_time');await g.selectOption('#dAway','48');ok('away 2 days = pouty',await S('S.mood&&S.mood.kind==="pouty"'));await g.selectOption('#dAway','96');ok('away 4 days = anxious',await S('S.mood&&S.mood.kind==="anxious"'));
await g.click('#dReal');ok('real time',await off()===0&&!(await vis('#dReal')));
await tab('dev','june');await g.fill('#dLove','90');ok('love',await S('S.love===90')&&/Head/.test(await g.textContent('#dLoveVal')));
await g.click('#dPace');ok('fast',await S('S.dev.pace==="fast"'));await g.click('#dPace');ok('slow',await S('S.dev.pace==="real"'));
await g.selectOption('#dRoom','kitchen_stove');ok('room',await S('S.called.view==="kitchen_stove"&&__june.planNow().view==="kitchen_stove"&&__june.planNow().awake'));
await g.selectOption('#dOutfit','gingham');ok('outfit',await S('__june.planNow().outfit==="gingham"')||await S('__june.planNow().outfit'));
await shot('','dev_june');await g.click('#dInvite');ok('first move',await S('!!S.invite'));
await g.selectOption('#dOutfit','');await g.selectOption('#dRoom','');ok('her own choice',await S('!S.called&&!S.outfitReq'));
await tab('dev','test');await g.fill('#dMoney','50');await g.press('#dMoney','Enter');await g.locator('#dMoney').blur();ok('money',await S('Math.abs(S.money-50)<.1'));await g.click('#dev [data-m="100"]');ok('+100',await S('Math.abs(S.money-150)<.1'));
await g.click('#dUnlim');ok('no waiting',await S('S.dev.unlimited===true'));await g.click('#dOverlay');ok('overlay',await S('S.dev.overlay===true'));
await S('S.uses={x:[1]};S.firsts={x:1};S.fades=[Date.now()]');await g.click('#dUses');await g.click('#dFirsts');ok('resets',await S('!Object.keys(S.uses).length&&!Object.keys(S.firsts).length&&!S.fades.length'));
await S('(S.home=S.home||{}).tv={bought:1,at:Date.now()+9e9}');await g.click('#dShop');ok('deliver',await S('S.home.tv.at===0||!!S.home.tv.in'));await shot('','dev_test');
await g.click('#dUnlim');await g.click('#dOverlay');await g.click('#dClose');ok('dev closes',!(await vis('#dev')));
await g.setViewportSize({width:375,height:560});await gear();for(const t of ['june','cal','save'])await tab('settings',t);ok('small phone: way back in view',await g.evaluate("(()=>{const r=document.getElementById('close').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>0})()"));await shot('','small');await g.setViewportSize({width:390,height:844});
await tab('settings','save');await g.click('#reset');ok('erase asks first',await vis('#reset2')&&await S('S.money>10'));await g.click('#reset2');await g.waitForTimeout(300);ok('start over',await S('S.money<10')&&!(await vis('#settings')));
// a save with the old switches on loads clean
await g.evaluate(o=>{Object.defineProperty(document,'hidden',{value:false});const k=Object.keys(localStorage).find(k=>{try{return JSON.parse(localStorage[k]).v===1}catch(e){}});const Q=window.__june.S;Q.enh=Q.enh||{};Q.brain=__june.brain();Q.enh.sprites=true;Q.enh.off=true;Q.brain.off=true;const s=JSON.stringify(__june.S);localStorage.setItem(k,s);Storage.prototype.setItem=()=>{}},0);await go();ok('old save cleaned on load',await S('!S.enh.off&&!S.enh.sprites&&!S.brain.off&&S.brain.limit===0'));
ok('no page errors',errs.length===0||errs);await b.close();s.close()})
