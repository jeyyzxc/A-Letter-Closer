"""Tabi Tayo? A Letter Closer · friendship film. Coordinates at 1080 × 1920."""
import reel as r
from reel import (sk, np, cv2, math, sin,cos,pi,sqrt,Path,sys,subprocess,os,random,time,cache,
    W,H,R,ff,out,ease,mix,pop,ramp,sat,paint,clr,grad,move,box,dot,line,path,star,heart,shade,font,tw,tx,image,
    pic,phone,tap,hand,icon,code,samp)
from functools import lru_cache
from fontTools.ttLib import TTFont
for name,w in [('B',800),('X',900),('J',700)]:
    p=Path('cache/friend-'+name+'.ttf')
    if not p.exists():
        typ=TTFont(f'../../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-{w}-normal.woff2')
        typ.flavor=None;typ.save(p)
    r.faces[name]=sk.Typeface.MakeFromFile(str(p))
fps=30
B=60/98
cuts=[0]+[round((.49+n*B)*fps) for n in [8,16,24,28,36,40,48,54,64,72,80,88,96,104,112,120,128,136]]+[2685]
ink='#182948'; deep='#101b3d'; sky='#93c9f6'; blue='#2255ac'; mustard='#ffc749'; mango='#ffa02e'; coral='#c94232'; milk='#fffaec'; moss='#31584b'; plum='#752c45'; pink='#ffb295'; cream='#ffeac4'
def art(i):return 'bb'+str(i)
def get(i):return pic(art(i))
def text(s,x,y,size,face='B',c=ink,w=882,a=1,tr=-1.5,align='c'):
    tx(s,x,y,size,face,c,align,a,tr,w)
def fly(t,s,y,size=116,f='B',c=ink,w=884,x=527,delay=0,tr=-3.4):
    u=out(t,delay,.52)
    if u>0:text(s,x,y+66*(1-u),size,f,c,w,sat(1.7*u),tr)
def write(t,s,x,y,size=86,c=coral,ang=-4,width=842):
    with move(x,y,1,ang):
        cv.save();cv.clipRect(R(-width*.57,-size*1.35,width*1.16*ease(t,0,.69),size*2))
        text(s,0,0,size,'H',c,width,1,-1);cv.restore()
def stroke(t,x,y,w=430,col=coral,rot=-2):
    with move(x,y,w/480,rot):
        cv.save();cv.clipRect(R(-258,-82,530*ease(t,0,.42),170))
        path([(-234,4),(-120,-25,165,-17,232,3),(169,4,136,9,113,16)],col,.97,8)
        cv.restore()
def crop(i,sx,sy,sw,sh,x,y,w,h=None):
    im=get(i);k=im.width()/390
    cv.drawImageRect(im,R(sx*k,sy*k,sw*k,sh*k),R(x,y,w,h or w*sh/sw),samp)
def tape(x,y,w=199,ang=-8,c=mustard):
    with move(x,y,1,ang):
        path([(-w/2,-29),(w/2,-29),(w/2-9,-16),(w/2,-2),(w/2-8,9),(w/2,29),(-w/2,29),(-w/2+11,17),(-w/2,0),(-w/2+10,-12)],c,.83,close=True)
        for j in range(int(w/26)-1):line(j*26-w/2+9,24,j*26-w/2+39,-24,milk,.37,4)
def flash(t):
    if 0<=t<.29:box(0,0,W,H,'#fffbe1',0,.76*(1-out(t,0,.29)))
def shine(t,x,y,col=mustard,z=1):
    for i in range(3):
        star(x+64*cos(2.1*i+t*.48)*z,y+75*sin(2.1*i+t*.48)*z,(17+9*cos(t*4+i*2))*z,col,.93,12*t+21*i)
def flick(t,x,y,angle=0,c=mustard,z=1):
    with move(x,y,z,angle):
        for j in range(3):
            with move(0,0,1,j*33-33):
                line(0,-34,0,-34-(69-24*abs(1-j))*pop(t,j*.07,.52),c,1,10)
def daisy(t,x,y,z=1,ang=0):
    with move(x,y,z,ang+t*12):
        for i in range(9):
            with move(0,0,1,i*40):
                cv.drawOval(R(-15,-60,30,50),paint(milk))
        dot(0,0,26,mustard);dot(-8,-2,2.4,ink);dot(8,-2,2.4,ink)
        path([(-7,5),(0,12,7,4)],ink,1,2.4)
