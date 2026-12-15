import sys; sys.path.insert(0, sys.argv[1]+'/cover')
from compose import *
W,H=1260,1000
c=background(W,H,0.55)
# split tint: purple left, gold right, diagonal
yy,xx=np.mgrid[0:H,0:W]; side=(xx-W/2)+(yy-H/2)*0.35
for col,mask in [((150,60,255),side<0),((255,170,40),side>=0)]:
    a=(mask*95).astype(np.uint8); o=Image.new('RGBA',(W,H),col+(0,)); o.putalpha(Image.fromarray(a)); c.alpha_composite(o)
c.alpha_composite(rays(W,H,630,560,n=36,alpha=60,col=(255,230,160)))
c.alpha_composite(vignette(W,H,0.8,0.55))
# slash line
L=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(L)
x_at=lambda y: W/2-(y-H/2)*0.35
d.line([(x_at(0),0),(x_at(H),H)],fill=(255,240,200,255),width=10); c.alpha_composite(L.filter(ImageFilter.GaussianBlur(3))); c.alpha_composite(L.filter(ImageFilter.GaussianBlur(14)))
shadow(c,300,990,380); shadow(c,965,990,380)
place(c,dict(f='mayyoue',sheet='sheet_combo',i=1,h=590,cx=310,gy=1000,grad=26,gs=1.2))
place(c,dict(f='eshiro',i=5,h=610,cx=960,gy=1000,flip=True,grad=26,gs=1.2))
vs=Image.open(R+'assets/ui/vs.png').convert('RGBA'); vs=vs.resize((260,round(vs.height*260/vs.width)),Image.LANCZOS); paste_any(c,vs,630-130,560)
logo(c,620,630,6)
c.convert('RGB').save(sys.argv[1]+'/cover/C.png')
