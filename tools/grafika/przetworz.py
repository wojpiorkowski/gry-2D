# Użycie: python3 przetworz.py <rodzaj: okladka|tlo|postac> <wejście.png> <wyjście.webp>
import sys
from PIL import Image
kind, src, dst = sys.argv[1:4]
im = Image.open(src)
if kind == 'okladka':
    im = im.convert('RGB'); im.thumbnail((800, 800)); im.save(dst, 'WEBP', quality=80, method=6)
elif kind == 'tlo':
    im = im.convert('RGB'); im.thumbnail((1600, 1600)); im.save(dst, 'WEBP', quality=78, method=6)
elif kind == 'postac':
    from rembg import remove, new_session
    out = remove(im, session=new_session('isnet-general-use'))
    bbox = out.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    out = out.crop(bbox); out.thumbnail((640, 760)); out.save(dst, 'WEBP', quality=84, method=6)
print(dst)
