import numpy as np,cv2 as cv,json,struct,os
from pathlib import Path
from numpy import sin,cos,pi,exp
from scipy.interpolate import CubicSpline as CS
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.ndimage import gaussian_filter
from PIL import Image,ImageDraw,ImageFont
os.makedirs('models',exist_ok=True)
parts=[];patterns={};mats={}
def stack(*q):return np.stack(np.broadcast_arrays(*q),-1)
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-10)
def norm(x):return np.linalg.norm(x,axis=-1)
def g(x,w):return exp(-(x/w)**2)
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def grid(w,h):return np.meshgrid(np.linspace(0,1,w+1),np.linspace(0,1,h+1))
def loft(t,*pts):
 a=np.array(pts);return CS(a[:,0],a[:,1:],bc_type='natural')(t).transpose(2,0,1)
def faces(P):
 h,w=P.shape[:2];k=np.arange(w*h).reshape(h,w)[:-1,:-1].ravel()
 return np.stack([k,k+w,k+1,k+1,k+w,k+w+1],1).reshape(-1,3)
def flatten(P,F):
 # Least squares conformal coordinates with scale restored from edge lengths.
 q=P.reshape(-1,3);n=len(q);a,b,c=q[F].transpose(1,0,2)
 d=norm(b-a);e=((c-a)*unit(b-a)).sum(1);f=np.maximum(norm(np.cross(unit(b-a),c-a)),.002)
 k=np.stack([d-e-1j*f,e+1j*f,-d],1)/np.sqrt((d+.001)*f)[:,None]
 A=coo_matrix((k.ravel(),(np.repeat(np.arange(len(F)),3),F.ravel())),shape=(len(F),n)).tocsr()
 pins=[0,n-1];B=A[:,1:-1];rhs=-A[:,n-1].toarray().flatten()
 v=np.r_[0,spsolve((B.conj().T@B).tocsc(),B.conj().T@rhs),1]
 v*=np.sum(d)/np.sum(abs(v[F[:,1]]-v[F[:,0]]))
 v*=exp(-1j*np.angle(v[P.shape[1]-1]-v[0]))
 uv=stack(v.real,v.imag).reshape(*P.shape[:2],2)
 if uv[-1,:,1].mean()<uv[0,:,1].mean():uv[:,:,1]*=-1
 return uv
def submit(name,P,uv,mat,flip=False,loom=None):
 F=faces(P)
 if flip:F=F[:,::-1]
 parts.append([name,P.reshape(-1,3),F,uv.reshape(-1,2),mat,loom])
def panel(name,P,mat,flip=False):
 if name not in patterns:patterns[name]=flatten(P,faces(P))
 flat=patterns[name]
 uv=flat/[180,180]
 submit(name,P,uv,mat,flip,flat.reshape(-1,2)/1000)
def tube(name,line,r,mat='cord',n=8):
 p=np.array(line);T=unit(np.gradient(p,axis=0));ref=np.eye(3)[np.argmin(np.max(abs(T),axis=0))]
 U=unit(np.cross(T,ref));V=np.cross(T,U)
 a=np.linspace(0,2*pi,n+1);q=p[:,None]+np.broadcast_to(r,(len(p),))[:,None,None]*(cos(a)[None,:,None]*U[:,None]+sin(a)[None,:,None]*V[:,None])
 submit(name,q,stack(a[None,:]/pi,np.r_[0,np.cumsum(norm(np.diff(p,axis=0)))][:,None]/8),mat,True)
def seam(name,line,r=.68):tube(name,line,r,'binding',6)
def clothfold(x,y):
 # 100D GORE-TEX PRO ePE is stiffer than the hybrid Beta AR face; keep fewer, broader folds.
 return .86*((3.1*sin(x*.053+y*.015+.63*sin(y*.033))+2.7*sin(x*.092-y*.018)+.85*sin(x*.166+y*.059))*g(y-550,215)+2.6*g(y-625+.48*x,20)*g(x-165,42)-2.1*g(y-641+.48*x,13)*g(x-158,45)+5*g(y-413-.66*x,12)*g(x+134,51)+3.4*g(y-684-.21*x,11)*g(x+137,55))
