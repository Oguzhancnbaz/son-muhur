"""Convert the composer's original A Heroic Journey ZIP into gapless tagged MP3s.
Run from game root with Python, numpy, ffmpeg. No ZIP extraction to disk."""
from pathlib import Path
import subprocess, zipfile, re, sys
import numpy as np
root=Path("public/assets/score")
root.mkdir(exist_ok=True,parents=True)
sr=44100
def read(name):
    data=z.read(name)
    pcm=subprocess.check_output(['ffmpeg','-loglevel','error','-i','pipe:0','-ar',str(sr),'-ac','2','-f','f32le','-'],input=data)
    return np.frombuffer(pcm,dtype='<f4').reshape(-1,2)
def save(key,samples):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','128k','-metadata','artist=Cattus','-metadata','album=A Heroic Journey',str(root/(key+'.mp3'))],input=samples.astype('<f4').tobytes(),check=True)
def master(x,target):
    proc=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-af','ebur128=framelog=verbose','-f','null','-'],input=x.tobytes(),capture_output=True,check=True)
    loud=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',proc.stderr.decode(errors='replace'))[-1])
    factor=min(.76/np.max(abs(x)),10**((target-loud)/20))
    print(round(len(x)/sr,2),'s',loud,'LUFS ->',round(loud+20*np.log10(factor),1))
    return factor
with zipfile.ZipFile(sys.argv[1]) as z:
    paths=[n for n in z.namelist() if n.lower().endswith('.wav') and '__MACOSX' not in n]
    for i,key in enumerate(['menu','town','explore','dungeon','battle','boss','loss','victory','defeat']):
        prefix={7:'Level Up',8:'Death Sounds'}.get(i,str(i+1)+'.')
        if len(sys.argv)>2 and key not in sys.argv[2:]: continue
        name=next(n for n in paths if Path(n).name.startswith(prefix))
        if key=='dungeon':
            name=next((n for n in paths if 'No Scary Noises' in n),name)
        print(key,Path(name).name,flush=True)
        x=read(name)
        gain=master(x,-19 if i>=7 else -21)
        if key=='battle':
            # The drum takes are shorter than the master. Use the aligned no-brass stem.
            backing=read(next(n for n in paths if 'No Brass' in n))
            assert x.shape==backing.shape
            layer=x-backing*.95
            save('battle-lead',layer*gain)
            x=backing*.95
        if key in ['boss','dungeon']:
            prefix=dict(boss='boss battle',battle='normal battle',dungeon='dungeon')[key]
            stem=next((n for n in paths if Path(n).name.lower().startswith(prefix) and 'drum' in n.lower() and ('only' in n.lower() or 'funky' in n.lower())),None)
            if stem:
                d=read(stem)
                print('stem seconds',round(len(d)/sr,3))
                if len(d)==len(x):
                    # Pull a correlated part of the percussion out of the full mix.
                    # At full intensity the two time-aligned parts add back to the original.
                    coeff=float(np.sum(x*d)/np.sum(d*d))
                    print('drum correlation gain',round(coeff,3))
                    if coeff>.12:
                        layer=d*min(.8,coeff*.79)
                        save(key+'-drums',layer*gain)
                        x=x-layer
        save(key,x*gain)
