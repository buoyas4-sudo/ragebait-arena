import sys; sys.path.insert(0, sys.argv[1]+'/cover')
from compose import *
W,H=1260,1000
c=background(W,H,0.72)
c.alpha_composite(radial(W,H,630,300,620,(255,150,60),120))
c.alpha_composite(rays(W,H,630,300,n=32,alpha=55))
# mid row
for p in [dict(f='kalimiro',i=4,h=330,cx=150,gy=640,dark=0.2,gs=0.7),
          dict(f='jokafi',i=1,h=330,cx=1120,gy=650,flip=True,dark=0.2,gs=0.7)]:
    place(c,p)
c.alpha_composite(vignette(W,H,0.8,0.55))
shadow(c,250,985,330); shadow(c,1010,985,330); shadow(c,630,995,300)
for p in [dict(f='abdo',i=0,h=470,gs=1.1,cx=250,gy=985),
          dict(f='buoya',i=1,h=470,cx=1010,gy=985,flip=True),
          dict(f='ramo',sheet='sheet_combo',i=0,h=500,cx=630,gy=995)]:
    place(c,p)
logo(c,720,630,10)
c.convert('RGB').save(sys.argv[1]+'/cover/A.png')
c.convert('RGB').resize((315,250),Image.LANCZOS).save(sys.argv[1]+'/cover/A_thumb.png')
