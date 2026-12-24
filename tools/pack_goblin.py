"""Pack the 4x2 overhead walk from Flow into a Pixi atlas with a fixed helm pivot."""
import sys,json
from pathlib import Path
from PIL import Image
from video_to_spritesheet import key
from argparse import Namespace
src=Image.open(sys.argv[1]).convert('RGB')
assert src.size==(2720,1530)
out=Path('public/assets/themes/obsidian_arcane/swarm')
out.mkdir(parents=True,exist_ok=True)
sheet=Image.new('RGBA',(4*164,2*164))
frames={}
for n in range(8):
    col,row=n%4,n//4
    x,y=680*col,765*row
    sprite=key(src.crop((x,y,x+680,y+765)),Namespace(mode='chroma',key_green=135))
    tile=Image.new('RGBA',(720,720))
    tile.paste(sprite,(20,-22))
    tile=tile.resize((160,160),Image.Resampling.LANCZOS)
    dx,dy=col*164+2,row*164+2
    sheet.paste(tile,(dx,dy))
    frames[f'walk_{n}']=dict(frame=dict(x=dx,y=dy,w=160,h=160),rotated=False,trimmed=False,sourceSize=dict(w=160,h=160),spriteSourceSize=dict(x=0,y=0,w=160,h=160),anchor=dict(x=.5,y=.5))
sheet.save(out/'sheet.png')
atlas=dict(frames=frames,animations={'default':list(frames)},meta=dict(image='sheet.png',format='RGBA8888',size=dict(w=sheet.width,h=sheet.height),scale='1',fps=11))
(out/'atlas.json').write_text(json.dumps(atlas,indent=2))
