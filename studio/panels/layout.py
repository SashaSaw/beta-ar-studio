import numpy as np,html
from pathlib import Path
panels=np.load('pattern.npz')
out=[]
def text(x,y,s,size=17,weight=500,fill='#252824'):
 out.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}">{html.escape(s)}</text>')
def line(x,y,u,v,color='#a5a599'):
 out.append(f'<path d="M{x} {y} L{u} {v}" stroke="{color}"/>')
def path(a,style):
 out.append('<path d="M'+' L'.join('%.2f %.2f'%tuple(p) for p in a)+'" '+style+'/>')
text(56,65,'ALPHA SV    /    CONSTRUCTION STUDY',20,700)
text(53,139,'Panel layout',66,700)
text(56,181,'56 pieces flattened from the 3D shell  •  L and R follow the front view  •  Dots mark sample points along the edges',23)
text(56,217,'Estimated dimensions in mm. No seam allowances, ease or cutting tolerances. Check against a physical sample before cutting.',19)
text(1870,138,'01   /   FIELD SERIES',22,700)
line(1870,178,1970,178,'#232823');line(1870,171,1870,185);line(1970,171,1970,185);text(1990,185,'100 mm',18)
groups={}
for n in panels.files:
 key='01    Body' if any(k in n for k in ['yoke','shell','flank']) else '02    Sleeves' if any(k in n for k in ['upper sleeve','forearm','gusset']) else '03    Hood and collar' if any(k in n for k in ['hood','Hood','Peak','crown','collar','Crown']) else '05    Pockets and guard' if ('pocket' in n or 'guard' in n) else '04    Cuffs and hem'
 groups.setdefault(key,[]).append(n)
y=270;idx=0
for k in sorted(groups):
 line(56,y,2194,y);text(56,y+51,k,32,600);y+=86
 sizes=[]
 for n in groups[k]:
  a=panels[n].copy()
  # orient along principal axis for a compact drawing
  b=a.reshape(-1,2);_,_,r=np.linalg.svd(b-b.mean(0),full_matrices=False)
  if np.linalg.det(r)<0:r[1]*=-1
  a=a@r.T
  if a[0,0,0]>a[-1,-1,0]:a*=-1
  a-=a.min((0,1))
  w,h=a.max((0,1))
  sizes.append((n,a,w,h))
 x=56;row=0
 for n,a,w,h in sorted(sizes,key=lambda q:-q[3]):
  idx+=1;W=max(w+30,259)
  if x+W>2220:x=56;y+=row+111;row=0
  row=max(h,row);q=a+[x+3,y+44]
  text(x,y+17,f'{idx:02d}    {n}',17,600)
  outline=np.vstack((q[0],q[1:,-1],q[-1,-2::-1],q[-2::-1,0]))
  color='#f4c968' if any(p in n for p in ['yoke','sleeve','forearm','crown','cheek','collar','Peak']) else '#fae4ae'
  if any(p in n for p in ['lining','inside','turn','pocket','guard']):color='#c7d5d7'
  path(outline,f'fill="{color}" stroke="#343530" stroke-width="1.25"')
  for edge in [q[0],q[-1],q[:,0],q[:,-1]]:
   for a1,b1 in edge[::10]:
    out.append(f'<circle cx="{a1}" cy="{b1}" r="1.75" fill="#394440"/>')
  if n.endswith('front shell'):
   b=np.arange(10,49);track=np.linspace(13.5,20.5,len(b));u=track.astype(int)
   path(q[b,u]+(q[b,u+1]-q[b,u])*(track-u)[:,None],'fill="none" stroke="#a74717" stroke-width="5"')
  if n=='R outer upper sleeve':
   b=np.arange(18,44);track=np.linspace(11,14,len(b));u=track.astype(int)
   path(q[b,u]+(q[b,u+1]-q[b,u])*(track-u)[:,None],'fill="none" stroke="#a74717" stroke-width="4"')
  if n.startswith(('L front','R front')) and n.endswith(('shell','yoke','collar')):
   path(q[:,0],'fill="none" stroke="#a74717" stroke-width="4"')
  text(x,y+70+h,f'{w:.0f} × {h:.0f}',15,400,'#55584d')
  x+=W+16
 y+=row+120
line(56,y,2194,y);text(56,y+41,'Orange lines indicate main, harness chest, bicep and vent zipper placements. Blue pieces are internal. Hardware is supplied as separate 3D components.',20)
H=int(y+87)
Path('Panel-layout.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="2250mm" height="{H}mm" viewBox="0 0 2250 {H}" font-family="Helvetica,Arial,sans-serif"><rect width="2250" height="{H}" fill="#faf9f4"/>'+''.join(out)+'</svg>')
import resvg_py
Path('layout.png').write_bytes(resvg_py.svg_to_bytes(svg_string=Path('Panel-layout.svg').read_text().replace('2250mm','2250').replace(str(H)+'mm',str(H)),width=780))
