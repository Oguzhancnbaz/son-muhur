"""Build and check thematic Flow atlases. Run from project root with Pillow."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageEnhance
from argparse import Namespace
from video_to_spritesheet import key
source=Path("docs/themes")
ids=['neon_core','ancient_ink','ember','winter','grove','cosmos','brass','moon']
slots=['tower','turret','heart','projectile','storm','sun','moon','swarm','tank','ranged']+[f'boss{i}' for i in range(10)]
rates=[4,8,4,9,5,6,4,8,5,6,4,8,5,6,4,5,5,7,5,6]
def extract(path,row):
    im=Image.open(path).convert('RGB')
    w,h=im.width//4,im.height//4
    tiles=[]
    for i in range(4):
        frame=key(im.crop((i*w,row*h,(i+1)*w,(row+1)*h)),Namespace(mode='chroma',key_green=138))
        mask=frame.getchannel('A').point(lambda a:255 if a>150 else 0)
        box=mask.getbbox()
        if not box or mask.histogram()[255]<w*h*.018: raise ValueError((path,row,i,'missing'))
        x,y,r,b=box
        if min(x,y,w-r,h-b)<1 and max(sum(mask.crop((0,0,w,1)).tobytes()),sum(mask.crop((0,h-1,w,h)).tobytes()),sum(mask.crop((0,0,1,h)).tobytes()),sum(mask.crop((w-1,0,w,h)).tobytes()))>255*w*.05:
            print('edge',path.name,row,i)
        tiles.append(frame.crop((max(x-2,0),max(y-2,0),min(r+2,w),min(b+2,h))))
    return tiles
def pack(dest,slot,tiles,dim,fps,ink):
    dest.mkdir(exist_ok=True,parents=True)
    stride=dim+4
    sheet=Image.new('RGBA',(stride*4,stride))
    frames={}
    scale=dim*.91/max(max(t.size) for t in tiles)
    for n,t in enumerate(tiles):
        t=t.resize(tuple(round(z*scale) for z in t.size),Image.Resampling.LANCZOS)
        if ink:t=ImageEnhance.Brightness(t).enhance(.83)
        sheet.paste(t,(n*stride+(stride-t.width)//2,(stride-t.height)//2))
        frames[str(n)]=dict(frame=dict(x=n*stride+2,y=2,w=dim,h=dim),rotated=False,trimmed=False,sourceSize=dict(w=dim,h=dim),spriteSourceSize=dict(x=0,y=0,w=dim,h=dim),anchor=dict(x=.5,y=.5))
    sheet.save(dest/'sheet.png',optimize=True)
    atlas=dict(frames=frames,animations={'default':list(frames)},meta=dict(image='sheet.png',format='RGBA8888',size=dict(w=sheet.width,h=sheet.height),scale='1',fps=fps))
    (dest/'atlas.json').write_text(json.dumps(atlas,separators=(',',':')))
for ti,theme in enumerate(ids):
    root=Path('public/assets/themes')/theme
    manifest=root/'theme.json'
    d=json.loads(manifest.read_text('utf-8'))
    for i,slot in enumerate(slots):
        # Kule ve namlu artık tools/towers ile 3B üretilir; üzerine yazılmaz.
        if slot in ('tower','turret'): continue
        n=ti*5+i//4
        path=source/(str(n)+('.jpg' if i<4 else '.webp'))
        alt=[7,8,9,10,12,15,17,18]
        row=i%4
        if i in alt:
            j=alt.index(i)
            override=source/f'{56+ti*2+j//4}.webp'
            if override.exists() and not (ti==4 and j>=4 or ti in [0,2] and i==12 or ti==0 and i==9):path,row=override,j%4
        if not path.is_file():
            # Recovered unthemed Flow sets are emergency sources for missing art.
            backup=[55,51,52,48,49] if ti%2 else [50,51,52,53,54]
            path=source/f'{backup[i//4]}.webp'
            row=i%4
        tiles=extract(path,row)
        if (ti==3 and i==9) or (ti==2 and i==17):tiles=[t.transpose(Image.Transpose.ROTATE_180) for t in tiles]
        pack(root/slot,slot,tiles, [256,192,192,64][i] if i<4 else 112,rates[i],ti==1)
        d['assets'][slot]=slot+'/atlas.json'
    manifest.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n','utf-8')

for ti,theme in enumerate(ids+['obsidian_arcane']):
    root=Path('public/assets/themes')/theme
    manifest=root/'theme.json'
    d=json.loads(manifest.read_text('utf-8'))
    for row,slot in enumerate(['splitter','shielder','dasher','treasure']):
        tiles=extract(source/f'{72+ti}.webp',row)
        pack(root/slot,slot,tiles,112,[5,5,10,4][row],ti==1)
        d['assets'][slot]=slot+'/atlas.json'
    manifest.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n','utf-8')
