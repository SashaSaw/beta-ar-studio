import numpy as np,cv2 as cv,json,struct,os
from numpy import sin,cos,pi,exp
from pathlib import Path
os.makedirs('models',exist_ok=True)
def curve(t,pts):
 x,v=np.array(pts).T
 m=np.gradient(v,x);i=np.clip(np.searchsorted(x,t)-1,0,len(x)-2);d=x[i+1]-x[i];p=np.clip((t-x[i])/d,0,1)
 return v[i]+(v[i+1]-v[i])*p*p*(3-2*p)+d*p*(1-p)*((1-p)*m[i]-p*m[i+1])
def gauss(t,s):return exp(-(t/s)**2)
def mesh(name,xyz,uv,mat=0,flip=False):
 P=np.stack(np.broadcast_arrays(*xyz),-1)*[.0021,-.0021,.0021]+[0,.41,0]
 h,w=P.shape[:2];I=np.arange(h*w).reshape(h,w)[:-1,:-1].ravel()
 tri=np.stack([I,I+w,I+1,I+1,I+w,I+w+1],1).reshape(-1,3)
 if flip:tri=tri[:,::-1]
 P=P.reshape(-1,3);a,b,d=P[tri].transpose(1,0,2);N=np.zeros_like(P);f=np.cross(b-a,d-a)
 for j in tri.T:np.add.at(N,j,f)
 N=N.reshape(h,w,3)
 if np.max(abs(P.reshape(h,w,3)[:,0]-P.reshape(h,w,3)[:,-1]))<.0001:N[:,0]=N[:,-1]=N[:,0]+N[:,-1]
 N=N.reshape(-1,3);N/=np.maximum(np.linalg.norm(N,axis=1)[:,None],1e-12)
 tex=np.stack(np.broadcast_arrays(*uv,np.zeros((h,w)))[:2],-1).reshape(-1,2)/[340,390]
 parts.append((name,P,N,tex,tri,mat))
def grid(n,m):return np.meshgrid(np.linspace(-pi,pi,n+1),np.linspace(0,1,m+1))
def tube(name,line,r,mat):
 p=np.array(line).T;d=np.gradient(p,axis=0);d/=np.linalg.norm(d,axis=1)[:,None]
 ref=np.eye(3)[np.argmin(np.max(abs(d),0))];u=np.cross(d,ref);u/=np.maximum(np.linalg.norm(u,axis=1)[:,None],1e-9);v=np.cross(d,u)
 a=np.linspace(0,pi*2,9);q=p[:,None]+r*(cos(a)[None,:,None]*u[:,None]+sin(a)[None,:,None]*v[:,None])
 mesh(name,q.transpose(2,0,1),(0,0),mat)