# Four quadrants share their neckline, yoke and sleeve attachment nodes.
body={};neck={};arms={};fr={}
for side in [-1,1]:
 label='L' if side<0 else 'R'
 for back in [False,True]:
  sign=-1 if back else 1
  u,v=grid(48,40);a=u*pi/2
  neckY=211-28*sin(a)**2 if not back else 167+16*sin(a)**2
  # curved seam through the underarm
  edgeY=330+55*smooth((u-.42)/.5) if not back else 318+67*smooth((u-.58)/.42)
  y=neckY+(edgeY-neckY)*v
  x=side*((98+90*sin(v*pi/2)**.92)*sin(a))
  z=sign*((86+38*(v*(2-v)))*cos(a)+88*sin(v*pi)**.92*sin(a)**2.3)
  # Limit shoulder bulging by interpolating to the raglan edge
  z=sign*((86+38*(v*(2-v)))*cos(a*(1-.47*sin(v*pi)**.89)))+sign*2*sin(a*8+v*3)*sin(pi*v)*cos(a)
  z+=sign*2.5*sin(7*a+v*8)*sin(pi*v)*sin(a)
  upper=stack(x,y,z)
  neck[side,back]=upper[0]
  arms[side,back]=upper[:,-1]
  u,v=grid(48,82);a=u*pi/2
  # Alpha SV: slightly longer harness-covering hem with a deeper rear drop.
  hem=771+16*sin(a)**2+(36*cos(a)**2 if back else 0)
  y=edgeY[0]+(hem-edgeY[0])*v
  w=191-4*sin(pi*v)+2.1*sin(9*v)*sin(pi*v)
  x=side*w*sin(a)
  wrinkle=(clothfold(x,y)+1.8*sin(x*.11+.012*y)*g(y-449,105)+4.1*g(y-672-.54*x,14)*g(x+130,40)-2.6*g(y-683-.54*x,8)*g(x+130,40))*smooth(abs(x)/50)*smooth(v*10)
  wrinkle+=(2.25*sin(29*a+v*13)+1.04*sin(55*a+v*15))*g(v-1,.068)
  x+=side*sin(a)*wrinkle
  z=sign*(123-10*sin(pi*v)+wrinkle)*cos(a)
  y+=2.4*sin(9*a+side)*smooth(v)*sin(a)
  lower=stack(x,y,z);lower[0]=upper[-1]
  q=np.concatenate([upper,lower[1:]])
  body[side,back]=q
  # Exact continuity of the side edge with opposite panel
  if back:q[40:,-1]=body[side,False][40:,-1]
  if not back:fr[side]=q
  prefix=label+(' back ' if back else ' front ')
  flip=side*sign<0
  panel(prefix+'yoke',q[:41],'yoke',flip)
  panel(prefix+'shell',q[40:,-8::-1][:,::-1],'face',flip)
  panel(prefix+'flank',q[40:,-8:],'face',flip)
  seam(prefix+'chest seam',q[40]);seam(prefix+'flank seam',q[40:,-8],.46)
  b=np.linspace(0,1,6)[:,None,None]
  turn=q[-1:,:,:]*(1-b*np.array([.091,0,.14]))-b*np.array([0,13,0])
  panel(prefix+'hem turn',turn,'inside',not flip)
  seam(prefix+'hem cord',q[-1],1.1)
  # stand collar joins the yoke at the exact neckline
  u,t=grid(48,18);a=u*pi/2
  # Taller stand collar for the helmet-compatible StormHood.
  y0=(150-45*sin(a)**1.4) if not back else 84+21*sin(a)**2
  q0=stack(side*sin(a)*(97+2*cos(3*a)),y0,sign*cos(a)*(102 if not back else 93))
  q=q0[0][None]*(1-t[:,:,None])+neck[side,back][None]*t[:,:,None]
  q[:,:,2]+=sign*sin(pi*t)*cos(a)*(2.5*sin(a*8+t*5)-5)
  panel(prefix+'collar',q,'yoke',flip)
  if not back:fr[side]=np.concatenate([q[:-1],fr[side]])
  lining=q*np.array([.982,1,.975])
  panel(prefix+'collar inside',lining,'lining',not flip)
  if back:
   labelpatch=lining[5:17,:15].copy()
   labelpatch[:,:,2]+=1.3
   lu,lv=grid(14,11)
   submit(label+' neck printing',labelpatch,stack(.5+.5*side*lu,lv),'label',not flip)
  seam(prefix+'collar edge',q[0],1.)
