import sys, math, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops, ImageFont
R='E:/Ragebait Arena gpt/'
ACC={'ramo':'#3fbf5a','abdo':'#ff8a2a','zoubir':'#e8384f','rikky':'#4aa8ff','kalimiro':'#ffc21a','rouge':'#e8508f','masteri':'#9b7bff','bishop':'#8bc34a','eshiro':'#ffb020','razzor':'#c9c4d4','jokafi':'#7fd8ff','hsina':'#b6ff5a','buoya':'#9dff3a','mayyoue':'#a64dff'}
def hexc(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def _label(m):
    H,W=m.shape; lab=np.zeros((H,W),np.int32); n=0; sizes=[]; boxes=[]
    for y in range(H):
        for x in range(W):
            if m[y,x] and not lab[y,x]:
                n+=1; st=[(y,x)]; lab[y,x]=n; cnt=0; x0=x1=x; y0=y1=y
                while st:
                    cy,cx=st.pop(); cnt+=1; x0=min(x0,cx); x1=max(x1,cx); y0=min(y0,cy); y1=max(y1,cy)
                    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                        ny,nx=cy+dy,cx+dx
                        if 0<=ny<H and 0<=nx<W and m[ny,nx] and not lab[ny,nx]: lab[ny,nx]=n; st.append((ny,nx))
                sizes.append(cnt); boxes.append((x0,y0,x1,y1))
    return lab,sizes,boxes
def frame(f, sheet, i, n=6, keep=0.06):
    im=Image.open(f'{R}assets/fighters/{f}/{sheet}.png').convert('RGBA')
    W=im.width; x0,x1=round(i*W/n),round((i+1)*W/n); pad=60; x0p,x1p=max(0,x0-pad),min(W,x1+pad)
    c=np.array(im.crop((x0p,0,x1p,im.height))); a=c[...,3].copy(); a[a<28]=0
    k=3; Hs,Ws=a.shape[0]//k,a.shape[1]//k
    m=(a[:Hs*k,:Ws*k]>40).reshape(Hs,k,Ws,k).max(axis=(1,3))
    lab,sizes,boxes=_label(m)
    cl,cr=(x0-x0p)/k,(x1-x0p)/k
    def inside(b): cx=(b[0]+b[2])/2; return cl<=cx<=cr
    cand=[j for j in range(len(sizes)) if inside(boxes[j])]
    big=max(sizes[j] for j in cand)
    keepset=[j+1 for j in cand if sizes[j]>=keep*big]
    km=np.isin(lab,keepset).astype(np.uint8)*255
    kmI=Image.fromarray(km).resize((Ws*k,Hs*k),Image.NEAREST).filter(ImageFilter.MaxFilter(7))
    full=np.zeros_like(a); full[:Hs*k,:Ws*k]=np.array(kmI)
    c[...,3]=(a.astype(int)*full//255).astype(np.uint8)
    out=Image.fromarray(c); bb=out.getchannel('A').point(lambda v:255 if v>30 else 0).getbbox()
    return out.crop(bb)
def glow(sprite, col, rad=18, grow=9, strength=0.85):
    a=sprite.getchannel('A')
    pad=rad*3; big=Image.new('L',(sprite.width+2*pad,sprite.height+2*pad),0); big.paste(a,(pad,pad))
    g=big.filter(ImageFilter.MaxFilter(grow|1)).filter(ImageFilter.GaussianBlur(rad))
    g=g.point(lambda v:int(min(255,v*strength*1.4)))
    out=Image.new('RGBA',big.size,hexc(col)+(0,)); out.putalpha(g); return out,pad
def place(canvas, p):
    s=frame(p['f'], p.get('sheet','sheet_special'), p['i'])
    if p.get('flip'): s=s.transpose(Image.FLIP_LEFT_RIGHT)
    k=p['h']/s.height; s=s.resize((round(s.width*k),round(s.height*k)),Image.LANCZOS)
    if p.get('dark'):
        rgb=ImageEnhance.Brightness(s.convert('RGB')).enhance(1-p['dark']); rgb.putalpha(s.getchannel('A')); s=rgb
    x=round(p['cx']-s.width/2); y=round(p['gy']-s.height)
    if p.get('glow',True):
        g,pad=glow(s, p.get('col',ACC[p['f']]), rad=p.get('grad',16), strength=p.get('gs',0.9))
        canvas.alpha_composite(g,(x-pad,y-pad)) if x-pad>=0 and y-pad>=0 else paste_any(canvas,g,x-pad,y-pad)
    paste_any(canvas,s,x,y)
def paste_any(canvas,im,x,y):
    layer=Image.new('RGBA',canvas.size,(0,0,0,0)); layer.paste(im,(x,y),im); canvas.alpha_composite(layer)
def background(W,H,bright=0.85):
    bg=Image.open(R+'assets/ui/title_bg.jpg').convert('RGB')
    k=H/bg.height; bg=bg.resize((round(bg.width*k),H),Image.LANCZOS)
    x=(bg.width-W)//2; bg=bg.crop((x,0,x+W,H))
    bg=ImageEnhance.Brightness(bg).enhance(bright); bg=ImageEnhance.Color(bg).enhance(1.15)
    return bg.convert('RGBA')
def rays(W,H,cx,cy,n=28,col=(255,200,90),alpha=46,blur=6):
    L=Image.new('L',(W,H),0); d=ImageDraw.Draw(L); r=max(W,H)*1.5
    for i in range(n):
        if i%2: continue
        a0=2*math.pi*i/n; a1=2*math.pi*(i+1)/n
        d.polygon([(cx,cy),(cx+r*math.cos(a0),cy+r*math.sin(a0)),(cx+r*math.cos(a1),cy+r*math.sin(a1))],fill=alpha)
    # fade with distance
    yy,xx=np.mgrid[0:H,0:W]; dist=np.sqrt((xx-cx)**2+(yy-cy)**2); fade=np.clip(1-dist/(max(W,H)*0.8),0,1)
    arr=(np.array(L)*fade).astype(np.uint8); L=Image.fromarray(arr).filter(ImageFilter.GaussianBlur(blur))
    o=Image.new('RGBA',(W,H),col+(0,)); o.putalpha(L); return o
def vignette(W,H,strength=0.75,bottom=0.6):
    yy,xx=np.mgrid[0:H,0:W]; nx=(xx-W/2)/(W/2); ny=(yy-H/2)/(H/2)
    v=np.clip((nx**2+ny**2)**0.5-0.55,0,1)*strength
    b=np.clip((yy/H-0.72)/0.28,0,1)**1.4*bottom
    a=np.clip(v+b,0,1)*255
    o=Image.new('RGBA',(W,H),(14,4,18,0)); o.putalpha(Image.fromarray(a.astype(np.uint8))); return o
def radial(W,H,cx,cy,r,col,alpha):
    yy,xx=np.mgrid[0:H,0:W]; d=np.sqrt((xx-cx)**2+(yy-cy)**2)/r; a=np.clip(1-d,0,1)**2*alpha
    o=Image.new('RGBA',(W,H),col+(0,)); o.putalpha(Image.fromarray(a.astype(np.uint8))); return o
def logo(canvas,w,cx,top,shadow=True):
    lg=Image.open(R+'assets/ui/logo.png').convert('RGBA'); k=w/lg.width; lg=lg.resize((w,round(lg.height*k)),Image.LANCZOS)
    x=round(cx-w/2)
    if shadow:
        a=lg.getchannel('A'); pad=60; big=Image.new('L',(lg.width+2*pad,lg.height+2*pad),0); big.paste(a,(pad,pad))
        sh=big.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(22)).point(lambda v:int(v*0.85))
        so=Image.new('RGBA',big.size,(10,0,14,0)); so.putalpha(sh); paste_any(canvas,so,x-pad,top-pad+10)
    paste_any(canvas,lg,x,top); return lg.height
def fx(canvas,name,w,cx,cy,flip=False,alpha=1.0,rot=0):
    im=Image.open(f'{R}assets/fx/{name}.png').convert('RGBA'); k=w/im.width; im=im.resize((w,round(im.height*k)),Image.LANCZOS)
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    if alpha<1: im.putalpha(im.getchannel('A').point(lambda v:int(v*alpha)))
    paste_any(canvas,im,round(cx-im.width/2),round(cy-im.height/2))
def ribbon(canvas,text,cy,w=700,size=54,font='C:/Windows/Fonts/impact.ttf'):
    W=canvas.width; f=ImageFont.truetype(font,size); d0=ImageDraw.Draw(canvas)
    tw=d0.textlength(text,font=f); w=int(max(w,tw+120)); h=int(size*1.55)
    L=Image.new('RGBA',(w+40,h+40),(0,0,0,0)); d=ImageDraw.Draw(L)
    sk=22; poly=[(20+sk,20),(20+w,20),(20+w-sk,20+h),(20,20+h)]
    sh=Image.new('RGBA',L.size,(0,0,0,0)); ImageDraw.Draw(sh).polygon([(x+6,y+8) for x,y in poly],fill=(10,0,14,200)); L.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    d.polygon(poly,fill=(244,181,46,255)); d.line(poly+[poly[0]],fill=(40,10,30,255),width=6)
    inner=[(20+sk+8,28),(20+w-8,28),(20+w-sk-6,20+h-8),(28,20+h-8)]; d.line(inner+[inner[0]],fill=(255,236,170,255),width=2)
    tx=20+(w-tw)/2; ty=20+(h-size*1.18)/2
    d.text((tx+3,ty+4),text,font=f,fill=(90,20,40,255)); d.text((tx,ty),text,font=f,fill=(42,10,46,255))
    paste_any(canvas,L,round(W/2-L.width/2),round(cy-L.height/2))
def shadow(canvas,cx,gy,w,alpha=150):
    L=Image.new('RGBA',canvas.size,(0,0,0,0)); d=ImageDraw.Draw(L); h=max(10,w*0.16)
    d.ellipse([cx-w/2,gy-h/2,cx+w/2,gy+h/2],fill=(8,0,10,alpha)); canvas.alpha_composite(L.filter(ImageFilter.GaussianBlur(10)))
