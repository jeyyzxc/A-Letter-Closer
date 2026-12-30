"""Finish the film using a single uninterrupted passage of the user's MP3."""
import os, sys, subprocess, wave, math
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,str(Path('cache/deps').resolve()))
import numpy as np, imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
def run(*args):
    subprocess.run([ff,'-y','-hide_banner','-loglevel','error',*args],check=True)
def read(file):
    with wave.open(str(file),'rb') as w:
        assert w.getsampwidth()==2 and w.getframerate()==48000 and w.getnchannels()==2
        return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').reshape(-1,2).astype(np.float32)/32768
def save(path,x):
    with wave.open(path,'wb') as w:
        w.setparams((2,2,48000,0,'NONE','NONE'))
        x=np.clip(x,-.98,.98);w.writeframes(np.rint(x*32767).astype('<i2').tobytes())
def fade(x,a,b):
    if a:x[:a]*=np.sin(np.linspace(0,np.pi/2,a,dtype=np.float32))[:,None]**2
    if b:x[-b:]*=np.cos(np.linspace(0,np.pi/2,b,dtype=np.float32))[:,None]**2
fx=read(next(Path('cache').glob('music-10s-*.wav')))
delay=72/30
duration=61+delay
cue_shift=0
sound=np.zeros((round(48000*duration),2),dtype=np.float32)
def add(name,t,pk,pan=0,speed=1):
    cuts={'stamp':(3.53,4.45),'click':(0,.35),'flip':(7.53,8.44),'slide':(1.54,2.44),'ping':(4.94,6.83)}
    a,b=cuts[name]
    f=fx[round(a*48000):round(b*48000)].copy()
    if speed!=1:
        u=np.arange(0,len(f)-1,speed)
        f=np.stack([np.interp(u,np.arange(len(f)),f[:,i]) for i in range(2)],1)
    fade(f,90,1800)
    f*=pk/np.abs(f).max()
    f*=np.sqrt(np.array([1-pan,1+pan]))
    a=round((t+cue_shift)*48000)
    sound[a:a+len(f)]+=f
def tap(t,pan=0,pk=.16,speed=1):add('click',t-.024,pk,pan,speed)
def slide(t,pan=0,pk=.11,speed=1):add('slide',t-.235,pk,pan,speed)
# Cues are aligned to the rendered actions, in seconds from the first frame.
add('ping',.02,.079,-.1,1.08)
tap(1.12,.17,.129,1.12)
tap(2.0,.19,.124,1.21)
add('ping',3,.109,-.19,1.18)
slide(4.09,-.19,.116,.92)
tap(4.78,.01,.206,.79)
add('flip',4.87,.13,.04,1.19)
slide(5.45,-.05,.097,.92)
add('ping',5.56,.128,0,1.08)
slide(7.03,.07,.09,1.06)
# Subsequent shots keep the original action timing, shifted by the reveal.
cue_shift=delay
tap(6.64,-.26,.185)
slide(7.23,.17,.08,1.06)
for a,b in [(8.24,9.29),(9.49,10.68),(10.84,11.64),(11.81,12.31)]:
    j=a
    while j<b:
        tap(j,-.14+.1*math.sin(j*10),.05+.011*math.sin(j*7),.94+math.sin(j*89)*.18)
        j+=.132+.037*math.sin(j*71)
slide(12.63,-.14,.085,1.02)
for t in [13.72,14.84]:
    tap(t,.2,.145)
    slide(t+.13,-.23,.078,1.25)
