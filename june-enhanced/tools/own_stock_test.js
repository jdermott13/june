// the big stock of her words: form, repeats, modern words: node tools/own_stock_test.js <game>
const vm=require('vm'),fs=require('fs'),d=process.argv[2];const c={console};c.window=c;vm.createContext(c);
vm.runInContext(['data.js','own_lines.js','own_more.js','own_talks.js','own_stock.js'].concat(fs.existsSync(d+'/own_hol.js')?['shop.js','dates.js','decor.js','christmas.js','holidays.js','own_hol.js']:[]).map(f=>fs.readFileSync(d+'/'+f,'utf8')).join('\n')+`;globalThis.X={OWN_STOCK:OWN_STOCK+(typeof OWN_HOL==='undefined'?'':OWN_HOL),ACTIONS,GREET,OWN_THINK,OWN_DIARY,OWN_LATER}`,c);
const X=c.X,n={},bad=[],seen=new Map(),norm=t=>t.toLowerCase().replace(/[a-z]: /g,'').replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim(),old=['data.js','own_lines.js','own_more.js','own_talks.js','own_extra.js','game.js','holidays.js','christmas.js'].map(f=>norm(fs.readFileSync(d+'/'+f,'utf8'))).join(' ');
const kids=/\b(baby|babies|child|children|kids?|son|daughter|nursery|expecting|pregnant|boys?|girls?)\b/i,said=/\byou (said|told|promised|asked)\b|\bhe (said|told|asked|promised)\b/i;
for(const p of X.OWN_STOCK.split(/^# /m).slice(1)){const[h,...r]=p.trim().split('\n'),[k,id,t]=h.split(' ');n[k]=(n[k]||0)+r.length;
 if(k==='react'){const a=X.ACTIONS.find(q=>q.id===id);if(!a||!a.lines)bad.push('no action '+id);else if(!a.lines[t])bad.push('tier '+h)}
 for(const l of r){const beat=/^(greet|home|react|found|hello|day|eve|gift|missed)$/.test(k)||(k==='near'&&/^\w: /.test(l));if(beat&&!l.split(' // ').every(b=>/^[nhBbpawskzd]: \S/.test(b)))bad.push('form '+h+': '+l);if(!beat&&/^\w: | \/\/ /.test(l))bad.push('form '+h+': '+l);
  if(/[\u2014\u2013\u2018\u2019\u201c\u201d]/.test(l))bad.push('mark '+l);if(l.length>230)bad.push('long '+l);
  const q=norm(l);if(seen.has(q))bad.push('twice '+l);seen.set(q,1);if(q.length>18&&old.includes(q))bad.push('already there: '+l);
  if(kids.test(l))console.log('look (kids?):',h,'|',l);if(said.test(l))console.log('look (he said?):',h,'|',l);for(const w of X.OWN_LATER)if(w[1]&&w[1].test&&w[1].test(l.toLowerCase()))console.log('look (later than 1956?):',w[0],'|',l)}}
console.log(n,Object.values(n).reduce((a,b)=>a+b));console.log(bad.length?'FAIL':'ok   form, repeats');bad.forEach(b=>console.log('  ',b));
