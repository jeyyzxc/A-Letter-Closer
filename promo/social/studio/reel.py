"""The P.S. | Phone-first short films for A Letter Closer. Coordinates are portrait 1080 x 1920."""
from pathlib import Path
import os, sys, math, random, json, functools, time, subprocess
from math import sin,cos,pi,exp,sqrt
from contextlib import contextmanager
here=Path(__file__).resolve().parent
os.chdir(here)
sys.path.insert(0,str(here/'../../studio/cache/deps'))
if (here/'../../studio/cache/skfast').exists():sys.path.insert(0,str(here/'../../studio/cache/skfast'))
import skia as sk, numpy as np, imageio_ffmpeg
import cv2
cv2.setNumThreads(2)
from fontTools.ttLib import TTFont
ff=imageio_ffmpeg.get_ffmpeg_exe()
F=30
W,H=1080,1920
cache=functools.lru_cache
R=sk.Rect.MakeXYWH
A='#652c40'; B='#ae435b'; C='#fff7e9'; D='#43202e'; P='#f6bac1'; G='#e7b573'; S='#496d63'
faces={}
for key,family,w,variant in [('R','cormorant-garamond',600,'normal'),('I','cormorant-garamond',600,'italic'),('H','caveat',500,'normal'),('M','dm-sans',600,'normal'),('N','dm-sans',400,'normal'),('L','allura',400,'normal'),('T','eb-garamond',400,'normal')]:
    filename=Path('../../studio/cache/'+key+'.ttf')
    if not filename.exists():
        ffnt=TTFont(f'../../../node_modules/@fontsource/{family}/files/{family}-latin-{w}-{variant}.woff2')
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
    box(pad+3*k,pad+23*k,w,h,'#0a061c',rad,.18,0,23*k)
    box(pad,pad+6*k,w,h,'#100f24',rad,.15,0,5*k)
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
@cache(18)
def pic(name):
    src=Path('cache')/(name+'.png')
    if not src.exists():src=Path('../../studio/cache')/(name+'.png')
    im=sk.Image.open(str(src))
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
def heart(x,y,z,col,a=1,r=0):
    with move(x,y,z/100,r):
        path([(0,45),(-65,2,-54,-37,-26,-37),(-12,-37,-4,-28,0,-19),(6,-28,12,-37,26,-37),(54,-37,65,2,0,45)],col,a,close=True)
def star(x,y,z,col,a=1,r=0):
    with move(x,y,z,r):
        path([(0,-1),(.085,-.12,.73,0),(.08,.07,0,1),(-.08,.07,-.73,0),(-.08,-.12,0,-1)],col,a,close=True)

# Drawing primitives for the midnight and dawn lighting setups.
navy='#162048'; ivory='#fff6e8'; blush='#ffced2'; mist='#bfdeff'; honey='#ffd68b'; pink='#9c3554'
def m(t,ks):
    for (ta,*p),(tb,*q) in zip(ks,ks[1:]):
        if t<=tb:return tuple(mix(a,b,ease(t,ta,tb-ta)) for a,b in zip(p,q))
    return tuple(ks[-1][1:])
def grad(x,y,u,v,cols):
    return sk.Paint(AntiAlias=True,Shader=sk.GradientShader.MakeLinear([(x,y),(u,v)],[clr(c) for c in cols]))
@cache(6)
def scenery(kind):
    # Film grain is fixed to the paper. Very soft out-of-focus window reflections.
    pal={
      'indigo':('#090d25','#17265c','#5c5b9a','#9b8dc4'),
      'amethyst':('#221330','#543363','#bc7393','#ffcaab'),
      'lavender':('#f7ede9','#e0d9ef','#bcbfe4','#818bbf'),
      'latte':('#f9d9bc','#fff5df','#e8b68e','#bd6955'),
      'shell':('#f6d5d5','#fff3e5','#f2c3c6','#ca7a8c'),
      'night':('#100f1d','#201927','#553149','#9d5768')
    }[kind]
    light=kind in ['lavender','latte','shell']
    s=sk.Surface(W,H);c=s.getCanvas()
    c.drawPaint(grad(260,-120,840,2130,pal))
    g=sk.GradientShader.MakeRadial((102,1331),940,[clr('#ffddd3' if light else '#88aaff',.43 if light else .23),clr('#f5b6d9',0)])
    c.drawPaint(sk.Paint(Shader=g))
    if light:
        c.save();c.rotate(27)
        for j in [30,210,1460,1600,1740]:
            c.drawRect(R(j,-1140,92,3700),paint('#461937',.11,0,38))
        c.restore()
    else:
        c.drawCircle(1007,395,253,paint('#8891ff',.14,0,119))
        c.drawCircle(35,908,235,paint('#3d8fff',.19,0,130))
        c.drawCircle(591,2072,674,paint('#171024',.42,0,180))
    px=s.makeImageSnapshot().toarray(colorType=sk.ColorType.kRGBA_8888_ColorType)
    noise=np.random.default_rng(159).normal(0,1.52,(H,W)).astype(np.int16)
    for i in range(3):px[:,:,i]=np.clip(px[:,:,i]+noise,0,255)
    return sk.Image.fromarray(px[:,:,[2,1,0,3]].copy(),colorType=sk.ColorType.kBGRA_8888_ColorType,alphaType=sk.AlphaType.kOpaque_AlphaType)
