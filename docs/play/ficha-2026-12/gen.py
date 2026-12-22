"""Capturas de la ficha de Google Play (dic. 2026): 8 tarjetas de 1080x1920 en parejas con la escena continua.
Uso: python3 gen.py es|en|all [--borrador]   (bg/ = fotos, cap/ = capturas reales de StradaOS)"""
import sys, os, cv2, numpy as np
from playwright.sync_api import sync_playwright
W,H=1080,1920
HERE=os.path.dirname(os.path.abspath(__file__))
def find(p):
    for e in ("png","jpg","jpeg","webp"):
        if os.path.exists(f"{HERE}/{p}.{e}"): return f"{HERE}/{p}.{e}"
def pano(name,target_w,cx,cy):
    """Escala la foto para que la pantalla verde mida target_w y quede centrada en (cx,cy) de la tarjeta izquierda."""
    f=find("bg/"+name) or find("bg/"+name+"-mini"); im=cv2.imread(f)
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); m=cv2.inRange(hsv,(50,170,120),(70,255,255))
    n,_,st,_=cv2.connectedComponentsWithStats(m); k=1+int(np.argmax(st[1:,4])); x,y,w,h=st[k][:4]
    s=max(target_w/w, H/im.shape[0], 2*W/im.shape[1])
    ox=(x+w/2)*s-cx; oy=(y+h/2)*s-cy
    ox=min(max(ox,0),im.shape[1]*s-2*W); oy=min(max(oy,0),im.shape[0]*s-H)
    M=np.float32([[s,0,-ox],[0,s,-oy]])
    # el verde se tapa con negro para que no asome por los bordes ni manche
    g=cv2.dilate(m,np.ones((max(3,im.shape[1]//250),)*2)); im[g>0]=(8,8,8)
    out=cv2.warpAffine(im,M,(2*W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    p=f"{HERE}/bg/_{name}.jpg"; cv2.imwrite(p,out,[cv2.IMWRITE_JPEG_QUALITY,95])
    r=(x*s-ox,y*s-oy,w*s,h*s); print(name,os.path.basename(f),"escala %.2f"%s,"pantalla",[round(v) for v in r]); return r
FF="".join(f"@font-face{{font-family:R;font-weight:{w};src:url(fonts/roboto-latin-{w}-normal.woff2)}}" for w in (400,500,700,900))
CSS=FF+"""*{margin:0;padding:0;box-sizing:border-box}body{width:2160px;height:1920px;font-family:R;position:relative;overflow:hidden;background:#000}
.bg{position:absolute;inset:0}.sh{position:absolute;inset:0}
h1{position:absolute;font-weight:900;font-size:104px;line-height:1.02;letter-spacing:-2.6px;width:950px;text-wrap:balance}
.d{position:absolute;background:#050506;box-shadow:0 0 0 2px #2b2d31,0 0 0 3px #0006,0 50px 90px rgba(0,0,0,.55),0 14px 30px rgba(0,0,0,.4)}
.d.in{box-shadow:0 0 0 2px #26282c,0 24px 50px rgba(0,0,0,.45)}
.d img{display:block;width:100%;height:100%;object-fit:fill}
"""
def dev(img,x,y,w,ratio=None,b=13,r=26,cls="",h=None):
    f=find("cap/"+img); im=cv2.imread(f); ih,iw=im.shape[:2]
    h=h or w*ih/iw
    assert abs((w/h)/(iw/ih)-1)<.02,(img,w,h,iw,ih)
    return f'<div class="d {cls}" style="left:{x-b:.1f}px;top:{y-b:.1f}px;width:{w+2*b:.1f}px;height:{h+2*b:.1f}px;padding:{b}px;border-radius:{r}px"><img style="border-radius:{max(4,r-b)}px" src="{f}"></div>'
def h1(t,card,top,color,size=104): return f'<h1 style="left:{75+card*W}px;top:{top}px;color:{color};font-size:{size}px">{t}</h1>'
if __name__=="__main__":
    import pares
    langs=["es","en"] if sys.argv[1]=="all" else [sys.argv[1]]
    os.makedirs("out",exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={"width":2160,"height":1920})
        for L in langs:
            for k,html in enumerate(pares.build(L)):
                open("_p.html","w",encoding="utf8").write(f"<meta charset=utf8><style>{CSS}</style>{html}")
                pg.goto(f"file://{HERE}/_p.html"); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(200)
                # ningún dispositivo ni titular puede salirse de su tarjeta
                bad=pg.evaluate("""()=>[...document.querySelectorAll('.d,h1')].filter(e=>{const r=e.getBoundingClientRect();return r.left<20||r.right>2140||r.top<20||r.bottom>1900||(r.left<1060!==r.right<=1060)||(r.left<1100&&r.right>1060)}).map(e=>e.className+' '+(e.innerText||'')+JSON.stringify(e.getBoundingClientRect()))""")
                if bad: print("SE SALE",L,k,bad)
                pg.screenshot(path="_p.png"); im=cv2.imread("_p.png")
                for c in (0,1):
                    cv2.imwrite(f"out/{L}-{2*k+c+1}.jpg",im[:,c*W:(c+1)*W],[cv2.IMWRITE_JPEG_QUALITY,93])
            fp=b.new_page(viewport={"width":1024,"height":500},device_scale_factor=2)
            open("_p.html","w",encoding="utf8").write(f"<meta charset=utf8><style>{CSS}</style>{pares.feature(L)}")
            fp.goto(f"file://{HERE}/_p.html"); fp.wait_for_timeout(300); fp.screenshot(path="_f.png"); fp.close()
            cv2.imwrite(f"out/feature-{L}.png",cv2.resize(cv2.imread("_f.png"),(1024,500),interpolation=cv2.INTER_AREA))
        b.close()
