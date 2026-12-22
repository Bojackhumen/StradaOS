import sys
from PIL import Image
for L in sys.argv[1:]:
    S=Image.new("RGB",(4*620+36,2*1102+12),"#1b1b1b")
    for i in range(8): S.paste(Image.open(f"out/{L}-{i+1}.jpg").resize((620,1102),Image.LANCZOS),((i%4)*632,(i//4)*1114))
    S.save(f"hoja-{L}.jpg",quality=90)
