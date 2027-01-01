"""Sound cues, render assembly, cover and delivery check for Tabi Tayo?."""
import tabi as b, score as s
from tabi import ff,cv2,np,subprocess as sp,Path,sys,math,random
dest=Path('../Tabi Tayo - Friendship Reel.mp4')
music=Path.home()/'Downloads'/'GEHLEE - Closer (Official Music Video).mp3'
start,length,hz=64.14,89.5,48000
def decode(path,offset=0):
    raw=sp.check_output([ff,'-loglevel','error','-ss',str(offset),'-i',str(path),'-vn','-t',str(length),'-ac','2','-ar','48000','-f','f32le','-'])
    return np.frombuffer(raw,dtype='<f4').copy().reshape(-1,2)
def mix():
    x=decode(music,start)
    s.fade(x,12400,83400)
    s.sound=np.zeros_like(x)
    def cue(t,name='slide',gain=.088,pan=0,speed=1.25):
        s.add(name,t-{'slide':.238,'flip':.199,'stamp':.057,'click':.018,'ping':.015}[name]/speed,gain,pan,speed)
    def msg(t,reply=False):cue(t,'click' if reply else 'ping',.154 if reply else .091,.14 if reply else -.16,1.19 if reply else 1.06)
    def camera(t,pan=0):
        cue(t,'click',.188,pan,1.11);cue(t+.066,'click',.121,pan,.77);cue(t,'stamp',.065,pan,1.69)
    def air(t,d,vol,kind):
        rng=np.random.default_rng(26)
        n=int(hz*d)
        for j in [0,1]:
            raw=rng.normal(size=n)
            if kind=='rain':
                a=np.convolve(raw,np.ones(6)/6,mode='same')-.7*np.convolve(raw,np.ones(28)/28,mode='same')
                for k in range(63):
                    q=rng.integers(0,n-680)
                    a[q:q+670]+=np.random.default_rng(44+k).normal(size=670)*np.exp(-np.arange(670)/87)*1.9
            else:
                a=np.convolve(raw,np.ones(28)/28,mode='same')-np.convolve(raw,np.ones(113)/113,mode='same')
                a*=.51+.37*np.cos(np.arange(n)*np.pi*2/hz*6.1)
            a*=np.sin(np.linspace(0,np.pi,n))**.53
            s.sound[int(hz*t):int(hz*t)+n,j]+=(a*vol/max(abs(a))).astype('f')
    msg(.53);msg(2.02,True);msg(3.16,True);cue(5.05,'flip')
    for j in range(3):camera(5.39+j*1.224,[-.15,.12,-.04][j])
    cue(8.08,'ping',.066,.05,1.56)
    cue(10.1);msg(11.26);msg(12.93);cue(14.98,'slide',.08,.21,1.48)
    msg(15.34,True);msg(16.26,True)
    cue(17.43,'flip');cue(18.14,'stamp',.115);cue(18.74,'slide',.12,.16,1.1)
    cue(19.01,'ping',.076,-.05,1.37);cue(22.18);cue(24.15,'click',.151);cue(24.78,'flip',.068)
    for j in range(27):cue(25.49+.118*j+math.sin(j*2)*.019+(j>=13)*.093,'click',.045+.013*(j%3),.06*math.sin(j),1.72+.127*(j%5))
    cue(29.66);cue(30.91,'click',.137,.04);cue(31.37,'click',.112,-.12,1.53)
    cue(33.28,'flip')
    for j in range(4):camera(33.89+j*.36,.09*(-1)**j)
    cue(36.02);cue(36.87,'click',.119,.2);cue(39.42,'slide',.098,.05,1.09)
    cue(40.91,'click',.14);cue(41.1,'ping',.072,-.06,1.39)
    cue(44.26,'slide',.071)
    cue(45.61,'click',.149);cue(45.78,'ping',.062,.04,1.11)
    cue(46.61,'slide',.106,.09);cue(48.17,'click',.172,.07,1.15)
    cue(48.42,'ping',.101,.08,.92);cue(49.84,'flip',.085,-.05,.95)
    cue(54.02);cue(55.38,'click',.156,.03,1.21);cue(56.04,'slide',.113,-.09,.83)
    cue(57.47);cue(58.35,'click',.138,.07);cue(58.49,'ping',.067,-.1,1.41)
    camera(59.26);air(59.20,2.51,.045,'rain');cue(61.68,'flip',.093,-.12)
    cue(63.94);air(65.58,1.83,.099,'paper')
    cue(67.29,'ping',.103,.12,1.32)
    msg(69.25);cue(69.76,'slide',.1,-.13);msg(70.47,True)
    cue(71.69,'stamp',.12,-.08);cue(71.95,'ping',.08,.02,1.29);cue(73.68)
    msg(74.04);msg(74.8,True);cue(75.88,'flip',.097)
    camera(76.46);cue(76.61,'ping',.105,.02,1.24)
    cue(79.1);cue(83.46,'flip',.089);cue(84.28,'ping',.071,.07,1.047)
    x=x*.481+s.sound*.86
    x*=min(1,.89/np.max(abs(x)))
    s.save('cache/classsong.wav',x)