def bg(t,kind='indigo',a=1):
    if a<=0:return
    b=scenery(kind)
    if a>=1 and framebuf.shape[1]==W:np.copyto(framebuf,np.asarray(b))
    else:image(b,540,960,W,H,a)
    if kind in ['indigo','amethyst','night']:
        r=random.Random(123)
        for j in range(83):
            x=r.uniform(0,1080)+12*sin(t*.23+j);y=(r.uniform(0,1920)-t*(6+j%9))%1920
            v=(.54+.45*cos(1.99*t+5*j))*a
            if j%6==2:star(x,y,4+6*v,ivory,.7*v)
            elif j%7==4:dot(x,y,r.uniform(12,48),mist,.07*v,0,10)
            else:dot(x,y,r.uniform(.8,3.9),mist,v*.65)
def title(t,msg,y,size=126,face='R',col=ivory,w=864,x=525,delay=0,track=-3.1):
    v=out(t,delay,.55)
    if v: tx(msg,x,y+(1-v)*66,size,face,col,'c',min(1,v*1.5),track,w)
def hand(t,msg,y,size=76,x=530,col=navy,width=850):
    if t<0:return
    cv.save();cv.clipRect(R(x-width*.57,y-130,width*1.14*ease(t,0,.81),195))
    tx(msg,x,y,size,'H',col,'c',fit=width)
    cv.restore()
def tap(t,x,y,c=ivory):
    if 0<=t<.54:
        u=out(t,0,.54)
        dot(x,y,18+58*u,c,1-u,4)
        dot(x,y,26-11*sin(pi*u),c,.68*(1-u))
def swoosh(t,x,y,z=1,col=honey):
    u=ease(t,0,.52)
    if u>0:
        with move(x,y,z):
            cv.save();cv.clipRect(R(-6,-66,549*u,150))
            path([(0,8),(141,-29,395,-38,483,-9),(515,0,447,-3,403,7)],col,.94,5)
            cv.restore()
            if u>.94:heart(519,-11,45*pop(t,.36,.48),col,1,13)
def bubble(t,s,x,y,r=False,fs=51,col='#4c57ac',wmax=812):
    if t<-.25:return
    q=out(t,0,.31);v=pop(t,-.245,.41)
    width=mix(152,min(wmax,tw(s,fs,'M',-.7)+111),q)
    sign=1 if r else -1
    fill=col if r else '#fffcf5'
    textcol=ivory if r else navy
    with move(x-sign*width/2,y+41*(1-v),v):
        w=width/2;h=64
        shade(-w,-h,width,2*h,h,.69,.92)
        box(-w,-h,width,2*h,fill,h)
        with move(0,0,sign,0,1):path([(w-88,51),(w-47,74,w-11,74,w+2,68),(w-16,55,w-22,35,w-13,21)],fill,close=True)
        if q<.54:
            for j in range(3):dot(32*j-32,4-7*sin(t*15-j),8,textcol,.6)
        else:tx(s,0,17,fs,'M',textcol,'c',ramp(q,.54,.41),-.7,width-82)
def butterfly(t,x,y,size,rot=0,j=0,a=1):
    # The two wings pivot independently in depth, with the moonlight opening's palette.
    if a<.01 or size<1:return
    ph=t*(7.6+.39*(j%7))+j*4.22
    with move(x,y,size/100,rot+6*sin(ph*.71)):
        dot(0,0,76,'#60ceff',a*.17,0,41)
        for side in (-1,1):
            flap=.16+.83*abs(cos(ph+.061*side))
            with move(0,0,side*flap,-4*side,1):
                upper=sk.Path();upper.moveTo(0,-7)
                upper.cubicTo(41,-83,113,-113,95,-47)
                upper.cubicTo(90,-17,62,0,12,9);upper.close()
                lower=sk.Path();lower.moveTo(0,3)
                lower.cubicTo(65,-7,83,20,48,58)
                lower.cubicTo(23,84,6,41,0,4);lower.close()
                color=grad(10,43,74,-75,(['#4967ce','#65cfff','#eefcff'] if j%2==0 else ['#6344ba','#9d9bfd','#ffdcfe']))
                color.setAlphaf(a*(.75+flap*.25))
                for wing in [upper,lower]:
                    cv.drawPath(wing,color);cv.drawPath(wing,paint('#eafaff',.78*a,1.7))
                for k in range(3):
                    path([(2,2),(29,-19,45,-28,83-10*k,-61+20*k)],'#f1faff',.55*a,1.2)
                    dot(79-9*k,-53+16*k,3.6,'#fffbed',.87*a)
                path([(0,-24),(5,-45,16,-61,24,-62)],mist,a,2)
        line(0,-24,0,29,ivory,a,5)
