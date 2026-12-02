# usage: python scripts/contact_sheet.py <glob> <out.jpg>  -> 8-wide sheet of 270x480 tiles labelled with the file name
import glob, os, sys
from PIL import Image, ImageDraw
files = sorted(glob.glob(sys.argv[1]), key=lambda f: int(''.join(c for c in os.path.basename(f) if c.isdigit()) or 0))
W, H = 270, 480
im = Image.new('RGB', (W * 8, H * ((len(files) + 7) // 8)), 'black')
for i, f in enumerate(files):
    im.paste(Image.open(f).resize((W, H)), ((i % 8) * W, (i // 8) * H))
    ImageDraw.Draw(im).text(((i % 8) * W + 5, (i // 8) * H + 5), os.path.basename(f), fill='yellow')
im.save(sys.argv[2], quality=88)
