const L=require("./lib.js"),{z,SETS,HOSE}=L;require("/tmp/w/game/packs.js");const JK=globalThis.JunePacks;
const defl=b=>z.deflateRawSync(b,{level:9}).toString("base64");
const SHOW=70;
function encode(F){const {w:W,h:H,ox,oy}=F.S,n=F.base.length,all=[F.base,F.hose.A,F.hose.B,F.wear,...SETS.map(s=>F.set[s])];
 if(F.setMax>(({nightshirt:170,nightgown:115})[F.b.bk.opts.outfit]||SHOW))return {skip:"underwear shows "+F.setMax};
 let x0=W,y0=H,x1=-1,y1=-1;for(const a of all)for(const b of a)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(b[y*W+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 const w=x1-x0+1,h=y1-y0+1,pal=[""],pi=new Map([[0,0]]);
 const idx=c=>{let i=pi.get(c);if(i===undefined){if(c>>>24!==255)throw Error("see-through pixel");i=pal.length;pi.set(c,i);const r=c&255,g=c>>>8&255,b=c>>>16&255;pal.push((r<<16|g<<8|b).toString(16).padStart(6,"0"));}if(i>253)throw Error("palette");return i;};
 const f=Buffer.alloc(w*h*n);let o=0;for(const b of F.base)for(let y=0;y<h;y++)for(let x=0;x<w;x++)f[o++]=idx(b[(y+y0)*W+x+x0]);
 const layer=(a,ref)=>{const l=Buffer.alloc(w*h*n);let any=false;for(let i=0;i<n;i++){const A=a[i],B=ref[i];if(A===B)continue;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y+y0)*W+x+x0;if(A[q]!==B[q]){l[(i*h+y)*w+x]=idx(A[q])+1;any=true;}}}return any?defl(l):"";};
 const m={w,h,ox:ox-x0,oy:oy-y0,n,fps:F.b.comp.fps,loop:!!F.b.comp.loop,L:{}};
 for(const k of HOSE)m.L[k]=layer(F.hose[k],F.base);
 for(const s of SETS){m.L["+"+s]=layer(F.set[s],F.base);for(const k of HOSE)m.L[k+"+"+s]=layer(F.hs[k][s],F.hose[k]);}
 if(F.wearOk)m.L.w=layer(F.wear,F.base);
 const K=[];m.kits=F.kits.map((k,i)=>{if(!k)return null;const N=k.w*k.h,b=Buffer.alloc(N*3),B=F.base[i],hx=c=>c?idx((()=>{const v=parseInt(c.slice(1),16);return (255<<24|(v&255)<<16|(v&0xff00)|v>>>16)>>>0;})()):0;
  for(let j=0;j<N;j++){const x=k.x0+j%k.w,y=k.y0+(j/k.w|0),fi=idx(B[y*W+x]);if(hx(k.final[j])!==fi)throw Error("kit final");
   const nm=k.name[j]||"";b[j]=!nm?0:nm==="face"?1:/arm|hand|sleeve|cuff|glove/i.test(nm)?2:3;
   const p=hx(k.bare[j]),q=hx(k.after[j]);b[N+j]=p===fi?0:p+1;b[2*N+j]=q===fi?0:q+1;}
  K.push(b);return [k.x0-x0,k.y0-y0,k.w,k.h,k.ox,k.oy,k.q,k.mode,k.Mf];});
 m.f=defl(f);m.k=defl(Buffer.concat(K));m.pal=pal;const u=[...new Set(F.faces)];m.faces={u,i:F.faces.map(c=>u.indexOf(c))};
 const lp=F.b.comp.frames[n-1].pose;m.endYaw=(lp.root.yaw||0)+(F.b.bk.yaw||0);return m;}
// put it back together the way the game does and compare every pixel and face
async function verify(F,m){const {w:W}=F.S;const T=[[{},F.base],[{hose:"A"},F.hose.A],[{hose:"B"},F.hose.B],[{set:"emerald"},F.set.emerald],[{set:"ivory",hose:"B"},F.hs.B.ivory]];if(m.L.w!==undefined)T.push([{wear:["bracelet"]},F.wear]);
 for(const [d,ref] of T){const r=await JK.unpack(m,d,2048),a=new Uint32Array(r.atlas.buffer),dx=F.S.ox-m.ox,dy=F.S.oy-m.oy;
  for(let i=0;i<m.n;i++){const ax=i%r.cols*m.w,ay=(i/r.cols|0)*m.h;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(a[(ay+y)*r.AW+ax+x]!==ref[i][(y+dy)*W+x+dx])throw Error("pixel "+JSON.stringify(d)+i);
   if(ref===F.base&&F.kits[i]&&i%5===0)for(const fc of ["happy","blink","flirty"]){let A,B;try{A=L.JB.faceSwap(F.kits[i],fc);}catch(e){continue;}B=L.JB.faceSwap(r.kitAt(i),fc).map(p=>[p[0]+dx,p[1]+dy,p[2],p[3],p[4]]);if(JSON.stringify(A)!==JSON.stringify(B))throw Error("face "+fc+i);}}}}
module.exports={encode,verify};
