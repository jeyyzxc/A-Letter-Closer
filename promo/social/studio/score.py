"""Finish the film using a single uninterrupted passage of the user's MP3."""
import os, sys, subprocess, wave, math
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,str(Path('../../studio/cache/deps').resolve()))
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
fx=read(next(Path('../../studio/cache').glob('music-10s-*.wav')))
cue_shift=0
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
def make(short=False):
    global sound
    length=15 if short else 51.5
    start=108.85 if short else 99.13
    mp3=Path.home()/'Downloads'/'GEHLEE - Closer (Official Music Video).mp3'
    raw=subprocess.check_output([ff,'-loglevel','error','-ss',str(start),'-i',str(mp3),'-t',str(length),'-vn','-ar','48000','-ac','2','-f','f32le','-'])
    song=np.frombuffer(raw,dtype='<f4').copy().reshape(-1,2)
    assert len(song)==int(length*48000)
    fade(song,2200,34000 if short else 51000)
    sound=np.zeros_like(song)
    def chime(t,p=0,vol=.078,speed=1.18):
        add('ping',t,vol,p,speed)
    def scratch(t,d):
        for i in range(6):
            add('slide',t-.12+d*i/6,.033+.009*(i%3),.11*i-.29,1.93+.17*(i%3))
    if short:
        chime(.65,-.12,.07)
        slide(2.41,0,.07,1.3)
        chime(2.81,0,.072,1.31)
        tap(5.27,.17)
        slide(5.39,.1,.08,1.4)
        slide(6.67,-.12,.063)
        scratch(8.96,1.24)
        chime(10.12,.052,.106,1.32)
        slide(11.14,0,.055,1.11)
        chime(11.46,-.1,.06,1.04)
    else:
        chime(1.15,-.18)
        tap(2.15,.21,.15,1.21)
        chime(3.16,-.15,.09,1.34)
        slide(4.37,.1)
        tap(5.35,-.14,.14,1.38)
        add('flip',6.51,.078,.04,1.05)
        chime(7.59,0,.068,1.16)
        slide(10.8,-.1,.075)
        tap(11.55,.069,.13)
        tap(13.29,.1,.175,1.14)
        for j in range(23):
            tap(14.65+j*.134+.018*math.sin(j)+(j>=10)*.29,.07*math.cos(j),.046+.008*(j%4),1.64+.082*(j%7))
        slide(18.62,0,.068)
        tap(20,-.12)
        tap(21.32,.12,.12,1.2)
        add('flip',23.33,.068,.13,1.29)
        slide(24.72,.1,.065,1.41)
        slide(25.98,.02,.06,1.41)
        tap(26.72,-.11,.14,1.21)
        tap(29.23,.14,.141)
        slide(30.08,-.15,.085)
        tap(32.51,0,.15,1.31)
        chime(32.69,-.16,.092,1.09)
        add('flip',33.71,.089,.09,1.06)
        slide(36.84,.1,.079)
        scratch(37.49,1.6)
        chime(39.04,.12,.10,1.29)
        chime(40.12,-.18,.081,1.04)
        tap(41.78,.18,.163,1.09)
        tap(42.64,.16,.144,1.32)
        slide(45.91,.04,.059)
        chime(46.21,-.02,.071)
    x=.481*song+.83*sound
    x*=min(1,.90/np.max(abs(x)))
    dest='cache/bed-short.wav' if short else 'cache/bed.wav'
    save(dest,x)
    return dest