@cache(7)
def base(which):
    p={'paper':['#f6d7a9','#fff4d9','#ffedc7','#f2cb96'],
       'book':['#fff3d2','#fffcf1','#fff1c6','#ffcb84'],
       'perry':['#aecbe6','#e2eeff','#98c2f2','#5778ba'],
       'mint':['#b9dccc','#ebf3cf','#fff2cc','#ffcc91'],
       'gold':['#ffce64','#ffe6a0','#ffdb6a','#f98e37'],
       'blue':['#152546','#1b417b','#435d95','#87aedc'],
       'indigo':['#101632','#1e2956','#473864','#bd6753'],
       'dusk':['#11142e','#1c224c','#753d50','#e78b43']}[which]
    dark=which in ['blue','indigo','dusk']
    surf=sk.Surface(W,H);c=surf.getCanvas()
    c.drawPaint(grad(167,-80,921,2105,p))
    if which in ['paper','perry','book','mint']:
        c.save();c.rotate(23)
        for j in [100,230,1512,1640,1770]:
            c.drawRect(R(j,-1010,69,3600),paint('#753537',.094,0,28))
        c.restore()
        for j in range(-4,45):
            c.drawLine(0,j*53,W,j*53-16,paint(blue,.094,1.3))
        if which!='book':
            for j in range(0,28):c.drawLine(j*53,0,j*53+27,H,paint(blue,.077,1.4))
        else:
            for j in [54,61]:c.drawLine(j,0,j,H,paint(coral,.28,1.6))
    elif dark:
        g=sk.GradientShader.MakeRadial((180,871),777,[clr('#4786df',.3),clr('#99baff',0)])
        c.drawPaint(sk.Paint(Shader=g))
    else:
        for i in range(24):
            c.save();c.translate(540,992);c.rotate(i*15)
            tri=sk.Path();tri.moveTo(0,0);tri.lineTo(-66,-1600);tri.lineTo(104,-1600);tri.close()
            c.drawPath(tri,paint(milk,.14));c.restore()
    a=surf.makeImageSnapshot().toarray(colorType=sk.ColorType.kBGRA_8888_ColorType)
    noise=np.random.default_rng(225).normal(0,3.1 if not dark else 1.82,(H,W)).astype(np.int16)
    for j in range(3):a[:,:,j]=np.clip(a[:,:,j]+noise,0,255)
    return sk.Image.fromarray(a,colorType=sk.ColorType.kBGRA_8888_ColorType,alphaType=sk.AlphaType.kOpaque_AlphaType)
def bg(kind,t=0,a=1):
    if a<=0:return
    b=base(kind)
    if a==1 and buf.shape[1]==W:np.copyto(buf,np.asarray(b))
    else:image(b,540,960,W,H,a)
    if kind in ['blue','indigo','dusk']:
        rng=random.Random(77)
        for j in range(67):
            x=rng.randrange(W);y=(rng.randrange(H)-t*(11+j%11))%H
            v=(.52+.44*sin(t*2+j))*a
            if j%6==0:star(x,y,5+j%10,milk,.77*v,24*sin(t+j))
            else:dot(x,y,1+j%4,cream,v*.7)
def flutter(t,n=48,front=False):
    rng=random.Random(816)
    for j in range(n):
        a=rng.randint(0,1280)-100;b=rng.randint(0,2260);v=rng.randrange(183,522)
        x=a+62*sin(t*2+j);y=(b+t*v)%2260-186
        if front and 201<x<853 and 327<y<1473:continue
        z=rng.uniform(.53,1.31)
        with move(x,y,z,j*123+t*(76+j%13)):
            box(-10,-17,20*abs(cos(t*5+j))+.7,36,[coral,mustard,sky,'#fa8c89',milk][j%5],2,.88)
def fold(t,d,target,span=.44):
    u=ease(t,d-span,span)
    if 0<u<=1:
        with move(0,2260*(1-u),1,-5*(1-u)):
            box(-180,-13,1550,2190,ink,0,.14)
            image(base(target),540,960,W,H)
            line(0,1,W,1,milk,1-u,6)
def panel(i,x,y,w,rot=0,margin=21,foot=26,cap='',k=1):
    with move(x,y,w/880,rot):
        shade(-440,-440,880,880+foot,5,.94,1.17)
        box(-440,-440,880,880+foot,'#fffaf0',6)
        cv.save();cv.clipRect(R(-440+margin,-440+margin,880-margin*2,880-margin*2))
        image(get(i),0,0,(882-margin*2)*k)
        cv.restore()
        if cap:text(cap,0,434+foot*.56,68,'H',ink,775,1,-.6)
def bubble(t,s,x,y,right=False,fs=54,c=None,limit=780):
    if t<-.21:return
    u=pop(t,-.2,.46);q=out(t,0,.33)
    w=mix(142,min(limit,tw(s,fs,'J',-1.25)+115),q)
    h=134
    sign=1 if right else -1
    fill=c or (blue if right else milk)
    with move(x-sign*w/2,y+(1-u)*52,u):
        shade(-w/2,-h/2,w,h,65,.65,.93)
        box(-w/2,-h/2,w,h,fill,65)
        with move(0,0,sign,0,1):path([(w/2-95,49),(w/2-50,76,w/2-3,75,w/2+4,66),(w/2-20,55,w/2-12,25,w/2-13,19)],fill,close=True)
        cl=milk if fill in [blue,ink,coral,deep] else ink
        if q<.54:
            for j in range(3):dot(29*j-29,-6*sin(t*16-j),8,cl,.66)
        else:text(s,0,18,fs,'J',cl,w-85,ramp(q,.54,.4),-1.25)