# Sleeves attach along both open raglan curves. Shared boundaries, no intersecting arm tubes.
sleeves={}
for side in [-1,1]:
 label='L' if side<0 else 'R'
 for back in [False,True]:
  sign=-1 if back else 1
  u,t=grid(40,108);a=pi*u
  A=arms[side,back][None]
  # quadratic control points define the shoulder cap and hollow underarm
  c=cos(a);s=sin(a)
  k=np.minimum(1,t/.47)[:,:,None]
  B=stack(side*(210+31*c),249-35*c+114*(1-c)**2/4,sign*88*s)
  C=stack(side*(248+52*c),363-67*c,9+sign*75*s)
  D=stack(side*(255+65*c),475-14*c,35+sign*66*s)
  shoulder=A*(1-k)**3+3*B*k*(1-k)**2+3*C*k*k*(1-k)+D*k**3
  k=np.maximum(0,(t-.47)/.53)[:,:,None]
  E=D+(D-C)*.65
  F=stack(side*(277+48*c),614-13*c,80+sign*52*s)
  G=stack(side*(296+42*c),726-12*c-sign*17*s,142+sign*40*s)
  lower=D*(1-k)**3+3*E*k*(1-k)**2+3*F*k*k*(1-k)+G*k**3
  q=np.where((t<.47)[:,:,None],shoulder,lower)
  q[:,:,0]+=side*(11 if side>0 else 3)*smooth(t/.5)
  q[:,:,2]+=(67 if side<0 else -42)*smooth(t)
  fold=t-.445+.029*cos(3*a+.7)+.021*c+side*.02
  r=(3.3*g(fold,.031)-2.9*g(fold-.035,.019)+3.1*g(fold-.062,.022)-2.9*g(fold+.04,.019)+2.8*sin(7*a+10*t)+1.3*sin(12*a-8*t))*smooth(t*6)*(1-smooth((t-.89)/.11))
  q+=stack(side*c*r,0,sign*s*r)
  q[:,:,0]+=side*(17*side*g(t-.45,.19)-17*side*smooth((t-.56)/.41))
  q[:,:,1]+=side*15*smooth(t/.8)
  q[:,:,2]+=sign*(3*sin(5*a+4*t)+2.4*sin(9*a+13*t))*sin(pi*t)*s
  q[:,:,0]+=side*2.6*smooth(t*10)*g(t-.57,.18)*sin(49*t+3*a)
  q[:,:,2]+=sign*s*(4.2*g(fold-.093,.011)-3.6*g(fold-.113,.014)+2.1*g(t-.77+.05*c,.01))
  # Use a continuous tangent through the elbow dart
  for axis in range(3):
   p=q[:,:,axis]
   q[:,:,axis]=gaussian_filter(p,(1.46,.38),mode='nearest')
  q[0]=A[0]
  if back:q[:,[0,-1]]=sleeves[side,False][:,[0,-1]]
  sleeves[side,back]=q
  nm=label+(' rear ' if back else ' outer ')
  flip=side*sign>0
  panel(nm+'upper sleeve',q[:56,:29],'yoke',flip)
  panel(nm+'gusset',q[:56,28:],'face',flip)
  panel(nm+'forearm',q[55:103],'yoke',flip)
  panel(nm+'cuff',q[102:],'yoke',flip)
  seam(nm+'armhole',q[0],.63);seam(nm+'underarm',q[:56,28],.59)
  seam(nm+'elbow seam',q[55],.48);seam(nm+'edge',q[-1],1.22)
  b=np.linspace(0,1,10)[:,None,None]
  inside=q[-1:]*(1-b*.0)-b*(q[-1:]-q[-7:-6])*.88-b*stack(side*4*c[-1],0,sign*5*s[-1])[None]
  panel(nm+'cuff return',inside,'inside',not flip)
  tab=q[103:107,:32].copy();tab+=stack(side*2*c[103:107,:32],0,sign*2*s[103:107,:32])
  submit(nm+'cuff fastener',tab,stack(*grid(31,3)),'velcro',flip)
