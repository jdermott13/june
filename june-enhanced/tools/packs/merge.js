// node merge.js <new packs dir> <game packs dir>: adds newly drawn outfits to the packs that are already there (the others stay as they are)
const fs=require("fs"),[,,N,G]=process.argv,a=JSON.parse(fs.readFileSync(G+"/index.json")),b=JSON.parse(fs.readFileSync(N+"/index.json"));if(a.ver!==b.ver)throw Error("versions differ");
const at={};a.keys.forEach((k,i)=>at[k]=i);const re=i=>{const k=b.keys[i];return at[k]===undefined?(at[k]=a.keys.push(k)-1):at[k];};
for(const o in b.outfits){for(const q of Object.values((a.outfits[o]||{parts:{}}).parts))fs.rmSync(G+"/"+q.f,{force:true});for(const q of Object.values(b.outfits[o].parts)){q.k=q.k.map(re);fs.copyFileSync(N+"/"+q.f,G+"/"+q.f);}a.outfits[o]=b.outfits[o];}
fs.writeFileSync(G+"/index.json",JSON.stringify(a));console.log(Object.keys(a.outfits).length,"outfits",a.keys.length,"keys",fs.readdirSync(G).length,"files");