def rays(t,x,y,scale=1):
    with move(x,y,scale,6*sin(t*2)):
        for j in range(10):
            with move(0,0,1,36*j):line(0,-76,0,-98-7*sin(t*4+j),mango,1,9)
        dot(0,0,63,mustard);dot(-20,-6,5,ink);dot(20,-6,5,ink)
        path([(-17,11),(0,29,18,9)],ink,1,5)
def label(s,x,y,col=ink,fc=milk,rot=0,fs=36):
    w=tw(s,fs,'B',2.2)+80
    with move(x,y,1,rot):
        box(-w/2,-42,w,83,col,6)
        text(s,0,13,fs,'B',fc,w-51,1,2.2)
def intro(t,d):
    bg('book',t)
    u=ease(t,1.01,.87);f=ease(t,d-.56,.52)
    with move(0,-52*u-580*f):
        panel(0,527,942-18*cos(t*1.43),953-169*u,-4+1.8*sin(t*1.33),23,68,'',1.01+.048*t/d)
        tape(528,489+72*u,227,-7)
        text('First day ng',525,317,92,'J',ink,890,1,-3)
        fly(t+.4,'college.',442,162,'H',coral,870,546,0,-2)
        rays(t,899,344,.83)
    with move(1370*f,0):
        bubble(t-.52,'May katabi ka na?',98,1438-217*u,False,60)
        bubble(t-2.02,'Wala pa.',921,1368,True,59,blue)
        bubble(t-3.16,'Tabi tayo?',921,1528,True,62,blue)
        if t>3.25:flick(t-3.25,517,1544,-88,coral,.7)
    if f:panel(1,523,2277-1323*f,942,14-17*f,21,96,'Mika  +  Lia')
def years(t,d):
    bg('book')
    u=out(t,1.04,.53);v=out(t,2.21,.58)
    panel(1,523-104*u,994+25*t+1160*ease(t,2.29,.59),927,-3+2*t-12*u,21,96,'Mika  +  Lia',1+.053*min(1,t))
    if u:panel(2,1710-1158*u,1012+1230*ease(t,2.33,.61),918,25-20*u,21,97,'thesis nights',1+.025*min(1,t-1))
    if v:panel(3,532,2350-1315*v,953,-18+16*v+1.6*sin(2*t),20,98,'Class of 2026',1+.043*ramp(t,2.6,2.2))
    fly(t+.25,'Four years',320,105,'B',ink,855)
    fly(t+.05,'later…',437,144,'H',coral,865)
    if t>2.44:
        flutter(t,91,True)
        shine(t,902,1389,coral,.71)
    else:
        daisy(t,147,532,.98)
        shine(t,907,548,coral,.81)
    for j in [0,1.22,2.45]:flash(t-j)
    fold(t,d,'indigo',.43)
def packing(t,d):
    bg('indigo',t)
    fly(t+.18,'Kinagabihan…',380,118,'H',cream)
    u=out(t,-.12,.67)
    with move(0,0,1,0):
        panel(5,533-1148*(1-u),887+15*sin(t*1.41),831+12*t,2.5-.90*t,19,18,'',1+.027*t)
    shine(t,942,495,mustard,.6)
    bubble(t-.96,'Bestie, lipat na ’ko bukas.',96,1332,False,50,mustard,850)
    bubble(t-2.60,'6 AM ang bus pa-Manila.',96,1492,False,51,mustard,850)
    if t>d-.5:
        v=ease(t,d-.50,.5)
        bg('indigo',t,v)
        panel(6,1896-1362*v,849,901,-14+11*v,20,25)
def lia(t,d):
    bg('indigo',t+4.9)
    panel(6,534,849-25*sin(t*1.7),901+20*t,-3+1.7*t,20,25,'',1+.033*t)
    tape(540,406,235,-8,sky)
    bubble(t-.14,'Bago ka umalis…',925,1329,True,57)
    bubble(t-1.06,'may pahabol ako.',925,1484,True,57)
    shine(t,921,582,sky,.48)
    fold(t,d,'paper',.43)

