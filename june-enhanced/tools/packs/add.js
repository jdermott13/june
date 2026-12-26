// node add.js <rawDir> <game packs dir> <part letter> <move,..>: adds a few new moves to outfits that already have packs, as one more file each (the others stay as they are)
const fs=require("fs"),cr=require("crypto"),L=require("./lib.js"),S=require("./specs.js");require("/tmp/w/game/packs.js");
const [,,raw,G,part,list]=process.argv,M=list.split(","),x=JSON.parse(fs.readFileSync(G+"/index.json"));if(x.ver!==L.JS.VER)throw Error("versions differ");
const at={};x.keys.forEach((k,i)=>at[k]=i);const ki=k=>at[k]===undefined?(at[k]=x.keys.push(k)-1):at[k];let tot=0;
for(const o in x.outfits){const cur={};for(const [,d] of S.specs(o,L.JM.LIBRARY)){if(!M.includes(d.move)||d.item)continue;const f=raw+"/"+o+"/"+JunePacks.specOf(d).replace(/\|/g,"~")+".json";if(!fs.existsSync(f)){console.log("missing",o,d.move);continue;}
  const r=JSON.parse(fs.readFileSync(f));for(const k in r){if(r[k].skip)console.log("skipped",o,k,r[k].skip);else cur[k]=r[k];}}
 if(!Object.keys(cur).length)continue;const P=x.outfits[o].parts;for(const p in P)if(p.startsWith(part)){fs.rmSync(G+"/"+P[p].f,{force:true});delete P[p];}
 const t=JSON.stringify(cur),f=o+"-"+part+"-"+cr.createHash("md5").update(t).digest("hex").slice(0,8)+".json";fs.writeFileSync(G+"/"+f,t);tot+=t.length;P[part]={f,k:Object.keys(cur).map(ki)};}
fs.writeFileSync(G+"/index.json",JSON.stringify(x));console.log("added MB",(tot/1e6).toFixed(1),"files",fs.readdirSync(G).length);