def flights(t,n=8,a=1,layer=0):
    r=random.Random(17+layer)
    for j in range(n):
        x=(j%2)*1000+48+sin(.86*t+j*41+layer)*142
        y=(r.uniform(0,1920)-78*t+44*cos(t*1.4+j))%2080-80
        butterfly(t,x,y,r.uniform(21,82),-12+25*sin(j+t*.47),j,a)
def envelope(x,y,w,theta=0):
    with move(x,y,w/1000,theta):
        shade(-465,-308,930,616,21,1.75,1.55)
        image('env',0,0,1000)
def clipimage(src,x,y,w,h,rad=0):
    cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(x,y,w,h),rad,rad),True)
def cut(src,x,y,w,h,dx,dy,width,height=None):
    im=pic(src);f=im.width()/390
    cv.drawImageRect(im,R(x*f,y*f,w*f,h*f),R(dx,dy,width,height or width*h/w),samp)
def sheen(t,x,y,w,h,r=0):
    if not 0<t<1:return
    with move(x,y,1,r):
        cv.save();cv.clipRect(R(-w/2,-h/2,w,h))
        with move((t-.5)*(w+430),0,1,22):box(-51,-h,102,h*2,'#fffcef',0,.36,0,27)
        cv.restore()
def phone(t,src,x,y,w,angle=0):
    with move(x,y,w/390,angle):
        shade(-206,-434,412,868,62,1.12,1.12)
        for pad,c in [(12,'#100f22'),(10,'#facfb2'),(9,'#946d6a'),(8,'#1b1624')]:
            box(-195-pad,-422-pad,390+pad*2,844+pad*2,c,42+pad)
        cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(-195,-422,390,844),42,42),True)
        if isinstance(src,str):image(src,0,0,390,844)
        else:src()
        cv.restore()

@cache(1)
def vinyl():
    y,x=np.ogrid[-592:592,-592:592]
    r=np.hypot(x,y).astype('f');a=np.arctan2(y,x).astype('f')
    shine=.7*np.cos(2*a+.45)**16+.36*np.cos(2*a-.67)**12
    groove=4.5*np.sin(r*2.17)+4*np.sin(r*1.92)+2*np.cos(r*.23)
    value=(14+60*shine+groove)
    for k in [207,218,265,335,415,509,555,563,579]:
        value+=29*np.exp(-((r-k)/1.7)**2)
    px=np.zeros((1184,1184,4),np.uint8)
    for c,k in enumerate((1.31,1.02,.9)):px[:,:,c]=np.clip(value*k,0,239)
    px[:,:,3]=np.clip((585-r)*255,0,255)
    return sk.Image.fromarray(px,colorType=sk.ColorType.kBGRA_8888_ColorType,alphaType=sk.AlphaType.kUnpremul_AlphaType)
def disc(t,x,y,w,scale=1):
    with move(x,y,w/1184):
        dot(0,35,568,'#100c22',.57,0,35)
        image(vinyl(),0,0,1184)
        for r in [216,567,582]:dot(0,0,r,'#e0deff',.4,1.4)
        with move(0,0,1,64*t):
            cv.drawCircle(0,0,202,grad(-170,-130,167,164,['#f7cbd7','#fff7d7','#cbb1eb']))
            dot(0,0,183,navy,.5,1.7)
            for j in range(8):star(154*cos(pi*j/4),154*sin(pi*j/4),11,navy,.64)
            image('logo',0,-84,107)
            tx('Closer',0,110,90,'I',navy,'c',track=-2)
        dot(0,0,18,navy);dot(-1,-2,12,'#cdb9b9');dot(-5,-6,5,ivory)
        with move(450,-417,.98,19*ease(t,0,1.04)-9):
            dot(3,8,78,'#050818',.42,0,9);dot(0,0,69,navy)
            cv.drawCircle(0,0,62,grad(-42,-30,38,52,['#bd7650','#fff1d1','#a2644a']))
            for wd,col,dx in [(32,'#150f21',4),(25,'#986754',0),(17,'#dbab85',-2),(6,'#ffeed1',-5)]:
                path([(dx,0),(dx,405),(dx,463,dx-40,497),(dx-127,574)],col,1,wd)
            dot(0,0,41,'#282132');dot(0,0,25,'#fbe2b2');dot(0,0,14,'#764d45')
            with move(-129,579,1,46):
                box(-28,-45,56,116,'#161528',9)
                box(-20,-38,40,83,'#dfae94',5)
                for j in range(3):line(-12,2+9*j,12,2+9*j,'#8c5446',1,3)

