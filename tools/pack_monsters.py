"""Build 4x2 Pixi walk atlases from the 1600x900 Flow exports. Run in project root."""
from pathlib import Path
from PIL import Image
from video_to_spritesheet import key
from argparse import Namespace
import json
root=Path("public/assets/themes/obsidian_arcane")
rates=dict(tank=7,ranged=9,**{f'boss{i}':v for i,v in enumerate([6,11,7,9,6,8,7,11,7,10])})
# Kule ve namlu artık tools/towers ile 3B üretilir.
rates.update(heart=7,storm=7,sun=10,moon=6)
for name,fps in rates.items():
    src=Image.open(Path('docs/flow')/(name+'.webp')).convert('RGB')
    assert src.size==(1600,900)
    size=320 if name in ("tower","heart","turret") else 160
    sheet=Image.new('RGBA',(4*(size+4),2*(size+4)))
    frames={}
    for n in range(8):
        x,y=n%4*400,n//4*450
        im=key(src.crop((x,y,x+400,y+450)),Namespace(mode='chroma',key_green=155))
        if name=='ranged' and n==3:
            a=im.getchannel('A')
            for j in range(12):
                a.paste(a.crop((0,j,400,j+1)).point(lambda v:v*j/12),(0,j))
            im.putalpha(a)
        tile=Image.new('RGBA',(460,460))
        tile.paste(im,(30,5))
        tile=tile.resize((size,size),Image.Resampling.LANCZOS)
        dx,dy=n%4*(size+4)+2,n//4*(size+4)+2
        sheet.paste(tile,(dx,dy))
        frames[f'walk_{n}']=dict(frame=dict(x=dx,y=dy,w=size,h=size),rotated=False,trimmed=False,sourceSize=dict(w=size,h=size),spriteSourceSize=dict(x=0,y=0,w=size,h=size),anchor=dict(x=.5,y=.5))
    dest=root/name
    dest.mkdir(exist_ok=True)
    sheet.save(dest/'sheet.png',optimize=True)
    atlas=dict(frames=frames,animations={'default':list(frames)},meta=dict(image='sheet.png',format='RGBA8888',size=dict(w=sheet.width,h=sheet.height),scale='1',fps=fps))
    (dest/'atlas.json').write_text(json.dumps(atlas,indent=2))
