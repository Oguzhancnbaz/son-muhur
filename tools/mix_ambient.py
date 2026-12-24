"""Render loopable 24-second beds from the three locally downloaded ElevenLabs recordings.
Run from the project root with Python, NumPy and FFmpeg."""
from pathlib import Path
import subprocess, numpy as np
target=Path('public/assets/audio')
target.mkdir(parents=True,exist_ok=True)
sr=24000
N=sr*24
rng=np.random.default_rng(42)
for stem,name in [('Dark_cine','veil'),('Deep_sub','depth'),('A_low','forge')]:
    p=next((Path.home()/'Downloads').glob('ElevenLabs_'+stem+'*.mp3'))
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar',str(sr),'-f','f32le','-']),dtype='<f4')
    x=x-x.mean()
    # Sustain the strongest partials with periodic random-phase resynthesis.
    bins=np.fft.rfftfreq(N,1/sr)
    amp=np.interp(bins,np.fft.rfftfreq(len(x),1/sr),abs(np.fft.rfft(x*np.hanning(len(x)))))
    amp*=np.clip((bins-22)/12,0,1)*np.exp(-bins/1700)
    bed=np.fft.irfft(amp*np.exp(2j*np.pi*rng.random(len(amp))))
    bed=bed/bed.std()
    t=np.arange(N)/N
    bed*=.65-.22*np.cos(4*np.pi*t)-.13*np.sin(6*np.pi*t)
    for j,pos in enumerate([1,7,14,19]):
        chunk=x[::-1] if j%2 else x
        bed[pos*sr:pos*sr+len(x)]+=.62*chunk/x.std()*np.hanning(len(x))
    bed*=np.minimum(1,np.minimum(t,1-t)*160)
    bed=np.tanh(bed*.34)*.78
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-b:a','80k',str(target/(name+'.mp3'))],input=bed.astype('<f4').tobytes(),check=True)