def hook(t,d):
    bg(t)
    flights(t,10,.8)
    shift=ease(t,1.04,.87)
    back=ease(t,3.97,.91)
    with move(0,-800*back):
        title(t+.43,'My crush sent',442-69*shift,134,'R',ivory,874)
        title(t+.21,'me a letter.',602-69*shift,166,'I',mist,885)
    x=528+32*sin(t*.87)
    y=1041-179*shift-13*cos(3*t)
    envelope(x-1530*back,y,908-209*shift,-7+6*shift+1.65*sin(t*1.53)-22*back)
    if back<.9:
        butterfly(t,848-91*shift-1800*back,841-152*shift+47*cos(t*2),112,-32,2)
        butterfly(t,160-1240*back,1140-174*shift+48*sin(3*t),66,24,3)
    with move(1270*back,0):
        bubble(t-1.15,'Did you read it?',114,1126)
        bubble(t-2.15,'Twice.',921,1286,True,54,'#824569')
        bubble(t-3.16,'Even the P.S.?',114,1445)
    if t>3.95:teaser(t-4.87)

def teaser(t):
    u=ease(t,-.90,.93)
    with move(540,1098+(1-u)*1510,1.05+.058*t,-13+10*u+t):
        shade(-455,-354,910,720,13,.95,1.65)
        box(-455,-354,910,720,'#f5ecf9',12)
        cut('hidden',0,286,390,295,-455,-344,910,688)
        box(-455,-358,910,10,'#fcf2ff',6)
        if t>.36:tap(t-.48,121,21,A)
        sheen((t-.12)/.89,0,15,763,195)
    title(t+.26,'Wait.',443,178,'R',ivory,825)
    title(t+.08,'What P.S.?',622,181,'I',blush,844)
    butterfly(t,142+44*t,919-86*sin(t*2),67,22,3)
    butterfly(t,868,1368-102*sin(t),88,-16,0)
def secret(t,d):
    bg(t+4.87);flights(t+4.87,10,.8)
    teaser(t)
    if t>d-1.02:
        u=ease(t,d-1.02,.94)
        bg(t,'amethyst',u)
        disc(t-d+.89,536,2220-1050*u,1100)

def meet(t,d):
    bg(t,'amethyst')
    v=ease(t,d-.47,.47)
    title(t+.17,'Meet',366,105,'L',honey,630,523,0,0)
    title(t+.06,'A Letter Closer',518,142,'R',ivory,902,521)
    swoosh(t-.29,552,565,.62,honey)
    disc(t+.89,536,1170-67*ease(t,.14,2.48),1100+61*ease(t,.46,2.54))
    for i in range(3):
        butterfly(t,115+828*(i%2)+56*sin(i+t*2),715+326*i+72*sin(t*1.5+i*7),56+i*8,23-i*18,i)
    if v:
        bg(t,'lavender',v)
        phone(t,'night390',529,1048+1640*(1-v),556,-8*(1-v))
def website(t,d):
    bg(t,'lavender')
    title(t+.21,'No sign-up.',327,112,'R',navy,864)
    z=ease(t,.39,1.09)
    def show():
        image('night390',0,0,390,844)
        image('home390',0,0,390,844,a=ease(t,.52,.32))
        tap(t-.52,103,-386,ivory)
        tap(t-2.26,45,78,B)
    with move(0,-85*ease(t,2.36,.38)):
        phone(t,show,529,1048+116*z,556+46*z,0)
    if t>d-.54:
        v=ease(t,d-.54,.54)
        bg(t,'latte',v)
        with move(0,1845*(1-v)):compose(0,5,True)

