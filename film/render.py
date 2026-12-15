import cv2 as c,numpy as np,math,sys,glob,subprocess
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
from math import sin,cos,pi,exp
c.setNumThreads(2)
W,H=1920,1080
Y=(12,182,255);B=(0,0,0);F=(250,250,250)
colors=[33,56,80,92,45]
def clamp(x):return min(1,max(0,x))
def ease(x):
 x=clamp(x);return x*x*(3-2*x)
def out(x):return 1-(1-clamp(x))**4
def smooth(x):return (1-cos(pi*clamp(x)))/2
def blank(col=B):
 a=np.zeros((H,W,3),np.uint8)
 if col!=B:a[:]=col
 return a
@lru_cache(None)
def pic(i):
 if i==1:return c.imread(glob.glob('assets/177*.jpg')[0])[2180:3980]
 if i==2:return c.imread(glob.glob('assets/151*.jpg')[0])
 return c.imread('assets/%d.jpg'%i)
@lru_cache(None)
def cut(i):return c.imread('assets/%d.png'%i,-1)
logo=c.imread('assets/logo.png',-1)
def crop(i,w=W,h=H,z=1,x=.5,y=.5):
 a=pic(i);ah,aw=a.shape[:2];k=max(w/aw,h/ah)*z
 l=max(0,min(aw-round(w/k),round(aw*x-w/k/2)));u=max(0,min(ah-round(h/k),round(ah*y-h/k/2)))
 return c.resize(a[u:u+round(h/k),l:l+round(w/k)],(w,h))
def paste(a,b,x=960,y=540,w=None,h=None):
 if h!=None and w==None:w=round(b.shape[1]*h/len(b))
 if w==None:w=b.shape[1]
 if h==None:h=round(len(b)*w/b.shape[1])
 w,h=round(w),round(h)
 l=round(x-w/2);u=round(y-h/2);L=max(l,0);U=max(u,0);R=min(l+w,W);D=min(u+h,H)
 if L>=R or D<=U:return
 if (w,h)!=(b.shape[1],len(b)):b=c.resize(b,(w,h))
 b=b[U-u:D-u,L-l:R-l];v=a[U:D,L:R]
 if b.shape[2]==3:v[:]=b
 else:
  m=c.cvtColor(b[:,:,3],c.COLOR_GRAY2BGR)
  v[:]=c.add(c.multiply(v,255-m,scale=1/255),c.multiply(b[:,:,:3],m,scale=1/255))
def dot(a,x,y,r,col=Y):
 if r>.2:c.circle(a,(round(x*16),round(y*16)),round(r*16),col,-1,c.LINE_AA,4)
@lru_cache(None)
def letters(s,size,col):
 f=ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',size,index=1)
 im=Image.new('L',(int(f.getlength(s))+80,size*2));ImageDraw.Draw(im).text((35,size),s,255,font=f,anchor='ls')
 m=np.asarray(im.crop(im.getbbox()));a=np.empty((*m.shape,4),np.uint8);a[:,:,:3]=col;a[:,:,3]=m;return a
def title(a,s,size,u=1,col=F,z=1,x=960,y=540,period=True):
 b=letters(s,size,col);w=b.shape[1]*z;h=len(b)*z;r=size*.092*z
 x-=r*1.45*period
 if u<.42:
  f=ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',size,index=1)
  edges=[0]+[round(w*(f.getlength(s[:k])+f.getlength(s)-f.getlength(s[k:]))/(2*f.getlength(s))) for k in range(1,len(s))]+[round(w)]
  full=c.resize(b,(round(w),round(h)))
  for k in range(len(s)):
   q=out((u-.19*k/len(s))/.23)
   l,rr=edges[k:k+2]
   if q>0:
    strip=full[:,l:rr].copy()
    strip[:,:,3]=(strip[:,:,3]*q).astype('uint8')
    paste(a,strip,x-w/2+(l+rr)/2,y+size*.24*(1-q))
 else:paste(a,b,x,y,w)
 p=(x+w/2+1.8*r,y+h/2-r-(.175*size*z if "p" in s else 0),r)
 if period:dot(a,*p[:2],r*out((u-.22)/.2))
 return p
rng=np.random.default_rng(34)
particles=rng.random((1600,4))
def storm(a,u,rain=False,n=1400):
 for x,y,r,s in particles[:n]:
  X=(x*2200-u*(460+950*s))%2200-110;yy=(y*1240+u*(1550+1750*s if rain else 230+500*s))%1240-80
  v=int(85+165*r)
  if rain:c.line(a,(int(X),int(yy)),(int(X-12*s),int(yy+30*s)),(v,v,v),1,c.LINE_AA)
  else:dot(a,X,yy,.6+4*r**5,(v,v,v))
