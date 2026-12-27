"""The app's Home Screen icon: the house at dusk, a 60 x 60 pixel picture.
Every size is a whole multiple of 60, so the pixels stay sharp.
Run from june-art/src:  python3 icon.py ../../june-enhanced/game"""
import os, sys
from PIL import Image, ImageDraw

OUT = (58, 38, 36)


def h(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def new(n, c):
    im = Image.new('RGBA', (n, n), h(c) + (255,))
    return im, ImageDraw.Draw(im)


def house():
    n=60; im,d=new(n,'#3e3a6b')
    bands=['#3b3768','#4a4079','#644a86','#865690','#ab6592','#cf7a8e','#ec9688','#f9b888','#fdd596']
    ys=[0,7,14,20,25,30,34,38,42]
    for c,y in zip(bands,ys): d.rectangle((0,y,n,n),fill=h(c))
    for y,c in zip(ys[1:],bands[1:]):              # one dithered row per band edge
        for x in range(0,n,2): im.putpixel((x,y-1),h(c)+(255,))
    for x,y in ((6,5),(17,3),(28,7),(12,14),(38,3),(3,20)): im.putpixel((x,y),h('#fff3cf')+(255,))
    for y in range(3,12):                          # crescent moon
        for x in range(46,56):
            if (x-50.5)**2+(y-6.5)**2<=16.5 and (x-48.3)**2+(y-5.3)**2>13: im.putpixel((x,y),h('#fff0c0')+(255,))
    # distant hill, lawn
    d.ellipse((-24,42,30,76),fill=h('#5a7468')); d.ellipse((32,43,84,76),fill=h('#4c665f'))
    d.rectangle((0,50,n,n),fill=h('#4f8a55')); d.line((0,50,n,50),fill=h('#7ab56a'))
    # chimney
    d.rectangle((40,12,46,26),fill=OUT); d.rectangle((41,13,45,26),fill=h('#b5524a'))
    for y in (16,19,22): d.line((41,y,45,y),fill=h('#8a3a3c'))
    d.line((41,13,41,25),fill=h('#d9776a')); d.rectangle((39,11,47,13),fill=OUT); d.line((40,12,46,12),fill=h('#e9d9bd'))
    # walls
    d.rectangle((11,29,48,52),fill=OUT); d.rectangle((12,30,47,51),fill=h('#f6e7c8'))
    for y in range(33,52,3): d.line((12,y,47,y),fill=h('#dcc6a2'))
    d.rectangle((44,30,47,51),fill=h('#d9bf9f')); d.rectangle((12,30,47,31),fill=h('#b99a80'))
    # roof with shingles
    for i in range(20):
        y=10+i; a=29.5-1.28*i-1.5; b=30.5+1.28*i+0.5; a,b=int(round(a)),int(round(b))
        d.line((a,y,b,y),fill=OUT)
        for x in range(a+2,b-1):
            t=(x-a)/(b-a); row=i//3; seam=(x+row*2)%5==0
            c='#e35a58' if t<.35 else '#cf4550' if t<.72 else '#ab3347'
            if i%3==2: c={'#e35a58':'#bb3f4a','#cf4550':'#a5323f','#ab3347':'#862838'}[c]
            elif seam: c={'#e35a58':'#cf4a50','#cf4550':'#b93b48','#ab3347':'#962d3f'}[c]
            im.putpixel((x,y),h(c)+(255,))
    d.rectangle((3,29,56,31),fill=OUT); d.line((4,30,55,30),fill=h('#fff3dc'))
    # attic window: a heart of lamplight
    for r,row in enumerate(("0110110","1111111","1111111","0111110","0011100","0001000")):
        for q,v in enumerate(row):
            if v=='1':
                for dx,dy in ((0,1),(1,0),(-1,0),(0,-1)): im.putpixel((27+q+dx,19+r+dy),h('#6b2233')+(255,))
    for r,row in enumerate(("0110110","1111111","1111111","0111110","0011100","0001000")):
        for q,v in enumerate(row):
            if v=='1': im.putpixel((27+q,19+r),h('#fff2b8' if r<2 and q<4 else '#ffd86e')+(255,))
    # windows
    for x in (14,37):
        d.rectangle((x,35,x+8,44),fill=OUT); d.rectangle((x+1,36,x+7,43),fill=h('#ffd86e'))
        d.rectangle((x+1,36,x+7,38),fill=h('#fff2b8')); d.line((x+4,36,x+4,43),fill=h('#fffaf0')); d.line((x+1,40,x+7,40),fill=h('#fffaf0'))
        d.point([(x+1,37),(x+1,38),(x+2,37),(x+7,37),(x+7,38),(x+6,37)],fill=h('#e98a90')); d.line((x+1,36,x+7,36),fill=h('#e98a90'))
        d.rectangle((x-1,45,x+9,46),fill=OUT); d.line((x,45,x+8,45),fill=h('#fffaf0'))
    # door
    d.rectangle((25,34,34,52),fill=OUT); d.rectangle((26,35,33,51),fill=h('#5fb0a4'))
    d.line((26,35,26,51),fill=h('#8ed6c8')); d.line((33,35,33,51),fill=h('#3f8a82'))
    d.rectangle((28,37,31,41),fill=h('#ffd86e'),outline=h('#2f5f5c')); d.rectangle((28,44,31,49),outline=h('#3f8a82')); im.putpixel((32,43),h('#ffe9a0')+(255,))
    # path, bushes, picket fence
    for y in range(53,60): k=y-53; d.line((25-k//2,y,34+k//2,y),fill=h('#e6cfa8' if y%2 else '#d5ba92'))
    d.rectangle((25,52,34,52),fill=h('#fff3dc'))
    for cx in (14,20,40,46):
        d.ellipse((cx-4,47,cx+4,54),fill=h('#274b35')); d.ellipse((cx-3,48,cx+3,53),fill=h('#3f7a45')); d.point([(cx-2,49),(cx-1,48),(cx,49)],fill=h('#7ab56a'))
        d.point([(cx+1,50),(cx-2,51)],fill=h('#f7a8b8'))
    for x in list(range(0,21,4))+list(range(39,60,4)):
        d.rectangle((x-1,53,x+2,60),fill=h('#5a4650')); 
    for a,b in ((0,20),(39,59)):
        d.rectangle((a,55,b,57),fill=h('#5a4650')); d.line((a,56,b,56),fill=h('#e8dccb'))
    for x in list(range(0,21,4))+list(range(39,60,4)):
        d.rectangle((x,54,x+1,60),fill=h('#fffaf0')); d.line((x+1,54,x+1,60),fill=h('#dccbb8'))
    return im


if __name__ == '__main__':
    im = house().convert('RGB')
    for size in (180, 540):
        im.resize((size, size), Image.NEAREST).save(os.path.join(sys.argv[1], f'icon-dusk-{size}.png'))