def cup(x,y,z,ang=0,tea=False):
    with move(x,y,z,ang):
        dot(16,39,219,'#4b1d26',.28,0,19)
        cv.drawCircle(0,0,219,grad(-154,-96,112,113,['#fffaf0','#dfc1a6','#fff8e3']))
        dot(0,0,210,'#a37842',.66,3);dot(-2,0,189,'#89624e',.15,3)
        dot(12,21,145,'#5b2b27',.42,0,16)
        dot(164,0,40,'#edddc8',1,27);dot(164,-3,40,'#fff7ef',1,10)
        dot(0,0,154,'#fffdf1')
        dot(0,0,143,'#c5aa8c')
        cv.drawCircle(0,0,137,grad(-70,-80,76,73,['#844324','#ce844c','#ba703b'] if not tea else ['#783117','#a04d1c','#e89237']))
        dot(0,0,123,'#fae2b6',.5,3);dot(0,0,118,'#fff3de',.27,2)
        rnd=random.Random(22)
        for i in range(94):
            a=rnd.random()*2*pi;r=120+13*rnd.random()
            dot(r*cos(a),r*sin(a),rnd.uniform(.6,3.5),ivory,.51)
        if tea:
            dot(26,-37,74,'#ffe492')
            dot(26,-37,65,'#f9b338')
            for j in range(10):
                with move(26,-37,1,j*36):line(0,0,60,0,'#fff8b1',.9,4)
            line(-19,62,194,144,'#f9eed8',1,3)
            with move(174,134,1,-25):
                box(-26,-32,52,64,'#547664',6)
                heart(0,0,26,ivory)
        else:
            with move(0,-7,1,-19):
                for j in range(5):
                    for s in [-1,1]:
                        with move(0,68-21*j,s*(1-.094*j),0,.93):
                            path([(0,11),(-26,1,-96,-10,-85,-70),(-52,-29,-12,-34,0,11)],'#fff4d4',1,close=True)
                heart(0,-51,77,'#fff4d4');line(0,-43,0,96,'#fff4d4',1,4)

def compose(t,d,overlay=False):
    if not overlay:bg(t,'latte')
    q=ease(t,1,3.41)
    warm=ease(t,3.92,.92)
    title(t+.25,'Start with',393,119,'R',navy,859)
    title(t+.12,'the truth.',539,151,'I',pink)
    with move(528,1010-51*q,.97+.041*q,-3+2*q):
        shade(-448,-357,896,714,11,1,1.15)
        box(-448,-357,896,714,'#fffbf4',12)
        cv.save();cv.clipRRect(sk.RRect.MakeRectXY(R(-448,-357,896,714),10,10),True)
        with move(-448,-357,896/352):
            cut('type',19,278,352,282,0,0,352)
            for k,(y,start,end,length) in enumerate([(110,.51,1.83,192),(144,2.03,3.82,282)]):
                p=ramp(t,start,end-start)
                if p<1:
                    x=21+int(p*(23+10*k)+.001)*length/(23+k*10)
                    cv.save();cv.clipRect(R(x,y-18,323-x,22))
                    cut('type',39,472,302,22,20,y-18,302,22)
                    cv.restore()
                    if t>start-.19:line(x,y-16,x,y+1,A,.8,1)
        cv.restore()
    cup(247,1563-154*out(t,.75,1.4),1.06,19+6*t)
    cup(803,1876-451*out(t,2.05,1.16),.91,169-13*t)
    if t>3.65:heart(518,1371-85*ease(t,3.65,1.26),58*pop(t,3.65,.53),pink,1,7)
    if warm:
        with move(0,-1960*(1-warm)):image(scenery('shell'),540,960,W,H)
        flower_panel(t-d)

def flower_panel(t):
    u=ease(t,-.72,.76)
    with move(0,1874*(1-u)):
        title(t+.51,'Pick flowers',386,121,'R',A)
        title(t+.36,'one stem at a time.',516,106,'I',pink,877)
        with move(524+13*sin(t*2.4),918-15*sin(t*3.23+.2),.957+.041*ease(t,.04,1.22),-4.5*cos(2.79*t)-3.7*sin(t*1.43)):
            if t<1.21:image('b0',0,0,747)
            if 1.21<=t<2.47:image('b1',0,-29*sin(pi*ease(t,1.21,.52)),747)
            if t>=2.47:image('b2',0,-72*ease(t,2.47,.97),747+58*ease(t,2.47,.97))
        for j,(x,y) in enumerate([(244,811),(870,991),(285,1055),(838,708),(196,883),(815,921)]):
            q=ramp(t,.25+j*.61,.79)
            if 0<q<1:
                star(x+12*sin(q*pi),y-119*q,32*sin(q*pi),'#fffbee',.95,84*q)
                star(x-38,y+10-114*q,16*sin(q*pi),'#b44a69',.87,30*q)
        if t<2.92:
            with move(96,1215+91*ease(t,1.36,.37)+659*ease(t,2.31,.62)):
                shade(0,0,852,396 if t<1.56 else 315,29,.94,.98)
                box(0,0,852,396 if t<1.56 else 315,'#fffaf5',27)
                if t<1.56:
                    cut('lily',13,505,347,158,0,5,852)
                    tap(t-1.03,638,356,B)
                else:
                    cut('flowers2',9,539,354,119,0,9,852)
                    tap(t-2.35,443,112,B)
        if t>2.63:hand(t-2.63,'“For our next walk.”',1435,89,518,A)
def flowers(t,d):
    bg(t,'shell')
    flower_panel(t)
    if t>d-.60:
        u=ease(t,d-.6,.60)
        with move(1140*(1-u),0):image(scenery('indigo'),540,960,W,H)

