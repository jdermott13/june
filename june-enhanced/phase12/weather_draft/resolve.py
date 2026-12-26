"""resolve.py <dir>: settles the known merge conflicts; stops on any it doesn't know"""
import re,sys
d=sys.argv[1]; n=0
def go(f,fn):
    global n
    s=open(f"{d}/{f}").read()
    def sub(m):
        global n
        r=fn(m[1],m[2]); assert r is not None,(f,m[0][:900]); n+=1; return r
    s=re.sub(r"<<<<<<< live\n(.*?)=======\n(.*?)>>>>>>> weather\n",sub,s,flags=re.S); open(f"{d}/{f}","w").write(s)
def game(a,b):
    if 'holToday(now) === "july4"' in a and "wxCoat" in b: return a+b.replace("&& wxCoat(now))","&& wxCoat(now) && !HOL_COSTUMES[outfit])").replace("in the cold","in the cold (her Halloween costume stays on)")
    if "HOL_COSTUMES" in a and '.concat("wintercoat")' in b: return a.replace("...Object.keys(HOL_COSTUMES)]",'...Object.keys(HOL_COSTUMES), "wintercoat"]')
    if "OUTSIDE: ${wxText(now, true)}" in b and "Earlier today" in a: return "- OUTSIDE: ${wxText(now, true)}\n"+a
    if "dateCost(id)" in a and "wxDateLook" in b: return a.replace("done: [] }","done: [], wx: wxDateLook(now) }")
    if "How she feels" in a and "The weather:" in b: return "The weather: ${wxText(now)}\n"+a
    if "rummyTick(now);" in a and "wxTick" in b: assert a.count("rummyTick(now);")==1; return a.replace("rummyTick(now);","wxTick(now); rummyTick(now);")
    if "June is ${captionDoing(p.a)}" in a and "washSaving" in b:
        a=a.replace("${captionDoing(p.a)}.)`",'${washSaving(now) ? "bringing the wash in out of the " + (weather(now).kind === "snow" ? "snow" : "rain") : captionDoing(p.a)}.)`',1)
        k='else if (p.view === S.view) t = "(June is on her way.)";'; assert a.count(k)==1
        return a.replace(k,'else if (p.view === S.view) t = p.outfit === "wintercoat" ? "(June is buttoning up her coat.)" : "(June is on her way.)";')
    if "HOW SHE FEELS" in a and "OUTSIDE:" in b: return "OUTSIDE: ${wxText(now)}\n"+a
def sw(a,b):
    have=set(re.findall(r'"([^"]+)"',a)); add=[x for x in re.findall(r'"(assets/[^"]+|[a-z]+\.js)"',b) if x not in have]
    i=a.rindex("];"); return a[:i]+"".join(f', "{x}"' for x in add)+a[i:]
go("game.js",game); go("sw.js",sw); go("index.html",lambda a,b:a+b if "dWx" in b or 'id="season"' in b else None)
go("clothes.js",lambda a,b:a if 'style === "boots" ? 145.5' in a and 'style === "boots" ? 145.5' in b else None)
print(n,"conflicts settled")

# one-line changes outside the conflicts
p=f"{d}/motion.js"; s=open(p).read(); a="return { boxes, floor: FLOOR, grab,"; assert s.count(a)==1
open(p,"w").write(s.replace(a,"return { boxes, left: this.comp.loop ? undefined : this.comp.frames.length - 1 - i, floor: FLOOR, grab,"))
p=f"{d}/sw.js"; s=open(p).read(); open(p,"w").write(re.sub(r'^const C = .*',f'const C = "june-enh-weather1";',s,flags=re.M))
