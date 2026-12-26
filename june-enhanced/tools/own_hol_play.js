// every special day in the game: the day before, the first hello, the hellos after it at each hour, thoughts: node tools/own_hol_play.js <game>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),dir=process.argv[2],show=process.argv[3];const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}),c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),g=await c.newPage(),errs=[];g.on('pageerror',e=>errs.push(e.message));
await g.goto('http://127.0.0.1:'+s.address().port+'/?fast');await g.waitForFunction('window.__june&&__june.S');await g.waitForTimeout(2500);await g.fill('#nameFirst','Tom');await g.click('#nameSave');
const r=await g.evaluate(async()=>{const j=__june,S=j.S,out=[];S.enh.ownWords=true;S.love=60;
 const to=(y,m,d,h,mi=0)=>{const n=new Date(Date.now()+S.shift*36e5);S.debugOffset=+new Date(y,m-1,d,h,mi)-n;S.lastSeen=j.at.clock();S.mood=null},words=()=>[j.dlg.cur].concat(j.dlg.queue).filter(Boolean).map(q=>q.t).join(' / '),clr=()=>{j.dlg.queue=[];j.dlg.cur=null};
 for(const [id,n] of Object.entries(HOL_DAY)){const o={id,said:new Set(),th:new Set(),bad:[],hrs:{}},h=HOLIDAYS[id],w=id==='christmas'?[12,25]:id==='xmaseve'?[12,24]:h.when(2027,{birthday:[6,9],anniversary:[11,10]});
  o.pool=n.length;o.first=(h?h.hello:XMAS_LINES[id==='christmas'?'day':'eve']).length;
  for(const hr of [7,10,13,16,19,20,21,22]){to(2027,w[0],w[1],hr,50);if(j.specialDay(j.at.clock())!==id)o.bad.push('day '+hr+' '+j.specialDay(j.at.clock()));
   for(let i=0;i<12;i++){clr();const p=j.planNow();if(j.holDayHello(Object.assign({},p,{awake:true}))){const t=words();o.said.add(t);(o.hrs[hr]=o.hrs[hr]||new Set()).add(t)}const t=JuneOwn.mind('think',{reason:'quiet',ids:[]}).thought;if(OWN_YEAR.on[id].includes(t))o.th.add(t)}}
  clr();out.push({id,pool:o.pool,first:o.first,said:o.said.size,th:o.th.size,on:OWN_YEAR.on[id].length,near:(OWN_YEAR.near[id]||[]).length,eve:(h?h.eve||[]:XMAS_LINES.eve).length,bad:o.bad,late:[...(o.hrs[22]||[])],early:[...(o.hrs[7]||[])]})}
 return out});
for(const o of r){const ok=!o.bad.length&&o.said>=o.pool-1&&o.first>2;console.log((ok?'ok   ':'FAIL ')+o.id,`first ${o.first}, later ${o.said}/${o.pool}, thoughts ${o.th}/${o.on} (near ${o.near}), day before ${o.eve}`,o.bad.join());if(show){console.log('  7:50 AM:',o.early.join(' | '));console.log('  10:50 PM:',o.late.join(' | '))}}
console.log(errs.length?'FAIL '+errs:'ok   no page errors');await b.close();s.close()});
