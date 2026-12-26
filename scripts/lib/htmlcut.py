"""Offset-preserving HTML tree: lets us cut exact elements without reformatting the page."""
from html.parser import HTMLParser
VOID=set('area base br col embed hr img input link meta source track wbr'.split())
class N:
    __slots__='tag attrs start open_end end kids parent'.split()
    def __init__(s,tag,attrs,start,oe,parent): s.tag,s.attrs,s.start,s.open_end,s.end,s.kids,s.parent=tag,dict(attrs),start,oe,None,[],parent
class P(HTMLParser):
    def __init__(s,t):
        super().__init__(convert_charrefs=False); s.t=t; s.lo=[0]
        for i,c in enumerate(t):
            if c=='\n': s.lo.append(i+1)
        s.root=N('#',[],0,0,None); s.cur=s.root; s.feed(t); s.root.end=len(t)
    def off(s): l,c=s.getpos(); return s.lo[l-1]+c
    def handle_starttag(s,tag,a):
        o=s.off(); e=o+len(s.get_starttag_text()); 
        if tag in('li','option','p') and s.cur.tag==tag: s.cur.end=o; s.cur=s.cur.parent
        n=N(tag,a,o,e,s.cur); s.cur.kids.append(n)
        if tag in VOID: n.end=e
        else: s.cur=n
    def handle_startendtag(s,tag,a):
        o=s.off(); e=o+len(s.get_starttag_text()); n=N(tag,a,o,e,s.cur); n.end=e; s.cur.kids.append(n)
    def handle_endtag(s,tag):
        n=s.cur
        while n and n.tag!=tag: n=n.parent
        if not n or n is s.root: return
        o=s.off(); e=s.t.index('>',o)+1; c=s.cur
        while c is not n: c.end=o; c=c.parent
        n.end=e; s.cur=n.parent
def walk(n):
    for k in n.kids: yield k; yield from walk(k)
def cut(t,spans):
    out=[];p=0
    for a,b,r in sorted(spans):
        if a<p: continue
        # take indentation and newline with a removed line
        if r=='':
            i=a
            while i>0 and t[i-1] in ' \t': i-=1
            j=b
            while j<len(t) and t[j] in ' \t': j+=1
            if (i==0 or t[i-1]=='\n') and j<len(t) and t[j]=='\n': a,b=max(i,p),j+1
        out.append(t[p:a]); out.append(r); p=b
    return ''.join(out)+t[p:]
