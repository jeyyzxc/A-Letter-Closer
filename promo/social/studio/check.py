"""Verify the delivered files, including the encoded frames and music."""
import os,sys,subprocess,json
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,str(Path('../../studio/cache/deps').resolve()))
import cv2 as cv, numpy as np,imageio_ffmpeg
cv.setNumThreads(2)
ff=imageio_ffmpeg.get_ffmpeg_exe()
url='https://a-letter-closer.vercel.app/'
def samples(src,ss,duration):
    return np.frombuffer(subprocess.check_output([ff,'-loglevel','error','-ss',str(ss),'-i',str(src),'-t',str(duration),'-vn','-ar','48000','-ac','1','-f','f32le','-']),dtype='<f4')
def check(kind):
    short=kind=='Story'
    video='../The PS - '+kind+'.mp4'
    n=450 if short else 1545
    v=cv.VideoCapture(video)
    assert v.isOpened()
    assert [v.get(k) for k in (3,4,5,7)]==[1080,1920,30,n]
    qr=cv.QRCodeDetector()
    ids=([0,47,82,101,153,175,208,241,277,300,326,417] if short else [14,106,182,265,390,539,607,695,801,878,968,1009,1080,1146,1198,1229,1322,1502])
    codes=[];preview=[]; dull=[]; still=longest=0;prev=None;movement=[]
    i=0
    while True:
        ok,frame=v.read()
        if not ok:break
        small=cv.resize(frame,(135,240),interpolation=cv.INTER_AREA)
        if small.std()<7:dull.append(i)
        if prev is not None:
            diff=cv.absdiff(small,prev).mean()
            movement.append(diff)
            still=still+1 if diff<.033 else 0
            longest=max(longest,still)
        prev=small
        if i in ids:
            preview.append(cv.resize(frame,(189,336),interpolation=cv.INTER_AREA))
        if i in ([372,399,444] if short else [1440,1485,1537]):
            for w in [1080,540,360]:
                im=frame if w==1080 else cv.resize(frame,(w,w*16//9),interpolation=cv.INTER_AREA)
                link=qr.detectAndDecode(im)[0]
                if not link:
                    link=qr.detectAndDecode(im[int(w*.64):int(w*1.21),int(w*.21):int(w*.78)])[0]
                codes.append((i,w,link==url))
        i+=1
    v.release()
    cv.imwrite('cache/final-'+kind+'.jpg',np.vstack([np.hstack(preview[k:k+6]) for k in range(0,len(preview),6)]),[cv.IMWRITE_JPEG_QUALITY,93])
    print(kind,i,'frames. Flat frames',dull[:10],'Longest hold',longest, 'Largest cuts',np.argsort(movement)[-6:],'QR',codes,flush=True)
    assert i==n and not dull
    music=Path.home()/'Downloads'/'GEHLEE - Closer (Official Music Video).mp3'
    a=samples(music,108.85 if short else 99.13,n/30)
    b=samples(video,0,n/30)
    assert len(a)==len(b)
    def windows(x):return x.reshape(-1,24000).astype('float64')
    corr=[np.corrcoef(x,y)[0,1] for x,y in zip(windows(a),windows(b))]
    print(kind,'Original 500ms window alignment avg / min / min interior',np.round([np.mean(corr),min(corr),min(corr[1:-2])],3),flush=True)
    stats=subprocess.run([ff,'-nostats','-hide_banner','-i',video,'-vn','-af','ebur128=peak=true:framelog=verbose,silencedetect=n=-50dB:d=0.35','-f','null','-'],capture_output=True,check=True)
    for s in stats.stderr.decode(errors='replace').splitlines():
        if any(p in s for p in ('silence_', 'Peak:', 'I: ', 'Duration:','Stream #0:0(', 'Stream #0:1(')):print(s.strip())
    assert min(corr[1:-2])>.80
    assert all(row[-1] for row in codes if row[1]==1080)
for name in sys.argv[1:] or ['Reel','Story']:check(name)