def finish():
    chunks=[(0,4),(4,11),(11,19)]
    for a,z in chunks:
        cap=cv2.VideoCapture(f'cache/besties{a}.mp4')
        assert cap.get(7)==b.cuts[z]-b.cuts[a]
        cap.release()
    Path('cache/classlist.txt').write_text(''.join(f'file besties{a}.mp4\nduration {(b.cuts[z]-b.cuts[a])/30:.9f}\n' for a,z in chunks))
    s.run('-f','concat','-safe','0','-i','cache/classlist.txt','-i','cache/classsong.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-metadata','title=Tabi Tayo? | A Letter Closer','-metadata','comment=Friendship and graduation short film. Music - Closer by GEHLEE.',str(dest))
def cover():
    f=np.empty((1920,1080,4),np.uint8)
    b.frame(-1,f)
    cv2.imwrite('../Tabi Tayo - Cover.jpg',f[:,:,:3],[cv2.IMWRITE_JPEG_QUALITY,97])
    cv2.imwrite('cache/coverfriend.jpg',cv2.resize(f[:,:,:3],(360,640),interpolation=cv2.INTER_AREA))
def verify():
    cap=cv2.VideoCapture(str(dest))
    assert [cap.get(i) for i in [3,4,5,7]]==[1080,1920,30,2685]
    thumbs=[0,4.28,7.09,9.43,14.3,16.56,20.61,23.79,28.9,31.63,35.68,37.73,42.21,45.88,47.97,50.56,55.34,56.98,58.31,60.33,62.75,66.21,68.13,72.69,75.17,77.68,81.15,88.52]
    ids=[round(t*30) for t in thumbs]
    preview=[];prev=None;maxhold=hold=i=0;changes=[];qr=cv2.QRCodeDetector();checks=[]
    while True:
        ok,img=cap.read()
        if not ok:break
        small=cv2.resize(img,(108,192),interpolation=cv2.INTER_AREA)
        if prev is not None:
            diff=cv2.absdiff(prev,small).mean()
            hold=hold+1 if diff<.02 else 0
            changes.append(diff);maxhold=max(hold,maxhold)
        assert small.std()>7,(i,small.std())
        prev=small
        if i in ids:preview.append(cv2.resize(img,(162,288),interpolation=cv2.INTER_AREA))
        if i in (2543,2600,2678):
            for w in [1080,540,360]:
                scaled=img if w==1080 else cv2.resize(img,(w,w*16//9),interpolation=cv2.INTER_AREA)
                link=qr.detectAndDecode(scaled)[0]
                if not link:link=qr.detectAndDecode(scaled[round(.67*w):round(1.21*w),round(.2*w):round(.77*w)])[0]
                checks.append((i,w,link=='https://a-letter-closer.vercel.app/'))
        i+=1
    print(i,'frames, longest hold',maxhold,'QR',checks,'Max cuts',np.argsort(changes)[-8:],flush=True)
    cap.release()
    assert i==2685 and all(row[2] for row in checks)
    cv2.imwrite('cache/filmstrip.jpg',np.vstack([np.hstack(preview[j:j+7]) for j in range(0,len(preview),7)]),[cv2.IMWRITE_JPEG_QUALITY,95])
    x=decode(dest);y=decode(music,start);assert x.shape==y.shape
    corr=np.array([np.corrcoef(a,b)[0,1] for a,b in zip(x.reshape(-1,48000),y.reshape(-1,48000))])
    print('Continuous backing track alignment avg/min',corr.mean(),corr[1:-4].min())
    assert corr[1:-4].min()>.83
    result=sp.run([ff,'-nostats','-hide_banner','-i',str(dest),'-af','ebur128=peak=true:framelog=verbose,silencedetect=n=-50dB:d=0.35','-vf','scale=270:480,vfrdet,freezedetect=n=0.00023:d=0.65','-f','null','-'],capture_output=True,check=True)
    for line in result.stderr.decode(errors='replace').splitlines():
        if any(x in line for x in ['Duration:', 'Stream #0:0[', 'Stream #0:1[', 'I: ', 'Peak:', 'silence_', 'freeze_', 'VFR:', 'error']):print(line.strip())
if __name__=='__main__':
    for arg in sys.argv[1:]:{'mix':mix,'finish':finish,'cover':cover,'verify':verify}[arg]()

