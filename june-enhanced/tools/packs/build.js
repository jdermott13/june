// node build.js <outDir> <procs> <maxPhase> [outfit,..]   (skips what's already drawn)
const cl=require("cluster"),fs=require("fs"),L=require("./lib.js"),{encode,verify}=require("./encode.js"),S=require("./specs.js"),JK=JunePacks;
const [,,out,procs,maxP,only]=process.argv,file=d=>out+"/"+d.outfit+"/"+JK.specOf(d).replace(/\|/g,"~")+".json";
if(cl.isPrimary){const T=[];cl.setupPrimary({execArgv:["--max-semi-space-size=32"]});for(const o of only?only.split(","):S.OUTFITS){fs.mkdirSync(out+"/"+o,{recursive:true});for(const [p,d] of S.specs(o,L.JM.LIBRARY))if(p<=+maxP&&(!process.env.MOVES||process.env.MOVES.split(",").includes(d.move)&&!d.item)&&!fs.existsSync(file(d)))T.push([p,d]);}
 T.sort((a,b)=>a[0]-b[0]);const t0=Date.now(),N=T.length;let n=0;console.log("to draw",N);
 for(let i=0;i<+procs;i++)cl.fork();cl.on("message",(w,m)=>{if(m.done){n++;if(m.err)console.log("ERR",m.key,m.err);if(n%25===0)console.log(n+"/"+N,((Date.now()-t0)/1000|0)+"s");}const x=T.shift();x?w.send(x[1]):w.kill();});cl.on("exit",(w,c)=>{if(!Object.keys(cl.workers).length)console.log("finished",n,((Date.now()-t0)/1000|0)+"s");});
}else{const U=JuneBody.RAMPS.under_blush.map(h=>parseInt(h.slice(1),16)),{writePNG}=process.env.LOOK?require(process.env.LOOK+"/phase3/png.js"):{};
 const look=(F,d,k)=>{let und=0;for(const b of F.base){let n=0;for(const c of b)if(c&&U.includes((c&255)<<16|(c>>>8&255)<<8|(c>>>16&255)))n++;und=Math.max(und,n);}
  const m=F.base[F.base.length>>1];fs.mkdirSync(out+"/look",{recursive:true});writePNG(out+"/look/"+d.outfit+"@"+k.replace(/\|/g,"~")+".png",F.S.w,F.S.h,new Uint8ClampedArray(m.buffer.slice(m.byteOffset,m.byteOffset+m.byteLength)));
  fs.appendFileSync(out+"/look/log.jsonl",JSON.stringify({o:d.outfit,k,checks:F.checks,und,n:F.base.length})+"\n");};
 process.on("message",async d=>{let err;try{const k=JK.specOf(d),res={};
  const F=L.bake(Object.assign({},d,{tier:0}));if(process.env.LOOK)look(F,d,k);const e=encode(F);if(!e.skip)await verify(F,e);res[k]=e;
  if(!S.CORE.includes(d.move)&&L.tierMatters(d)){const F3=L.bake(Object.assign({},d,{tier:3})),e3=encode(F3);if(!e3.skip)await verify(F3,e3);res[k+"|t3"]=e3;}
  fs.writeFileSync(file(d)+".tmp",JSON.stringify(res));fs.renameSync(file(d)+".tmp",file(d));}catch(x){err=String(x.stack||x).slice(0,300);}
  process.send({done:1,key:file(d),err});});process.send({});}