def brand(t,d):
    bg('paper',t)
    u=out(t,-.08,.77);v=ease(t,.33,.85)
    k=out(t,.89,.96)
    fly(t+.02,'Meet',341,104,'H',coral,585)
    fly(t-.19,'A Letter Closer',505,149,'R',plum,914)
    stroke(t-.49,744,556,343,coral)
    with move(531,2270-1142*u+104*v+17*sin(t*2.13),.94+.05*v,-12+12*u+2*cos(t*1.89)):
        shade(-408,-257,816,516,18,1,1.4)
        box(-408,-257,816,516,'#364e75',17)
        if v>.5:path([(-408,-245),(0,-250-(2*v-1)*286),(408,-245)],'#243557',close=True)
        with move(0,58-346*k,1,1.4*sin(t*2.06)):
            shade(-345,-292,690,438,10,.5)
            box(-345,-292,690,438,milk,11)
            image('logo',0,-165,192)
            text('Para sa bestie mo.',0,-6,83,'H',ink,624)
            heart(0,66,55,coral,1,9)
        if v<.1:box(-405,-254,810,493,'#364e75',16,1-ease(v,0,.1))
        path([(-408,-249),(0,54),(408,-249),(408,241),(402,257,390,257),(-391,257),(-408,256,-408,236)],'#435876',close=True)
        path([(-398,255),(0,-21),(400,255)],'#536888',close=True)
        line(-392,250,0,-21,'#bcd1e9',.55,3)
        line(0,-21,395,251,'#bcd1e9',.55,3)
        if v<=.5:path([(-407,-252),(0,65-v*616),(407,-252)],'#647c9e',close=True)
        if t<.85:
            vv=ease(t,.35,.5)
            dot(0,18+283*vv,81*(1-vv),mango)
            dot(0,18+283*vv,69*(1-vv),ink,.6,3)
            star(0,18+283*vv,53*(1-vv),milk,1,12+80*vv)
    shine(t,140,804,mango,.69);shine(t,914,962,blue,.68)
    if t>d-.61:
        q=ease(t,d-.61,.61)
        bg('perry',t,q)
        phone(t,'home390',525,2440-1444*q,600,9*(1-q))
def home(t,d):
    bg('perry',t)
    fly(t+.21,'No sign-up.',308,89,'B',ink)
    def content():
        image('home390',0,0,390,844)
        tap(t-1.64,-14,77,cream)
    phone(t,content,525,996+27*sin(t*1.32),600+39*ease(t,0,2.02))
    flick(t-.28,174,1195,-77,blue,.6)
    fold(t,d,'book')
def compose(t,d):
    bg('book',t)
    fly(t+.29,'Paano mo',344,99,'B',ink)
    fly(t+.08,'sisimulan?',491,151,'H',coral)
    with move(525,1009+103*(1-out(t,-.06,.58))-48*ease(t,1.4,3),.95+.059*ease(t,.22,4)):
        shade(-445,-317,890,634,17,1,1.35)
        box(-445,-317,890,634,'#fffaf4',16)
        with move(-430,-241,2.629):
            crop('type',32,287,327,181,0,0,327)
            for i,(row,s,begin,length) in enumerate([(104,'Ang daming bakanteng upuan noon.',.49,1.49),(138,'Buti na lang sa tabi mo ako umupo.',2.11,1.64),(206,'Salamat sa apat na taon, bestie.',3.76,1.47)]):
                step=ramp(t,begin,length)
                limit=[301,293,256][i]
                sx=9+limit*int(len(s)*step)/len(s)
                if i==2:sx=9
                if step<1 or i==2:
                    cv.save();cv.clipRect(R(sx,row-21,313-sx,26))
                    crop('type',41,544,308,26,9,row-21,308,26)
                    cv.restore()
                    if t>=begin-.14 and i<2:line(sx,row-15,sx,row+1,plum,.92,1)
        tape(-286,-311,216,-8,sky)
        daisy(t,387,304,.9)
    write(t-2.89,'Simulan sa unang araw.',511,1449,86,blue,-3.1,844)
    fold(t,d,'mint')
def gradset(t,d):
    bg('mint',t)
    fly(t+.19,'Pili ng tema.',374,111,'B',ink)
    write(t-.22,'Graduation!',532,526,126,coral,-3,777)
    with move(528,1041+990*(1-out(t,-.04,.63))-30*ease(t,1.2,2.36),.941+.065*ease(t,0,2.75)):
        shade(-442,-423,884,846,28,.84,1.23)
        box(-442,-423,884,846,'#fffbf3',30)
        q=ease(t,1.15,.23)
        cv.save();cv.clipRect(R(-426,-413,852,826))
        crop('grad',29,387,332,320,-426,-410,852)
        if q<1:
            crop('folio',29,387,332,320,-426,-410,852)
        cv.restore()
        tap(t-1.04,-60,-321,coral)
        tap(t-1.49,280,-71,coral)
        if q>.25:shine(t,390,-114,coral,.7)
        tape(221,400,236,-9)
    rays(t,148,506,.55)
    fold(t,d,'perry')
