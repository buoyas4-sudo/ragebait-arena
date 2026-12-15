import sys; sys.path.insert(0, sys.argv[1]+'/cover')
from compose import *
W,H=1260,1000
c=background(W,H,0.68)
c.alpha_composite(radial(W,H,630,280,640,(255,150,60),130))
c.alpha_composite(rays(W,H,630,280,n=32,alpha=55))
back=[dict(f='kalimiro',i=4,h=300,cx=115,gy=470),
      dict(f='razzor',i=3,h=280,cx=290,gy=690),
      dict(f='zoubir',i=4,h=280,cx=95,gy=700),
      dict(f='hsina',i=4,h=280,cx=985,gy=690,flip=True),
      dict(f='bishop',i=4,h=280,cx=1180,gy=690,flip=True),
      dict(f='jokafi',i=1,h=290,cx=1150,gy=470,flip=True)]
for p in back: p.update(dark=0.22,gs=0.6); place(c,p)
mid=[dict(f='rikky',i=2,h=320,cx=330,gy=830),
     dict(f='rouge',i=5,h=320,cx=95,gy=870),
     dict(f='masteri',i=4,h=320,cx=930,gy=830,flip=True),
     dict(f='mayyoue',sheet='sheet_combo',i=1,h=330,cx=1175,gy=870,flip=True)]
for p in mid: p.update(dark=0.1,gs=0.7); place(c,p)
c.alpha_composite(vignette(W,H,0.7,0.5))
for x,w in [(215,300),(1045,300),(420,230),(640,260)]: shadow(c,x,995,w)
front=[dict(f='abdo',i=0,h=390,cx=215,gy=1000),
       dict(f='buoya',i=1,h=400,cx=1045,gy=1000,flip=True),
       dict(f='eshiro',i=5,h=430,cx=420,gy=1000),
       dict(f='ramo',sheet='sheet_combo',i=0,h=470,cx=640,gy=1000)]
for p in front: place(c,p)
logo(c,660,630,8)
c.convert('RGB').save(sys.argv[1]+'/cover/B.png')