def pick(t,d):
    bg(t)
    title(t+.21,'Choose how',389,117)
    title(t+.07,'it opens.',545,150,'I',mist)
    sel=ease(t,.52,.69)+ease(t,1.69,.79)
    for j,(s,c) in enumerate([('Sakura','Sakura'),('Fireworks','Fireworks'),('Butterflies','Butterflies')]):
        p=j-sel;x=520+705*p
        if x>1500 or x< -440:continue
        z=(1-.15*abs(p))*(.917+.052*ease(t,2.31,1.1))
        with move(x,1065+103*abs(p)+1041*(1-out(t,0,.48)),z,5*p):
            shade(-334,-410,668,840,43,1.26,1.31)
            box(-334,-410,668,840,'#b8bee3',43)
            image(s,0,0,660,831,rad=40)
            if j==1:
                for jx,jy,t0 in [(78,-103,.95),(-166,12,1.18)]:
                    q=out(t,t0,1.27)
                    for k in range(27):
                        v=k*2*pi/27
                        line(jx+183*q*cos(v),jy+183*q*sin(v),jx+213*q*cos(v),jy+213*q*sin(v),honey if k%2 else blush,(1-q)**.31,4)
            if j==2:
                for jj in range(3):
                    butterfly(t,181*cos(jj*2.1+t*.8),-111+118*jj+41*sin(t*2+jj),51,22*sin(t+jj),jj)
                if t>2.85:
                    dot(236,-311,41*pop(t,2.85,.34),ivory)
                    icon('Check',236,-311,51*pop(t,2.85,.34))
                tap(t-2.85,1,-5)
            box(-301,241,602,135,'#080d24',33,.78)
            tx(c,0,333,71,'R',ivory,'c',track=-1)
    for j in range(3):dot(474+j*45,1563,8+4*(1-sat(abs(sel-j))),mist,1-.7*sat(abs(sel-j)))
    if t>d-.45:
        k=ease(t,d-.45,.45)
        bg(t,'night',k)
        envelope(530,2220-1265*k,710,-12*(1-k))
def send(t,d):
    bg(t,'night')
    title(t+.05,'Send it',421,153,'R')
    title(t-.12,'with a link.',568,154,'I',blush)
    flown=ease(t,1.20,1.62)
    if flown<1:
        envelope(530+759*flown,955+124*sin(flown*pi)-1252*flown,710-450*flown,-34*flown)
        with move(524,1372+612*flown,1-.05*sin(ease(t,1, .28)*pi)):
            box(-327,-64,654,128,ivory,64)
            icon('Link2' if t<1.09 else 'Check',-250,0,61)
            tx('Copy link' if t<1.09 else 'Copied!',46,18,53,'M',A,'c')
            tap(t-1.09,155,33,B)
        if flown:
            for k in range(22):
                p=flown-.022*k
                if p>0:dot(530+759*p,955+124*sin(p*pi)-1252*p,6,honey,.68*(1-k/22))
    if t>d-1.08:
        v=ease(t,d-1.08,1.02)
        bg(t,'lavender',v)
        phone(t,'receiver',525,2334-1372*v,683,16*(1-v))

def reader(t,d):
    bg(t,'lavender')
    with move(0,-115*ease(t,0,1.5)):
        def contents():
            image('receiver',0,0,390,844)
            tap(t-1.31,-7,86,C)
        phone(t,contents,525,962,683+107*ease(t,.26,1.32))
    if t>=1.31:
        v=ease(t,1.31,.78)
        bg(t,'indigo',v)
        rnd=random.Random(34)
        for j in range(26):
            ang=2*pi*j/26
            q=out(t,1.36+.027*(j%8),3.38)
            x=525+q*(710*cos(ang)+63*sin(t*2+j))
            y=881+q*(995*sin(ang)+88*cos(t*2+j))
            sz=23+rnd.uniform(5,59)
            butterfly(t,x,y,sz*ease(q,0,.41)+44*q,55*cos(ang),j,(1-ease(t,3.13,.54)))
    if t>d-1.34:paper_scene((t-d)*.88/1.34,6.73)

def scratch_xy(q):
    steps=[(-440,32),(-328,-93),(-270,90),(-155,-85),(-96,90),(0,-100),(51,92),(164,-97),(208,84),(312,-92),(362,75),(440,-30)]
    f=min(.999999,max(0,q))*(len(steps)-1);j=int(f)
    return tuple(mix(a,b,f-j) for a,b in zip(steps[j],steps[j+1]))
@cache(1)
def foil():
    global cv
    orig=cv;s=sk.Surface(872,244);cv=s.getCanvas();cv.clear(0)
    box(0,0,872,244,'#ead7bb',16)
    cut('hidden',30,394.5,330,89,6,6,860,232)
    cv=orig
    return s.makeImageSnapshot()