def prints(t,d):
    bg('perry',t)
    q=ease(t,2.16,.8)
    with move(-1164*q,0):
        fly(t+.20,'Pili ka ng',363,107,'B',ink)
        fly(t-.03,'apat na photos.',492,130,'H',ink,860)
        for j,(i,x,y) in enumerate([(0,320,786),(1,728,807),(2,315,1192),(3,727,1215)]):
            p=out(t,.14+.36*j,.52)
            if p:
                panel(i,x+32*sin(t*1.41+j),y+961*(1-p),415+16*sin(j+2*t),(-5 if j%2==0 else 5)+3*cos(t+j),17,38)
                dot(x+135,y+145,31*pop(t,.39+.36*j,.37),blue)
                if p>.91:text(str(j+1),x+135,y+157,34,'B',milk)
        if t>1.53:shine(t,854,639,coral,.71)
    with move(1191*(1-q),0):
        if q:
            fly(t-2.22,'Gawing',346,102,'B',ink)
            fly(t-2.31,'photo strip.',464,123,'H',coral)
            with move(362,1117+54*cos(t*1.4),.99,-5+3*sin(t*1.6)):
                shade(-195,-552,390,1104,7,.96,1.4)
                image('bbstrip',0,0,396)
                tape(45,-545,198,-3)
            with move(782,950+42*sin(t*2),1,4.6):
                shade(-181,-148,362,304,14)
                box(-181,-148,362,304,milk,14)
                icon('Camera',1,-62,79)
                text('4 Strip',0,61,71,'J',ink,311)
                line(-118,100,124,100,coral,1,4)
                tap(t-3.29,63,42,plum)
            write(t-3.66,'“Tabi tayo?”',767,1285,78,ink,-6,376)
            stroke(t-4.03,791,1337,269,coral,-9)
            daisy(t,816,626,.95)
    fold(t,d,'indigo')
@cache(3)
def lamp():
    surf=sk.Surface(286,308)
    c=surf.getCanvas();c.clear(0)
    g=sk.GradientShader.MakeRadial((143,177),137,[clr('#ffda89',.63),clr('#ff9845',.27),clr('#ff8549',0)])
    c.drawPaint(sk.Paint(Shader=g))
    p=sk.Path();p.moveTo(107,206);p.cubicTo(87,154,80,75,141,76);p.cubicTo(203,73,202,136,181,206);p.close()
    c.drawPath(p,grad(110,78,111,209,['#fa8041','#ffad44','#ffef9c']))
    for j in [-1,1]:c.drawLine(145+11*j,80,145+16*j,205,paint('#bd402b',.45,2))
    c.drawOval(R(106,198,76,17),paint('#da6335'))
    c.drawOval(R(110,198,67,11),paint('#fffdd1'))
    c.drawCircle(145,194,16,paint('#fff8d8',1,0,8))
    return surf.makeImageSnapshot()
def lanterns(t,amount,a=1,front=False):
    gen=random.Random(79)
    for j in range(amount):
        z=gen.uniform(56,315)
        x=gen.uniform(-100,1180)+43*sin(t*1.48+j)
        y=2070-((gen.uniform(0,2420)+t*(76+.52*z))%2420)
        if front and 137<x<896 and 287<y<1592:continue
        if not front and amount==38 and 170<x<880 and 175<y<613:continue
        if j%4==0:star(x,y,11,mustard,a*.68,t*33)
        else:image(lamp(),x,y,z,None,a*(.86+.13*cos(t*3+j)))
def choose(t,d):
    bg('indigo',t);lanterns(t,20,.81,True)
    fly(t+.17,'Paano niya',371,99,'B',milk)
    fly(t+.02,'bubuksan?',517,145,'H',mustard)
    q=out(t,0,.7)
    with move(529,1001+1194*(1-q)+24*sin(1.72*t),.94+ease(t,1.44,2.2)*.044):
        shade(-445,-409,890,818,32)
        cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(-445,-409,890,818),33,33),True)
        crop('lanterns',17,257,356,328,-445,-409,890)
        lanterns(t*1.5,17,.84)
        crop('lanterns',17,501,356,84,-445,201,890,211)
        if t<1.3:dot(385,-349,38,ink)
        tap(t-1.24,209,-88)
        cv.restore()
    write(t-1.42,'Bagay ’to sa’yo.',524,1544,79,cream,-3,815)
    if t>d-.7:
        v=ease(t,d-.7,.7)
        bg('dusk',t,v);lanterns(t,39,v)
def envelope(x,y,z,ang):
    with move(x,y,z,ang):
        shade(-386,-252,772,504,16,1.1,1.31)
        cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(-386,-252,772,504),16,16),True)
        crop('receiver',39,242,312,204,-386,-252,772,504)
        cv.restore()
def delivery(t,d):
    bg('dusk',t);lanterns(t+4.9,38,.96)
    u=ease(t,1.46,1.04)
    if u<1:
        with move(-1204*u,0):
            fly(t+.22,'Send mo',354,123,'B',milk)
            fly(t+.01,'’yung link.',487,142,'H',mustard)
            envelope(528+1160*u,940-1154*u+29*sin(t*3),1-.44*u,-5+5*sin(2*t)+34*u)
            with move(525,1388+23*sin(t*2),1-.05*sin(pi*ease(t,.88,.41))):
                box(-302,-70,604,140,milk,70)
                icon('Link2' if t<1.09 else 'Check',-193,0,68)
                text('Copy link' if t<1.09 else 'Copied!',45,21,58,'J',plum,388)
                tap(t-1.04,148,24,plum)
    if u:
        def phoneview():
            image('bbreceiver',0,0,390,844)
            tap(t-3.6,2,86,milk)
        phone(t,phoneview,1792-1266*u,922+40*sin(t*1.58),624+59*ease(t,2.13,1.71),6*(1-u))
        if t>3.6:
            v=ease(t,3.6,.91);bg('dusk',t,v)
            for j in range(25):
                q=out(t,3.65+j%5*.061,2.51);theta=j*2.4
                image(lamp(),533+q*738*cos(theta),1065+q*862*sin(theta)-260*q*q,(160+j%4*52)*q,None,1-ease(t,4.47,.41))
            lanterns(t-4.9,38,v)

