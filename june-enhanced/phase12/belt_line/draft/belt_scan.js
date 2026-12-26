// node scan.js outfit out part/parts [moves] ; logs changed px, belt-zone underwear before/after, and pictures with PNG=dir
const fs=require("fs"),G=__dirname+"/../game/";for(const f of ["body.js","clothes.js","costumes.js","lingerie.js","motion.js","moves.js","looks.js","compose.js","props.js"])require(G+f);
const M=globalThis.JuneMotion,JP=globalThis.JuneProps,O=globalThis.JuneClothes.OUTFITS,{writePNG}=require(__dirname+"/../phase3/png.js");
const [outfit,out,pp,only]=process.argv.slice(2),[part,parts]=pp.split("/").map(Number);let nth=0;
const pants=!!O[outfit].pants,OLD=["housedress","gingham","sunday_navy","sunday_turquoise"].includes(outfit);
const PRIVATE=/^(bend_|hike_|perch|part_knees|strap|after_glow|tease_|rummy_|undress_|lift_hem)/,PANTS=/^(skirt_swish|smooth_skirt|curtsy)$/;
let rec,keep;globalThis.__SCAN=(ctx,o,b,US)=>{const a=ctx.img;let d=0,left=0,line=0;for(let i=0;i<ctx.n;i++){if(a[i]!==b[i])d++;const y=ctx.cv.ly[i],belt=/^(torso|skirt|seat)/.test(ctx.NAME[i]||"")&&y>58&&y<70;if(belt&&b[i]&&US.includes(b[i]))line++;if(belt&&a[i]&&US.includes(a[i]))left++;}rec.push([d,line,left]);if(process.env.PNG)keep.push([b.slice(),a.slice(),ctx.w]);};
const rgba=(img)=>{const u=new Uint8ClampedArray(img.length*4);img.forEach((c,i)=>{if(!c)return;const v=parseInt(c.slice(1),16);u.set([v>>16,v>>8&255,v&255,255],i*4);});return u;};
for(const mv of Object.values(M.byName)){if(only&&!only.split(",").includes(mv.name))continue;if(nth++%parts!==part)continue;if((PRIVATE.test(mv.name)&&!OLD)||(pants&&PANTS.test(mv.name)))continue;
 const its=(mv.props||[]).some(p=>p.id==="$item")?JP.CATALOG.filter(d=>d.uses.includes(mv.name)).map(d=>d.id):[null];const item=its.length?its[0]:null;
 rec=[];keep=[];let r;const t=Date.now();try{const c=M.compile(mv,{outfit,item:item||undefined}),bk=new M.Baker(c,{outfit,tier:1,strength:.5,wear:[],item:item||undefined});while(!bk.step(1e9));
 r={k:mv.name,n:rec.length,checks:bk.checks,d:rec.map((x,i)=>[i,...x]).filter(x=>x[1]||x[2]||x[3]),ms:Date.now()-t};
 if(process.env.PNG&&r.d.length){const b=r.d.reduce((p,q)=>q[1]>p[1]?q:p),[B,A,w]=keep[b[0]];writePNG(`${process.env.PNG}/${outfit}_${mv.name}_before.png`,w,B.length/w,rgba(B));writePNG(`${process.env.PNG}/${outfit}_${mv.name}_after.png`,w,A.length/w,rgba(A));}
 }catch(e){r={k:mv.name,error:String(e.stack)};}
 fs.appendFileSync(out,JSON.stringify(r)+"\n");}
