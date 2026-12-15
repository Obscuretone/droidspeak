#!/usr/bin/env python3
"""Build Droidspeak.pdf from Droidspeak.md with Python 3 and ReportLab 4.

Run python3 render-spec.py [input.md] [output.pdf]. Each level-two heading
starts a page. Fail on overflow to keep the PDF and Markdown in sync.
"""
import math, re, sys, html, os
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor as C
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT,TA_RIGHT,TA_CENTER
from functools import lru_cache

src=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).with_name('Droidspeak.md'))
dest=Path(sys.argv[2]) if len(sys.argv)>2 else src.with_suffix('.pdf')
raw=src.read_text('utf-8-sig').strip()
W,H=A4
L=49
R=W-L
A=R-L
paper='#fffef9'
ink='#172a31'
teal='#006858'
orange='#d84620'
gray='#51656b'
line='#cdd8d4'
mono='#005749'
textcol='#203339'
# Use the fonts that ship with ReportLab so a clean checkout works offline.
for n,v in {'Normal':'','Strong':'Bd','Medium':'Bd','It':'It','StrongIt':'BI'}.items():
    fm.registerFont(TTFont(n,'Vera'+v+'.ttf'))
for normal in ['Normal','Medium','Strong']:
    fm.registerFontFamily(normal,normal=normal,bold='Strong',italic='It',boldItalic='StrongIt')
def clean(s):
    return re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',s).replace('**','').replace('`','').replace('\\|','|')
def glyph(s,font='Normal'):
    if font=='Courier':
        s=s.replace('−','-')
        s.encode('cp1252')
    else:
        for char in s:
            if ord(char) not in fm.getFont(font).face.charWidths:
                raise ValueError('Unavailable glyph: '+repr(char))
    return html.escape(s,quote=False)
def fmt(s,size,header=False):
    buf=''
    for item in re.split(r'(`[^`]+`|\*\*.+?\*\*|\*[^*]+?\*|\[[^\]]+\]\([^)]+\))',s):
        if item.startswith('`') and item.endswith('`'):
            buf+='<font name="Courier" size="%.2f" color="%s">%s</font>'%(size*.918,'#ffffff' if header else mono,glyph(item[1:-1],'Courier'))
        elif item.startswith('**') and item.endswith('**'):
            buf+='<b>'+fmt(item[2:-2],size,header)+'</b>'
        elif item.startswith('*') and item.endswith('*') and len(item)>1:
            buf+='<i>'+fmt(item[1:-1],size,header)+'</i>'
        elif item.startswith('[') and item.endswith(')') and '](' in item:
            tag,url=item[1:-1].split('](',1)
            buf+='<link color="'+teal+'" href="'+html.escape(url)+'"><u>'+fmt(tag,size)+'</u></link>'
        else:
            buf+=glyph(item)
    return buf
def para(s,w,fs,lead,face='Normal',color=textcol,align=TA_LEFT,header=False):
    style=ParagraphStyle('P',fontName=face,fontSize=fs,leading=lead,textColor=C(color),splitLongWords=True,alignment=align,spaceBefore=0,spaceAfter=0)
    p=Paragraph(fmt(s,fs,header),style)
    return p,p.wrap(w,10000)[1]
def write(x,y,s,font='Normal',fs=10,col=ink,track=0,align='l'):
    width=fm.stringWidth(s,font,fs)+track*(len(s)-1)
    x-=width*{'l':0,'c':.5,'r':1}[align]
    t=c.beginText(x,H-y)
    t.setFillColor(C(col));t.setFont(font,fs);t.setCharSpace(track);t.textOut(s);t.setCharSpace(0);c.drawText(t)
def rule(x,y,x2,y2,col=line,lw=.65,round=False):
    c.setLineCap(1 if round else 0); c.setLineWidth(lw); c.setStrokeColor(C(col)); c.line(x,H-y,x2,H-y2)
def circle(x,y,r,col):
    c.setFillColor(C(col)); c.circle(x,H-y,r,fill=1,stroke=0)
def rect(x,y,w,h,col):
    c.setFillColor(C(col)); c.rect(x,H-y-h,w,h,fill=1,stroke=0)
def stamp(x,y,k=1):
    for i,h in enumerate([6,20,30,16,8]):
        rule(x+(i*8+2.5)*k,y-h*k/2,x+(i*8+2.5)*k,y+h*k/2,teal,5*k,True)
def folio(n,total):
    rule(L,H-57,R,H-57)
    for i in range(total):
        x=L+.8+i*7
        height=10 if i+1==n else 5
        rule(x,H-35-height/2,x,H-35+height/2,orange if i+1==n else '#9cb1aa',2,True)
    write(R,H-32,'%02d  /  %02d'%(n,total),'Courier-Bold',8.7,gray,.1,'r')
def smooth(t):
    return .5-.5*math.cos(math.pi*max(0,min(1,t)))