def read(t,d):
    bg('dusk',t+4.9)
    lanterns(t,38,.96)
    v=out(t,-.11,1.07)
    with move(529,2352-1380*v-213*ease(t,.88,3.5),.916+.177*ease(t,.15,3.2),11*(1-v)-2.2+2.85*ease(t,0,4.85)):
        shade(-422,-779,844,1558,8,.93,1.19)
        image('bbletter',0,0,844)
    if t>d-.55:
        a=ease(t,d-.55,.55)
        with move(0,2190*(1-a),1,-5.1*(1-a)):image(base('paper'),540,960,1080,1920)
def sleeve(t,d):
    bg('paper')
    u=ease(t,1.15,1.34);z=ease(t,2.79,.76)
    with move(-1248*z,0):
        fly(t+.2,'Hilahin mo',370-677*ease(t,1.12,.76),105,'B',ink)
        fly(t+.08,'’yung photos.',523-677*ease(t,1.12,.76),134,'H',coral)
        scale=.92+.11*ease(t,-.21,1.2)
        with move(525,1053+1280*u+950*(1-out(t,-.19,.74)),scale):
            shade(-363,-254,726,524,24,.93,1.12)
            box(-363,-254,726,524,'#eddbc1',23)
            cv.save();cv.clipRect(R(-680,-2813,1360,3077))
            with move(0,-199-1154*u,.89+.31*u,(-4+sin(t*2))*u):
                cv.save();cv.clipRect(R(-250,-310-220*u,500,1154))
                shade(-187,-296-226*u,374,1073,7,.8)
                image('bbstrip',0,236-223*u,391)
                cv.restore()
            cv.restore()
            cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(-363,-153,726,534),23,23),True)
            crop('sleeve',10,131,370,271,-363,-153,726)
            cv.restore()
            fly(t+.01,'Tap to pull out',508,53,'J',ink,754,0,0,-1)
            if t>1.01:tap(t-1.01,152,-226,coral)
        if u>.87:shine(t,199,783,coral,.72)
    if z:
        with move(1250*(1-z),0):
            phone(t,'bbsave',522,975,612+24*sin(2.6*t),0)
            tap(t-3.96,687,396,coral)
            flick(t-3.51,856,396,95,coral,.73)
            daisy(t,180,1446,.97)
def rain(t):
    gen=random.Random(39)
    for j in range(122):
        x=gen.uniform(-120,1160);y=(gen.uniform(-150,2150)+t*(963+8*j))%2100-30
        if 285<x<779 and 482<y<1066:continue
        line(x,y,x-13,y+55,sky if j%3==0 else milk,.67,gen.uniform(1,4))
def memory(t,d):
    u=ease(t,2.15,.5)
    bg('perry')
    if u<1:
        rain(t)
        with move(-1352*u,0):
            panel(4,533,838+1013*(1-out(t,-.15,.53)),959+19*sin(2*t),-5.1+2*t,19,12,'',1+.025*t)
            tape(529,360,246,-3,mustard)
            fly(t+.02,'Isang payong.',1477,113,'H',ink)
            fly(t-.28,'Parehong basa.',1588,79,'B',ink)
            flick(t-.45,121,588,-59,blue,.53)
    if u:
        bg('blue',t,u)
        with move(1314*(1-u),0):
            panel(2,522,829+16*cos(t*1.53),941-18*cos(t*2.25),5.3-2*(t-2.25),21,14,'',1+.053*(t-2.3))
            tape(515,363,226,7,mustard)
            fly(t-2.25,'“Five minutes lang.”',1456,114,'H',mustard,895,525,0,-1)
            fly(t-2.85,'Two hours later…',1571,85,'B',milk)
            for j in range(3):
                with move(137+48*j,594-j*72+20*sin(t*3+j),1,-23):
                    text('z',0,0,66+13*j,'X',milk)
    fold(t,d,'dusk',.48)
@cache(1)
def scratchface():
    sf=sk.Surface(874,246);c=sf.getCanvas()
    c.clear(clr('#f9efe3'))
    im=get('letter');k=im.width()/390
    c.drawImageRect(im,R(30*k,536*k,330*k,89*k),R(0,0,874,246),samp)
    return sf.makeImageSnapshot()
