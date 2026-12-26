const z=require("zlib"),G=process.env.GAME||"/tmp/w/orig/";
require(__dirname+"/body.js");for (const f of ["clothes.js","costumes.js","holiday_outfits.js","lingerie.js","motion.js","moves.js","props.js"]) require(G+f);require("/tmp/w/game/stage.js");
for(const f of ["looks.js","compose.js"])require("/tmp/w/orig/"+f);globalThis.JuneCompose.loadGallery();
const JS=globalThis.JuneStage,JL=globalThis.JuneLingerie,JP=globalThis.JuneProps,JM=globalThis.JuneMotion,JB=globalThis.JuneBody;
const SETS=JL.ORDER,HOSE=["A","B"],SHOW_BY={nightshirt:170,nightgown:115};let SHOW_MAX=70;
// the same move is worked out once per outfit, however many times it's then drawn
{const c0=JM.compile;let key=null,val=null;JM.compile=function(mv,opt){const k=[mv.name,(mv.recipe?JSON.stringify(mv.recipe):""),(mv.layers||[]).length,JSON.stringify(opt)].join("|");if(k!==key){val=c0.call(JM,mv,opt);key=k;}return val;};}
const learned=new Map();
const u32=a=>new Uint32Array(a.buffer,a.byteOffset,a.length/4);
const same=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;};
const ndiff=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n;};
const imgU=img=>{const o=new Uint32Array(img.length);for(let i=0;i<o.length;i++)if(img[i]){const h=parseInt(img[i].slice(1),16);o[i]=(255<<24|(h&255)<<16|(h>>8&255)<<8|h>>16)>>>0;}return o;};
const merge=(h,s,g)=>JL.merge(new JL.Layer({set:s,hose:h}).garb(),g);
// bakes one move; every way of finishing it is kept as pixels
function bake(d){SHOW_MAX=SHOW_BY[d.outfit]||70;const lk=d.move+(d.item||"")+(d.yaw||0);let [tight,o]=learned.get(lk)||[{w:80,h:170},{}];for(let k=0;k<3;k++){try{return bake1(d,tight,o);}catch(e){if(e.message==="full"&&!o.full)o={full:true};else if(tight)tight=null;else throw e;learned.set(lk,[tight,o]);}}throw Error("gave up "+d.move);}
const EDGE=10,TX=+(process.env.TX||-22),TY=+(process.env.TY||-27);
function bake1(d,tight,o){
  let nt=0;const F={hs:{A:{},B:{}},base:[],hose:{A:[],B:[]},set:{},wear:[],kits:[],faces:[],wearOk:true,setOk:{},setHose:true,setMax:0,kitOk:true};
  for(const s of SETS){F.set[s]=[];F.hs.A[s]=[];F.hs.B[s]=[];}
  let bk=null,planW=null;
  globalThis.__ALTS=opts=>(nt=0,bk)&&{get wear(){return nt++&&bk.i%6?null:this.w1;},w1:planW?JP.frameProps(d.hide?planW[bk.i].filter(p=>!d.hide.includes(p.id)):planW[bk.i]):null,out(res,tail){nt=1;
    const b=u32(res.rgba).slice();F.base.push(b);
    if(tight){const {w,h}=bk.size;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(b[y*w+x]&&(x<EDGE||y<EDGE||x>=w-EDGE||y>=h-EDGE))throw Error("edge");}F.kits.push(res.info.faceKit);
    const kd=r=>{const a=r.info.faceKit,c=res.info.faceKit;return !a===!c&&(!a||(same(a.bare,c.bare)&&same(a.after,c.after)));};
    const w=res.info.wearImg?imgU(res.info.wearImg):null;F.wear.push(w||b);
    const wearCheck=r=>{if(!w||!r.info.wearImg)return;const rb=u32(r.rgba),rw=imgU(r.info.wearImg);for(let i=0;i<b.length;i++)if(rw[i]!==(w[i]!==b[i]?w[i]:rb[i])){F.wearOk=false;return;}};
    const hr={};for(const h of HOSE){const r=tail(merge(h,null,opts.garb));hr[h]=u32(r.rgba).slice();F.hose[h].push(hr[h]);if(!kd(r))F.kitOk=false;wearCheck(r);}
    for(const s of SETS){const r=tail(merge(null,s,opts.garb)),x=u32(r.rgba).slice(),n=ndiff(x,b);if(!kd(r))F.kitOk=false;F.set[s].push(x);
      if(n){F.setMax=Math.max(F.setMax,n);wearCheck(r);}
      // her stockings under a set: when the set only shows at her neckline the two never meet, so one is laid over the other;
      // that's checked against the real thing every 6th frame, and one miss draws the whole move the long way
      let low=o.full;for(let i=0;i<b.length&&!low;i++)if(x[i]!==b[i]&&!(res.cv.owner[i]<0||res.cv.ly[i]<60))low=true;
      for(const h of HOSE){if(F.setMax>SHOW_MAX){F.hs[h][s].push(hr[h]);continue;}
        let lay=null;if(!low){lay=hr[h].slice();for(let i=0;i<b.length;i++)if(x[i]!==b[i])lay[i]=x[i];}
        if(low||bk.i%6===0){const q=u32(tail(merge(h,s,opts.garb)).rgba).slice();if(lay&&!same(q,lay))throw Error("full");lay=q;}
        F.hs[h][s].push(lay);}
    }
  }};
  const b=JS._bake(d);bk=b.bk;if(tight)bk.size={w:tight.w,h:tight.h,ox:bk.size.ox+TX-(bk.size.w===120?0:62),oy:bk.size.oy+TY};
  if(!d.noWear)planW=JP.plan(b.comp.move,b.comp.frames,b.comp.frames.map((f,k)=>bk.bones(k)),{item:d.item,fps:b.comp.fps,yaw:bk.yaw,wear:["bracelet"]});
  while(!b.step(1e9));globalThis.__ALTS=null;
  F.b=b;F.S=bk.size;F.faces=bk.frames.map(f=>f.face||"neutral");F.checks=bk.checks;return F;}
// does her love tier change how the skirt moves in this move? (cloth only, no drawing)
function tierMatters(d){const run=t=>{const b=JS._bake(Object.assign({},d,{tier:t})),k=b.bk,sig=[];if(!k.clothes)return "";const sk=k.clothes;const h=require("crypto").createHash("md5");
  for(let i=0;i<b.comp.frames.length;i++){sk.step(1/b.comp.fps,k.bones(i),k.clothOpts(i));for(const o of [sk,sk.skirt,sk.sk])if(o)for(const q in o){const v=o[q];if(ArrayBuffer.isView(v))h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));else if(Array.isArray(v)&&typeof v[0]==="number")h.update(JSON.stringify(v));}}
  return h.digest("hex");};return run(0)!==run(3);}
module.exports={z,JS,JL,JP,JM,JB,SETS,HOSE,SHOW_MAX,bake,tierMatters,same,ndiff,u32};
