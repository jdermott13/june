// Settings > Calendar > Freeze June, and the order of the rooms: node tools/freeze.js <game> <out dir>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=process.argv[2],out=process.argv[3]||'/tmp/freeze';fs.mkdirSync(out,{recursive:true});const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}),c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),errs=[];let g;
const open=async()=>{if(g)await g.close();g=await c.newPage();g.on('pageerror',e=>errs.push(e.message));await g.goto('http://127.0.0.1:'+s.address().port+'/?fast');await g.waitForFunction('window.__june&&__june.S');await W(3500)};
const W=t=>g.waitForTimeout(t),J=f=>g.evaluate('(()=>{const j=__june,S=j.S;return '+f+'})()'),ok=(n,v,x)=>console.log((v===true?'ok   ':'FAIL ')+n,v===true?'':JSON.stringify(v),x||''),shot=n=>g.screenshot({path:`${out}/${n}.png`});
const gear=async()=>{const r=await g.locator('#screen').boundingBox();await g.mouse.click(r.x+171/180*r.width,r.y+10/320*r.height);await W(200);await g.click('#settings [data-tab=cal]')};
const said=()=>J('[j.dlg.cur].concat(j.dlg.queue).filter(Boolean).filter(q=>q.who==="June").map(q=>q.t).join(" / ")');
const away=async h=>{await J(`(S.debugOffset+=${h}*36e5,1)`)};          // the clock runs on, the save says when he was last here
await open();await g.fill('#nameFirst','Tom');await g.click('#nameSave');
await g.evaluate(()=>{const S=__june.S;let d=new Date(Date.now()+S.shift*36e5),add=10*60-d.getHours()*60-d.getMinutes()+1440;while(new Date(+d+add*6e4).getDay()!==3)add+=1440;S.debugOffset+=add*6e4;S.lastSeen=Date.now()+S.debugOffset;S.love=60;S.dev.wx='clear';const B=__june.brain();B.awayFrom=0;B.cur={act:'magazine',view:'living_couch',spot:'sit',from:S.lastSeen-6e5,until:S.lastSeen+36e5,by:'t'}});
await g.evaluate("__june.goTo('living_couch')");await W(3500);await J('(j.dlg.queue=[],j.dlg.cur=null,1)');
await gear();ok('settings tab fits',await g.evaluate("(()=>{const k=document.querySelector('#settings .panes');return k.scrollHeight<=k.clientHeight||[k.scrollHeight,k.clientHeight]})()"));await g.click('#freeze');await shot('settings');
ok('frozen at once',await J('!!S.frozen&&S.frozen.p.view==="living_couch"'));await g.click('#close');await W(1500);await shot('frozen1');
const pix=()=>g.evaluate("(()=>{const c=document.getElementById('screen').getContext('2d').getImageData(0,60,180,150).data;let h=0;for(let i=0;i<c.length;i+=4)h=(h*31+c[i]+c[i+1]*3+c[i+2]*7)|0;return h})()");
const p=[];for(let i=0;i<6;i++){p.push(await pix());await W(500)}ok('she stands perfectly still',new Set(p).size===1||p);
const st=()=>J('JSON.stringify([S.love,S.mood,j.brain().needs,j.mems().length,j.planNow().view,j.planNow().act,j.planNow().outfit,(S.log||[]).length])'),a0=await st(),m0=await J('S.money');
await g.evaluate("__june.chatSend('hello')");await g.evaluate("__june.doAction('hug')").catch(()=>{});await W(400);ok('talk and touch: nothing but the note',(await said())===''||await said());
for(const h of [3,20,100]){await away(h);await J('(S.lastSeen=Date.now()+S.debugOffset-'+h+'*36e5,1)');await g.evaluate("localStorage.setItem(Object.keys(localStorage).find(k=>{try{return JSON.parse(localStorage[k]).v===1}catch(e){return false}}),JSON.stringify(__june.S))");
 await g.evaluate("window.dispatchEvent(new Event('x'))");await W(900)}
ok('five days on: love, mood, needs, memories, place all the same',(await st())===a0||[a0,await st()]);ok('pay went on',await J('S.money')>m0);
await open();await W(1500);ok('after reopening: still the same, still frozen',(await st())===a0&&await J('!!S.frozen')||[a0,await st()]);ok('says nothing',(await said())===''||await said());
await g.evaluate("__june.goTo('dining')");await W(700);await shot('frozen_elsewhere');await g.evaluate("__june.goTo('living_couch')");await W(1500);await shot('frozen2');
await gear();await g.click('#freeze');ok('still frozen till Settings closes',await J('!!S.frozen'));await g.click('#close');await W(700);const l=await said();ok('unfrozen: a dizzy line',l.length>10&&await J('!S.frozen&&!S.thaw')||l,l);await shot('thaw');
ok('no love lost, not cross',await J('Math.round(S.love)===60&&!S.mood'));ok('stays put while she says it',await J('j.planNow().view==="living_couch"'));
const v0=await J('JSON.stringify(j.planNow().act)');await J('(j.dlg.queue=[],j.dlg.cur=null,1)');await W(2500);ok('then on with her day',await J('!!j.planNow().act'),v0+' -> '+await J('j.planNow().act+" "+j.planNow().view'));await W(6000);ok('talks again',(await g.evaluate("(async()=>{const j=__june;j.goTo(j.planNow().view);j.at.snap();j.dlg.queue=[];j.dlg.cur=null;await j.chatSend('hello');return [j.dlg.cur].concat(j.dlg.queue).filter(Boolean).length})()"))>0);
// frozen in one room, he is in another when she's unfrozen; at night; and asleep
await J('(j.dlg.queue=[],j.dlg.cur=null,1)');await g.evaluate("__june.goTo(__june.planNow().view)");await W(800);await J('(j.dlg.queue=[],j.dlg.cur=null,1)');
await gear();await g.click('#freeze');await g.click('#close');ok('frozen again',await J('!!S.frozen')||await g.textContent('#freezeNote'));const w=await J('j.planNow().view');await g.evaluate(w=>{__june.goTo(w==='bathroom'?'study':'bathroom')},w);await W(300);await gear();await g.click('#freeze');await g.click('#close');await W(600);
ok('he is elsewhere: she keeps it for when he finds her',await J('!!S.thaw||j.planNow().view===S.view'));await g.evaluate("__june.goTo(__june.planNow().view)");await W(2500);console.log('     found her:',await said());
// the rooms
const seen=[];await g.evaluate("__june.goTo('porch')");for(let i=0;i<11;i++){seen.push(await J('S.view'));await g.evaluate('__june.step(1)')}ok('every room once, and round to the porch',new Set(seen).size===11&&await J('S.view')==='porch',seen.join(' > '));await g.evaluate('__june.step(-1)');ok('back round the house',await J('S.view')==='backyard');
await W(300);ok('no page errors',errs.length===0||errs);await b.close();s.close()});