slide(16.23,.03,.113,.85)
slide(17.17,.1,.077,1.14)
add('stamp',17.35,.203,0,1.11)
slide(18.13,.16,.078,1.09)
add('stamp',18.34,.236,0,.9)
slide(19.32,.12,.073)
tap(20.65,.2,.179)
tap(20.96,.02,.124,.68)
tap(21.05,.03,.131,1.24)
slide(22.36,-.23,.086,1.07)
slide(23.98,.19,.073,1.09)
tap(25.70,-.21,.158)
slide(26.04,-.03,.079,1.19)
tap(26.35,-.31,.083,1.34)
tap(26.58,.31,.096,1.16)
slide(28.50,.06,.083)
tap(30.97,.16,.16)
slide(31.5,.26,.086,1.03)
tap(32.87,-.31,.152)
slide(33.21,.13,.076,1.24)
add('ping',33.67,.149,.36,1.02)
tap(37.16,0,.21,.76)
add('flip',37.37,.149)
slide(38.25,0,.124,.85)
slide(40.04,.29,.114,.94)
tap(40.87,.23,.081)
add('ping',43.7,.119,.3,1.14)
for j,t in enumerate([45.76,46.70,47.64]):
    slide(t+.17,.17*(-1)**j,.101,1.18-j*.117)
    add('stamp',t+.31,.152,.04,1.34-.19*j)
slide(49.26,.23,.099,.9)
add('flip',50.07,.112,.22,1.15)
add('stamp',50.69,.172,.36,1.19)
slide(51.97,0,.079)
tap(53.74,.12,.154)
tap(55.69,.11,.155,.9)
add('ping',56.26,.097,0,1.08)
save('cache/effects.wav',sound)
def score(x,original=False):
    fade(x,4100 if original else 1700,87000 if original else 124800)
    x=(.481 if original else .885)*x+sound*(.84 if original else 1.)
    x*=min(1,.906/np.abs(x).max())
    save('cache/mix.wav',x)
    print('Peak %.1f dBFS / RMS %.1f dBFS'%(20*np.log10(np.abs(x).max()),20*np.log10(np.sqrt(np.mean(x*x)))))
def mux(dest,video='cache/picture.mp4'):
    run('-i',video,'-i','cache/mix.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-t',str(duration),'-movflags','+faststart','-metadata','title=What are we celebrating?','-metadata','comment=Music: Closer by GEHLEE' if 'instrumental' not in dest else 'comment=Original instrumental mix',dest)
if __name__=='__main__':
    source=Path.home()/'Downloads'/'GEHLEE - Closer (Official Music Video).mp3'
    # Take the lead-in, full final chorus and closing vocal in a continuous take.
    raw=subprocess.check_output([ff,'-loglevel','error','-ss','89.45','-i',str(source),'-t',str(duration),'-vn','-ar','48000','-ac','2','-f','f32le','-'])
    song=np.frombuffer(raw,dtype='<f4').reshape(-1,2).copy()
    if song.shape!=sound.shape:raise ValueError('The music window does not cover the film.')
    Path('cache/reel.txt').write_text(''.join("file 'shot%02d.mp4'\n"%i for i in range(14)))
    run('-f','concat','-safe','0','-i','cache/reel.txt','-c','copy','-movflags','+faststart','cache/picture.mp4')
    score(song,True);mux('cache/with-gehlee.mp4')
    # The separate, shorter instrumental can play legato at a slower tempo.
    alt=next(Path('cache').glob('music-60s-*.wav'))
    raw=subprocess.check_output([ff,'-loglevel','error','-i',str(alt),'-af',f'atempo={60/duration},apad=whole_dur={duration}','-t',str(duration),'-ar','48000','-ac','2','-f','f32le','-'])
    music=np.frombuffer(raw,dtype='<f4').reshape(-1,2).copy()
    score(music);mux('cache/instrumental.mp4')
    run('-i','cache/picture.mp4','-i','cache/effects.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','cache/effects.mp4')
    from film import make_cover
    make_cover()
    import shutil
    for src,dest in [('with-gehlee.mp4','A Letter Closer.mp4'),('instrumental.mp4','A Letter Closer - instrumental.mp4'),('effects.mp4','A Letter Closer - effects only.mp4'),('Cover.jpg','Cover.jpg')]:
        shutil.copyfile(Path('cache')/src,Path('..')/dest)
    # Players that show the filename on startup should not give the reveal away.
    shutil.copyfile('../A Letter Closer.mp4','../What are we celebrating.mp4')


