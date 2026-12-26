import sys, json
sys.path.insert(0,'.'); sys.path.insert(0,'../../art-pipeline/src'); sys.path.insert(0,'../../art-pipeline/tools')
import june_outfits as O, june_front as J
out={}
for oid in O.CHOSEN:
    img=O.outfit(oid)
    J.to_image(img).save(f'/home/user/p5/ref/{oid}_front.png')
    out[oid]={f"{x},{y}":c for (x,y),c in img.items()}
    try:
        import june_back as BK
        ib=BK.outfit(oid)
        J.to_image(ib).save(f'/home/user/p5/ref/{oid}_back.png')
    except Exception as e: print('back fail',oid,e)
json.dump(out,open('/home/user/p5/ref/outfits_front.json','w'))
print('done')