def build(j,zipx,logox):
 global parts
 parts=[]
 a,t=grid(144,155);s=sin(a);f=cos(a)
 top=29+21*np.maximum(f,0)**4
 y=top+(381-5*f-top)*t
 w=curve(y,[(28,43),(54,42),(67,54),(82,87),(99,98),(140,96),(208,91),(276,88),(335,89),(390,91)])
 depth=curve(y,[(28,39),(57,40),(76,45),(124,59),(162,60),(215,55),(282,53),(355,54),(390,56)])
 def dz(x,y):
  return (1.3*sin(.114*x+.018*y+sin(y*.04))+1.1*sin(.073*x-.035*y)+.72*sin(.22*x+.034*y))*gauss(y-268,125)+2.1*gauss(y-337+.13*x,10)-1.6*gauss(y-345+.13*x,5)+1.5*gauss(y-370,4)+2.6*gauss(y-288+.48*x,10)*gauss(x-53,33)-2.1*gauss(y-298+.48*x,6)*gauss(x-53,32)+1.8*gauss(y-202-.65*x,6)*gauss(x+63,25)
 fold=dz(w*s,y)*(1-gauss(s,.14))*np.minimum(1,t*14)+.35*sin(17*a+y*.075)
 x=(w+fold)*s;z=(depth+fold)*f
 center=curve(y,[(29,zipx),(55,zipx),(99,zipx+7),(151,zipx+1),(220,zipx),(390,zipx-1)])
 tx=center+s*np.where(s>0,logox-zipx,70)
 tx=np.where(f>=0,tx,np.where(s>0,center+(logox-zipx)*(.84+.16*s),center-70*(.84-.16*s)))
 ty=np.minimum(y,374)
 tx=np.where(y<75,center+(tx-center)*(.54+.46*np.clip((y-54)/21,0,1)),tx)
 tx=np.where((f<0)&(y>170),center+np.sign(s)* (37+8*abs(s)),tx)
  # Keep the UV islands away from cutout edges
 tx=center+np.where(s<0,53*s,63*s)
 tx=np.where(y<76,center+s*36,tx)
 tx=np.where(y>165,center+s*49,tx)
 tx=np.where(f<0,center-27+12*s,tx)
 ty=np.where(f<0,np.maximum(90,ty),ty)
 mesh('Shell', (x,y,z),(tx,ty))
 # Bound hem and inside of collar
 for k,ix,sg in [('Neck facing',0,1),('Hem facing',-1,-1)]:
  b=np.linspace(0,1,8)[:,None]
  mesh(k,(x[ix]*(1-b*.08),y[ix]+sg*b*17,z[ix]*(1-b*.10)),(0,0),1,True)
 for side in [-1,1]:
  py=np.linspace(177,281,90);px=side*np.linspace(58,70,90)
  ww=curve(py,[(140,96),(208,91),(276,88),(335,89)])
  dd=curve(py,[(162,60),(215,55),(282,53)])
  pz=(dd+dz(px,py))*np.sqrt(1-(px/ww)**2)+1.35
  tube('Pocket tape',(px,py,pz),1.84,4)
  tube('Pocket zip',(px,py,pz+1),.51,2)
  tube('Pocket slider',(px[:6],py[:6],pz[:6]+2),1.68,3)
  tube('Pocket cord',(px[:14]+side*np.linspace(0,3,14),py[:14],pz[:14]+3),.74,2)
  a,t=grid(80,104);s=sin(a);f=cos(a)
  yy=curve(t,[(0,80),(.13,112),(.5,218),(1,341)])
  cx=curve(t,[(0,75),(.14,94),(.43,128),(.54,137),(.85,148),(1,155)])
  cz=curve(t,[(0,0),(.33,1),(.5,9),(.75,44),(1,94)])
  r=curve(t,[(0,5),(.055,28),(.18,35),(.36,33),(.51,32),(.62,30),(.9,23),(1,20)])
  wrinkles=(2.5*sin(yy*.26+side*s*4+f)*gauss(t-.54,.092)+.82*sin(a*8+yy*.049)+.51*sin(yy*.18+a*3)+1.6*gauss(t-.94,.024))*np.minimum(1,t*12)
  r+=wrinkles
  ang=curve(t,[(0,.3),(.35,.34),(.54,.26),(.75,.63),(1,.59)])
  sx=side*cx+r*s;sy=yy-r*f*sin(ang)-side*r*s*.22;sz=cz+r*f*cos(ang)
  if side<0:
   c1=curve(t,[(0,100),(.15,75),(.49,63),(.62,54),(1,19)])
   width=curve(t,[(0,4),(.15,16),(.45,16),(.53,17),(.7,25),(1,14)])
   u=c1+width*.81*s;v=curve(t,[(0,81),(.48,222),(.56,243),(1,326)])+4*s
  else:
   c1=curve(t,[(0,231),(.17,258),(.44,295),(.52,305),(.73,314),(1,315)])
   width=curve(t,[(0,4),(.15,18),(.45,24),(.53,27),(.7,23),(1,14)])
   u=c1+width*.81*s;v=curve(t,[(0,81),(.5,211),(1,328)])-6*s
  mesh('Left sleeve' if side<0 else 'Right sleeve',(sx,sy,sz),(u,v))
  b=np.linspace(0,1,9)[:,None]
  mesh('Cuff binding',(sx[-1]+.6*s[-1],sy[-1]-9*b,sz[-1]+.6*f[-1]-6*b),(0,0),1,True)
  mesh('Cuff lining',(sx[-1]-b*7*s[-1],sy[-1]-b*24,sz[-1]-b*7*f[-1]-15*b),(0,0),1,True)
 # hood, peaked opening to rear crown
 a,t=grid(104,64);s=sin(a);f=cos(a)
 radius=np.sqrt(1-.99999999*t**3)
 hx=64*s*radius*(1-.14*f)+1.1*sin(a*7+t*3)*radius
 hy=52-50*f*radius+13*t+6*sin(pi*t)*sin(3*a)*radius
 hz=35+13*f+11*np.maximum(f,0)**8-(106+13*f+11*np.maximum(f,0)**8)*t
 hu=zipx-33+13*s*radius;hv=110+15*f*radius+8*t
 mesh('Storm hood',(hx,hy,hz),(hu,hv),0,True)
 mesh('Hood lining',(hx*.976,51+(hy-51)*.97,hz+1.5),(0,0),1)
 tube('Peak binding',(hx[0],hy[0],hz[0]),1,2)
 # center zip
 yy=np.linspace(50,376,170);zz=curve(yy,[(28,39),(57,40),(76,45),(124,59),(162,60),(215,55),(282,53),(355,54),(390,56)])
 tube('Waterproof zip',(yy*0,yy,zz+1),.77,2)
 tube('Pull tab',(np.linspace(0,3,9),np.linspace(52,68,9),np.linspace(42,49,9)),1.45,3)
 return parts
