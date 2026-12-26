import sys; sys.path[:0]=['/home/user/counter','/mnt/project-files/june-art/src','/mnt/project-files/art-pipeline/src','/mnt/project-files/art-pipeline/tools']
import june_fit as JF, june_pose as P, poses_june as PJ, june_rummy as RU, june_counter as JC
SKL=JF.LINES["skin"]
LEG1=("thigh-1","calf-1","foot-1"); LEG2=("thigh1","calf1","foot1")
def src(pose_extra=None):
    pose=dict(PJ.POSES["sit_B"], arm=PJ.POSES["counter_part"]["arm"], front_arms=(), face="bashful")
    img,cv=P.render(pose,P.W,P.H); return RU.fix_lap(img,"sit_B"),cv
def part(cv,q):
    o=cv.owner[q[1],q[0]]; return cv.parts[o][0] if o>=0 else None
def leg_pixels(img,cv,names):
    own={q for q in img if part(cv,q) in names}
    out={q:img[q] for q in own}
    for q in img:
        if q in own or part(cv,q) is not None: continue
        x,y=q
        if any((x+dx,y+dy) in own for dx,dy in((1,0),(-1,0),(0,1),(0,-1))) and y>=96: out[q]=img[q]
    return out
ARMS=("upperarm-1","upperarm1","forearm-1","forearm1","hand-1","hand1")
def build(S=7):
    img,cv=src()
    L0={q:c for q,c in img.items() if q[1]>=96 and q[0]<=42 and part(cv,q) not in ARMS+LEG2}
    body={q for q in L0 if part(cv,q) is not None}
    L={q:c for q,c in L0.items() if q in body or any((q[0]+dx,q[1]+dy) in body for dx,dy in((1,0),(-1,0),(0,1),(0,-1)))}
    SK=JF.RAMPS["skin"]
    for q,c in list(L.items()):          # no briefs colour left on her thigh below the leg opening
        if q[1]>=97 and c not in SK and c!=SKL:
            n=[L.get((q[0]+dx,q[1])) for dx in (1,-1,2,-2)]
            L[q]=next((v for v in n if v in SK),SK[3])
    base={q:c for q,c in img.items() if q[1]<96 or part(cv,q) in ARMS}
    x0=min(x for x,y in L); x1=max(x for x,y in L)
    left={(x0+x1-x-S,y):c for (x,y),c in L.items()}
    right={(83-x,y):c for (x,y),c in left.items()}
    out=dict(right); out.update(left)
    for q,c in base.items():
        if part(cv,q) in ARMS or q not in out: out[q]=c
    return out,cv,(x0,x1)
if __name__=="__main__":
    from rv2 import show
    imgs=[]
    for S in (5,7,10):
        o,cv,b=build(S); print(S,b); imgs.append(o)
    show(imgs,"v4.png",crop=(10,84,74,146),Z=6)

# hand-drawn: the outside of each thigh joined up to her hip (left side x 14..19; right = mirror x -> 83 - x)
JX0 = 14
JOIN = {96: "____k.", 97: "__k...", 98: "_k....", **{y: "k....." for y in range(99, 107)}}
def connect(out):
    res=dict(out)
    for sd in (-1,1):
        for y,row in JOIN.items():
            for i,ch in enumerate(row):
                x=JX0+i if sd<0 else 83-(JX0+i)
                if ch=="_": res.pop((x,y),None)
                elif ch=="k": res[(x,y)]=SKL
    return res
def build2(S=5):
    o,cv,b=build(S); return connect(o),cv
