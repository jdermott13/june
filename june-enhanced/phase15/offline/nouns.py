import spacy,json
n=spacy.load('en_core_web_md',disable=['ner','lemmatizer'])
p='/home/user/nc/game/own_words.json';J=json.load(open(p));ws=J['w'].split()
A=[];B=[]
for d,o in ((n.pipe([f"I saw the {w} today." for w in ws],batch_size=500),A),(n.pipe([f"She told me about {w}." for w in ws],batch_size=500),B)):
    for x in d: o.append(x[3 if o is A else 4])
pr=[t.pos_ for t in A];pr2=[t.pos_ for t in B]
C=[ [t.pos_ for t in d] for d in n.pipe(ws,batch_size=500)]
bits=[ '1' if (a in('NOUN','PROPN')) and b in('NOUN','PROPN') and c[0] in('NOUN','PROPN') else '0' for a,b,c in zip(pr,pr2,C)]
J['n']=''.join(format(int(''.join(bits[i:i+4]).ljust(4,'0'),2),'x') for i in range(0,len(bits),4))
json.dump(J,open(p,'w'))
print(bits.count('1'),[w for w,b in zip(ws,bits) if b=='1'][:60]);print([w for w,b in zip(ws,bits) if b=='0'][400:470])
