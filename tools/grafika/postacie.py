# Wycina tło z postaci i zapisuje webp: python3 postacie.py <katalog_png> <katalog_webp> [id...]
import sys, os
from PIL import Image
from rembg import remove, new_session
src, dst = sys.argv[1], sys.argv[2]
ids = sys.argv[3:] or [f[:-4] for f in sorted(os.listdir(src)) if f.endswith('.png')]
s = new_session('isnet-general-use')
for i in ids:
    out_p = os.path.join(dst, i + '.webp')
    if os.path.exists(out_p) and not sys.argv[3:]: continue
    out = remove(Image.open(os.path.join(src, i + '.png')), session=s)
    bbox = out.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    out = out.crop(bbox); out.thumbnail((640, 760)); out.save(out_p, 'WEBP', quality=84, method=6)
    print(out_p, flush=True)
