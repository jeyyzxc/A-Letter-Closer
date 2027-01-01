"""Render a cover with all of its copy inside the center square."""
import reel as r
import numpy as np
from reel import bg,flights,butterfly,star,heart,ivory,blush,mist,honey,title,tx,envelope,bubble,swoosh,move,sk,cv2
def poster():
    bg(1.62)
    butterfly(.47,1029,1080,33,20,1,.7)
    butterfly(.12,140,1660,76,-23,1,.68)
    butterfly(.14,923,196,45,17,3,.56)
    butterfly(.41,30,1195,41,26,0,.63)
    butterfly(0,190,1610,25,-32,1,.61)
    title(1,'My crush sent',525,157,'R',ivory,913,536)
    title(1,'me a letter.',689,195,'I',blush,912,536)
    swoosh(1,419,737,.67)
    envelope(535,1081,900,-7.2)
    butterfly(.002,895,838,123,-19,0)
    butterfly(.12,157,1027,65,18,2)
    butterfly(.26,847,1263,61,29,1)
    butterfly(0,280,298,55,22,0,.84)
    butterfly(.72,776,1649,84,-24,3,.91)
    with move(540,1402,1,-3):
        bubble(1,'Wait, what P.S.?',-311,0,False,65)
    for x,y,s in [(748,314,19),(877,359,8),(227,777,21),(176,815,10),(932,1110,16),(902,1138,8),(170,1537,19),(874,1444,14)]:
        star(x,y,s,honey)
    heart(793,1321,89,'#cc4e77',1,14)
    heart(856,1388,48,blush,1,25)
def make():
    f=r.framebuf=np.empty((1920,1080,4),np.uint8)
    surf=sk.Surface.MakeRasterDirect(sk.ImageInfo.MakeN32Premul(1080,1920),f)
    r.cv=surf.getCanvas()
    poster()
    surf.flushAndSubmit()
    cv2.imwrite('../The PS - Cover.jpg',f[:,:,:3],[cv2.IMWRITE_JPEG_QUALITY,97])
    cv2.imwrite('cache/coverproof.png',cv2.resize(f[:,:,:3],(360,640),interpolation=cv2.INTER_AREA))
if __name__=='__main__':make()