def ask(t):
    p=ramp(t,0,1.69);a=1-ease(t,1.32,.52)
    box(-460,-148,920,296,milk,25)
    text('Anong seat number',0,-11,85,'H',ink,826)
    text('mo bukas?',0,86,94,'H',coral,814)
    if a:
        s=sk.Surface(874,246);c=s.getCanvas();c.clear(0);c.drawImage(scratchface(),0,0)
        if p:
            stroke=sk.Path();stroke.moveTo(0,148)
            for j in range(1,int(p*242)+1):
                x,y=r.scratch_xy(j/242)
                stroke.lineTo(x+437,y+123)
            brush=sk.Paint(AntiAlias=True,Style=sk.Paint.kStroke_Style,StrokeWidth=98,
                StrokeCap=sk.Paint.kRound_Cap,StrokeJoin=sk.Paint.kRound_Join,BlendMode=sk.BlendMode.kClear)
            c.drawPath(stroke,brush)
        image(s.makeImageSnapshot(),0,0,874,246,a=a)
        if p:
            x,y=r.scratch_xy(p);dot(x,y,43,coral,.6*a,5);dot(x,y,32,milk,.88*a)
            rng=random.Random(54)
            for j in range(76):
                t0=j/76*1.61;dt=t-t0
                dx=rng.uniform(-129,96);dy=rng.uniform(-273,-102)
                if 0<dt<.6:
                    x,y=r.scratch_xy(t0/1.69)
                    dot(x+dt*dx,y+dt*dy+525*dt*dt,4+(j%4),mustard,1-dt/.6)
def secret(t,d):
    bg('dusk',t);lanterns(t,23,.82,True)
    u=out(t,-.07,.74)
    v=ease(t,d-.65,.65)
    with move(0,-682*v):
        fly(t+.32,'May',438,112,'B',milk)
        fly(t+.17,'P.S. pa!',659,222,'H',mustard,789)
        stroke(t-.17,528,720,463,mustard)
    with move(525,2061-1056*u+27*cos(t*1.66)-93*v,1-.067*sin(t*2.14)*(1-u),11*(1-u)+1.5*sin(t*1.75)):
        shade(-460,-148,920,296,19)
        ask(t-1.42)
    if t<3.1:fly(t-.51,'Scratch gently to reveal',1363,54,'J',cream,780,524,0,-.7)
    if t>2.91:
        shine(t,153,764-326*v,mustard,.83);shine(t,893,1249,mustard,.79)
    if v:
        bg('indigo',t,v)
        bubble(t-d+.61,'Anong seat number mo bukas?',925,1006-557*v,True,49,blue,822)
def ticket(t,x,y,num,name,rot=0,z=1):
    with move(x,y,z,rot):
        shade(-415,-162,830,324,32,.86,1.27)
        box(-415,-162,830,324,milk,29)
        cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(-415,-162,830,324),29,29),True)
        box(-415,-162,535,72,blue if name=='LIA' else mustard,0)
        text('MANILA   /   06:00 AM',-148,-113,34,'B',milk if name=='LIA' else ink,484,1,1.7)
        text('PASSENGER',-363,-21,28,'J',blue,433,1,2,'l')
        text(name,-366,75,92,'X',ink,400,1,-2,'l')
        for j in range(74):
            w=(j*7)%5+1
            line(-362+5.8*j,100,-362+5.8*j,126,ink,1,w)
        for j in range(12):line(120,-158+27*j,120,-146+27*j,ink,.63,3)
        text('SEAT',265,-68,35,'J',ink,256,1,2.7)
        text(num,260,62,117,'X',ink,248,1,-6)
        stroke(t,265,104,179,coral,-7)
        cv.restore()
        for side in [-1,1]:dot(120,162*side,22,'#322e5a')
def seat(t,d):
    bg('indigo',t);lanterns(t,16,.7,True)
    u=ease(t,2.1,.65)
    with move(0,-221*u):
        bubble(1+t,'Anong seat number mo bukas?',925,449,True,49,blue,822)
        bubble(t-.18,'12A. Bakit?',96,626,False,61,mustard)
        p=out(t,.46,.57)
        if p:ticket(t-.74,512-1260*(1-p),993+15*sin(t*2),'12A','MIKA',-4.5+2*cos(t*2)-4*u,.97)
        if t>1.2:bubble(t-1.41,'Teka. Tingnan mo ’to.',925,1331-51*u,True,52)
        w=out(t,2.44,.65)
        if w:
            ticket(t-2.71,532+1257*(1-w),1554+25*sin(2*t),'12B','LIA',7+2*cos(t*2.4),.99)
            if w>.89:shine(t,899,1397,mustard,.7)
    if t>d-.57:
        v=ease(t,d-.57,.57)
        bg('blue',t,v)
        ticket(t,520,1333-837*v,'12B','LIA',5*(1-v),.99)
def reunion(t,d):
    bg('blue',t)
    p=ease(t,1.53,.63)
    with move(0,-792*p):
        ticket(t+2,520,496+21*sin(t*2),'12B','LIA',-3*sin(2*t),.99)
        bubble(t-.06,'SASAMA KA?!',92,802,False,57,mustard)
        bubble(t-.83,'Oo naman!',922,978,True,61,milk)
    v=out(t,1.83,.77)
    if v:
        bg('gold',t,v)
        fly(t-1.85,'Tabi tayo?',420,168,'H',ink,862)
        stroke(t-2.13,544,486,545,coral,-4)
        panel(7,525,2309-1260*v,940+16*sin(2*t),-20+14*v+1.12*t,20,65,'',1+.058*ramp(t,2,3))
        if t>2.46:
            flick(t-2.47,145,650,-34,coral,.84)
            daisy(t,881,1458,.97)
            flutter(t,58,True)
    else:
        shine(t,747,1216,mustard,.86)
        shine(t,247,1411,mustard,.65)