def trio(u,ids):
 a=blank()
 for k,i in enumerate(ids):
  v=out((u-.075*k)/.42);w=628
  paste(a,crop(i,w,1040,1.03+.12*u,.50,.38),316+644*k,540+(1-v)*1150*(-1)**k)
 return a
def frame(t):
 a=blank()
 if t<1.4:
  b=letters("Beta AR",359,F).copy();q=out(t/.58);b[:,:,:3]=crop([1,72,50,2,74,73][int(t*9)%6],b.shape[1],len(b),1.05+.3*t,.5,.38)
  b[:,:,3][:,round(b.shape[1]*q):]=0
  b[:,:,:3]=c.convertScaleAbs(b[:,:,:3],alpha=1.14,beta=24);b[:,:,:3]=c.addWeighted(b[:,:,:3],1-ease((t-.65)/.28),np.full_like(b[:,:,:3],255),ease((t-.65)/.28),0)
  paste(a,b,w=b.shape[1]*(.88+.12*q+.5*ease((t-1.15)/.35)))
 elif t<2.95:
  u=t-1.4;k=.32+.04*u+.65*ease((u-.56)/.81)+.26*ease((u-1.31)/.45)
  ids=[2,50,78,25,61,71,27,74,1,38,52,73,72,29,2,76,40,1,26,70,28,75,52,61,78]
  for j,i in enumerate(ids):
   x=j%5-2;y=j//5-2;w=round(W*k);h=round(H*k)
   X=960+x*(w+15);Z=540+y*(h+15)
   if abs(X-960)<960+w/2 and abs(Z-540)<540+h/2:paste(a,crop(i,w,h,1.04,.5,.29+.055*u),X,Z)
  if u<.88:
   a=c.warpAffine(a,c.getRotationMatrix2D((960,540),-6*(1-ease(u/.85)),1),(W,H))
 elif t<4.38:
  u=t-2.95;p=title(a,'One drop',225,u);q=ease((u-.88)/.47)
  if q:
   a=c.convertScaleAbs(a,alpha=1-ease((u-.88)/.19))
   dot(a,p[0]+(960-p[0])*out((u-.88)/.45),p[1]+(540-p[1])*q-265*sin(pi*q),p[2]+18*q)
 elif t<6.55:
  u=t-4.38
  for j in range(17):
   r=(u-j*.042)*1050
   if r>0:
    phi=np.arange(0,6.30,.006);d=r*(1+.083*np.sin(5*phi+u)+.037*np.sin(9*phi-u)+.024*np.cos(14*phi))*ease(r/420)+r*(1-ease(r/420))
    pts=np.stack([960+d*np.cos(phi)*1.25,540+d*np.sin(phi)],1).astype('int32')
    v=1-ease((u-.72)/.54);c.polylines(a,[pts],True,tuple(int(x*v) for x in Y),4 if j%5==0 else 1,c.LINE_AA)
  dot(a,960,540,38*(1-out(u/.3)))
  for j in [0,4,1,3,2]:
   d=j-2;q=out((u-.18-.10*abs(d))/.6);f=ease((u-1.25)/.61)
   paste(a,cut(colors[j]),960+d*(374*q+850*f),540,h=(395+95*(2-abs(d)))*q+(370*f if d==0 else 0))
  if u>1.9:dot(a,960,540,1150*ease((u-1.9)/.27),F)
 elif t<7.85:
  u=t-6.55;a=blank(F);q=out(u/.36)
  paste(a,cut(80),h=840*q+40*u)
  title(a,'Zip',176,u,B,x=325,period=False);title(a,'up',176,u,B,x=1570)
  v=ease((u-.81)/.49)
  if v:
   b=crop(72,z=1.09,y=.34);y=round(1140-1240*v)
   for r in range(max(0,y),1080):
    d=min(960,int((r-y)*(.62+16*v**6)));a[r,960-d:960+d]=b[r,960-d:960+d]
   dot(a,960,y,24)
 elif t<9.55:
  u=t-7.85
  if u<.54:a=crop(72,z=1.09+.17*u,y=.34)
  else:a=trio(u-.54,[50,72,61])
 elif t<11.85:
  u=t-9.55;title(a,'Wind',308,u,z=1+.07*u)
  q=ease((u-.65)/.46)
  if q:a=c.warpAffine(a,np.float32([[1,0,-2050*q],[0,1,0]]),(W,H))
  for j in range(35):
   x=np.arange(-20,1950,5);y=540+(j-17)*23+np.sin(x*.007-6*u+j*.11)*13+np.tanh((j-17.1)*.3)*340*np.exp(-((x-960)/480)**2)
   pts=np.stack([x,y],1);pts=pts[(x<2600*(u-.58)-abs(j-17)*20)&(x>3000*(u-1.94))].astype('int32')
   if len(pts)>1:c.polylines(a,[pts],False,Y if j==17 else (171,154,121),3 if j==17 else 1,c.LINE_AA)
  paste(a,cut(92),960+1400*(1-out((u-.77)/.58)),540,h=770+60*u)
 elif t<14:
  u=t-11.85;storm(a,t,True,round(1450*ease(u/.8)))
  if u<.88:title(a,'Rain',308,u,z=1+.07*u)
  else:
   a=crop(50 if u<1.47 else 52,z=1.05+.23*(u-(.88 if u<1.47 else 1.47)),y=.28)
   storm(a,t,True,1050)
 elif t<15.55:
  u=t-14;storm(a,t,False,round(1500*ease(u/.9)));title(a,'Snow',308,u,z=1+.07*u)
  dot(a,960,540,1130*ease((u-1.04)/.51),F)
 elif t<18.75:
  u=t-15.55;a=pic(1).copy();q=ease((u-.36)/1.73)
  pts=np.array([[100,1800],[525,1560],[486,1500],[1150,1330],[1060,1260],[1440,1090],[1310,1020],[1510,900],[1460,886],[1565,799],[1540,785],[1587,727]])
  l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
  p=tuple(int(np.interp(q*l[-1],l,v)) for v in pts.T)
  c.polylines(a,[np.vstack([pts[l<q*l[-1]],p]).astype('int32')],False,Y,12,c.LINE_AA);dot(a,*p,25)
  k=.6+.44*u/3.2+1.23*ease((u-2.34)/.9)
  a=c.warpAffine(a,np.float32([[k,0,960-k*1600],[0,k,540-k*(900-173*ease(u/2.8))]]),(W,H))
  if u<.3:a=c.convertScaleAbs(a,alpha=out(u/.3),beta=255*(1-out(u/.3)))
  if u>2:
   r=(u-2)*225;c.circle(a,(round(960-13*k),round(540+k*(-173+173*ease(u/2.8)))),round(r),Y,3,c.LINE_AA)
 elif t<20.85:
  u=t-18.75
  if u<.77:title(a,'Up',350,u,y=540-740*ease((u-.55)/.23))
  else:
   i=[75,70,71,76,77,73][min(5,int((u-.77)*4.6))]
   a=crop(i,z=1.01+.06*u,y=.28 if i!=73 else .31)
 elif t<22.5:
  u=t-20.85;ids=[1,72,52,78,50,61,2,71,27,76,29,73,74,38,25,40]
  for d,j,ang in sorted((sin(j*pi/8+u*3),j,j*pi/8+u*3) for j in range(16)):
   k=1.77-1.11*out(u/.88)-.66*ease((u-1.08)/.57)
   w=round((530+235*d)*k)
   if w>2:paste(a,crop(ids[j],w,round(w*.76),y=.33),960+990*k*cos(ang),540+490*k*sin(ang+.65))
 elif t<23.76:
  u=t-22.5;title(a,'Again?',242,u,period=False)
  if u>.86:
   q=ease((u-.86)/.37);a=c.convertScaleAbs(a,alpha=1-q);dot(a,960,540,41*q)
 elif t<26.45:
  u=t-23.76
  if u<1.06:
   a=blank(F);paste(a,cut(colors[int(u*9)%5]),h=855+130*u)
   if u<.24:
    b=blank();dot(b,960,540,41+1100*ease(u/.24),F);a=c.bitwise_and(a,b)
  elif u<1.88:a=trio(u-1.06,[38,73,27])
  else:a=crop([1,78,74,72,2][min(4,int((u-1.88)*6.3))],z=1+.18*u,y=.32)
 elif t<27.7:
  u=t-26.45;title(a,'One shell',229,u)
 elif t<29:
  u=t-27.7;title(a,'Every forecast',194,u)
  if u>.97:a=c.convertScaleAbs(a,alpha=1-ease((u-.97)/.32))
 else:
  paste(a,logo,w=585+22*out((t-29)/.45))
  if t<29.18:a=c.convertScaleAbs(a,alpha=out((t-29)/.18))
 return a
if __name__=='__main__':
 if len(sys.argv)>1:
  ts=np.arange(.25,30.5,.5)
  c.imwrite('proof.jpg',np.vstack([np.hstack([c.resize(frame(t),(256,144),interpolation=c.INTER_AREA) for t in row]) for row in ts[:60].reshape(-1,5)]))
 else:
  proc=subprocess.Popen('ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s 1920x1080 -r 60 -i - -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart Beta-AR.mp4'.split(),stdin=subprocess.PIPE)
  for i in range(1830):
   if i%120==0:print(i,flush=True)
   proc.stdin.write(frame(i/60).tobytes())
  proc.stdin.close();sys.exit(proc.wait())