def scratch(t):
    k=ramp(t,0,1.62)
    fade=1-ease(t,1.20,.48)
    box(-436,-122,872,244,'#fff7e9',16)
    tx('Can I take you',0,-15,83,'H',navy,'c')
    tx('on a date?',0,71,93,'H',pink,'c')
    if fade:
        surf=sk.Surface(872,244)
        c=surf.getCanvas();c.clear(0)
        c.drawImage(foil(),0,0)
        if k>0:
            p=sk.Path();p.moveTo(0,149)
            for i in range(1,int(220*k)+1):
                x,y=scratch_xy(i/220)
                p.lineTo(436+x,122+y)
            pen=sk.Paint(AntiAlias=True,Style=sk.Paint.kStroke_Style,StrokeWidth=88,StrokeCap=sk.Paint.kRound_Cap,StrokeJoin=sk.Paint.kRound_Join,BlendMode=sk.BlendMode.kClear)
            c.drawPath(p,pen)
        image(surf.makeImageSnapshot(),0,0,872,244,a=fade)
    if 0<t<1.91:
        x,y=scratch_xy(k)
        dot(x,y,46,ivory,fade*.75,4)
        dot(x,y,32,ivory,fade*.51)
        rng=random.Random(15)
        for j in range(95):
            start=j/95*1.52
            vx=rng.uniform(-108,90);vy=rng.uniform(-224,-110);size=rng.uniform(1.4,5.5)
            dt=t-start
            if 0<dt<.52:
                x,y=scratch_xy(start/1.62)
                dot(x+dt*vx,y+dt*vy+584*dt*dt,size,honey,1-dt/.52)
    for i in [1,-1]:
        if 1.45<t<2.56:
            u=ease(t,1.45,1.06)
            for k in range(3):
                star(i*(307+132*u+49*k),-64-179*u+79*k,33*sin(pi*u),honey,.95,22*k)
def paper_scene(t,d):
    a=out(t,-.88,1.1)
    v=ease(t,1.58,.91)
    if t>=0:
        bg(t,'indigo');flights(t,9,.86)
    if v<1:
        with move(525,874+(1-a)*1775-78*v,.81+.19*a,-14*(1-a)+3.6-14*v):
            shade(-418,-624,836,1248,12,.94,1.28)
            image('hidden',0,0,836)
            sheen((t-.41)/.82,0,317,704,189)
    bg(t,'amethyst',v)
    if v>0:
        title(t-1.91,'And the',445,124)
        title(t-2.06,'hidden P.S.?',612,163,'I',blush,875)
        with move(525,mix(1183,937,v),.81+.19*v,3.6*(1-v)):
            shade(-454,-143,908,286,18,.92,1.36)
            box(-454,-143,908,286,'#fff5e5',24)
            scratch(t-2.62)
        butterfly(t,134+45*sin(t*2.05),713+55*cos(t*1.61),68,9,2,v)
        butterfly(t,870+47*sin(t+.4),1224+67*cos(t*2),91,-26,3,v)
        
        if t>d-.58:
            advance=ease(t,d-.58,.58)
            bg(t,'night',advance)
            bubble(t-5.25,'Friday?',113,1358-880*advance)
        else:bubble(t-5.25,'Friday?',113,1358)
def reply(t,d):
    bg(t+6.74,'night');flights(t,9,.86)
    bubble(t+1,'Friday?',113,478)
    bubble(t-.16,'Yes!',922,653,True,62,'#824569')
    bubble(t-1.04,'But let’s get tea.',922,819,True,54,'#824569')
    u=out(t,1.12,.94)
    if u:
        cup(-270+555*u,1321+144*(1-u),.992,4-34*u,True)
        cup(1332-579*u,1290+155*(1-u),.984,106+66*u,True)
        heart(527,1220-103*ease(t,1.67,1.51),113*pop(t,1.64,.56),blush,1,-11)
        for j in range(2):
            star(513+104*(-1)**j,1102+54*j,18*pop(t,2.37+.1*j,.46),honey)
    if t>d-.73:
        v=ease(t,d-.73,.73)
        bg(t,'indigo',v)
        with move(525,2190-1857*v,.54+.46*v,-15*(1-v)):
            image('logo',0,0,202)

qrdata=json.loads(Path('cache/qr.json').read_text())
@cache(1)
def code():
    a=np.array(qrdata['m'],np.uint8)
    v=np.pad(a,4)
    v=np.repeat(np.repeat(v,11,0),11,1)
    rgba=np.where(v[:,:,None]>0,np.array([21,31,67,255]),np.array([255,255,255,255])).astype('uint8')
    return sk.Image.fromarray(rgba,colorType=sk.ColorType.kRGBA_8888_ColorType)
