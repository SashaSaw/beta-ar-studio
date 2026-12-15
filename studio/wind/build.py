from pathlib import Path
import numpy as np, cv2 as cv
from numpy import sin,cos,pi,exp
import os,struct,json
def curve(t,pts):
 x,v=np.array(pts).T
 m=np.gradient(v,x);i=np.clip(np.searchsorted(x,t)-1,0,len(x)-2);d=x[i+1]-x[i];p=np.clip((t-x[i])/d,0,1)
 return v[i]+(v[i+1]-v[i])*p*p*(3-2*p)+d*p*(1-p)*((1-p)*m[i]-p*m[i+1])
def gauss(t,s):return exp(-(t/s)**2)
def mesh(name,xyz,uv,mat=0,flip=False):
 P=np.stack(np.broadcast_arrays(*xyz),-1)*[.00105,-.00105,.00105]+[0,.41,0]
 h,w=P.shape[:2];I=np.arange(h*w).reshape(h,w)[:-1,:-1].ravel()
 tri=np.stack([I,I+w,I+1,I+1,I+w,I+w+1],1).reshape(-1,3)
 if flip:tri=tri[:,::-1]
 P=P.reshape(-1,3);a,b,d=P[tri].transpose(1,0,2);N=np.zeros_like(P);f=np.cross(b-a,d-a)
 for j in tri.T:np.add.at(N,j,f)
 N=N.reshape(h,w,3)
 if np.max(abs(P.reshape(h,w,3)[:,0]-P.reshape(h,w,3)[:,-1]))<.0001:N[:,0]=N[:,-1]=N[:,0]+N[:,-1]
 N=N.reshape(-1,3);N/=np.maximum(np.linalg.norm(N,axis=1)[:,None],1e-12)
 tex=np.stack(np.broadcast_arrays(*uv,np.zeros((h,w)))[:2],-1).reshape(-1,2)/[1360,1560]
 # split the UV seam at the two silhouette meridians
 loom=np.zeros_like(tex)
 if name in ['Shell','Left sleeve','Right sleeve','Storm hood']:
  Q=P.reshape(h,w,3)
  arc=np.cumsum(np.linalg.norm(np.diff(Q,axis=1),axis=2),axis=1)
  along=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q[:,w//2],axis=0),axis=1))]
  loom[:,0]=((np.c_[np.zeros(h),arc]/arc[:,-1:]-.5)*({145:.86,81:.36,105:.37}[w])).ravel()
  loom[:,1]= -P[:,1] if name=='Shell' else np.repeat(along,w)
  for col in [(w-1)//4,3*(w-1)//4]:
   ids=np.arange(h)*w+col
   front=1 if col<w//2 else -1
   sel=((tri%w-col)*front).min(1)<0
   t=tri[sel];hit=(t%w==col)&(t<h*w)
   t[hit]=len(P)+t[hit]//w
   tri[sel]=t
   tex[ids]=tex[ids+front]
   tex=np.vstack((tex,tex[ids-front]))
   P=np.vstack((P,P[ids]));N=np.vstack((N,N[ids]));loom=np.vstack((loom,loom[ids]))
 assert tri.max()<len(P)==len(N)==len(tex)==len(loom)
 parts.append((name,P,N,tex,tri,mat,loom))
def grid(n,m):return np.meshgrid(np.linspace(-pi,pi,n+1),np.linspace(0,1,m+1))
def tube(name,line,r,mat):
 p=np.array(line).T;d=np.gradient(p,axis=0);d/=np.linalg.norm(d,axis=1)[:,None]
 ref=np.eye(3)[np.argmin(np.max(abs(d),0))];u=np.cross(d,ref);u/=np.maximum(np.linalg.norm(u,axis=1)[:,None],1e-9);v=np.cross(d,u)
 a=np.linspace(0,pi*2,9);q=p[:,None]+r*(cos(a)[None,:,None]*u[:,None]+sin(a)[None,:,None]*v[:,None])
 mesh(name,q.transpose(2,0,1),(0,0),mat)
def save(name,im,parts):
 data=bytearray();D=dict(asset=dict(version='2.0',generator='Beta study'),scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],buffers=[],bufferViews=[],accessors=[],textures=[{'source':0}],materials=[])
 def buf(b):
  data.extend(bytes((-len(data))%4));D['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(b)));data.extend(b);return len(D['bufferViews'])-1
 def acc(a,typ):
  a=a.astype('<u4' if typ=='SCALAR' else '<f4')
  D['accessors'].append(dict(bufferView=buf(a.tobytes()),componentType=5125 if typ=='SCALAR' else 5126,count=len(a),type=typ,min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist()));return len(D['accessors'])-1
 D['images']=[dict(bufferView=buf(cv.imencode('.jpg',cv.addWeighted(im,1.55,cv.GaussianBlur(im,(0,0),1.4),-.55,0),[1,96])[1].tobytes()),mimeType='image/jpeg')]
 tint={'Larch':[.53,.17,.028],'Cloud':[.65,.66,.70],'Stratus':[.025,.024,.042],'Jade':[.37,.32,.26],'Black':[.011,.01,.012]}[name]
 for k,col in enumerate([[1,1,1],[.018,.017,.021],(im[len(im)//3,im.shape[1]//2,::-1]/255)**2.2,[.12,.115,.11],((im[len(im)//2,round(im.shape[1]*.54),::-1]/255)**2.2*.66),tint,np.array(tint)*.5]):
  mat=dict(baseColorFactor=[*col,1],metallicFactor=.54 if k==3 else 0,roughnessFactor=.76 if k==0 else (.92 if k==1 else .58))
  if not k:mat['baseColorTexture']={'index':0}
  D['materials'].append(dict(doubleSided=True,pbrMetallicRoughness=mat))
 for i,(n,p,norm,uv,tr,m,loom) in enumerate(parts):
  D['scenes'][0]['nodes'].append(i);D['nodes'].append(dict(mesh=i,name=n))
  D['meshes'].append(dict(primitives=[dict(attributes=dict(POSITION=acc(p,'VEC3'),NORMAL=acc(norm,'VEC3'),TEXCOORD_0=acc(uv,'VEC2'),TEXCOORD_1=acc(loom,'VEC2')),indices=acc(tr.flatten(),'SCALAR'),material=m)]))
 data.extend(bytes((-len(data))%4));D['buffers']=[dict(byteLength=len(data))]
 j=json.dumps(D).encode();j+=b' '*((-len(j))%4)
 Path('models/'+name+'.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(data),len(j),b'JSON')+j+struct.pack('<I4s',len(data),b'BIN\0')+data)
# Measured landmarks on each product photograph in a 680 x 780 reference frame
data=[
(80,'Larch',[(178,531),(253,409),(211,484),101,42,687,694,753,310,297,444,535]),
(33,'Black',[(147,514),(231,396),(195,480),96,34,665,698,754,279,298,467,504]),
(45,'Cloud',[(154,514),(231,400),(202,486),97,26,657,694,755,281,292,463,518]),
(56,'Jade',[(164,527),(268,420),(224,496),109,54,671,702,762,306,309,524,529]),
(92,'Stratus',[(154,515),(232,398),(201,491),104,45,652,686,747,280,299,460,511])]
def fit(y,rows):
 return [curve(y,[(p[0],p[k]) for p in rows]) for k in range(1,len(rows[0]))]
def step(v):
 v=np.clip(v,0,1);return v*v*(3-2*v)
def relief(x,y):
 return (4.8*sin(x*.048+y*.014+1.1*sin(y*.022))+2.1*sin(.087*x-.031*y+.8*cos(y*.048))+1.6*sin(x*.11+y*.012))*gauss(y-500,260)+3.4*gauss(y-717+.13*x,11)-2.5*gauss(y-729+.13*x,6)+6*gauss(y-578+.46*x,19)*gauss(x-125,64)-3.9*gauss(y-600+.46*x,12)*gauss(x-125,60)+5.8*gauss(y-452-.91*x,11)*gauss(x+130,48)+3.7*gauss(y-204-.46*x,9)*gauss(x-98,80)
def atlas(i,params):
 im=cv.imread('../assets/%d.png'%i,-1)
 rgb=im[:,:,:3].copy()
 for r,row in enumerate(im[:,:,3]>220):
  ii=np.flatnonzero(row)
  if len(ii)>8:
   idx=ii[np.clip(np.searchsorted(ii,np.arange(len(row))),3,len(ii)-4)]
   rgb[r]=rgb[r,idx]
 h,w=rgb.shape[:2];sm=cv.resize(rgb,(680,780))
 # Clean edge pixels underneath the replacement zipper tape
 L,R=params[0]
 k=int(w*L/680);a=int(344*h/780);b=int(582*h/780)
 strip=rgb[a:b,k+int(33*w/680):k+int(66*w/680)].copy()
 for col in range(k-int(9*w/680),k+int(33*w/680)):
  fall=step((col-k-19*w/680)/(13*w/680))
  rgb[a:b,col]=strip[:,abs(col-k)%strip.shape[1]]*(1-fall)+rgb[a:b,col]*fall

 # Back panel fabric sampled from clean yoke and shell sections
 x=params[8]
 hi=sm[194:252,x-68:x-24].mean((0,1))
 lo=sm[390:510,x+28:x+84].mean((0,1))
 Y,X=np.mgrid[0:780,0:680];edge=Y-(params[9]-30+19*np.sin(X/680*pi))
 a=step(edge/2)[:,:,None]
 back=(hi*(1-a)+lo*a)*(1-.15*gauss(edge,1.2)+.08*gauss(edge-2,1.1))[:,:,None]
 for seam in [120,555]:
  line=X-seam-21*sin(Y*.009)
  back*=(1-.22*gauss(line,1.2)+.08*gauss(line-2,1))[:,:,None]
 back=cv.resize(back,(w,h))
 back+=np.random.default_rng(6).normal(0,1.55,(h,w,1))
 # Recover fold contrast from the rear photograph, retaining the colourway.
 rear=cv.imread('back.jpg')
 def lightmap(x,y):
  m=cv.remap(rear,(x*rear.shape[1]/540).astype('float32'),(y*rear.shape[0]/720).astype('float32'),cv.INTER_CUBIC)
  lum=cv.cvtColor(m,cv.COLOR_BGR2GRAY).astype('float32')
  return (lum/np.maximum(cv.GaussianBlur(lum,(0,0),37),35))**.78
 yy,xx=np.mgrid[0:h,0:w].astype('float32');xx/=w;yy/=h
 body=lightmap(271+172*(xx-.5),221+yy*352)
 back*=np.clip(body,.42,1.38)[:,:,None]
 arm=lightmap(146+20*(xx-.5),299+yy*229)
 arm=np.clip(arm,.42,1.42)[:,:,None]*hi
 hood=lightmap(274+97*(xx-.5),159+yy*75)
 hood=np.clip(hood,.56,1.19)[:,:,None]*hi
 ridge=abs(xx-.5)-.296+.09*gauss(yy,.24)
 hood*=(1-.27*gauss(ridge,.003)+.11*gauss(ridge-.006,.004))[:,:,None]
 inner=hi*(.78+.043*np.cos(xx*13+yy*10)+.049*np.sin(xx*27-yy*7)-.115*step((yy-.92)/.07))[:,:,None]
 arm[yy>.89]=(inner*(.12+.90*step((yy-.929)/.065)[:,:,None]))[yy>.89]
 full=np.vstack([np.hstack([rgb,back]),np.hstack([arm,hood])])
 if i==80:
  full[:,:,1]*=1.063
  full[:,:,2]*=1.036
 return np.clip(full,0,255).astype('uint8')
def build(i,p):
 global parts
 parts=[]
 (L,R),(cl,cr),(hl,hr),neck,rim,lc,rc,hem,zipx,panel,elbow,armpit=p
 C=(L+R)/2; collar=(cl+cr)/2; hood=(hl+hr)/2
 a,t=grid(144,174);s=sin(a);f=cos(a)
 # A curved neck opening, asymmetric collar and layered drop-tail
 front=step(f*9)
 top=rim+5+front*((neck-rim-5)*np.maximum(f,0)**1.9-9*s)-10*(1-front)*f*f
 bottom=hem+6*s+np.where(f>0,9*(1-f)**3,11-14*f)-3*sin(a*3)
 y=top+(bottom-top)*t
 l,r,dep=fit(y,[(18,cl+5,cr-7,56),(63,cl,cr,69),(106,cl+9,cr-8,73),(131,hl+30,hr-20,82),(151,hl-12,hr+20,86),(184,L-12,armpit+17,96),(235,L-19,armpit+17,107),(305,L-17,armpit+6,114),(405,L-5,armpit-1,115),(567,L,R-5,106),(714,L,R-2,110),(790,L+1,R,112)])
 x=l+(r-l)*(.5+.5*s)
 d=x-zipx
 side=abs(s)
 drape=(.39*relief(d,y)+1.7*sin(16*a+y*.037)+.91*sin(27*a+y*.016))*step(t*12)*(.34+.75*step(abs(d)/55))
 x+=s*drape*.57
 z=dep*f+drape*f+6*gauss(y-142,20)+1.5*gauss(y-panel,2)*step(f*6)
 z+=2.1*gauss(d-15*gauss(y-195,80),6)*front
 # collar mouth leans slightly back at the top
 z-=14*(1-step((y-51)/72));z-=14*gauss(y-125,45)*gauss(s,.92)
 tx=x+(L+7-l)*(.5-.5*s)**5*step((y-284)/60)+(R-18-r)*(.5+.5*s)**7*step((y-298)/66)
 v=np.minimum(y,hem+3*s-2)
 tx=np.where(f>=0,tx,1020+290*s)
 v=np.where(f>=0,v,y)
 # sharpen the zip welt and pocket ridges
 for px in [zipx+139+.144*(y-355),zipx-118-.09*(y-355)]:
  z+=1.8*gauss(x-px,4)*step(f*5)*step((y-345)/13)*step((563-y)/10)
 mesh('Shell',(x-340,y,z),(tx,v))
 # Fit left pocket hardware to the actual curved surface
 sel=(a[0]>=-1.49)&(a[0]<=0)
 def pocket(X,Y):
  return np.array([np.interp(Yr,y[:,72],np.array([np.interp(Xr,row[sel],zr[sel]) for row,zr in zip(x,z)])) for Xr,Yr in zip(X,Y)])
 py=np.linspace(panel+57,panel+255,64)
 px=L+49-(py-py[0])*.081
 pz=pocket(px,py)+1.
 tube('Pocket welt',(px-340,py,pz),3.8,5)
 tube('Pocket track',(px-340,py,pz+2.9),.71,6)
 tube('Slider',(px[:4]-340,py[:4],pz[:4]+3),4.3,6)
 alpha=np.linspace(0,2*pi,25)
 tube('Slider ring',(px[0]-340+3.5*cos(alpha),py[0]+5+5*sin(alpha),pz[0]+7+.6*sin(alpha)),1.1,3)
 tube('Zipper pull',(px[:15]-340-np.linspace(0,4,15),py[:15],pz[:15]+np.linspace(6,11,15)),2.3,5)
 tube('Pull end',(px[11:15]-344,py[11:15],pz[11:15]+11),3.1,5)
 
 for name,k in [('Collar',0),('Tail',-1)]:
  b=np.linspace(0,1,24)[:,None]
  X=x[k];Y=y[k];Z=z[k]
  if k==0:
   mesh(name+' lining',((X-collar)*(1-.12*b)+collar-340,Y+b*97,Z*(1-.14*b)),(np.clip(X,cl+14,cr-14),np.minimum(Y+64*b,neck-2)),0,True)
  else:
   mesh(name+' facing',((X-C)*(1-.29*b)+C-340,Y-b*57,Z*(1-.39*b)),(333+280*s[-1],1556-28*b),0,True)
 # panel-seamed hood with a scooped centre and a curved visor
 a,t=grid(104,85);s=sin(a);f=cos(a)
 yy=.4+179*t
 radius=curve(yy,[(0,0),(4,.26),(14,.49),(39,.72),(76,.89),(116,.99),(143,.93),(165,.7),(180,.45)])
 mid=hood+14*(1-t)
 xx=mid+(.5*(hr-hl)-2)*s*radius+1.6*sin(7*a+t*8)*radius
 zz=-11+radius*(107*f+7*sin(5*a+t*4)*sin(pi*t))
 edge=(yy-19-68*(s**4))
 cavity=step(edge/22)*step((.989-abs(s))*14)*step(f*7)
 zz-=cavity*(61+12*f)
 zz+=10*gauss(edge+6,11)*step(f*4)
 zz-=11*step((yy-122)/37)
 # Keep shoulder flaps in front of the shoulder
 zz+=48*step((yy-104)/49)*step(f*2)*step(abs(s)*2)
 zz+=step(-f*5)*radius*(3.1*sin(9*a+yy*.041)+3*sin(16*a-.055*yy))
 uu=np.where(f>0,xx,1020+s*311);vv=np.where(f>0,yy,790+t*739)
 uu=np.where(f>0,mid+(.5*(hr-hl)-8)*s*radius,uu)
 # Ridge running over the crown and down each side
 zz-=step(-f*4)*gauss(abs(s)-.65,.036)*3.8
 zz-=step(f*4)*gauss(edge-3,4)*4.1
 # mould a smooth lip around the face opening
 zz=cv.GaussianBlur(zz,(7,7),1.25)
 mesh('Storm hood',(xx-340,yy,zz),(uu,vv))
 # Swept, bent sleeves with shaped cuff openings
 for side in [-1,1]:
  a,t=grid(80,123);s=sin(a);f=cos(a)
  left=side<0
  if left:
   end=lc
   yy=148+(end-148)*t
   outer,inner,centerZ,r=fit(yy,[(148,L+54,L+56,-6,2),(185,L-10,L+93,-7,48),(250,L-54,L+65,-11,66),(340,L-69,L+37,-12,61),(elbow-29,L-88,L+16,-20,60),(elbow-6,L-91,L+10,-13,57),(elbow+14,L-98,L+18,0,66),(end-112,46,L+4,50,62),(end-39,15,111,103,50),(end,4,80,142,42)])
   bend=step((yy-end+139)/131)
   sy=yy+13*s*bend-22*f*bend
  else:
   end=rc;yy=148+(end-148)*t
   outer,inner,centerZ,r=fit(yy,[(148,armpit-67,armpit-61,-7,3),(189,armpit-105,armpit+28,-9,48),(240,armpit-78,armpit+76,0,64),(304,armpit-50,armpit+101,9,75),(380,armpit-25,664,18,80),(428,547,677,24,71),(476,555,676,36,67),(580,579,672,65,55),(end-33,590,667,99,45),(end,592,663,119,40)])
   bend=step((yy-end+161)/140)
   sy=yy+4*s*bend-10*f*bend
  creaseY=elbow if left else (457 if i==56 else 414)
  q=yy-creaseY+side*s*18-9*f+5*sin(a*3)
  rr=(4.8*gauss(q,10)-4.3*gauss(q-13,6)+4.2*gauss(q-21,9)-4.3*gauss(q+18,7)+2*sin(yy*.072+5*a)*gauss(q,113)+2.7*sin(6*a+yy*.017)+1.2*sin(11*a-yy*.023))*step(t*9)*(1-step((t-.82)/.17))
  rr*=.75
  sx=outer+(inner-outer)*(.5+.5*s)+s*rr
  sz=centerZ+(r+rr)*f
  sx+=side*4*gauss(q-12,8)*f
  # provide space between the elbows and hanging panels
  offset=(27 if left else 10)*step((yy-224)/209)*(1-.6*step((yy-end+90)/90))
  sx+=side*offset
  for surf in (sx,sy,sz):surf[2:-2]=cv.GaussianBlur(surf,(3,5),.98)[2:-2]
  sy+=rr*.45
  u=sx.copy();v=sy.copy()
  if left:
   bound=np.minimum(inner,L-27+90*(1-step((yy-239)/116)))
   u=outer+11+np.maximum(bound-outer-18,16)*(.5+.49*s)+.48*rr
  else:
   u=outer+(inner-outer)*(.53+.364*s)+.5*rr
  u=np.where(f<0,335+s*308,u)
  v=np.where(f<0,795+t*652,np.minimum(v,end-20))
  mesh('Left sleeve' if left else 'Right sleeve',(sx-340,sy,sz),(u,v))
  # Bound cuff edge and tapered dark tunnel, held perpendicular to forearm
  b=np.linspace(0,1,22)[:,None];ex=sx[-1];ey=sy[-1];ez=sz[-1];mx=ex.mean()
  xx=(ex-mx)*(1-.39*b)+mx-side*b*8
  yy=ey-35*b;zz=ez-b*22-(ez-ez.mean())*.32*b
  mesh('Cuff inside',(xx-340,yy,zz),(330+s[-1]*266,1555-103*b),0,True)
  # Folded cuff edge and hook-and-loop fastening
  a0=np.linspace(-2.95,2.73,88)[None,:];k=np.linspace(0,1,8)[:,None]
  tx=mx+((ex.max()-ex.min())*.5+2)*sin(a0)-side*k*4
  ty=end+(13 if left else 4)*sin(a0)-(22 if left else 10)*cos(a0)-5-14*k
  tz=ez.mean()+(44 if left else 42)*cos(a0)-10*k
  mesh('Wrist adjustment',(tx-340,ty,tz),(0,0),1,True)
  tube('Cuff seam',(ex-340,ey,ez),1.25,2)
 return parts
for j,name,p in data:save(name,atlas(j,p),build(j,p))