# Separate wraparound hood. Lower boundary follows the back neck into the front stand.
u,t=grid(128,58)
a=(u-.5)*pi*4/3
# Helmet-compatible StormHood: wider cavity, deeper rear and higher crown.
r,d,h,adv=loft(t,(0,101,88,173,0),(.18,121,118,154,-8),(.48,124,136,78,-8),(.78,114,134,4,-2),(1,91,97,-33,10))
x=r*sin(a);z=adv-d*cos(a)+57*smooth((abs(a)-1.23)/.88)*t
y=h+27*(abs(a)/(2*pi/3))**2*(1-t)+25*sin(a)**2*t
x+=sin(a)*sin(t*pi)*(4.1*sin(9*a+4*t)+4.8*sin(17*t+5*a))
z+=sin(t*pi)*cos(a)*(6*sin(8*a+6*t)+3.1*sin(14*t-2*a))
hood=stack(x,y,z)
root=np.concatenate([neck[-1,False][32:48],neck[-1,True][:0:-1],neck[1,True][:48],neck[1,False][48:31:-1]])
hood+=(root-hood[0])[None]*(1-smooth(t/.29))[:,:,None]
hood[:,:,2]+=17*g(t-.18,.17)*sin(pi*t)*smooth((abs(a)-1.62)/.38)
hood[:,:,1]+=8*g(t-.22,.14)*sin(pi*t)*sin(2.4*a)
hood[:,:,0]*=1-.046*smooth((abs(a)-1.4)/.64)*sin(t*pi)
hood[:,:,2]-=12*g(t-.84,.18)*g(a,.98)
# Crown runs rear to front, joining both cheeks and back. Trim the shape at the brow.
for lo,hi,name in [(0,40,'L hood cheek'),(40,88,'Hood rear'),(88,128,'R hood cheek')]:
 panel(name,hood[:,lo:hi+1],'yoke',False)
 seam(name+' binding',hood[:,lo],1.0)
for n,col in [('Left',3),('Right',-4)]:
 seam(n+' drawcord seam',hood[:,col],.68)
seam('R face binding',hood[:,-1],1.)
# Bridge with a Coons patch over the top. Crown side curves correspond to the cheek edges.
u,t=grid(48,40);U=u[:,:,None];T=t[:,:,None]
l=hood[-1,40::-1];r=hood[-1,88:]
cap=(1-U)*l[:,None]+U*r[:,None]
rear=hood[-1,40:89]
cap+=(rear-cap[0])[None]*(1-T)
cap[:,:,1]-=sin(pi*u)*smooth(t/.65)*29
cap[:,:,1]+=13*t**4*sin(pi*u)
cap[:,:,2]+=sin(pi*u)*smooth(t)*17
panel('Hood crown',cap,'yoke',False)
seam('Crown seam',hood[-1],.9)
u,t=grid(48,12)
brim=cap[-1][None]+stack((u-.5)*5*t,t*(10+8*sin(pi*u)),t*(7+44*sin(pi*u)))
panel('Peak',brim,'yoke',False)
seam('Brim binding',brim[-1],1.35)
for j,name in [(0,'L'),(-1,'R')]:
 # fill underside of hood with dark inner layer
 p=hood[:,0:65] if not j else hood[:,64:]
 # Offset inward, perpendicular to the actual sidewall, including at folds
 normal=unit(np.cross(np.gradient(p,axis=0),np.gradient(p,axis=1)))
 q=p+normal*.85
 panel(name+' hood lining',q,'lining',True)
