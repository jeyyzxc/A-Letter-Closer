"""A Letter Closer • 63.4 second promo. Drawing coordinates are 1920 x 1080."""
from pathlib import Path
import os, sys, math, random, json, functools, time, subprocess
from math import sin,cos,pi,exp,sqrt
from contextlib import contextmanager
here=Path(__file__).resolve().parent
os.chdir(here)
sys.path.insert(0,str(here/'cache/deps'))
if (here/'cache/skfast').exists():sys.path.insert(0,str(here/'cache/skfast'))
import skia as sk, numpy as np, imageio_ffmpeg
import cv2
cv2.setNumThreads(2)
from fontTools.ttLib import TTFont
ff=imageio_ffmpeg.get_ffmpeg_exe()
F=30
W,H=1920,1080
cache=functools.lru_cache
R=sk.Rect.MakeXYWH
A='#652c40'; B='#ae435b'; C='#fff7e9'; D='#43202e'; P='#f6bac1'; G='#e7b573'; S='#496d63'
faces={}
for key,family,w,variant in [('R','cormorant-garamond',600,'normal'),('I','cormorant-garamond',600,'italic'),('H','caveat',500,'normal'),('M','dm-sans',600,'normal'),('N','dm-sans',400,'normal'),('L','allura',400,'normal'),('T','eb-garamond',400,'normal')]:
    filename=Path('cache/'+key+'.ttf')
    if not filename.exists():
        ffnt=TTFont(f'../../node_modules/@fontsource/{family}/files/{family}-latin-{w}-{variant}.woff2')
        ffnt.flavor=None; ffnt.save(filename)
    faces[key]=sk.Typeface.MakeFromFile(str(filename))
def sat(t):return max(0.,min(1.,t))
def ramp(t,x=0,d=1): return sat((t-x)/d)
def ease(t,x=0,d=1):
    u=ramp(t,x,d); return u*u*u*(10+u*(-15+6*u))
def out(t,x=0,d=1):return 1-(1-ramp(t,x,d))**4
def pop(t,x=0,d=.7):
    u=ramp(t,x,d)
    return 1-(1-u)**3*cos(u*4.32)
def mix(x,y,t):return x+t*(y-x)
def clr(col,a=1):
    return (round(255*sat(a))<<24)|int(col[1:],16)
def paint(col,a=1,stroke=0,blur=0):
    p=sk.Paint(Color=clr(col,a),AntiAlias=True)
    if stroke:p.setStyle(sk.Paint.kStroke_Style);p.setStrokeWidth(stroke);p.setStrokeCap(sk.Paint.kRound_Cap);p.setStrokeJoin(sk.Paint.kRound_Join)
    if blur:p.setMaskFilter(sk.MaskFilter.MakeBlur(sk.kNormal_BlurStyle,blur))
    return p
@contextmanager
def move(x=0,y=0,z=1,r=0,sy=None):
    cv.save();cv.translate(x,y)
    if r:cv.rotate(r)
    if z!=1 or sy!=None:cv.scale(z,z if sy==None else sy)
    yield
    cv.restore()
def box(x,y,w,h,col,rad=0,a=1,stroke=0,blur=0):
    cv.drawRoundRect(R(x,y,w,h),rad,rad,paint(col,a,stroke,blur))
def dot(x,y,r,col,a=1,stroke=0,blur=0):
    if r>0 and a>0:cv.drawCircle(x,y,r,paint(col,a,stroke,blur))
def path(pts,col,a=1,stroke=0,close=False):
    q=sk.Path();q.moveTo(*pts[0])
    for p in pts[1:]:
        if len(p)==2:q.lineTo(*p)
        if len(p)==4:q.quadTo(*p)
        if len(p)==6:q.cubicTo(*p)
    if close:q.close()
    cv.drawPath(q,paint(col,a,stroke))
def line(x,y,u,v,c,a=1,stroke=2):cv.drawLine(x,y,u,v,paint(c,a,stroke))
@cache(22)
def softRect(w,h,rad,k):
    global cv
    old=cv;pad=math.ceil(80*k)
    surf=sk.Surface(math.ceil((w+2*pad)*.25),math.ceil((h+2*pad)*.25))
    cv=surf.getCanvas();cv.clear(0);cv.scale(.25,.25)
    box(pad+3*k,pad+23*k,w,h,'#401524',rad,.18,0,23*k)
    box(pad,pad+6*k,w,h,'#502415',rad,.15,0,5*k)
    cv=old
    return surf.makeImageSnapshot()
def shade(x,y,w,h,rad=10,alpha=1,k=1):
    s=softRect(w,h,rad,k)
    image(s,x+w*.5,y+h*.5,s.width()*4,s.height()*4,alpha)
@cache(80)
def font(f,size):
    s=sk.Font(faces[f],size);s.setSubpixel(True);s.setHinting(sk.FontHinting.kNone);s.setEdging(sk.Font.Edging.kAntiAlias);return s
def tw(s,size,f,track=0):
    return font(f,size).measureText(s)+max(len(s)-1,0)*track
def tx(s,x,y,sz=50,f='R',col=A,align='l',a=1,track=0,fit=0):
    if a<=0 or not s:return 0
    w=tw(s,sz,f,track)
    z=min(1,fit/w) if fit else 1
    x-=w*z*({'l':0,'c':.5,'r':1}[align])
    ft=font(f,sz);p=paint(col,a)
    with move(x,y,z):
        if track:
            cur=0
            for ch in s:
                cv.drawString(ch,cur,0,ft,p);cur+=ft.measureText(ch)+track
        else:cv.drawString(s,0,0,ft,p)
    return w*z
def reveal(t,s,x,y,sz,f='R',col=A,align='l',track=-2,fit=0,d=.77):
    v=out(t,0,d)
    if v:tx(s,x,y+(1-v)*sz*.6,sz,f,col,align,min(1,v*1.4),track,fit)
def label(s,x,y,col=A,align='l',a=1):tx(s.upper(),x,y,24,'M',col,align,a,4)
@cache(12)
def pic(name):
    src={'hero':'../../public/envelope.png','photo':'sunset.png'}.get(name,'cache/'+name+'.png')
    im=sk.Image.open(src)
    return im.makeRasterImage()