def outro(t,d):
    bg(t+d,'indigo');flights(t,8,.57)
    image('logo',525,333,202)
    title(t+.17,'A Letter Closer',560,143,'R',ivory,895)
    title(t-.02,'Who’s on your mind?',693,94,'I',blush,877,524,0,-1.9)
    z=out(t,.04,.52)
    if z:
        with move(523,1010,1 if z==1 else z):
            s=code().width()
            shade(-222,-222,444,444,45,1,1.23)
            box(-222,-222,444,444,'#ffffff',45)
            image(code(),0,0,s,s)
    if t>.31:
        title(t,'Write a letter at',1352,51,'M',mist,800,523,.31,-.9)
        title(t,'a-letter-closer.vercel.app',1443,65,'M',ivory,920,523,.39,-1.7)
        swoosh(t-.67,331,1490,.77,honey)

cuts=[0,146,220,331,423,569,716,844,936,1046,1248,1385,1545]
scenes=[hook,secret,meet,website,compose,flowers,pick,send,reader,paper_scene,reply,outro]
# A separate 15-second cut. Head straight to the recipient opening the letter.
def tease15(t,d):
    bg(t);flights(t,10,.72)
    u=ease(t,d-.56,.56)
    title(t+.41,'A letter?',455-460*u,184,'I',ivory,849)
    envelope(522+19*sin(1.91*t)-925*u,869-19*sin(3*t),807+26*sin(1.57*t),-7+8*sin(1.7*t)-24*u)
    butterfly(t,838-120*u,632+44*cos(t*2),107,-33,3)
    butterfly(t,164-152*u,1007+30*sin(3*t),74,25,2)
    with move(u*970,0):
        bubble(t+.09,'What are we celebrating?',100,1254,False,50)
        bubble(t-.82,'Check the P.S.',921,1416,True,55,'#824569')
    if u:
        bg(t,'amethyst',u)
        disc(t-d+.89,536,2260-1090*u,1100)
def brand15(t,d):
    meet(t,4)
    v=ease(t,d-.47,.47)
    if v:
        bg(t,'lavender',v)
        phone(t,'receiver',525,2410-1526*v,723,-9*(1-v))
def open15(t,d):
    reader(.91+t*(3.6666667-.91)/d,3.6666667)
def reveal15(t,d):
    p=t/d
    if p<.405:timing=p/.405*2.62
    elif p<.707:timing=2.62+(p-.405)/.302*1.65
    else:timing=4.27+(p-.707)/.293*.71
    paper_scene(timing,6.73)
    v=ease(t,d-.38,.38)
    if v:
        bg(t,'indigo',v)
        with move(525,2116-1783*v,.56+.44*v,-18*(1-v)):
            image('logo',0,0,202)

quick=[0,83,148,211,337,450]
shortlist=[tease15,brand15,open15,reveal15,outro]
def frame(i,pixels,short=False):
    global cv,framebuf
    framebuf=pixels; h,w=pixels.shape[:2]
    surf=sk.Surface.MakeRasterDirect(sk.ImageInfo.MakeN32Premul(w,h),pixels)
    cv=surf.getCanvas();cv.scale(w/W,h/H)
    a,b=(shortlist,quick) if short else (scenes,cuts)
    j=next(j for j,stop in enumerate(b[1:]) if i<stop)
    a[j]((i-b[j])/F,(b[j+1]-b[j])/F)
    surf.flushAndSubmit()
    return surf

def render(dest,short=False):
    t0=time.time()
    n=quick[-1] if short else cuts[-1]
    import score
    wav=score.make(short)
    outp=subprocess.Popen([
        ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s','1080x1920',
        '-framerate','30','-i','-','-i',wav,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k',
        '-ar','48000','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-g','60',
        '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
        '-metadata','title=A Letter Closer | The P.S. ('+('Story' if short else 'Reel')+')',
        '-movflags','+faststart',dest],stdin=subprocess.PIPE)
    pixels=np.empty((1920,1080,4),np.uint8)
    for i in range(n):
        frame(i,pixels,short)
        outp.stdin.write(pixels.data)
        if i%300==299:print(i+1,'/',n,round(time.time()-t0,1),flush=True)
    outp.stdin.close()
    if outp.wait():raise RuntimeError('encoder failed')
def proof(ids,name,short=False,w=261,cols=4):
    frames=[]
    for i in ids:
        f=np.zeros((w*16//9,w,4),np.uint8);frame(i,f,short)
        frames.append(f[:,:,:3])
    cv2.imwrite('cache/'+name+'.png',np.vstack([np.hstack(frames[j:j+cols]) for j in range(0,len(frames),cols)]))
if __name__=='__main__':
    if sys.argv[1:] and 'short' in sys.argv:render('../The PS - Story.mp4',True)
    else:render('../The PS - Reel.mp4')