panel('Crown lining',cap+unit(np.cross(np.gradient(cap,axis=0),np.gradient(cap,axis=1)))*.85,'lining',True)
# Interpolate the assembled front at constant arc distances. All tracks follow the shell.
def path_at(q,idx):
 j=np.arange(len(idx));k=idx.astype(int);b=(idx-k)[:,None]
 return q[j,k]*(1-b)+q[j,k+1]*b
def zipset(name,path,width,normal=(0,0,1),main=False):
 # tape, coil, two alternating rows of moulded teeth, cast slider, ring, cord and pull
 dist=np.r_[0,np.cumsum(norm(np.diff(path,axis=0)))]
 fn=CS(dist,path);total=dist[-1]
 ss=np.linspace(0,total,int(total/2)+2);p=fn(ss)
 T=unit(fn(ss,1));X=unit(np.cross(T,normal));N=unit(np.cross(X,T))
 def ribbon(n,w,d,material):
  off=np.linspace(-w/2,w/2,7)
  R=p[:,None]+off[None,:,None]*X[:,None]+N[:,None]*(d+(.45-abs(off)/w)[None,:,None])
  submit(name+' '+n,R,stack(off[None]/w+.5,ss[:,None]/16),material)
 ribbon('tape',width,1.55,'tape' if main else 'seal')
 ribbon('channel',4.4 if main else 1.32,2.1,'rubber')
 if main:
  for side in [-1,1]:
   legs=p+X*side*(width/2-.75)+N*1.65
   tube(name+' edge',legs,.28,'binding',5)
  # One indexed batch of individual teeth
  for side in [-1,1]:
   ids=np.arange(8+side*.52,total-4,2.1)
   B=unit(fn(ids,1));A=unit(np.cross(B,normal));C=unit(np.cross(A,B))
   origin=fn(ids)+side*1.05*A+2.66*C
   block(name+' teeth',origin,A,B,C,[2.35,.91,1.06],'teeth')
 origin=p[0]+N[0]*3.7
 def loc(x,y,z):return origin+np.array(x)[...,None]*X[0]+np.array(y)[...,None]*T[0]+np.array(z)[...,None]*N[0]
 def metal(n,x,y,z,size,m):block(name+' '+n,loc(x,y,z)[None],X[:1],T[:1],N[:1],size,m)
 metal('slider',0,5,0,[10,14,5.8],'alloy')
 metal('bridge',0,5,2.6,[3.5,9,2.5],'teeth')
 a=np.linspace(0,2*pi,28)
 tube(name+' pull ring',loc(3.6*cos(a),9+6*sin(a),3.5+sin(a)),.94,'alloy')
 rope=CS([0,.26,.54,.79,1],loc([0,-1,-2,0,2],[14,20,28,37,44],[4,7,7,6,5]))(np.linspace(0,1,23))
 tube(name+' braided pull',rope,1.41,'braid')
 u,t=grid(9,20)
 # RS slider: longer ribbed moulded grip instead of a smooth woven tab.
 x=5.0*(u*2-1)*(.61+.39*smooth(t*5))+.8*t
 q=loc(x,14+t*40,5+10*t+1.7*sin(3.14*u)+1.15*sin(t*38)*smooth(t*4))
 submit(name+' pull tab',q,stack(u,t),'rubber')
 seam(name+' grip edge',q[-1],1.)
 if not main:
  for end in [0,-1]:
   theta=np.linspace(0,pi,18)
   p0=p[end]+N[end]*1.5
   tube(name+' tape stop '+str(end),p0+X[end]*cos(theta[:,None])*3.3+T[end]*sin(theta[:,None])*(-2.8 if not end else 2.8),1.28,'seal')
 if main:metal('top stop',0,0,0,[8,3,4],'teeth')
