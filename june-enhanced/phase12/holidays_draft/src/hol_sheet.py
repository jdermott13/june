import sys, json
from PIL import Image
import holidays as Q
g='/home/user/hol/game/assets/'; m=json.load(open(g+'manifest.json'))
def bg(v,sh=False):
    r=(m['shop']['rooms'][v] if sh else m['rooms'][v])['bg']; return Image.open(g+m['sheets'][r[0]]).convert('RGBA').crop((r[1],r[2],r[1]+r[3],r[2]+r[4]))
days=sys.argv[2].split(','); S=int(sys.argv[3]) if len(sys.argv)>3 else 3
ims=[]
for d in days:
    for v in Q.VIEWS_ALL:
        for sh in (False,True) if v=='living_couch' else (False,):
            B,F=Q.decor(d,v,sh)
            if B or F:
                im=bg(v,sh); im.alpha_composite(Q.flatten(B).crop((0,0,180,236))); im.alpha_composite(Q.flatten(F).crop((0,0,180,236))); ims.append(im.crop((0,20,180,236)))
n=min(4,len(ims)); rows=-(-len(ims)//n); o=Image.new('RGB',(n*184*S,rows*220*S),'white')
for i,im in enumerate(ims): o.paste(im.convert('RGB').resize((180*S,216*S),0),((i%n)*184*S,(i//n)*220*S))
o.save(sys.argv[1])
