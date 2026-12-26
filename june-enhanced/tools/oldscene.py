# compose old-game frames: room bg + sprite at a spot (as game.js draws it). python3 oldscene.py out.png view spot [outfit] [pose]
import json, sys
from PIL import Image
G='/home/user/enh/game/assets/'
m=json.load(open(G+'manifest.json'))
SH={}
def sheet(i):
    if i not in SH: SH[i]=Image.open(G+m['sheets'][i]).convert('RGBA')
    return SH[i]
def crop(r): return sheet(r[0]).crop((r[1],r[2],r[1]+r[3],r[2]+r[4]))
def scene(view, spot, outfit='housedress', pose=None, face=None):
    room=m['rooms'][view]; im=Image.new('RGBA',(180,320),(248,240,220,255))
    im.alpha_composite(crop(room['bg']),(0,0))
    sp=room['spots'][spot]; d=sp['view']; p=pose or sp['pose']
    s=m['sprites'].get(f"{outfit}|{d}|{p}") or m['sprites'][f"nightgown|{d}|{p}"]
    if 'mattress' in sp: tx=sp['x']-2; ty=sp['mattress']-m['mattress_row']
    else: tx=sp['x']-s['size'][0]//2; ty=sp['feet']-s['feet']
    im.alpha_composite(crop(s['r']),(tx+s['o'][0],ty+s['o'][1]))
    if s.get('overlay') and d=='front':
        f=m['faces'].get(face or s['face'])
        if f: im.alpha_composite(crop(f['r']),(tx+f['o'][0]+s['head'][0],ty+f['o'][1]+s['head'][1]))
    if sp.get('front'): fr=sp['front']; im.alpha_composite(crop(fr),(fr[5],fr[6]))
    return im, (tx,ty), s
if __name__=='__main__':
    a=sys.argv; im,_,_=scene(a[2],a[3],*(a[4:6]))
    im.resize((540,960),Image.NEAREST).save(a[1])