def plot(top):
    y=top+180
    step=14
    x0=L+25
    length=A-50
    rule(L,top,R,top)
    write(L,top+23,'ASK  /  ka','Courier-Bold',10.6,teal,1.35)
    write(R,top+23,'SEMITONES','Courier',8.5,gray,1.15,'r')
    for i in range(51):
        x=x0+length*i/50
        for j in range(-7,11):
            if j not in (8,0,-5):
                circle(x,y-j*step,.56,'#cbd8d2')
        rule(x,y+step*8.4,x,y+step*8.4-(6 if i%5==0 else 2),'#839d95',.65)
    for j in (8,0,-5):
        rule(L,y-j*step,R,y-j*step,'#c3d1cb',.75)
    def at(u):
        return x0+u*length,y-step*(-5*smooth((u-.18)/.255)+13*smooth((u-.562)/.221))
    # Paint an expressive envelope around the three prescribed pitch anchors.
    for i in range(181):
        u=i/180
        x,v=at(u)
        a=math.sin(math.pi*u)**.36*(12+11*math.sin(4*math.pi*u-.8)**2+5*math.sin(11*math.pi*u)**2)
        rule(x,v-a,x,v+a,'#85c5b6',1.35,True)
    curve=c.beginPath()
    curve.moveTo(x0,H-y)
    for i in range(1,401):
        x,v=at(i/400)
        curve.lineTo(x,H-v)
    c.setLineCap(1);c.setLineWidth(3.1);c.setStrokeColor(C(teal));c.drawPath(curve)
    for u,p in ((.142,'0'),(.486,'-5'),(.84,'+8')):
        x,v=at(u)
        circle(x,v,7.8,paper); circle(x,v,5.7,orange)
        rule(x,v-9,x,v-29,orange,.9)
        write(x,v-34,p,'Courier-Bold',11.3,'#a73514',.1,'c')
def cover(title,intro):
    stamp(L,55,.88)
    write(R,59,'LANGUAGE SPECIFICATION    /    '+version,'Courier-Bold',9.4,teal,1.04,'r')
    fs=min(78,(A-16)/(fm.stringWidth(title,'Strong',1)-.047*(len(title)-1)))
    write(L-4,183,title,'Strong',fs,ink,-.047*fs)
    x=L-4+fm.stringWidth(title,'Strong',fs)-.047*fs*(len(title)-1)
    circle(x+10,177,6.6,orange)
    size=15.5
    while True:
        paragraphs=[para(part,A-8,size,size*1.49) for part in intro]
        height=sum(h for p,h in paragraphs)+10*(len(paragraphs)-1)
        if height<192 or size<=11:
            break
        size-=.3
    c.setLineWidth(.75)
    y=229
    for p,h in paragraphs:
        p.drawOn(c,L,H-y-h)
        y+=h+10
    plot(438)
def blocks(body):
    ls=body.strip().splitlines()
    i=0
    special=r'^(?:#{3,} |\||```|[-*] |\d+[.)] |>)'
    while i<len(ls):
        t=ls[i].strip()
        i+=1
        if not t or t=='---':
            continue
        if t.startswith('```'):
            z=[]
            while i<len(ls) and not ls[i].startswith('```'):
                z.append(ls[i]);i+=1
            i+=1
            yield 'code',z
        elif t.startswith('|'):
            lines=[t]
            while i<len(ls) and ls[i].strip().startswith('|'):
                lines.append(ls[i].strip());i+=1
            def table_cells(row):
                protected=re.sub(r'`[^`]*`',lambda m: m.group().replace('\\|','|').replace('|','\\|'),row.strip('|'))
                return [k.strip().replace('\\|','|') for k in re.split(r'(?<!\\)\|',protected)]
            rows=[table_cells(row) for row in lines]
            yield 'table', rows
        elif t.startswith('###'):
            yield 'h',t.lstrip('# ')
        else:
            while i<len(ls) and ls[i].strip() and not re.match(special,ls[i].strip()):
                t+=' '+ls[i].strip();i+=1
            if t.startswith(('- ','* ')):
                yield 'b',t[2:]
            elif re.match(r'\d+[.)] ',t):
                yield 'n',t
            else:
                yield 'p',t.lstrip('> ')
@lru_cache(None)
def sw(s,font,fs):
    return fm.stringWidth(s,font,fs)