def block(name,O,A,B,C,size,mat):
 P=[];I=[];UV=[]
 for a,b,c in [(0,1,2),(2,0,1),(1,2,0)]:
  for k in [-1,1]:
   h=len(O);sy=np.array([[-1,-1],[1,-1],[1,1],[-1,1]])
   Q=[A*size[0]/2,B*size[1]/2,C*size[2]/2]
   p=O[:,None]+k*Q[c][:,None]+Q[a][:,None]*sy[None,:,0,None]+Q[b][:,None]*sy[None,:,1,None]
   f=np.array([[0,1,2],[0,2,3]])
   if k>0:f=f[:,::-1]
   I.append((f+np.arange(h)[:,None,None]*4+len(P)*h*4).reshape(-1,3))
   P.append(p.reshape(-1,3));UV.append(np.tile((sy+1)/2,(h,1)))
 parts.append([name,np.vstack(P),np.vstack(I),np.vstack(UV),mat,None])
zipset('Main',fr[1][:,0],13,main=True)
for side in [-1,1]:
 q=fr[side]
 nm='L' if side<0 else 'R'
 # Harness-compatible chest pockets sit above a climbing harness.
 z=path_at(q[50:88],np.linspace(13.5,20.5,38))
 zipset(nm+' pocket',z,9,(.72*side,0,.70))
 under=sleeves[side,False][:43,-1]
 vent=np.concatenate([body[side,False][61:40:-1,-1],under])[::-1]
 zipset(nm+' vent',vent,9,(side,0,.18))
 # cord and barrel lock at hood base
 start=fr[side][21,15]
 rope=start+stack(side*np.linspace(0,12,18),np.linspace(0,29,18),4+np.linspace(0,19,18)+3*sin(np.linspace(0,pi,18)))
 tube(nm+' elastic',rope,1.48,'cord')
 tube(nm+' lock',rope[-6:],3.55,'rubber')
# Left bicep pocket on the wearer's left (screen right in the initial front view).
arm=sleeves[1,False]
z=path_at(arm[18:44],np.linspace(11,14,26))
zipset('R_bicep',z,8,(.62,0,.78))
# Concealed hand pocket bags attached behind the face panels. Shapes inferred from zipper endpoints.
for side in [-1,1]:
 nm='L' if side<0 else 'R'
 # Chest pocket bags follow the raised harness pocket zips.
 Q=fr[side][48:92,11:24].copy()
 u,v=grid(12,43)
 Q[:,:,2]-=4+8*sin(pi*u)*sin(pi*v)
 Q[:,:,0]*=.975
 panel(nm+' pocket bag',Q,'lining',side>0)
 seam(nm+' pocket bag binding',Q[-1],1.2)
# Two internal dump pockets (unpatterned; shown in the inside view).
for side,nm in [(-1,'L'),(1,'R')]:
 Q=fr[side][54:114,6:34].copy()
 u,v=grid(27,59)
 Q[:,:,2]-=26+7*sin(pi*u)*sin(pi*v)
 Q[:,:,0]*=.955
 submit(nm+' internal dump',Q,stack(u,v),'lining',side>0)
 seam(nm+' internal dump binding',Q[-1],.8)
