import sys, os, json
sys.dont_write_bytecode=True
sys.path.insert(0,"/mnt/project-files/june-art/src")
import numpy as np
import june_back as JB, june_pose as P
cap={}
orig=P.Canvas.add if hasattr(P,'Canvas') else None
pose=JB.back(dict(JB.POSES["stand_A"]))
out=P.render(pose)
img, cv = out
names=[n for n,_ in cv.parts]
own=[[names[o] if o>=0 else "" for o in row] for row in cv.owner]
json.dump({"owner":own,"img":{f"{x},{y}":c for (x,y),c in img.items()},"w":cv.w,"h":cv.h,"parts":names},open("ref/back_ref.json","w"))
print(cv.w,cv.h,names)
