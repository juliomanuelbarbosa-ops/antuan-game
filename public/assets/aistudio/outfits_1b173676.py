import sys
from PIL import Image
from rembg import remove, new_session
s=new_session('isnet-general-use')
for src,name in [(sys.argv[1],'granjero'),(sys.argv[2],'gala')]:
    im=remove(Image.open(src).convert('RGB'),session=s)
    im=im.crop(im.getchannel('A').point(lambda a:255 if a>40 else 0).getbbox())
    im=im.transpose(Image.FLIP_LEFT_RIGHT)   # sprites face right
    h=260; im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS)
    im.save(f'art/{name}.png',optimize=True); print(name,im.size)
Image.open(sys.argv[3]).convert('RGB').resize((1600,900),Image.LANCZOS).save('art/portada.jpg',quality=82,optimize=True)