# Cohaesive hem adjusters: low-profile glove-friendly cord locks at the hem.
for side,nm in [(-1,'L'),(1,'R')]:
 p=fr[side][-1,26].copy()
 line=np.array([p,p+[side*5,3,3],p+[side*12,2,4],p+[side*18,-1,3],p+[side*17,-6,2]])
 tube(nm+' hem adjuster cord',line,1.15,'cord')
 tube(nm+' hem adjuster',line[-3:],2.65,'rubber')
Q=fr[1][42:92,2:21].copy()
u,v=grid(18,49)
Q[:,:,2]-=22+4*sin(pi*u)*sin(pi*v)
panel('Internal chest pocket',Q,'lining',True)
zipset('Internal',Q[5:-4,4],8,(0,0,-1))
# zipper backing and storm guard
u,v=grid(5,len(fr[-1])-1)
guard=fr[-1][:,:6].copy()
guard[:,:,0]+=u*43-9
guard[:,:,2]-=6.
panel('Zip storm guard',guard,'inside')
# Raised logo and printed inner size label
q=fr[1][35:50,12:29].copy();q[:,:,2]+=2.4
submit('Chest embroidery',q,stack(*grid(16,14)),'logo')
# Average normals across matched pattern edges. Trim remains independent.
def assemble():
 normals=[]; cloth=[];ix=[]
 for n,P,F,uv,m,v in parts:
  p,q,r=P[F].transpose(1,0,2);N=np.zeros_like(P)
  for ids in F.T:np.add.at(N,ids,np.cross(q-p,r-p))
  if v is not None and m in ['face','yoke']:
   ix.append(len(normals));cloth.append(P)
  normals.append(unit(N))
 Q=np.vstack(cloth)
 _,inverse,count=np.unique(np.round(Q,4),axis=0,return_inverse=True,return_counts=True)
 joined=np.zeros((len(count),3));np.add.at(joined,inverse,np.vstack([normals[i] for i in ix]))
 print('Welded pairs',sum(count>1),'panels',len(patterns),'parts',len(parts))
 off=0
 for i in ix:
  a=unit(joined[inverse[off:off+len(normals[i])]])
  valid=norm(a)>.97;normals[i][valid]=a[valid];off+=len(a)
 return normals
normals=assemble()
# Quantify coincident construction edges in the assembled model, excluding trim.
from collections import Counter
edges=Counter()
for n,P,F,uv,m,V in parts:
 if V is None or m not in ('yoke','face'):continue
 q=P.reshape(*patterns[n].shape[:2],3)
 for line in [q[0],q[-1],q[:,0],q[:,-1]]:
  for A,B in zip(line,line[1:]):edges[tuple(sorted((tuple(A.round(3)),tuple(B.round(3)))))] += 1
print('Matched seam segments / open boundary segments',Counter(edges.values()))
def surface(color,seed,k):
 rng=np.random.default_rng(seed)
 n=768 if k in ['face','yoke','lining'] else 256
 yy,xx=np.mgrid[:n,:n]/n
 dust=rng.normal(0,1,(n,n))
 f=.021*dust+.015*cos(2*pi*xx*n*.5)*cos(2*pi*yy*n*.5)
 if k in ['face','yoke','lining']:
  for j in [5,9,23,53]:
   f+=cv.resize(rng.normal(0,.004,(j,j)),(n,n),interpolation=cv.INTER_CUBIC)
  f-=.025*((np.arange(n)%24<1)[None,:]+(np.arange(n)%24<1)[:,None])
 elif k=='tape':f+=.11*sin(2*pi*xx*16)+.04*sin(2*pi*yy*26)
 elif k in ['braid','cord']:f+=.18*sin(pi*2*(xx*13+yy*7))+.09*cos(pi*2*(xx*8-yy*11))
 elif k=='velcro':f+=.15*dust+.08*cos(2*pi*xx*68)*sin(2*pi*yy*41)
 elif k=='seal':f+=.048*cos(2*pi*xx*3)
 else:f+=.033*sin(2*pi*xx*28)
 return np.clip((1+f[:,:,None])*np.array(color[::-1]),0,255).astype('uint8')