def table(rows,y,sz,sp,draw):
    order=rows[1]
    align=[(TA_CENTER if q.startswith(':') else TA_RIGHT) if q.endswith(':') else TA_LEFT for q in order]
    rs=rows[:1]+rows[2:]
    N=len(rs[0])
    assert all(len(row)==N for row in rows), rows
    f=sz*(.91 if N<6 else .86)
    pad=(8 if N<6 else 5)*sz/11
    lead=1.36*f
    vp=5.25*sp if len(rows)<12 else 4.35*sp
    def measure(cell,font):
        return sum(sw(chunk if i%2 else clean(chunk),'Courier' if i%2 else font,f*.918 if i%2 else f) for i,chunk in enumerate(cell.split('`')))
    avail=A-2*pad*N
    full=[];floor=[]
    for j in range(N):
        cells=[r[j] for r in rs]
        face='Medium' if j else 'Strong'
        full.append(max(measure(v,face) for v in cells)+2.1)
        floor.append(max(max((measure(w,face) for w in cell.split()),default=0) for cell in cells)+1.5)
    if sum(full)<=avail:
        spare=avail-sum(full)
        widths=[w+spare*(w**.55)/sum(z**.55 for z in full) for w in full]
    elif sum(floor)>=avail:
        widths=[w*avail/sum(floor) for w in floor]
    else:
        lo,hi=0,max(full)+1
        for k in range(25):
            mid=(lo+hi)/2
            widths=[min(b,max(a,mid*math.sqrt(b))) for a,b in zip(floor,full)]
            if sum(widths)>avail: hi=mid
            else:lo=mid
    for rowid,row in enumerate(rs):
        pars=[]
        for j,cell in enumerate(row):
            face='Medium' if not rowid or not j else 'Normal'
            color=('#ffffff' if not rowid else (ink if j else teal))
            pars.append(para(cell,widths[j],f,lead,face,color,align[j],not rowid))
        h=max(k[1] for k in pars)+2*vp
        if draw:
            if not rowid:rect(L,y,A,h,'#14534c')
            elif rowid%2==0:rect(L,y,A,h,'#eff5f0')
            x=L+pad
            for j,(p,ph) in enumerate(pars):
                p.drawOn(c,x,H-y-(h+ph)/2+.45)
                x+=widths[j]+pad*2
            if rowid:rule(L,y+h,R,y+h,line,.5)
        y+=h
    return y
def layout(items,sz,sp,draw=False):
    y=139
    prev=''
    for k,body in items:
        if prev:
            gap=13 if k=='h' else 6 if prev=='h' else 4.75 if k in ('b','n') and prev==k else 10 if k in ('code','table') or prev in ('table','code') else 8
            y+=gap*sp
        if k=='table':
            y=table(body,y,sz,sp,draw)
        elif k=='code':
            fs=min(sz*.92,(A-28)/max(1,max((sw(t,'Courier',1) for t in body),default=1)))
            h=fs*1.48*len(body)+18*sp
            if draw:
                rect(L,y,A,h,'#eaf2ee');rect(L,y,2.6,h,teal)
                for i,t in enumerate(body):write(L+13,y+9*sp+fs*(1+i*1.48),t.replace("−","-"),'Courier',fs,ink)
            y+=h
        else:
            x=L
            if k=='h':
                p,h=para(body,A,sz*1.23,sz*1.57,'Strong',teal)
            else:
                if k in ('b','n'):
                    x+=17
                    if k=='b' and draw:circle(L+5,y+sz*.77,2.1,orange)
                    if k=='n':
                        num,body=body.split(' ',1)
                        if draw:write(L,y+sz*1.04,num,'Courier-Bold',sz*.83,teal)
                p,h=para(body,R-x,sz,sz*(1.36+.105*sp))
            if draw:p.drawOn(c,x,H-y-h)
            y+=h
        prev=k
    return y
def page(n,title,body):
    stamp(L,42,.5)
    write(L+26,46,'Droidspeak','Strong',11.5,ink,-.3)
    write(R,45,'LANGUAGE SPECIFICATION    /    '+version,'Courier',8.35,gray,.9,'r')
    rule(L,63,R,63)
    title=clean(re.sub(r'^(?:\d+[\.\):]?\s*[·—-]?\s+)','',title))
    write(L,109,str(n).zfill(2),'Courier-Bold',21.5,orange,-.8)
    rule(L+40,87,L+40,113,'#b8c9c1',.8)
    size=min(28,(A-55)/(fm.stringWidth(title,'Strong',1)-.028*(len(title)-1)))
    write(L+54,109,title,'Strong',size,ink,-.028*size)
    items=list(blocks(body))
    for m in range(20):
        size=max(7.5,11.35-m*.19)
        sp=max(.5,1.09-.057*m)
        bottom=layout(items,size,sp)
        if bottom<H-74:break
    print('%02d  %-39s  %.2f pt   occupied %3d%%'%(n,title,size,100*(bottom-139)/(H-74-139)))
    if bottom>H-66:raise ValueError('Overflow on '+title)
    layout(items,size,sp,True)
parts=re.split(r'^##\s+(.+?)\s*$',raw,flags=re.M)
title,intro=parts[0].split('\n',1)
title,version=clean(title.lstrip('# ').strip()).rsplit(' ',1)
intro=intro.strip().split('\n\n')
pages=[(title,intro)]+list(zip(parts[1::2],parts[2::2]))
# Reproducible metadata defaults to the date of the 0.4 specification.
os.environ.setdefault('SOURCE_DATE_EPOCH', '1797292800')
c=Canvas(str(dest),pagesize=A4,pageCompression=1,invariant=1)
c.setCreator('Droidspeak')
c.setSubject('Acoustic vocabulary, sender, listener and interoperability tests')
c.setTitle(title+' '+version+'  /  Language specification')
c.setAuthor('Droidspeak')
for n,(tit,body) in enumerate(pages):
    rect(0,0,W,H,paper)
    key='p'+str(n)
    c.bookmarkPage(key);c.addOutlineEntry(clean(tit),key,level=0)
    if n==0:cover(tit,body)
    else:page(n,tit,body)
    folio(n+1,len(pages))
    c.showPage()
c.save()