def answer(t,d):
    bg('gold')
    v=ease(t,.03,.85)
    bg('book',t,v)
    with move(0,-52*sin(t*1.04)):
        panel(0,512+237*v,1049-57*v,940-399*v,13*v,23,48)
        panel(7,523-184*v,1049-107*v,940-282*v,-.6-8*v+1.68*sin(t*2),19,65,'',1.058)
    if t<.7:flutter(t+4.9,51,True)
    fly(t-.32,'Sino’ng',330,103,'B',ink)
    fly(t-.44,'naalala mo?',477,148,'H',coral,877)
    if t>.65:
        tape(308,584-46*sin(t*1.04),198,-14,mustard)
        daisy(t,865,1183,.83)
        fly(t-1.1,'Sulatan mo rin siya.',1498,85,'B',ink,872)
        stroke(t-1.44,689,1543,473,coral,-2)
    fold(t,d,'paper',.62)
def ending(t,d):
    bg('paper')
    image('logo',526,307,187)
    fly(t+.22,'A Letter Closer',516,143,'R',plum,915)
    write(t-.04,'Para sa bestie mo.',529,659,89,blue,-3,840)
    v=out(t,.11,.62)
    if v:
        with move(524,1012,1 if v==1 else .36+v*.64,7*(1-v)):
            shade(-231,-231,462,462,34,.81,1.17)
            box(-231,-231,462,462,'#ffffff',34)
            size=code().width()
            image(code(),0,0,size,size)
        rays(t,222,842,.63);daisy(t,816,1213,.89)
    fly(t-.24,'Write a letter at',1374,48,'M',ink,770,523,0,-.73)
    fly(t-.39,'a-letter-closer.vercel.app',1477,65,'B',ink,932,523,0,-1.9)
    stroke(t-.85,701,1531,448,coral)
    shine(t,161,1178,blue,.5);shine(t,865,808,coral,.67)
    flutter(t,44,True)
def cover():
    bg('book')
    text('Tabi tayo?',497,555,186,'H',ink,875,1,-5)
    stroke(1,531,611,524,coral,-3)
    panel(3,530,1074,833,-5,23,65,'Mika  +  Lia')
    rays(.24,915,431,.68)
    tape(287,675,179,-17,sky)
    daisy(0,888,1368,.86)
    flick(1,125,787,-49,coral,.77)
    flutter(3,74,True)

scenes=[intro,years,packing,lia,brand,home,compose,gradset,prints,choose,delivery,read,sleeve,memory,secret,seat,reunion,answer,ending]
def frame(i,pixels):
    global cv,buf
    r.framebuf=buf=pixels
    h,w=pixels.shape[:2]
    surf=sk.Surface.MakeRasterDirect(sk.ImageInfo.MakeN32Premul(w,h),pixels)
    r.cv=cv=surf.getCanvas();cv.scale(w/W,h/H)
    if i<0:cover()
    else:
        a=next(k for k,b in enumerate(cuts[1:]) if i<b)
        scenes[a]((i-cuts[a])/fps,(cuts[a+1]-cuts[a])/fps)
    surf.flushAndSubmit()
def proof(ids,name,w=198,cols=4):
    frames=[]
    for i in ids:
        a=np.empty((w*16//9,w,4),np.uint8)
        frame(round(i*fps),a)
        frames.append(a[:,:,:3])
    cv2.imwrite('cache/'+name+'.jpg',np.vstack([np.hstack(frames[j:j+cols]) for j in range(0,len(frames),cols)]),[cv2.IMWRITE_JPEG_QUALITY,95])
def render(start,end):
    dest='cache/besties'+str(start)+'.mp4'
    n=cuts[end]-cuts[start];st=time.time()
    proc=subprocess.Popen([ff,'-hide_banner','-loglevel','error','-y','-f','rawvideo','-s','1080x1920','-pix_fmt','bgra','-framerate','30','-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','5','-g','60','-crf','16.5','-preset','veryfast','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',dest],stdin=subprocess.PIPE)
    px=np.empty((H,W,4),np.uint8)
    for j in range(cuts[start],cuts[end]):
        frame(j,px);proc.stdin.write(px.data)
        if j%120==119 or j==cuts[end]-1:print(j+1,'of',cuts[end],round(time.time()-st,1),'s',flush=True)
    proc.stdin.close()
    assert proc.wait()==0
    cap=cv2.VideoCapture(dest)
    assert cap.get(7)==n
    cap.release()
if __name__=='__main__':
    if len(sys.argv)==3:render(*map(int,sys.argv[1:]))
    else:print(cuts)