samp=sk.SamplingOptions(sk.FilterMode.kLinear)
def image(im,x,y,w,h=None,a=1,rad=0):
    if a<=0 or w<=0:return
    if isinstance(im,str):im=pic(im)
    h=h or w*im.height()/im.width()
    rect=R(x-w/2,y-h/2,w,h)
    if rad:cv.save();cv.clipRRect(sk.RRect.MakeRectXY(rect,rad,rad),True)
    m=cv.getTotalMatrix().get9()
    if abs(m[1])>1e-5 and w*h*(m[0]**2+m[1]**2)>38000:
        # Bound affine resampling to the visible part of the card. Source pixels
        # and the raster canvas are both premultiplied BGRA.
        ox=m[0]*x+m[1]*y+m[2];oy=m[3]*x+m[4]*y+m[5]
        hw=(abs(w*m[0])+abs(h*m[1]))*.5+3;hh=(abs(w*m[3])+abs(h*m[4]))*.5+3
        l=max(0,math.floor(ox-hw));u=max(0,math.floor(oy-hh))
        r=min(framebuf.shape[1],math.ceil(ox+hw));b=min(framebuf.shape[0],math.ceil(oy+hh))
        if r>l and b>u:
            mat=np.array([[m[0]*w/im.width(),m[1]*h/im.height(),ox-l-.5],[m[3]*w/im.width(),m[4]*h/im.height(),oy-u-.5]])
            mat[:,2]-=mat[:,:2]@np.array([(im.width()-1)*.5,(im.height()-1)*.5])
            array=cv2.warpAffine(np.asarray(im),mat,(r-l,b-u),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
            warped=sk.Image.fromarray(array,colorType=sk.ColorType.kBGRA_8888_ColorType,alphaType=sk.AlphaType.kPremul_AlphaType,copy=False)
            cv.save();cv.resetMatrix();cv.drawImage(warped,l,u,sk.SamplingOptions(),sk.Paint(Alphaf=sat(a)));cv.restore()
    else:cv.drawImageRect(im,rect,samp,sk.Paint(Alphaf=sat(a),AntiAlias=True))
    if rad:cv.restore()
def icon(s,x,y,w,light=False,a=1):image(('w' if light else 'i')+s,x,y,w,a=a)
def brand(x=114,y=89,z=1,light=False,a=1):
    with move(x,y,z):
        image('logo',0,0,78,a=a)
        tx('A Letter Closer',53,16,53,'R',C if light else A,'l',a,-1.45)
def heart(x,y,z,col,a=1,r=0):
    with move(x,y,z/100,r):
        path([(0,45),(-65,2,-54,-37,-26,-37),(-12,-37,-4,-28,0,-19),(6,-28,12,-37,26,-37),(54,-37,65,2,0,45)],col,a,close=True)
def star(x,y,z,col,a=1,r=0):
    with move(x,y,z,r):
        path([(0,-1),(.085,-.12,.73,0),(.08,.07,0,1),(-.08,.07,-.73,0),(-.08,-.12,0,-1)],col,a,close=True)
def sparkles(t,x,y,s=1,col=G):
    for j,(xx,yy,q) in enumerate([(0,0,31),(42,-31,16),(52,24,10)]):
        star(x+xx*s,y+yy*s,s*q*(.77+.22*sin(t*4+j)),col,1,8*sin(t+j))
def ink(t,x,y,w,col=B):
    cv.save();cv.clipRect(R(x-10,y-55,(w+45)*ease(t,0,.62),120))
    path([(x,y),(x+.32*w,y-21,x+.81*w,y-20,x+w,y-5),(x+.92*w,y-7,x+.86*w,y-4,x+.79*w,y+3)],col,.9,4.9)
    cv.restore()
def pointer(t,x,y,hit=0,a=1):
    if a<=.005:return
    v=1-.105*math.exp(-((t-hit)/.084)**2);q=out(t,hit,.42)
    if 0<q<1:dot(x,y,57*q,B,(1-q)*.8,3)
    pts=[(0,0),(10,63),(24,46),(38,73),(51,66),(36,40),(59,39),(0,0)]
    with move(x,y,v*.82,-4):
        path(pts,'#351423',a,close=True);path(pts,'#fff9f2',a,4.2,True)
def btn(x,y,name='Write to someone',ico='Feather',width=460,light=False,press=0,arrow=True):
    with move(x,y,1-press*.05):
        shade(-width/2,-50,width,100,50,.48,.56)
        box(-width/2,-50,width,100,C if light else A,50)
        if ico:icon(ico,-width/2+58,0,40,not light)
        if arrow:icon('ArrowRight',width/2-54,1,36,not light)
        tx(name,0 if arrow else 26,12,36,'M',A if light else C,'c',fit=width-(161 if arrow else 110))
# Light falls across a sheet of warm cotton paper. Build the texture once per palette.
@cache(7)
def bgpic(mood):
    global cv
    old=cv;surf=sk.Surface(1920,1080);cv=surf.getCanvas()
    c1,c2,leaf={'peach':('#fff8ea','#efb7ab','#ac6f6b'),'cream':('#fffbf3','#f5d9c6','#b58670'),'wine':('#99425a','#4e172c','#2b091b'),'pink':('#ffeae2','#e59ca5','#a34c5b'),'blue':('#566987','#182342','#192033'),'sage':('#f9f6e8','#c0d6c4','#608572')}[mood]
    sh=sk.GradientShader.MakeRadial((785,374),1275,[clr(c1),clr(c2)])
    cv.drawPaint(sk.Paint(Shader=sh))
    rnd=random.Random(3)
    for x,y,r in [(45,-35,-38),(1820,1070,-35),(1975,110,37),(-230,760,-6)]:
        with move(x,y,1,r):
            for i in range(9):
                with move(65*i-230,rnd.uniform(-65,75),1,rnd.uniform(-24,24)):
                    cv.drawOval(R(-52,-195,104,rnd.randint(260,530)),paint(leaf,.19,0,32))
    # Fine fibres and a restrained vignette keep the lighter fields from looking flat.
    a=surf.makeImageSnapshot().toarray(colorType=sk.ColorType.kRGBA_8888_ColorType)
    noise=np.random.default_rng(47).normal(0,2.05,(1080,1920)).astype(np.int16)
    for i in range(3):a[:,:,i]=np.clip(a[:,:,i]+noise,0,255)
    cv=old
    return sk.Image.fromarray(a[:,:,[2,1,0,3]].copy(),colorType=sk.ColorType.kBGRA_8888_ColorType,alphaType=sk.AlphaType.kOpaque_AlphaType)
def bg(mood,t,glints=False):
    backdrop=bgpic(mood)
    if framebuf.shape[1]==1920:np.copyto(framebuf,np.asarray(backdrop))
    else:cv.drawImage(backdrop,0,0)
    if not glints:return
    for j in range(33):
        x=(j*137.66+44+27*sin(t*.47+j))%1930
        y=(j*838.24-21*t+220*sin(j*9))%1140-30
        dot(x,y,2.4+2*sin(j*57),C,.42+.22*sin(t+j))
def burst(t,x,y,n=39,wide=1):
    if t<0 or t>3.8:return
    rnd=random.Random(31)
    for j in range(n):
        vx=rnd.uniform(-690,690)*wide;vy=rnd.uniform(-900,-170)
        u=t-rnd.uniform(0,.16)
        if u<=0:continue
        xx=x+vx*(1-exp(-u*1.45))*.93;yy=y+vy*u+u*u*450
        r=rnd.uniform(9,28);clr1=rnd.choice([G,B,P,'#fdf1d7',S,'#feac76'])
        a=(1-ramp(u,1,1.4))*ramp(u,0,.12)
        if j%4==0:star(xx,yy,r,clr1,a,u*185+j*49)
        elif j%3==0:heart(xx,yy,r*1.5,clr1,a,50*sin(u*4+j))
        else:
            with move(xx,yy,1,u*315+j*38):box(-r*.55,-r*.23,r*1.1,r*.46,clr1,2,a)
def wipe(t,d,co=B,co2=P):
    q=ease(t,d-.47,.47)
    if q:
        for delta,c in [(0,co2),(.1,co)]:
            x=-540+q*(2590+delta*2050)-delta*2050
            path([(-650,-30),(x+460,-30),(x,1110),(-650,1110)],c,close=True)
def unwipe(t,co=B,co2=P):
    q=ease(t,0,.5)
    if q>=1:return
    for delta,c in [(.1,co2),(0,co)]:
        x=-535+q*(2600+delta*2050)-delta*2050
        path([(x+460,-30),(2600,-30),(2600,1110),(x,1110)],c,close=True)
def envelope(x,y,w,design='Blush',seal='Heart',rot=0,amt=1):
    with move(x,y,w/1000,rot):
        shade(-469,-317,938,615,19,1,1.45)
        image('env'+design,0,0,1000)
        if seal and amt>0:
            dot(0,42,69*amt,D,.32,0,9)
            image('wax'+seal,0,30,191*amt)
def photo(x,y,width,rot=0,tape=True):
    with move(x,y,width/900,rot):
        shade(-450,-346,900,692,3,1,1.3)
        box(-450,-346,900,692,'#fffaf1',3)
        image('photo',0,-36,846,564)
        tx('That summer with you',0,311,52,'H',A,'c')
        if tape:
            with move(-20,-340,1,-5):box(-133,-32,266,64,'#ecbd7c',2,.57)
def typed(t,s,x,y,sz=63,col=A,delay=0,duration=1.35,hold=.15):
    u=ramp(t,delay,duration);i=round(len(s)*u);w=tx(s[:i],x,y,sz,'H',col)
    if delay<=t<delay+duration+hold:line(x+w+3,y-sz*.77,x+w+3,y+sz*.12,B,.9,3)
def paper(t=100,style=0,final=False):
    co,inkc,stamp,corner=[('#fffaf0',A,'Cake','Stars'),('#dce8dd','#305247','Sunflower','Sprigs'),('#f9dfdf','#63233c','Cake','Stars')][style]
    shade(-470,-390,940,780,5,.96,1.28)
    box(-470,-390,940,780,co,6)
    box(-449,-368,898,736,inkc,3,.4,1.7)
    box(-440,-359,880,718,inkc,3,.25,1.25)
    for i,(x,y) in enumerate([(-413,-333),(413,-333),(413,333),(-413,333)]):
        with move(x,y,1,i*90):image('corner'+corner,0,0,80)
    with move(301,-241,1,8):image('stamp'+stamp,0,0,143)
    rnd=random.Random(63)
    for j in range(135):
        dot(rnd.uniform(-431,431),rnd.uniform(-351,351),rnd.uniform(.9,2.4),'#d47b52',.21)
    typed(t,'Dear Mira,',-370,-206,79,inkc,.1,.61,.28)
    typed(t,'Remember the bus we missed?',-370,-59,59,inkc,.99,1.31,.22)
    typed(t,'We stayed for the sunset instead.',-370,8,56,inkc,2.52,1.48,.88)
    if final:
        if final!='draft':tx('Let’s miss it again.',-370,75,60,'H',inkc)
        tx('Happy birthday!',-370,173,60,'H',inkc)
        tx('Love,',-370,245,58,'H',inkc)
        tx('Luna',-370,322,92,'L',inkc)


def chat(t,text,anchor,y,entry,right,angle,sticker=None):
    """A typing indicator expands into a message. Keep the tail at its origin."""
    if t<entry-.35:return
    speak=out(t,entry,.36)
    appear=pop(t,entry-.34,.46)
    fold=ease(t,3.14+entry*.067,.5)
    if fold>=1:return
    size=51
    width=mix(174,tw(text,size,'M')+119,speak)
    height=mix(103,143,speak)
    s=1 if right else -1
    x=anchor-s*width*.5
    y+=3*sin(1.48*t+entry)+40*(1-appear)
    z=(.94+.06*appear+.035*sin(pi*speak))*(1-fold)
    if z<.01:return
    with move(mix(x,1400,fold),mix(y,538,fold),z,angle+.36*sin(t*1.7+entry)+s*fold*5):
        color=A if right else '#fffaf2'
        inkc=C if right else A
        w=width/2;h=height/2
        shade(-w,-h,width,height,h,.85,.94)
        box(-w,-h,width,height,color,h)
        with move(0,0,s,0,1):
            path([(w-85,h-8),(w-58,h+5,w-34,h+16,w+4,h+8),(w-24,h-3,w-27,h-39,w-17,h-55)],color)
        if speak<.85:
            for i in range(3):dot(-35+i*35,6-9*sin(t*15-i*1.7),9,inkc,(1-speak)*.76)
        if speak>.15:tx(text,0,18,size,'M',inkc,'c',ramp(speak,.15,.64),-.8,width-88)
        if sticker and t>entry+.12:
            a=pop(t,entry+.12,.4)
            with move(s*(w-30),-h+2,a,14*s):
                if sticker=='heart':
                    dot(0,3,46,D,.16,0,6);dot(0,0,47,'#fffdf8')
                    heart(0,0,54,'#cb485e')
                else:
                    dot(0,4,48,D,.15,0,7);dot(0,0,50,'#fffdf8')
                    image('art'+sticker,0,-1,80)
def keepsake(x,y,z,angle,wish,stamp,base):
    with move(x,y,z,angle):
        shade(-246,-148,492,296,6,.84,1.2)
        box(-246,-148,492,296,base,6)
        box(-234,-136,468,272,A,4,.27,1.8)
        image('stamp'+stamp,159,-66,92)
        tx(wish,-8,61,56,'H',A,'c',fit=421)
        line(-182,87,187,87,B,.27,1.3)

def message(t,entry,text,x,y,right=False,size=65,sticker=''):
    if t<entry-.23:return
    send=out(t,entry,.31)
    appear=out(t,entry-.23,.27)
    color=A if right else '#fffdf8'
    inkc='#fff9ee' if right else A
    w=mix(162,tw(text,size,'M',-1.4)+134,send)
    h=mix(102,77+size,send)
    sign=1 if right else -1
    with move(x,y+35*(1-appear),appear*(1+.014*sin(pi*send))):
        with move(-w*sign/2,0):
            shade(-w/2,-h/2,w,h,h*.5,.71,1.09)
            box(-w/2,-h/2,w,h,color,h/2)
            with move(0,0,sign,0,1):
                path([(w/2-98,h/2-8),(w/2-55,h/2+5,w/2-17,h/2+16,w/2+4,h/2+5),
                      (w/2-19,h/2-3,w/2-26,h/2-34,w/2-15,h/2-45)],color,close=True)
            if send<.66:
                for i in range(3):dot(-31+i*31,7-10*sin(t*17-i*1.4),8,inkc,(1-send)*.7)
            if send>.32:
                tx(text,0,size*.34,size,'M',inkc,'c',ramp(send,.32,.63),-1.4,w-114)
            if sticker and send>.86:
                with move(sign*(w/2-16),-h/2+8,pop(t,entry+.12,.36),sign*12):
                    dot(2,5,58,D,.25,0,7)
                    dot(0,0,59,'#fffcf7')
                    image(sticker,0,0,94)

def opening_desk(t):
    # The conversation is intentionally anonymous, including both sticker reactions.
    bg('cream',t)
    a=out(t+.12,0,.69)
    b=ease(t,.75,.57)
    c=ease(t,1.72,.52)
    e=ease(t,2.76,.58)
    tuck=ease(t,3.79,.72)
    zoom=ease(t,5.51,1.70)
    off=162*tuck+530*zoom
    envelope(-133-off,328-23*b,723,'Fern','Laurel',-17)
    keepsake(177+9*a-off,648-43*b,.81,-13,'Congrats, grad!','Cap','#fff9e9')
    envelope(1765+off,-61,706,'Blush','Heart',14)
    keepsake(1709+off,148-30*a,.84,12,'Happy anniversary!','Rings','#fff5e6')
    y=475-136*b-72*c-54*e
    if tuck<1:
        with move(-1580*tuck,0):
            with move(960,0,1+.051*(1-b),0,1):
                message(t,-.19,'What are we celebrating?',-510-34*b,y,False,75)
            message(t,2.96,'Write her a letter.',450,y+558,False,68)
        with move(1530*tuck,0):
            message(t,1.04,'Mira’s birthday!',1513,y+191,True,62,'artCake')
            message(t,1.94,'I can’t fly home this year.',1513,y+349,True,60)
    photo(1746-145*e+off,1000+95*(1-a)-33*e,582+48*e,12-5*e+8*tuck,True)

def invitation(t):
    # Letterpress border with inset corners. Keep the type centered as the card rises.
    shade(-718,-396,1436,792,15,.95,1.52)
    box(-720,-398,1440,796,'#fffaf0',16)
    box(-714,-392,1428,784,'#f0cbb2',12,.68,2)
    for inset,strength,size in [(29,.82,2.1),(39,.61,1.4)]:
        w=720-inset;h=398-inset;r=31 if inset==29 else 23
        path([(-w+r,-h),(w-r,-h),(w-r,-h+r,w,-h+r),(w,h-r),(w-r,h-r,w-r,h),
              (-w+r,h),(-w+r,h-r,-w,h-r),(-w,-h+r),(-w+r,-h+r,-w+r,-h)],'#bc8650',strength,size,True)
    for s in [-1,1]:
        star(s*672,-350,10,'#ae784a')
        star(s*672,350,10,'#ae784a')
    if t<5.03:return
    fade=out(t,5.03,.20)
    with move(0,-216,1+.04*sin(ease(t,5.14,.51)*pi)):
        image('logo',0,0,197,a=fade)
    tx('Meet',0,5,119,'L',B,'c',fade)
    for sign in (-1,1):
        line(sign*157,-33,sign*285,-33,'#ab764b',.76*fade,2.2)
        star(sign*300,-33,10,'#ab764b',fade)
    tx('A Letter Closer',0,183,204,'R',A,'c',out(t,5.20,.29),-6,1270)
    # An ink flourish draws across the word Closer, ending in a small heart.
    u=ease(t,5.80,.63)
    if u:
        cv.save();cv.clipRect(R(82,196,446*u,72))
        path([(87,244),(192,213,383,210,514,226)],B,.92,5)
        cv.restore()
        heart(542,225,46*pop(t,6.27,.36),B,1,12)

def first_envelope(t,poster=False):
    # One envelope leaves the bottom-left corner and opens around its paper hinge.
    pull=ease(t,3.72,.73)
    latch=4.78
    flap=ease(t,latch+.04,.49)
    slide=ease(t,5.18,.88)
    front=ease(t,6.79,.47)
    x=mix(-102,960,pull)
    y=mix(1106-31*ease(t,1.72,.52),542,pull)+155*flap+1014*slide+268*ease(t,5.65,.46)
    scale=.714+.563*pull-.11*flap
    rot=13*(1-pull)-11*sin(pi*pull)
    rise=ease(t,5.32,.77)
    z=mix(.608*scale,1.015,rise)+.046*ease(t,6.01,.91)
    cy=542+155*flap-80*scale-132*ease(t,5.24,.44)+70*ease(t,5.68,.54)
    tilt=-2.3*sin(pi*rise)
    if t<6.08:
        with move(x,y,scale,rot):
            shade(-469,-317,938,615,19,1,1.45)
            box(-471,-320,942,618,'#69273e',16)
            q=cos(pi*flap)
            if q<0:
                line(-452,-320,452,-320,'#84384a',1,5)
                with move(0,-320,1,0,q):
                    path([(-474,17),(-474,0,-455,0),(455,0),(474,0,474,17),(35,373),
                          (0,401,-35,373)],'#81384a',close=True)
                    path([(-441,9),(441,9),(33,347),(0,374,-33,347)],'#e4b58a',close=True)
                    path([(-427,15),(427,15),(33,339),(0,365,-33,339)],'#f9ddc3',close=True)
            if 4.97<=t<5.69:
                # Draw inside the pocket while the card is still covered by its front.
                with move(0,(cy-y)/scale,z/scale,tilt):
                    invitation(t)
            cv.save()
            pocket=sk.Path();pocket.moveTo(-500,-329);pocket.lineTo(-37,52)
            pocket.quadTo(0,81,37,52);pocket.lineTo(500,-329)
            pocket.lineTo(500,331);pocket.lineTo(-500,331);pocket.close()
            cv.clipPath(pocket,True)
            image('envClaret',0,0,1000)
            cv.restore()
            if q>=0:
                with move(0,-320,1,0,q):
                    top=sk.Path();top.moveTo(-500,-25);top.lineTo(500,-25);top.lineTo(500,0)
                    top.lineTo(37,375);top.quadTo(0,405,-37,375);top.lineTo(-500,0);top.close()
                    cv.save();cv.clipPath(top,True);image('envClaret',0,320,1000);cv.restore()
            peel=ease(t,latch,.24)
            if peel<1:
                pulse=exp(-((t-latch)/.064)**2)
                with move(0,30-118*peel,(1-peel)*(1-.09*pulse),-24*peel):
                    dot(0,8,85,D,.27,0,11)
                    image('waxStar',0,0,203)
                    if t>4.24 and not poster:
                        rad=ramp(t,4.24,.57)
                        dot(0,0,99+40*rad,'#ffecc9',.8*sin(rad*pi),2.8)
        if 4.11<t<5.04 and not poster:
            u=ease(t,4.13,.57)
            pointer(t,1349-353*u,967-367*u-67*sin(pi*u),latch,
                    ease(t,4.11,.22)*(1-ease(t,4.82,.2)))
    if t>=5.69:
        with move(960,cy,z,tilt):invitation(t)
    if front:
        # Match the physical card to the homepage at the first frame of the next shot.
        with move(960,540+1207*(1-front),.883,1.25*(1-front)):
            shade(-960,-534,1920,1068,24,1,1.1)
            image('homepage',0,0,1920,1062,rad=22)

def intro(t,d):
    opening_desk(t)
    first_envelope(t)

def landing(t):
    push=ease(t,.63,1.84)
    zoom=.883+.021*max(0,t)+.377*push
    with move(960+446*push,540-136*push,zoom):
        shade(-960,-534,1920,1068,24,1,1.1)
        image('homepage',0,0,1920,1062,rad=22)
        curve=ease(t,1.15,1.86)
        x=74-752*curve;y=392-108*curve-106*sin(curve*pi)
        selected=ease(t,3.01,.14)*(1-ease(t,3.17,.22))
        if selected:box(-885,244,327,78,B,40,.38*selected)
        pointer(t,x,y,3.10,ramp(t,1.08,.18)*(1-ease(t,3.37,.21)))

def home(t,d):
    t,d=t*4.3/d,4.3
    bg('cream',t)
    landing(t)
    # The next screen comes from the same direction as the site's action arrow.
    if t>d-.32:
        u=ease(t,d-.32,.35)
        with move(1940*(1-u),0):
            if u>.05:box(-6,0,30,1080,D,2,.2,0,15)
            write_screen(0)

# All measurements below refer to the actual browser images normalized to a width of 850.
def tween(t,keys):
    for (ta,*p),(tb,*q) in zip(keys,keys[1:]):
        if t<=tb:
            s=ease(t,ta,tb-ta)
            return tuple(mix(a,b,s) for a,b in zip(p,q))
    return tuple(keys[-1][1:])
@contextmanager
def browser(cam):
    x,y,z=cam
    with move(960-x*z,540-y*z,z):
        yield
def site(name,alpha=1):
    image(name,425,328.125,850,656.25,alpha)
def site_state(t,states):
    i=max(j for j,(a,b) in enumerate(states) if t>=a)
    tt,name=states[i]
    if i and t<tt+.155:
        site(states[i-1][1]);site(name,ease(t,tt,.155))
    else:site(name)
def mouse(t,cam,keys,clicks,alpha=1):
    x,y=tween(t,keys);cx,cy,z=cam
    near=min(clicks,key=lambda q:abs(t-q))
    with move(960+(x-cx)*z,540+(y-cy)*z,.92):pointer(t,0,0,near,alpha)
@cache(14)
def fragment(name,x,y,w,h):
    src=pic(name)
    r=src.width()/850
    return src.makeSubset(sk.IRect.MakeXYWH(round(x*r),round(y*r),round(w*r),round(h*r)))
def write_screen(t):
    cam=tween(t,[(0,425,266,2.28),(1.27,234,304,4.17),(2.32,240,319,4.25),
        (4.55,244,337,4.30),(6.18,244,389,4.18),(6.91,260,468,3.92),
        (7.94,426,423,2.33),(8.7,426,423,2.33)])
    with browser(cam):
        site('writeUI')
        # Reveal the site's actual typeset glyphs over its own empty ruled line.
        for start,span,base,length in [(1.16,1.34,332,165),(2.74,1.53,356,176),(4.48,1.02,379.5,98),(5.71,.65,427,90)]:
            q=ramp(t,start,span)
            if q>=1:continue
            progress=q+.018*sin(q*pi*6)
            x=81+round(progress*length*.18)/.18
            cv.save();cv.clipRect(R(x,base-14.5,278-x,19.1))
            image(fragment('writeUI',80,461.2,202,19.2),181,base-5,202,19.2)
            cv.restore()
            if start-.12<t<start+span:line(x+1,base-11,x+1,base+2,A,1,.83)
    mouse(t,cam,[(7.06,320,508),(8.13,752,632),(8.6,752,632)],[8.18],ease(t,7.02,.32))
def write(t,d):
    write_screen(t*7.02/d)
    if t>d-.45:
        q=ease(t,d-.45,.45)
        image(bgpic('peach'),960,540,1920,1080,q)
        with move(590,558+928*(1-q),1,-5+8*(1-q)):
            stationery('styleUI')

def stationery(src):
    # Omit the unused bottom rows of blank paper in the site's full-height sheet.
    shade(-472,-347,944,694,7,.86,1.06)
    image(fragment(src,50.5,166,430,283),0,-36,948,624)
    image(fragment(src,50.5,544,430,33),0,311.5,948,73)

def style(t,d):
    bg('peach',t)
    brand(144,98,.92)
    # The cards are cut from the three designs in the actual stationery studio.
    for i,(src,enter,theta) in enumerate([('styleUI',-.61,-5),('birthdayUI',.89,4),('scriptUI',2.01,-1.7)]):
        if t<enter:continue
        u=out(t,enter,.57)
        with move(590+23*i+130*(1-u),558+1010*(1-u),1,theta+8*(1-u)+.6*t):
            stationery(src)
    reveal(t+.16,'Her favorite',1140,396,125,'R',A,track=-4.4,fit=681)
    reveal(t-.06,'color?',1137,550,168,'I',B,track=-5,fit=690)
    for j,(s,co) in enumerate([('Cream','#fffaf0'),('Butter','#ffebba'),('Rose','#f9d4d6')]):
        with move(1225+204*j,715,out(t,.02+.06*j,.46)):
            dot(0,7,66,A,.22,0,10)
            dot(0,0,65,C)
            dot(0,0,56,co)
            dot(0,0,56,A,.19,1.5)
            at=[-.5,.89,2.01,10]
            if at[j]<=t<at[j+1]:
                dot(0,0,65,A,1,4)
                icon('Check',0,0,out(t,at[j],.25)*51)
            tx(s,0,129,34,'M',A,'c')
    x,y=tween(t,[(0,1690,900),(.77,1439,721),(1.18,1439,721),(1.91,1642,722),(2.77,1642,722)])
    pointer(t,x,y,.89 if t<1.44 else 2.01,ease(t,.13,.27)*(1-ease(t,2.3,.37)))
    if 2.02<t<2.96:hand_accent(t-2.02,1721,634,1.04,B)
    if t>d-.54:
        u=ease(t,d-.54,.54)
        image(bgpic('blue'),960,540,1920,1080,u)
        envelope(mix(604,960,u),mix(1395,561,u),982,'Midnight','Star',-11*(1-u))

def hand_accent(t,x,y,s,col):
    # Three quick pencil strokes timed to a selection.
    if t<=0 or t>.71:return
    with move(x,y,s,-45):
        for k in range(3):
            with move(0,0,1,(k-1)*34):
                u=out(t,k*.048,.27)
                v=ease(t,.25+k*.048,.31)
                if u>0:
                    line(0,-19-58*v,0,-19-58*u,col,1-v,8)

def wax(t,d):
    bg('blue',t)
    reveal(t+.04,'Choose a wax seal.',960,165,119,'R',C,'c',-3.6,1500,d=.46)
    turn=ease(t,.47,.53)+ease(t,1.43,.55)
    for j,(color,stamp) in enumerate([('Midnight','Star'),('Fern','Laurel'),('Blush','Heart')]):
        delta=j-turn
        x=960+delta*1140
        if x<-460 or x>2380:continue
        y=561+92*abs(delta)
        w=982-234*abs(delta)
        if j>0:x+=422*(1-out(t,0,.53))
        with move(x,y,w/1000,delta*6):
            envelope(0,0,1000,color,None)
            hit=[-1,.94,1.92][j]
            z=1+.62*(1-out(t,hit-.12,.22))
            if t>hit-.12:
                dot(0,39,77*z,D,.24,0,12)
                image('wax'+stamp,0,30,191*z,a=out(t,hit-.12,.17))
                hand_accent(t-hit,76,-36,1.16,G)
        if abs(delta)<.6:label(stamp,x,966,C,'c',sat(1-abs(delta)*1.8)*out(t,0,.32))
    if t>d-.39:
        u=ease(t,d-.39,.39)
        with move(0,1100*(1-u)):
            with browser((425,300,2.31)):site('giftUI')

def bus_ticket(x,y,k,angle,number):
    # A pair of old tickets from the day in the letter.
    ink='#61293b'
    with move(x,y,k,angle):
        shade(-299,-111,598,222,6,.82,.86)
        box(-299,-111,598,222,'#ffdea9',7)
        box(-285,-97,570,194,ink,4,.91,2.3)
        box(-282,-94,438,48,ink)
        tx('COASTAL BUS LINES',-261,-59,29,'M',C,track=2.6)
        tx('Sunset Beach',-258,32,75,'R',ink,track=-2.4,fit=386)
        tx('ONE WAY     •     06:15 PM',-255,73,22,'M',ink,track=2)
        for j in range(15):line(163,-94+j*13,163,-88+j*13,ink,.8,2.5)
        with move(247,0,1,-90):
            tx('No. '+number,0,6,29,'M',ink,'c')
            for j in range(26):
                line(-69+5.4*j,-47,-69+5.4*j,-26,ink,1,1+(j*7%4))

def memory(t,d):
    cam=tween(t,[(0,425,300,2.31),(.88,606,287,4),(1.45,606,287,4),(1.92,425,327,2.31)])
    if t<1.8 or t>=4.02:
        with browser(cam):site_state(t,[(0,'giftUI'),(1.28,'photoUI')])
    mouse(t,cam,[(.0,435,454),(1.03,651,308),(1.29,651,308)],[1.12],ease(t,0,.22)*(1-ease(t,1.15,.15)))
    if t<1.12:return
    enter=ease(t,1.12,.67);settle=ease(t,1.98,.84);leave=ease(t,4.02,.8)
    if t>=1.8 and leave<1:
        image(bgpic('cream'),960,540,1920,1080,1-leave)
        with move(-965*leave,0):
            reveal(t-2.32,'Remember',120,348,141,'R',A,track=-5,fit=720,d=.54)
            reveal(t-2.41,'that sunset?',115,503,147,'I',B,track=-4.3,fit=774,d=.57)
            for j in range(2):
                p=out(t,2.57+.19*j,.65)
                if p:bus_ticket(417+117*j,727+55*j+577*(1-p),.93,4-12*j,'028'+str(6+j))
    x=mix(1128,960,enter)+391*settle
    y=mix(621,540,enter)-6*settle
    w=enter*(2.36-1.37*settle)
    if w>0 and leave<1:
        with move(mix(x,1452,leave),mix(y,922,leave),mix(w,.397,leave),5.8*settle*(1-leave)):
            photo(0,79*(1-settle),900,0,True)
    if t>4.57:
        with browser(cam):site('photoUI',ease(t,4.57,.25))

def cake_candles(t):
    image('artCake',0,0,460)
    for j in range(3):
        x=(j-1)*79
        wind=sin(10*t+4*j)
        glow=.63+.11*wind
        dot(x,-180,42,'#ffc960',.26,0,21)
        with move(x,-173,glow,wind*7):
            path([(0,-33),(-12,-12,-22,9,0,10),(21,9,13,-11,0,-33)],'#ffe4a0',.98,close=True)
            dot(1,-1,6,'#fff6d4')
        f=(t*1.38+.34*j)%1
        star(x+wind*13,-214-54*f,10*sin(f*pi),B,.86)

def extras(t,d):
    cam=tween(t,[(0,425,327,2.31),(1.01,267,335,3.98),(1.6,269,335,3.98)])
    if t<1.95:
        with browser(cam):site_state(t,[(0,'photoUI'),(1.26,'cakeSelectUI')])
        mouse(t,cam,[(0,564,410),(.72,256,331),(1.14,125,372),(1.55,125,372)],
              [1.26],ease(t,.0,.25)*(1-ease(t,1.26,.23)))
    if t>1.26:
        fly=ease(t,1.26,.69)
        image(bgpic('pink'),960,540,1920,1080,fly)
        with move(0,810*(1-fly)):
            envelope(485,616,646,'Blush','Heart',-10)
            envelope(1429,614,652,'Ivory','Heart',12)
            with move(960,552,1,2.6-1.18*(t-1.3)):
                shade(-367,-394,734,788,14,1,1.4)
                box(-367,-394,734,788,'#fff9ee',14)
                box(-347,-374,694,748,B,7,.57,2)
                tx('Make a wish!',0,308,93,'H',A,'c',ease(t,1.9,.48))
                ink(t-2.19,-146,346,287)
        with move(mix(382,960,fly),mix(663,494,fly)-196*sin(pi*fly),.20+.80*fly,9*sin(pi*fly)):
            cake_candles(t)
        if t>1.82:
            for j,(name,x,y,r) in enumerate([('Bouquet',425,454,-13),('Teddy bear',1492,484,11)]):
                z=pop(t,1.82+.23*j,.65)
                with move(x,y+380*(1-z),z,r):
                    dot(0,8,173,D,.18,0,15)
                    dot(0,0,170,C)
                    image('art'+name,0,0,282)
            hand_accent(t-2.13,1624,323,1.16,B)
            hand_accent(t-2.35,558,305,1.06,B)
    if t>d-.48:
        with move(0,1100*(1-ease(t,d-.48,.48))):
            with browser((425,300,2.31)):site('previewUI')

def review(t,d):
    cam=tween(t,[(0,425,300,2.31),(.71,425,304,2.35),(1.97,579,362,3.72),(3.1,583,370,3.74)])
    with browser(cam):site('previewUI')
    mouse(t,cam,[(.19,350,350),(1.97,694,427),(3.05,694,427)],
            [2.27],ease(t,.13,.26)*(1-ease(t,2.34,.29)))
    if t>d-.50:
        with move(1940*(1-ease(t,d-.50,.50)),0):
            image(bgpic('cream'),960,540,1920,1080)
            brand(144,106,.96)

def mail_path(t):
    # Small delivery animation linking the copy action to the recipient's phone.
    fly=ease(t,1.08,.71)
    if t<1.09 or t>2.54:return
    def at(s):
        return 565+685*s+96*sin(s*2*pi),821-307*s+84*sin(pi*s)-77*sin(2*pi*s)
    for j in range(38):
        u=j/38
        if u>fly:break
        line(*at(u),*at(u+.012),B,.8*(1-ease(t,1.84+u*.28,.36)),4.5)
    z=sin(pi*fly)**.52
    if z>.02:envelope(*at(fly),152*z,'Ivory','Heart',-28+37*sin(fly*2*pi))

def share(t,d):
    bg('cream',t)
    brand(144,106,.96)
    reveal(t+.05,'Send Mira',121,391,141,'R',A,track=-4,fit=780)
    reveal(t-.08,'the link.',116,550,167,'I',B,track=-4.5,fit=725)
    reveal(t-.23,'She can read it without signing in.',128,651,39,'N',A,track=-.4,fit=707)
    hit=1.10;pr=exp(-((t-hit)/.095)**2)
    btn(322,810,'Copy link' if t<hit else 'Copied!','Copy' if t<hit else 'Check',394,False,pr,False)
    pointer(t,624-250*ease(t,.08,.94),969-145*ease(t,.08,.94),hit,ease(t,.09,.26)*(1-ease(t,1.33,.32)))
    mail_path(t)
    u=out(t,0,.8);phone=ease(t,1.26,.81)
    push=ease(t,2.85,.82)
    x=1387-427*push;y=548+650*(1-u)-96*push
    with move(x,y,1.005+.026*t+1.92*push,(-5.5+9.2*phone)*(1-push)):
        shade(-267,-442,534,886,79,1,1.69)
        box(-267,-442,534,886,'#371a24',79)
        box(-261,-436,522,874,'#b67a78',74)
        box(-257,-432,514,866,'#321821',74)
        box(-245,-420,490,842,'#fff7ed',66)
        box(-70,-401,140,34,'#391b26',24)
        box(-72,391,144,7,'#381e25',7)
        brand(-119,-297,.773)
        line(-202,-246,202,-246,A,.2,1)
        if phone<.54:
            with move(0,0,1-phone*1.32):
                dot(0,-20,111,'#f2d3ce');icon('Link2',0,-20,101)
        else:
            with move(0,0,pop(phone,.535,.46)):
                tx('You have a letter.',0,-115,56,'R',A,'c',track=-1.4)
                envelope(0,41,380)
                with move(0,260,.632):btn(0,0,'Break the wax seal','MailOpen',499,False,0,False)
            if 1.91<t<3.11:
                with move(232,-216,pop(t,1.91,.48)*(1-ease(t,2.7,.41)),6):
                    dot(0,0,55,B);icon('Mail',0,0,57,True)
    if push>.08:
        a=ease(push,.08,.92)
        # Extend the phone's envelope onto the desk.
        image(bgpic('pink'),960,540,1920,1080,a)
        if push>.17:
            with move(960,545,1.1):
                image('envBlush',0,0,1033,a=a)
                image('waxHeart',0,44,209,a=a)
            tx('You have a letter.',960,162,125,'R',A,'c',a,-3.4)
            with move(0,134*(1-a)):btn(960,969,'Break the wax seal','MailOpen',509,False,0,False)
def openmail(t,d):
    t=t*5/d
    bg('pink',t)
    if t>3.4:image(bgpic('cream'),960,540,1920,1080,ease(t,3.4,1.6))
    q=ease(t,2.23,.75);u=ease(t,2.85,1.58)
    with move(0,-330*q):
        tx('You have a letter.',960,162,125,'R',A,'c',1,-3.4)
    down=ease(t,3.15,1.45)
    env_y=545+155*q+1100*down
    env_z=1.1-.17*q
    lift=ease(t,2.85,.92)
    k=ease(t,3.78,1.22)
    sheet_y=env_y-39-1100*down-254*lift+177*k
    sheet_z=.62+.427*ease(t,2.88,2.12)
    with move(960,env_y,env_z,2.1*sin(t*1.5)*(1-q)):
        shade(-489,-311,978,649,16,1,1.48)
        box(-489,-316,978,640,'#c2818d',14)
        def flap(front):
            height=cos(q*pi)
            with move(0,-316,1,0,height):
                path([(-489,11),(-489,0,-473,0),(472,0),(489,0,489,11),(42,376),(0,411,-42,376)],'#e7aeb0' if front else '#d99a9d',close=True)
                if not front:path([(-455,10),(455,10),(23,343),(0,363,-23,343)],'#f8ded1',close=True)
                else:
                    path([(-486,12),(-42,376),(0,411,42,376),(486,12)],'#aa6c74',.68,3)
                    path([(-484,10),(-42,373),(0,408,42,373),(484,10)],'#fff5df',.58,2)
        if q>=.5:flap(False)
        if q>.26 and t<3.78:
            with move(0,(sheet_y-env_y)/env_z,sheet_z/env_z,-2*u):paper(100,2,True)
        path([(-489,-299),(-2,52),(489,-299),(489,319),(-489,319)],'#d89fa4',close=True)
        path([(-489,319),(-38,-24),(0,-55,38,-24),(489,319)],'#e1a5aa',close=True)
        path([(-487,318),(-38,-24),(0,-55,38,-24),(487,318)],'#fcdac9',.62,2)
        if q<.5:flap(True)
        if t<2.22:image('envBlush',0,0,1033,a=1-ease(t,1.81,.41))
        s=1-ease(t,2,.35)
        if s:
            dot(0,58,87*s,A,.26,0,9)
            with move(0,46-92*(1-s),s+.27*sin(s*pi),44*(1-s)):image('waxHeart',0,0,209)
    with move(0,255*q):
        btn(960,969,'Break the wax seal','MailOpen',509,False,exp(-((t-2.01)/.1)**2),False)
        pointer(t,1340-300*ease(t,.82,1.12),1101-128*ease(t,.82,1.12),2.01,ease(t,.75,.45)*(1-ease(t,2.07,.29)))
    if t>=3.78:
        with move(960-350*k,sheet_y,sheet_z,-2*u-2*k):paper(100,2,True)
def payoff(t,d):
    bg('cream',t)
    v=out(t,.03,1.18)
    lift=ease(t,2.26,1.02)
    brand(136,93,.89,a=ease(t,0,.44))
    with move(610-11*lift,584-12*t/d,1.047+.025*t/d,-4+1.8*t/d):
        paper(100,2,True)
    with move(2423-954*v,418-74*lift,.812-.11*lift,16-10*v-3*lift):
        photo(0,0,900,0,True)
    if t>.94:
        u=out(t,.94,.59)
        with move(1201+538*lift,836-254*lift+160*(1-u),u*(1-.31*lift),-9+16*lift):
            dot(0,6,156,D,.15,0,15)
            dot(0,0,151,C);dot(0,0,136,B,.33,2)
            image('artCake',0,0,242)
        if lift<1:tx('Make a wish!',1553,888+24*lift,79,'H',A,'c',ease(t,1.36,.47)*(1-ease(lift,0,.3)))
    # The reply echoes the opening conversation and the missed bus in the letter.
    if t>3.09:
        tx('Mira',1197,760,40,'M',A,'l',ease(t,3.09,.32))
        with move(1151,863,.93):
            chat(min(t-3.09,2.96),'Same bus next summer?',0,0,.85,False,-.6,'heart')
            hand_accent(t-4.2,677,-79,.73,B)

def postmark(x,y,t,col):
    # A single postmark lands on each occasion card.
    if t<=0:return
    a=out(t,0,.11)
    with move(x,y,1+.31*(1-a),-14):
        dot(0,0,64,col,a*.55,4)
        dot(0,0,55,col,a*.55,2)
        heart(0,0,58,col,a*.58)
        for j in range(3):
            with move(-214,-21+j*21):
                path([(0,0),(41,-27,91,21,134,0),(164,-11,177,-8,192,-3)],col,a*.5,3)

def moments(t,d):
    bg('cream',t)
    # The birthday story opens out into other reasons to write.
    if t<.33:payoff(6.09+t,6.1)
    q=ease(t,-.06,.42)
    image(bgpic('wine'),960,540,1920,1080,q)
    f=ease(t,2.28,.80)
    for j,(words,seal,env,stock,mark,angle) in enumerate([
        ('You did it, grad!','Cap','Midnight','#fff8e8','Star',-6),
        ('Happy anniversary!','Rings','Blush','#ffede7','Heart',4),
        ('I miss you.','Rose','Fern','#f9f7e8','Laurel',-3)]):
        hit=[-.07,.87,1.81][j]
        if t<hit:continue
        arrive=out(t,hit,.58)
        pull=ease(t,hit+.94,.62) if j!=2 else 0
        side=-1 if j==0 else (1 if j==1 else 0)
        x=960+side*(472*pull+159*f)
        y=520+820*(1-arrive)+97*pull
        z=mix(1-.28*pull,.588,f)
        y-=38*f
        with move(x,y,z,angle+side*7*pull*(1-f)-9*(1-arrive)):
            envelope(-29,43,1057,env,mark,-5)
            shade(-472,-285,944,570,11,.87,.94)
            box(-472,-285,944,570,stock,11)
            box(-453,-266,906,532,A,5,.4,2)
            image('stamp'+seal,349,-153,143)
            postmark(285,-124,t-hit-.36,A)
            tx(words,0,100,115,'H',A,'c',fit=812)
            ink(t-hit-.19,-218,163,432,B)
            if j==2:
                heart(278,107,69*pop(t,2.22,.52),B,1,9)
    if t>d-.47:
        u=ease(t,d-.47,.47)
        with move(0,1120*(1-u)):
            image(bgpic('sage'),960,540,1920,1080)
            brand(132,109,.97)
            reveal(t-d+.24,'Or write to',135,436,150,'R',A,track=-5,fit=786)
            with move(1412,539+521*(1-out(t-d+.23,0,.98)),1,4):
                envelope(0,91,743,'Fern','Laurel',-13)

def future(t,d):
    t=t*(7+1/3)/d
    d=7+1/3
    if t<3.10:
        bg('sage',t)
        brand(132,109,.97)
        reveal(t+.24,'Or write to',135,436,150,'R',A,track=-5,fit=786)
        reveal(t-.04,'your future self.',130,603,145,'I',S,track=-5,fit=853)
        reveal(t-.53,'Pick a date to open it.',144,772,51,'N',A,track=-1.1)
        with move(1412,539+521*(1-out(t+.23,0,.98)),1,4-1.2*t):
            envelope(0,91,743,'Fern','Laurel',-13)
            with move(5,-89+75*(1-out(t,.1,.83)),.97,3):
                shade(-253,-261,506,522,37,1,1.23)
                box(-253,-261,506,522,'#fffaef',37)
                box(-253,-261,506,139,S,37)
                box(-253,-178,506,63,S)
                flip=ease(t,.55,.61)
                tx('DECEMBER' if flip<.39 else 'JANUARY',0,-153,46,'M',C,'c',track=6)
                for x in [-161,161]:
                    dot(x,-226,15,'#233a35')
                    box(x-8,-302,16,83,'#f1bd71',8)
                tx('01',0,101,254,'R',A,'c',track=-10)
                line(-190,139,190,139,A,.24)
                tx('New Year’s Day',0,213,46,'H',A,'c')
                if flip<.5:
                    with move(0,-119,1,0,cos(pi*flip)):
                        shade(-253,0,506,378,12,.4,.74)
                        box(-253,0,506,380,'#fff9e9',16)
                        tx('31',0,194,229,'R',A,'c',track=-10)
                        line(-190,258,190,258,A,.24)
                        tx('New Year’s Eve',0,332,46,'H',A,'c')
            with move(215,163,pop(t,1.19,.53),-4):
                dot(0,0,88,A);icon('LockKeyhole',0,0,82,True)
    if t>=2.42:
        # Keep the two destinations distinct. This is the private preview, scoped
        # to its letter and controls to exclude the previous letter's site toast.
        cam=tween(t,[(2.42,425,322,2.36),(3.31,425,322,2.36),(4.43,602,358,4.05),
                   (4.69,602,358,4.05),(5.58,633,425,4.66),(6.99,644,441,4.75)])
        with move(0,1100*(1-ease(t,2.42,.68))):
            cv.save()
            cv.clipRect(R(0,0,1920,1080))
            with browser(cam):site_state(t,[(0,'selfUI'),(4.62,'laterUI')])
            mouse(t,cam,[(3.04,433,377),(3.59,555,418),(4.46,639,392),(4.79,639,392),
                    (5.35,749,438),(5.74,749,438),(6.64,697,514),(7,697,514)],
                    [4.62,6.74],ease(t,3,.34)*(1-ease(t,6.84,.3)))
            cv.restore()
        if t>d-.48:
            q=ease(t,d-.48,.48)
            cv.save()
            cv.clipRRect(sk.RRect.MakeRectXY(R(mix(677,0,q),mix(815,0,q),mix(990,1920,q),mix(142,1080,q)),78*(1-q),78*(1-q)),True)
            end(t-d,5)
            cv.restore()

def end(t,d):
    image(bgpic('wine'),960,540,1920,1080)
    for j,(x,y,z,b,s,r) in enumerate([(44,173,467,'Blush','Heart',-22),(1806,958,560,'Ivory','Heart',-16),(1877,96,461,'Fern','Laurel',16),(58,1066,578,'Midnight','Star',14)]):
        f=out(t+.43,.067*j,1.26)
        side=-1 if j%3==0 else 1
        envelope(x+(1-f)*180*side+4*t*side,y+90*(1-f)+3*t*side,z,b,s,r+side*(4*(1-f)+.44*t))
    with move(960,221+55*(1-out(t+.32,0,.85)),.95+.018*t,-3+1.1*t):
        image('logo',0,0,219)
    reveal(t+.26,'A Letter Closer',960,515,198,'R',C,'c',-6,1380)
    reveal(t-.08,'Who would you write to?',960,661,90,'I','#ffd3cd','c',-1.2,1375)
    if t>.54:
        z=out(t,.54,.68)
        with move(960,834+63*(1-z),z+.026*ease(t,3.36,.55)):
            btn(0,0,'Write to someone','Feather',517,True,0,True)
        if t>2.31:
            glide=ease(t,2.31,1.34)
            pointer(t,1375-215*glide,1115-272*glide,-2,ease(t,2.33,.57))

scenes=[intro,home,write,style,wax,memory,extras,review,share,openmail,payoff,moments,future,end]
cuts=[0,218,292,457,567,658,805,933,1025,1135,1264,1447,1557,1759,1902]
def frame(i,pixels):
    global cv,framebuf
    framebuf=pixels
    h,w=pixels.shape[:2]
    surf=sk.Surface.MakeRasterDirect(sk.ImageInfo.MakeN32Premul(w,h),pixels)
    cv=surf.getCanvas();cv.scale(w/W,h/H)
    j=next(j for j,stop in enumerate(cuts[1:]) if i<stop)
    scenes[j]((i-cuts[j])/F,(cuts[j+1]-cuts[j])/F)
    surf.flushAndSubmit()
    return surf
def make_cover():
    # A clean, closed envelope for the play button. Never include the site or pointer.
    global cv,framebuf
    framebuf=np.empty((H,W,4),np.uint8)
    surf=sk.Surface.MakeRasterDirect(sk.ImageInfo.MakeN32Premul(W,H),framebuf)
    cv=surf.getCanvas()
    bg('cream',4.51)
    envelope(-128,301,721,'Fern','Laurel',-17)
    keepsake(175,587,.77,-13,'Congrats, grad!','Cap','#fff9e9')
    envelope(1760,-61,706,'Blush','Heart',14)
    keepsake(1739,112,.77,12,'Happy anniversary!','Rings','#fff5e6')
    photo(1730,950,658,11,True)
    first_envelope(4.51,poster=True)
    surf.flushAndSubmit()
    cv2.imwrite('cache/Cover.jpg',framebuf[:,:,:3],[cv2.IMWRITE_JPEG_QUALITY,96])
def sample(idx=1,n=3):
    surf=sk.Surface(3*576,5*324)
    c=surf.getCanvas()
    for j,start in enumerate(cuts[:-1]):
        i=int(mix(start,cuts[j+1],idx/n))
        pixels=np.empty((540,960,4),np.uint8)
        img=frame(i,pixels).makeImageSnapshot()
        c.drawImageRect(img,R(576*(j%3),324*(j//3),576,324),samp)
    surf.makeImageSnapshot().save('cache/sheet'+str(idx)+'.png',sk.kPNG)
def render(j):
    dest='cache/shot%02d.mp4'%j
    t0=time.time()
    outp=subprocess.Popen([ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s','1920x1080','-framerate',str(F),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-g','60','-movflags','+faststart',dest],stdin=subprocess.PIPE)
    pixels=np.empty((1080,1920,4),np.uint8)
    for i in range(cuts[j],cuts[j+1]):
        frame(i,pixels)
        outp.stdin.write(pixels.data)
    outp.stdin.close()
    if outp.wait():raise RuntimeError('encoder failed')
    print('Shot',j,'%.1f s'%(time.time()-t0),flush=True)
if __name__=='__main__':
    if sys.argv[1:2]==['samples']:
        for i in [4,2,1]:sample(i,5)
    else:
        for j in map(int,sys.argv[1:] or range(len(scenes))):render(j)


