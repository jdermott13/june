import sys; sys.path[:0]=["src","ap/tools","ap/src"]
import rooms as R, rooms_m2, lint_rooms as L
from PIL import Image
V=[v for v in("study","porch","backyard") if len(sys.argv)<2 or v in sys.argv[1:]]
rows=[]
for v in V:
    sc=R.scene(v,"A"); print(v,L.check_scene(sc,v)); r=[R.compose(sc)]
    for s,sp in sc.spots.items():
        im=L.sprite_cv(sp)[0]; print(s,L.check_spot(sc,s,sp,v)); r.append(R.compose(sc,sp,im))
    for n,i in zip(["empty"]+list(sc.spots),r): i.save(f"{v}_{n}.png")
    rows.append(r)
o=Image.new("RGB",(3*184,len(rows)*216))
for j,r in enumerate(rows):
    for i,im in enumerate(r[:3]): o.paste(im.convert("RGB").crop((0,22,180,236)),(i*184,j*216))
o.resize((o.width*3,o.height*3),0).save("sheet2.png")
