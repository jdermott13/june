const fs=require('fs');
eval(fs.readFileSync(process.argv[2],'utf8')+';global.X={ACTIONS,COUNTER_ROBE,FADE_LIMIT,NOT_NOW,CHANGE_LINES,AFTERGLOW,AFTERGLOW_STAY,GREET,REUNION,FRESHEN}');
const man=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const faces=new Set(Object.keys(man.faces)); const glyphs=JSON.stringify(man.font.glyphs);
const POSE=["kiss","model","hips","standA","standB","hug","jump","gasp","mouth","chest","pout","cross","stamp","flowers","bouquet","smell","choc","chocbox","slip","undressA","undressB","undress","bend","hike","kneel","tie","wakeopen","tsway","hem","perch","part","strap"];
const OTHER=["back","turn","hop","bounce","shake","sway","dance","hearts","notes","sparkle","bang","dots","zzz","fade","freshen"];
let bad=0; const err=(...m)=>{bad++;console.log(...m)};
function pool(t,tier){ if(!t) return []; if(Array.isArray(t)) return t; const all=Object.keys(t).map(Number).sort((a,b)=>b-a); let ks=all.filter(k=>k<=tier).slice(0,2); if(!ks.length) ks=[all[all.length-1]]; return ks.flatMap(k=>t[k]); }
function steps(l){return Array.isArray(l[0])?l:[l]}
function chk(where,line){ if(!Array.isArray(line)) return err(where,'not array',line);
  for(const s of steps(line)){ const [f,t,fx]=s; if(f!==null&&!faces.has(f)) err(where,'face',f);
    if(typeof t!=='string') err(where,'text',s);
    else for(const ch of t){ if(!/[ -~]/.test(ch)) err(where,'char',JSON.stringify(ch),t); }
    for(const x of (fx||'').split(' ').filter(Boolean)){ const n=x.replace(/\d+$/,''); if(!POSE.includes(n)&&!OTHER.includes(n)) err(where,'fx',x); } } }
let total=0;
for(const a of X.ACTIONS){ if(a.menu) continue;
  for(let t=a.tier;t<=3;t++){ const p=pool(a.lines,t); if(p.length<10) err(a.id,'tier',t,'pool',p.length); }
  for(const k of Object.keys(a.lines)) a.lines[k].forEach((l,i)=>{chk(a.id+' '+k+'.'+i,l);total++});
  for(const [k,v] of Object.entries(a.situ||{})){ const arrs=Array.isArray(v)?[v]:Object.values(v); arrs.flat().forEach(l=>{chk(a.id+' situ '+k,l);total++});
    if((a.only||[]).includes(k)) for(let t=a.tier;t<=3;t++){const p=pool(v,t); if(p.length<10) err(a.id,'only',k,t,p.length);} }
  (a.again||[]).forEach(l=>{chk(a.id+' again',l);total++});
  (typeof a.lead==='function'?[...new Set([...a.lead({outfit:'lingerie'}),...a.lead({outfit:'housedress'})])]:(a.lead||[])).forEach(l=>{chk(a.id+' lead',l);total++});
  if(a.first){ const f=Array.isArray(a.first)?[a.first]:Object.values(a.first); f.forEach(l=>chk(a.id+' first',l)); }
}
const misc=[...X.FADE_LIMIT.soon,...X.FADE_LIMIT.day,...X.NOT_NOW,...X.CHANGE_LINES.go,...X.CHANGE_LINES.nightieDay,...X.CHANGE_LINES.back.day,...X.CHANGE_LINES.back.night,...X.AFTERGLOW,...X.AFTERGLOW_STAY,...Object.values(X.GREET).flat(),...Object.values(X.REUNION).flat(),...X.FRESHEN.go,...X.FRESHEN.back];
misc.forEach(l=>chk('misc',l));
console.log('actions',X.ACTIONS.length,'action lines',total,'misc',misc.length,'problems',bad);
