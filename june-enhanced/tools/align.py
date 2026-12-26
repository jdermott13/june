# side by side: old sprite in the room vs the 3D frame at the default anchor (+ best mask overlap shift)
import json, sys
import numpy as np
from PIL import Image
sys.path.insert(0,'/tmp/p8'); from oldscene import scene, m, crop
B=sys.argv[1]; meta=json.load(open(B+'/meta.json'))
CASES=[l.split() for l in sys.argv[3].split(';')]   # view spot move yaw frame
out=[]; res={}
for view,spot,move,yaw,fr in CASES:
    old,(tx,ty),s=scene(view,spot)
    sp=m['rooms'][view]['spots'][spot]
    mt=meta[f'{move}_y{yaw}']; img=Image.open(f'{B}/{move}_y{yaw}_{int(fr):03d}.png').convert('RGBA')
    # old sprite alpha mask in screen coords
    om=np.zeros((320,180),bool); a=np.array(crop(s['r']))[:,:,3]>0; ox0,oy0=tx+s['o'][0],ty+s['o'][1]
    om[oy0:oy0+a.shape[0],ox0:ox0+a.shape[1]]|=a[:max(0,320-oy0),:max(0,180-ox0)]
    nm=np.array(img)[:,:,3]>0; X=tx-mt['ox']; Y=ty-mt['oy']
    best=(-1,0,0)
    for dy in range(-30,31):
        for dx in range(-40,41):
            M=np.zeros((320,180),bool); x0,y0=X+dx,Y+dy
            if x0<0 or y0<0 or x0+nm.shape[1]>180 or y0+nm.shape[0]>320: continue
            M[y0:y0+nm.shape[0],x0:x0+nm.shape[1]]=nm
            iou=(M&om).sum()/max(1,(M|om).sum())
            if iou>best[0]: best=(iou,dx,dy)
    res[f'{view}|{spot}|{move}']=best
    bg,_,_=scene(view,spot); bg2=Image.new('RGBA',bg.size); 
    room=Image.new('RGBA',(180,320),(248,240,220,255)); room.alpha_composite(crop(m['rooms'][view]['bg']),(0,0))
    n1=room.copy(); n1.alpha_composite(img,(X,Y))
    n2=room.copy(); n2.alpha_composite(img,(X+best[1],Y+best[2]))
    if sp.get('front'):
        f=sp['front']
        for q in (n1,n2): q.alpha_composite(crop(f),(f[5],f[6]))
    row=Image.new('RGBA',(180*3+20,320),(40,40,40,255)); row.alpha_composite(old,(0,0)); row.alpha_composite(n1,(190,0)); row.alpha_composite(n2,(380,0))
    out.append(row); print(view,spot,move,'iou %.2f dx %d dy %d'%best)
H=Image.new('RGBA',(560, 330*len(out)),(40,40,40,255))
for i,r in enumerate(out): H.alpha_composite(r,(0,i*330))
H.resize((H.width*2,H.height*2),Image.NEAREST).save(sys.argv[2])