def save(name,im,parts):
 data=bytearray();D=dict(asset=dict(version='2.0',generator='Beta study'),scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],buffers=[],bufferViews=[],accessors=[],textures=[{'source':0}],materials=[])
 def buf(b):
  data.extend(bytes((-len(data))%4));D['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(b)));data.extend(b);return len(D['bufferViews'])-1
 def acc(a,typ):
  a=a.astype('<u4' if typ=='SCALAR' else '<f4')
  D['accessors'].append(dict(bufferView=buf(a.tobytes()),componentType=5125 if typ=='SCALAR' else 5126,count=len(a),type=typ,min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist()));return len(D['accessors'])-1
 D['images']=[dict(bufferView=buf(cv.imencode('.jpg',im,[1,97])[1].tobytes()),mimeType='image/jpeg')]
 for k,col in enumerate([[1,1,1],[.018,.017,.021],(im[len(im)//3,im.shape[1]//2,::-1]/255)**2.2,[.12,.115,.11],((im[len(im)//2,round(im.shape[1]*.54),::-1]/255)**2.2*.66)]):
  mat=dict(baseColorFactor=[*col,1],metallicFactor=.54 if k==3 else 0,roughnessFactor=.76 if k==0 else (.92 if k==1 else .58))
  if not k:mat['baseColorTexture']={'index':0}
  D['materials'].append(dict(doubleSided=True,pbrMetallicRoughness=mat))
 for i,(n,p,norm,uv,tr,m) in enumerate(parts):
  D['scenes'][0]['nodes'].append(i);D['nodes'].append(dict(mesh=i,name=n))
  D['meshes'].append(dict(primitives=[dict(attributes=dict(POSITION=acc(p,'VEC3'),NORMAL=acc(norm,'VEC3'),TEXCOORD_0=acc(uv,'VEC2')),indices=acc(tr.flatten(),'SCALAR'),material=m)]))
 data.extend(bytes((-len(data))%4));D['buffers']=[dict(byteLength=len(data))]
 j=json.dumps(D).encode();j+=b' '*((-len(j))%4)
 Path('models/'+name+'.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(data),len(j),b'JSON')+j+struct.pack('<I4s',len(data),b'BIN\0')+data)
for i,name,x,r in [(80,'Larch',156,239),(33,'Black',142,222),(45,'Cloud',141,220),(56,'Jade',154,234),(92,'Stratus',141,222)]:
 im=cv.imread('assets/%d.png'%i,-1)
 rgb=im[:,:,:3].copy()
 mask=im[:,:,3]<180
 for j,row in enumerate(mask):
  valid=np.where(~row)[0]
  if len(valid):rgb[j,row]=rgb[j,np.interp(np.where(row)[0],valid,valid).astype(int)]
 save(name,rgb,build(i,x,r))
