// node assemble.js <rawDir> <outDir>: joins the drawn moves into packs/<outfit>-<part>-<hash>.json + index.json
const fs=require("fs"),cr=require("crypto"),L=require("./lib.js"),S=require("./specs.js");require("/tmp/w/game/packs.js");
const [,,raw,out]=process.argv;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const keys=[],at={},ki=k=>at[k]===undefined?(at[k]=keys.push(k)-1):at[k],idx={ver:L.JS.VER,keys,outfits:{}};let tot=0;const skipped=[],missing={};
for(const o of S.OUTFITS){const P={a:{},b:{},c:{}};for(const [p,d] of S.specs(o,L.JM.LIBRARY)){const f=raw+"/"+o+"/"+JunePacks.specOf(d).replace(/\|/g,"~")+".json";if(!fs.existsSync(f)){missing[o]=(missing[o]||0)+1;continue;}
  const r=JSON.parse(fs.readFileSync(f));for(const k in r){if(r[k].skip)skipped.push(o+" "+k+": "+r[k].skip);P["abc"[p]][k]=r[k].skip?null:r[k];}
  if(r[JunePacks.specOf(d)].skip)delete P["abc"[p]][JunePacks.specOf(d)];}
 const parts={};for(const p in P){let cur={},len=0,j=0;const flush=()=>{if(!Object.keys(cur).length)return;const t=JSON.stringify(cur),f=o+"-"+p+(p==="a"?"":j++)+"-"+cr.createHash("md5").update(t).digest("hex").slice(0,8)+".json";fs.writeFileSync(out+"/"+f,t);tot+=t.length;parts[p+(j||"")]={f,k:Object.keys(cur).map(ki)};cur={};len=0;};
  for(const k in P[p]){cur[k]=P[p][k];len+=JSON.stringify(P[p][k]).length;if(p!=="a"&&len>1.8e6&&!/t3$/.test(k)&&P[p][k+"|t3"]===undefined)flush();}flush();}
 if(Object.keys(parts).length)idx.outfits[o]={rev:(JuneClothes.OUTFITS[o].rev||0),parts};}
fs.writeFileSync(out+"/index.json",JSON.stringify(idx));console.log("MB",(tot/1e6).toFixed(1),"files",fs.readdirSync(out).length,"skipped",skipped.length,skipped.slice(0,8),"missing",JSON.stringify(missing));
