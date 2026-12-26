import sys, os, json
sys.dont_write_bytecode=True
sys.path.insert(0,"/mnt/project-files/june-art/src")
import numpy as np
import june_front as J
import forms
# capture shade output + intermediates by wrapping
cap={}
orig_shade=J.shade
def shade_wrap(cv, ramps, **kw):
    tone, mat = orig_shade(cv, ramps, **kw)
    cap['tone0']=tone.copy(); cap['mods']=kw['mods'].copy()
    return tone, mat
J.shade=shade_wrap
orig_cs=J.contact_shadows
def cs_wrap(cv, tone, fo, amount=1):
    cap['tone_pre_cs']=tone.copy()
    t=orig_cs(cv,tone,fo,amount); cap['tone_cs']=t.copy(); return t
J.contact_shadows=cs_wrap
cv=J.build(); img=J.render(cv)
names=[n for n,_ in cv.parts]
owner=[[names[o] if o>=0 else "" for o in row] for row in cv.owner]
out=dict(owner=owner, normal=np.round(cv.normal,6).tolist(), local=np.round(cv.local,4).tolist(),
  tone0=cap['tone0'].tolist(), tone_cs=cap['tone_cs'].tolist(), mods=np.round(cap['mods'],6).tolist(),
  img={f"{x},{y}":c for (x,y),c in img.items()})
json.dump(out, open("ref/front_ref.json","w"))
print(len(img), names)
