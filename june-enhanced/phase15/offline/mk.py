import spacy,numpy as np,json,base64,re,sys
from wordfreq import top_n_list,word_frequency
n=spacy.load('en_core_web_md');V=n.vocab
N=int(sys.argv[1]);D=int(sys.argv[2])
extra="darling sweetheart gingham casserole meatloaf apron icebox streetcar kowalski rummy checkers nightie nightgown housedress sundress capris cardigan twirl curtsy hug smooch snuggle cuddle lemonade malt soda crossword knitting sewing dusting laundry clothesline".split()
ws=[];seen=set()
for w in top_n_list('en',60000)+extra:
    if len(ws)>=N: break
    if w in seen or not re.fullmatch(r"[a-z]{2,}",w): continue
    if w in ("i","a"): pass
    if w not in V.strings and w not in extra: continue
    if not V.has_vector(w): continue
    if word_frequency(w,'en')<1e-7 : continue
    seen.add(w);ws.append(w)
for w in extra:
    if w not in seen and V.has_vector(w): ws.append(w);seen.add(w)
X=np.array([V.get_vector(w) for w in ws],dtype=np.float64)
X/=np.linalg.norm(X,axis=1,keepdims=True)+1e-9
f=np.array([max(word_frequency(w,'en'),1e-8) for w in ws]);a=1e-3;sw=a/(a+f)
mu=(X*(f*sw)[:,None]).sum(0)/(f*sw).sum()
X=X-X.mean(0)
U,S,Vt=np.linalg.svd(X,full_matrices=False)
print('kept var',(S[:D]**2).sum()/(S**2).sum())
Y=X@Vt[:D].T
Y/=np.linalg.norm(Y,axis=1,keepdims=True)+1e-9
q=np.clip(np.round(Y*127/np.abs(Y).max()),-127,127).astype(np.int8)
w8=np.clip(np.round(sw*255),1,255).astype(np.uint8)
json.dump({"d":D,"w":" ".join(ws),"s":base64.b64encode(w8.tobytes()).decode(),"v":base64.b64encode(q.tobytes()).decode()},open('/home/user/nc/game/own_words.json','w'))
print(len(ws))