def save(name,colors):
 data=bytearray()
 D=dict(asset=dict(version='2.0',generator='Field study'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],buffers=[],bufferViews=[],accessors=[],textures=[],images=[],materials=[])
 def buf(b):
  data.extend(bytes((-len(data))%4));D['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(b)));data.extend(b);return len(D['bufferViews'])-1
 def acc(a,typ):
  a=a.astype('<u4' if typ=='SCALAR' else '<f4')
  assert np.isfinite(a).all()
  D['accessors'].append(dict(bufferView=buf(a.tobytes()),componentType=5125 if typ=='SCALAR' else 5126,count=len(a),type=typ,min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist()));return len(D['accessors'])-1
 hi,lo,tint=map(np.array,colors)
 palette=dict(yoke=hi,face=lo,lining=[65,64,66],inside=lo*.55,binding=hi*.82,cord=[39,39,38],velcro=[31,30,31],rubber=tint*.72,seal=tint,tape=hi*.97,alloy=tint*.89,teeth=hi*1.04,braid=tint*.87,logo=[235]*3,label=[235]*3)
 for k,col in palette.items():
  j=len(D['materials']);im=surface(col,j,k)
  if k=='logo':
   logo=cv.imread('../../assets/logo.png',-1)
   mask=logo[:682,300:1460,3];mask=cv.resize(mask,(512,260))
   im=np.dstack([np.full((260,512,3),235,'uint8'),mask])
  if k=='label':
   photo=cv.imread('../../assets/79.jpg')
   im=photo[628:685,669:812]
  ext='.png' if k=='logo' else '.jpg'
  D['images'].append(dict(bufferView=buf(cv.imencode(ext,im,[1,96] if ext==".jpg" else [])[1].tobytes()),mimeType='image/png' if k=='logo' else 'image/jpeg',name=k))
  D['textures'].append(dict(source=j))
  m=dict(baseColorTexture=dict(index=j),roughnessFactor={'teeth':.4,'rubber':.62,'seal':.48,'alloy':.27,'face':.69,'yoke':.66}.get(k,.8),metallicFactor=.62 if k=='alloy' else .12 if k=='teeth' else 0.)
  D['materials'].append(dict(name=k,doubleSided=True,pbrMetallicRoughness=m,alphaMode='BLEND' if k=='logo' else 'OPAQUE'))
 for i,(n,P,F,uv,m,V) in enumerate(parts):
  D['scenes'][0]['nodes'].append(i);D['nodes'].append(dict(mesh=i,name=n))
  attrib=dict(POSITION=acc((P-[0,390,0])*[.001,-.001,.001],'VEC3'),NORMAL=acc(normals[i]*[-1,1,-1],'VEC3'),TEXCOORD_0=acc(uv,'VEC2'))
  if V is not None:attrib['TEXCOORD_1']=acc(V,'VEC2')
  D['meshes'].append(dict(primitives=[dict(attributes=attrib,indices=acc(F.flatten(),'SCALAR'),material=list(palette).index(m))]))
 data.extend(bytes((-len(data))%4));D['buffers']=[dict(byteLength=len(data))]
 j=json.dumps(D).encode();j+=b' '*((-len(j))%4)
 Path('models/'+name+'.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(data),len(j),b'JSON')+j+struct.pack('<I4s',len(data),b'BIN\0')+data)
for name,palette in dict(Larch=[[237,150,20],[249,181,39],[199,113,32]],Black=[[31,30,33],[38,37,39],[23,22,25]],Aqua=[[52,166,214],[26,137,180],[20,34,36]],Jade=[[44,60,54],[30,40,36],[24,25,26]],Stone=[[211,213,211],[152,154,152],[76,76,74]]).items():
 save(name,palette)
np.savez('pattern.npz',**patterns)
