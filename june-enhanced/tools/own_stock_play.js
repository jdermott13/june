// plays the stock in the game itself: every hello, thought and reaction it could pick, whether it fits, how soon it repeats: node tools/own_stock_play.js <game>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),dir=process.argv[2];const T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(dir,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,async()=>{
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}),c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),g=await c.newPage(),errs=[];g.on('pageerror',e=>errs.push(e.message));
await g.goto('http://127.0.0.1:'+s.address().port+'/?fast');await g.waitForFunction('window.__june&&__june.S');await g.waitForTimeout(3000);await g.fill('#nameFirst','Tom');await g.click('#nameSave');
const r=await g.evaluate(async()=>{const out={greet:{},think:[],react:{},wide:[],back:[]},j=__june,S=j.S;
 for(const [k,l] of Object.entries(GREET))out.greet[k]=l.length;
 // twenty days of thoughts, forty a day, as they'd come
 for(let d=0;d<20;d++){const d0=new Date(Date.now()+(S.debugOffset||0)+S.shift*36e5);S.debugOffset=(S.debugOffset||0)+((9+d%12)*60-d0.getHours()*60-d0.getMinutes()+1440)*6e4;S.love=[20,45,70,95][d%4];
  for(let i=0;i<40;i++){const r=['he_entered','he_left','quiet','activity_done','need_bored','found_him'][i%6];const t=JuneOwn.mind('think',{reason:r,ids:i%3?Object.keys(BRAIN_OPTS).slice(i%20,i%20+4):[]});out.think.push(t.thought)}
  const cu=JuneOwn.mind('catchup',{from:Date.now()+S.debugOffset-9*36e5,ids:[]});out.back.push(cu.greeting+' || '+cu.feeling+' || '+cu.diary.map(q=>q.time+' '+q.text).join(' / '))}
 return out});
const seen={};let gap=[];r.think.forEach((t,i)=>{if(seen[t]!==undefined)gap.push(i-seen[t]);seen[t]=i});gap.sort((a,b)=>a-b);
console.log('hellos per activity',JSON.stringify(r.greet));console.log('800 thoughts:',Object.keys(seen).length,'different; soonest repeats after',gap.slice(0,5).join(','),'median',gap[gap.length>>1]);
r.think.filter((t,i)=>i%27===0).forEach(t=>console.log('  ',t));r.back.slice(0,9).forEach(t=>console.log(' >',t));console.log(errs.length?'FAIL '+errs:'ok   no page errors');await b.close();s.close()});
