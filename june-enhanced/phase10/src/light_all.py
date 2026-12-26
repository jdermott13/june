import sys,json,base64,io; sys.path[:0]=["src","ap/tools","ap/src"]
import numpy as np, rooms as R, rooms_m2 as M, lint_rooms as L
from PIL import Image
from playwright.sync_api import sync_playwright
def uri(im): b=io.BytesIO(); im.save(b,"PNG"); return "data:image/png;base64,"+base64.b64encode(b.getvalue()).decode()
glass={tuple(c) for c in R.COMMON["glass"]}; lamp={tuple(c) for c in R.COMMON["lamp"]}
def mask(sc):
    ids=np.zeros((236,180),np.uint8)
    for p in [p for k in("wall","floor","walldeco") for p in sc.pieces if p.kind==k]+sorted((p for p in sc.pieces if p.kind=="furniture"),key=lambda p:p.front):
        a=np.array(p.im)[:236]; m=a[:,:,3]>0; ids[m]={"wall":1,"floor":2}.get(p.kind,0)
        def put(cs,v):
            for c in cs: ids[m&(a[:,:,:3]==c).all(axis=2)]=v
        if p.name=="window": put(glass,3)
        if p.name in("sconce","desk"): put(lamp,4)
        if p.name in("door","house_window"): put(glass,5)
        if p.kind=="wall" and sc.room=="backyard": put([M.SKY,M.SKY_LO,M.CLOUD],3)
    o=np.zeros((236,180,4),np.uint8); o[...,0]=ids; o[...,3]=255; return Image.fromarray(o)
if __name__=="__main__":
    J=[]
    for v,cw,sp in(("bathroom","B","stand"),("study","A","sit"),("porch","A","stand"),("backyard","A","sit")):
        sc=R.scene(v,cw); s=sc.spots[sp]; im=L.sprite_cv(s)[0]; at=R.place(s,im)
        fg=Image.new("RGBA",(180,320))
        if s.get("behind"): fg.alpha_composite(sc.piece(s["behind"]).im)
        J.append([v,uri(R.compose(sc)),uri(mask(sc)),uri(im),at,s["x"],s["feet"]-70,uri(fg)])
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg=br.new_page(); pg.add_script_tag(content=open("draft/light.js").read())
        u=pg.evaluate("""async J=>{const ld=s=>new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.src=s}),L=JuneLight;
        const c=document.createElement("canvas");c.width=4*184;c.height=J.length*216;const g=c.getContext("2d");
        for(let j=0;j<J.length;j++){const [v,bg,mk,hr,at,x,y,fg]=J[j],B=await ld(bg),H=await ld(hr),F=await ld(fg);L.setMasks(await ld(mk),[v]);
          [[510,0],[1080,0],[1200,1],[1350,1]].forEach(([m,lamp],i)=>{const d=L.dayLight(m),t=document.createElement("canvas");t.width=180;t.height=236;const q=t.getContext("2d");
          q.drawImage(L.piece(v,d,lamp,B,["b"+v,0,0,180,236],0,0,true),0,0);
          L.drawHer(q,k=>k.drawImage(H,at[0],at[1]),L.onHer(v,d,lamp,x,y),L.edge(v,d,lamp,x,y));
          q.drawImage(L.piece(v,d,lamp,F,["f"+v,0,0,180,236],0,0,false),0,0);
          g.drawImage(t,0,22,180,214,i*184,j*216,180,214)})} return c.toDataURL()}""",J)
        open("light_all.png","wb").write(base64.b64decode(u.split(",")[1])); br.close()
    i=Image.open("light_all.png"); i.resize((i.width*2,i.height*2),0).save("light_all2.png")
