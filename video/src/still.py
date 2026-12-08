"""Render preview stills: python src/still.py 0.3 1.2 2.2 -> out/still_<t>.png (and a contact sheet)."""
import sys; sys.path.insert(0, 'src')
from render import compose
from scenes import scene_for
from PIL import Image
ts = [float(a) for a in sys.argv[1:]]
ims = []
for t in ts:
    im = compose(scene_for(t)); im.save(f'out/still_{t:05.2f}.png'); ims.append(im.resize((960, 540), Image.NEAREST))
cols = 2; rows = (len(ims) + 1) // 2
sheet = Image.new('RGB', (960 * cols, 540 * rows))
for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * 960, (i // cols) * 540))
sheet.save('out/contact.png'); print('ok', len(ims))
