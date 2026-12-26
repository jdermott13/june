import sys; sys.path[:0]=["src","ap/tools","ap/src"]
import rooms as R, rooms_m2, lint_rooms as L
from PIL import Image
ims=[]
for cw in "ABC":
    sc=R.scene("bathroom",cw); print(cw,L.check_scene(sc,cw))
    R.compose(sc).save(f"bath_{cw}.png")
    for s in (None,"bathmirror","stand"):
        if s: im=L.sprite_cv(sc.spots[s])[0]; print(L.check_spot(sc,s,sc.spots[s],cw)); im=R.compose(sc,sc.spots[s],im); im.save(f"bath_{cw}_{s}.png")
        else: im=R.compose(sc)
        ims.append(im.crop((0,0,180,236)))
o=Image.new("RGBA",(3*184,3*240)); [o.paste(i,((k%3)*184,(k//3)*240)) for k,i in enumerate(ims)]
o.resize((o.width*3,o.height*3),0).crop((0,0,1656,2160)).save("sheet.png")
# data for the lighting test
import numpy as np, json
WD,HT=180,236
glass={tuple(c) for c in R.COMMON["glass"]}; lamp={tuple(c) for c in R.COMMON["lamp"]}
sc=R.scene("bathroom","B"); ids=np.zeros((HT,WD),np.uint8)
pcs=[p for k in("wall","floor","walldeco") for p in sc.pieces if p.kind==k]+sorted((p for p in sc.pieces if p.kind=="furniture"),key=lambda p:p.front)
for p in pcs:
    a=np.array(p.im)[:HT]; m=a[:,:,3]>0; ids[m]={"wall":1,"floor":2}.get(p.kind,0)
    for n,cs,v in(("window",glass,3),("sconce",lamp,4)):
        if p.name==n:
            for c in cs: ids[m&(a[:,:,:3]==c).all(axis=2)]=v
o=np.zeros((HT,WD,4),np.uint8); o[...,0]=ids; o[...,3]=255; Image.fromarray(o).save("mask.png")
sp=sc.spots["stand"]; im=L.sprite_cv(sp)[0]; im.save("her.png"); json.dump(R.place(sp,im),open("her.json","w"))
